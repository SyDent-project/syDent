#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""M245 (ج1) — ملفُّ التقويم على الصفحة الحقيقية بمتصفحٍ حقيقي فوق القاعدة الوهمية (e2e/backend.py).
يكمّل prove-ortho.js (الدوالُّ النقيّة والتوصيل) بما لا يراه إلا متصفح: فتحُ الملف من جلسة التقويم، النوافذُ الثلاث،
السلكُ الذي يتبع حالةَ الملف على المخطط، وضعُ القراءة، البطاقةُ التجريبية، والوضعان والواجهتان واللغتان.
  flow    — فتحُ ملفٍّ (اقتراحٌ من الجلسة) · التشخيص · التثبيت يُخفي السلك · الإنهاء · ملفٌّ جديد · الحذف · الرفضُ بلا كتابة ·
            صفرُ كتابةٍ بأي جدولٍ مالي أو جلسة
  reload  — ملفٌّ بمرحلة التثبيت معروفٌ قبل أول رسم: لا سلكَ ولا وميض · بلا ملفٍّ السلكُ كما كان
  guard   — وضعُ القراءة (المداخلُ مخفيّة والنداءُ المباشر محروس) · العرضُ التاريخي · جدولٌ غائب (قبل الهجرة)
  demo    — البطاقةُ التجريبية: الملفُّ بالذاكرة وحدها، لا كتابةَ تصل القاعدة
  looks   — حاسوب/هاتف × فاتح/داكن × عربي/إنجليزي: لا تمريرَ أفقياً · الأزرارُ (والحذفُ) داخل بطاقتها · النافذةُ داخل الشاشة ·
            الإنجليزيةُ كاملة
--self-test: كلُّ طفرةٍ (ملفٌ يُخدَّم معدَّلاً) يجب أن تُسقط سيناريو."""
import os, sys, json, time, re
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'e2e'))
try:
    from playwright.sync_api import sync_playwright
except ImportError:
    print('⏭️  playwright غير مثبت — تخطّي مثبت ملف التقويم على الصفحات الحقيقية'); sys.exit(0)
from backend import *
SELF = '--self-test' in sys.argv
PORT = 8862 + (1 if SELF else 0)
serve(PORT)
BASE = 'http://127.0.0.1:%d/' % PORT
FAILS, N, CTXS, MUT = [], [0], [], {}
class Bite(Exception): pass
def ok(tag, c, info=''):
    N[0] += 1
    if not c:
        FAILS.append(tag + (' — ' + str(info)[:300] if info != '' else ''))
        if SELF: raise Bite(tag)

def sess(sid, arch, date, status='completed', months=18):
    return {'id': sid, 'doctor_id': UID, 'patient_id': 'P1', 'type': 'تقويم ثابت', 'treatment_key': 'ortho-fixed', 'description': 'فك', 'cost': 5000000, 'date': date, 'notes': '',
            'tooth_num': None, 'surface': None, 'status': status, 'provider_id': 'D0', 'appointment_id': None, 'quadrant': None, 'arch': arch, 'ortho_start': date, 'ortho_months': months,
            'currency': 'SYP', 'parent_id': None, 'followup_state': None, 'created_at': date + 'T09:00:00Z'}
def case(cid='C1', **kw):
    r = {'id': cid, 'doctor_id': UID, 'patient_id': 'P1', 'status': 'active', 'started_on': '2026-03-10', 'retention_on': None, 'ended_on': None, 'est_months': 18, 'arches': 'upper',
         'appliance': 'fixed_metal', 'appliance_note': 'MBT 0.022', 'stop_reason': None, 'dx_date': '2026-03-01', 'chief_complaint': None, 'skeletal_class': 2, 'vertical': 'normal', 'profile': 'convex',
         'angle_class': 'II1', 'molar_r': 'II', 'molar_l': 'E', 'canine_r': 'II', 'canine_l': 'I', 'overjet_mm': 6, 'overbite_mm': 4.5, 'crowd_u_mm': 0, 'crowd_l_mm': 5, 'space_u_mm': None, 'space_l_mm': None,
         'crossbite_ant': False, 'crossbite_post': 'none', 'openbite': 'none', 'midline_u_mm': 0, 'midline_l_mm': -2, 'habits': ['tongue', 'mouth_breathing'], 'hygiene': 'fair', 'tmj': None,
         'dx_summary': None, 'notes': None, 'created_by': None, 'created_at': '2026-03-10T09:00:00Z', 'updated_at': '2026-03-10T09:00:00Z'}
    r.update(kw); return r
def mk_db(sessions=None, cases=None):
    db = base_db()
    for r in db.t['treatments']:
        r.setdefault('root_post', None); r.setdefault('denture_svc', None); r.setdefault('multi_visit', None); r.setdefault('accepts_units', False); r.setdefault('pulpotomy', None)
    db.t['teeth_status'] = []
    db.t['ledger_sessions'] = [sess('S1', 'U', '2026-03-10')] if sessions is None else sessions
    db.t['ortho_cases'] = cases or []
    return db

def ctx_for(b, db, w=1366, h=768, theme='light', lang='ar'):
    ctx = context(b, db, w, h, theme, lang); CTXS.append(ctx)
    def serve_mut(rt):
        name = rt.request.url.split('?')[0].split('/')[-1]
        if name in MUT:
            s = open(os.path.join(ROOT, name), encoding='utf-8').read(); a, r = MUT[name]
            if a not in s: raise RuntimeError('طفرةٌ بلا مرساة: ' + name)
            return rt.fulfill(status=200, content_type='text/html; charset=utf-8' if name.endswith('.html') else ('text/css; charset=utf-8' if name.endswith('.css') else 'application/javascript; charset=utf-8'), body=s.replace(a, r, 1))
        return rt.fallback()
    ctx.route('http://127.0.0.1:%d/**' % PORT, serve_mut)
    return ctx

def open_card(b, db, w=1366, h=768, theme='light', lang='ar', pid='P1', ctx=None, ready=26):   # ready: سنٌّ يظهر بالمخطط (التسنينُ اللبني بلا 26)
    ctx = ctx or ctx_for(b, db, w, h, theme, lang)
    p = ctx.new_page(); p.set_default_timeout(15000); errs = []
    p.on('pageerror', lambda e: errs.append(str(e)[:300]))
    p.goto(BASE + 'patient-profile.html?id=' + pid)
    p.wait_for_selector('#upperJaw [data-tooth-cell="%d"] svg' % ready, timeout=20000)
    p.wait_for_timeout(500)
    p.evaluate("(function(){window.__toasts=[];var o=window.showToast;window.showToast=function(m){window.__toasts.push(String(m));return o&&o.apply(this,arguments);};})()")
    return ctx, p, errs

WIRES = "(function(j){return document.querySelectorAll('#'+j+' svg g[pointer-events=\"none\"] > line[x1=\"-24\"]').length;})"
def wires(p, jaw='upperJaw'): return p.evaluate(WIRES + "('" + jaw + "')")
def banner(p):   # نصُّ الشرائح من textContent (التبويبُ قد يكون مخفياً فلا تخطيط): قطعُ الشريحة الواحدة بفراغ، والشرائحُ بـ« | »
    return p.evaluate("(function(){var b=document.getElementById('orthoBanner');if(!b||b.style.display==='none')return '';return Array.prototype.map.call(b.children,function(c){var k=c.children.length?Array.prototype.map.call(c.children,function(x){return x.textContent.trim();}).join(' '):c.textContent;return k.replace(/\\s+/g,' ').trim();}).join(' | ');})()")
def toasts(p): return p.evaluate("window.__toasts.splice(0)")
def tab(p):
    p.click('#tabBtnOrtho'); p.wait_for_timeout(250)
def body(p): return p.evaluate("document.getElementById('orthBody').innerText.replace(/\\s+/g,' ').trim()")
def writes_of(db, tbl): return [(m, bdy, q) for (t, m, bdy, q) in db.writes if t == tbl]
FIN = ('ledger_sessions', 'ledger_payments', 'payment_splits', 'payment_plans', 'account_adjustments', 'teeth_status', 'patients', 'appointments', 'lab_orders')
def set_date(p, sel, ymd):
    p.evaluate("(function(a){var e=document.querySelector(a[0]);e.value=a[1];e.dispatchEvent(new Event('input',{bubbles:true}));e.dispatchEvent(new Event('change',{bubbles:true}));})", [sel, ymd])
def pick_status(p, k):
    p.click('#orthActions button:has-text("تغيير الحالة")'); p.wait_for_selector('#orthStatusModal.open'); p.click('#orthStatusChips [data-status="%s"]' % k); p.wait_for_timeout(120)

def sc_flow(b):
    db = mk_db()
    ctx, p, errs = open_card(b, db)
    ok('flow: قبل الملف السلكُ مرسومٌ على الفك العلوي وحده وبلا شريحة ملف', wires(p) > 10 and wires(p, 'lowerJaw') == 0 and 'ملف التقويم' not in banner(p), [wires(p), wires(p, 'lowerJaw'), banner(p)])
    tab(p)
    ok('flow: حالةٌ فارغة بزرّ «فتح ملف تقويم» وتبويباتُ الملف مخفيّة', 'لا يوجد ملف تقويم لهذا المريض' in body(p) and p.evaluate("getComputedStyle(orthSubtabs).display") == 'none', body(p))
    p.click('#orthBody button:has-text("فتح ملف تقويم")'); p.wait_for_selector('#orthCaseModal.open')
    pre = p.evaluate("[orthCaseStatus.value, orthCaseStart.value, orthCaseMonths.value, orthCaseArches.value, getComputedStyle(orthCaseStartGroup).display]")
    ok('flow: الاقتراحُ من جلسة التقويم (فعّال · بدؤها · مدّتها · فكُّها)', pre[:4] == ['active', '2026-03-10', '18', 'upper'] and pre[4] != 'none', pre)
    p.fill('#orthCaseMonths', '0'); p.click('#orthCaseModal .btn-save-m'); p.wait_for_timeout(250)
    ok('flow: مدّةٌ خارج 1–120 تُرفض بلا كتابة', any('بين 1 و120' in t for t in toasts(p)) and not writes_of(db, 'ortho_cases'), db.writes[-2:])
    p.fill('#orthCaseMonths', '18'); p.select_option('#orthCaseAppliance', 'fixed_metal'); p.fill('#orthCaseApplianceNote', 'MBT 0.022')
    p.click('#orthCaseModal .btn-save-m'); p.wait_for_function("!document.getElementById('orthCaseModal').classList.contains('open')")
    w = writes_of(db, 'ortho_cases')
    ok('flow: الفتحُ يكتب صفاً واحداً بمالكه ومريضه وحالته', len(w) == 1 and w[0][0] == 'POST' and w[0][1].get('doctor_id') == UID and w[0][1].get('patient_id') == 'P1' and w[0][1].get('status') == 'active'
       and w[0][1].get('started_on') == '2026-03-10' and w[0][1].get('est_months') == 18 and w[0][1].get('arches') == 'upper', w)
    t = body(p)
    ok('flow: بطاقةُ الحالة (الحالة · الجهاز · الفك · البدء · التقدّم)', all(x in t for x in ['علاج فعّال', 'تقويم ثابت معدني', 'MBT 0.022', 'الفك العلوي', '10/3/2026', 'مدة العلاج']) and p.locator('#orthBody .orth-bar').count() == 1, t)
    ok('flow: الملفُّ الفعّال يُبقي السلك ويضيف شريحتَه فوق المخطط', wires(p) > 10 and 'ملف التقويم · علاج فعّال' in banner(p), banner(p))
    ok('flow: أزرارُ الملف الخمسة (مع الطباعة) داخل رأس البطاقة ولا «ملف جديد» والملفُّ مفتوح', p.locator('#orthActions button').count() == 5, p.locator('#orthActions').inner_text())
    # ── التشخيص ──
    p.click('#orthActions button:has-text("تعديل التشخيص")'); p.wait_for_selector('#orthDxModal.open')
    p.fill('#orthDxOverjet', '40'); p.click('#orthDxModal .btn-save-m'); p.wait_for_timeout(250)
    ok('flow: قياسٌ خارج المدى يُرفض بلا كتابة', any('قياس غير مقبول' in x for x in toasts(p)) and len(writes_of(db, 'ortho_cases')) == 1)
    p.select_option('#orthDxAngle', 'II1'); p.select_option('#orthDxSkeletal', '2'); p.fill('#orthDxOverjet', '6'); p.fill('#orthDxOverbite', '4.5'); p.fill('#orthDxCrowdL', '5'); p.fill('#orthDxCrowdU', '0')
    p.fill('#orthDxMidL', '2'); p.select_option('#orthDxMidLSide', 'left'); p.select_option('#orthDxXbAnt', 'no'); p.check('#orthDxHabits input[value="tongue"]')
    p.click('#orthDxModal .btn-save-m'); p.wait_for_function("!document.getElementById('orthDxModal').classList.contains('open')")
    w = writes_of(db, 'ortho_cases'); d = w[-1][1] if len(w) == 2 else {}
    ok('flow: التشخيصُ يُحفظ بقيمه (الفارغُ NULL · الصفرُ صفر · الخطُّ المتوسط موقَّع)', len(w) == 2 and w[-1][0] == 'PATCH' and d.get('angle_class') == 'II1' and d.get('skeletal_class') == 2 and d.get('overjet_mm') == 6 and d.get('overbite_mm') == 4.5
       and d.get('crowd_l_mm') == 5 and d.get('crowd_u_mm') == 0 and d.get('space_u_mm') is None and d.get('midline_l_mm') == -2 and d.get('midline_u_mm') is None and d.get('crossbite_ant') is False and d.get('habits') == ['tongue']
       and 'status' not in d and 'doctor_id' not in d, d)
    t = body(p)
    ok('flow: تبويبُ التشخيص يعرض ما سُجّل', all(x in t for x in ['صنف II قسم 1', 'صنف II هيكلي', 'دفع اللسان', 'نحو اليسار', 'متوسط']) and p.locator('.orth-subtab.on').get_attribute('data-sub') == 'dx', t)
    p.click('.orth-subtab[data-sub="summary"]'); p.wait_for_timeout(150)
    ok('flow: «الحالة باختصار» تحمل Angle و Overjet و Overbite', all(x in body(p) for x in ['صنف II قسم 1', '6 ملم', '4.5 ملم']), body(p))
    p.click('.orth-subtab[data-sub="ceph"]'); p.wait_for_timeout(150)
    p.wait_for_timeout(300)
    ok('flow: تبويبُ السيفالومتريك يعرض صورَ المريض السيفالومترية (لا صورةَ هنا ⇒ إرشادُ الرفع) — M251', p.locator('#orthCephSlot').count() == 1 and 'لا توجد صورة سيفالومتريك' in body(p), body(p)[:200])
    p.click('.orth-subtab[data-sub="summary"]')
    # ── الحالة: تثبيتٌ قبل البدء يُرفض · تاريخٌ مستقبلي يُرفض ──
    pick_status(p, 'retention'); set_date(p, '#orthStatusDate', '2026-01-01'); p.click('#orthStatusModal .btn-save-m'); p.wait_for_timeout(250)
    ok('flow: تثبيتٌ قبل بدء العلاج يُرفض', any('قبل بدء العلاج' in x for x in toasts(p)) and len(writes_of(db, 'ortho_cases')) == 2)
    set_date(p, '#orthStatusDate', '2099-01-01'); p.click('#orthStatusModal .btn-save-m'); p.wait_for_timeout(250)
    ok('flow: تاريخٌ مستقبلي يُرفض', any('في المستقبل' in x for x in toasts(p)) and len(writes_of(db, 'ortho_cases')) == 2)
    set_date(p, '#orthStatusDate', '2026-11-01'); p.click('#orthStatusModal .btn-save-m'); p.wait_for_function("!document.getElementById('orthStatusModal').classList.contains('open')")
    d = writes_of(db, 'ortho_cases')[-1][1]
    ok('flow: «مرحلة التثبيت» تكتب تاريخَ فكّ الجهاز وحده', d == {'status': 'retention', 'retention_on': '2026-11-01', 'ended_on': None, 'stop_reason': None}, d)
    ok('flow: بعد التثبيت يختفي السلكُ عن المخطط وتبقى شريحةُ الملف', wires(p) == 0 and 'ملف التقويم · مرحلة التثبيت' in banner(p), [wires(p), banner(p)])
    ok('flow: البطاقةُ تعرض تاريخَ فكّ الجهاز', 'فك الجهاز وبدء التثبيت' in body(p) and '1/11/2026' in body(p), body(p))
    # ── إنهاء ──
    pick_status(p, 'finished'); set_date(p, '#orthStatusDate', '2026-12-01'); p.click('#orthStatusModal .btn-save-m'); p.wait_for_function("!document.getElementById('orthStatusModal').classList.contains('open')")
    d = writes_of(db, 'ortho_cases')[-1][1]
    ok('flow: «منتهٍ» يكتب النهايةَ ويُبقي تاريخَ الفك', d == {'status': 'finished', 'ended_on': '2026-12-01', 'stop_reason': None} and db.t['ortho_cases'][0]['retention_on'] == '2026-11-01', d)
    ok('flow: الملفُّ المغلق: لا سلكَ ولا شريحة، وزرُّ «ملف جديد» يظهر', wires(p) == 0 and 'ملف التقويم' not in banner(p) and p.locator('#orthActions button:has-text("ملف جديد")').count() == 1, banner(p))
    # ── ملفٌّ جديد بجانب المغلق ──
    p.click('#orthActions button:has-text("ملف جديد")'); p.wait_for_selector('#orthCaseModal.open')
    p.select_option('#orthCaseStatus', 'assessment'); p.wait_for_timeout(100)
    ok('flow: «قيد الدراسة» يُخفي تاريخَ البدء', p.evaluate("getComputedStyle(orthCaseStartGroup).display") == 'none')
    p.click('#orthCaseModal .btn-save-m'); p.wait_for_function("!document.getElementById('orthCaseModal').classList.contains('open')")
    w = writes_of(db, 'ortho_cases')
    ok('flow: الملفُّ الجديد «قيد الدراسة» بلا تاريخ بدء', w[-1][0] == 'POST' and w[-1][1].get('status') == 'assessment' and w[-1][1].get('started_on') is None, w[-1])
    ok('flow: ملفّان ⇒ قائمةُ «ملفات المريض التقويمية» بصفّين والمفتوحُ هو المعروض', p.locator('.orth-hist-row').count() == 2 and 'قيد الدراسة' in p.locator('.orth-hist-row.on').inner_text(), body(p))
    ok('flow: ملفٌّ قيد الدراسة يعيد رسمَ السلك (الجهازُ لم يُفكّ بهذا المسار)', wires(p) > 10, wires(p))
    p.locator('.orth-hist-row').nth(1).click(); p.wait_for_timeout(150)
    ok('flow: اختيارُ الملف السابق يعرضه', 'نهاية العلاج' in body(p) and 'منتهٍ' in p.locator('.orth-hist-row.on').inner_text(), body(p))
    # ── إعادةُ فتح المغلق والمريضُ له ملفٌّ مفتوح: تُرفض ──
    pick_status(p, 'active'); p.click('#orthStatusModal .btn-save-m'); p.wait_for_timeout(250)
    ok('flow: إعادةُ فتح ملفٍّ مغلق مع وجود ملفٍّ مفتوح تُرفض بلا كتابة', any('ملف تقويم مفتوح' in x for x in toasts(p)) and len(writes_of(db, 'ortho_cases')) == len(w), toasts(p))
    p.click('#orthStatusModal .btn-cancel-m')
    # ── الحذف ──
    n0 = len(db.t['ortho_cases'])
    p.click('#orthActions button[aria-label="حذف الملف"]'); p.wait_for_selector('.sy-dialog', timeout=5000)
    ok('flow: الحذفُ يسأل أولاً ويطمئن أنّ الجلسات والدفعات لا تتأثر', 'لا تتأثر' in p.evaluate("document.body.innerText") and len(db.t['ortho_cases']) == n0)
    p.locator('.sy-dialog button:has-text("إلغاء")').click(); p.wait_for_timeout(400)
    ok('flow: «إلغاء» بحوار الحذف لا يحذف شيئاً', len(db.t['ortho_cases']) == n0 and p.locator('.sy-dialog').count() == 0, len(db.t['ortho_cases']))
    p.click('#orthActions button[aria-label="حذف الملف"]'); p.wait_for_selector('.sy-dialog', timeout=5000)
    p.locator('.sy-dialog button:has-text("حذف الملف")').click(); p.wait_for_timeout(500)
    ok('flow: بعد التأكيد يُحذف الملفُّ المعروض وحده', len(db.t['ortho_cases']) == n0 - 1 and writes_of(db, 'ortho_cases')[-1][0] == 'DELETE' and db.t['ortho_cases'][0]['status'] == 'assessment', db.t['ortho_cases'])
    bad = [(t, m) for (t, m, bdy, q) in db.writes if t in FIN]
    ok('flow: صفرُ كتابةٍ بأي جدولٍ مالي أو جلسةٍ أو مخطط طوال المسار', bad == [] and db.t['ledger_sessions'][0]['cost'] == 5000000 and db.t['ledger_sessions'][0].get('followup_state') is None, bad)
    aud = [bdy for (t, m, bdy, q) in db.writes if t == 'audit_log']
    ok('flow: كلُّ كتابةٍ سُجّلت بسجل النشاط بفعلٍ واحد ظاهر', len(aud) == 6 and all((a or {}).get('action_type') == 'patient.ortho_case' for a in aud), [((a or {}).get('action_type')) for a in aud])
    ok('flow: بلا أخطاء صفحة', errs == [], errs)
    ctx.close()

def visit_row(vid, date, **kw):
    r = {'id': vid, 'doctor_id': UID, 'patient_id': 'P1', 'case_id': 'C1', 'visit_date': date, 'provider_id': 'D0', 'wire_u': None, 'wire_l': None, 'elastics': [], 'done': [], 'hygiene': None,
         'cooperation': None, 'next_weeks': None, 'next_plan': None, 'notes': None, 'created_by': None, 'created_at': date + 'T09:00:00Z', 'updated_at': date + 'T09:00:00Z'}
    r.update(kw); return r
def open_visit(p):
    p.click('#orthBody button:has-text("زيارة جديدة")'); p.wait_for_selector('#orthVisitModal.open'); p.wait_for_timeout(150)
def sc_visits(b):
    db = mk_db(cases=[case()])
    db.t['ledger_sessions'].append(dict(sess('K1', 'U', '2026-04-01'), parent_id='S1', type='↳ تبديل السلك', cost=0))
    db.t['ortho_visits'] = []
    ctx, p, errs = open_card(b, db)
    tab(p); p.click('.orth-subtab[data-sub="visits"]'); p.wait_for_timeout(200)
    t = body(p)
    ok('visits: المسارُ القياسي ظاهرٌ بلا سلكٍ حالي، ومتابعةُ سجل الجلسات معروضةٌ للقراءة بلا أزرار', 'مسار الأسلاك' in t and 'NiTi 0.012' in t and p.locator('.orth-step.current').count() == 0
       and p.locator('.orth-visit-fu').count() == 1 and p.locator('.orth-visit-fu button').count() == 0 and 'من سجل الجلسات' in t, t[:300])
    # ── زيارةٌ فارغة تُرفض · تاريخٌ مستقبلي يُرفض ──
    open_visit(p); p.click('#orthVisitModal .btn-save-m'); p.wait_for_timeout(250)
    ok('visits: زيارةٌ بلا سلكٍ ولا مطاطٍ ولا إجراءٍ ولا ملاحظة تُرفض', any('سجّل ما تمّ' in x for x in toasts(p)) and not writes_of(db, 'ortho_visits'))
    p.select_option('#orthVisitWireU', 'NiTi 0.012'); p.wait_for_timeout(100)
    ok('visits: اختيارُ سلكٍ جديد يضيء «تبديل السلك» تلقائياً', p.locator('#orthVisitDone [data-done="wire_change"].on').count() == 1)
    ok('visits: ملفُّ الفك العلوي يُخفي خانةَ السلك السفلي', p.evaluate("getComputedStyle(orthVisitWireLGroup).display") == 'none')
    set_date(p, '#orthVisitDate', '2099-01-01'); p.click('#orthVisitModal .btn-save-m'); p.wait_for_timeout(250)
    ok('visits: تاريخٌ مستقبلي يُرفض بلا كتابة', any('في المستقبل' in x for x in toasts(p)) and not writes_of(db, 'ortho_visits'))
    set_date(p, '#orthVisitDate', '2026-03-10'); p.fill('#orthVisitWeeks', '4'); p.click('#orthVisitModal .btn-save-m')
    p.wait_for_function("!document.getElementById('orthVisitModal').classList.contains('open')")
    w = writes_of(db, 'ortho_visits'); d = w[0][1] if w else {}
    ok('visits: الزيارةُ تُكتب بمالكها ومريضها وملفّها وسلكها', len(w) == 1 and w[0][0] == 'POST' and d.get('doctor_id') == UID and d.get('patient_id') == 'P1' and d.get('case_id') == 'C1' and d.get('wire_u') == 'NiTi 0.012'
       and d.get('wire_l') is None and d.get('done') == ['wire_change'] and d.get('next_weeks') == 4 and d.get('elastics') == [] and d.get('provider_id') == 'D0', d)
    pw_ = writes_of(db, 'patients')
    ok('visits: «آخر زيارة» للمريض تتقدّم وحدها (لا حقلَ آخر)', len(pw_) == 1 and pw_[0][1] == {'last_visit': '2026-03-10'}, pw_)
    # ── زيارةٌ ثانية: تبدأ بما كان بالفم، مع مطاطٍ وسلكٍ خارج القائمة ──
    open_visit(p)
    ok('visits: الزيارةُ الجديدة فارغة (بلا سلكٍ ولا مدّةٍ ولا مطاط) والحاليُّ تلميحٌ فقط', p.evaluate("[orthVisitWireU.value, orthVisitWeeks.value, document.querySelectorAll('.orth-el-row').length, orthVisitElSet.style.display]") == ['', '', 0, 'none']
       and 'NiTi 0.012' in p.locator('#orthVisitWireUNow').inner_text() and 'لا مطاط' in p.locator('#orthVisitElNow').inner_text()
       and p.locator('#orthVisitElModes [data-elmode="keep"][aria-pressed="true"]').count() == 1, p.evaluate("[orthVisitWireU.value, orthVisitWeeks.value, orthVisitWireUNow.innerText, orthVisitElNow.innerText]"))
    p.select_option('#orthVisitWireU', '__other'); p.fill('#orthVisitWireUOther', 'CuNiTi 0.014'); p.click('#orthVisitElModes [data-elmode="set"]')
    ok('visits: «تغيير المطاط» يفتح سطراً واحداً', p.locator('.orth-el-row').count() == 1 and p.evaluate("orthVisitElSet.style.display") == '')
    p.select_option('.orth-el-row .orth-el-kind', 'class2'); p.select_option('.orth-el-row .orth-el-sidesel', 'right'); p.fill('.orth-el-row .orth-el-size', '3/16 4.5oz'); p.fill('.orth-el-row .orth-el-hours', '30')
    set_date(p, '#orthVisitDate', '2026-04-10'); p.click('#orthVisitModal .btn-save-m'); p.wait_for_timeout(250)
    ok('visits: ساعاتُ مطاطٍ خارج 1–24 تُرفض', any('سطر مطاط' in x for x in toasts(p)) and len(writes_of(db, 'ortho_visits')) == 1)
    p.fill('.orth-el-row .orth-el-hours', '22'); p.click('#orthVisitDone [data-done="rebond"]'); p.fill('#orthVisitNotes', 'ملاحظة سريرية'); p.fill('#orthVisitWeeks', '4')
    p.click('#orthVisitModal .btn-save-m'); p.wait_for_function("!document.getElementById('orthVisitModal').classList.contains('open')")
    d = writes_of(db, 'ortho_visits')[-1][1]
    ok('visits: السلكُ الحرّ والمطاطُ وما تمّ تُحفظ منظَّفة', d.get('wire_u') == 'CuNiTi 0.014' and d.get('elastics') == [{'kind': 'class2', 'side': 'right', 'size': '3/16 4.5oz', 'hours': 22}] and d.get('elastics_set') is True and d.get('notes') == 'ملاحظة سريرية', d)
    t = body(p)
    ok('visits: القائمةُ بالأحدث أولاً والمتابعةُ بينها بتاريخها', [x.strip() for x in p.locator('.orth-visit-date').all_inner_texts()] == ['10/4/2026', '1/4/2026', '10/3/2026'], p.locator('.orth-visit-date').all_inner_texts())
    ok('visits: «سلك جديد» على الزيارتين، والحالي بالمسار هو السلكُ الحرّ بآخره، والقياسيُّ السابق «مستعمل»', p.locator('.orth-visit .sess-chip:has-text("سلك جديد")').count() == 2
       and p.locator('.orth-step.current .orth-wire').inner_text().strip() == 'CuNiTi 0.014' and p.locator('.orth-step.used').count() == 1, p.locator('.orth-step.current').all_inner_texts())
    ok('visits: أزرارُ الصف (💰 رسم · تعديل · حذف) داخل بطاقة الزيارة', p.evaluate("Array.prototype.every.call(document.querySelectorAll('.orth-visit[data-visit]'), function(c){var b=c.getBoundingClientRect();return Array.prototype.every.call(c.querySelectorAll('.orth-visit-acts button'), function(x){var r=x.getBoundingClientRect();return r.width>0&&r.left>=b.left-1&&r.right<=b.right+1&&r.top>=b.top-1&&r.bottom<=b.bottom+1;});})") and p.locator('.orth-visit[data-visit] .orth-visit-acts button').count() == 6)
    p.click('.orth-subtab[data-sub="summary"]'); p.wait_for_timeout(150); t = body(p)
    ok('visits: صندوقُ «المتابعة» بالحالة: العدّاد (زيارتان + متابعة) · آخرُ زيارة · القادمةُ المتوقعة · السلكُ والمطاطُ الحاليان', 'عدد الزيارات 3' in t and 'آخر زيارة 10/4/2026' in t and '8/5/2026' in t and 'فات موعدها' in t
       and 'السلك العلوي الحالي CuNiTi 0.014' in t and 'مطاط صنف II' in t and '22 ساعة يومياً' in t, t)
    # ── تعديلٌ ثم حذف ──
    p.click('.orth-subtab[data-sub="visits"]'); p.wait_for_timeout(150)
    p.locator('.orth-visit[data-visit] button[aria-label="تعديل الزيارة"]').first.click(); p.wait_for_selector('#orthVisitModal.open'); p.wait_for_timeout(150)
    ok('visits: التعديلُ يملأ النموذجَ من الزيارة نفسها', p.evaluate("[orthVisitDate.value, orthVisitWireU.value, orthVisitWireUOther.value, document.querySelectorAll('.orth-el-row').length, orthVisitNotes.value]") == ['2026-04-10', '__other', 'CuNiTi 0.014', 1, 'ملاحظة سريرية'])
    ok('visits: التعديلُ يفتح حالةَ مطاطِ الزيارة نفسها («تغيير»)', p.locator('#orthVisitElModes [data-elmode="set"].on').count() == 1)
    p.click('#orthVisitElModes [data-elmode="stop"]'); p.click('#orthVisitModal .btn-save-m'); p.wait_for_function("!document.getElementById('orthVisitModal').classList.contains('open')")
    w = writes_of(db, 'ortho_visits')
    ok('visits: التعديلُ PATCH بلا مالكٍ ولا ملفّ، والمطاطُ أُوقف، و«آخر زيارة» لا تُكتب ثانية', w[-1][0] == 'PATCH' and w[-1][1].get('elastics') == [] and w[-1][1].get('elastics_set') is True and 'doctor_id' not in w[-1][1] and 'case_id' not in w[-1][1] and len(writes_of(db, 'patients')) == 2, [w[-1], writes_of(db, 'patients')])
    n0 = len(db.t['ortho_visits'])
    p.locator('.orth-visit[data-visit] button[aria-label="حذف الزيارة"]').first.click(); p.wait_for_selector('.sy-dialog')
    ok('visits: الحذفُ يسأل ذاكراً تاريخَ الزيارة', '10/4/2026' in p.locator('.sy-dialog').inner_text() and len(db.t['ortho_visits']) == n0)
    p.locator('.sy-dialog button:has-text("إلغاء")').click(); p.wait_for_timeout(300)
    ok('visits: «إلغاء» لا يحذف', len(db.t['ortho_visits']) == n0)
    p.locator('.orth-visit[data-visit] button[aria-label="حذف الزيارة"]').first.click(); p.wait_for_selector('.sy-dialog'); p.locator('.sy-dialog button:has-text("حذف الزيارة")').click(); p.wait_for_timeout(400)
    ok('visits: بعد التأكيد تُحذف الزيارةُ ويعود السلكُ الحالي للسابق', len(db.t['ortho_visits']) == n0 - 1 and 'NiTi' in p.locator('.orth-step.current').inner_text(), p.locator('.orth-step.current').all_inner_texts())
    bad = [(t_, m) for (t_, m, bdy, q) in db.writes if t_ in FIN and t_ != 'patients']
    ok('visits: صفرُ كتابةٍ بجلسةٍ أو جدولٍ مالي — سجلُّ الجلسات كما هو', bad == [] and len(db.t['ledger_sessions']) == 2 and db.t['ledger_sessions'][0]['cost'] == 5000000, bad)
    aud = [(bdy or {}).get('action_type') for (t_, m, bdy, q) in db.writes if t_ == 'audit_log']
    ok('visits: كلُّ كتابةٍ بسجل النشاط بفعلها الظاهر', aud == ['patient.ortho_visit'] * 4, aud)
    # ── الملفُّ المغلق لا يأخذ زيارة ──
    db.t['ortho_cases'][0].update(status='finished', ended_on='2026-12-01')
    p.evaluate("(async function(){ await orthLoad(); })()"); p.wait_for_timeout(500)
    ok('visits: ملفٌّ مغلق: لا زرَّ «زيارة جديدة» والنداءُ المباشر مرفوض', p.locator('#orthBody button:has-text("زيارة جديدة")').count() == 0 and 'الملف مغلق' in body(p))
    p.evaluate("(function(){ orthVisitOpen(); })()"); p.wait_for_timeout(200)
    ok('visits: النداءُ المباشر على ملفٍّ مغلق لا يفتح النافذة', p.locator('#orthVisitModal.open').count() == 0 and any('الملف مغلق' in x for x in toasts(p)))
    ok('visits: بلا أخطاء صفحة', errs == [], errs)
    ctx.close()
    # ── جدولُ الزيارات غائب: الملفُّ يعمل والتبويبُ يقول ذلك ──
    db = mk_db(cases=[case()]); ctx = ctx_for(b, db)
    ctx.route('**/rest/v1/ortho_visits**', lambda rt: rt.fulfill(status=404, content_type='application/json', body=json.dumps({'code': 'PGRST205', 'message': "Could not find the table 'public.ortho_visits' in the schema cache"})))
    ctx, p, errs = open_card(b, db, ctx=ctx); tab(p)
    ok('visits: جدولٌ غائب ⇒ الملفُّ يُعرض بلا صندوق المتابعة', 'علاج فعّال' in body(p) and 'عدد الزيارات' not in body(p))
    p.click('.orth-subtab[data-sub="visits"]'); p.wait_for_timeout(150)
    ok('visits: جدولٌ غائب ⇒ رسالةُ تحديث القاعدة بلا زرّ، وبلا أخطاء', 'سجل الزيارات يحتاج تحديث قاعدة البيانات' in body(p) and p.locator('#orthBody button').count() == 0 and errs == [], [body(p), errs])
    ctx.close()
    # ── وضعُ القراءة ──
    db = mk_db(cases=[case()]); db.t['ortho_visits'] = [visit_row('V1', '2026-03-10', wire_u='NiTi 0.012')]; db.rpc['my_subscription_state'] = {'level': 'read', 'plan': 'pro', 'status': 'expired'}
    ctx, p, errs = open_card(b, db); tab(p); p.click('.orth-subtab[data-sub="visits"]'); p.wait_for_timeout(150)
    vis = p.evaluate("Array.prototype.map.call(document.querySelectorAll('#orthBody button'), function(x){return getComputedStyle(x).display;})")
    ok('visits: بوضع القراءة الزيارةُ مقروءة وكلُّ أزرار الكتابة مخفيّة', 'NiTi 0.012' in body(p) and vis and all(v == 'none' for v in vis), vis)
    p.evaluate("(function(){ orthVisitOpen(); orthVisitDelete('V1'); })()"); p.wait_for_timeout(300)
    ok('visits: النداءُ المباشر بوضع القراءة لا يفتح ولا يسأل ولا يكتب', p.locator('#orthVisitModal.open, .sy-dialog').count() == 0 and not writes_of(db, 'ortho_visits'))
    ctx.close()

CELL = "(function(n){var c=document.querySelector('[data-tooth-cell=\"'+n+'\"]');if(!c)return null;return [c.querySelectorAll('svg g[pointer-events=\"none\"] > rect[width=\"21\"]:not(.ortho-off)').length,c.querySelectorAll('.ortho-band').length,c.querySelectorAll('.ortho-off').length,c.querySelectorAll('svg g[pointer-events=\"none\"] > line[x1=\"-24\"]').length];})"
def cell(p, n): return p.evaluate(CELL, n)
def app(p):
    p.click('.orth-subtab[data-sub="appliance"]'); p.wait_for_timeout(200)
def tap(p, n): p.evaluate("(function(n){var g=document.querySelector('.orth-app-svg .orth-t[data-tooth=\"'+n+'\"]');g.dispatchEvent(new MouseEvent('click',{bubbles:true}));})", n); p.wait_for_timeout(60)
def stt(p, n): return p.evaluate("(function(n){return document.querySelector('.orth-app-svg .orth-t[data-tooth=\"'+n+'\"]').getAttribute('class');})", n)
# نصٌّ مقطوعٌ بخانات سطر المطاط: أعرضُ خيارٍ بكل قائمة وأعرضُ نصٍّ بالخانة (القيمة أو التلميح) يجب أن يتّسع داخلها
EL_FIT = """(function(){
  var cv = document.createElement('canvas').getContext('2d'), bad = [];
  document.querySelectorAll('#orthVisitEls .orth-el-row select, #orthVisitEls .orth-el-row input').forEach(function(el){
    var cs = getComputedStyle(el); cv.font = cs.fontWeight + ' ' + cs.fontSize + ' ' + cs.fontFamily;
    var room = el.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight) - (el.tagName === 'SELECT' ? 4 : 2);
    var texts = el.tagName === 'SELECT' ? Array.prototype.map.call(el.options, function(o){ return o.text; }) : [el.value || el.placeholder];
    texts.forEach(function(t){ var w = cv.measureText(t).width; if (w > room) bad.push([el.className, t, Math.round(w), Math.round(room)]); });
  });
  return bad;
})()"""

ENDS_14_24 = [[200, 82, 480, 82]]   # 14 ← 24 على صف الفك العلوي (جهازٌ علويّ: أسنانُ المطاط منه وحده)
def sc_appliance(b):
    db = mk_db(cases=[case(brackets={})])
    db.t['ortho_visits'] = [visit_row('V2', '2026-04-10', wire_u='NiTi 0.014', elastics=[{'kind': 'class2', 'side': 'both', 'hours': 22}], done=['wire_change'])]
    ctx, p, errs = open_card(b, db)
    ok('appliance: المخططُ الرئيسي بملفٍّ مفتوح لم يُعدَّل — حاصرةٌ حتى الضاحك الثاني، طوقٌ على الرحى الأولى، والرحى الثانية والثالثة بلا شيء ولا سلك (29/12/2026)', cell(p, 16) == [0, 1, 0, 1] and cell(p, 26) == [0, 1, 0, 1] and cell(p, 15) == [1, 0, 0, 1] and cell(p, 11) == [1, 0, 0, 1] and cell(p, 17) == [0, 0, 0, 0] and cell(p, 27) == [0, 0, 0, 0] and cell(p, 18) == [0, 0, 0, 0], [cell(p, 16), cell(p, 15), cell(p, 17), cell(p, 18)])
    tab(p); app(p); t = body(p)
    ok('appliance: مخطّطُ الجهاز — 32 سنّاً، الفكُّ غيرُ المعالج باهت، 10 حاصرات وطوقان على الرحى الأولى، سلكٌ واحد', p.locator('.orth-app-svg .orth-t').count() == 32 and p.locator('.orth-app-svg .orth-t.dim').count() == 16
       and p.locator('.orth-app-svg rect.orth-b').count() == 12 and p.locator('.orth-app-svg rect.orth-b.band').count() == 2 and 'st-band' in stt(p, 16) and 'st-band' in stt(p, 26) and 'st-none' in stt(p, 17) and 'st-none' in stt(p, 27) and p.locator('.orth-app-wire').count() == 1, [p.locator('.orth-app-svg rect.orth-b').count(), p.locator('.orth-app-svg rect.orth-b.band').count(), p.locator('.orth-app-wire').count()])
    ends = p.evaluate("Array.prototype.map.call(document.querySelectorAll('.orth-app-el line'), function(l){return [+l.getAttribute('x1'),+l.getAttribute('y1'),+l.getAttribute('x2'),+l.getAttribute('y2')];})")
    ok('appliance: مطاطُ صنف II للجانبين مرسومٌ خطّين من الناب العلوي إلى الرحى الأولى السفلية', ends == [[240, 82, 120, 180], [440, 82, 560, 180]], ends)
    ok('appliance: المفتاحُ يعدّ الحالات والسلكُ والمطاطُ الحاليان مذكوران', 'حاصرة 10' in t and 'طوق 2' in t and 'بلا حاصرة 4' in t and 'NiTi 0.014' in t and 'مطاط صنف II' in t, t)
    tap(p, 16)
    ok('appliance: خارج وضع التعديل الأسنانُ غيرُ قابلةٍ للضغط والضغطُ لا يفعل شيئاً', 'st-band' in stt(p, 16) and p.locator('.orth-app-svg.editing').count() == 0
       and p.locator('.orth-app-svg .orth-t[onclick]').count() == 0, p.locator('.orth-app-svg .orth-t[onclick]').count())
    p.click('#orthBody button:has-text("تعديل الحاصرات")'); p.wait_for_timeout(150)
    ok('appliance: وضعُ التعديل يشرح نفسَه ويعرض «حفظ» و«إلغاء»، وأسنانُ الفكّ المعالج وحدها قابلةٌ للضغط', p.locator('.orth-app-svg .orth-t[onclick]').count() == 16 and p.locator('.orth-app-svg .orth-t.dim[onclick]').count() == 0 and p.locator('.orth-app-svg.editing').count() == 1 and 'اضغط السن' in body(p) and p.locator('#orthBody button:has-text("حفظ الحاصرات")').count() == 1 and p.locator('#orthBody button:has-text("إلغاء")').count() == 1)
    tap(p, 17); tap(p, 17); tap(p, 16); tap(p, 16); tap(p, 16); tap(p, 13); tap(p, 13); tap(p, 18); tap(p, 46)
    ok('appliance: الضغطُ يبدّل الحالة (طوق على الرحى الثانية · حاصرة بدل طوق الأولى · ساقطة · حاصرة على الثالثة) والفكُّ غيرُ المعالج لا يتبدّل', 'st-band' in stt(p, 17) and 'st-bracket' in stt(p, 16) and 'st-off' in stt(p, 13) and 'st-bracket' in stt(p, 18) and 'st-none' in stt(p, 46),
       [stt(p, 17), stt(p, 16), stt(p, 13), stt(p, 18), stt(p, 46)])
    ok('appliance: لا كتابةَ قبل «حفظ»', not writes_of(db, 'ortho_cases'))
    p.click('#orthBody button:has-text("حفظ الحاصرات")'); p.wait_for_function("!document.querySelector('.orth-app-svg.editing')"); p.wait_for_timeout(200)
    w = writes_of(db, 'ortho_cases')
    ok('appliance: الحفظُ PATCH واحد بالخريطة المنظَّفة وحدها', len(w) == 1 and w[0][0] == 'PATCH' and w[0][1] == {'brackets': {'16': 'bracket', '17': 'band', '13': 'off', '18': 'bracket'}}, w)
    ok('appliance: رسالةُ الحفظ، وسجلُّ النشاط بفعله الظاهر', any('حُفظت الحاصرات' in x for x in toasts(p)) and [(bdy or {}).get('action_type') for (t_, m, bdy, q) in db.writes if t_ == 'audit_log'] == ['patient.ortho_case'])
    t = body(p)
    ok('appliance: بعد الحفظ المفتاحُ بالعدّ الجديد', 'حاصرة 11' in t and 'طوق 2' in t and 'حاصرة ساقطة 1' in t and 'بلا حاصرة 2' in t, t)
    p.click('.orth-subtab[data-sub="summary"]'); p.wait_for_timeout(150)
    ok('appliance: «الحالة» تنبّه للحاصرة الساقطة بسنّها', 'حاصرات ساقطة تحتاج إعادة لصق: 13' in body(p), body(p)[-200:])
    p.click('.tab >> nth=0'); p.wait_for_timeout(250)
    ok('appliance: المخططُ الرئيسي يرسم كلَّ سنٍّ بحالته (طوق · ساقطة · حاصرة) والسلكُ متّصل', cell(p, 17) == [0, 1, 0, 1] and cell(p, 16) == [1, 0, 0, 1] and cell(p, 26) == [0, 1, 0, 1] and cell(p, 27) == [0, 0, 0, 0] and cell(p, 13) == [0, 0, 1, 1] and cell(p, 18) == [1, 0, 0, 1] and cell(p, 11) == [1, 0, 0, 1],
       [cell(p, 17), cell(p, 16), cell(p, 27), cell(p, 13), cell(p, 18), cell(p, 11)])
    # ── إلغاء ──
    tab(p); app(p); p.click('#orthBody button:has-text("تعديل الحاصرات")'); p.wait_for_timeout(120); tap(p, 11)
    ok('appliance: التعديلُ يبدأ من المحفوظ', 'st-band' in stt(p, 11) and 'st-band' in stt(p, 17) and 'st-bracket' in stt(p, 16))
    p.click('#orthBody button:has-text("إلغاء")'); p.wait_for_timeout(150)
    ok('appliance: «إلغاء» يعيد المحفوظ بلا كتابة', 'st-bracket' in stt(p, 11) and 'st-band' in stt(p, 17) and len(writes_of(db, 'ortho_cases')) == 1)
    # ── مطاطٌ بسنَّيه ──
    p.evaluate("(function(){ orthVisitOpen('V2'); })()"); p.wait_for_selector('#orthVisitModal.open'); p.wait_for_timeout(150)
    p.select_option('.orth-el-row .orth-el-sidesel', 'right'); p.select_option('.orth-el-row .orth-el-from', '14'); p.click('#orthVisitModal .btn-save-m'); p.wait_for_timeout(250)
    ok('appliance: مطاطٌ بسنٍّ واحد يُرفض بلا كتابة', any('سطر مطاط' in x for x in toasts(p)) and not writes_of(db, 'ortho_visits'))
    p.select_option('.orth-el-row .orth-el-to', '24'); p.click('#orthVisitModal .btn-save-m'); p.wait_for_function("!document.getElementById('orthVisitModal').classList.contains('open')")
    d = writes_of(db, 'ortho_visits')[-1][1]
    ok('appliance: السنّان يُحفظان مع المطاط', d.get('elastics') == [{'kind': 'class2', 'side': 'right', 'hours': 22, 'from': 14, 'to': 24}], d.get('elastics'))
    app(p)
    ends = p.evaluate("Array.prototype.map.call(document.querySelectorAll('.orth-app-el line'), function(l){return [+l.getAttribute('x1'),+l.getAttribute('y1'),+l.getAttribute('x2'),+l.getAttribute('y2')];})")
    ok('appliance: السنّان المكتوبان يحدّدان الرسم (14 ← 24) والشريحةُ تذكرهما', ends == ENDS_14_24 and '14–24' in body(p), [ends, body(p)[-200:]])
    bad = [(t_, m) for (t_, m, bdy, q) in db.writes if t_ in FIN]
    ok('appliance: صفرُ كتابةٍ بجلسةٍ أو جدولٍ مالي', bad == [] and db.t['ledger_sessions'][0]['cost'] == 5000000, bad)
    # ── التثبيت: لا سلكَ ولا مطاط ──
    db.t['ortho_cases'][0].update(status='retention', retention_on='2026-11-01')
    p.evaluate("(async function(){ await orthLoad(); })()"); p.wait_for_timeout(500)
    ok('appliance: بمرحلة التثبيت لا سلكَ ولا مطاطَ بالمخطّط، والتعديلُ ما زال متاحاً', p.locator('.orth-app-wire').count() == 0 and p.locator('.orth-app-el').count() == 0 and 'فُكّ الجهاز الثابت' in body(p))
    db.t['ortho_cases'][0].update(status='finished', ended_on='2026-12-01')
    p.evaluate("(async function(){ await orthLoad(); orthBrEdit(); })()"); p.wait_for_timeout(500)
    ok('appliance: ملفٌّ مغلق — لا زرَّ تعديل والنداءُ المباشر لا يفتح الوضع', p.locator('#orthBody button:has-text("تعديل الحاصرات")').count() == 0 and p.locator('.orth-app-svg.editing').count() == 0 and 'الملف مغلق' in body(p))
    ok('appliance: بلا أخطاء صفحة', errs == [], errs)
    ctx.close()
    # ── جهازٌ بلا حاصرات ──
    db = mk_db(cases=[case(appliance='aligners', brackets={'16': 'band'})]); db.t['ortho_visits'] = []
    ctx, p, errs = open_card(b, db); tab(p); app(p)
    ok('appliance: التقويمُ الشفاف — لا حاصرات ولا زرَّ تعديلها (خريطةُ الحاصرات المخزَّنة تُهمَل)، والمخططُ الرئيسي بلا حاصراتٍ أيضاً (ج6: الملفُّ يحكم)', p.locator('.orth-app-svg rect.orth-b').count() == 0 and p.locator('#orthBody button:has-text("تعديل الحاصرات")').count() == 0
       and 'لا أتاشمنت مسجّلة بعد' in body(p) and cell(p, 16) == [0, 0, 0, 0] and cell(p, 18) == [0, 0, 0, 0], [body(p)[:200], cell(p, 16), cell(p, 18)])
    ctx.close()
    # ── بلا ملف: المخططُ كما كان حرفياً ──
    db = mk_db(); ctx, p, errs = open_card(b, db)
    ok('appliance: بلا ملفٍّ حاصرةٌ على كل سنٍّ حتى الرحى الثالثة (كما كان)', cell(p, 18) == [1, 0, 0, 1] and cell(p, 16) == [1, 0, 0, 1], cell(p, 18))
    ctx.close()
    # ── وضعُ القراءة ──
    db = mk_db(cases=[case(brackets={'17': 'band'})]); db.t['ortho_visits'] = []; db.rpc['my_subscription_state'] = {'level': 'read', 'plan': 'pro', 'status': 'expired'}
    ctx, p, errs = open_card(b, db); tab(p); app(p)
    vis = p.evaluate("Array.prototype.map.call(document.querySelectorAll('#orthBody button'), function(x){return getComputedStyle(x).display;})")
    ok('appliance: بوضع القراءة المخطّطُ مقروء (الطوقُ ظاهر) وزرُّ التعديل مخفي', p.locator('.orth-app-svg rect.orth-b.band').count() == 3 and 'st-band' in stt(p, 17) and vis and all(v == 'none' for v in vis), vis)
    p.evaluate("(function(){ orthBrEdit(); orthBrTap(11); orthBrSave(); })()"); p.wait_for_timeout(300)
    ok('appliance: النداءُ المباشر بوضع القراءة لا يفتح الوضع ولا يكتب', p.locator('.orth-app-svg.editing').count() == 0 and not writes_of(db, 'ortho_cases'))
    ctx.close()

import base64
PNG = base64.b64decode('iVBORw0KGgoAAAANSUhEUgAAAAgAAAAGCAIAAABxZ0isAAAAFElEQVR4nGNkYPjPgA0wYRUdtBIAPRgBC0f0tQkAAAAASUVORK5CYII=')
def photo_row(pid, stage, view, at, cid='C1'):
    return {'id': pid, 'owner_id': UID, 'patient_id': 'P1', 'appointment_id': None, 'storage_path': '%s/P1/%s.png' % (UID, pid), 'file_name': pid + '.png', 'mime_type': 'image/png', 'size_bytes': 100,
            'category': 'clinical_photo', 'note': None, 'uploaded_by': UID, 'created_at': at, 'tooth_num': None, 'session_id': None, 'ortho_case_id': cid, 'ortho_stage': stage, 'ortho_view': view}
def storage_routes(ctx, log):
    def sign(rt):
        try: paths = (json.loads(rt.request.post_data or '{}') or {}).get('paths') or []
        except Exception: paths = []
        rt.fulfill(status=200, content_type='application/json', body=json.dumps([{'path': x, 'signedURL': '/object/sign/patient-files/' + x + '?token=t', 'error': None} for x in paths]))
    def obj(rt):
        m = rt.request.method; log.append((m, rt.request.url.split('/storage/v1/')[1].split('?')[0]))
        if m == 'GET': return rt.fulfill(status=200, content_type='image/png', body=PNG)
        if m == 'POST': return rt.fulfill(status=200, content_type='application/json', body=json.dumps({'Key': 'patient-files/x', 'Id': 'obj'}))
        return rt.fulfill(status=200, content_type='application/json', body='[]')
    ctx.route('**/storage/v1/object/**', obj)
    ctx.route('**/storage/v1/object/sign/patient-files', sign)
def photos(p):
    p.click('.orth-subtab[data-sub="photos"]'); p.wait_for_timeout(350)
def sc_photos(b):
    db = mk_db(cases=[case()]); db.t['ortho_visits'] = []
    db.t['patient_documents'] = [photo_row('PB', 'before', 'intra_front', '2026-03-01T10:00:00Z'), photo_row('PE', 'end', 'intra_front', '2027-09-01T10:00:00Z'), photo_row('PO', 'before', 'other', '2026-03-02T10:00:00Z'),
                                 dict(photo_row('PG', None, None, '2026-02-01T10:00:00Z'), ortho_case_id=None), dict(photo_row('PX', 'before', 'intra_front', '2026-01-01T10:00:00Z'), ortho_case_id='OTHER')]
    db.rpc['my_storage_usage'] = {'used_bytes': 1000, 'cap_bytes': 10000000, 'files': 5, 'orphans': 0, 'inbox': 0}
    slog = []; ctx = ctx_for(b, db); storage_routes(ctx, slog)
    ctx, p, errs = open_card(b, db, ctx=ctx); tab(p); photos(p); t = body(p)
    ok('photos: الصورُ بمراحلها — صورُ الملف وحدها (لا العامة ولا صورُ ملفٍّ آخر)', p.locator('.orth-ph[data-photo]').count() == 3 and [x.strip() for x in p.locator('.orth-ph-n').all_inner_texts()] == ['2', '0', '1', '0'], p.locator('.orth-ph-n').all_inner_texts())
    ok('photos: المصغّراتُ تُحمَّل بروابط موقّعة', p.evaluate("Array.prototype.every.call(document.querySelectorAll('.orth-ph[data-photo] img'), function(i){return i.complete && i.naturalWidth > 0;})") and p.locator('.orth-ph[data-photo] img').count() == 3)
    ok('photos: المرحلةُ المقترحة من حالة الملف (فعّال ⇒ أثناء العلاج)', p.evaluate("orthPhStage.value") == 'during')
    ok('photos: المقارنةُ الافتراضية أولُ مرحلةٍ وآخرُها، وزوجٌ واحد للّقطة المشتركة', p.evaluate("[orthCmpA.value, orthCmpB.value]") == ['before', 'end'] and p.locator('.orth-cmp').count() == 1 and 'داخل الفم — أمامي' in p.locator('.orth-cmp-title').inner_text())
    p.select_option('#orthCmpB', 'during'); p.wait_for_timeout(200)
    ok('photos: مرحلتان بلا لقطةٍ مشتركة ⇒ تلميحٌ بلا أزواج', p.locator('.orth-cmp').count() == 0 and 'لا لقطة مشتركة' in body(p) and p.evaluate("orthCmpB.value") == 'during')
    p.select_option('#orthCmpB', 'end'); p.wait_for_timeout(200)
    p.locator('.orth-cmp .orth-ph-open').first.click(); p.wait_for_timeout(500)
    ok('photos: الضغطُ على الزوج يفتح المقارنة جنباً إلى جنب', p.evaluate("!!(window.SyXrayViewer && SyXrayViewer.isComparing())"))
    p.evaluate("(function(){ SyXrayViewer.closeCompare(); })()"); p.wait_for_timeout(200)
    p.locator('.orth-ph[data-photo="PB"] .orth-ph-open').click(); p.wait_for_timeout(500)
    ok('photos: الضغطُ على الصورة يفتحها بالعارض', p.evaluate("!!(window.SyXrayViewer && SyXrayViewer.isOpen() && !SyXrayViewer.isComparing())"))
    p.evaluate("(function(){ SyXrayViewer.close(); })()"); p.wait_for_timeout(200)
    # ── الرفع ──
    slog.clear(); n0 = len(db.t['patient_documents'])
    p.select_option('#orthPhStage', 'during'); p.select_option('#orthPhView', 'face_smile')
    p.set_input_files('#orthPhInput', [{'name': 'smile.png', 'mimeType': 'image/png', 'buffer': PNG}]); p.wait_for_function("window.__toasts.length > 0", timeout=15000); p.wait_for_timeout(300)
    w = writes_of(db, 'patient_documents'); row = db.t['patient_documents'][-1]
    ok('photos: الرفعُ صورةٌ سريرية بمالكها ومريضها ثم وسمٌ بالملف والمرحلة واللقطة', len(db.t['patient_documents']) == n0 + 1 and [x[0] for x in w] == ['POST', 'PATCH'] and w[0][1].get('category') == 'clinical_photo' and w[0][1].get('patient_id') == 'P1'
       and w[0][1].get('owner_id') == UID and w[1][1] == {'ortho_case_id': 'C1', 'ortho_stage': 'during', 'ortho_view': 'face_smile'} and row.get('ortho_stage') == 'during', w)
    ok('photos: الملفُّ نفسُه رُفع للتخزين بمجلد المريض', any(m == 'POST' and ('patient-files/%s/P1/' % UID) in u for (m, u) in slog), slog)
    ok('photos: رسالةُ النجاح والصورةُ بمرحلتها فوراً', any('رُفعت الصور' in x for x in toasts(p)) and [x.strip() for x in p.locator('.orth-ph-n').all_inner_texts()] == ['2', '1', '1', '0'])
    aud = [(bdy or {}).get('action_type') for (t_, m, bdy, q) in db.writes if t_ == 'audit_log']
    ok('photos: الرفعُ بسجل النشاط', 'patient.ortho_case' in aud, aud)
    p.set_input_files('#orthPhInput', [{'name': 'notes.pdf', 'mimeType': 'application/pdf', 'buffer': b'%PDF-1.4'}]); p.wait_for_timeout(400)
    ok('photos: ملفٌّ غيرُ صورة يُرفض بلا كتابة', any('JPG' in x for x in toasts(p)) and len(db.t['patient_documents']) == n0 + 1)
    # ── الوسمُ يفشل ⇒ الرفعُ يُرجَع ──
    db.writes.clear(); slog.clear()
    ctx.route('**/rest/v1/patient_documents**', lambda rt: rt.fulfill(status=400, content_type='application/json', body=json.dumps({'code': '23514', 'message': 'check constraint'})) if rt.request.method == 'PATCH' else rt.fallback())
    p.set_input_files('#orthPhInput', [{'name': 'x.png', 'mimeType': 'image/png', 'buffer': PNG}]); p.wait_for_function("window.__toasts.length > 0", timeout=15000); p.wait_for_timeout(400)
    ok('photos: فشلُ الوسم يحذف الصورةَ المرفوعة (كائناً وصفّاً) ويقول ذلك', any('تعذّر حفظ مرحلة الصورة' in x for x in toasts(p)) and len(db.t['patient_documents']) == n0 + 1 and any(m == 'DELETE' for (m, u) in slog)
       and [x.strip() for x in p.locator('.orth-ph-n').all_inner_texts()] == ['2', '1', '1', '0'], [len(db.t['patient_documents']), slog])
    ctx.unroute('**/rest/v1/patient_documents**')
    # ── الحذف ──
    p.locator('.orth-ph[data-photo="PO"] .orth-ph-x').click(); p.wait_for_selector('.sy-dialog')
    ok('photos: الحذفُ يسأل أولاً', 'ملفات المريض' in p.locator('.sy-dialog').inner_text() and any(r['id'] == 'PO' for r in db.t['patient_documents']))
    p.locator('.sy-dialog button:has-text("إلغاء")').click(); p.wait_for_timeout(300)
    ok('photos: «إلغاء» لا يحذف', any(r['id'] == 'PO' for r in db.t['patient_documents']))
    p.locator('.orth-ph[data-photo="PO"] .orth-ph-x').click(); p.wait_for_selector('.sy-dialog'); p.locator('.sy-dialog button:has-text("حذف الصورة")').click(); p.wait_for_timeout(600)
    ok('photos: بعد التأكيد تُحذف من التخزين ثم من القاعدة ومن التبويب', not any(r['id'] == 'PO' for r in db.t['patient_documents']) and p.locator('.orth-ph[data-photo="PO"]').count() == 0 and any('حُذفت الصورة' in x for x in toasts(p)))
    ok('photos: زرُّ الحذف داخل بطاقة صورته', p.evaluate("Array.prototype.every.call(document.querySelectorAll('.orth-ph[data-photo]'), function(c){var b=c.getBoundingClientRect(),x=c.querySelector('.orth-ph-x').getBoundingClientRect();return x.left>=b.left-1&&x.right<=b.right+1&&x.top>=b.top-1&&x.bottom<=b.bottom+1;})"))
    bad = [(t_, m) for (t_, m, bdy, q) in db.writes if t_ in FIN]
    ok('photos: صفرُ كتابةٍ بجلسةٍ أو جدولٍ مالي، وبلا أخطاء صفحة', bad == [] and errs == [], [bad, errs])
    ctx.close()
    # ── أعمدةُ الصور غائبة (قبل الهجرة): الملفُّ يعمل والتبويبُ يقول ذلك ──
    db = mk_db(cases=[case()]); db.t['ortho_visits'] = []; ctx = ctx_for(b, db)
    ctx.route('**/rest/v1/patient_documents?select=*%2Cortho_case_id**', lambda rt: rt.fulfill(status=400, content_type='application/json', body=json.dumps({'code': '42703', 'message': 'column patient_documents.ortho_case_id does not exist'})))
    ctx, p, errs = open_card(b, db, ctx=ctx); tab(p)
    ok('photos: أعمدةٌ غائبة ⇒ الملفُّ يُعرض كاملاً', 'علاج فعّال' in body(p) and 'عدد الزيارات' in body(p), body(p)[:200])
    photos(p)
    ok('photos: أعمدةٌ غائبة ⇒ رسالةُ تحديث القاعدة بلا أزرار، وبلا أخطاء', 'صور التقويم تحتاج تحديث قاعدة البيانات' in body(p) and p.locator('#orthBody button').count() == 0 and errs == [], [body(p), errs])
    ctx.close()
    # ── وضعُ القراءة ──
    db = mk_db(cases=[case()]); db.t['ortho_visits'] = []; db.t['patient_documents'] = [photo_row('PB', 'before', 'intra_front', '2026-03-01T10:00:00Z')]
    db.rpc['my_subscription_state'] = {'level': 'read', 'plan': 'pro', 'status': 'expired'}
    slog = []; ctx = ctx_for(b, db); storage_routes(ctx, slog); ctx, p, errs = open_card(b, db, ctx=ctx); tab(p); photos(p)
    ok('photos: بوضع القراءة الصورةُ ظاهرة وتُفتح، والإضافةُ والحذفُ مخفيّان', p.locator('.orth-ph[data-photo="PB"] .orth-ph-open').is_visible() and p.evaluate("getComputedStyle(document.querySelector('.orth-ph-x')).display") == 'none'
       and p.evaluate("getComputedStyle(document.querySelector('[onclick*=\"orthPhotoPick(\"]')).display") == 'none')
    p.evaluate("(function(){ orthPhotoPick(); orthPhotoDelete('PB'); orthPhotoPicked({ files: [new File(['x'], 'a.png', { type: 'image/png' })], value: '' }); })()"); p.wait_for_timeout(400)
    ok('photos: النداءُ المباشر بوضع القراءة لا يسأل ولا يرفع ولا يحذف — ولا يبلغ حتى سؤالَ الحصّة', p.locator('.sy-dialog').count() == 0 and not writes_of(db, 'patient_documents') and not any(m in ('POST', 'DELETE') for (m, u) in slog)
       and not any(n == 'my_storage_usage' for (n, a_) in db.rpc_calls), [slog, db.rpc_calls])
    ctx.close()

def sub(p, name):
    p.click('.orth-subtab[data-sub="%s"]' % name); p.wait_for_timeout(200)
def sc_plan(b):
    db = mk_db(cases=[case()]); db.t['ortho_visits'] = [visit_row('V1', '2026-03-10', wire_u='NiTi 0.012', done=['wire_change'])]
    ctx, p, errs = open_card(b, db); tab(p); sub(p, 'plan')
    ok('plan: بلا خطةٍ التبويبُ يدعو لتسجيلها', 'لم تُسجَّل الخطة التقويمية بعد' in body(p) and p.locator('#orthBody button:has-text("تسجيل الخطة")').count() == 1)
    p.click('#orthBody button:has-text("تسجيل الخطة")'); p.wait_for_selector('#orthPlanModal.open'); p.wait_for_timeout(150)
    ok('plan: نافذةُ الخطة تعرض قسمَ الخطة وحده', p.evaluate("[getComputedStyle(orthPlanSecPlan).display !== 'none', getComputedStyle(orthPlanSecSurg).display, orthPlanTitle.textContent]") == [True, 'none', 'الخطة التقويمية'])
    p.select_option('#orthPlanType', 'extraction'); p.select_option('#orthPlanAnch', 'max'); p.fill('#orthPlanExtract', '14, 24, 19'); p.fill('#orthPlanGoals', 'تصحيح البروز')
    p.click('#orthPlanModal .btn-save-m'); p.wait_for_timeout(250)
    ok('plan: رقمُ سنٍّ خارج FDI يُرفض بلا كتابة', any('رقم سن غير صحيح' in x for x in toasts(p)) and not writes_of(db, 'ortho_cases') and p.locator('#orthPlanModal.open').count() == 1)
    p.fill('#orthPlanExtract', '24 ١٤ 14'); p.fill('#orthPlanMech', 'رصف\nإغلاق فراغات'); p.fill('#orthPlanRet', 'مثبت ثابت 3-3')
    p.click('#orthPlanModal .btn-save-m'); p.wait_for_function("!document.getElementById('orthPlanModal').classList.contains('open')")
    w = writes_of(db, 'ortho_cases')
    ok('plan: الحفظُ PATCH بحقول الخطة وحدها، والأسنانُ مرتّبةٌ بلا تكرار', len(w) == 1 and w[0][0] == 'PATCH' and w[0][1] == {'plan_type': 'extraction', 'plan_anchorage': 'max', 'plan_extract': [14, 24], 'plan_goals': 'تصحيح البروز',
       'plan_mechanics': 'رصف\nإغلاق فراغات', 'plan_retention': 'مثبت ثابت 3-3', 'plan_notes': None}, w)
    t = body(p)
    ok('plan: التبويبُ يعرض الخطةَ المحفوظة', 'علاج مع قلع' in t and '14 · 24' in t and 'دعم أعظمي' in t and 'تصحيح البروز' in t and 'مثبت ثابت 3-3' in t and any('حُفظت الخطة' in x for x in toasts(p)), t)
    # ── الجراحة ──
    sub(p, 'surg')
    ok('plan: بلا خطةٍ جراحية التبويبُ يقول ذلك', 'لا خطة جراحية لهذا الملف' in body(p))
    p.click('#orthBody button:has-text("خطة جراحية")'); p.wait_for_selector('#orthPlanModal.open'); p.wait_for_timeout(150)
    ok('plan: نافذةُ الجراحة تعرض قسمَها وحده والعلامةُ مفعّلة', p.evaluate("[getComputedStyle(orthPlanSecPlan).display, getComputedStyle(orthPlanSecSurg).display !== 'none', orthSurgNeeded.checked, orthPlanTitle.textContent]") == ['none', True, True, 'الخطة الجراحية التقويمية'])
    p.select_option('#orthSurgStage', 'done'); p.click('#orthSurgProcs [data-proc="bsso"]'); p.click('#orthSurgProcs [data-proc="lefort1"]'); p.fill('#orthSurgMoves', 'تقديم 4 ملم'); p.fill('#orthSurgSurgeon', 'د. سامي')
    p.click('#orthPlanModal .btn-save-m'); p.wait_for_timeout(250)
    ok('plan: جراحةٌ «أُجريت» بلا تاريخ تُرفض', any('أدخل تاريخ الجراحة' in x for x in toasts(p)) and len(writes_of(db, 'ortho_cases')) == 1)
    set_date(p, '#orthSurgDate', '2099-01-01'); p.click('#orthPlanModal .btn-save-m'); p.wait_for_timeout(250)
    ok('plan: جراحةٌ «أُجريت» بتاريخٍ مستقبلي تُرفض', any('في المستقبل' in x for x in toasts(p)) and len(writes_of(db, 'ortho_cases')) == 1)
    set_date(p, '#orthSurgDate', '2026-10-01'); p.click('#orthPlanModal .btn-save-m'); p.wait_for_function("!document.getElementById('orthPlanModal').classList.contains('open')")
    d = writes_of(db, 'ortho_cases')[-1][1]
    ok('plan: الخطةُ الجراحية تُحفظ بحقولها وحدها والإجراءاتُ بترتيب القائمة', d == {'surg_needed': True, 'surg_procedures': ['lefort1', 'bsso'], 'surg_moves': 'تقديم 4 ملم', 'surg_surgeon': 'د. سامي', 'surg_notes': None, 'surg_date': '2026-10-01', 'surg_stage': 'done'}, d)
    t = body(p)
    ok('plan: تبويبُ الجراحة يعرضها', 'أُجريت الجراحة' in t and 'لوفور I' in t and 'BSSO' in t and 'د. سامي' in t and '1/10/2026' in t, t)
    # ── الطباعة ──
    p.evaluate("(function(){ window.__printed = 0; window.print = function(){ window.__printed++; window.__printHtml = document.getElementById('printRoot').innerText; window.__printing = document.body.classList.contains('printing'); }; })()")
    p.click('#orthActions button:has-text("طباعة الملف")'); p.wait_for_timeout(200)
    ph = p.evaluate("window.__printHtml || ''")
    ok('plan: الطباعةُ متزامنةٌ داخل النقرة وبجسمٍ مهيّأ للطباعة', p.evaluate("[window.__printed, window.__printing]") == [1, True])
    ok('plan: المطبوعُ فيه العيادةُ والمريضُ وبياناتُ الملف والتشخيصُ والخطتان والزيارات', all(x in ph for x in ('عيادة النور', 'سامر خليل', 'ملف التقويم', 'التشخيص التقويمي', 'الخطة التقويمية', 'علاج مع قلع', 'الخطة الجراحية التقويمية', 'د. سامي', 'الزيارات', 'NiTi 0.012', 'تبديل السلك')), ph[:500])
    p.evaluate("(function(){ window.dispatchEvent(new Event('afterprint')); })()")
    ok('plan: بعد الطباعة يعود الجسمُ كما كان', p.evaluate("document.body.classList.contains('printing')") is False)
    # ── مسحُ الخطة الجراحية ──
    p.click('#orthBody button:has-text("تعديل الخطة الجراحية")'); p.wait_for_selector('#orthPlanModal.open'); p.wait_for_timeout(150)
    ok('plan: التعديلُ يملأ نموذجَ الجراحة من المحفوظ', p.evaluate("[orthSurgStage.value, orthSurgDate.value, orthSurgSurgeon.value, document.querySelectorAll('#orthSurgProcs .on').length]") == ['done', '2026-10-01', 'د. سامي', 2])
    p.uncheck('#orthSurgNeeded'); p.wait_for_timeout(100)
    ok('plan: إلغاءُ العلامة يُخفي حقولَ الجراحة', p.evaluate("getComputedStyle(orthSurgFields).display") == 'none')
    p.click('#orthPlanModal .btn-save-m'); p.wait_for_function("!document.getElementById('orthPlanModal').classList.contains('open')")
    d = writes_of(db, 'ortho_cases')[-1][1]
    ok('plan: الحفظُ بلا جراحة يمسح حقولَها كلَّها', d == {'surg_needed': False, 'surg_procedures': [], 'surg_moves': None, 'surg_surgeon': None, 'surg_date': None, 'surg_stage': None, 'surg_notes': None} and 'لا خطة جراحية' in body(p), d)
    aud = [(bdy or {}).get('action_type') for (t_, m, bdy, q) in db.writes if t_ == 'audit_log']
    bad = [(t_, m) for (t_, m, bdy, q) in db.writes if t_ in FIN]
    ok('plan: كلُّ حفظٍ بسجل النشاط، وصفرُ كتابةٍ بجلسةٍ أو جدولٍ مالي، وبلا أخطاء صفحة', aud == ['patient.ortho_case'] * 3 and bad == [] and errs == [], [aud, bad, errs])
    ctx.close()
    # ── قاعدةٌ قبل الهجرة: الحفظُ يُرفض برسالة التحديث ──
    db = mk_db(cases=[case()]); db.t['ortho_visits'] = []; ctx = ctx_for(b, db)
    ctx.route('**/rest/v1/ortho_cases**', lambda rt: rt.fulfill(status=400, content_type='application/json', body=json.dumps({'code': 'PGRST204', 'message': "Could not find the 'plan_type' column of 'ortho_cases' in the schema cache"})) if rt.request.method == 'PATCH' else rt.fallback())
    ctx, p, errs = open_card(b, db, ctx=ctx); tab(p); sub(p, 'plan')
    p.click('#orthBody button:has-text("تسجيل الخطة")'); p.wait_for_selector('#orthPlanModal.open'); p.fill('#orthPlanGoals', 'هدف'); p.click('#orthPlanModal .btn-save-m'); p.wait_for_timeout(400)
    ok('plan: عمودٌ غائب ⇒ رسالةُ تحديث القاعدة والنافذةُ تبقى بما كُتب', any('يحتاج تحديث قاعدة البيانات' in x for x in toasts(p)) and p.locator('#orthPlanModal.open').count() == 1 and p.evaluate("orthPlanGoals.value") == 'هدف')
    ctx.close()
    # ── وضعُ القراءة ──
    db = mk_db(cases=[case(plan_type='extraction', plan_extract=[14, 24], surg_needed=True, surg_stage='pre', surg_procedures=['bsso'])]); db.t['ortho_visits'] = []
    db.rpc['my_subscription_state'] = {'level': 'read', 'plan': 'pro', 'status': 'expired'}
    ctx, p, errs = open_card(b, db); tab(p); sub(p, 'plan')
    ok('plan: بوضع القراءة الخطةُ مقروءة وزرُّ تعديلها مخفي، والطباعةُ ظاهرة', 'علاج مع قلع' in body(p) and p.evaluate("getComputedStyle(document.querySelector('#orthBody [onclick*=\"orthPlanOpen(\"]')).display") == 'none'
       and p.locator('#orthActions button:has-text("طباعة الملف")').is_visible())
    p.evaluate("(function(){ orthPlanOpen('plan'); orthPlanOpen('surg'); orthPlanSave(); })()"); p.wait_for_timeout(300)
    ok('plan: النداءُ المباشر بوضع القراءة لا يفتح ولا يكتب', p.locator('#orthPlanModal.open').count() == 0 and not writes_of(db, 'ortho_cases'))
    ctx.close()

LAYER = """(function(){var w=document.getElementById('jawWrap'),L=w&&w.querySelector('svg.orth-el-layer');if(!L)return null;var out=[];
  L.querySelectorAll('g.orth-el-line').forEach(function(g){var l=g.querySelector('line').getBoundingClientRect(),k=g.getAttribute('data-el').split('-');
    function ctr(n){var a=document.querySelector('[data-tooth-cell="'+n+'"] .ortho-anchor');var c=a||document.querySelector('[data-tooth-cell="'+n+'"]');var r=c.getBoundingClientRect();return [r.left+r.width/2,r.top+r.height/2,!!a];}
    var A=ctr(k[0]),B=ctr(k[1]),c=g.querySelectorAll('circle'),ca=c[0].getBoundingClientRect(),cb=c[1].getBoundingClientRect();
    function inCell(n,r){var q=document.querySelector('[data-tooth-cell="'+n+'"]').getBoundingClientRect(),x=r.left+r.width/2,y=r.top+r.height/2;return x>=q.left&&x<=q.right&&y>=q.top&&y<=q.bottom;}
    out.push([g.getAttribute('data-el'),Math.round(Math.hypot(ca.left+ca.width/2-A[0],ca.top+ca.height/2-A[1])),Math.round(Math.hypot(cb.left+cb.width/2-B[0],cb.top+cb.height/2-B[1])),A[2]&&B[2],inCell(k[0],ca)&&inCell(k[1],cb)]);});
  return out;})()"""
def layer(p): return p.evaluate(LAYER)
def chips(p): return p.evaluate("document.getElementById('orthoBanner').innerText.replace(/\\s+/g,' ').trim()")
def sc_chart(b):
    # ── ملفٌّ فعّال على الفك العلوي بلا جلسة تقويم: المخططُ يرسم من الملف ──
    db = mk_db(sessions=[], cases=[case(arches='upper', brackets={'16': 'band'})])
    db.t['ortho_visits'] = [visit_row('V1', '2026-04-10', wire_u='SS 0.017x0.025', elastics=[{'kind': 'class2', 'side': 'both', 'hours': 22}], done=['wire_change'])]
    ctx, p, errs = open_card(b, db)
    ok('chart: ملفٌّ بلا جلسة ⇒ الفكُّ العلوي بحاصراته (والطوقُ على 16) والسفليُّ بلا جهاز', cell(p, 11) == [1, 0, 0, 1] and cell(p, 16) == [0, 1, 0, 1] and cell(p, 41) == [0, 0, 0, 0], [cell(p, 11), cell(p, 16), cell(p, 41)])
    ok('chart: السلكُ يقف عند طوق الرحى الأولى (الرحى الثانية والثالثة بلا شيء ولا سلك)', cell(p, 26) == [0, 1, 0, 1] and cell(p, 17) == [0, 0, 0, 0] and cell(p, 27) == [0, 0, 0, 0] and cell(p, 18) == [0, 0, 0, 0] and cell(p, 28) == [0, 0, 0, 0], [cell(p, 26), cell(p, 17), cell(p, 18), cell(p, 28)])
    t = chips(p)
    ok('chart: الشريحةُ تذكر الملفَّ والسلكَ العلويَّ الحاليَّ والمطاط', 'ملف التقويم' in t and 'SS 0.017x0.025' in t and 'مطاط صنف II' in t and '18 شهر' in t, t)
    L = layer(p)
    ok('chart: طبقةُ المطاط — خطّان لصنف II من الجانبين، وكلُّ طرفٍ داخل خلية سنّه (السفليُّ غيرُ المعالج على تاجه)', L is not None and sorted(x[0] for x in L) == ['13-46', '23-36'] and all(x[4] for x in L), L)
    ok('chart: طرفُ المطاط العلوي على مرساة الحاصرة نفسها (±1 بكسل)', L and all(x[1] <= 1 for x in L), L)
    ok('chart: الطبقةُ لا تلتقط النقر (السنُّ تحتها يُفتح)', p.evaluate("getComputedStyle(document.querySelector('svg.orth-el-layer')).pointerEvents") == 'none')
    # ── زرُّ «إخفاء التقويم» ──
    ok('chart: زرُّ «إخفاء التقويم» فوق المخطط', p.locator('#orthoBanner .orth-chart-toggle').count() == 1 and 'إخفاء التقويم' in chips(p))
    w0 = len(db.writes)
    p.click('#orthoBanner .orth-chart-toggle'); p.wait_for_timeout(300)
    ok('chart: الإخفاءُ يُزيل الحاصراتِ والسلكَ والمطاط، والشريحةُ وزرُّ الإظهار باقيان', cell(p, 11) == [0, 0, 0, 0] and layer(p) is None and 'إظهار التقويم' in chips(p) and 'ملف التقويم' in chips(p)
       and p.evaluate("localStorage.getItem('sy.orthoChart.hidden')") == '1', [cell(p, 11), layer(p), chips(p)])
    ok('chart: الإخفاءُ لا يكتب شيئاً بالقاعدة', [t_ for (t_, m, bdy, q) in db.writes[w0:]] == [], [t_ for (t_, m, bdy, q) in db.writes[w0:]])
    p.reload(); p.wait_for_selector('#upperJaw [data-tooth-cell="26"] svg', timeout=20000); p.wait_for_timeout(700)
    ok('chart: الاختيارُ يبقى بعد إعادة التحميل', cell(p, 11) == [0, 0, 0, 0] and 'إظهار التقويم' in chips(p), [cell(p, 11), chips(p)])
    p.click('#orthoBanner .orth-chart-toggle'); p.wait_for_timeout(300)
    ok('chart: الإظهارُ يعيد كلَّ شيء', cell(p, 11) == [1, 0, 0, 1] and layer(p) is not None and p.evaluate("localStorage.getItem('sy.orthoChart.hidden')") is None, [cell(p, 11), layer(p)])
    p.evaluate("(function(){window.__toasts=[];var o=window.showToast;window.showToast=function(m){window.__toasts.push(String(m));return o&&o.apply(this,arguments);};})()")
    # ── العرضُ التاريخي يُخفي كلَّ شيء ──
    p.evaluate("(function(){ window.__historyMode = true; renderTeeth(); })()"); p.wait_for_timeout(250)
    ok('chart: العرضُ التاريخي بلا جهازٍ ولا مطاط', layer(p) is None and cell(p, 11) == [0, 0, 0, 0], [layer(p), cell(p, 11)])
    p.evaluate("(function(){ window.__historyMode = false; renderTeeth(); })()"); p.wait_for_timeout(250)
    # ── زيارةٌ جديدة بمطاطٍ بسنَّين تُحدّث المخطط فوراً ──
    tab(p); p.click('.orth-subtab[data-sub="visits"]'); p.wait_for_timeout(150); open_visit(p)
    ok('chart: الزيارةُ الجديدة بلا أسطر مطاطٍ سابقة', p.locator('#orthVisitModal .orth-el-row').count() == 0)
    p.click('#orthVisitElModes [data-elmode="set"]'); p.wait_for_timeout(80)
    p.select_option('.orth-el-row .orth-el-kind', 'class3'); p.select_option('.orth-el-row .orth-el-sidesel', 'left'); p.select_option('.orth-el-row .orth-el-from', '13'); p.select_option('.orth-el-row .orth-el-to', '26')
    p.click('#orthVisitModal .btn-save-m'); p.wait_for_function("!document.getElementById('orthVisitModal').classList.contains('open')"); p.wait_for_timeout(300)
    ok('chart: والمخططُ مخفيٌّ لا تبقى طبقةٌ قديمة', layer(p) is None, layer(p))
    p.click('.tab >> nth=0'); p.wait_for_timeout(400)
    L = layer(p)
    ok('chart: بعد حفظ الزيارة والعودة للمخطط، المطاطُ الجديد مرسوم', L is not None and [x[0] for x in L] == ['13-26'] and all(x[4] for x in L) and L[0][2] <= 3, L)
    ok('chart: الشريحةُ بالمطاط الجديد', 'مطاط صنف III' in chips(p) and '13–26' in chips(p), chips(p))
    # ── التثبيت: لا مطاط والمخططُ من الجلسات (بلا جلسة ⇒ لا جهاز) ──
    db.t['ortho_cases'][0].update(status='retention', retention_on='2026-11-01')
    p.evaluate("(async function(){ await orthLoad(); renderTeeth(); })()"); p.wait_for_timeout(600)
    ok('chart: التثبيت ⇒ لا مطاطَ ولا جهازَ من الملف', layer(p) is None and cell(p, 11) == [0, 0, 0, 0], [layer(p), cell(p, 11)])
    bad = [(t_, m) for (t_, m, bdy, q) in db.writes if t_ in ('ledger_sessions', 'ledger_payments', 'payment_splits', 'payment_plans', 'account_adjustments', 'teeth_status')]
    ok('chart: صفرُ كتابةٍ مالية أو على المخطط، وبلا أخطاء صفحة', bad == [] and errs == [], [bad, errs])
    ctx.close()
    # ── المثبّت: سلكٌ بين الأنياب بلا حاصرات ──
    db = mk_db(sessions=[dict(sess('R1', 'U', '2026-11-05'), type='مثبّت تقويم', treatment_key='ortho-retainer')], cases=[])
    ctx, p, errs = open_card(b, db)
    ok('chart: جلسةُ «مثبّت تقويم» ⇒ سلكٌ على 13–23 وحدها بلا حاصرات', cell(p, 11)[0] == 0 and p.locator('[data-tooth-cell="13"] .ortho-retainer').count() == 1 and p.locator('[data-tooth-cell="14"] .ortho-retainer').count() == 0
       and p.locator('#upperJaw .ortho-anchor').count() == 0, [cell(p, 11), cell(p, 14)])
    ctx.close()
    # ── تقويمٌ شفاف: لا حاصرات وإن سُجّلت جلسةُ تقويمٍ ثابت ──
    db = mk_db(cases=[case(appliance='aligners')]); db.t['ortho_visits'] = []
    ctx, p, errs = open_card(b, db)
    ok('chart: ملفُّ تقويمٍ شفاف يحكم ⇒ لا حاصراتٍ ولا سلك رغم الجلسة الثابتة', cell(p, 11) == [0, 0, 0, 0] and 'ملف التقويم' in chips(p), [cell(p, 11), chips(p)])
    ctx.close()
    # ── الهاتف بالإنجليزية: المطاطُ على سنَّيه بعد تمرير المخطط ──
    for lang in ('ar', 'en'):
        db = mk_db(sessions=[], cases=[case(arches='both')])
        db.t['ortho_visits'] = [visit_row('V1', '2026-04-10', elastics=[{'kind': 'class2', 'side': 'both'}])]
        ctx, p, errs = open_card(b, db, 390, 844, 'dark', lang)
        p.evaluate("(function(){ var w=document.getElementById('jawWrap'); w.scrollLeft = (document.documentElement.dir==='rtl' ? -1 : 1) * 260; renderTeeth(); })()"); p.wait_for_timeout(300)   # رسمٌ والمخططُ ممرَّر (تحديثٌ لحظي مثلاً)
        L = layer(p)
        ok('chart[phone·%s]: بعد التمرير كلُّ طرفٍ ما زال على مرساة سنّه' % lang, L is not None and len(L) == 2 and all(x[1] <= 3 and x[2] <= 3 and x[3] for x in L), L)
        ok('chart[phone·%s]: الطبقةُ لا توسّع الصفحة' % lang, p.evaluate("document.scrollingElement.scrollWidth - window.innerWidth") <= 1)
        if os.environ.get('ORTH_SHOTS'):
            p.evaluate("document.getElementById('jawWrap').scrollIntoView({block:'center'})"); p.wait_for_timeout(200)
            p.screenshot(path=os.path.join(os.environ['ORTH_SHOTS'], 'j6-chart-phone-%s.png' % lang), full_page=False)
        ok('chart[phone·%s]: بلا أخطاء صفحة' % lang, errs == [], errs)
        ctx.close()
    db = mk_db(sessions=[], cases=[case(arches='both', brackets={'16': 'band', '13': 'off'})])
    db.t['ortho_visits'] = [visit_row('V1', '2026-04-10', wire_u='SS 0.017x0.025', wire_l='NiTi 0.016', elastics=[{'kind': 'class2', 'side': 'both'}])]
    ctx, p, errs = open_card(b, db)
    if os.environ.get('ORTH_SHOTS'):
        p.evaluate("document.getElementById('jawWrap').scrollIntoView({block:'center'})"); p.wait_for_timeout(200)
        p.screenshot(path=os.path.join(os.environ['ORTH_SHOTS'], 'j6-chart-desk.png'), full_page=False)
    ok('chart[desk]: سلكا الفكين بالشريحة والمطاطُ مرسوم', 'SS 0.017x0.025' in chips(p) and 'NiTi 0.016' in chips(p) and layer(p) and len(layer(p)) == 2, [chips(p), layer(p)])
    ctx.close()

def sc_reload(b):
    db = mk_db(cases=[case(status='retention', retention_on='2026-11-01')])
    ctx, p, errs = open_card(b, db)
    seen = p.evaluate("(function(){return [typeof orthCasesList==='function'&&orthCasesList().length];})()")
    ok('reload: ملفُّ التثبيت معروفٌ عند أول رسم — لا سلك', wires(p) == 0 and seen == [1] and 'مرحلة التثبيت' in banner(p), [wires(p), seen, banner(p)])
    ctx.close()
    db = mk_db(cases=[case(status='finished', retention_on='2026-06-01', ended_on='2026-09-01')], sessions=[sess('S1', 'U', '2026-03-10'), sess('S2', 'L', '2026-10-05')])
    ctx, p, errs = open_card(b, db)
    ok('reload: جلسةٌ سُجّلت بعد فكّ الجهاز تُرسم (سفلي) والقديمةُ لا (علوي)', wires(p) == 0 and wires(p, 'lowerJaw') > 10, [wires(p), wires(p, 'lowerJaw')])
    ctx.close()
    db = mk_db()
    ctx, p, errs = open_card(b, db)
    ok('reload: بلا ملفٍّ السلكُ والشريحةُ كما كانا (اسمُ العلاج · الفك · المدّة)', wires(p) > 10 and banner(p) == 'تقويم ثابت · الفك العلوي · 18 شهر | 🙈 إخفاء التقويم', banner(p))   # ج6: زرُّ الإخفاء مع كلِّ رسمِ تقويم
    ok('reload: بلا أخطاء صفحة', errs == [], errs)
    ctx.close()

def sc_guard(b):
    # ── وضعُ القراءة ──
    db = mk_db(cases=[case()]); db.rpc['my_subscription_state'] = {'level': 'read', 'plan': 'pro', 'status': 'expired'}
    ctx, p, errs = open_card(b, db)
    tab(p)
    vis = p.evaluate("Array.prototype.map.call(document.querySelectorAll('#orthActions button'), function(x){return [(x.getAttribute('onclick')||'').split('(')[0], getComputedStyle(x).display];})")
    ok('guard: بوضع القراءة أزرارُ الكتابة كلُّها مخفيّة (الطباعةُ وحدها تبقى) والملفُّ مقروء', p.evaluate("document.documentElement.getAttribute('data-sub-level')") == 'read' and len(vis) == 5
       and all((d != 'none') == (fn == 'orthPrint') for fn, d in vis) and 'علاج فعّال' in body(p), vis)
    p.evaluate("(function(){ orthDxOpen(); orthStatusOpen(); orthCaseOpen('edit'); })()"); p.wait_for_timeout(250)
    ok('guard: النداءُ المباشر بوضع القراءة لا يفتح نافذة', p.locator('#orthDxModal.open, #orthStatusModal.open, #orthCaseModal.open').count() == 0)
    p.evaluate("(function(){ orthCaseDelete(); })()"); p.wait_for_timeout(300)   # بلا انتظار الوعد: حوارٌ ينتظر المستخدم لا يُستدعى بـevaluate المنتظر (#698)
    ok('guard: الحذفُ بوضع القراءة لا يسأل ولا يكتب', p.locator('.sy-dialog').count() == 0 and len(db.t['ortho_cases']) == 1 and not writes_of(db, 'ortho_cases'))
    ctx.close()
    # ── العرضُ التاريخي ──
    db = mk_db(cases=[case()])
    ctx, p, errs = open_card(b, db)
    p.evaluate("(function(){ window.__historyMode = true; renderTeeth(); orthDxOpen(); })()"); p.wait_for_timeout(250)
    ok('guard: بالعرض التاريخي لا تعديلَ ولا شريحةَ ملف', p.locator('#orthDxModal.open').count() == 0 and any('عرض تاريخي' in x for x in toasts(p)) and 'ملف التقويم' not in banner(p), banner(p))
    ctx.close()
    # ── جدولٌ غائب (العميلُ قبل الهجرة) ──
    db = mk_db()
    ctx = ctx_for(b, db)
    ctx.route('**/rest/v1/ortho_cases**', lambda rt: rt.fulfill(status=404, content_type='application/json', body=json.dumps({'code': 'PGRST205', 'message': "Could not find the table 'public.ortho_cases' in the schema cache"})))
    ctx, p, errs = open_card(b, db, ctx=ctx)
    tab(p)
    ok('guard: جدولٌ غائب ⇒ السلكُ كما كان، ورسالةُ تحديث القاعدة بدل زرّ الفتح، وبلا أخطاء', wires(p) > 10 and 'يحتاج تحديث قاعدة البيانات' in body(p) and p.locator('#orthBody button').count() == 0 and errs == [], [body(p), errs])
    ctx.close()

    # ── القراءةُ فشلت (انقطاع): ليست «لا ملف» ──
    db = mk_db(cases=[case(status='retention', retention_on='2026-11-01')])
    ctx = ctx_for(b, db)
    ctx.route('**/rest/v1/ortho_cases**', lambda rt: rt.fulfill(status=500, content_type='application/json', body=json.dumps({'code': 'XX000', 'message': 'upstream timeout'})))
    ctx, p, errs = open_card(b, db, ctx=ctx)
    tab(p)
    ok('guard: قراءةٌ فاشلة ⇒ «تعذّر تحميل ملف التقويم» بلا زرّ فتح، وبلا أخطاء', 'تعذّر تحميل ملف التقويم' in body(p) and p.locator('#orthBody button').count() == 0 and errs == [], [body(p), errs])
    p.evaluate("(function(){ orthCaseOpen('new'); })()"); p.wait_for_timeout(200)
    ok('guard: فتحُ ملفٍّ جديد يُرفض والقراءةُ فاشلة', p.locator('#orthCaseModal.open').count() == 0 and any('تعذّر تحميل' in x for x in toasts(p)))
    ctx.close()

def sc_demo(b):
    db = mk_db()
    ctx, p, errs = open_card(b, db, pid='demo')
    tab(p)
    p.click('#orthBody button:has-text("فتح ملف تقويم")'); p.wait_for_selector('#orthCaseModal.open')
    p.select_option('#orthCaseStatus', 'active'); set_date(p, '#orthCaseStart', '2026-10-01'); p.click('#orthCaseModal .btn-save-m')
    p.wait_for_function("!document.getElementById('orthCaseModal').classList.contains('open')")
    ok('demo: الملفُّ يُفتح بالبطاقة التجريبية ويُعرض', 'علاج فعّال' in body(p), body(p))
    ok('demo: لا كتابةَ ولا قراءةَ لملف التقويم تصل القاعدة', not writes_of(db, 'ortho_cases') and not [1 for (t, q) in db.reads if t == 'ortho_cases'], [w for w in db.writes if w[0] == 'ortho_cases'])
    ok('demo: بلا أخطاء صفحة', errs == [], errs)
    ctx.close()

AR_LEFT = """(function(sel){
  var out=[], AR=/[\\u0600-\\u06FF]/, roots=document.querySelectorAll(sel);
  roots.forEach(function(root){
    var w=document.createTreeWalker(root, NodeFilter.SHOW_TEXT), n;
    while((n=w.nextNode())){ var pe=n.parentElement; if(!pe||pe.closest('[data-i18n-skip],textarea,script,style')) continue; if(AR.test(n.nodeValue)) out.push(n.nodeValue.trim().slice(0,60)); }
    root.querySelectorAll('[placeholder],[title],[aria-label]').forEach(function(e){ ['placeholder','title','aria-label'].forEach(function(a){ var v=e.getAttribute(a); if(v&&AR.test(v)) out.push(a+': '+v.slice(0,60)); }); });
  });
  return out; })"""
INSIDE = """(function(a){ var box=document.querySelector(a[0]).getBoundingClientRect(), bad=[];
  document.querySelectorAll(a[1]).forEach(function(e){ var r=e.getBoundingClientRect(); if(r.width===0||r.height===0) return; if(r.left<box.left-1||r.right>box.right+1||r.top<box.top-1||r.bottom>box.bottom+1) bad.push((e.textContent||'').trim().slice(0,20)+' '+Math.round(r.left)+'..'+Math.round(r.right)+' in '+Math.round(box.left)+'..'+Math.round(box.right)); });
  return bad; })"""
def sc_looks(b, combos=None):
    combos = combos or [(d, t, l) for d in ('desk', 'phone') for t in ('light', 'dark') for l in ('ar', 'en')]
    for dev, theme, lang in combos:
        w, h = (1366, 768) if dev == 'desk' else (390, 844)
        tag = 'looks[%s·%s·%s]: ' % (dev, theme, lang)
        db = mk_db(cases=[case(), case('C0', status='finished', started_on='2023-01-10', retention_on='2024-06-01', ended_on='2025-06-01', created_at='2023-01-10T09:00:00Z')])
        db.t['ortho_visits'] = [visit_row('V1', '2026-03-10', wire_u='NiTi 0.012', done=['wire_change'], next_weeks=4),
                                visit_row('V2', '2026-04-10', wire_u='NiTi 0.014', elastics=[{'kind': 'class2', 'side': 'both', 'size': '3/16 4.5oz', 'hours': 22}], done=['wire_change', 'rebond', 'power_chain'], hygiene='fair', cooperation='good', next_weeks=6)]
        db.t['ortho_cases'][0].update(plan_type='extraction', plan_anchorage='max', plan_extract=[14, 24, 34, 44], plan_goals='تصحيح البروز وإغلاق الفراغات', plan_mechanics='رصف وتسوية ثم إغلاق فراغات ثم إنهاء', plan_retention='مثبت ثابت 3-3',
                                      plan_notes=None, surg_needed=True, surg_stage='pre', surg_procedures=['lefort1', 'bsso', 'genioplasty'], surg_moves='تقديم الفك العلوي 4 ملم', surg_surgeon='د. سامي', surg_date=None, surg_notes=None)
        db.t['patient_documents'] = [photo_row('PB', 'before', 'intra_front', '2026-03-01T10:00:00Z'), photo_row('PE', 'during', 'intra_front', '2026-09-01T10:00:00Z')]
        ctx = ctx_for(b, db, w, h, theme, lang); storage_routes(ctx, [])
        ctx, p, errs = open_card(b, db, w, h, theme, lang, ctx=ctx)
        tab(p); p.wait_for_timeout(300)
        over = p.evaluate("document.scrollingElement.scrollWidth - window.innerWidth")
        ok(tag + 'لا تمريرَ أفقياً للصفحة', over <= 1, over)
        ok(tag + 'التبويباتُ الداخلية منسَّقة (الأنماطُ مطبَّقة بهذا العرض)', p.evaluate("[getComputedStyle(document.getElementById('orthSubtabs')).display, getComputedStyle(document.querySelector('.orth-subtab')).borderTopWidth]") == ['flex', '0px'])
        ok(tag + 'أزرارُ الملف (والحذف) ظاهرةٌ داخل بطاقتها', p.evaluate(INSIDE, ['#tab-ortho .card', '#orthActions button']) == [] and p.locator('#orthActions button.exit').is_visible(), p.evaluate(INSIDE, ['#tab-ortho .card', '#orthActions button']))
        ok(tag + 'الصناديقُ والتبويباتُ الداخلية وقائمةُ الملفات داخل البطاقة', p.evaluate(INSIDE, ['#tab-ortho .card', '#orthBody .orth-box, .orth-subtab, .orth-hist-row, .orth-brief-cell']) == [])
        if os.environ.get('ORTH_SHOTS'): p.evaluate("document.querySelector('.orth-cost') && document.querySelector('.orth-cost').scrollIntoView({block:'center'})"); p.wait_for_timeout(80); p.screenshot(path=os.path.join(os.environ['ORTH_SHOTS'], 'j8-cost-%s-%s-%s.png' % (dev, theme, lang)), full_page=False)
        if lang == 'en':
            left = p.evaluate(AR_LEFT, '#tab-ortho, #tabBtnOrtho')
            ok(tag + 'التبويبُ إنجليزيٌّ كلُّه («شهر» = months · «من» = of)', left == [] and p.locator('#tabBtnOrtho').inner_text().strip() == 'Orthodontics' and ' months of 18 months' in body(p), [left, body(p)[:200]])
        else:
            ok(tag + 'التبويبُ عربيٌّ بتسمياته', p.locator('#tabBtnOrtho').inner_text().strip() == 'التقويم' and 'الحالة باختصار' in body(p))
        p.click('.orth-subtab[data-sub="visits"]'); p.wait_for_timeout(200)
        ok(tag + 'الزيارات: المسارُ والبطاقاتُ وأزرارُ الصف داخل البطاقة وبلا تمرير أفقي', p.evaluate(INSIDE, ['#tab-ortho .card', '#orthBody .orth-box, #orthBody .orth-visit, #orthBody .orth-step, #orthBody .orth-visit-acts button, #orthBody .orth-vbar button']) == []
           and p.evaluate("document.scrollingElement.scrollWidth - window.innerWidth") <= 1 and p.locator('.orth-visit-acts button.exit').first.is_visible(), p.evaluate(INSIDE, ['#tab-ortho .card', '#orthBody .orth-step, #orthBody .orth-visit-acts button']))
        if lang == 'en':
            left = p.evaluate(AR_LEFT, '#tab-ortho')
            ok(tag + 'الزياراتُ إنجليزيةٌ كلُّها (والسهمُ معكوس)', left == [] and 'in 6 weeks' in body(p) and '22 hours a day' in body(p) and '→' in p.locator('.orth-track-row').first.inner_text() and '←' not in body(p), [left, body(p)[-420:]])
        p.click('.orth-subtab[data-sub="appliance"]'); p.wait_for_timeout(200)
        ok(tag + 'الجهاز: الصندوقُ والمفتاحُ وزرُّ التعديل داخل البطاقة، والمخطّطُ يمرَّر داخل إطاره لا بالصفحة', p.evaluate(INSIDE, ['#tab-ortho .card', '#orthBody .orth-box, #orthBody .orth-app-scroll, #orthBody .orth-app-key, #orthBody .orth-vbar button']) == []
           and p.evaluate("document.scrollingElement.scrollWidth - window.innerWidth") <= 1 and p.locator('.orth-app-svg .orth-t').count() == 32 and p.locator('#orthBody button:has-text("' + ('Edit brackets' if lang == 'en' else 'تعديل الحاصرات') + '")').is_visible(),
           p.evaluate(INSIDE, ['#tab-ortho .card', '#orthBody .orth-box, #orthBody .orth-app-scroll, #orthBody .orth-app-key, #orthBody .orth-vbar button']))
        ok(tag + 'الجهاز: تسميتا الجانبين كاملتان داخل المخطّط (يمينُ المريض يسارَ الشاشة)', p.evaluate("(function(){var s=document.querySelector('.orth-app-svg').getBoundingClientRect(),t=document.querySelectorAll('.orth-app-side');var a=t[0].getBoundingClientRect(),b=t[1].getBoundingClientRect();return a.left>=s.left-1&&b.right<=s.right+1&&a.right<b.left&&a.width>20&&b.width>20;})()"))
        if os.environ.get('ORTH_SHOTS'): p.screenshot(path=os.path.join(os.environ['ORTH_SHOTS'], 'j3-app-%s-%s-%s.png' % (dev, theme, lang)), full_page=False)
        if lang == 'en':
            left = p.evaluate(AR_LEFT, '#tab-ortho')
            ok(tag + 'الجهازُ إنجليزيٌّ كلُّه', left == [] and 'Bracket' in body(p) and 'Edit brackets' in body(p), [left, body(p)[:300]])
        p.click('.orth-subtab[data-sub="photos"]'); p.wait_for_timeout(350)
        ok(tag + 'الصور: صناديقُ المراحل وبطاقاتُ الصور وأزرارُها وصفُّ الإضافة داخل البطاقة وبلا تمرير أفقي', p.evaluate(INSIDE, ['#tab-ortho .card', '#orthBody .orth-box, #orthBody .orth-ph, #orthBody .orth-ph-x, #orthBody .orth-ph-add > *:not([hidden]), #orthBody .orth-cmp']) == []
           and p.evaluate("document.scrollingElement.scrollWidth - window.innerWidth") <= 1 and p.locator('.orth-ph[data-photo]').count() == 2 and p.locator('.orth-cmp').count() == 1,
           p.evaluate(INSIDE, ['#tab-ortho .card', '#orthBody .orth-box, #orthBody .orth-ph, #orthBody .orth-ph-x, #orthBody .orth-ph-add > *:not([hidden]), #orthBody .orth-cmp']))
        if os.environ.get('ORTH_SHOTS'): p.screenshot(path=os.path.join(os.environ['ORTH_SHOTS'], 'j4-ph-%s-%s-%s.png' % (dev, theme, lang)), full_page=False)
        if lang == 'en':
            left = p.evaluate(AR_LEFT, '#tab-ortho')
            ok(tag + 'الصورُ إنجليزيةٌ كلُّها', left == [] and 'Before treatment' in body(p) and 'Compare two stages' in body(p), [left, body(p)[:300]])
        for sname, must in (('plan', 'Extraction treatment'), ('surg', 'Pre-surgical orthodontics')):
            p.click('.orth-subtab[data-sub="%s"]' % sname); p.wait_for_timeout(200)
            ok(tag + sname + ': الصندوقُ وزرُّ التعديل داخل البطاقة وبلا تمرير أفقي', p.evaluate(INSIDE, ['#tab-ortho .card', '#orthBody .orth-box, #orthBody .orth-vbar button, #orthBody .sess-chip']) == []
               and p.evaluate("document.scrollingElement.scrollWidth - window.innerWidth") <= 1, p.evaluate(INSIDE, ['#tab-ortho .card', '#orthBody .orth-box, #orthBody .orth-vbar button, #orthBody .sess-chip']))
            if os.environ.get('ORTH_SHOTS'): p.screenshot(path=os.path.join(os.environ['ORTH_SHOTS'], 'j5-%s-%s-%s-%s.png' % (sname, dev, theme, lang)), full_page=False)
            if lang == 'en':
                left = p.evaluate(AR_LEFT, '#tab-ortho')
                ok(tag + sname + ' إنجليزيٌّ كلُّه', left == [] and must in body(p), [left, body(p)[:300]])
        p.click('.orth-subtab[data-sub="dx"]'); p.wait_for_timeout(200)
        ok(tag + 'صناديقُ التشخيص داخل البطاقة وبلا تمرير أفقي', p.evaluate(INSIDE, ['#tab-ortho .card', '#orthBody .orth-box']) == [] and p.evaluate("document.scrollingElement.scrollWidth - window.innerWidth") <= 1)
        if lang == 'en': ok(tag + 'التشخيصُ إنجليزيٌّ كلُّه', p.evaluate(AR_LEFT, '#tab-ortho') == [], p.evaluate(AR_LEFT, '#tab-ortho'))
        for btn, modal in (('تعديل التشخيص', 'orthDxModal'), ('بيانات الملف', 'orthCaseModal'), ('تغيير الحالة', 'orthStatusModal'), ('زيارة', 'orthVisitModal'), ('خطة', 'orthPlanModal'), ('جراحة', 'orthPlanModal')):
            if modal == 'orthVisitModal': p.evaluate("(function(){ orthVisitOpen('V2'); })()")
            elif modal == 'orthPlanModal': p.evaluate("(function(m){ orthPlanOpen(m); })", 'surg' if btn == 'جراحة' else 'plan')
            else: p.evaluate("(function(t){var bs=document.querySelectorAll('#orthActions button');for(var i=0;i<bs.length;i++){if((bs[i].getAttribute('onclick')||'').indexOf(t)>-1){bs[i].click();return;}}})",
                       {'orthDxModal': 'orthDxOpen', 'orthCaseModal': 'orthCaseOpen', 'orthStatusModal': 'orthStatusOpen'}[modal])
            p.wait_for_selector('#%s.open' % modal); p.wait_for_timeout(250)
            box = p.evaluate("(function(id){var r=document.querySelector('#'+id+' .modal-box').getBoundingClientRect();return [r.left,r.top,r.right,r.bottom,window.innerWidth,window.innerHeight];})", modal)
            ok(tag + modal + ' داخل الشاشة', box[0] >= -1 and box[1] >= -1 and box[2] <= box[4] + 1 and box[3] <= box[5] + 1, box)
            ok(tag + modal + ': زرّا التذييل ظاهران داخل النافذة', p.evaluate(INSIDE, ['#%s .modal-box' % modal, '#%s .modal-foot button' % modal]) == [] and p.locator('#%s .btn-save-m' % modal).is_visible())
            ok(tag + modal + ': الحقولُ لا تخرج عن جسم النافذة أفقياً', p.evaluate("(function(id){var b=document.querySelector('#'+id+' .modal-body');return b.scrollWidth-b.clientWidth;})", modal) <= 1)
            if lang == 'en':
                left = p.evaluate(AR_LEFT, '#' + modal)
                ok(tag + modal + ' إنجليزيةٌ كلُّها', left == [], left)
            p.click('#%s .modal-close' % modal); p.wait_for_timeout(120)
        # ج7: زيارةٌ جديدة — تلميحُ الحالي وأزرارُ حالة المطاط داخل النافذة، ثم «تغيير المطاط»
        p.evaluate("(function(){ orthVisitOpen(); })()"); p.wait_for_selector('#orthVisitModal.open'); p.wait_for_timeout(200)
        ok(tag + 'زيارةٌ جديدة: أزرارُ المطاط الثلاثة وتلميحُ الحالي داخل النافذة', p.evaluate(INSIDE, ['#orthVisitModal .modal-body', '#orthVisitElModes button, #orthVisitElNow, #orthVisitWireUNow']) == []
           and p.locator('#orthVisitElModes button').count() == 3 and p.locator('#orthVisitWireUNow').is_visible(), p.evaluate(INSIDE, ['#orthVisitModal .modal-body', '#orthVisitElModes button, #orthVisitElNow, #orthVisitWireUNow']))
        p.click('#orthVisitElModes [data-elmode="set"]'); p.wait_for_timeout(120)
        ok(tag + 'زيارةٌ جديدة: «تغيير المطاط» وسطرُه داخل النافذة وبلا تمرير أفقي', p.evaluate("(function(){var b=document.querySelector('#orthVisitModal .modal-body');return b.scrollWidth-b.clientWidth;})()") <= 1
           and p.evaluate("(function(){var b=document.querySelector('#orthVisitModal .modal-body').getBoundingClientRect(),bad=[];document.querySelectorAll('#orthVisitEls .orth-el-row > *, #orthVisitElAdd, #orthVisitElModes button').forEach(function(e){var r=e.getBoundingClientRect();if(r.width&&(r.left<b.left-1||r.right>b.right+1))bad.push(e.className);});return bad;})()") == [])
        ok(tag + 'زيارةٌ جديدة: لا نصَّ مقطوعاً بسطر المطاط (أعرضُ نوعٍ وموضع · القياس · ساعة/يوم · السنّان)', p.evaluate(EL_FIT) == [], p.evaluate(EL_FIT))
        p.evaluate("orthVisitElModes.scrollIntoView({block:'start'})"); p.wait_for_timeout(100)
        if lang == 'en':
            left = p.evaluate(AR_LEFT, '#orthVisitModal')
            ok(tag + 'زيارةٌ جديدة إنجليزيةٌ كلُّها', left == [] and 'Current:' in p.locator('#orthVisitModal').inner_text() and 'Stop elastics' in p.locator('#orthVisitModal').inner_text(), left)
        if os.environ.get('ORTH_SHOTS'): p.screenshot(path=os.path.join(os.environ['ORTH_SHOTS'], 'j7-visit-%s-%s-%s.png' % (dev, theme, lang)), full_page=False)
        p.click('#orthVisitModal .modal-close'); p.wait_for_timeout(120)
        if lang == 'en':
            p.click('.tab >> nth=0'); p.wait_for_timeout(200)
            ok(tag + 'شريحةُ الملف فوق المخطط إنجليزية', 'Orthodontic file · Active treatment' in banner(p), banner(p))
        ok(tag + 'بلا أخطاء صفحة', errs == [], errs)
        ctx.close()

def sc_blank(b):
    """ج7 (M253): زيارةُ «تلصيق حاصرة» بعد زيارةِ مطاطٍ متصالب لا تكرّر المطاط، والمطاطُ الحالي يبقى"""
    db = mk_db(cases=[case()])
    db.t['ortho_visits'] = [dict(id='V1', doctor_id=UID, patient_id='P1', case_id='C1', visit_date='2026-03-10', created_at='2026-03-10T09:00:00Z', wire_u='NiTi 0.016', wire_l=None,
                                 elastics=[{'kind': 'cross', 'side': 'right', 'size': '1/4', 'hours': 22}], elastics_set=True, done=['elastics'], next_weeks=6, next_plan='x', notes='قديمة', provider_id='D0')]
    ctx, p, errs = open_card(b, db)
    tab(p); p.click('.orth-subtab[data-sub="visits"]'); p.wait_for_timeout(200)
    open_visit(p)
    ok('blank: لا شيء من الزيارة السابقة بالنموذج (سلك · مطاط · مدّة · خطة · ملاحظات · ما تمّ)', p.evaluate("[orthVisitWireU.value, document.querySelectorAll('.orth-el-row').length, orthVisitWeeks.value, orthVisitPlan.value, orthVisitNotes.value, document.querySelectorAll('#orthVisitDone .on').length]") == ['', 0, '', '', '', 0])
    ok('blank: الحاليُّ ظاهرٌ تلميحاً (السلك والمطاط المتصالب)', 'NiTi 0.016' in p.locator('#orthVisitWireUNow').inner_text() and 'متصالب' in p.locator('#orthVisitElNow').inner_text(), p.locator('#orthVisitElNow').inner_text())
    p.click('#orthVisitDone [data-done="rebond"]'); p.click('#orthVisitModal .btn-save-m'); p.wait_for_function("!document.getElementById('orthVisitModal').classList.contains('open')")
    d = writes_of(db, 'ortho_visits')[-1][1]
    ok('blank: زيارةُ التلصيق تُحفظ وحدها: بلا سلك وبلا مطاط و«بلا تغيير»', d.get('wire_u') is None and d.get('elastics') == [] and d.get('elastics_set') is False and d.get('done') == ['rebond'] and d.get('next_weeks') is None, d)
    v = p.locator('.orth-visit[data-visit]').first.inner_text()
    ok('blank: صفُّ الزيارة لا يعرض مطاطاً ولا «إيقاف»', 'متصالب' not in v and 'إيقاف المطاط' not in v, v)
    p.click('.orth-subtab[data-sub="summary"]'); p.wait_for_timeout(150)
    ok('blank: المطاطُ المتصالب ما زال الحالي', 'متصالب' in body(p))
    p.click('.orth-subtab[data-sub="visits"]'); p.wait_for_timeout(150)
    open_visit(p); p.click('#orthVisitElModes [data-elmode="set"]'); p.click('.orth-el-row .orth-el-x'); p.click('#orthVisitModal .btn-save-m'); p.wait_for_timeout(250)
    ok('blank: «تغيير المطاط» بلا سطر يُرفض بلا كتابة', any('إيقاف المطاط' in x for x in toasts(p)) and len(writes_of(db, 'ortho_visits')) == 1)
    p.click('#orthVisitElModes [data-elmode="stop"]'); p.click('#orthVisitModal .btn-save-m'); p.wait_for_function("!document.getElementById('orthVisitModal').classList.contains('open')")
    d = writes_of(db, 'ortho_visits')[-1][1]
    ok('blank: «إيقاف المطاط» وحده زيارة: قائمةٌ فارغة تُحسب', d.get('elastics') == [] and d.get('elastics_set') is True, d)
    ok('blank: صفُّ الإيقاف يقول «إيقاف المطاط»', 'إيقاف المطاط' in p.locator('.orth-visit[data-visit]').first.inner_text())
    p.click('.orth-subtab[data-sub="summary"]'); p.wait_for_timeout(150)
    ok('blank: بعد الإيقاف لا مطاطَ حالياً', 'متصالب' not in body(p))
    ok('blank: بلا أخطاء صفحة', errs == [], errs)
    ctx.close()

def plan_row(pid='PL1', **kw):
    r = {'id': pid, 'doctor_id': UID, 'patient_id': 'P1', 'title': 'أقساط التقويم', 'total': 5000000, 'installment_amount': 500000, 'currency': 'SYP', 'frequency': 'monthly',
         'start_date': '2026-03-10', 'status': 'active', 'notes': None, 'created_at': '2026-03-10T09:00:00Z'}
    r.update(kw); return r
def pick(p, text):
    p.wait_for_selector('.sy-dialog'); p.locator('.sy-dialog .sy-dialog-choice', has_text=text).first.click(); p.wait_for_timeout(250)
def sc_fee(b):
    """ج8 (M254): رسمُ الزيارة — جلسةٌ مستقلة · إضافةٌ لخطة الأقساط · لاحقاً، والمالُ بنافذة الجلسة وحدها"""
    db = mk_db(cases=[case()]); db.t['ortho_visits'] = []; db.t['payment_plans'] = [plan_row()]
    ctx, p, errs = open_card(b, db)
    tab(p); p.click('.orth-subtab[data-sub="visits"]'); p.wait_for_timeout(150)
    # ── مبلغٌ غير صحيح يُرفض قبل أي كتابة ──
    open_visit(p)
    ok('fee: خانةُ الرسم ظاهرةٌ فارغة بالزيارة الجديدة', p.locator('#orthVisitPriceGroup').is_visible() and p.evaluate("orthVisitPrice.value") == '')
    p.click('#orthVisitDone [data-done="rebond"]'); p.fill('#orthVisitPrice', '12.5'); p.click('#orthVisitModal .btn-save-m'); p.wait_for_timeout(250)
    ok('fee: ليرةٌ بكسور تُرفض بلا كتابة', any('رسم الزيارة غير صحيح' in x for x in toasts(p)) and not writes_of(db, 'ortho_visits'))
    # ── جلسةٌ مستقلة ──
    p.fill('#orthVisitPrice', '150000'); p.click('#orthVisitModal .btn-save-m')
    p.wait_for_selector('.sy-dialog'); dlg = p.locator('.sy-dialog').inner_text()
    ok('fee: بعد حفظ الزيارة يُسأل: جلسة مستقلة · إضافة لخطة الأقساط (بعنوانها) · لاحقاً', len(writes_of(db, 'ortho_visits')) == 1 and 'جلسة مستقلة' in dlg and 'إضافة لخطة الأقساط' in dlg and 'أقساط التقويم' in dlg and 'لاحقاً' in dlg, dlg)
    ok('fee: الزيارةُ نفسها لا تحمل مالاً (لا سعرَ ولا جلسة)', all(k not in writes_of(db, 'ortho_visits')[0][1] for k in ('price', 'cost', 'session_id')), writes_of(db, 'ortho_visits')[0][1])
    pick(p, 'جلسة مستقلة'); p.wait_for_selector('#sessionModal.open'); p.wait_for_timeout(400)
    f = p.evaluate("[sType.value, sDesc.value, sCost.value, sDate.value]")
    ok('fee: نافذةُ الجلسة القائمة تُفتح معبّأة (أخرى · زيارة تقويم · المبلغ · تاريخ الزيارة)', f == ['_other', 'زيارة تقويم', '150000', p.evaluate("orthToday()")], f)
    ok('fee: لا كتابةَ ماليةً قبل أن يحفظ الطبيبُ الجلسة', not writes_of(db, 'ledger_sessions'))
    p.click('#sessionModal .btn-save-m'); p.wait_for_function("!document.getElementById('sessionModal').classList.contains('open')"); p.wait_for_timeout(500)
    ls = writes_of(db, 'ledger_sessions'); ov = writes_of(db, 'ortho_visits')
    sid = ls[0][1].get('id') if ls else None
    new_s = [x for x in db.t['ledger_sessions'] if x.get('cost') == 150000]
    ok('fee: الجلسةُ كُتبت بمسارها (150000 ل.س · زيارة تقويم) ثم رُبطت بالزيارة PATCH بمالكها', len(ls) >= 1 and ls[0][0] == 'POST' and ls[0][1].get('cost') == 150000 and ls[0][1].get('type') == 'زيارة تقويم'
       and len(new_s) == 1 and ov[-1][0] == 'PATCH' and ov[-1][1] == {'session_id': new_s[0]['id']} and ov[-1][2].get('doctor_id') == 'eq.' + UID, [ls[:1], ov[-1:]])
    ok('fee: النداءُ لمرةٍ واحدة يُفرَّغ بعد الحفظ', p.evaluate("window.SyAfterSessionSaveOnce") is None)
    ok('fee: صفُّ الزيارة يعرض «💰 150,000»، والصندوقُ لا يعرض زرَّ الرسم', '150,000' in p.locator('.orth-visit[data-visit]').first.inner_text() and p.locator('.orth-visit[data-visit] .orth-vfee-btn').count() == 0, p.locator('.orth-visit[data-visit]').first.inner_text())
    # ── التعديل: الرسمُ مسجّل ⇒ لا خانة، وسطرُ «مسجّل بجلسة» ──
    p.locator('.orth-visit[data-visit] button[aria-label="تعديل الزيارة"]').first.click(); p.wait_for_selector('#orthVisitModal.open'); p.wait_for_timeout(150)
    ok('fee: زيارةٌ برسمٍ مسجّل: لا خانةَ رسم، وسطرٌ بالمبلغ يُحيل لسجل الجلسات', not p.locator('#orthVisitPriceGroup').is_visible() and '150,000' in p.locator('#orthVisitPriceLinked').inner_text())
    p.click('#orthVisitModal .modal-close'); p.wait_for_timeout(150)
    # ── إضافةٌ لخطة الأقساط ──
    open_visit(p)
    ok('fee: الزيارةُ التالية تبدأ بخانة رسمٍ فارغة', p.evaluate("orthVisitPrice.value") == '' and p.locator('#orthVisitPriceGroup').is_visible())
    p.click('#orthVisitDone [data-done="ligature"]'); p.fill('#orthVisitPrice', '200000'); p.click('#orthVisitModal .btn-save-m')
    pick(p, 'إضافة لخطة الأقساط'); p.wait_for_selector('#sessionModal.open'); p.wait_for_timeout(400)
    n_ls = len(writes_of(db, 'ledger_sessions'))
    p.click('#sessionModal .btn-save-m'); p.wait_for_selector('#planModal.open'); p.wait_for_timeout(300)
    ok('fee: بعد الجلسة تُفتح خطةُ الأقساط للتعديل بإجماليٍّ زِيدَ بالرسم — بلا حفظٍ عن الطبيب', p.evaluate("planTotal.value") == '5200000' and not writes_of(db, 'payment_plans') and len(writes_of(db, 'ledger_sessions')) > n_ls,
       [p.evaluate("planTotal.value"), writes_of(db, 'payment_plans')])
    p.click('#planSaveBtn'); p.wait_for_timeout(500)
    pw_ = writes_of(db, 'payment_plans')
    ok('fee: حفظُ الطبيب للخطة PATCH بالإجمالي الجديد والقسطُ كما هو', len(pw_) == 1 and pw_[0][0] == 'PATCH' and pw_[0][1].get('total') == 5200000 and pw_[0][1].get('installment_amount') == 500000, pw_)
    # ── بلا مبلغ: لا سؤال · زرُّ 💰 ثم «لاحقاً» لا يكتب ──
    open_visit(p); p.click('#orthVisitDone [data-done="activation"]'); p.click('#orthVisitModal .btn-save-m'); p.wait_for_function("!document.getElementById('orthVisitModal').classList.contains('open')"); p.wait_for_timeout(300)
    ok('fee: زيارةٌ بلا رسمٍ لا تسأل', p.locator('.sy-dialog').count() == 0)
    w0 = len(db.writes)
    p.locator('.orth-visit[data-visit] .orth-vfee-btn').first.click(); p.wait_for_selector('.sy-dialog'); p.locator('.sy-dialog button:has-text("لاحقاً")').click(); p.wait_for_timeout(300)
    ok('fee: زرُّ 💰 يسأل، و«لاحقاً» لا يكتب شيئاً', len([w for w in db.writes[w0:] if w[0] != 'audit_log']) == 0)
    # ── نافذةُ الجلسة من مكانٍ آخر لا تربط شيئاً ──
    p.locator('.orth-visit[data-visit] .orth-vfee-btn').first.click(); pick(p, 'جلسة مستقلة'); p.wait_for_selector('#sessionModal.open'); p.click('#sessionModal .modal-close'); p.wait_for_timeout(150)
    p.evaluate("(function(){ openSessionModal(); })()"); p.wait_for_timeout(300)
    ok('fee: إلغاءُ نافذة الجلسة ثم فتحُها لغرضٍ آخر يمسح الربطَ المعلّق', p.evaluate("window.SyAfterSessionSaveOnce") is None)
    p.click('#sessionModal .modal-close'); p.wait_for_timeout(150)
    # ── صندوقُ الحساب ──
    p.click('.orth-subtab[data-sub="summary"]'); p.wait_for_timeout(200); t = p.locator('.orth-cost').inner_text()
    ok('fee: صندوقُ «الحساب»: جلسةُ التقويم · رسومُ الزيارات (350,000 بزيارتين) · الخطةُ بإجماليها الجديد · زرُّ تعديلها', '5,000,000' in t and '350,000' in t and 'زيارات برسم' in t and '5,200,000' in t and 'تعديل خطة الأقساط' in t, t)
    p.click('.orth-subtab[data-sub="visits"]'); p.wait_for_timeout(150)
    linked = p.locator('.orth-visit[data-visit]:has(.orth-vfee)').first
    linked.locator('button[aria-label="حذف الزيارة"]').click(); p.wait_for_selector('.sy-dialog')
    ok('fee: حذفُ زيارةٍ برسمٍ يقول إن جلستَها تبقى', 'جلسةُ رسمها تبقى' in p.locator('.sy-dialog').inner_text(), p.locator('.sy-dialog').inner_text())
    n_ls = len(db.t['ledger_sessions'])
    p.locator('.sy-dialog button:has-text("حذف الزيارة")').click(); p.wait_for_timeout(400)
    ok('fee: حذفُ الزيارة لا يمسّ جلستَها', len(db.t['ledger_sessions']) == n_ls and not [w for w in db.writes if w[0] == 'ledger_sessions' and w[1] == 'DELETE'])
    # ── حذفُ جلسةِ الرسم من سجل الجلسات: الزيارةُ تبقى ويعود زرُّ 💰 وخانةُ الرسم بلا إعادة تحميل ──
    sid2 = p.evaluate("(function(){ var v = _orthVisits.filter(function(x){ return x.session_id && orthVisitSession(x); })[0]; return v ? v.session_id : null; })()")
    nv = p.locator('.orth-visit[data-visit]').count()
    p.evaluate("(async function(id){ await _delSession_inner(id, { skipConfirm: true }); })('%s')" % sid2); p.wait_for_timeout(600)
    p.click('.orth-subtab[data-sub="summary"]'); p.wait_for_timeout(120); p.click('.orth-subtab[data-sub="visits"]'); p.wait_for_timeout(200)
    ok('fee: بعد حذف جلسة الرسم: الزيارةُ باقية، لا شريحةَ مبلغ، وزرُّ 💰 عاد لها', sid2 is not None and p.locator('.orth-visit[data-visit]').count() == nv
       and p.locator('.orth-visit[data-visit] .orth-vfee').count() == 0 and p.locator('.orth-visit[data-visit] .orth-vfee-btn').count() == nv, [sid2, nv, p.locator('.orth-visit[data-visit] .orth-vfee-btn').count()])
    p.evaluate("(function(){ var v = _orthVisits.filter(function(x){ return x.session_id; })[0]; orthVisitOpen(v.id); })()"); p.wait_for_selector('#orthVisitModal.open'); p.wait_for_timeout(150)
    ok('fee: ونافذةُ تعديلها تعرض خانةَ الرسم من جديد', p.locator('#orthVisitPriceGroup').is_visible() and not p.locator('#orthVisitPriceLinked').is_visible())
    p.click('#orthVisitModal .modal-close'); p.wait_for_timeout(120)
    bad = [(t_, m) for (t_, m, bdy, q) in db.writes if t_ in ('ledger_payments', 'payment_splits', 'account_adjustments')]
    ok('fee: لا دفعةَ ولا توزيعَ ولا تسويةَ من هذا المسار', bad == [] or all(t_ == 'payment_splits' for (t_, m) in bad), bad)
    ok('fee: بلا أخطاء صفحة', errs == [], errs)
    ctx.close()
    # ── بلا خطة: السؤالُ بخيارين · وخطةٌ جديدة من الملف معبّأة ──
    db = mk_db(cases=[case()]); db.t['ortho_visits'] = []; db.t['payment_plans'] = [plan_row(currency='USD', total=3000, installment_amount=200)]
    ctx, p, errs = open_card(b, db)
    tab(p); p.click('.orth-subtab[data-sub="visits"]'); p.wait_for_timeout(150)
    open_visit(p); p.click('#orthVisitDone [data-done="rebond"]'); p.fill('#orthVisitPrice', '90000'); p.click('#orthVisitModal .btn-save-m'); p.wait_for_selector('.sy-dialog')
    ok('fee: خطةٌ بعملةٍ أخرى لا تُعرض خياراً', p.locator('.sy-dialog .sy-dialog-choice').count() == 1, p.locator('.sy-dialog').inner_text())
    p.locator('.sy-dialog button:has-text("لاحقاً")').click(); p.wait_for_timeout(250)
    ok('fee: «لاحقاً» يقول إن الزيارة محفوظةٌ بلا رسم', any('بلا رسم' in x for x in toasts(p)) and not writes_of(db, 'ledger_sessions'))
    # ── رسمٌ بالدولار على خطةٍ دولارية: العملةُ تصل نافذةَ الجلسة والخطة ──
    p.evaluate("(function(){ SyDentCurrency.setMulti(true); })()")
    open_visit(p); p.click('#orthVisitDone [data-done="ligature"]')
    p.locator('#orthVisitPriceGroup [data-curval="USD"]').click(); p.fill('#orthVisitPrice', '12.5'); p.click('#orthVisitModal .btn-save-m')
    p.wait_for_selector('.sy-dialog')
    ok('fee: رسمٌ بالدولار يعرض الخطةَ الدولارية', p.locator('.sy-dialog .sy-dialog-choice').count() == 2, p.locator('.sy-dialog').inner_text())
    pick(p, 'إضافة لخطة الأقساط'); p.wait_for_selector('#sessionModal.open'); p.wait_for_timeout(400)
    ok('fee: نافذةُ الجلسة بالدولار وبالمبلغ', p.evaluate("[sCost.value, SyDentCurPick.read('sCost')]") == ['12.5', 'USD'], p.evaluate("[sCost.value, SyDentCurPick.read('sCost')]"))
    p.click('#sessionModal .btn-save-m'); p.wait_for_selector('#planModal.open'); p.wait_for_timeout(300)
    ls = writes_of(db, 'ledger_sessions')
    ok('fee: الجلسةُ بالدولار والخطةُ 3000 + 12.5', ls and ls[-1][1].get('currency') == 'USD' and ls[-1][1].get('cost') == 12.5 and p.evaluate("planTotal.value") == '3012.5', [ls[-1:] if ls else None, p.evaluate("planTotal.value")])
    p.click('#planModal .modal-close') if p.locator('#planModal .modal-close').count() else p.evaluate("closeModal('planModal')"); p.wait_for_timeout(150)
    db.t['payment_plans'] = []; p.evaluate("(function(){ patientPlans = []; orthSub('summary'); })()"); p.wait_for_timeout(200)
    p.locator('.orth-cost button').click(); p.wait_for_selector('#planModal.open'); p.wait_for_timeout(200)
    f = p.evaluate("[planTitle.value, planTotal.value, planCount.value]")
    ok('fee: «خطة أقساط للتقويم» تفتح خطةً جديدة: العنوان · إجماليُّ جلسة التقويم · الأقساطُ = المدّةُ المتوقعة', f == ['تقويم الأسنان', '5000000', '18'], f)
    ok('fee: بلا أخطاء صفحة (٢)', errs == [], errs)
    ctx.close()

def sc_elarch(b):
    """أسنانُ المطاط من فكّ الجهاز وحده (10/12/2026): جهازٌ سفليٌّ ⇒ 31–48 فقط · الفكّان ⇒ مجموعتان · المحفوظُ قبل تغيير الفكّين يبقى"""
    opts = lambda p, cls: p.evaluate("Array.prototype.map.call(document.querySelectorAll('#orthVisitEls .orth-el-row .%s option'), function(o){return o.value;}).filter(Boolean)" % cls)
    db = mk_db(cases=[case(arches='lower')]); db.t['ortho_visits'] = [dict(id='VA', doctor_id=UID, patient_id='P1', case_id='C1', visit_date='2026-03-10', created_at='2026-03-10T09:00:00Z',
        wire_u=None, wire_l='NiTi 0.014', elastics=[{'kind': 'class2', 'side': 'right', 'from': 14, 'to': 46}], elastics_set=True, done=['elastics'], next_weeks=None, next_plan=None, notes=None, provider_id='D0')]
    ctx, p, errs = open_card(b, db)
    tab(p); p.click('.orth-subtab[data-sub="visits"]'); p.wait_for_timeout(150)
    open_visit(p); p.click('#orthVisitElModes [data-elmode="set"]'); p.wait_for_timeout(80)
    lower = [str(n) for n in [48, 47, 46, 45, 44, 43, 42, 41, 31, 32, 33, 34, 35, 36, 37, 38]]
    ok('elarch: جهازٌ سفليّ ⇒ «من سن» و«إلى سن» أسنانٌ سفلية فقط', opts(p, 'orth-el-from') == lower and opts(p, 'orth-el-to') == lower and p.locator('#orthVisitEls optgroup').count() == 0, opts(p, 'orth-el-from'))
    p.evaluate("(function(){ var s = document.querySelector('#orthVisitEls .orth-el-from'); var o = document.createElement('option'); o.value = '15'; o.text = '15'; s.appendChild(o); s.value = '15'; document.querySelector('#orthVisitEls .orth-el-to').value = '46'; })()")
    p.click('#orthVisitModal .btn-save-m'); p.wait_for_timeout(250)
    ok('elarch: سنٌّ علويٌّ مدسوس يُرفض عند الحفظ بلا كتابة', any('فكّ الجهاز' in x for x in toasts(p)) and not writes_of(db, 'ortho_visits'), toasts(p))
    p.click('#orthVisitModal .modal-close'); p.wait_for_timeout(150)
    p.evaluate("(function(){ orthVisitOpen('VA'); })()"); p.wait_for_selector('#orthVisitModal.open'); p.wait_for_timeout(150)
    ok('elarch: زيارةٌ محفوظةٌ بسنٍّ علويّ (قبل تغيير الفكّين) تُفتح به مختاراً ولا يُمحى', p.evaluate("document.querySelector('#orthVisitEls .orth-el-from').value") == '14' and '14' in opts(p, 'orth-el-from') and '24' not in opts(p, 'orth-el-from'))
    p.fill('#orthVisitNotes', 'تعديل'); p.click('#orthVisitModal .btn-save-m'); p.wait_for_function("!document.getElementById('orthVisitModal').classList.contains('open')")
    d = writes_of(db, 'ortho_visits')[-1][1]
    ok('elarch: وتُحفظ كما هي', d.get('elastics') == [{'kind': 'class2', 'side': 'right', 'from': 14, 'to': 46}], d)
    ctx.close()
    db = mk_db(cases=[case(arches='both')]); db.t['ortho_visits'] = []
    ctx, p, errs2 = open_card(b, db)
    tab(p); p.click('.orth-subtab[data-sub="visits"]'); p.wait_for_timeout(150)
    open_visit(p); p.click('#orthVisitElModes [data-elmode="set"]'); p.wait_for_timeout(80)
    ok('elarch: الفكّان ⇒ مجموعتان «الفك العلوي» و«الفك السفلي» بكل الأسنان', p.locator('#orthVisitEls .orth-el-from optgroup').count() == 2 and len(opts(p, 'orth-el-from')) == 32
       and p.evaluate("Array.prototype.map.call(document.querySelectorAll('#orthVisitEls .orth-el-from optgroup'), function(g){return g.label;})") == ['الفك العلوي', 'الفك السفلي'])
    ok('elarch: بلا أخطاء صفحة', errs == [] and errs2 == [], [errs, errs2])
    ctx.close()

def sc_orthdoc(b):
    """أوّلُ زيارةٍ في الملف تقترح طبيبَ التقويم (اختصاصُه من القائمة) · بعدها يُتبع طبيبُ آخر زيارة · الموقوفُ لا يُقترح."""
    db = mk_db(cases=[case()])
    db.t['clinic_doctors'] += [{'id': 'D9', 'owner_id': UID, 'name': 'د. موقوف', 'role': 'تقويم', 'is_owner': False, 'is_active': False, 'provider_type': 'doctor', 'color': '#888888'},
                               {'id': 'D2', 'owner_id': UID, 'name': 'د. رنا', 'role': 'تقويم الأسنان', 'is_owner': False, 'is_active': True, 'provider_type': 'doctor', 'color': '#0891b2'}]
    db.t['ortho_visits'] = []
    ctx, p, errs = open_card(b, db)
    tab(p); p.click('.orth-subtab[data-sub="visits"]'); p.wait_for_timeout(200)
    open_visit(p)
    ok('orthdoc: أوّلُ زيارة تقترح طبيبةَ التقويم النشطة', p.evaluate("document.getElementById('orthVisitProvider').value") == 'D2', p.evaluate("document.getElementById('orthVisitProvider').value"))
    ctx.close()
    db = mk_db(cases=[case()])
    db.t['clinic_doctors'] += [{'id': 'D2', 'owner_id': UID, 'name': 'د. رنا', 'role': 'تقويم الأسنان', 'is_owner': False, 'is_active': True, 'provider_type': 'doctor', 'color': '#0891b2'}]
    db.t['ortho_visits'] = [visit_row('V1', '2026-03-10', provider_id='D0', wire_u='NiTi 0.012')]
    ctx, p, errs = open_card(b, db)
    tab(p); p.click('.orth-subtab[data-sub="visits"]'); p.wait_for_timeout(200)
    open_visit(p)
    ok('orthdoc: بعد زيارةٍ سابقة يُتبع طبيبُها لا الاقتراح', p.evaluate("document.getElementById('orthVisitProvider').value") == 'D0')
    ok('orthdoc: بلا أخطاء', not errs, errs[:3])
    ctx.close()


# ── ج0 (30/12/2026): الأسنانُ المفقودة — مقلوعٌ · زرعة — في تبويب الجهاز وعلى المخطط الرئيسي ──
def tsr(tooth, key): return {'doctor_id': UID, 'patient_id': 'P1', 'tooth_num': str(tooth), 'surface': 'WHOLE', 'treatment_key': key, 'status': 'completed', 'provider_id': None, 'review_at': None, 'unit_id': None, 'denture_clasps': None}
GHOST = "(function(n){var g=document.querySelector('svg.extract-ghost[data-tooth=\"'+n+'\"]');if(!g)return null;return [g.querySelectorAll('rect[width=\"21\"]').length+g.querySelectorAll('.ortho-band').length,g.querySelectorAll('.ortho-anchor').length,g.querySelectorAll('.ortho-wire').length];})"
def ghost(p, n): return p.evaluate(GHOST, n)
APPEL = "(function(){return Array.prototype.map.call(document.querySelectorAll('.orth-app-svg .orth-app-el line'),function(l){return [+l.getAttribute('x1'),+l.getAttribute('y1'),+l.getAttribute('x2'),+l.getAttribute('y2')];});})()"
def sc_missing(b):
    gone = [14, 24, 34, 44, 16]
    def mk(cases, sessions=None):
        db = mk_db(sessions=sessions, cases=cases)
        db.t['teeth_status'] = [tsr(t, 'extracted') for t in gone] + [tsr(36, 'implant')]
        return db
    # ── ملفٌّ ثابت على الفكين: قلعُ ضواحك + رحى أولى مقلوعة (16) + زرعةٌ مكان 36 ──
    db = mk(cases=[case(arches='both', brackets={'14': 'bracket'})], sessions=[])   # حاصرةٌ محفوظة على سنٍّ قُلع بعدها: تُهمَل ولا تُكتب ثانية
    db.t['ortho_visits'] = [visit_row('V1', '2026-04-10', wire_u='NiTi 0.014', wire_l='NiTi 0.014', elastics=[{'kind': 'class3', 'side': 'right', 'hours': 22}], done=['wire_change'])]
    ctx, p, errs = open_card(b, db)
    ok('missing: موقعُ القلع على المخطط بلا حاصرة ولا مرساة مطاط — والسلكُ يمرّ فوقه متصلاً', all(ghost(p, n) == [0, 0, 1] for n in gone), [ghost(p, n) for n in gone])
    ok('missing: الرحى الأولى مقلوعة ⇒ الطوقُ على الثانية (17) والسلكُ يصلها · الجهةُ السليمة كما هي (طوق 26 · 27 بلا شيء)', cell(p, 17) == [0, 1, 0, 1] and cell(p, 26) == [0, 1, 0, 1] and cell(p, 27) == [0, 0, 0, 0] and cell(p, 15) == [1, 0, 0, 1],
       [cell(p, 17), cell(p, 26), cell(p, 27), cell(p, 15)])
    ok('missing: الزرعةُ (36) بلا حاصرةٍ افتراضاً والسلكُ يمرّ بها · والطوقُ على 37', cell(p, 36) == [0, 0, 0, 1] and cell(p, 37) == [0, 1, 0, 1] and cell(p, 46) == [0, 1, 0, 1] and cell(p, 47) == [0, 0, 0, 0], [cell(p, 36), cell(p, 37), cell(p, 46), cell(p, 47)])
    L = layer(p)
    ok('missing: مطاطُ الصنف III على المخطط لا يُعلَّق بالرحى المقلوعة — ينتقل إلى 17 على مرساة طوقها', L is not None and [x[0] for x in L] == ['43-17'] and all(x[1] <= 1 and x[2] <= 1 and x[3] for x in L), L)
    tab(p); app(p)
    ok('missing: تبويبُ الجهاز — المقلوعُ متقطّعٌ بلا حاصرة، والطوقُ على 17 و37، والزرعةُ بلا حاصرة غيرُ مفقودة',
       all('gone' in stt(p, n) and 'st-none' in stt(p, n) for n in gone) and 'st-band' in stt(p, 17) and 'st-band' in stt(p, 37) and 'st-none' in stt(p, 36) and 'gone' not in stt(p, 36) and 'gone' not in stt(p, 15),
       [stt(p, 14), stt(p, 16), stt(p, 17), stt(p, 36), stt(p, 37)])
    ok('missing: إطارُ السن المفقود متقطّع', p.evaluate("getComputedStyle(document.querySelector('.orth-app-svg .orth-t[data-tooth=\"14\"] .orth-t-body')).strokeDasharray") not in ('none', '', None)
       and p.evaluate("getComputedStyle(document.querySelector('.orth-app-svg .orth-t[data-tooth=\"15\"] .orth-t-body')).strokeDasharray") == 'none')
    t = p.locator('.orth-app-legend').inner_text().replace('\n', ' ')
    ok('missing: العدّادُ بلا الأسنان المفقودة — 16 حاصرة · 4 أطواق · 7 بلا حاصرة · 5 مفقودة', 'حاصرة 16' in t and 'طوق 4' in t and 'بلا حاصرة 7' in t and 'سن مفقود 5' in t and p.locator('.orth-app-svg rect.orth-b').count() == 20 and p.locator('.orth-app-svg rect.orth-b.band').count() == 4, t)
    ok('missing: مطاطُ الصنف III بالتبويب من 43 إلى 17', p.evaluate(APPEL) == [[240, 180, 80, 82]], p.evaluate(APPEL))
    ok('missing: سلكٌ واحد متصل لكل فك', p.locator('.orth-app-wire').count() == 2)
    p.click('button:has-text("تعديل الحاصرات")'); p.wait_for_timeout(150)
    ok('missing: بوضع التعديل السنُّ المفقود بلا نقر', p.evaluate("!document.querySelector('.orth-app-svg .orth-t[data-tooth=\"14\"]').hasAttribute('onclick') && document.querySelector('.orth-app-svg .orth-t[data-tooth=\"15\"]').hasAttribute('onclick')"))
    p.evaluate("orthBrTap(14); orthBrTap(16)"); p.wait_for_timeout(80)
    ok('missing: ضغطُ السن المفقود لا يبدّل شيئاً', 'st-none' in stt(p, 14) and 'st-none' in stt(p, 16) and p.evaluate("JSON.stringify(_orthBrDraft)") == '{}', [stt(p, 14), p.evaluate("JSON.stringify(_orthBrDraft)")])
    tap(p, 36); tap(p, 17)
    ok('missing: الزرعةُ تُضاف لها حاصرةٌ بضغطة، وطوقُ 17 يصير حاصرةً ساقطة', 'st-bracket' in stt(p, 36) and 'st-off' in stt(p, 17), [stt(p, 36), stt(p, 17)])
    p.click('button:has-text("حفظ الحاصرات")'); p.wait_for_timeout(300)
    w = writes_of(db, 'ortho_cases')
    ok('missing: الحفظُ يكتب ما خالف الافتراض وحده — ولا شيء لسنٍّ مفقود', len(w) == 1 and w[0][1] == {'brackets': {'36': 'bracket', '17': 'off'}}, w)
    ok('missing: المخططُ الرئيسي يرسم حاصرةَ الزرعة وساقطةَ 17', cell(p, 36) == [1, 0, 0, 1] and cell(p, 17) == [0, 0, 1, 1], [cell(p, 36), cell(p, 17)])
    ok('missing: بلا أخطاء بالكونسول', not errs, errs[:3])
    ctx.close()
    # ── جوّال: العرضُ نفسه ──
    db = mk(cases=[case(arches='both', brackets={})], sessions=[]); db.t['ortho_visits'] = []
    ctx, p, errs = open_card(b, db, w=390, h=844, theme='dark')
    tab(p); app(p)
    t = p.locator('.orth-app-legend').inner_text().replace('\n', ' ')
    ok('missing: على الجوال بالداكن — المفقودُ متقطّع والعدّاد صحيح', 'gone' in stt(p, 14) and 'سن مفقود 5' in t and 'طوق 4' in t and not errs, [t, errs[:2]])
    ctx.close()
    # ── الإنكليزية بمحرّكها الحقيقي ──
    db = mk(cases=[case(arches='both', brackets={})], sessions=[]); db.t['ortho_visits'] = []
    ctx, p, errs = open_card(b, db, lang='en')
    tab(p); app(p)
    t = p.locator('.orth-app-legend').inner_text().replace('\n', ' ')
    ok('missing: بالإنكليزية — «Missing tooth 5» بالعدّاد بلا عربيٍّ باقٍ', 'Missing tooth 5' in t and 'Band 4' in t and not re.search('[\u0600-\u06FF]', t) and not errs, [t, errs[:2]])
    ctx.close()
    # ── بلا ملف (تقويمٌ من جلسةٍ على الفك العلوي كما كان): السلكُ يمرّ فوق الفراغ، ولا حاصرة على موقع قلعٍ أو زرعة ──
    db = mk_db(); db.t['teeth_status'] = [tsr(14, 'extracted'), tsr(26, 'implant')]
    ctx, p, errs = open_card(b, db)
    ok('missing: بلا ملف — موقعُ القلع بلا حاصرة والسلكُ فوقه، والزرعةُ بلا حاصرة والسلكُ بها، والسنُّ القائم بحاصرته كما كان',
       ghost(p, 14) == [0, 0, 1] and cell(p, 26) == [0, 0, 0, 1] and cell(p, 15) == [1, 0, 0, 1] and cell(p, 17) == [1, 0, 0, 1] and not errs, [ghost(p, 14), cell(p, 26), cell(p, 15), cell(p, 17), errs[:2]])
    ctx.close()
    # ── مراجعة ج0 (31/12/2026): بلا ملف — طرفُ القوس بلا سلك (رحى ثالثة مقلوعة · زرعةٌ أخيرة)، والفراغُ الداخلي بسلك ──
    db = mk_db(sessions=[sess('S1', 'U', '2026-03-10')], cases=[]); db.t['teeth_status'] = [tsr(18, 'extracted'), tsr(14, 'extracted'), tsr(28, 'extracted'), tsr(27, 'implant'), tsr(24, 'implant')]
    ctx, p, errs = open_card(b, db)
    ok('missing: بلا ملف — لا سلكَ فوق رحى ثالثة مقلوعة ولا على زرعةٍ بطرف القوس؛ الفراغُ والزرعةُ الداخليان بسلك؛ وآخرُ سنٍّ قائم بحاصرته',
       ghost(p, 18) == [0, 0, 0] and ghost(p, 28) == [0, 0, 0] and cell(p, 27) == [0, 0, 0, 0] and ghost(p, 14) == [0, 0, 1] and cell(p, 24) == [0, 0, 0, 1] and cell(p, 17) == [1, 0, 0, 1] and cell(p, 26) == [1, 0, 0, 1] and not errs,
       [ghost(p, 18), ghost(p, 28), cell(p, 27), ghost(p, 14), cell(p, 24), cell(p, 17), cell(p, 26), errs[:2]])
    ctx.close()

# ── ج1 (31/12/2026 · M308): الجهازُ المتحرك — مكوّناتُه بالتبويب وعلى المخططين، وتعديلُها ──
PARTC = "(function(n){var c=document.querySelector('[data-tooth-cell=\"'+n+'\"]');if(!c)return null;var q=c.querySelector('.ortho-part');return [c.querySelectorAll('.ortho-bow').length,c.querySelectorAll('.ortho-bow-loop').length,q?q.getAttribute('data-part'):'',c.querySelectorAll('rect[width=\"21\"]').length];})"
def partc(p, n): return p.evaluate(PARTC, n)
def occp(p, n): return p.evaluate("(function(n){var c=document.querySelector('[data-occ-cell=\"'+n+'\"]');return c?c.querySelectorAll('.ortho-plate').length:null;})", n)
def tpart(p, n): return p.evaluate("(function(n){var g=document.querySelector('.orth-app-svg [data-tooth-part=\"'+n+'\"]');return g?g.getAttribute('data-part'):'';})", n)
def pbtn(p, sel): p.evaluate("(function(s){document.querySelector(s).click();})", sel); p.wait_for_timeout(80)
def sc_removable(b):
    rem = lambda **kw: case(arches='both', appliance='removable', appliance_note=None, **kw)
    # ── (أ) ملفٌّ متحرك لم يُعدَّل: الجهازُ التلقائي ──
    db = mk_db(cases=[rem()], sessions=[]); db.t['ortho_visits'] = []
    ctx, p, errs = open_card(b, db)
    ok('removable: المخططُ الرئيسي — قوسٌ شفوي على القواطع بعروةٍ عند الناب، وضمّةُ آدمز على الرحى الأولى، ولا خطَّ على الضواحك والأرحاء',
       partc(p, 11) == [1, 0, '', 0] and partc(p, 13) == [1, 1, '', 0] and partc(p, 23) == [1, 1, '', 0] and partc(p, 14) == [0, 0, '', 0] and partc(p, 16) == [0, 0, 'adams', 0] and partc(p, 26) == [0, 0, 'adams', 0] and partc(p, 17) == [0, 0, '', 0]
       and partc(p, 41) == [1, 0, '', 0] and partc(p, 33) == [1, 1, '', 0] and partc(p, 36) == [0, 0, 'adams', 0], [partc(p, n) for n in (11, 13, 14, 16, 17, 33, 36)])
    ok('removable: المنظرُ الإطباقي — الصفيحةُ الأكريلية حتى الرحى الأولى بالفكين', occp(p, 11) == 1 and occp(p, 16) == 1 and occp(p, 17) == 0 and occp(p, 36) == 1 and occp(p, 38) == 0, [occp(p, n) for n in (11, 16, 17, 36, 38)])
    tab(p); app(p)
    t = p.locator('#orthBody').inner_text().replace('\n', ' ')
    ok('removable: تبويبُ الجهاز — صفيحتان وقوسان وأربعُ ضمّات آدمز، والوسيلةُ تسمّيها', p.locator('.orth-app-svg .orth-p-plate').count() == 2 and p.locator('.orth-app-svg .orth-p-bow').count() == 2 and p.locator('.orth-app-svg .orth-p').count() == 4
       and [tpart(p, n) for n in (16, 26, 36, 46, 14)] == ['adams', 'adams', 'adams', 'adams', ''] and 'ضمّة آدمز 16 · 26 · 46 · 36' in t and 'قوس شفوي علوي' in t and 'قوس شفوي سفلي' in t, t[-260:])
    ok('removable: الجهازُ التلقائي يُعلَن، وزرُّ التعديل للجهاز لا للحاصرات، والأسنانُ بلا نقر خارج التعديل', 'الجهاز المرسوم هو التلقائي' in t and p.locator('button:has-text("تعديل الجهاز")').count() == 1 and p.locator('button:has-text("تعديل الحاصرات")').count() == 0
       and 'ليس ثابتاً' not in t and p.evaluate("!document.querySelector('.orth-app-svg .orth-t[data-tooth=\"16\"]').hasAttribute('onclick')") and p.locator('.orth-app-svg rect.orth-b').count() == 0)
    ok('removable: الطباعةُ تذكر المكوّنات ولو بلا زيارات', p.evaluate("(function(){var h=orthPrintHtml(orthViewed());return h.indexOf('ضمّة آدمز')>-1&&h.indexOf('قوس شفوي علوي')>-1&&h.indexOf('16 · 26 · 46 · 36')>-1;})()"))
    # ── (ب) التعديل: مسودةٌ لا تُكتب قبل الحفظ ──
    p.click('button:has-text("تعديل الجهاز")'); p.wait_for_timeout(150)
    ok('removable: شريطُ التعديل — أربعةُ مكوّناتٍ للسن (آدمز مختارة) وستُّ إضافاتٍ للجهاز (القوسان مفعّلان)', p.locator('.orth-part-tool').count() == 4 and p.locator('.orth-part-x').count() == 6 and p.locator('.orth-part-tool.on').get_attribute('data-tool') == 'adams'
       and p.evaluate("Array.prototype.map.call(document.querySelectorAll('.orth-part-x.on'),function(x){return x.getAttribute('data-x');}).join(',')") == 'bow_u,bow_l' and 'اختر المكوّن ثم اضغط السن' in p.locator('#orthBody').inner_text())
    tap(p, 16)
    ok('removable: الضغطُ على سنٍّ يحمل المكوّنَ المختار يزيله', tpart(p, 16) == '' and tpart(p, 26) == 'adams')
    pbtn(p, '.orth-part-tool[data-tool="ball"]'); tap(p, 14)
    pbtn(p, '.orth-part-tool[data-tool="spring"]'); tap(p, 11)
    pbtn(p, '.orth-part-tool[data-tool="cclasp"]'); tap(p, 24); tap(p, 24); tap(p, 24); tap(p, 26)
    ok('removable: كلُّ مكوّنٍ يوضع بضغطة ويستبدل غيرَه على السن نفسه', [tpart(p, n) for n in (14, 11, 24, 26, 16)] == ['ball', 'spring', 'cclasp', 'cclasp', ''], [tpart(p, n) for n in (14, 11, 24, 26, 16)])
    pbtn(p, '.orth-part-x[data-x="screw_u"]'); pbtn(p, '.orth-part-x[data-x="bow_l"]'); pbtn(p, '.orth-part-x[data-x="bite_ant"]')
    ok('removable: إضافاتُ الجهاز تُبدَّل بضغطة وتُرسم فوراً — برغيٌّ علوي ومستوى عضّ، والقوسُ السفلي أُزيل', p.locator('.orth-app-svg .orth-p-screw').count() == 1 and p.locator('.orth-app-svg .orth-p-bite').count() == 1 and p.locator('.orth-app-svg .orth-p-bow').count() == 1
       and p.locator('.orth-app-svg .orth-p-bow').get_attribute('data-x') == 'bow_u')
    ok('removable: لا كتابةَ قبل «حفظ الجهاز»', len(writes_of(db, 'ortho_cases')) == 0, writes_of(db, 'ortho_cases'))
    p.click('button:has-text("حفظ الجهاز")'); p.wait_for_timeout(300)
    w = writes_of(db, 'ortho_cases')
    ok('removable: الحفظُ يكتب الحالةَ كاملةً بنوعها', len(w) == 1 and w[0][1] == {'components': {'kind': 'removable', 'teeth': {'14': 'ball', '11': 'spring', '24': 'cclasp', '26': 'cclasp', '46': 'adams', '36': 'adams'}, 'extras': ['bow_u', 'screw_u', 'bite_ant']}}, w)
    t = p.locator('#orthBody').inner_text().replace('\n', ' ')
    ok('removable: بعد الحفظ التبويبُ بوضع القراءة يعرض الجهازَ المحفوظ بلا عبارة «التلقائي»', 'الجهاز المرسوم هو التلقائي' not in t and p.locator('.orth-part-tool').count() == 0 and [tpart(p, n) for n in (14, 11, 16)] == ['ball', 'spring', ''] and 'ضمّة كروية 14' in t and 'برغي توسيع علوي' in t, t[-260:])
    ok('removable: المخططُ الرئيسي يتبع المحفوظ — كرويةٌ على 14، نابضٌ على 11 مع القوس، لا ضمّةَ على 16، ولا قوسَ سفلياً',
       partc(p, 14) == [0, 0, 'ball', 0] and partc(p, 11) == [1, 0, 'spring', 0] and partc(p, 16) == [0, 0, '', 0] and partc(p, 26) == [0, 0, 'cclasp', 0] and partc(p, 41) == [0, 0, '', 0] and partc(p, 33) == [0, 0, '', 0] and partc(p, 36) == [0, 0, 'adams', 0],
       [partc(p, n) for n in (14, 11, 16, 26, 41, 33, 36)])
    # ── (ج) الإلغاء لا يكتب، و«الجهاز التلقائي» يُكتب {} ──
    p.click('button:has-text("تعديل الجهاز")'); p.wait_for_timeout(120)
    pbtn(p, '.orth-part-tool[data-tool="adams"]'); tap(p, 17)
    ok('removable: التعديلُ يبدأ من المحفوظ', tpart(p, 17) == 'adams' and tpart(p, 14) == 'ball')
    p.click('#orthBody button:has-text("إلغاء")'); p.wait_for_timeout(120)
    ok('removable: الإلغاءُ يعيد المحفوظ بلا كتابة', tpart(p, 17) == '' and tpart(p, 14) == 'ball' and len(writes_of(db, 'ortho_cases')) == 1)
    p.click('button:has-text("تعديل الجهاز")'); p.wait_for_timeout(120)
    p.click('button:has-text("الجهاز التلقائي")'); p.wait_for_timeout(120)
    ok('removable: «الجهاز التلقائي» يعيد المسودةَ للتلقائي', [tpart(p, n) for n in (16, 26, 14, 11)] == ['adams', 'adams', '', ''] and p.locator('.orth-app-svg .orth-p-bow').count() == 2 and p.locator('.orth-app-svg .orth-p-screw').count() == 0)
    p.click('button:has-text("حفظ الجهاز")'); p.wait_for_timeout(300)
    w = writes_of(db, 'ortho_cases')
    ok('removable: التلقائيُّ يُكتب {} — الملفُّ يبقى تابعاً للتلقائي', len(w) == 2 and w[1][1] == {'components': {}}, w[-1:])
    ok('removable: بلا أخطاء بالكونسول', not errs, errs[:3])
    ctx.close()
    # ── (د) حالةٌ محفوظة لنوعٍ آخر تُهمَل · سنٌّ مفقود لا يُضغط وضمّتُه تنتقل ──
    db = mk_db(cases=[rem(components={'kind': 'functional', 'teeth': {'14': 'ball'}, 'extras': ['screw_u']})], sessions=[]); db.t['ortho_visits'] = []
    db.t['teeth_status'] = [tsr(16, 'extracted')]
    ctx, p, errs = open_card(b, db); tab(p); app(p)
    ok('removable: حالةٌ لنوع جهازٍ آخر تُهمَل ويُرسم التلقائي — وضمّةُ الرحى الأولى المقلوعة على الثانية', tpart(p, 14) == '' and tpart(p, 17) == 'adams' and tpart(p, 16) == '' and tpart(p, 26) == 'adams' and p.locator('.orth-app-svg .orth-p-screw').count() == 0 and 'gone' in stt(p, 16),
       [tpart(p, n) for n in (14, 16, 17, 26)])
    p.click('button:has-text("تعديل الجهاز")'); p.wait_for_timeout(120)
    p.evaluate("orthPartTap(16)"); p.wait_for_timeout(60)
    ok('removable: السنُّ المفقود بلا نقر وضغطُه لا يضع شيئاً — لا بالرسم ولا بالمسودة نفسها', tpart(p, 16) == '' and p.evaluate("!('16' in _orthPartDraft.teeth)") and p.evaluate("!document.querySelector('.orth-app-svg .orth-t[data-tooth=\"16\"]').hasAttribute('onclick') && document.querySelector('.orth-app-svg .orth-t[data-tooth=\"15\"]').hasAttribute('onclick')") and not errs, errs[:2])
    ctx.close()
    # ── (هـ) فكٌّ واحد: إضافاتُ الفك الآخر لا تُعرض ──
    db = mk_db(cases=[case(arches='lower', appliance='removable')], sessions=[]); db.t['ortho_visits'] = []
    ctx, p, errs = open_card(b, db); tab(p); app(p)
    p.click('button:has-text("تعديل الجهاز")'); p.wait_for_timeout(120)
    xs = p.evaluate("Array.prototype.map.call(document.querySelectorAll('.orth-part-x'),function(x){return x.getAttribute('data-x');}).join(',')")
    p.evaluate("orthPartTap(16); orthPartX('screw_u')"); p.wait_for_timeout(60)
    ok('removable: ملفُّ الفك السفلي — إضافاتُه وحدها، وسنُّ الفك الآخر لا يحمل مكوّناً', xs == 'bow_l,screw_l,bite_ant,bite_post' and tpart(p, 16) == '' and p.locator('.orth-app-svg .orth-p-plate').count() == 1 and p.evaluate("_orthPartDraft.extras.join(',')") == 'bow_l' and p.evaluate("Object.keys(_orthPartDraft.teeth).sort().join(',')") == '36,46' and not errs, [xs, errs[:2]])
    ctx.close()
    # ── (و) وضعُ القراءة: الزرُّ مخفيٌّ والكتابةُ ممنوعة ──
    db = mk_db(cases=[rem()], sessions=[]); db.t['ortho_visits'] = []; db.rpc['my_subscription_state'] = {'level': 'read', 'plan': 'pro', 'status': 'expired'}
    ctx, p, errs = open_card(b, db); tab(p); app(p)
    vis = p.evaluate("Array.prototype.map.call(document.querySelectorAll('#orthBody button'), function(x){return getComputedStyle(x).display;})")
    p.evaluate("(function(){ orthPartEdit(); orthPartTap(11); orthPartSave(); })()"); p.wait_for_timeout(300)
    ok('removable: بوضع القراءة الجهازُ مقروء وزرُّ التعديل مخفي ولا كتابة', p.locator('.orth-app-svg .orth-p').count() == 4 and vis and all(v == 'none' for v in vis) and len(writes_of(db, 'ortho_cases')) == 0 and p.locator('.orth-part-tool').count() == 0, [vis, writes_of(db, 'ortho_cases')])
    ctx.close()
    # ── (ز) نافذةُ الزيارة: المتحرك بلا سلك وبمفاتيح «ما تمّ» التي تخصّه · الثابت كما كان ──
    def visit_keys(cs):
        d = mk_db(cases=[cs], sessions=[]); d.t['ortho_visits'] = []
        c2, q, e2 = open_card(b, d); tab(q)
        q.evaluate("(function(){ orthVisitOpen(); })()"); q.wait_for_selector('#orthVisitModal.open'); q.wait_for_timeout(150)
        r = q.evaluate("(function(){return [getComputedStyle(document.getElementById('orthVisitWireUGroup')).display, getComputedStyle(document.getElementById('orthVisitWireLGroup')).display, Array.prototype.map.call(document.querySelectorAll('#orthVisitDone [data-done]'),function(x){return x.getAttribute('data-done');}).join(',')];})()")
        tt = q.evaluate("(function(){var t=null;Array.prototype.forEach.call(document.querySelectorAll('#orthVisitModal .orth-form-title'),function(x){if(x.textContent.indexOf('السلك بعد الزيارة')>-1)t=x;});return t?[getComputedStyle(t).display!=='none', Math.round(t.nextElementSibling.getBoundingClientRect().height)]:null;})()")
        c2.close(); return r + [e2, tt]
    r = visit_keys(rem())
    ok('removable: نافذةُ الزيارة بلا حقلَي السلك، وفيها تفعيلُ البرغي والنابض وسحلُ الأكريل وشدُّ الضمّات بلا «تبديل السلك»',
       r[0] == 'none' and r[1] == 'none' and all(k in r[2].split(',') for k in ('screw', 'spring', 'trim', 'clasp_adjust', 'activation', 'records')) and all(k not in r[2].split(',') for k in ('wire_change', 'ligature', 'rebond', 'debond')) and not r[3] and r[4] == [False, 0], r)
    r = visit_keys(case(arches='both'))
    ok('removable: الملفُّ الثابت — حقلا السلك ظاهران ومفاتيحُه كما كانت بلا مفاتيح المتحرك', r[0] != 'none' and r[1] != 'none' and 'wire_change' in r[2].split(',') and all(k not in r[2].split(',') for k in ('screw', 'spring', 'trim', 'clasp_adjust')) and len(r[2].split(',')) == 14 and not r[3] and r[4] and r[4][0] is True and r[4][1] > 20, r)
    # ── (ح) تقويمٌ متحرك من جلسةٍ بلا ملف (ثابتٌ علوي + متحرك سفلي): الجهازُ التلقائي بدل الخطّ ──
    db = mk_db(sessions=[sess('S1', 'U', '2026-03-10'), dict(sess('S2', 'L', '2026-03-10'), type='تقويم متحرك', treatment_key='ortho-removable')], cases=[]); ctx, p, errs = open_card(b, db)
    ok('removable: بلا ملف — الفكُّ السفلي المتحرك يُرسم قوساً بين النابين وضمّتين، والعلويُّ الثابت كما كان',
       partc(p, 41) == [1, 0, '', 0] and partc(p, 43) == [1, 1, '', 0] and partc(p, 44) == [0, 0, '', 0] and partc(p, 46) == [0, 0, 'adams', 0] and partc(p, 11)[3] == 1 and partc(p, 11)[0] == 0 and occp(p, 46) == 1 and occp(p, 16) == 0 and not errs,
       [partc(p, n) for n in (41, 43, 44, 46, 11)] + [occp(p, 46), occp(p, 16), errs[:2]])
    ctx.close()
    # ── (ط) الإنكليزية بمحرّكها الحقيقي · الجوّال بالداكن ──
    db = mk_db(cases=[rem()], sessions=[]); db.t['ortho_visits'] = []
    ctx, p, errs = open_card(b, db, lang='en'); tab(p); app(p)
    p.evaluate("(function(){ orthPartEdit(); })()"); p.wait_for_timeout(200)
    t = p.locator('#orthBody .orth-box').last.inner_text().replace('\n', ' ')
    ok('removable: بالإنكليزية — الشريطُ والوسيلةُ والتلميح بلا عربيٍّ باقٍ', 'Adams clasp' in t and 'Upper labial bow' in t and 'Posterior bite blocks' in t and 'Save appliance' in t and 'Pick a component' in t and not re.search('[\u0600-\u06FF]', t) and not errs, [t[:400], errs[:2]])
    ctx.close()
    db = mk_db(cases=[rem()], sessions=[]); db.t['ortho_visits'] = []
    ctx, p, errs = open_card(b, db, w=390, h=844, theme='dark'); tab(p); app(p)
    p.evaluate("(function(){ orthPartEdit(); })()"); p.wait_for_timeout(150)
    pbtn(p, '.orth-part-tool[data-tool="spring"]'); tap(p, 21)
    fit = p.evaluate("(function(){var b=document.querySelector('.orth-part-bar').getBoundingClientRect();return b.right<=window.innerWidth+1&&b.left>=-1;})()")
    ok('removable: على الجوال بالداكن — الشريطُ داخل الشاشة والضغطُ يضع النابض', tpart(p, 21) == 'spring' and fit and not errs, [tpart(p, 21), fit, errs[:2]])
    ctx.close()
# ── ج2 (31/12/2026): الموسّع · الشفاف · الوظيفي · اللساني ─────────────────────────────
OCCQ = "(function(a){var c=document.querySelector('[data-occ-cell=\"'+a[0]+'\"]');return c?c.querySelectorAll(a[1]).length:null;})"
def occq(p, n, sel): return p.evaluate(OCCQ, [n, sel])
def xs_of(p): return p.evaluate("Array.prototype.map.call(document.querySelectorAll('.orth-part-x'),function(x){return x.getAttribute('data-x')+(x.classList.contains('on')?'+':'');}).join(',')")
def tools_of(p): return p.evaluate("Array.prototype.map.call(document.querySelectorAll('.orth-part-tool'),function(x){return x.getAttribute('data-tool')+(x.classList.contains('on')?'+':'');}).join(',')")
def sc_other(b):
    kc = lambda k, **kw: case(arches='both', appliance=k, appliance_note=None, **kw)
    def vkeys(cs):
        d = mk_db(cases=[cs], sessions=[]); d.t['ortho_visits'] = []
        c2, q, e2 = open_card(b, d); tab(q)
        q.evaluate("(function(){ orthVisitOpen(); })()"); q.wait_for_selector('#orthVisitModal.open'); q.wait_for_timeout(150)
        r = q.evaluate("(function(){return [getComputedStyle(document.getElementById('orthVisitWireUGroup')).display, getComputedStyle(document.getElementById('orthVisitWireLGroup')).display, Array.prototype.map.call(document.querySelectorAll('#orthVisitDone [data-done]'),function(x){return x.getAttribute('data-done');}).join(',')];})()")
        c2.close(); return [r[0], r[1], r[2].split(','), e2]
    # ══ (أ) الموسّع ══
    db = mk_db(cases=[kc('expander', brackets={'14': 'off'})], sessions=[]); db.t['ortho_visits'] = []
    ctx, p, errs = open_card(b, db)
    ok('other/expander: المخططُ — طوقٌ على الرحى الأولى بالفكين، بلا حاصراتٍ ولا سلكٍ ولا قوسٍ ولا صفيحة (وخريطةُ الحاصرات المخزَّنة تُهمَل)',
       partc(p, 16) == [0, 0, 'band', 0] and partc(p, 26) == [0, 0, 'band', 0] and partc(p, 46) == [0, 0, 'band', 0] and partc(p, 14) == [0, 0, '', 0] and partc(p, 11) == [0, 0, '', 0] and cell(p, 14) == [0, 0, 0, 0] and cell(p, 16) == [0, 1, 0, 0]
       and occp(p, 11) == 0 and occp(p, 16) == 0, [partc(p, n) for n in (16, 26, 46, 14, 11)] + [cell(p, 14), cell(p, 16), occp(p, 16)])
    ok('other/expander: المنظرُ الإطباقي — الهيكلُ المعدني من الثنية حتى الطوق (لا بعده) والبرغي نصفان عند الخط المتوسط بالفكين',
       [occq(p, n, '.ortho-frame') for n in (11, 15, 16, 17, 21, 26, 27, 41, 36, 37)] == [1, 1, 1, 0, 1, 1, 0, 1, 1, 0] and [occq(p, n, '.ortho-screw') for n in (11, 21, 12, 41, 31, 42)] == [1, 1, 0, 1, 1, 0],
       [[occq(p, n, '.ortho-frame') for n in (11, 15, 16, 17, 21, 26, 27, 41, 36, 37)], [occq(p, n, '.ortho-screw') for n in (11, 21, 12, 41, 31, 42)]])
    ok('other/expander: الاسمُ من الملف — «موسّع فك» لا «تقويم متحرك» من القائمة', p.evaluate("[orthoForArch(true).name, orthoForArch(false).name, orthoForArch(true).__orthRemovable].join('|')") == 'موسّع فك|موسّع فك|true')
    tab(p); app(p)
    t = body(p)
    ok('other/expander: التبويب — أربعةُ أطواقٍ وهيكلان وبرغيّان بلا صفيحةٍ ولا حاصرات، والوسيلةُ تسمّيها', [tpart(p, n) for n in (16, 26, 36, 46, 14)] == ['band', 'band', 'band', 'band', ''] and p.locator('.orth-app-svg .orth-p-frame').count() == 2
       and p.locator('.orth-app-svg .orth-p-screw').count() == 2 and p.locator('.orth-app-svg .orth-p-plate').count() == 0 and p.locator('.orth-app-svg .orth-p-bow').count() == 0 and p.locator('.orth-app-svg rect.orth-b').count() == 4 and p.locator('.orth-app-svg .orth-p rect.orth-b.band').count() == 4
       and 'طوق 16 · 26 · 46 · 36' in t and 'برغي توسيع علوي' in t and 'برغي توسيع سفلي' in t and 'الجهاز المرسوم هو التلقائي' in t, t[-300:])
    ok('other/expander: زرُّ «تعديل الجهاز» لا «تعديل الحاصرات»، ولا تنبيهَ حاصرةٍ ساقطة من الخريطة المهمَلة', p.locator('button:has-text("تعديل الجهاز")').count() == 1 and p.locator('#orthBody button:has-text("تعديل الحاصرات")').count() == 0 and p.locator('.orth-br-alert').count() == 0)
    ok('other/expander: الطباعةُ تذكر الأطواقَ والبرغي', p.evaluate("(function(){var h=orthPrintHtml(orthViewed());return h.indexOf('طوق')>-1&&h.indexOf('برغي توسيع علوي')>-1&&h.indexOf('16 · 26 · 46 · 36')>-1&&h.indexOf('قوس شفوي')<0;})()"))
    p.click('button:has-text("تعديل الجهاز")'); p.wait_for_timeout(150)
    ok('other/expander: شريطُ التعديل — مكوّنٌ واحد للسن (الطوق، مختاراً) وبرغيّان للجهاز مفعّلان', tools_of(p) == 'band+' and xs_of(p) == 'screw_u+,screw_l+', [tools_of(p), xs_of(p)])
    p.evaluate("orthPartPick('adams'); orthPartX('bow_u'); orthPartX('blocks')"); p.wait_for_timeout(80)
    ok('other/expander: مكوّنُ جهازٍ آخر لا يُختار وإضافتُه لا تُقبل', p.evaluate("_orthPartTool") == 'band' and p.evaluate("_orthPartDraft.extras.join(',')") == 'screw_u,screw_l')
    tap(p, 14); tap(p, 16); pbtn(p, '.orth-part-x[data-x="screw_l"]')
    ok('other/expander: الضغطُ يضع الطوقَ ويزيله، والهيكلُ يتبع أبعدَ طوق، والبرغي السفلي أُزيل', [tpart(p, n) for n in (14, 16, 26)] == ['band', '', 'band'] and p.locator('.orth-app-svg .orth-p-screw').count() == 1 and len(writes_of(db, 'ortho_cases')) == 0)
    p.click('button:has-text("حفظ الجهاز")'); p.wait_for_timeout(300)
    w = writes_of(db, 'ortho_cases')
    ok('other/expander: الحفظُ يكتب الحالةَ كاملةً بنوعها', len(w) == 1 and w[0][1] == {'components': {'kind': 'expander', 'teeth': {'14': 'band', '26': 'band', '46': 'band', '36': 'band'}, 'extras': ['screw_u']}}, w)
    ok('other/expander: المخططُ يتبع المحفوظ — طوقٌ على 14 لا على 16، ولا برغيَّ سفلياً، والهيكلُ بكل جهةٍ حتى طوقها (يمين 14 · يسار 26)', partc(p, 14)[2] == 'band' and partc(p, 16)[2] == '' and occq(p, 11, '.ortho-screw') == 1 and occq(p, 41, '.ortho-screw') == 0
       and [occq(p, n, '.ortho-frame') for n in (11, 14, 15, 16, 21, 25, 26, 27, 41)] == [1, 1, 0, 0, 1, 1, 1, 0, 1], [partc(p, 14), partc(p, 16), occq(p, 41, '.ortho-screw'), [occq(p, n, '.ortho-frame') for n in (11, 14, 15, 16, 21, 25, 26, 27, 41)]])
    ok('other/expander: بلا أخطاء بالكونسول', not errs, errs[:3])
    ctx.close()
    db = mk_db(cases=[kc('expander')], sessions=[]); db.t['ortho_visits'] = []
    db.t['teeth_status'] = [tsr(16, 'extracted'), tsr(26, 'implant')]
    ctx, p, errs = open_card(b, db); tab(p); app(p)
    ok('other/expander: الرحى الأولى المقلوعة أو المزروعة لا تحمل طوقاً — ينتقل للثانية', [tpart(p, n) for n in (16, 17, 26, 27, 36)] == ['', 'band', '', 'band', 'band'] and partc(p, 17)[2] == 'band' and occq(p, 17, '.ortho-frame') == 1 and not errs, [tpart(p, n) for n in (16, 17, 26, 27, 36)])
    ctx.close()
    db = mk_db(cases=[kc('expander', components={'kind': 'removable', 'teeth': {'14': 'adams'}, 'extras': ['bow_u']})], sessions=[dict(sess('S2', 'U', '2026-03-10'), type='تقويم متحرك', treatment_key='ortho-removable')]); db.t['ortho_visits'] = []
    ctx, p, errs = open_card(b, db)
    ok('other/expander: حالةٌ محفوظة لنوعٍ آخر تُهمَل، وجلسةُ «تقويم متحرك» تعير اسمها ولونها والملفُّ يحكم الرسم', partc(p, 14) == [0, 0, '', 0] and partc(p, 16)[2] == 'band' and partc(p, 11)[0] == 0 and occp(p, 11) == 0, [partc(p, 14), partc(p, 16), partc(p, 11)])
    ctx.close()
    r = vkeys(kc('expander'))
    ok('other/expander: نافذةُ الزيارة بلا حقلَي السلك، وفيها التطويق وتفعيلُ البرغي وفكُّ الجهاز بلا مفاتيح السلك ولا الصفيحة',
       r[0] == 'none' and r[1] == 'none' and all(k in r[2] for k in ('band', 'screw', 'debond', 'activation', 'records')) and all(k not in r[2] for k in ('wire_change', 'ligature', 'rebond', 'spring', 'trim', 'clasp_adjust')) and not r[3], r)
    # ══ (ب) الشفاف ══
    db = mk_db(cases=[kc('aligners')], sessions=[sess('S1', 'U', '2026-03-10')]); db.t['ortho_visits'] = []
    ctx, p, errs = open_card(b, db)
    ok('other/aligners: المخططُ بلا أتاشمنت مسجّلة نظيف — لا حاصرات ولا سلك ولا صفيحة ولو سُجّلت جلسةُ تقويمٍ ثابت', cell(p, 11) == [0, 0, 0, 0] and partc(p, 13) == [0, 0, '', 0] and occp(p, 11) == 0 and p.locator('#jawWrap .ortho-anchor').count() == 0, [cell(p, 11), partc(p, 13)])
    tab(p); app(p); t = body(p)
    ok('other/aligners: التبويب — إطارُ القالب لكل فك بلا مكوّنات، والتلميحُ يدلّ على الزر', p.locator('.orth-app-svg .orth-p-tray').count() == 2 and p.locator('.orth-app-svg .orth-p').count() == 0 and 'لا أتاشمنت مسجّلة بعد' in t and p.locator('.orth-part-legend').inner_text().strip() == 'لا أتاشمنت مسجّلة' and 'الجهاز المرسوم هو التلقائي' not in t, t[:260])
    p.click('button:has-text("تعديل الجهاز")'); p.wait_for_timeout(150)
    ok('other/aligners: شريطُ التعديل — الأتاشمنت وحده، بلا سطر «على الجهاز»', tools_of(p) == 'att+' and xs_of(p) == '' and 'على الجهاز' not in p.locator('.orth-part-bar').inner_text())
    tap(p, 13); tap(p, 23); tap(p, 36); tap(p, 36); tap(p, 44)
    p.click('button:has-text("حفظ الجهاز")'); p.wait_for_timeout(300)
    w = writes_of(db, 'ortho_cases')
    ok('other/aligners: الحفظُ يكتب الأتاشمنت على أسنانها', len(w) == 1 and w[0][1] == {'components': {'kind': 'aligners', 'teeth': {'13': 'att', '23': 'att', '44': 'att'}, 'extras': []}}, w)
    ok('other/aligners: المخططُ يرسم الأتاشمنت على أسنانها وحدها، والوسيلةُ تعدّها', [partc(p, n)[2] for n in (13, 23, 44, 36, 11)] == ['att', 'att', 'att', '', ''] and p.locator('[data-tooth-cell="13"] .ortho-att').count() == 1 and p.locator('.orth-app-svg .orth-p rect.fill').count() == 3 and 'أتاشمنت 13 · 23 · 44' in body(p) and not errs,
       [[partc(p, n)[2] for n in (13, 23, 44, 36, 11)], body(p)[-120:], errs[:2]])
    p.click('button:has-text("تعديل الجهاز")'); p.wait_for_timeout(120); tap(p, 13); tap(p, 23); tap(p, 44)
    p.click('button:has-text("حفظ الجهاز")'); p.wait_for_timeout(300)
    w = writes_of(db, 'ortho_cases')
    ok('other/aligners: إزالةُ كل الأتاشمنت تعيد الملفَّ للتلقائي {}', len(w) == 2 and w[1][1] == {'components': {}}, w[-1:])
    ctx.close()
    db = mk_db(cases=[case(arches='lower', appliance='aligners')], sessions=[]); db.t['ortho_visits'] = []
    ctx, p, errs = open_card(b, db); tab(p); app(p)
    p.evaluate("(function(){ orthPartEdit(); orthPartTap(13); orthPartTap(43); })()"); p.wait_for_timeout(120)
    ok('other/aligners: ملفُّ الفك السفلي — قالبٌ واحد وسنُّ الفك الآخر لا يحمل أتاشمنت', p.locator('.orth-app-svg .orth-p-tray').count() == 1 and tpart(p, 13) == '' and tpart(p, 43) == 'att')
    ctx.close()
    r = vkeys(kc('aligners'))
    ok('other/aligners: نافذةُ الزيارة بلا سلكٍ ولا مفاتيح الحاصرات ولا الصفيحة ولا الموسّع', r[0] == 'none' and r[1] == 'none' and all(k not in r[2] for k in ('wire_change', 'ligature', 'rebond', 'debond', 'band', 'screw', 'spring', 'trim', 'clasp_adjust')) and 'records' in r[2] and not r[3], r)
    # ══ (ج) الوظيفي ══
    db = mk_db(cases=[kc('functional')], sessions=[]); db.t['ortho_visits'] = []
    ctx, p, errs = open_card(b, db)
    ok('other/functional: المخطط — قوسٌ علوي وحده، ضمّاتُ آدمز على الأرحاء الأولى، صفيحةٌ بالفكين، وبلوكاتُ العضّ فوق 15–16 و44–45',
       partc(p, 11) == [1, 0, '', 0] and partc(p, 13) == [1, 1, '', 0] and partc(p, 41) == [0, 0, '', 0] and partc(p, 16)[2] == 'adams' and partc(p, 46)[2] == 'adams' and occp(p, 11) == 1 and occp(p, 41) == 1
       and [occq(p, n, '.ortho-block') for n in (14, 15, 16, 17, 25, 26, 44, 45, 46, 34, 35)] == [0, 1, 1, 0, 1, 1, 1, 1, 0, 1, 1], [partc(p, 11), partc(p, 41), [occq(p, n, '.ortho-block') for n in (14, 15, 16, 17, 25, 26, 44, 45, 46, 34, 35)]])
    tab(p); app(p); t = body(p)
    ok('other/functional: التبويب — صفيحتان وقوسٌ علوي وأربعُ بلوكاتٍ وأربعُ ضمّات، والوسيلةُ تسمّي البلوكات', p.locator('.orth-app-svg .orth-p-plate').count() == 2 and p.locator('.orth-app-svg .orth-p-bow').count() == 1 and p.locator('.orth-app-svg .orth-p-block').count() == 4
       and p.locator('.orth-app-svg .orth-p').count() == 4 and 'بلوكات العضّ' in t and 'قوس شفوي علوي' in t and 'قوس شفوي سفلي' not in t, t[-200:])
    p.click('button:has-text("تعديل الجهاز")'); p.wait_for_timeout(150)
    ok('other/functional: شريطُ التعديل — مكوّناتُ المتحرك الأربعة وسبعُ إضافاتٍ منها البلوكات', tools_of(p) == 'adams+,ball,cclasp,spring' and xs_of(p) == 'bow_u+,bow_l,screw_u,screw_l,bite_ant,bite_post,blocks+', [tools_of(p), xs_of(p)])
    pbtn(p, '.orth-part-x[data-x="blocks"]'); pbtn(p, '.orth-part-x[data-x="screw_u"]')
    ok('other/functional: البلوكاتُ تُزال بضغطة والبرغي يُضاف', p.locator('.orth-app-svg .orth-p-block').count() == 0 and p.locator('.orth-app-svg .orth-p-screw').count() == 1)
    p.click('button:has-text("حفظ الجهاز")'); p.wait_for_timeout(300)
    w = writes_of(db, 'ortho_cases')
    ok('other/functional: الحفظُ بنوع «functional»', len(w) == 1 and w[0][1] == {'components': {'kind': 'functional', 'teeth': {'16': 'adams', '26': 'adams', '46': 'adams', '36': 'adams'}, 'extras': ['bow_u', 'screw_u']}}, w)
    ok('other/functional: المخططُ يتبع المحفوظ — لا بلوكات، وبرغيُّ التوسيع العلوي عند الخط المتوسط فوق الصفيحة', occq(p, 15, '.ortho-block') == 0 and occq(p, 11, '.ortho-screw') == 1 and occq(p, 21, '.ortho-screw') == 1 and occq(p, 41, '.ortho-screw') == 0 and occp(p, 11) == 1 and not errs, errs[:2])
    ctx.close()
    r = vkeys(kc('functional'))
    ok('other/functional: نافذةُ الزيارة كالمتحرك — مفاتيحُ الصفيحة بلا سلك', r[0] == 'none' and all(k in r[2] for k in ('screw', 'spring', 'trim', 'clasp_adjust')) and all(k not in r[2] for k in ('wire_change', 'band', 'debond')), r)
    # ══ (د) اللساني ══
    db = mk_db(cases=[kc('lingual', brackets={'11': 'off', '15': 'none'})], sessions=[])
    db.t['ortho_visits'] = [visit_row('V1', '2026-04-10', wire_u='NiTi 0.014', wire_l='NiTi 0.014', elastics=[{'kind': 'class2', 'side': 'both', 'hours': 22}], done=['wire_change'])]
    ctx, p, errs = open_card(b, db)
    ok('other/lingual: من الوجه لا حاصرةَ ولا طوقَ ولا سلك — ومرساةُ المطاط باقية على السنّ الحامل', cell(p, 12) == [0, 0, 0, 0] and cell(p, 16) == [0, 0, 0, 0] and cell(p, 11) == [0, 0, 0, 0] and p.locator('[data-tooth-cell="13"] .ortho-anchor').count() == 1
       and p.locator('[data-tooth-cell="15"] .ortho-anchor').count() == 1 and p.locator('[data-tooth-cell="17"] .ortho-anchor').count() == 1, [cell(p, 12), cell(p, 16), cell(p, 11)])
    ok('other/lingual: المنظرُ الإطباقي — السلكُ على الحافة اللسانية حتى طوق الرحى الأولى، حاصرةٌ على كل سن، طوقٌ على 16، ساقطةٌ على 11، ولا شيء على 15',
       [occq(p, n, '.ortho-wire-lingual') for n in (11, 15, 16, 17, 41, 36, 37)] == [1, 1, 1, 0, 1, 1, 0] and [occq(p, n, '.ortho-lingual-b') for n in (12, 15, 16, 17, 46)] == [1, 0, 1, 0, 1]
       and occq(p, 16, '.ortho-lingual-b.ortho-band') == 1 and occq(p, 12, '.ortho-lingual-b.ortho-band') == 0 and occq(p, 11, '.ortho-lingual-b.ortho-off') == 1 and occq(p, 12, '.ortho-lingual-b.ortho-off') == 0,
       [[occq(p, n, '.ortho-wire-lingual') for n in (11, 15, 16, 17, 41, 36, 37)], [occq(p, n, '.ortho-lingual-b') for n in (12, 15, 16, 17, 46)]])
    L = layer(p)
    ok('other/lingual: المطاطُ يبقى مرسوماً بين سنَّيه، والاسمُ «تقويم لساني»', L is not None and sorted(x[0] for x in L) == ['13-46', '23-36'] and p.evaluate("orthoForArch(true).name") == 'تقويم لساني' and 'مطاط صنف II' in chips(p), [L, chips(p)])
    tab(p); app(p); t = body(p)
    ok('other/lingual: التبويب — خريطةُ الحاصرات نفسها بهيئةٍ لسانية وتلميحٌ يشرحها، وزرُّ «تعديل الحاصرات» باقٍ', p.locator('.orth-app-svg.lingual').count() == 1 and p.locator('.orth-app-svg rect.orth-b').count() > 20 and 'تقويم لساني — الحاصرات والسلك على الوجه اللساني' in t
       and p.locator('#orthBody button:has-text("تعديل الحاصرات")').count() == 1 and p.locator('button:has-text("تعديل الجهاز")').count() == 0 and p.evaluate("getComputedStyle(document.querySelector('.orth-app-svg .orth-app-wire')).strokeDasharray") != 'none', t[:200])
    p.click('#orthBody button:has-text("تعديل الحاصرات")'); p.wait_for_timeout(150)
    ok('other/lingual: بوضع التعديل تلميحُ التعديل وحده (لا يتكرّر تلميحُ اللساني)', 'اضغط السن لتبديل حالته' in body(p) and 'تقويم لساني — الحاصرات' not in body(p))
    tap(p, 11)
    p.click('#orthBody button[onclick*="orthBrSave("]'); p.wait_for_timeout(300)
    w = writes_of(db, 'ortho_cases')
    ok('other/lingual: تعديلُ الحاصرات يحفظ الخريطةَ كما للثابت (الساقطةُ على 11 صارت «بلا»، و15 باقية)', len(w) == 1 and w[0][1] == {'brackets': {'11': 'none', '15': 'none'}}, w)
    ok('other/lingual: المنظرُ الإطباقي يتبع المحفوظ — لا حاصرةَ على 11', occq(p, 11, '.ortho-lingual-b') == 0 and occq(p, 11, '.ortho-wire-lingual') == 1 and occq(p, 12, '.ortho-lingual-b') == 1)
    ok('other/lingual: بلا أخطاء بالكونسول', not errs, errs[:3])
    ctx.close()
    r = vkeys(kc('lingual'))
    ok('other/lingual: نافذةُ الزيارة كالثابت — حقلا السلك ومفاتيحُه', r[0] != 'none' and r[1] != 'none' and all(k in r[2] for k in ('wire_change', 'ligature', 'rebond', 'debond')) and all(k not in r[2] for k in ('screw', 'trim', 'clasp_adjust')), r)
    # ملفٌّ ثابت عادي: لا شيء من اللساني
    db = mk_db(cases=[case(arches='both')], sessions=[]); db.t['ortho_visits'] = []
    ctx, p, errs = open_card(b, db)
    ok('other: الثابتُ العادي كما كان — حاصراتٌ وسلك من الوجه، ولا رسمَ لسانياً ولا هيكلَ ولا برغي بالمنظر الإطباقي', cell(p, 11) == [1, 0, 0, 1] and cell(p, 16) == [0, 1, 0, 1] and p.locator('.ortho-wire-lingual, .ortho-lingual-b, .ortho-frame, .ortho-screw, .ortho-block, .ortho-att').count() == 0, cell(p, 11))
    ctx.close()
    # ══ (هـ) الإنكليزية بمحرّكها الحقيقي · الجوّال بالداكن ══
    for k, words in (('expander', ('Band', 'Upper expansion screw', 'Save appliance')), ('aligners', ('Attachment', 'Save appliance')), ('functional', ('Bite blocks', 'Adams clasp', 'Upper labial bow'))):
        db = mk_db(cases=[kc(k)], sessions=[]); db.t['ortho_visits'] = []
        ctx, p, errs = open_card(b, db, lang='en'); tab(p); app(p)
        t0 = p.locator('#orthBody .orth-box').last.inner_text().replace('\n', ' ')
        p.evaluate("(function(){ orthPartEdit(); })()"); p.wait_for_timeout(200)
        t = p.locator('#orthBody .orth-box').last.inner_text().replace('\n', ' ')
        ok('other/%s: بالإنكليزية — القراءةُ والتعديل بلا عربيٍّ باقٍ' % k, all(x in t for x in words) and not re.search('[\u0600-\u06FF]', t0 + t) and not errs, [t0[:160], t[:300], errs[:2]])
        ctx.close()
    db = mk_db(cases=[kc('lingual')], sessions=[]); db.t['ortho_visits'] = []
    ctx, p, errs = open_card(b, db, lang='en'); tab(p); app(p)
    t = p.locator('#orthBody .orth-box').last.inner_text().replace('\n', ' ')
    ok('other/lingual: بالإنكليزية — التلميحُ مترجم', 'Lingual braces' in t and not re.search('[\u0600-\u06FF]', t) and not errs, [t[:260], errs[:2]])
    ctx.close()
    for k, tool, tooth in (('expander', 'band', 15), ('aligners', 'att', 21)):
        db = mk_db(cases=[kc(k)], sessions=[]); db.t['ortho_visits'] = []
        ctx, p, errs = open_card(b, db, w=390, h=844, theme='dark'); tab(p); app(p)
        p.evaluate("(function(){ orthPartEdit(); })()"); p.wait_for_timeout(150); tap(p, tooth)
        fit = p.evaluate("(function(){var b=document.querySelector('.orth-part-bar').getBoundingClientRect();return b.right<=window.innerWidth+1&&b.left>=-1;})()")
        ok('other/%s: على الجوال بالداكن — الشريطُ داخل الشاشة والضغطُ يضع المكوّن' % k, tpart(p, tooth) == tool and fit and not errs, [tpart(p, tooth), fit, errs[:2]])
        ctx.close()
    db = mk_db(cases=[kc('lingual')], sessions=[]); db.t['ortho_visits'] = []
    ctx, p, errs = open_card(b, db, w=390, h=844, theme='dark')
    ok('other/lingual: على الجوال بالداكن — السلكُ اللساني مرسوم بلا أخطاء', occq(p, 11, '.ortho-wire-lingual') == 1 and occq(p, 11, '.ortho-lingual-b') == 1 and cell(p, 11) == [0, 0, 0, 0] and not errs, errs[:2])
    ctx.close()


# ── ج3 (31/12/2026): الزيارة السريعة من تبويب الجهاز ─────────────────────────────
QV = "(function(){var q=function(s){return document.querySelectorAll(s);},v=function(s){var e=document.querySelector(s);return e?e.value:null;};return {title:(document.querySelector('#orthBody .orth-box-title')||{}).textContent||'',bar:q('.orth-qv').length,wires:q('.orth-qv-wire').length,wu:v('.orth-qv-wire[data-arch=\"U\"] .orth-qv-wsel'),wl:v('.orth-qv-wire[data-arch=\"L\"] .orth-qv-wsel'),nextOn:Array.prototype.map.call(q('.orth-qv-next.on'),function(b){return b.parentElement.getAttribute('data-arch');}).join(','),next:Array.prototype.map.call(q('.orth-qv-next'),function(b){return b.parentElement.getAttribute('data-arch')+':'+b.querySelector('bdi').textContent;}).join(','),els:Array.prototype.map.call(q('.orth-qv-el'),function(e){var t=e.querySelector('.orth-el-teeth');return e.querySelector('select').value+(t?':'+t.textContent:'');}).join(','),lines:q('.orth-app-svg .orth-app-el').length,pick:Array.prototype.map.call(q('.orth-app-svg .orth-t.pick'),function(g){return g.getAttribute('data-tooth');}).join(','),done:Array.prototype.map.call(q('.orth-qv-d.on'),function(b){return b.getAttribute('data-done');}).join(','),keys:Array.prototype.map.call(q('.orth-qv-d'),function(b){return b.getAttribute('data-done');}).join(','),weeks:Array.prototype.map.call(q('.orth-qv-w.on'),function(b){return b.getAttribute('data-w');}).join(','),quick:q('.orth-app-svg.quick').length,tapT:q('.orth-app-svg .orth-t[onclick]').length,saveBtns:q('#orthBody button[onclick=\"orthQvSave()\"]').length,entry:q('#orthBody button[onclick=\"orthQvOpen()\"]').length,brEdit:q('#orthBody button[onclick=\"orthBrEdit()\"]').length,partEdit:q('#orthBody button[onclick=\"orthPartEdit()\"]').length};})()"
def qv(p): return p.evaluate(QV)
def qclick(p, sel): p.evaluate("(function(s){var e=document.querySelector(s);e.dispatchEvent(new MouseEvent('click',{bubbles:true}));})", sel); p.wait_for_timeout(80)
def sc_quick(b):
    V1 = lambda: visit_row('V1', '2026-04-10', wire_u='NiTi 0.014', elastics=[{'kind': 'class2', 'side': 'both', 'hours': 22}], done=['wire_change'])
    def start(cs, visits=None, teeth=None, **kw):
        db = mk_db(cases=[cs], sessions=[]); db.t['ortho_visits'] = [V1()] if visits is None else visits
        if teeth: db.t['teeth_status'] = teeth
        ctx, p, errs = open_card(b, db, **kw); tab(p); app(p)
        return db, ctx, p, errs
    # ══ (أ) الثابت: الدخول · السلك · المطاط بالضغط · ما تمّ · الأسابيع · الحفظ ══
    db, ctx, p, errs = start(case(arches='both'))
    s = qv(p)
    ok('quick: زرُّ «زيارة سريعة» بجانب «تعديل الحاصرات» والتبويبُ بوضعه العادي', s['entry'] == 1 and s['brEdit'] == 1 and s['bar'] == 0 and s['quick'] == 0 and s['title'] == 'الجهاز على الأسنان', s)
    p.click('#orthBody button:has-text("زيارة سريعة")'); p.wait_for_timeout(150)
    s = qv(p)
    ok('quick: الوضع — العنوانُ «زيارة سريعة»، إلغاء · تفاصيل أكثر · حفظ (أعلى وأسفل)، ولا أزرارَ تعديل الجهاز', s['title'] == 'زيارة سريعة' and s['saveBtns'] == 2 and s['entry'] == 0 and s['brEdit'] == 0
       and p.locator('#orthBody button:has-text("تفاصيل أكثر")').count() == 1 and p.locator('#orthBody button:has-text("إلغاء")').count() == 1, s)
    ok('quick: يبدأ ممّا بالفم — السلكُ «بلا تغيير» مع الحالي والتالي المقترَح لكل فك، والمطاطُ الحالي منقول، ولا شيء مؤشَّر', s['wires'] == 2 and s['wu'] == '' and s['wl'] == '' and s['next'] == 'U:NiTi 0.016,L:NiTi 0.012' and s['nextOn'] == ''
       and 'الحالي: NiTi 0.014' in body(p) and s['els'] == 'class2' and s['lines'] == 2 and s['done'] == '' and s['weeks'] == '' and s['quick'] == 1 and s['tapT'] == 32, s)
    qclick(p, '.orth-qv-wire[data-arch="U"] .orth-qv-next')
    s = qv(p)
    ok('quick: «تبديل إلى» يختار السلكَ التالي ويؤشّر «تبديل السلك» وحده', s['wu'] == 'NiTi 0.016' and s['nextOn'] == 'U' and s['done'] == 'wire_change' and s['wl'] == '', s)
    qclick(p, '.orth-qv-wire[data-arch="U"] .orth-qv-next')
    s = qv(p)
    ok('quick: ضغطُه ثانيةً يعيد «بلا تغيير» ويزيل التأشير', s['wu'] == '' and s['nextOn'] == '' and s['done'] == '', s)
    p.select_option('.orth-qv-wire[data-arch="U"] .orth-qv-wsel', 'NiTi 0.018'); p.wait_for_timeout(120)
    s = qv(p)
    ok('quick: القائمةُ تختار أيَّ سلكٍ من المسار (تخطّي قياس) و«تبديل السلك» يتبع', s['wu'] == 'NiTi 0.018' and s['nextOn'] == '' and s['done'] == 'wire_change' and p.locator('.orth-qv-wsel option[value="__other"]').count() == 0, s)
    tap(p, 13)
    s = qv(p)
    ok('quick: الضغطةُ الأولى تعلّم السنَّ والتلميحُ يسمّيه — لا مطاطَ بعد', s['pick'] == '13' and s['els'] == 'class2' and 'اضغط السن الثاني لمدّ المطاط من السن 13' in body(p), [s, body(p)[:200]])
    tap(p, 13)
    ok('quick: السنُّ نفسه ثانيةً يلغي التعليم', qv(p)['pick'] == '' and qv(p)['els'] == 'class2')
    tap(p, 13); tap(p, 43)
    s = qv(p)
    ok('quick: الضغطةُ الثانية تمدّ المطاط وتسمّيه من سنَّيه (13–43 عمودي) وترسمه', s['els'] == 'class2,vertical:13–43' and s['lines'] == 3 and s['pick'] == '', s)
    p.select_option('.orth-qv-el[data-el="1"] .orth-qv-kind', 'box'); p.wait_for_timeout(100)
    ok('quick: نوعُ المطاط يُغيَّر من قائمته', qv(p)['els'] == 'class2,box:13–43')
    qclick(p, '.orth-app-svg .orth-app-el[data-el="1"]')
    ok('quick: ضغطُ خطّ المطاط على المخطط يزيله', qv(p)['els'] == 'class2' and qv(p)['lines'] == 2)
    tap(p, 46); tap(p, 16); tap(p, 43); tap(p, 16)
    s = qv(p)
    ok('quick: 46→16 متصالب و43→16 صنف III — النوعُ من السنَّين لا من ترتيب الضغط', s['els'] == 'class2,cross:46–16,class3:43–16' and s['lines'] == 4, s)
    tap(p, 16); tap(p, 43)
    ok('quick: الزوجُ نفسه ثانيةً (بأيّ ترتيب) يزيل مطاطَه', qv(p)['els'] == 'class2,cross:46–16')
    qclick(p, '.orth-qv-el[data-el="1"] .orth-el-x'); tap(p, 16); tap(p, 46)
    ok('quick: ✕ يزيل المطاط، ويُمدّ من جديد', qv(p)['els'] == 'class2,cross:16–46')
    qclick(p, '.orth-qv-d[data-done="activation"]'); qclick(p, '.orth-qv-w[data-w="6"]'); qclick(p, '.orth-qv-w[data-w="4"]')
    s = qv(p)
    ok('quick: «ما تمّ» بضغطة، والزيارةُ القادمة خيارٌ واحد (4 بعد 6)', s['done'] == 'wire_change,activation' and s['weeks'] == '4', s)
    qclick(p, '.orth-qv-w[data-w="4"]')
    ok('quick: ضغطُ الأسابيع المختارة يلغيها', qv(p)['weeks'] == '')
    qclick(p, '.orth-qv-w[data-w="4"]')
    ok('quick: لا كتابةَ قبل «حفظ الزيارة»', not writes_of(db, 'ortho_visits') and not writes_of(db, 'patients'))
    today = p.evaluate("orthToday()")
    qclick(p, '.orth-qv-save button'); p.wait_for_function("document.querySelectorAll('.orth-qv').length === 0"); p.wait_for_timeout(200)
    w = writes_of(db, 'ortho_visits'); d = w[0][1] if w else {}
    ok('quick: الحفظُ يكتب صفَّ زيارةٍ واحداً بمالكه ومريضه وملفّه وتاريخ اليوم وطبيب آخر زيارة', len(w) == 1 and w[0][0] == 'POST' and d.get('doctor_id') == UID and d.get('patient_id') == 'P1' and d.get('case_id') == 'C1' and d.get('visit_date') == today and d.get('provider_id') == 'D0', d)
    ok('quick: الصفُّ — السلكُ العلوي الجديد والسفليُّ بلا تغيير، المطاطُ كاملاً (الحالي + الجديد)، ما تمّ، وأربعةُ أسابيع',
       d.get('wire_u') == 'NiTi 0.018' and d.get('wire_l') is None and d.get('elastics') == [{'kind': 'class2', 'side': 'both', 'hours': 22}, {'kind': 'cross', 'side': 'right', 'from': 16, 'to': 46}] and d.get('elastics_set') is True
       and d.get('done') == ['wire_change', 'activation'] and d.get('next_weeks') == 4 and d.get('notes') is None and d.get('hygiene') is None, d)
    pw_ = writes_of(db, 'patients')
    ok('quick: «آخر زيارة» للمريض تتقدّم كما بالنافذة', len(pw_) == 1 and pw_[0][1] == {'last_visit': today}, pw_)
    s = qv(p); t = body(p)
    ok('quick: بعد الحفظ التبويبُ يعود لوضعه على «الجهاز» ويعرض السلكَ والمطاط الجديدين', s['title'] == 'الجهاز على الأسنان' and s['entry'] == 1 and s['brEdit'] == 1 and s['quick'] == 0 and s['lines'] == 3
       and 'السلك العلوي الحالي NiTi 0.018' in t and p.locator('.orth-subtab.on').get_attribute('data-sub') == 'appliance' and any('سُجّلت زيارة التقويم' in x for x in toasts(p)), [s, t[-260:]])
    L = p.evaluate("orthChartElasticPairs().map(function(x){return x.join('-');}).sort().join(',')")
    ok('quick: المخططُ الرئيسي يتبع — المطاطُ الجديد 16–46 بين أزواجه، والسلكُ والمطاط بشريحته، وسلكُه مرسوم', L == '13-46,16-46,23-36' and 'NiTi 0.018' in chips(p) and 'مطاط متصالب' in chips(p) and cell(p, 11) == [1, 0, 0, 1], [L, chips(p)])
    p.click('.orth-subtab[data-sub="visits"]'); p.wait_for_timeout(200)
    ok('quick: الزيارةُ بسجل الزيارات كأيّ زيارة', p.locator('.orth-visit').count() == 2 and 'NiTi 0.018' in body(p) and 'تفعيل الجهاز' in body(p), body(p)[:300])
    ok('quick: بلا أخطاء بالكونسول', not errs, errs[:3])
    ctx.close()
    # ══ (ب) «تفاصيل أكثر»: النافذةُ معبّأةٌ بالمسودة والحفظُ منها ══
    db, ctx, p, errs = start(case(arches='both'))
    p.evaluate("orthQvOpen()"); p.wait_for_timeout(120)
    qclick(p, '.orth-qv-wire[data-arch="L"] .orth-qv-next'); tap(p, 14); tap(p, 44); qclick(p, '.orth-qv-d[data-done="ipr"]'); qclick(p, '.orth-qv-w[data-w="6"]')
    p.click('#orthBody button:has-text("تفاصيل أكثر")'); p.wait_for_selector('#orthVisitModal.open'); p.wait_for_timeout(200)
    m = p.evaluate("(function(){return {wu:orthWireGet('U'),wl:orthWireGet('L'),mode:_orthElMode,rows:orthElRowsRead().map(function(e){return e.kind+':'+(e.from||'')+'-'+(e.to||'')+':'+e.hours;}).join(','),done:Array.prototype.map.call(document.querySelectorAll('#orthVisitDone .orth-done.on'),function(b){return b.getAttribute('data-done');}).join(','),weeks:document.getElementById('orthVisitWeeks').value,date:document.getElementById('orthVisitDate').value,bar:document.querySelectorAll('.orth-qv').length,title:document.getElementById('orthVisitTitle').textContent};})()")
    ok('quick: «تفاصيل أكثر» تفتح نافذةَ زيارةٍ جديدة معبّأةً بالمسودة (سلكٌ · مطاط · ما تمّ · أسابيع) والتبويبُ يعود لوضعه بلا كتابة',
       m['wu'] == '' and m['wl'] == 'NiTi 0.012' and m['mode'] == 'set' and m['rows'] == 'class2:-:22,vertical:14-44:' and sorted(m['done'].split(',')) == ['ipr', 'wire_change'] and m['weeks'] == '6' and m['bar'] == 0
       and m['title'] == 'زيارة تقويم جديدة' and not writes_of(db, 'ortho_visits'), m)
    p.fill('#orthVisitNotes', 'ملاحظة'); p.click('#orthVisitModal .btn-save-m'); p.wait_for_function("!document.getElementById('orthVisitModal').classList.contains('open')")
    w = writes_of(db, 'ortho_visits'); d = w[0][1] if w else {}
    ok('quick: الحفظُ من النافذة يكتب المسودةَ مع ما أُضيف فيها', len(w) == 1 and d.get('wire_l') == 'NiTi 0.012' and d.get('wire_u') is None and d.get('elastics') == [{'kind': 'class2', 'side': 'both', 'hours': 22}, {'kind': 'vertical', 'side': 'right', 'from': 14, 'to': 44}]
       and d.get('done') == ['wire_change', 'ipr'] and d.get('next_weeks') == 6 and d.get('notes') == 'ملاحظة' and not errs, [d, errs[:2]])
    ctx.close()
    # ══ (ج) الإلغاء · زيارةٌ فارغة · الحدُّ الأعلى للمطاط · وضعٌ واحد بكل مرة ══
    db, ctx, p, errs = start(case(arches='both'))
    p.evaluate("orthQvOpen()"); p.wait_for_timeout(120)
    qclick(p, '.orth-qv-save button'); p.wait_for_timeout(250)
    ok('quick: زيارةٌ بلا شيء تُرفض بلا كتابة وتبقى المسودة', any('سجّل ما تمّ' in x for x in toasts(p)) and not writes_of(db, 'ortho_visits') and qv(p)['bar'] == 2, qv(p))
    qclick(p, '.orth-qv-w[data-w="4"]'); qclick(p, '.orth-qv-save button'); p.wait_for_timeout(250)
    ok('quick: موعدٌ قادم وحده ليس زيارة', any('سجّل ما تمّ' in x for x in toasts(p)) and not writes_of(db, 'ortho_visits'))
    p.evaluate("orthBrEdit()"); p.wait_for_timeout(100)
    ok('quick: تعديلُ الحاصرات لا يُفتح فوق زيارةٍ سريعة قائمة', p.evaluate("!_orthBrDraft") and qv(p)['bar'] == 2)
    p.evaluate("orthQvElKind(0,'bogus'); orthQvElDel(9); orthQvElDel(-1)"); p.wait_for_timeout(80)
    ok('quick: نوعُ مطاطٍ غيرُ معروف ورقمُ سطرٍ خارج القائمة يُهمَلان', qv(p)['els'] == 'class2' and p.evaluate("_orthQv.els[0].kind") == 'class2')
    for a, z in ((11, 41), (12, 42), (14, 44), (15, 45), (21, 31)): tap(p, a); tap(p, z)
    ok('quick: ستةُ مطاطاتٍ (الحالي + خمسة)', len(qv(p)['els'].split(',')) == 6)
    tap(p, 22); tap(p, 32)
    ok('quick: السابعُ يُرفض برسالة', len(qv(p)['els'].split(',')) == 6 and any('ستة أسطر مطاط على الأكثر' in x for x in toasts(p)))
    tap(p, 17)
    p.click('#orthBody button:has-text("إلغاء")'); p.wait_for_timeout(120)
    s = qv(p)
    ok('quick: الإلغاءُ يعيد التبويبَ كما كان بلا كتابة', s['bar'] == 0 and s['lines'] == 2 and s['entry'] == 1 and not writes_of(db, 'ortho_visits'), s)
    p.evaluate("orthQvOpen()"); p.wait_for_timeout(120)
    s = qv(p)
    ok('quick: فتحٌ جديد يبدأ من الفم لا من المسودة الملغاة', s['els'] == 'class2' and s['pick'] == '' and s['done'] == '' and s['weeks'] == '' and s['wu'] == '', s)
    p.evaluate("orthQvCancel(); orthBrEdit()"); p.wait_for_timeout(120)
    p.evaluate("orthQvOpen()"); p.wait_for_timeout(100)
    ok('quick: بوضع تعديل الحاصرات لا زرَّ زيارةٍ سريعة ولا تُفتح', qv(p)['entry'] == 0 and qv(p)['bar'] == 0 and p.evaluate("!_orthQv && !!_orthBrDraft"))
    ctx.close()
    # ══ (د) فكٌّ واحد · سنٌّ مفقود · ملفٌّ بلا زيارات (السلكُ الأول وطبيبُ النافذة نفسه) ══
    db, ctx, p, errs = start(case(arches='upper'), visits=[], teeth=[tsr(14, 'extracted')])
    p.evaluate("orthVisitOpen()"); p.wait_for_selector('#orthVisitModal.open'); want = p.evaluate("document.getElementById('orthVisitProvider').value"); p.evaluate("closeModal('orthVisitModal')")
    p.evaluate("orthQvOpen()"); p.wait_for_timeout(120)
    s = qv(p)
    ok('quick: ملفُّ الفك العلوي بلا زيارات — سلكٌ واحد يُقترح له أوّلُ المسار، ولا مطاط', s['wires'] == 1 and s['next'] == 'U:NiTi 0.012' and s['els'] == '' and 'لا مطاط' in body(p) and s['tapT'] == 15, s)
    p.evaluate("orthQvTap(46); orthQvTap(36); orthQvWire('L','NiTi 0.014'); orthQvWire('U','Bogus 1'); orthQvDone('screw'); orthQvWeeks(5); orthQvElDel(3); orthQvElKind(0,'x')"); p.wait_for_timeout(100)
    s = qv(p)
    ok('quick: سنُّ الفك الآخر وسلكُه وسلكٌ من خارج المسار ومفتاحُ جهازٍ آخر وأسابيعُ خارج الخيارات — كلُّها تُهمَل', s['pick'] == '' and s['els'] == '' and s['wu'] == '' and s['done'] == '' and s['weeks'] == '' and p.evaluate("_orthQv.wire.L") == '' and p.evaluate("_orthQv.weeks") is None and p.evaluate("_orthQv.wire.U") == '', s)
    tap(p, 13); p.evaluate("orthQvTap(14)"); p.wait_for_timeout(80)
    ok('quick: السنُّ المفقود لا يُضغط ولا يحمل مطاطاً', qv(p)['pick'] == '13' and qv(p)['els'] == '' and p.evaluate("!document.querySelector('.orth-app-svg .orth-t[data-tooth=\"14\"]').hasAttribute('onclick')"))
    tap(p, 16); qclick(p, '.orth-qv-wire[data-arch="U"] .orth-qv-next'); qclick(p, '.orth-qv-save button'); p.wait_for_function("document.querySelectorAll('.orth-qv').length === 0")
    w = writes_of(db, 'ortho_visits'); d = w[0][1] if w else {}
    ok('quick: مطاطٌ بالفك نفسه (13–16) «آخر»، والسلكُ الأول، وطبيبُ الزيارة هو ما تختاره النافذة', len(w) == 1 and d.get('elastics') == [{'kind': 'other', 'side': 'right', 'from': 13, 'to': 16}] and d.get('elastics_set') is True and d.get('wire_u') == 'NiTi 0.012'
       and d.get('done') == ['wire_change'] and d.get('provider_id') == want and want and not errs, [d, want, errs[:2]])
    ctx.close()
    # مطاطٌ سُجّل بين الفكّين قبل أن يصير الملفُّ علوياً فقط: يُنقَل كما هو ولا يُرفض الحفظُ بسببه
    db, ctx, p, errs = start(case(arches='upper'), visits=[visit_row('V1', '2026-04-10', wire_u='NiTi 0.014', elastics=[{'kind': 'class2', 'side': 'right', 'from': 13, 'to': 46}])])
    p.evaluate("orthQvOpen()"); p.wait_for_timeout(120)
    tap(p, 23); tap(p, 26); qclick(p, '.orth-qv-save button'); p.wait_for_timeout(400)
    w = writes_of(db, 'ortho_visits'); d = w[0][1] if w else {}
    ok('quick: مطاطٌ منقولٌ بسنٍّ من فكٍّ خرج من الملف يبقى مع الجديد ولا يمنع الحفظ', len(w) == 1 and d.get('elastics') == [{'kind': 'class2', 'side': 'right', 'from': 13, 'to': 46}, {'kind': 'other', 'side': 'left', 'from': 23, 'to': 26}] and not errs, [d, toasts(p), errs[:2]])
    ctx.close()
    # ══ (هـ) جهازٌ بلا سلك · مرحلةُ التثبيت · ملفٌّ مغلق · وضعُ القراءة ══
    db, ctx, p, errs = start(case(arches='both', appliance='removable', appliance_note=None), visits=[])
    p.evaluate("orthQvOpen()"); p.wait_for_timeout(120)
    s = qv(p)
    ok('quick/removable: بلا سطرَي السلك، ومفاتيحُ الصفيحة بلا مفاتيح السلك، وزرُّ «تعديل الجهاز» مخفي', s['wires'] == 0 and all(k in s['keys'].split(',') for k in ('screw', 'spring', 'trim', 'clasp_adjust')) and 'wire_change' not in s['keys'].split(',') and s['partEdit'] == 0
       and p.locator('.orth-app-svg .orth-p').count() == 4, s)
    p.evaluate("orthPartEdit()"); p.wait_for_timeout(80)
    qclick(p, '.orth-qv-d[data-done="screw"]'); qclick(p, '.orth-qv-w[data-w="3"]'); qclick(p, '.orth-qv-save button'); p.wait_for_function("document.querySelectorAll('.orth-qv').length === 0")
    w = writes_of(db, 'ortho_visits'); d = w[0][1] if w else {}
    ok('quick/removable: تفعيلُ البرغي يُحفظ زيارةً بلا سلكٍ ولا مساسٍ بالمطاط، وتعديلُ الجهاز لم يُفتح فوقها', len(w) == 1 and d.get('done') == ['screw'] and d.get('wire_u') is None and d.get('wire_l') is None and d.get('elastics') == [] and d.get('elastics_set') is False
       and d.get('next_weeks') == 3 and not writes_of(db, 'ortho_cases') and p.evaluate("!_orthPartDraft") and qv(p)['partEdit'] == 1 and not errs, [d, errs[:2]])
    ctx.close()
    db, ctx, p, errs = start(case(arches='both', status='retention', retention_on='2026-11-01'))
    p.evaluate("orthQvOpen()"); p.wait_for_timeout(120)
    s = qv(p)
    ok('quick/retention: بمرحلة التثبيت لا مطاطَ ولا أسنانَ تُضغط — «ما تمّ» والموعد فقط', s['bar'] == 2 and s['quick'] == 0 and s['tapT'] == 0 and s['lines'] == 0 and p.locator('.orth-qv-els').count() == 0 and 'retainer_check' in s['keys'].split(','), s)
    p.evaluate("orthQvTap(13); orthQvTap(43)"); qclick(p, '.orth-qv-d[data-done="retainer_check"]'); qclick(p, '.orth-qv-save button'); p.wait_for_function("document.querySelectorAll('.orth-qv').length === 0")
    w = writes_of(db, 'ortho_visits'); d = w[0][1] if w else {}
    ok('quick/retention: مراجعةُ المثبّت تُحفظ والمطاطُ لا يُمسّ', len(w) == 1 and d.get('done') == ['retainer_check'] and d.get('elastics') == [] and d.get('elastics_set') is False and not errs, [d, errs[:2]])
    ctx.close()
    db, ctx, p, errs = start(case(arches='both', status='finished', ended_on='2026-12-01'))
    p.evaluate("orthQvOpen()"); p.wait_for_timeout(120)
    ok('quick: ملفٌّ مغلق — لا زرَّ ولا وضع، والنداءُ المباشر يُرفض برسالة', qv(p)['entry'] == 0 and qv(p)['bar'] == 0 and any('الملف مغلق' in x for x in toasts(p)) and p.evaluate("!_orthQv"))
    ctx.close()
    db = mk_db(cases=[case(arches='both')], sessions=[]); db.t['ortho_visits'] = [V1()]; db.rpc['my_subscription_state'] = {'level': 'read', 'plan': 'pro', 'status': 'expired'}
    ctx, p, errs = open_card(b, db); tab(p); app(p)
    vis = p.evaluate("Array.prototype.map.call(document.querySelectorAll('#orthBody button[onclick=\"orthQvOpen()\"]'), function(x){return getComputedStyle(x).display;})")
    p.evaluate("(function(){ orthQvOpen(); orthQvSave(); })()"); p.wait_for_timeout(300)
    ok('quick: بوضع القراءة الزرُّ مخفي والوضعُ لا يُفتح ولا كتابة', vis == ['none'] and qv(p)['bar'] == 0 and p.evaluate("!_orthQv") and not writes_of(db, 'ortho_visits'), [vis, qv(p)])
    ctx.close()
    # ══ (و) الجوّال: المخططُ لا يعود لأوّله بعد الضغط · الشريطُ داخل الشاشة · الإنكليزية بمحرّكها ══
    db, ctx, p, errs = start(case(arches='both'), w=390, h=844, theme='dark')
    SL = "document.querySelector('.orth-app-scroll').scrollLeft"
    p.evaluate("orthQvOpen()"); p.wait_for_timeout(150)
    p.evaluate("document.querySelector('.orth-app-scroll').scrollLeft = -200"); p.wait_for_timeout(80)
    x0 = p.evaluate(SL); tap(p, 13); x1 = p.evaluate(SL); tap(p, 43); x2 = p.evaluate(SL)
    fit = p.evaluate("(function(){return Array.prototype.every.call(document.querySelectorAll('.orth-qv, .orth-qv .orth-part-row, .orth-qv select, .orth-qv button'),function(e){var r=e.getBoundingClientRect();return r.right<=window.innerWidth+1&&r.left>=-1;});})()")
    ok('quick: على الجوال بالداكن — المخططُ يبقى مكانَه بعد كل ضغطة (لا يعود لأوّله) والمطاطُ يُمدّ، والشريطُ داخل الشاشة', x0 != 0 and x1 == x0 and x2 == x0 and qv(p)['els'] == 'class2,vertical:13–43' and fit and not errs, [x0, x1, x2, qv(p)['els'], fit, errs[:2]])
    p.evaluate("orthQvCancel(); orthBrEdit()"); p.wait_for_timeout(120)
    p.evaluate("document.querySelector('.orth-app-scroll').scrollLeft = -180"); p.wait_for_timeout(80)
    y0 = p.evaluate(SL); tap(p, 14); y1 = p.evaluate(SL)
    ok('quick: وتعديلُ الحاصرات كذلك — المخططُ لا يعود لأوّله بعد الضغط', y0 != 0 and y1 == y0 and p.evaluate("_orthBrDraft['14']") == 'band', [y0, y1])
    ctx.close()
    db, ctx, p, errs = start(case(arches='both'), lang='en')
    p.evaluate("orthQvOpen()"); p.wait_for_timeout(200); tap(p, 13)
    t = p.locator('#orthBody .orth-box').last.inner_text().replace('\n', ' ')
    ok('quick: بالإنكليزية — الشريطُ والتلميحُ والأزرار بلا عربيٍّ باقٍ', all(x in t for x in ('Quick visit', 'Change to', 'Save visit', 'More details', 'Next visit in', 'weeks', 'Class II elastics', 'Tap the second tooth')) and not re.search('[\u0600-\u06FF]', t) and not errs, [t[:600], errs[:2]])
    ctx.close()


# ── ج4 (1/1/2027 · M310): جهازٌ مختلف لكل فك ─────────────────────────────────────
def sc_arch(b):
    def two(up, lo, **kw):
        kw.setdefault('brackets', {}); kw.setdefault('components', {}); kw.setdefault('components_l', {})
        return case(arches='both', appliance=up, appliance_l=lo, appliance_note=None, **kw)
    def start(cs, visits=None, sessions=None, **kw):
        db = mk_db(cases=[cs], sessions=sessions or []); db.t['ortho_visits'] = visits or []
        ctx, p, errs = open_card(b, db, **kw)
        return db, ctx, p, errs
    BTN = "(function(){var m=function(s){return document.querySelectorAll('#orthBody button[onclick^=\"'+s+'\"]').length;};return [m('orthQvOpen('),m('orthBrEdit('),m('orthPartEdit(')];})()"
    VIS = "(function(){ orthVisitOpen(); var r=[getComputedStyle(document.getElementById('orthVisitWireUGroup')).display, getComputedStyle(document.getElementById('orthVisitWireLGroup')).display, Array.prototype.map.call(document.querySelectorAll('#orthVisitDone [data-done]'),function(x){return x.getAttribute('data-done');})]; closeModal('orthVisitModal'); return r; })()"
    # ══ (أ) نموذجُ الملف: حقلُ «جهاز الفك السفلي» ══
    db, ctx, p, errs = start(case(arches='both', components={}, components_l={}, appliance_l=None, brackets={}))
    tab(p)
    p.evaluate("orthCaseOpen('edit')"); p.wait_for_selector('#orthCaseModal.open'); p.wait_for_timeout(150)
    F = "(function(){var g=document.getElementById('orthCaseApplianceLGroup'),l=document.getElementById('orthCaseApplianceL');return [getComputedStyle(g).display!=='none', l.value, l.options.length, l.options[0].textContent];})()"
    ok('arch/form: للفكّين وبجهازٍ مختار يظهر «جهاز الفك السفلي» وقيمتُه «كالفك العلوي» ومعه كلُّ الأجهزة', p.evaluate(F) == [True, '', 10, 'كالفك العلوي'], p.evaluate(F))
    p.select_option('#orthCaseApplianceL', 'fixed_metal'); p.wait_for_timeout(80)
    ok('arch/form: اختيارُ جهاز الملف نفسه يعود «كالفك العلوي»', p.evaluate(F)[1] == '')
    p.select_option('#orthCaseApplianceL', 'removable'); p.select_option('#orthCaseArches', 'upper'); p.wait_for_timeout(80)
    ok('arch/form: فكٌّ واحد يُخفي الحقلَ ويفرغه', p.evaluate(F)[:2] == [False, ''])
    p.select_option('#orthCaseArches', 'both'); p.select_option('#orthCaseAppliance', ''); p.wait_for_timeout(80)
    ok('arch/form: بلا جهازٍ للملف يبقى مخفياً', p.evaluate(F)[0] is False)
    NL = "(function(){var g=document.getElementById('orthCaseApplianceNoteLGroup'),i=document.getElementById('orthCaseApplianceNoteL');return [getComputedStyle(g).display!=='none', i.value, i.maxLength];})()"
    ok('arch/form: «تفاصيل جهاز الفك السفلي» مخفيٌّ ما دام السفلي «كالفك العلوي»', p.evaluate(NL) == [False, '', 120], p.evaluate(NL))
    p.select_option('#orthCaseAppliance', 'fixed_ceramic'); p.select_option('#orthCaseApplianceL', 'removable'); p.wait_for_timeout(80)
    ok('arch/form: واختيارُ جهازٍ سفليٍّ مختلف يُظهره', p.evaluate(NL)[0] is True)
    p.evaluate("document.getElementById('orthCaseApplianceNoteL').value = new Array(122).join('x')")
    p.click('#orthCaseModal .btn-save-m'); p.wait_for_timeout(300)
    ok('arch/form: نصٌّ أطول من 120 حرفاً يُرفَض قبل الكتابة والنافذةُ باقية', len(writes_of(db, 'ortho_cases')) == 0 and p.evaluate("document.getElementById('orthCaseModal').classList.contains('open')") and any('النص طويل' in t for t in toasts(p)))
    p.fill('#orthCaseApplianceNoteL', '  Hawley   0.7 ')
    p.click('#orthCaseModal .btn-save-m'); p.wait_for_function("!document.getElementById('orthCaseModal').classList.contains('open')")
    w = writes_of(db, 'ortho_cases')
    ok('arch/form: الحفظُ يكتب الجهازين وتفاصيلَ كلٍّ منهما (السفليةُ منظَّفة)', len(w) == 1 and w[0][1].get('appliance') == 'fixed_ceramic' and w[0][1].get('appliance_l') == 'removable' and w[0][1].get('arches') == 'both'
       and w[0][1].get('appliance_note') == 'MBT 0.022' and w[0][1].get('appliance_note_l') == 'Hawley 0.7', w)
    t = body(p)
    ok('arch/form: بيانات الملف تسمّي الجهازين — علوي وسفلي — وتفاصيلُ كل جهازٍ بجانبه', 'علوي تقويم ثابت خزفي MBT 0.022 · سفلي جهاز متحرك Hawley 0.7' in t, t[:260])
    ok('arch/form: الطباعةُ تسمّيهما كذلك', p.evaluate("(function(){var h=orthPrintHtml(orthViewed());return h.indexOf('علوي: تقويم ثابت خزفي — MBT 0.022 · سفلي: جهاز متحرك — Hawley 0.7')>-1;})()"))
    p.evaluate("orthCaseOpen('edit')"); p.wait_for_selector('#orthCaseModal.open'); p.wait_for_timeout(150)
    ok('arch/form: فتحُ النموذج ثانيةً يعرض المحفوظ مع تفاصيل السفلي', p.evaluate(F)[:2] == [True, 'removable'] and p.evaluate(NL)[:2] == [True, 'Hawley 0.7'], p.evaluate(NL))
    p.select_option('#orthCaseApplianceL', ''); p.wait_for_timeout(60)
    ok('arch/form: العودةُ لـ«كالفك العلوي» تُخفي حقلَ التفاصيل', p.evaluate(NL)[0] is False)
    p.select_option('#orthCaseApplianceL', 'removable'); p.select_option('#orthCaseArches', 'lower'); p.wait_for_timeout(60)
    p.click('#orthCaseModal .btn-save-m'); p.wait_for_function("!document.getElementById('orthCaseModal').classList.contains('open')")
    w = writes_of(db, 'ortho_cases')
    ok('arch/form: تحويلُ الملف لفكٍّ واحد يمسح جهازَ السفلي وتفاصيلَه (والنصُّ باقٍ بالحقل المخفي)', len(w) == 2 and w[1][1].get('appliance_l') is None and w[1][1].get('appliance_note_l', 'x') is None and w[1][1].get('appliance_note') == 'MBT 0.022'
       and w[1][1].get('arches') == 'lower' and 'سفلي جهاز متحرك' not in body(p) and 'Hawley' not in body(p) and not errs, [w[-1:], errs[:2]])
    ctx.close()
    db, ctx, p, errs = start(case(arches='both', appliance='fixed_metal', appliance_l=None, appliance_note='MBT 0.022', appliance_note_l='Hawley', components={}, components_l={}, brackets={}))
    tab(p); t = body(p)
    p.evaluate("orthCaseOpen('edit')"); p.wait_for_selector('#orthCaseModal.open'); p.wait_for_timeout(150)
    ok('arch/form: تفاصيلُ سفلي باقيةٌ على ملفٍّ بجهازٍ واحد لا تُعرَض ولا تملأ الحقل', 'Hawley' not in t and 'MBT 0.022' in t and p.evaluate(NL)[:2] == [False, ''] and 'Hawley' not in p.evaluate("orthPrintHtml(orthViewed())") and not errs, [t[:200], p.evaluate(NL)])
    ctx.close()
    # ══ (ب) ثابتٌ بالعلوي ومتحركٌ بالسفلي ══
    db, ctx, p, errs = start(two('fixed_metal', 'removable', brackets={'16': 'off', '46': 'off'}))
    ok('arch/mixed: المخطط — العلوي حاصراتٌ وسلك (16 ساقطة)، والسفلي متحركٌ بقوسه وضمّاته وصفيحته بلا حاصرات (وحالةُ 46 المخزَّنة تُهمَل)',
       cell(p, 11) == [1, 0, 0, 1] and cell(p, 16) == [0, 0, 1, 1] and cell(p, 41)[:3] == [0, 0, 0] and cell(p, 46) == [0, 0, 0, 0] and partc(p, 41)[0] == 1 and partc(p, 46)[2] == 'adams' and partc(p, 11)[:3] == [0, 0, '']
       and occp(p, 41) == 1 and occp(p, 11) == 0, [cell(p, 11), cell(p, 16), cell(p, 41), cell(p, 46), partc(p, 41), partc(p, 46), occp(p, 41), occp(p, 11)])
    tab(p); app(p); t = body(p)
    ok('arch/mixed: التبويب — حاصراتُ العلوي وسلكُه وحده، وصفيحةُ السفلي وقوسُه وضمّتاه، والأزرارُ الثلاثة', p.locator('.orth-app-svg rect.orth-b').count() == 12 and p.locator('.orth-app-svg .orth-app-wire').count() == 1
       and p.locator('.orth-app-svg .orth-p-plate').count() == 1 and p.locator('.orth-app-svg .orth-p-plate[data-arch="L"]').count() == 1 and p.locator('.orth-app-svg .orth-p-bow').count() == 1 and [tpart(p, n) for n in (46, 36, 16)] == ['adams', 'adams', '']
       and p.evaluate(BTN) == [1, 1, 1], [p.locator('.orth-app-svg rect.orth-b').count(), p.evaluate(BTN)])
    ok('arch/mixed: الوسيلةُ تعدّ حاصرات العلوي وحده (ساقطةٌ واحدة لا اثنتان) وتسمّي مكوّنات السفلي', 'حاصرة ساقطة 1' in t and 'حاصرة 10 طوق 1' in t and 'بلا حاصرة 4' in t and 'ضمّة آدمز 46 · 36' in t and 'قوس شفوي سفلي' in t and 'قوس شفوي علوي' not in t, t[-300:])
    p.click('.orth-subtab[data-sub="summary"]'); p.wait_for_timeout(150)
    al = p.evaluate("(document.querySelector('.orth-br-alert')||{}).innerText||''")
    ok('arch/mixed: تنبيهُ الحاصرة الساقطة يسمّي 16 وحدها', '16' in al and '46' not in al, al)
    r = p.evaluate(VIS)
    ok('arch/mixed: نافذةُ الزيارة — سلكُ العلوي وحده، ومفاتيحُ السلك والصفيحة معاً', r[0] != 'none' and r[1] == 'none' and all(k in r[2] for k in ('wire_change', 'rebond', 'screw', 'trim', 'clasp_adjust')), r)
    app(p)
    p.click('#orthBody button:has-text("تعديل الحاصرات")'); p.wait_for_timeout(150)
    ok('arch/mixed: بتعديل الحاصرات أسنانُ العلوي وحدها تُضغط، وزرُّ «تعديل الجهاز» يغيب', p.locator('.orth-app-svg .orth-t[onclick]').count() == 16 and p.evaluate("!document.querySelector('.orth-app-svg .orth-t[data-tooth=\"46\"]').hasAttribute('onclick')") and p.evaluate(BTN) == [0, 0, 0])
    p.evaluate("orthBrTap(46); orthPartEdit(); orthPartEdit('components_l')"); tap(p, 14)
    ok('arch/mixed: ضغطُ سنٍّ سفلي لا يغيّر شيئاً، وتعديلُ الجهاز لا يُفتح فوق تعديل الحاصرات', p.evaluate("JSON.stringify(_orthBrDraft)") == '{"14":"band","16":"off","46":"off"}' and p.evaluate("!_orthPartDraft"), p.evaluate("JSON.stringify(_orthBrDraft)"))
    p.click('#orthBody button[onclick*="orthBrSave("]'); p.wait_for_timeout(300)
    w = writes_of(db, 'ortho_cases')
    ok('arch/mixed: حفظُ الحاصرات يكتب خريطتها وحدها', len(w) == 1 and w[0][1] == {'brackets': {'14': 'band', '16': 'off', '46': 'off'}}, w)
    p.click('#orthBody button:has-text("تعديل الجهاز")'); p.wait_for_timeout(150)
    ok('arch/mixed: بتعديل الجهاز مكوّناتُ المتحرك وإضافاتُ الفك السفلي، وأسنانُه وحدها تُضغط، وزرُّ «تعديل الحاصرات» يغيب', tools_of(p) == 'adams+,ball,cclasp,spring' and xs_of(p) == 'bow_l+,screw_l,bite_ant,bite_post'
       and p.locator('.orth-app-svg .orth-t[onclick]').count() == 16 and p.evaluate("!document.querySelector('.orth-app-svg .orth-t[data-tooth=\"16\"]').hasAttribute('onclick')") and p.evaluate(BTN)[1] == 0, [tools_of(p), xs_of(p)])
    p.evaluate("orthPartTap(16); orthPartX('bow_u'); orthBrEdit()"); tap(p, 44)
    ok('arch/mixed: سنٌّ علوي وإضافةٌ علوية يُهمَلان، وتعديلُ الحاصرات لا يُفتح فوق تعديل الجهاز', p.evaluate("JSON.stringify([_orthPartDraft.teeth, _orthPartDraft.extras, _orthPartDraft.col, !_orthBrDraft])") == '[{"36":"adams","44":"adams","46":"adams"},["bow_l"],"components_l",true]', p.evaluate("JSON.stringify([_orthPartDraft.teeth, _orthPartDraft.extras, _orthPartDraft.col, !_orthBrDraft])"))
    p.click('button:has-text("حفظ الجهاز")'); p.wait_for_timeout(300)
    w = writes_of(db, 'ortho_cases')
    ok('arch/mixed: حفظُ الجهاز يكتب عمودَ الفك السفلي وحده', len(w) == 2 and w[1][1] == {'components_l': {'kind': 'removable', 'teeth': {'46': 'adams', '36': 'adams', '44': 'adams'}, 'extras': ['bow_l']}}, w[-1:])
    ok('arch/mixed: المخططُ يتبع — ضمّةٌ على 44 وطوقٌ على 14', partc(p, 44)[2] == 'adams' and cell(p, 14) == [0, 1, 0, 1] and cell(p, 46) == [0, 0, 0, 0], [partc(p, 44), cell(p, 14)])
    p.evaluate("orthQvOpen()"); p.wait_for_timeout(150)
    s = qv(p)
    p.evaluate("orthQvWire('L','NiTi 0.014')"); p.wait_for_timeout(60)
    ok('arch/mixed: الزيارةُ السريعة — سطرُ سلكٍ للعلوي وحده، وسلكُ السفلي لا يُقبل، ومفاتيحُ الجهازين', s['wires'] == 1 and s['next'].startswith('U:') and p.evaluate("_orthQv.wire.L") == '' and all(k in s['keys'].split(',') for k in ('wire_change', 'screw')), s)
    ok('arch/mixed: بلا أخطاء بالكونسول', not errs, errs[:3])
    ctx.close()
    # ══ (ب٢) موسّعٌ بالعلوي وثابتٌ بالسفلي (الأشيع) ══
    db, ctx, p, errs = start(two('expander', 'fixed_metal', brackets={'46': 'off', '16': 'off'}))
    ok('arch/rpe: المخطط — موسّعٌ بالعلوي (طوقان وبرغي، وحالةُ 16 المخزَّنة تُهمَل)، وحاصراتُ السفلي وسلكُه بحالاتها (46 ساقطة · 36 طوق · 47 بلا)',
       partc(p, 16)[2] == 'band' and cell(p, 16)[2] == 0 and cell(p, 11) == [0, 0, 0, 0] and occq(p, 11, '.ortho-screw') == 1 and cell(p, 46) == [0, 0, 1, 1] and cell(p, 36) == [0, 1, 0, 1] and cell(p, 41) == [1, 0, 0, 1] and cell(p, 47) == [0, 0, 0, 0],
       [partc(p, 16), cell(p, 16), cell(p, 46), cell(p, 36), cell(p, 41), cell(p, 47)])
    tab(p); app(p); t = body(p)
    ok('arch/rpe: التبويب — حاصراتُ السفلي وسلكُه، وأطواقُ العلوي وبرغيُّه، وزرّا التعديل', p.locator('.orth-app-svg > rect.orth-b').count() + p.locator('.orth-app-svg rect.orth-b').count() >= 12 and p.locator('.orth-app-svg .orth-app-wire').count() == 1
       and p.locator('.orth-app-svg .orth-p-screw').count() == 1 and [tpart(p, n) for n in (16, 26, 46)] == ['band', 'band', ''] and p.evaluate(BTN) == [1, 1, 1] and 'حاصرة ساقطة 1' in t and 'طوق 16 · 26' in t, [p.evaluate(BTN), t[-240:]])
    r = p.evaluate(VIS)
    ok('arch/rpe: نافذةُ الزيارة — سلكُ السفلي وحده، ومفاتيحُ الموسّع والسلك', r[0] == 'none' and r[1] != 'none' and all(k in r[2] for k in ('band', 'screw', 'debond', 'wire_change', 'rebond')) and 'trim' not in r[2] and not errs, r)
    ctx.close()
    # ══ (ج) موسّعٌ بالعلوي ومتحركٌ بالسفلي: جهازان بلا سلك ══
    db, ctx, p, errs = start(two('expander', 'removable'))
    ok('arch/two: المخطط — طوقا الموسّع وهيكلُه وبرغيُّه بالعلوي، وصفيحةُ المتحرك وقوسُه بالسفلي، بلا حاصراتٍ بأيّ فك', partc(p, 16)[2] == 'band' and occq(p, 11, '.ortho-screw') == 1 and occq(p, 14, '.ortho-frame') == 1 and occp(p, 11) == 0 and occp(p, 41) == 1
       and partc(p, 41)[0] == 1 and partc(p, 46)[2] == 'adams' and occq(p, 41, '.ortho-frame') == 0 and occq(p, 41, '.ortho-screw') == 0 and cell(p, 11) == [0, 0, 0, 0] and cell(p, 41)[:3] == [0, 0, 0] and cell(p, 16)[0] == 0, [partc(p, 16), partc(p, 46), occp(p, 41), cell(p, 11), cell(p, 41)])
    ok('arch/two: لكل فكٍّ اسمُ جهازه', p.evaluate("orthoForArch(true).name") == 'موسّع فك' and 'متحرك' in p.evaluate("orthoForArch(false).name"))
    tab(p); app(p); t = body(p)
    ok('arch/two: التبويب — زرٌّ لكل جهاز ولا زرَّ حاصرات، ووسيلتان', p.evaluate(BTN) == [1, 0, 2] and p.locator('#orthBody button:has-text("تعديل الجهاز العلوي")').count() == 1 and p.locator('#orthBody button:has-text("تعديل الجهاز السفلي")').count() == 1
       and p.locator('.orth-part-legend').count() == 2 and 'طوق 16 · 26' in t and 'ضمّة آدمز 46 · 36' in t and t.count('الجهاز المرسوم هو التلقائي') == 1, [p.evaluate(BTN), t[-260:]])
    r = p.evaluate(VIS)
    ok('arch/two: نافذةُ الزيارة بلا سلك، ومفاتيحُ الموسّع والصفيحة بلا مفاتيح السلك', r[0] == 'none' and r[1] == 'none' and all(k in r[2] for k in ('band', 'screw', 'debond', 'trim')) and 'wire_change' not in r[2] and 'ligature' not in r[2], r)
    p.click('#orthBody button:has-text("تعديل الجهاز العلوي")'); p.wait_for_timeout(150)
    ok('arch/two: تعديلُ العلوي — الطوقُ وبرغيُّ العلوي وحدهما', tools_of(p) == 'band+' and xs_of(p) == 'screw_u+' and p.evaluate("_orthPartDraft.col") == 'components', [tools_of(p), xs_of(p)])
    tap(p, 14); p.evaluate("orthPartTap(46)")
    p.click('button:has-text("حفظ الجهاز")'); p.wait_for_timeout(300)
    w = writes_of(db, 'ortho_cases')
    ok('arch/two: حفظُه يكتب عمودَ العلوي وحده', len(w) == 1 and w[0][1] == {'components': {'kind': 'expander', 'teeth': {'16': 'band', '26': 'band', '14': 'band'}, 'extras': ['screw_u']}}, w)
    p.click('#orthBody button:has-text("تعديل الجهاز السفلي")'); p.wait_for_timeout(150)
    ok('arch/two: تعديلُ السفلي — مكوّناتُ المتحرك وإضافاتُ السفلي', tools_of(p) == 'adams+,ball,cclasp,spring' and xs_of(p) == 'bow_l+,screw_l,bite_ant,bite_post' and p.evaluate("_orthPartDraft.col") == 'components_l')
    pbtn(p, '.orth-part-x[data-x="screw_l"]'); p.evaluate("orthPartTap(14)"); tap(p, 46)
    p.click('button:has-text("حفظ الجهاز")'); p.wait_for_timeout(300)
    w = writes_of(db, 'ortho_cases')
    ok('arch/two: حفظُه يكتب عمودَ السفلي وحده، والعلويُّ المحفوظ باقٍ بالرسم', len(w) == 2 and w[1][1] == {'components_l': {'kind': 'removable', 'teeth': {'36': 'adams'}, 'extras': ['bow_l', 'screw_l']}} and partc(p, 14)[2] == 'band'
       and partc(p, 46)[2] == '' and occq(p, 41, '.ortho-screw') == 1 and occq(p, 11, '.ortho-screw') == 1, [w[-1:], partc(p, 14), partc(p, 46)])
    p.click('#orthBody button:has-text("تعديل الجهاز السفلي")'); p.wait_for_timeout(120); p.click('#orthBody button:has-text("الجهاز التلقائي")'); p.wait_for_timeout(100)
    p.click('button:has-text("حفظ الجهاز")'); p.wait_for_timeout(300)
    w = writes_of(db, 'ortho_cases')
    ok('arch/two: «الجهاز التلقائي» يعيد السفلي وحده للتلقائي {}', len(w) == 3 and w[2][1] == {'components_l': {}} and partc(p, 46)[2] == 'adams' and partc(p, 14)[2] == 'band' and not errs, [w[-1:], errs[:2]])
    ctx.close()
    # ══ (د) لسانيٌّ بالعلوي وثابتٌ بالسفلي ══
    db, ctx, p, errs = start(two('lingual', 'fixed_metal'))
    ok('arch/lingual: المخطط — العلوي بلا شيء من الوجه ورسمُه بالإطباقي، والسفلي حاصراتٌ وسلك من الوجه بلا رسمٍ إطباقي', cell(p, 11) == [0, 0, 0, 0] and cell(p, 41) == [1, 0, 0, 1] and occq(p, 11, '.ortho-wire-lingual') == 1 and occq(p, 11, '.ortho-lingual-b') == 1
       and occq(p, 41, '.ortho-wire-lingual') == 0 and occq(p, 41, '.ortho-lingual-b') == 0, [cell(p, 11), cell(p, 41)])
    tab(p); app(p)
    D = "(function(){var a=document.querySelector('.orth-app-svg .orth-app-wire.lg'),z=document.querySelector('.orth-app-svg .orth-app-wire:not(.lg)');return [document.querySelectorAll('.orth-app-svg .orth-b.lg').length, document.querySelectorAll('.orth-app-svg rect.orth-b:not(.lg)').length, a?getComputedStyle(a).strokeDasharray:'', z?getComputedStyle(z).strokeDasharray:'', getComputedStyle(document.querySelector('.orth-app-svg rect.orth-b.lg')).strokeDasharray, getComputedStyle(document.querySelector('.orth-app-svg rect.orth-b:not(.lg)')).strokeDasharray];})()"
    d = p.evaluate(D)
    ok('arch/lingual: التبويب — الهيئةُ المتقطّعة على حاصرات العلوي وسلكه وحدها، والتلميحُ ظاهر', d[0] == 12 and d[1] == 12 and d[2] not in ('', 'none') and d[3] == 'none' and d[4] not in ('', 'none') and d[5] == 'none' and 'تقويم لساني — الحاصرات والسلك على الوجه اللساني' in body(p) and not errs, d)
    ctx.close()
    # ══ (هـ) حالاتُ الحدود: ملفٌّ غيرُ فعّال · بقايا جهازٍ سفلي على ملفٍّ بفكٍّ واحد · جلسةٌ بلا فك ══
    db, ctx, p, errs = start(case(arches='upper', appliance='fixed_metal', appliance_l='removable', components={}, components_l={'kind': 'removable', 'teeth': {'46': 'ball'}, 'extras': []}, brackets={}))
    tab(p); app(p)
    ok('arch/edge: جهازٌ سفلي باقٍ على ملفٍّ صار للفك العلوي يُهمَل — ملفٌّ بجهازٍ واحد كما كان', p.evaluate(BTN) == [1, 1, 0] and p.locator('.orth-app-svg .orth-p').count() == 0 and p.locator('.orth-app-svg rect.orth-b').count() == 12 and cell(p, 46) == [0, 0, 0, 0] and partc(p, 46)[2] == ''
       and p.evaluate("!orthSplit(orthViewed())"), p.evaluate(BTN))
    p.click('.orth-subtab[data-sub="summary"]'); p.wait_for_timeout(120)
    ok('arch/edge: وبياناتُه لا تذكر جهازاً سفلياً', 'سفلي جهاز متحرك' not in body(p) and 'تقويم ثابت معدني' in body(p))
    ctx.close()
    db, ctx, p, errs = start(two('fixed_metal', 'removable', status='assessment', started_on=None), sessions=[sess('S1', 'U', '2026-03-10')])
    ok('arch/edge: ملفٌّ قيد الدراسة لا يحكم المخطط — الجلساتُ ترسم كما كانت', cell(p, 11) == [1, 0, 0, 1] and partc(p, 41)[:3] == [0, 0, ''] and occp(p, 41) == 0 and not errs, [cell(p, 11), partc(p, 41)])
    ctx.close()
    db, ctx, p, errs = start(two('fixed_metal', 'removable'), sessions=[dict(sess('S1', 'U', '2026-03-10'), arch=None)])
    nm = p.evaluate("[orthoForArch(true).name, orthoForArch(false).name, orthoForArch(false).__orthRemovable].join('|')")
    ok('arch/edge: جلسةُ تقويمٍ ثابت بلا فكٍّ تعير اسمها للعلوي وحده، والسفلي باسم المتحرك', nm.split('|')[0] == 'تقويم ثابت' and 'متحرك' in nm.split('|')[1] and nm.split('|')[2] == 'true' and partc(p, 46)[2] == 'adams' and not errs, nm)
    ctx.close()
    # ══ (ز) مراجعة ج4 (2/1/2027): «السلك الحالي» و«مسار الأسلاك» لفكٍّ يحمل سلكاً ══
    SUB = lambda name: (p.click('.orth-subtab[data-sub="%s"]' % name), p.wait_for_timeout(150))
    TRK = "Array.prototype.map.call(document.querySelectorAll('#orthBody .orth-tracks .orth-track-title'),function(e){return e.textContent.trim();})"
    db, ctx, p, errs = start(two('fixed_metal', 'removable'), visits=[visit_row('V1', '2026-04-10', wire_u='NiTi 0.014', wire_l='NiTi 0.012', done=['wire_change'])])
    tab(p); t = body(p)
    ok('arch/wire: الملخّص — بلاطةُ «السلك العلوي الحالي» وحدها؛ السفلي المتحرك بلا بلاطة سلك', 'السلك العلوي الحالي' in t and 'NiTi 0.014' in t and 'السلك السفلي الحالي' not in t and 'عدد الزيارات' in t, t[-300:])
    SUB('visits'); tk = p.evaluate(TRK)
    ok('arch/wire: الزيارات — مسارُ العلوي، ومسارُ السفلي باقٍ لأنّ له سلكاً مسجَّلاً (تاريخٌ لا يُخفى)', len(tk) == 2, tk)
    app(p); t = body(p)
    ok('arch/wire: تبويبُ الجهاز والطباعة — السلكُ الحالي للعلوي وحده', 'السلك العلوي الحالي' in t and 'السلك السفلي الحالي' not in t
       and p.evaluate("(function(){var h=orthPrintHtml(orthViewed());return h.indexOf('السلك العلوي الحالي')>-1&&h.indexOf('السلك السفلي الحالي')<0;})()") and not errs, t[-300:])
    ctx.close()
    db, ctx, p, errs = start(two('fixed_metal', 'removable'), visits=[visit_row('V1', '2026-04-10', wire_u='NiTi 0.014', done=['wire_change'])])
    tab(p); SUB('visits'); tk = p.evaluate(TRK)
    ok('arch/wire: بلا سلكٍ مسجَّل للسفلي المتحرك — مسارُ العلوي وحده', len(tk) == 1 and 'علوي' in tk[0], tk)
    ctx.close()
    db, ctx, p, errs = start(case(arches='both', appliance='aligners', appliance_l=None, appliance_note=None, components={}, components_l={}, brackets={}))
    tab(p); t = body(p); SUB('visits'); t2 = body(p)
    ok('arch/wire: ملفٌّ شفاف — لا بلاطةَ سلكٍ بالملخّص ولا صندوقَ «مسار الأسلاك» بالزيارات، والباقي كما هو', 'الحالي' not in t and 'عدد الزيارات' in t and 'الزيارة القادمة' in t and p.locator('#orthBody .orth-tracks').count() == 0
       and 'مسار الأسلاك' not in t2 and 'زيارات التقويم' in t2 and 'سجّل في كل زيارة ما تمّ وموعد الزيارة القادمة.' in t2 and not errs, [t[-200:], t2[:200]])
    ctx.close()
    db, ctx, p, errs = start(case(arches='both', appliance=None, appliance_l=None, appliance_note=None, components={}, components_l={}, brackets={}))
    tab(p); t = body(p); SUB('visits')
    ok('arch/wire: ملفٌّ بلا جهازٍ مختار — البلاطتان والمساران وتلميحُ الأسلاك كما كانوا', 'السلك العلوي الحالي' in t and 'السلك السفلي الحالي' in t and len(p.evaluate(TRK)) == 2 and 'يظهر مسار الأسلاك تلقائياً' in body(p) and not errs, t[-200:])
    ctx.close()
    # ══ (ح) اسمُ العلاج على المخطط لجهازٍ من نوعه وحده ══
    def start_al(cs, sessions):
        db = mk_db(cases=[cs], sessions=sessions); db.t['ortho_visits'] = []
        src = [r for r in db.t['treatments'] if r.get('treatment_key') == 'ortho-fixed'][0]
        db.t['treatments'].append(dict(src, id='tAL', treatment_key='custom-al', name='تقويم شفاف', fill='#7c3aed', stroke='#5b21b6', sort_order=1))
        ctx, p, errs = open_card(b, db)
        return db, ctx, p, errs
    NM = "[orthoForArch(true).name, orthoForArch(false).name, orthoForArch(false).fill, orthoForArch(true).__orthRemovable, orthoForArch(false).__orthRemovable].join('|')"
    db, ctx, p, errs = start_al(two('fixed_metal', 'aligners'), [dict(sess('S1', 'U', '2026-03-10'), arch=None, type='تقويم شفاف', treatment_key='custom-al')])
    nm = p.evaluate(NM)
    ok('arch/name: جلسةُ «تقويم شفاف» بلا فكٍّ تسمّي الفكَّ الشفاف بلونها، والثابتُ يأخذ «تقويم ثابت» — لا العكس', nm == 'تقويم ثابت|تقويم شفاف|#7c3aed|false|true' and cell(p, 11) == [1, 0, 0, 1] and not errs, nm)
    ctx.close()
    db, ctx, p, errs = start_al(case(arches='both', appliance='fixed_metal', appliance_l=None, components={}, components_l={}, brackets={}), [])
    nm = p.evaluate("[orthoForArch(true).name, orthoForArch(false).name].join('|')")
    ok('arch/name: ملفٌّ ثابت بلا جلسة — اسمُه «تقويم ثابت» ولو سبقه «تقويم شفاف» بالقائمة', nm == 'تقويم ثابت|تقويم ثابت' and not errs, nm)
    ctx.close()
    db, ctx, p, errs = start_al(case(arches='both', appliance='aligners', appliance_l=None, components={}, components_l={}, brackets={}), [])
    nm = p.evaluate("[orthoForArch(true).name, orthoForArch(true).fill].join('|')")
    ok('arch/name: ملفٌّ شفاف بلا جلسة — يأخذ علاجَ العيادة «تقويم شفاف» بلونه', nm == 'تقويم شفاف|#7c3aed' and not errs, nm)
    ctx.close()
    # ══ (و) الإنكليزية بمحرّكها · الجوّال بالداكن ══
    db, ctx, p, errs = start(dict(two('expander', 'removable'), appliance_note='Hyrax', appliance_note_l='Hawley'), lang='en'); tab(p)
    t0 = p.locator('#orthBody').inner_text().replace('\n', ' ')
    ok('arch: بالإنكليزية — تفاصيلُ كل جهازٍ بجانبه بالملخّص', re.search(r'Upper\s+Expander\s+Hyrax\s+·\s+Lower\s+Removable appliance\s+Hawley', t0) is not None, t0[:260])
    app(p); t = p.locator('#orthBody .orth-box').last.inner_text().replace('\n', ' ')
    ok('arch: بالإنكليزية — اسما الجهازين وزرّا التعديل بلا عربيٍّ باقٍ', 'Upper' in t0 and 'Lower' in t0 and 'Edit upper appliance' in t and 'Edit lower appliance' in t and not re.search('[\u0600-\u06FF]', t) and not errs, [t0[:200], t[:260], errs[:2]])
    p.evaluate("orthCaseOpen('edit')"); p.wait_for_selector('#orthCaseModal.open'); p.wait_for_timeout(200)
    tf = p.locator('#orthCaseModal .modal-body').inner_text().replace('\n', ' ')
    ok('arch: بالإنكليزية — حقلُ النموذج وخيارُه الأول مترجمان', 'Lower-arch appliance (if different)' in tf and 'Lower-arch appliance details (optional)' in tf and p.evaluate("document.getElementById('orthCaseApplianceL').options[0].textContent") == 'Same as the upper arch' and not re.search('[\u0600-\u06FF]', tf), tf[:300])
    p.evaluate("closeModal('orthCaseModal')"); p.click('.orth-subtab[data-sub="visits"]'); p.wait_for_timeout(200)
    tv = p.locator('#orthBody').inner_text().replace('\n', ' ')
    ok('arch: بالإنكليزية — تلميحُ الزيارات لملفٍّ بلا سلك مترجم ولا صندوقَ مسار', 'Record what was done and the next appointment at each visit.' in tv and 'Wire sequence' not in tv and not re.search('[\u0600-\u06FF]', tv), tv[:300])
    ctx.close()
    db, ctx, p, errs = start(two('expander', 'removable'), w=390, h=844, theme='dark'); tab(p); app(p)
    fit = p.evaluate("(function(){return Array.prototype.every.call(document.querySelectorAll('#orthBody .orth-app-btns button'),function(e){var r=e.getBoundingClientRect();return r.right<=window.innerWidth+1&&r.left>=-1;});})()")
    p.click('#orthBody button:has-text("تعديل الجهاز السفلي")'); p.wait_for_timeout(150); tap(p, 44)
    ok('arch: على الجوال بالداكن — الأزرارُ الثلاثة داخل الشاشة، وتعديلُ السفلي يضع المكوّن', fit and tpart(p, 44) == 'adams' and p.evaluate("_orthPartDraft.col") == 'components_l' and not errs, [fit, tpart(p, 44), errs[:2]])
    p.evaluate("orthPartCancel(); orthCaseOpen('edit')"); p.wait_for_selector('#orthCaseModal.open'); p.wait_for_timeout(250)
    r = p.evaluate("(function(){var i=document.getElementById('orthCaseApplianceNoteL'),r=i.getBoundingClientRect(),cs=getComputedStyle(i);return [r.width>120, r.left>=0, r.right<=window.innerWidth+1, cs.color!==cs.backgroundColor, getComputedStyle(document.getElementById('orthCaseApplianceNoteLGroup')).display!=='none'];})()")
    ok('arch: على الجوال بالداكن — حقلُ «تفاصيل جهاز الفك السفلي» ظاهرٌ داخل الشاشة ومقروء', r == [True, True, True, True, True] and not errs, r)
    ctx.close()
    db, ctx, p, errs = start(dict(two('fixed_ceramic', 'removable'), appliance_note='MBT 0.022', appliance_note_l='Hawley 0.7'), w=390, h=844, lang='en'); tab(p)
    r = p.evaluate("(function(){var ps=document.querySelectorAll('#orthBody .orth-app-part'),ns=document.querySelectorAll('#orthBody .orth-app-note');var one=function(e){var lh=parseFloat(getComputedStyle(e).lineHeight)||parseFloat(getComputedStyle(e).fontSize)*1.6;return e.getBoundingClientRect().height<=lh*1.4;};"
                   "return [ps.length, ns.length, Array.prototype.every.call(ns,one), Array.prototype.every.call(ps,function(e){var r=e.getBoundingClientRect();return r.left>=0&&r.right<=window.innerWidth+1;}), ps[1].getBoundingClientRect().top>ps[0].getBoundingClientRect().top,"
                   " ps[1].getBoundingClientRect().top-ps[0].getBoundingClientRect().bottom<6, ps[0].parentNode.innerText.replace(/\\s+/g,' ').trim()];})()")
    ok('arch: على الجوال بالإنكليزية — كلُّ جهازٍ بسطره وتفاصيلُه قطعةٌ واحدة لا تنكسر وسطَها، بلا نقطةٍ وحدها بسطر، داخل الشاشة', r[:6] == [2, 2, True, True, True, True] and r[6] == 'Upper Fixed ceramic braces MBT 0.022 · Lower Removable appliance Hawley 0.7' and not errs, r)
    ctx.close()


# ══ ج5 (2/1/2027 · M312): مكوّناتُ الجهاز على سنٍّ لبني — تسنينٌ مختلط ولبني ══
MIXED = [53, 54, 55, 63, 64, 65, 73, 74, 75, 83, 84, 85]
def sc_primary(b):
    def start(cs, mode='mixed', prim=None, status=None, ready=26, visits=None, **kw):
        db = mk_db(cases=[cs], sessions=[]); db.t['ortho_visits'] = visits or []
        pt = db.t['patients'][0]; pt['dentition_mode'] = mode; pt['primary_teeth'] = json.dumps(MIXED if prim is None else prim) if mode == 'mixed' else None
        if status: db.t['teeth_status'] = status
        ctx, p, errs = open_card(b, db, ready=ready, **kw)
        return db, ctx, p, errs
    rem = lambda **kw: case(arches='both', appliance='removable', appliance_l=None, appliance_note=None, brackets={}, **dict({'components': {}, 'components_l': {}}, **kw))
    ROW = "(function(a){return Array.prototype.map.call(document.querySelectorAll('.orth-app-svg .orth-t'),function(g){return +g.getAttribute('data-tooth');}).filter(function(n){var q=Math.floor(n/10);return a==='U'?(q===1||q===2||q===5||q===6):(q===3||q===4||q===7||q===8);});})"
    LEG = "Array.prototype.map.call(document.querySelectorAll('#orthBody .orth-app-key'),function(e){return e.textContent.replace(/\\s+/g,' ').trim();}).join(' | ')"
    # ══ (أ) تسنينٌ مختلط وجهازٌ متحرك: الصفُّ كما بالمخطط · التلقائي · ضمّةٌ على رحى لبنية ══
    db, ctx, p, errs = start(rem())
    tab(p); app(p)
    ru, rl = p.evaluate(ROW + "('U')"), p.evaluate(ROW + "('L')")
    ok('primary/mixed: التبويبُ يعرض أسنانَ المخطط — اللبنيةُ بموضع نظيرها الدائم وبحجمٍ أصغر', ru == [18, 17, 16, 55, 54, 53, 12, 11, 21, 22, 63, 64, 65, 26, 27, 28] and rl == [48, 47, 46, 85, 84, 83, 42, 41, 31, 32, 73, 74, 75, 36, 37, 38]
       and 'prim' in stt(p, 55) and 'prim' not in stt(p, 16) and p.evaluate("(function(){var a=document.querySelector('.orth-t[data-tooth=\"55\"] .orth-t-body').getBoundingClientRect(),b=document.querySelector('.orth-t[data-tooth=\"16\"] .orth-t-body').getBoundingClientRect();return a.width<b.width&&a.height<b.height&&Math.abs((a.top+a.height/2)-(b.top+b.height/2))<1.5;})()"), [ru, rl])
    ok('primary/mixed: التلقائي كما كان — ضمّةُ آدمز على الأرحاء الأولى الدائمة', [tpart(p, n) for n in (16, 26, 46, 36, 55, 85)] == ['adams', 'adams', 'adams', 'adams', '', ''] and partc(p, 16)[2] == 'adams' and partc(p, 55)[2] == '', [tpart(p, n) for n in (16, 55)])
    p.evaluate("orthPartEdit()"); p.wait_for_timeout(120)
    tap(p, 55); pbtn(p, '.orth-part-tool[data-tool="ball"]'); tap(p, 85); pbtn(p, '.orth-part-tool[data-tool="spring"]'); tap(p, 53)
    p.evaluate("orthPartTap(15); orthPartTap(56); orthPartTap(91)"); p.wait_for_timeout(60)
    ok('primary/mixed: ضغطُ رحى لبنية يضع الضمّة عليها، وسنٌّ لا يعرضه المخطط (15) أو خارج الترقيم لا يأخذ شيئاً', [tpart(p, n) for n in (55, 85, 53)] == ['adams', 'ball', 'spring'] and p.evaluate("JSON.stringify(Object.keys(_orthPartDraft.teeth).sort())") == '["16","26","36","46","53","55","85"]', p.evaluate("JSON.stringify(_orthPartDraft.teeth)"))
    p.evaluate("orthPartSave()"); p.wait_for_timeout(400)
    w = writes_of(db, 'ortho_cases')
    ok('primary/mixed: الحفظُ يكتب السنَّ اللبني برقمه', len(w) == 1 and w[0][1] == {'components': {'kind': 'removable', 'teeth': {'16': 'adams', '55': 'adams', '53': 'spring', '26': 'adams', '46': 'adams', '85': 'ball', '36': 'adams'}, 'extras': ['bow_u', 'bow_l']}} and not errs, [w[-1:], errs[:2]])
    lg = p.evaluate(LEG)
    ok('primary/mixed: المفتاح بترتيب صفّ الفك — اللبنيُّ بموضعه', 'ضمّة آدمز 16 · 55 · 26 · 46 · 36' in lg and 'ضمّة كروية 85' in lg and 'نابض 53' in lg, lg)
    ok('primary/mixed: المخططُ الرئيسي يرسم الضمّةَ والنابض على السن اللبني (والقوسُ والصفيحة كما كانا)', partc(p, 55)[2] == 'adams' and partc(p, 85)[2] == 'ball' and partc(p, 53)[2] == 'spring' and partc(p, 53)[0] >= 1 and partc(p, 54)[2] == '' and occp(p, 55) == 1 and cell(p, 55)[:3] == [0, 0, 0], [partc(p, 55), partc(p, 53)])
    ok('primary/mixed: الطباعةُ تذكر السنَّ اللبني', p.evaluate("(function(){var h=orthPrintHtml(orthViewed());return /16 · 55 · 26/.test(h)&&/85/.test(h);})()"))
    # تبديلُ الموضع 15 إلى الدائم بالمخطط: مكوّنُ 55 لا يُرسم ولا يُحفظ من جديد
    p.evaluate("toggleToothDentition(55)"); p.wait_for_timeout(350); p.evaluate("orthRender()"); p.wait_for_timeout(150)
    ok('primary/flip: بزغ الضاحك (15 مكان 55) — التبويبُ والمخطط يعرضان 15 بلا مكوّن، والباقي كما حُفظ', 15 in p.evaluate(ROW + "('U')") and 55 not in p.evaluate(ROW + "('U')") and tpart(p, 15) == '' and tpart(p, 55) == '' and partc(p, 15)[2] == '' and tpart(p, 85) == 'ball'
       and '55' not in p.evaluate(LEG) and not errs, p.evaluate(LEG))
    p.evaluate("orthPartEdit()"); p.wait_for_timeout(100); pbtn(p, '.orth-part-tool[data-tool="cclasp"]'); tap(p, 15); p.evaluate("orthPartSave()"); p.wait_for_timeout(400)
    w = writes_of(db, 'ortho_cases')
    ok('primary/flip: الحفظُ التالي يكتب 15 ولا يعيد 55', len(w) == 2 and w[1][1]['components']['teeth'].get('15') == 'cclasp' and '55' not in w[1][1]['components']['teeth'] and w[1][1]['components']['teeth'].get('85') == 'ball', w[-1:])
    ctx.close()
    # مراجعة ج5: تبديلُ موضعٍ بالمخطط والتعديلُ مفتوح — ما يُرسم هو ما سيُحفظ
    db, ctx, p, errs = start(rem())
    tab(p); app(p); p.evaluate("orthPartEdit()"); p.wait_for_timeout(100); tap(p, 55); pbtn(p, '.orth-part-tool[data-tool="ball"]'); tap(p, 85)
    ok('primary/draft: قبل التبديل — المسودةُ مرسومةٌ على 55 و85', tpart(p, 55) == 'adams' and tpart(p, 85) == 'ball' and '55' in p.evaluate(LEG))
    p.evaluate("toggleToothDentition(55)"); p.wait_for_timeout(350); p.evaluate("orthRender()"); p.wait_for_timeout(150)
    ok('primary/draft: بعد بزوغ 15 والتعديلُ مفتوح — لا مكوّنَ مرسوماً على 55 ولا 15 ولا بالمفتاح، و85 باقٍ، والتعديلُ ما زال مفتوحاً', p.locator('.orth-app-svg [data-tooth-part="55"]').count() == 0 and tpart(p, 15) == '' and tpart(p, 85) == 'ball'
       and '55' not in p.evaluate(LEG) and p.evaluate("!!_orthPartDraft") and not errs, [p.evaluate(LEG), errs[:2]])
    p.evaluate("orthPartSave()"); p.wait_for_timeout(400)
    w = writes_of(db, 'ortho_cases')
    ok('primary/draft: والحفظُ يكتب ما كان مرسوماً بالضبط', len(w) == 1 and w[0][1]['components']['teeth'] == {'16': 'adams', '26': 'adams', '46': 'adams', '85': 'ball', '36': 'adams'} and tpart(p, 85) == 'ball', w[-1:])
    ctx.close()
    # ══ (ب) رحى لبنية مقلوعة · مكوّنٌ محفوظ عليها · سنٌّ غير ظاهر ══
    db, ctx, p, errs = start(rem(components={'kind': 'removable', 'teeth': {'55': 'adams', '75': 'ball', '15': 'spring', '26': 'adams'}, 'extras': ['bow_u']}), status=[tsr(75, 'extracted')])
    tab(p); app(p)
    ok('primary/gone: رحى لبنية مقلوعة متقطّعةٌ لا تحمل مكوّناً، ومحفوظُ سنٍّ لا يعرضه المخطط (15) يُهمَل', 'gone' in stt(p, 75) and tpart(p, 75) == '' and tpart(p, 55) == 'adams' and tpart(p, 15) == '' and partc(p, 55)[2] == 'adams' and '75' not in p.evaluate(LEG) and not errs, [stt(p, 75), p.evaluate(LEG)])
    p.evaluate("orthPartEdit()"); p.wait_for_timeout(100); tap(p, 75); tap(p, 74)
    ok('primary/gone: ضغطُ المقلوعة لا يفعل شيئاً، وجارتُها تأخذ الضمّة', tpart(p, 75) == '' and tpart(p, 74) == 'adams' and p.evaluate("!('75' in _orthPartDraft.teeth)"))
    ctx.close()
    # ══ (ج) مريضٌ بتسنينٍ دائم: كل شيءٍ كما كان، وبقايا سنٍّ لبني تُهمَل ══
    db, ctx, p, errs = start(rem(components={'kind': 'removable', 'teeth': {'55': 'adams', '26': 'adams'}, 'extras': ['bow_u']}), mode='permanent')
    tab(p); app(p)
    ok('primary/permanent: التسنينُ الدائم بصفّه الدائم، ومكوّنٌ محفوظ على سنٍّ لبني لا يُعرض ولا يُرسم', p.evaluate(ROW + "('U')") == [18, 17, 16, 15, 14, 13, 12, 11, 21, 22, 23, 24, 25, 26, 27, 28] and tpart(p, 26) == 'adams' and tpart(p, 55) == ''
       and p.locator('.orth-app-svg .orth-t.prim').count() == 0 and p.evaluate("JSON.stringify(orthSlots())") == '{}' and '55' not in p.evaluate(LEG) and not errs, p.evaluate(LEG))
    ctx.close()
    # ══ (د) تسنينٌ لبني: موسّعٌ بأطواقه على الأرحاء اللبنية الثانية تلقائياً · متحركٌ بضمّاته عليها ══
    db, ctx, p, errs = start(case(arches='upper', appliance='expander', appliance_l=None, appliance_note=None, components={}, components_l={}, brackets={}), mode='primary', ready=65)
    tab(p); app(p)
    fr = p.evaluate("(function(){var f=document.querySelector('.orth-app-svg .orth-p-frame'),a=document.querySelector('.orth-t[data-tooth=\"55\"] .orth-t-body').getBoundingClientRect(),z=document.querySelector('.orth-t[data-tooth=\"65\"] .orth-t-body').getBoundingClientRect(),r=f?f.getBoundingClientRect():null;return r?[Math.abs(r.left-(a.left+a.width/2))<2, Math.abs(r.right-(z.left+z.width/2))<2]:null;})()")
    ok('primary/expander: بالتسنين اللبني عشرةُ أسنانٍ لكل فك، وطوقا الموسّع على 55 و65 تلقائياً وهيكلُه بينهما', p.evaluate(ROW + "('U')") == [55, 54, 53, 52, 51, 61, 62, 63, 64, 65] and p.evaluate(ROW + "('L')") == [85, 84, 83, 82, 81, 71, 72, 73, 74, 75]
       and [tpart(p, n) for n in (55, 65, 54)] == ['band', 'band', ''] and fr == [True, True] and 'طوق 55 · 65' in p.evaluate(LEG) and 'الجهاز المرسوم هو التلقائي' in body(p), [p.evaluate(ROW + "('U')"), fr, p.evaluate(LEG)])
    bw = p.evaluate("(function(){var b=document.querySelector('.orth-app-svg [data-tooth-part=\"55\"] rect').getBoundingClientRect(),t=document.querySelector('.orth-t[data-tooth=\"55\"] .orth-t-body').getBoundingClientRect();return b.left>=t.left-0.6&&b.right<=t.right+0.6;})()")
    ok('primary/expander: الطوقُ بعرض الرحى اللبنية لا أعرض، والمخططُ الرئيسي يرسمه مع الهيكل', bw and partc(p, 55)[2] == 'band' and partc(p, 65)[2] == 'band' and p.evaluate("(function(){return [55,54,51,61,65].every(function(n){var c=document.querySelector('[data-occ-cell=\"'+n+'\"]');return c&&c.querySelectorAll('.ortho-frame').length===1;});})()") and not errs, [bw, partc(p, 55)])
    p.evaluate("orthPartEdit()"); p.wait_for_timeout(100); tap(p, 54); p.evaluate("orthPartSave()"); p.wait_for_timeout(400)
    w = writes_of(db, 'ortho_cases')
    ok('primary/expander: إضافةُ طوقٍ على 54 تُحفظ كاملةً بأرقامها اللبنية', len(w) == 1 and w[0][1] == {'components': {'kind': 'expander', 'teeth': {'55': 'band', '54': 'band', '65': 'band'}, 'extras': ['screw_u']}}, w[-1:])
    p.evaluate("orthPartEdit()"); p.wait_for_timeout(100); tap(p, 54); p.evaluate("orthPartSave()"); p.wait_for_timeout(400)
    w = writes_of(db, 'ortho_cases')
    ok('primary/expander: العودةُ للتلقائي اللبني تُكتب {}', len(w) == 2 and w[1][1] == {'components': {}}, w[-1:])
    ctx.close()
    db, ctx, p, errs = start(rem(), mode='primary', ready=65)
    tab(p); app(p)
    pl = p.evaluate("(function(){var f=document.querySelector('.orth-app-svg .orth-p-plate[data-arch=\"U\"]').getBoundingClientRect(),a=document.querySelector('.orth-t[data-tooth=\"55\"] .orth-t-body').getBoundingClientRect(),z=document.querySelector('.orth-t[data-tooth=\"65\"] .orth-t-body').getBoundingClientRect();return [f.left>=a.left-8, f.right<=z.right+8];})()")
    ok('primary/removable: بالتسنين اللبني ضمّاتُ آدمز التلقائية على الأرحاء اللبنية الثانية، والصفيحةُ بمدى الأسنان الظاهرة', [tpart(p, n) for n in (55, 65, 85, 75)] == ['adams'] * 4 and pl == [True, True] and partc(p, 55)[2] == 'adams' and not errs, [pl, [tpart(p, n) for n in (55, 65, 85, 75)]])
    ctx.close()
    # ══ (هـ) ملفٌّ بجهازين بتسنينٍ مختلط: العلوي الثابت بصفّه الدائم كما كان، والسفلي المتحرك بأسنان المخطط ══
    db, ctx, p, errs = start(case(arches='both', appliance='fixed_metal', appliance_l='removable', appliance_note=None, components={}, components_l={}, brackets={}))
    tab(p); app(p)
    ok('primary/split: الفكّان بأسنان المخطط — فكُّ الحاصرات 2×4 (أربعُ حاصراتٍ وطوقان) وفكُّ المتحرك بأسنانه اللبنية', p.evaluate(ROW + "('U')") == [18, 17, 16, 55, 54, 53, 12, 11, 21, 22, 63, 64, 65, 26, 27, 28] and p.evaluate(ROW + "('L')") == [48, 47, 46, 85, 84, 83, 42, 41, 31, 32, 73, 74, 75, 36, 37, 38]
       and p.locator('.orth-app-svg rect.orth-b:not(.band)').count() == 4 and p.locator('.orth-app-svg rect.orth-b.band').count() == 2 and 'prim' in stt(p, 55), [p.evaluate(ROW + "('U')"), p.locator('.orth-app-svg rect.orth-b:not(.band)').count()])
    p.evaluate("orthPartEdit('components_l')"); p.wait_for_timeout(100); tap(p, 85); p.evaluate("orthPartTap(55); orthPartTap(15)"); p.evaluate("orthPartSave()"); p.wait_for_timeout(400)
    w = writes_of(db, 'ortho_cases')
    ok('primary/split: ضمّةٌ على 85 تُكتب بعمود السفلي، وسنٌّ علوي لبني لا يدخله', len(w) == 1 and w[0][1] == {'components_l': {'kind': 'removable', 'teeth': {'46': 'adams', '85': 'adams', '36': 'adams'}, 'extras': ['bow_l']}} and partc(p, 85)[2] == 'adams' and not errs, [w[-1:], errs[:2]])
    ctx.close()
    # ══ (و) شفافٌ للأطفال: أتاشمنت على سنٍّ لبني · الإنكليزية · الجوّال بالداكن ══
    db, ctx, p, errs = start(case(arches='both', appliance='aligners', appliance_l=None, appliance_note=None, components={'kind': 'aligners', 'teeth': {'53': 'att', '64': 'att', '16': 'att'}, 'extras': []}, components_l={}, brackets={}), lang='en')
    tab(p); app(p)
    t = p.locator('#orthBody .orth-box').last.inner_text().replace('\n', ' ')
    ok('primary/aligners: أتاشمنت على أسنانٍ لبنية بالتبويب والمخطط، والمفتاحُ بالإنكليزية بلا عربيٍّ باقٍ', [tpart(p, n) for n in (53, 64, 16)] == ['att', 'att', 'att'] and partc(p, 53)[2] == 'att' and partc(p, 64)[2] == 'att' and re.search(r'Attachment\s+16 · 53 · 64', t) is not None and not re.search('[\u0600-\u06FF]', t) and not errs, [t[-200:], errs[:2]])
    ctx.close()
    db, ctx, p, errs = start(rem(), w=390, h=844, theme='dark')
    tab(p); app(p); p.evaluate("orthPartEdit()"); p.wait_for_timeout(150)
    p.evaluate("document.querySelector('.orth-app-scroll').scrollLeft = 0"); p.wait_for_timeout(80)
    r = p.evaluate("(function(){var g=document.querySelector('.orth-app-svg .orth-t[data-tooth=\"55\"] .orth-t-body'),r=g.getBoundingClientRect(),sc=document.querySelector('.orth-app-scroll').getBoundingClientRect(),cs=getComputedStyle(g);return [r.width>=14, r.height>=22, r.top>=sc.top-1&&r.bottom<=sc.bottom+1, cs.stroke!==cs.fill];})()")
    # ضغطةٌ حقيقية: locator.click يمرّر السنَّ إلى داخل الشاشة (أفقياً وعمودياً) ويتحقّق أنه غيرُ محجوب قبل الضغط — لا إحداثياتٍ محسوبة قد تقع خارج الشاشة على جهازٍ آخر
    p.locator('.orth-app-svg .orth-t[data-tooth="55"] .orth-t-body').click(); p.wait_for_timeout(150)
    ok('primary: على الجوال بالداكن — السنُّ اللبني ظاهرٌ بحجمٍ يُضغط، وضغطةٌ حقيقية عليه تضع الضمّة', r == [True, True, True, True] and tpart(p, 55) == 'adams' and not errs, [r, tpart(p, 55), errs[:2]])
    ctx.close()

    # ══ (ز) ج6 (M315): حاصراتٌ على الأسنان اللبنية — «بلا حاصرة» تلقائياً ══
    fx = lambda **kw: case(arches='both', appliance='fixed_metal', appliance_l=None, appliance_note=None, components={}, components_l={}, **dict({'brackets': {}}, **kw))
    BRQ = "(function(n){var g=document.querySelector('.orth-app-svg .orth-t[data-tooth=\"'+n+'\"]');return g?(/st-(\\w+)/.exec(g.getAttribute('class'))||[])[1]:null;})"
    br = lambda n: p.evaluate(BRQ, n)
    CNT = "Array.prototype.map.call(document.querySelectorAll('#orthBody .orth-app-legend .orth-app-key bdi'),function(e){return +e.textContent;})"
    db, ctx, p, errs = start(fx(), visits=[visit_row('V1', '2026-04-10', wire_u='NiTi 0.014', wire_l='NiTi 0.014', done=['wire_change'])])
    ok('primary/br: المخطط — جهاز 2×4 تلقائياً: حاصراتٌ على القواطع الدائمة وأطواقٌ على الأرحاء الأولى، والسنُّ اللبني بلا حاصرة والسلكُ يمرّ به', cell(p, 11) == [1, 0, 0, 1] and cell(p, 16) == [0, 1, 0, 1] and cell(p, 55) == [0, 0, 0, 1] and cell(p, 53) == [0, 0, 0, 1]
       and cell(p, 85) == [0, 0, 0, 1] and cell(p, 17) == [0, 0, 0, 0] and cell(p, 41) == [1, 0, 0, 1], [cell(p, 55), cell(p, 53), cell(p, 16)])
    tab(p); app(p)
    ok('primary/br: التبويب — أسنانُ المخطط بصفّها، والعدّ 8 حاصرات · 4 أطواق · 20 بلا حاصرة، وتلميحُ الافتراض ظاهر', p.evaluate(ROW + "('U')") == [18, 17, 16, 55, 54, 53, 12, 11, 21, 22, 63, 64, 65, 26, 27, 28] and [br(n) for n in (16, 55, 53, 12, 11)] == ['band', 'none', 'none', 'bracket', 'bracket']
       and p.evaluate(CNT) == [8, 4, 0, 20] and 'الأسنان اللبنية بلا حاصرة تلقائياً — أضفها من «تعديل الحاصرات».' in body(p) and 'prim' in stt(p, 55), [p.evaluate(CNT), [br(n) for n in (16, 55, 53, 12)]])
    p.evaluate("orthBrEdit()"); p.wait_for_timeout(120)
    tap(p, 53); tap(p, 55); tap(p, 55); tap(p, 85); tap(p, 85); tap(p, 85)
    p.evaluate("orthBrTap(15); orthBrTap(56)"); p.wait_for_timeout(60)
    ok('primary/br: الضغطُ على السن اللبني يدوّر حالته (حاصرة ← طوق ← ساقطة)، وسنٌّ لا يعرضه المخطط (15) لا يتبدّل', [br(n) for n in (53, 55, 85)] == ['bracket', 'band', 'off'] and p.evaluate("JSON.stringify(_orthBrDraft)") == '{"53":"bracket","55":"band","85":"off"}', p.evaluate("JSON.stringify(_orthBrDraft)"))
    bw = p.evaluate("(function(){var g=document.querySelector('.orth-t[data-tooth=\"55\"] .orth-t-body').getBoundingClientRect(),x=(g.left+g.right)/2,bs=document.querySelectorAll('.orth-app-svg rect.orth-b.band'),b=null;for(var i=0;i<bs.length;i++){var r=bs[i].getBoundingClientRect();if(Math.abs((r.left+r.right)/2-x)<1.5&&Math.abs((r.top+r.bottom)/2-(g.top+g.bottom)/2)<1.5)b=r;}return b?[b.left>=g.left-0.6,b.right<=g.right+0.6]:null;})()")
    ok('primary/br: طوقُ الرحى اللبنية بعرض سنّها لا أعرض', bw == [True, True], bw)
    p.evaluate("orthBrSave()"); p.wait_for_timeout(400)
    w = writes_of(db, 'ortho_cases')
    ok('primary/br: الحفظُ يكتب السنَّ اللبني برقمه — ما خالف افتراضَه وحده', len(w) == 1 and w[0][1] == {'brackets': {'53': 'bracket', '55': 'band', '85': 'off'}} and not errs, [w[-1:], errs[:2]])
    ok('primary/br: بعد الحفظ — العدّ والتنبيهُ يذكران 85، والمخططُ يرسم الحاصرةَ والطوق والساقطة على الأسنان اللبنية', p.evaluate(CNT) == [9, 5, 1, 17] and cell(p, 53) == [1, 0, 0, 1] and cell(p, 55) == [0, 1, 0, 1] and cell(p, 85)[2] == 1 and cell(p, 54) == [0, 0, 0, 1]
       and p.evaluate("/85/.test(orthBrAlertHtml(orthViewed())) && /حاصرة ساقطة[^0-9]*85/.test((function(){var d=document.createElement('div');d.innerHTML=orthPrintHtml(orthViewed());return d.innerText;})())"), [p.evaluate(CNT), cell(p, 53), cell(p, 55), cell(p, 85)])
    # تعديلٌ يعيد 53 للافتراض ⇒ يُحذف من المكتوب
    p.evaluate("orthBrEdit()"); p.wait_for_timeout(100); tap(p, 53); tap(p, 53); tap(p, 53); p.evaluate("orthBrSave()"); p.wait_for_timeout(400)
    w = writes_of(db, 'ortho_cases')
    ok('primary/br: إعادةُ السن اللبني إلى «بلا حاصرة» تحذفه من المكتوب', len(w) == 2 and w[1][1] == {'brackets': {'55': 'band', '85': 'off'}} and br(53) == 'none', w[-1:])
    # بزغ الضاحك مكان 55: حالةُ 55 لا تُرسم، و15 يأخذ افتراضَ الدائم
    p.evaluate("toggleToothDentition(55)"); p.wait_for_timeout(350); p.evaluate("orthRender()"); p.wait_for_timeout(150)
    ok('primary/br: بزوغُ 15 مكان 55 — 15 بحاصرة الدائم التلقائية، وحالةُ 55 المحفوظة لا تُرسم ولا تُعدّ', br(15) == 'bracket' and p.locator('.orth-app-svg .orth-t[data-tooth="55"]').count() == 0 and cell(p, 15) == [1, 0, 0, 1] and p.evaluate(CNT) == [9, 4, 1, 18], [br(15), p.evaluate(CNT)])
    # الزيارة السريعة: المطاطُ بين الأسنان الدائمة وحدها
    p.evaluate("orthQvOpen()"); p.wait_for_timeout(150); tap(p, 53); tap(p, 16)
    tt = toasts(p)
    ok('primary/br: بالزيارة السريعة ضغطُ سنٍّ لبني لا يلتقط مطاطاً ويقول السبب، والدائمُ يلتقط', any('المطاط يُمدّ بين الأسنان الدائمة' in t for t in tt) and p.evaluate("_orthQv.pick") == 16 and p.evaluate("_orthQv.els.length") == 0 and not errs, [tt, p.evaluate("_orthQv.pick")])
    ctx.close()
    # تسنينٌ لبني: لا شيء تلقائياً ولا سلك · ما يضيفه الطبيب يُرسم ويصله السلك
    db, ctx, p, errs = start(fx(), mode='primary', ready=65)
    ok('primary/br: تسنينٌ لبني — المخططُ بلا حاصراتٍ ولا سلك تلقائياً', cell(p, 55) == [0, 0, 0, 0] and cell(p, 51) == [0, 0, 0, 0] and cell(p, 85) == [0, 0, 0, 0], [cell(p, 55), cell(p, 51)])
    tab(p); app(p)
    ok('primary/br: والتبويبُ عشرةُ أسنانٍ لكل فكٍّ بلا شيء', p.evaluate(ROW + "('U')") == [55, 54, 53, 52, 51, 61, 62, 63, 64, 65] and p.evaluate(CNT) == [0, 0, 0, 20] and p.locator('.orth-app-svg .orth-app-wire').count() == 0, p.evaluate(CNT))
    p.evaluate("orthBrEdit()"); p.wait_for_timeout(100); tap(p, 55); tap(p, 55); tap(p, 65); tap(p, 65); tap(p, 51); p.evaluate("orthBrSave()"); p.wait_for_timeout(400)
    w = writes_of(db, 'ortho_cases')
    ok('primary/br: طوقان على 55 و65 وحاصرةٌ على 51 تُحفظ، والسلكُ يصل بينها بالتبويب والمخطط', len(w) == 1 and w[0][1] == {'brackets': {'55': 'band', '51': 'bracket', '65': 'band'}} and p.locator('.orth-app-svg .orth-app-wire').count() == 1
       and cell(p, 55) == [0, 1, 0, 1] and cell(p, 51) == [1, 0, 0, 1] and cell(p, 53) == [0, 0, 0, 1] and cell(p, 85) == [0, 0, 0, 0] and not errs, [w[-1:], cell(p, 55), cell(p, 53)])
    ctx.close()
    # تسنينٌ دائم: كل شيءٍ كما كان، وبقايا سنٍّ لبني تُهمَل
    db, ctx, p, errs = start(fx(brackets={'53': 'bracket', '16': 'none'}), mode='permanent')
    tab(p); app(p)
    ok('primary/br: تسنينٌ دائم — الصفُّ والعدّ كما كانا (وحالةُ سنٍّ لبني محفوظة تُهمَل) ولا تلميحَ للّبني', p.evaluate(ROW + "('U')") == [18, 17, 16, 15, 14, 13, 12, 11, 21, 22, 23, 24, 25, 26, 27, 28] and p.evaluate(CNT) == [20, 3, 0, 9] and 'الأسنان اللبنية بلا حاصرة' not in body(p)
       and cell(p, 13) == [1, 0, 0, 1] and not errs, p.evaluate(CNT))
    p.evaluate("orthBrEdit(); orthBrTap(55); orthBrTap(53); orthBrTap(56)"); p.wait_for_timeout(100)
    ok('primary/br: وبالتسنين الدائم ضغطُ سنٍّ لبني (لا يعرضه المخطط) لا يدخل المسودة', p.evaluate("JSON.stringify(_orthBrDraft)") == '{"16":"none"}', p.evaluate("JSON.stringify(_orthBrDraft)"))
    ctx.close()
    # الإنكليزية · الجوّال بالداكن
    db, ctx, p, errs = start(fx(brackets={'53': 'bracket', '85': 'off'}), lang='en'); tab(p); app(p)
    t = p.locator('#orthBody .orth-box').last.inner_text().replace('\n', ' ')
    p.evaluate("orthQvOpen()"); p.wait_for_timeout(150); tap(p, 53); p.wait_for_timeout(150)
    raw = [x for x in toasts(p) if 'المطاط' in x]   # النصُّ كما أُعطي للتوست، ثم بمحرّك الإنكليزية نفسه (كما يفعل التوست)
    te = p.evaluate("(function(m){return SyI18n.t(m);})", raw[0] if raw else '')
    ok('primary/br: بالإنكليزية — تلميحُ الافتراض والعدّ مترجمان بلا عربيٍّ باقٍ، ورسالةُ المطاط تترجمها المحرّك', 'Primary teeth carry no bracket by default — add one from “Edit brackets”.' in t and not re.search('[\u0600-\u06FF]', t) and te == '⚠️ Elastics run between permanent teeth' and not errs, [t[:200], raw, te, errs[:2]])
    ctx.close()
    db, ctx, p, errs = start(fx(), w=390, h=844, theme='dark'); tab(p); app(p); p.evaluate("orthBrEdit()"); p.wait_for_timeout(150)
    p.locator('.orth-app-svg .orth-t[data-tooth="53"] .orth-t-body').click(); p.wait_for_timeout(150)
    ok('primary/br: على الجوال بالداكن — ضغطةٌ حقيقية على سنٍّ لبني تضع الحاصرة', br(53) == 'bracket' and p.evaluate("JSON.stringify(_orthBrDraft)") == '{"53":"bracket"}' and not errs, [br(53), errs[:2]])
    ctx.close()

SCEN = {'primary': sc_primary, 'arch': sc_arch, 'quick': sc_quick, 'other': sc_other, 'removable': sc_removable, 'missing': sc_missing, 'flow': sc_flow, 'visits': sc_visits, 'blank': sc_blank, 'fee': sc_fee, 'elarch': sc_elarch, 'appliance': sc_appliance, 'photos': sc_photos, 'plan': sc_plan, 'chart': sc_chart, 'reload': sc_reload, 'guard': sc_guard, 'demo': sc_demo, 'looks': sc_looks, 'orthdoc': sc_orthdoc}
MUTANTS = [
  ('اللبنيُّ بحاصرةٍ تلقائياً', 'primary', 'pp-ortho.js', "  if (+n >= 51) return 'none';   /* ج6: السنُّ اللبني بلا حاصرة تلقائياً */\n", ''),
  ('تنظيفُ الحاصرات بالصفّ الدائم', 'primary', 'pp-ortho.js', "  orthRowOf(slots, 'U').concat(orthRowOf(slots, 'L')).forEach(function (n) {   /* ج6: أسنانُ المخطط الظاهرة — دائمةً ولبنية */", "  ORTH_ROW_U.concat(ORTH_ROW_L).forEach(function (n) {"),
  ('عدُّ الحاصرات بالصفّ الدائم', 'primary', 'pp-ortho.js', "  orthRowOf(slots, 'U').concat(orthRowOf(slots, 'L')).forEach(function (n) {   /* ج6: أسنانُ المخطط الظاهرة */", "  ORTH_ROW_U.concat(ORTH_ROW_L).forEach(function (n) {"),
  ('حدُّ السلك بالصفّ الدائم', 'primary', 'pp-ortho.js', "  orthRowOf(slots, arch).forEach(function (n) {\n    var i = perm.indexOf(orthPerm(n));", "  perm.forEach(function (n) {\n    var i = perm.indexOf(orthPerm(n));"),
  ('المخططُ لا يحكم حاصرةَ اللبني', 'primary', 'pp-ortho.js', "  if (!c || !orthPartToothOk(num) || !orthHasBrackets(orthArchCase(c, orthToothArch(num)))) return null;", "  if (!c || !orthToothOk(num) || !orthHasBrackets(orthArchCase(c, orthToothArch(num)))) return null;"),
  ('السلكُ دائماً على اللبني', 'primary', 'pp-ortho.js', "  if (window.__historyMode || !orthPartToothOk(num)) return true;\n  if (!c || c.status !== 'active') return orthToothOk(num)", "  if (window.__historyMode || !orthToothOk(num)) return true;\n  if (!c || c.status !== 'active') return orthToothOk(num)"),
  ('موضعُ اللبني بحدّ السلك', 'primary', 'pp-ortho.js', "  var i = (arch === 'L' ? ORTH_ROW_L : ORTH_ROW_U).indexOf(orthPerm(num));", "  var i = (arch === 'L' ? ORTH_ROW_L : ORTH_ROW_U).indexOf(+num);"),
  ('ضغطُ الحاصرة يرفض اللبني', 'primary', 'pp-ortho.js', "  if (!_orthBrDraft || !orthPartToothOk(n)) return;", "  if (!_orthBrDraft || !orthToothOk(n)) return;"),
  ('ضغطُ الحاصرة على سنٍّ لا يُعرض', 'primary', 'pp-ortho.js', "  if (!orthPartStands(slots, n)) return;   /* ج0: سنٌّ مفقود · ج6: أو لا يعرضه المخطط */", "  if (orthSlot(slots, n) === 'gone') return;"),
  ('طوقُ اللبني الثابت بعرض الدائم', 'primary', 'pp-ortho.js', "else if (st === 'band') h += (n >= 51 ? '<rect class=\"orth-b band' + lg + '\" x=\"' + (x - 14) + '\" y=\"' + (y - 7) + '\" width=\"28\" height=\"14\" rx=\"4\"/>' : ", "else if (st === 'band') h += (false ? '' : "),
  ('مطاطٌ على سنٍّ لبني', 'primary', 'pp-ortho.js', "  if (n >= 51 && orthPartToothOk(n)) { showToast('⚠️ المطاط يُمدّ بين الأسنان الدائمة'); return; }   /* ج6: السنُّ اللبني ظاهرٌ بالتبويب لكنه لا يحمل مطاطاً */\n", ''),
  ('تلميحُ افتراض اللبني غائب', 'primary', 'pp-ortho.js', "hints.push('الأسنان اللبنية بلا حاصرة تلقائياً — أضفها من «تعديل الحاصرات».');", "void 0;"),
  ('تلميحُ افتراض اللبني لتسنينٍ دائم', 'primary', 'pp-ortho.js', "if (orthIsOpen(c) && brA.some(function (a) { return orthRowOf(slots, a).some(function (t) { return t >= 51; }); })) hints.push(", "if (orthIsOpen(c) && brA.length) hints.push("),
  ('تلميحُ الافتراض بلا ترجمة', 'primary', 'i18n-en.js', "    'الأسنان اللبنية بلا حاصرة تلقائياً — أضفها من «تعديل الحاصرات».': 'Primary teeth carry no bracket by default — add one from “Edit brackets”.',\n", ''),
  ('رسالةُ المطاط بلا ترجمة', 'primary', 'i18n-en.js', "    '⚠️ المطاط يُمدّ بين الأسنان الدائمة': '⚠️ Elastics run between permanent teeth',\n", ''),
  ('المسودةُ تُرسم خاماً', 'primary', 'pp-ortho.js', "    h += orthPartSvg((pEdit && _orthPartDraft.col === g.col) ? orthPartDraftView(_orthPartDraft, g, slots) :", "    h += orthPartSvg((pEdit && _orthPartDraft.col === g.col) ? _orthPartDraft :"),
  ('المسودةُ بالمفتاح خاماً', 'primary', 'pp-ortho.js', "h += orthPartLegendHtml((pEdit && _orthPartDraft.col === g.col) ? orthPartDraftView(_orthPartDraft, g, slots) :", "h += orthPartLegendHtml((pEdit && _orthPartDraft.col === g.col) ? _orthPartDraft :"),
  ('السنُّ اللبني يُرفَض بالضغط', 'primary', 'pp-ortho.js', "  if (!_orthPartDraft || !orthPartToothOk(n)) return;", "  if (!_orthPartDraft || !orthToothOk(n)) return;"),
  ('السنُّ اللبني يُرفَض بالمسودة', 'primary', 'pp-ortho.js', "  if (!draft || orthPartTools(draft.kind).indexOf(tool) < 0 || !orthPartToothOk(n)) return draft;", "  if (!draft || orthPartTools(draft.kind).indexOf(tool) < 0 || !orthToothOk(n)) return draft;"),
  ('مكوّنٌ على سنٍّ لا يعرضه المخطط', 'primary', 'pp-ortho.js', "  if (!orthPartStands(orthSlots(), n)) return;   /* ج5", "  if (orthSlot(orthSlots(), n) === 'gone') return;   /* ج5"),
  ('التنظيفُ يمشي الصفَّ الدائم', 'primary', 'pp-ortho.js', "  orthRowOf(slots, 'U').concat(orthRowOf(slots, 'L')).forEach(function (n) {\n    var v = t[String(n)];", "  ORTH_ROW_U.concat(ORTH_ROW_L).forEach(function (n) {\n    var v = t[String(n)];"),
  ('صفُّ المخطط يُهمَل', 'primary', 'pp-ortho.js', "  return (r && r.length) ? r : (arch === 'L' ? ORTH_ROW_L : ORTH_ROW_U);", "  return (arch === 'L' ? ORTH_ROW_L : ORTH_ROW_U);"),
  ('التبويبُ بالصفّ الدائم', 'primary', 'pp-ortho.js', "    row = orthRowOf(slots, arch);   /* ج5 · ج6", "    /* ج5 · ج6"),
  ('التبويبُ بالصفّ الدائم تحت الحاصرات', 'primary', 'pp-ortho.js', "    row = orthRowOf(slots, arch);   /* ج5 · ج6", "    if (!fixed) row = orthRowOf(slots, arch);   /* ج5 · ج6"),
  ('اللبنيُّ بحجم الدائم', 'primary', 'pp-ortho.js', "      var prim = n >= 51;   /* ج5: السنُّ اللبني أصغر */", "      var prim = false;"),
  ('اللبنيُّ العلوي يُعدّ سفلياً', 'primary', 'pp-ortho.js', "return (q <= 2 || q === 5 || q === 6) ? 'U' : 'L'; }", "return (q <= 2) ? 'U' : 'L'; }"),
  ('اللبنيُّ بغير موضع نظيره', 'primary', 'pp-ortho.js', "function orthAppX(n) { n = orthPerm(n); var r =", "function orthAppX(n) { n = +n; var r ="),
  ('المخططُ لا يرسم مكوّنَ اللبني', 'primary', 'pp-ortho.js', "part: orthPartToothOk(num) ? (st.teeth[String(+num)] || '') : '',", "part: orthToothOk(num) ? (st.teeth[String(+num)] || '') : '',"),
  ('التبويبُ لا يرسم مكوّنَ اللبني', 'primary', 'pp-ortho.js', "    var mine = Object.keys(st.teeth).filter(function (k) { return orthPartToothOk(k) && orthToothArch(k) === arch; }).map(Number);", "    var mine = Object.keys(st.teeth).filter(function (k) { return orthToothOk(k) && orthToothArch(k) === arch; }).map(Number);"),
  ('المفتاحُ بلا الأسنان اللبنية', 'primary', 'pp-ortho.js', "  Object.keys((st && st.teeth) || {}).filter(orthPartToothOk).map(Number).sort(", "  Object.keys((st && st.teeth) || {}).filter(orthToothOk).map(Number).sort("),
  ('المفتاحُ بلا ترتيب', 'primary', 'pp-ortho.js', ".map(Number).sort(function (a, b) { return pos(a) - pos(b); }).forEach(function (n) { var v = st.teeth[String(n)];", ".map(Number).forEach(function (n) { var v = st.teeth[String(n)];"),
  ('المقلوعُ اللبني لا يُفحص', 'primary', 'pp-ortho.js', "  if (rows) { out.rows = rows; rows.U.concat(rows.L).forEach(function (n) { if (all.indexOf(n) < 0) all.push(n); }); }", "  if (rows) { out.rows = rows; }"),
  ('التلقائي لا يصل الرحى اللبنية', 'primary', 'pp-ortho.js', "      [n, n + 1, n + 39].forEach(function (k) {", "      [n, n + 1].forEach(function (k) {"),
  ('التلقائي يفضّل الرحى اللبنية', 'primary', 'pp-ortho.js', "      [n, n + 1, n + 39].forEach(function (k) {", "      [n + 39, n, n + 1].forEach(function (k) {"),
  ('هيكلُ الموسّع لا يبلغ الطوق اللبني (التبويب)', 'primary', 'pp-ortho.js', "      var bi = []; mine.forEach(function (n) { if (st.teeth[String(n)] === 'band') bi.push(row.indexOf(orthPerm(n))); });", "      var bi = []; row.forEach(function (n, i) { if (st.teeth[String(n)] === 'band') bi.push(i); });"),
  ('هيكلُ الموسّع لا يبلغ الطوق اللبني (المخطط)', 'primary', 'pp-ortho.js', "  if (kind === 'expander') Object.keys(st.teeth).forEach(function (k) { var pn = orthPerm(k);", "  if (kind === 'expander') Object.keys(st.teeth).filter(orthToothOk).forEach(function (k) { var pn = orthPerm(k);"),
  ('طوقُ اللبني بعرض الدائم', 'primary', 'pp-ortho.js', "(n >= 51 ? '<rect class=\"orth-b band\" x=\"' + (x - 14) + '\" y=\"' + (y - 7) + '\" width=\"28\" height=\"14\" rx=\"4\"/>' : '<rect class=\"orth-b band\" x=\"' + (x - 17) + '\" y=\"' + (y - 8) + '\" width=\"34\" height=\"16\" rx=\"4\"/>')", "'<rect class=\"orth-b band\" x=\"' + (x - 17) + '\" y=\"' + (y - 8) + '\" width=\"34\" height=\"16\" rx=\"4\"/>'"),
  ('الصفيحةُ أعرض من الأسنان الظاهرة', 'primary', 'pp-ortho.js', "    var pl = span(2, 13);", "    var pl = [2, 13];"),
  ('الملفُّ بجهازين يُقرأ بجهازٍ واحد', 'arch', 'pp-ortho.js', "function orthArchCases(c) { return orthSplit(c) ? [orthArchCase(c, 'U'), orthArchCase(c, 'L')] : (c ? [c] : []); }", 'function orthArchCases(c) { return c ? [c] : []; }'),
  ('نظرةُ السفلي بجهاز العلوي', 'arch', 'pp-ortho.js', "  if (arch === 'L') { v.appliance = c.appliance_l; v.components = c.components_l;", "  if (arch === 'L') { v.components = c.components_l;"),
  ('نظرةُ السفلي تقرأ مكوّنات العلوي', 'arch', 'pp-ortho.js', "  if (arch === 'L') { v.appliance = c.appliance_l; v.components = c.components_l;", "  if (arch === 'L') { v.appliance = c.appliance_l;"),
  ('جهازُ السفلي يُقرأ لملفٍّ بفكٍّ واحد', 'arch', 'pp-ortho.js', "  return !!(c && c.arches === 'both' && c.appliance && c.appliance_l &&", '  return !!(c && c.appliance && c.appliance_l &&'),
  ('المخططُ يرسم الفكّين بجهاز الملف', 'arch', 'pp-ortho.js', '  c = orthArchCase(c, arch);   /* ج4: جهازُ هذا الفك */\n', ''),
  ('حاصراتُ المخطط بجهاز الملف', 'arch', 'pp-ortho.js', '  if (!c || !orthPartToothOk(num) || !orthHasBrackets(orthArchCase(c, orthToothArch(num)))) return null;', '  if (!c || !orthPartToothOk(num) || !orthHasBrackets(c)) return null;'),
  ('مكوّناتُ المخطط بجهاز الملف', 'arch', 'pp-ortho.js', 'var av = orthArchCase(c, arch); kind = orthPartKind(av);', 'var av = c; kind = orthPartKind(av);'),
  ('اسمُ الفك بجهاز الملف', 'arch', 'pp-ortho.js', "  var split = orthSplit(c0), c = orthArchCase(c0, isUpper ? 'U' : 'L');", '  var split = orthSplit(c0), c = c0;'),
  ('جلسةٌ بلا فكٍّ تسمّي الفكّين', 'arch', 'pp-ortho.js', "    if (covers && split && !s.quadrant && !s.arch && !orthTrFits(t, c.appliance)) covers = false;\n", ''),
  ('«تقويم شفاف» يسمّي الفكَّ الثابت', 'arch', 'pp-ortho.js', "    if (covers && split && !s.quadrant && !s.arch && !orthTrFits(t, c.appliance)) covers = false;", "    if (covers && split && !s.quadrant && !s.arch && (orthTrKind(t) === 'removable') !== (app === 'removable')) covers = false;"),
  ('اسمٌ من القائمة من نوعٍ آخر', 'arch', 'pp-ortho.js', "      if (orthTrFits(t, c.appliance)) base = t;", "      if ((orthTrKind(t) === 'removable') === (app === 'removable')) base = t;"),
  ('الشفافُ لا يأخذ علاجَ العيادة', 'arch', 'pp-ortho.js', "  if (/شفاف|aligner|invisalign/i.test(s)) return 'aligners';\n", ''),
  ('تفاصيلُ السفلي لا تُكتب', 'arch', 'pp-ortho.js', "appliance_note: note || null, appliance_note_l: noteL };", "appliance_note: note || null };"),
  ('تفاصيلُ السفلي تبقى بلا جهازٍ سفلي', 'arch', 'pp-ortho.js', "  return (applianceL && note) ? note : null;", "  return note ? note : null;"),
  ('تفاصيلُ السفلي بلا تنظيف', 'arch', 'pp-ortho.js', "  note = String(note == null ? '' : note).replace(/\\s+/g, ' ').trim();\n  return (applianceL && note)", "  note = String(note == null ? '' : note);\n  return (applianceL && note)"),
  ('نصٌّ طويل يصل القاعدة', 'arch', 'pp-ortho.js', "  if (noteL && noteL.length > ORTH_NOTE_MAX) { showToast('⚠️ النص طويل — اختصره'); return; }\n", ''),
  ('حقلُ تفاصيل السفلي لا يظهر', 'arch', 'pp-ortho.js', "    if (ng) ng.style.display = l.value ? '' : 'none';", "    if (ng) ng.style.display = 'none';"),
  ('حقلُ تفاصيل السفلي ظاهرٌ دائماً', 'arch', 'pp-ortho.js', "    if (ng) ng.style.display = l.value ? '' : 'none';", "    if (ng) ng.style.display = '';"),
  ('النموذجُ لا يعرض تفاصيلَ السفلي المحفوظة', 'arch', 'pp-ortho.js', "  if (nl) nl.value = (c && orthSplit(c) && c.appliance_note_l) || '';", "  if (nl) nl.value = '';"),
  ('النموذجُ يملأ الحقلَ ببقايا', 'arch', 'pp-ortho.js', "  if (nl) nl.value = (c && orthSplit(c) && c.appliance_note_l) || '';", "  if (nl) nl.value = (c && c.appliance_note_l) || '';"),
  ('السفلي بتفاصيل العلوي', 'arch', 'pp-ortho.js', "{ arch: 'L', key: c.appliance_l, note: c.appliance_note_l || '' }", "{ arch: 'L', key: c.appliance_l, note: c.appliance_note || '' }"),
  ('بقايا تفاصيل السفلي تُعرَض', 'arch', 'pp-ortho.js', "{ arch: '', key: c.appliance, note: c.appliance_note || '' }];", "{ arch: '', key: c.appliance, note: c.appliance_note_l || c.appliance_note || '' }];"),
  ('الملخّصُ بلا تفاصيل', 'arch', 'pp-ortho.js', "        + (p.note ? ' <span class=\"orth-sub orth-app-note\" data-i18n-skip>' + orthEsc(p.note) + '</span>' : '') + (i < all.length - 1", "        + (i < all.length - 1"),
  ('نقطةٌ وحدها بسطر', 'arch', 'pp-ortho.js', "(i < all.length - 1 ? ' <span class=\"orth-sub\" aria-hidden=\"true\" data-i18n-skip>·</span>' : '') + '</span>'; }).join(' ')", "'</span>'; }).join(' <span class=\"orth-sub orth-dot\" aria-hidden=\"true\" data-i18n-skip>·</span> ')"),
  ('السطرُ ينكسر وسطَ التفاصيل', 'arch', 'patient-profile.css', '.orth-app-part,.orth-app-note{display:inline-block;max-width:100%;}', '.orth-app-part,.orth-app-note{display:inline;}'),
  ('الطباعةُ بلا تفاصيل', 'arch', 'pp-ortho.js', " + (p.note ? ' — ' + E(p.note) : ''); }).join(' · ') : '—'),", "; }).join(' · ') : '—'),"),
  ('بلاطةُ سلكٍ لفكٍّ بلا سلك', 'arch', 'pp-ortho.js', "  orthBrArches(c).forEach(function (a) {   /* فكٌّ بجهازٍ بلا سلك", "  orthArchKeys(c).forEach(function (a) {   /* فكٌّ بجهازٍ بلا سلك"),
  ('مسارٌ لفكٍّ بلا سلك', 'arch', 'pp-ortho.js', "  return orthArchKeys(c).filter(function (a) { return br.indexOf(a) > -1 || !!orthCurrentWire(vs, a); });", "  return orthArchKeys(c);"),
  ('المسارُ يخفي سلكاً مسجَّلاً', 'arch', 'pp-ortho.js', "  return orthArchKeys(c).filter(function (a) { return br.indexOf(a) > -1 || !!orthCurrentWire(vs, a); });", "  return br;"),
  ('تلميحُ الأسلاك لملفٍّ بلا سلك', 'arch', 'pp-ortho.js', "' + (orthBrArches(c).length ? 'سجّل في كل زيارة السلك والمطاط وما تمّ — يظهر مسار الأسلاك تلقائياً.' : 'سجّل في كل زيارة ما تمّ وموعد الزيارة القادمة.') + '", "سجّل في كل زيارة السلك والمطاط وما تمّ — يظهر مسار الأسلاك تلقائياً."),
  ('صندوقُ مسارٍ فارغ', 'arch', 'pp-ortho.js', "  if (ta.length) h += '<div class=\"orth-box orth-tracks\">", "  h += '<div class=\"orth-box orth-tracks\">"),
  ('سلكُ فكٍّ بلا سلك بتبويب الجهاز', 'arch', 'pp-ortho.js', "  brA.forEach(function (a) {\n    var w = _orthVisitsMissing", "  orthArchKeys(c).forEach(function (a) {\n    var w = _orthVisitsMissing"),
  ('سلكُ فكٍّ بلا سلك بالطباعة', 'arch', 'pp-ortho.js', "    orthBrArches(c).forEach(function (a) { var w = orthCurrentWire(vs, a); if (w) cur.push(", "    arches.forEach(function (a) { var w = orthCurrentWire(vs, a); if (w) cur.push("),
  ('حقلُ التفاصيل بلا حدٍّ بالصفحة', 'arch', 'patient-profile.html', '<input type="text" id="orthCaseApplianceNoteL" maxlength="120">', '<input type="text" id="orthCaseApplianceNoteL">'),
  ('حاصراتُ التبويب على الفكّين', 'arch', 'pp-ortho.js', '    var fixed = brA.indexOf(arch) > -1, lg =', '    var fixed = brA.length > 0, lg ='),
  ('الهيئةُ اللسانية على الفكّين', 'arch', 'pp-ortho.js', "lg = lingA.indexOf(arch) > -1 ? ' lg' : '';", "lg = lingA.length ? ' lg' : '';"),
  ('سلكُ التبويب بلا هيئة فكّه', 'arch', 'pp-ortho.js', 'h += \'<line class="orth-app-wire\' + lg + \'" x1=', 'h += \'<line class="orth-app-wire" x1='),
  ('الحاصرةُ بلا هيئة فكّها', 'arch', 'pp-ortho.js', 'h += \'<rect class="orth-b\' + lg + \'" x=', 'h += \'<rect class="orth-b" x='),
  ('وسيلةُ الحاصرات تعدّ الفكّين', 'arch', 'pp-ortho.js', 'n = orthBrCount(orthBrMap(c), brA, slots), vs = orthVisitsOf(c.id, _orthVisits);', 'n = orthBrCount(orthBrMap(c), arches, slots), vs = orthVisitsOf(c.id, _orthVisits);'),
  ('تنبيهُ الساقطة يعدّ الفكّين', 'arch', 'pp-ortho.js', '  var n = orthBrCount(c.brackets, bra, orthSlots());', '  var n = orthBrCount(c.brackets, orthArchKeys(c), orthSlots());'),
  ('ضغطُ الحاصرات يصل فكَّ المتحرك', 'arch', 'pp-ortho.js', 'if (!c || c.id !== _orthBrDraftId || orthBrArches(c).indexOf(orthToothArch(n)) < 0) return;', 'if (!c || c.id !== _orthBrDraftId || orthArchKeys(c).indexOf(orthToothArch(n)) < 0) return;'),
  ('أسنانُ فكّ المتحرك تُضغط بتعديل الحاصرات', 'arch', 'pp-ortho.js', '(editing && on && fixed && !gone ? \' onclick="orthBrTap(\' + n + \')"\' : \'\')', '(editing && on && !gone ? \' onclick="orthBrTap(\' + n + \')"\' : \'\')'),
  ('أسنانُ الفك الآخر تُضغط بتعديل الجهاز', 'arch', 'pp-ortho.js', '(pEdit && pArches.indexOf(arch) > -1 && !gone ? \' onclick="orthPartTap(\' + n + \')"\' : \'\')', '(pEdit && on && !gone ? \' onclick="orthPartTap(\' + n + \')"\' : \'\')'),
  ('تعديلُ الحاصرات فوق تعديل الجهاز', 'arch', 'pp-ortho.js', '  if (_orthPartDraft || !orthBrArches(c).length) return;   /* ج4: تعديلُ مكوّناتٍ قائم، أو لا فكَّ يحمل حاصرات */\n', ''),
  ('تعديلُ الجهاز فوق تعديل الحاصرات', 'arch', 'pp-ortho.js', '  if (_orthBrDraft) return;   /* ج4: تعديلُ حاصراتٍ قائم */\n', ''),
  ('زرُّ الحاصرات ظاهرٌ بتعديل الجهاز', 'arch', 'pp-ortho.js', '    if (fixed && orthIsOpen(c) && !pEdit) {', '    if (fixed && orthIsOpen(c)) {'),
  ('زرُّ الجهاز ظاهرٌ بتعديل الحاصرات', 'arch', 'pp-ortho.js', '    if (groups.length && orthIsOpen(c) && !editing) {', '    if (groups.length && orthIsOpen(c)) {'),
  ('الحفظُ بعمود العلوي دائماً', 'arch', 'pp-ortho.js', "patch[g.col === 'components_l' ? 'components_l' : 'components'] = orthPartPayload(", "patch['components'] = orthPartPayload("),
  ('مجموعتا المكوّنات بعمودٍ واحد', 'arch', 'pp-ortho.js', "return { col: v.__col || 'components', kind: orthPartKind(v), arches: orthArchKeys(v), view: v }; });", "return { col: 'components', kind: orthPartKind(v), arches: orthArchKeys(v), view: v }; });"),
  ('المسودةُ بلا عمودها', 'arch', 'pp-ortho.js', 'extras: st.extras.slice(), col: g.col }; _orthPartDraftId = c.id;', 'extras: st.extras.slice() }; _orthPartDraftId = c.id;'),
  ('«الجهاز التلقائي» يُضيع عمودَ المسودة', 'arch', 'pp-ortho.js', '  _orthPartDraft = { kind: d.kind, teeth: d.teeth, extras: d.extras, col: g.col };', '  _orthPartDraft = { kind: d.kind, teeth: d.teeth, extras: d.extras };'),
  ('زرٌّ واحد لجهازين بلا سلك', 'arch', 'pp-ortho.js', '      else if (groups.length === 1) btns +=', '      else if (groups.length >= 1) btns +='),
  ('زرُّ تعديل السفلي يفتح العلوي', 'arch', 'pp-ortho.js', 'onclick="orthPartEdit(\\\'\' + g.col + \'\\\')">\' + (g.col === \'components_l\'', 'onclick="orthPartEdit()">\' + (g.col === \'components_l\''),
  ('وسيلةُ مجموعةٍ واحدة لجهازين', 'arch', 'pp-ortho.js', '  groups.forEach(function (g) { h += orthPartLegendHtml(', '  groups.slice(0, 1).forEach(function (g) { h += orthPartLegendHtml('),
  ('تلميحُ التلقائي يتكرّر لكل فك', 'arch', 'pp-ortho.js', '      if (hints.indexOf(t) < 0) hints.push(t);', '      hints.push(t);'),
  ('سلكُ الزيارة لفكّ المتحرك', 'arch', 'pp-ortho.js', '    var has = orthBrArches(c).indexOf(a) > -1 || (v && v[orthWireKey(a)]);', '    var has = (arches.indexOf(a) > -1 && orthBrArches(c).length > 0) || (v && v[orthWireKey(a)]);'),
  ('«ما تمّ» بجهاز الملف وحده', 'arch', 'pp-ortho.js', '  var vs = orthArchCases(c); if (!vs.length) vs = [c];', '  var vs = [c];'),
  ('سلكُ الزيارة السريعة لفكّ المتحرك', 'arch', 'pp-ortho.js', '  orthBrArches(c).forEach(function (a) {\n    var nx = orthWireNext(cur[a])', '  arches.forEach(function (a) {\n    var nx = orthWireNext(cur[a])'),
  ('سلكُ فكّ المتحرك يُقبل بالزيارة السريعة', 'arch', 'pp-ortho.js', '  if (orthBrArches(c).indexOf(arch) < 0) return;   /* فكٌّ معالجٌ يحمل سلكاً */\n', '  if (orthArchKeys(c).indexOf(arch) < 0) return;\n'),
  ('النموذجُ لا يحفظ جهازَ السفلي', 'arch', 'pp-ortho.js', "appliance: appliance, appliance_l: lower, appliance_note", 'appliance: appliance, appliance_note'),
  ('النموذجُ لا يعرض المحفوظ', 'arch', 'pp-ortho.js', "    lEl.value = (c && orthSplit(c)) ? c.appliance_l : '';", "    lEl.value = '';"),
  ('حقلُ السفلي ظاهرٌ لفكٍّ واحد', 'arch', 'pp-ortho.js', "    var show = !!(ar && ar.value === 'both' && ap && ap.value);", '    var show = !!(ap && ap.value);'),
  ('حقلُ السفلي ظاهرٌ بلا جهاز', 'arch', 'pp-ortho.js', "    var show = !!(ar && ar.value === 'both' && ap && ap.value);", "    var show = !!(ar && ar.value === 'both');"),
  ('الحقلُ المخفي يحتفظ بقيمته', 'arch', 'pp-ortho.js', "    if (!show || l.value === ap.value) l.value = '';", "    if (l.value === ap.value) l.value = '';"),
  ('جهازُ الملف نفسه يبقى مختاراً للسفلي', 'arch', 'pp-ortho.js', "    if (!show || l.value === ap.value) l.value = '';", "    if (!show) l.value = '';"),
  ('تغييرُ الفك لا يحدّث الحقل', 'arch', 'patient-profile.html', '<select id="orthCaseArches" onchange="orthCaseSync()">', '<select id="orthCaseArches">'),
  ('بياناتُ الملف بجهازٍ واحد', 'arch', 'pp-ortho.js', "  return orthSplit(c) ? [{ arch: 'U', key: c.appliance, note: c.appliance_note || '' }, { arch: 'L', key: c.appliance_l, note: c.appliance_note_l || '' }] : [{", "  return [{"),
  ('الهيئةُ اللسانية على الرسم كلِّه', 'arch', 'patient-profile.css', '.orth-app-svg .orth-b.lg:not(.off){', '.orth-app-svg.lingual .orth-b:not(.off){'),
  ('ترجمةُ زرّ الجهاز السفلي غائبة', 'arch', 'i18n-en.js', "    '✏️ تعديل الجهاز السفلي': '✏️ Edit lower appliance',\n", ''),
  ('ترجمةُ «كالفك العلوي» غائبة', 'arch', 'i18n-en.js', "    'كالفك العلوي': 'Same as the upper arch',\n", ''),
  ('ترجمةُ حقل جهاز السفلي غائبة', 'arch', 'i18n-en.js', "    'جهاز الفك السفلي (إن اختلف)': 'Lower-arch appliance (if different)',\n", ''),
  ('المخططُ يعود لأوّله بعد كل ضغطة', 'quick', 'pp-ortho.js', "  if (keepX != null) { var sc1 = body.querySelector('.orth-app-scroll'); if (sc1) sc1.scrollLeft = keepX; }", ''),
  ('مطاطُ المسودة لا يُرسم', 'quick', 'pp-ortho.js', '  if (qv) els = wired ? qv.els : [];\n', ''),
  ('أسنانُ الزيارة السريعة بلا نقر', 'quick', 'pp-ortho.js', '        + (qTap && on && !gone ? \' onclick="orthQvTap(\' + n + \')"\' : \'\') + \'>\'', "        + '>'"),
  ('السنُّ المفقود قابلٌ للنقر بالزيارة السريعة', 'quick', 'pp-ortho.js', '        + (qTap && on && !gone ? \' onclick="orthQvTap(\' + n + \')"\' : \'\') + \'>\'', '        + (qTap && on ? \' onclick="orthQvTap(\' + n + \')"\' : \'\') + \'>\''),
  ('السنُّ المفقود يحمل مطاطاً', 'quick', 'pp-ortho.js', "  if (!orthToothOk(n) || orthArchKeys(c).indexOf(orthToothArch(n)) < 0 || orthSlot(orthSlots(), n) === 'gone') return;\n  var d = _orthQv;", '  if (!orthToothOk(n) || orthArchKeys(c).indexOf(orthToothArch(n)) < 0) return;\n  var d = _orthQv;'),
  ('سنُّ الفك غير المعالج يحمل مطاطاً', 'quick', 'pp-ortho.js', "  if (!orthToothOk(n) || orthArchKeys(c).indexOf(orthToothArch(n)) < 0 || orthSlot(orthSlots(), n) === 'gone') return;\n  var d = _orthQv;", "  if (!orthToothOk(n) || orthSlot(orthSlots(), n) === 'gone') return;\n  var d = _orthQv;"),
  ('خطُّ المطاط لا يُزال بالضغط', 'quick', 'pp-ortho.js', '(qTap ? \' onclick="orthQvElDel(\' + i + \')"\' : \'\')', "('')"),
  ('التثبيتُ بأسنانٍ تُضغط', 'quick', 'pp-ortho.js', 'qTap = !!(qv && wired);', 'qTap = !!qv;'),
  ('مطاطٌ يُمدّ بمرحلة التثبيت', 'quick', 'pp-ortho.js', "  var c = orthQvLive(); if (!c || c.status === 'retention') return;\n  n = +n;", '  var c = orthQvLive(); if (!c) return;\n  n = +n;'),
  ('سطرُ المطاط ظاهرٌ بالتثبيت', 'quick', 'pp-ortho.js', '  if (wired) {\n    h += \'<div class="orth-part-row orth-qv-els">', '  if (true) {\n    h += \'<div class="orth-part-row orth-qv-els">'),
  ('سطرُ السلك لجهازٍ بلا سلك', 'quick', 'pp-ortho.js', '  orthBrArches(c).forEach(function (a) {\n    var nx = orthWireNext(cur[a])', '  arches.forEach(function (a) {\n    var nx = orthWireNext(cur[a])'),
  ('سلكٌ من خارج المسار يُقبل', 'quick', 'pp-ortho.js', '  if (value && ORTH_WIRES.indexOf(value) < 0) return;\n  _orthQv.wire[arch] = value;', '  _orthQv.wire[arch] = value;'),
  ('سلكُ الفك غير المعالج يُقبل', 'quick', 'pp-ortho.js', '  if (orthBrArches(c).indexOf(arch) < 0) return;   /* فكٌّ معالجٌ يحمل سلكاً */\n', '  if (!orthHasBrackets(c)) return;\n'),
  ('«تبديل السلك» لا يتبع اختيارَ السلك', 'quick', 'pp-ortho.js', '  orthQvDoneSync(_orthQv, orthQvCurWires(c));\n  orthRender();', '  orthRender();'),
  ('«تبديل إلى» لا يُلغى بضغطةٍ ثانية', 'quick', 'pp-ortho.js', 'data-w="\' + orthEsc(sel === nx ? \'\' : nx) + \'"', 'data-w="\' + orthEsc(nx) + \'"'),
  ('«سلك آخر» بقائمة الزيارة السريعة', 'quick', 'pp-ortho.js', 'orthWireOptions(sel, true)', 'orthWireOptions(sel)'),
  ('مفتاحُ «ما تمّ» لجهازٍ آخر يُقبل', 'quick', 'pp-ortho.js', '  var c = orthQvLive(); if (!c || orthDoneKeysFor(c, _orthQv.done).indexOf(k) < 0) return;', '  var c = orthQvLive(); if (!c) return;'),
  ('أسابيعُ خارج الخيارات تُقبل', 'quick', 'pp-ortho.js', 'if (!c || ORTH_QV_WEEKS.indexOf(+w) < 0) return; _orthQv.weeks =', 'if (!c) return; _orthQv.weeks ='),
  ('الأسابيعُ لا تُلغى بضغطةٍ ثانية', 'quick', 'pp-ortho.js', '_orthQv.weeks = (_orthQv.weeks === +w) ? null : +w;', '_orthQv.weeks = +w;'),
  ('نوعُ مطاطٍ غيرُ معروف يُقبل', 'quick', 'pp-ortho.js', 'if (!c || !_orthQv.els[+i] || !ORTH_EL_KIND[kind]) return;', 'if (!c || !_orthQv.els[+i]) return;'),
  ('الإلغاءُ يُبقي الزيارة السريعة', 'quick', 'pp-ortho.js', 'function orthQvCancel() { _orthQv = null; orthRender(); }', 'function orthQvCancel() { orthRender(); }'),
  ('تعديلُ الحاصرات فوق زيارةٍ سريعة', 'quick', 'pp-ortho.js', '  if (_orthQv) return;   /* ج3: زيارةٌ سريعة قائمة — تُحفظ أو تُلغى أولاً (وضعٌ واحد بكل مرة) */\n', ''),
  ('تعديلُ الجهاز فوق زيارةٍ سريعة', 'quick', 'pp-ortho.js', '  if (_orthQv) return;   /* ج3: زيارةٌ سريعة قائمة — تُحفظ أو تُلغى أولاً */\n', ''),
  ('زيارةٌ سريعة فوق تعديل الحاصرات', 'quick', 'pp-ortho.js', '  if (_orthBrDraft || _orthPartDraft) return;   /* تعديلُ الجهاز قائم — يُحفظ أو يُلغى أولاً */\n', ''),
  ('زرُّ الزيارة السريعة ظاهرٌ بوضع التعديل', 'quick', 'pp-ortho.js', '    if (orthIsOpen(c) && !_orthVisitsMissing && !editing && !pEdit) btns += \'<button type="button" class="hist-btn orth-new" onclick="orthQvOpen()">', '    if (orthIsOpen(c) && !_orthVisitsMissing) btns += \'<button type="button" class="hist-btn orth-new" onclick="orthQvOpen()">'),
  ('المخططُ الرئيسي لا يُحدَّث بعد الزيارة السريعة', 'quick', 'pp-ortho.js', "  _orthQv = null; _orthSub = 'appliance';\n  orthRender();\n  orthChartRefresh();\n", "  _orthQv = null; _orthSub = 'appliance';\n  orthRender();\n"),
  ('الحفظُ السريع ينقل لتبويب الزيارات', 'quick', 'pp-ortho.js', "  _orthQv = null; _orthSub = 'appliance';\n  orthRender();\n  orthChartRefresh();\n", "  _orthQv = null; _orthSub = 'visits';\n  orthRender();\n  orthChartRefresh();\n"),
  ('الحفظُ السريع يُبقي المسودة', 'quick', 'pp-ortho.js', "  _orthQv = null; _orthSub = 'appliance';\n  orthRender();\n  orthChartRefresh();\n", "  _orthSub = 'appliance';\n  orthRender();\n  orthChartRefresh();\n"),
  ('الزيارةُ السريعة بلا طبيب', 'quick', 'pp-ortho.js', 'orthQvForm(d, orthToday(), orthVisitProviders(null, vs.length ? vs[0] : null).value);', 'orthQvForm(d, orthToday(), null);'),
  ('طبيبُ الزيارة السريعة ليس طبيبَ آخر زيارة', 'quick', 'pp-ortho.js', 'orthQvForm(d, orthToday(), orthVisitProviders(null, vs.length ? vs[0] : null).value);', "orthQvForm(d, orthToday(), orthVisitProviders(null, null).value === 'D0' ? 'D1' : 'D0');"),
  ('المطاطُ المنقول يُرفض لسنّه', 'quick', 'pp-ortho.js', '  f.elastics_keep = d.base;   /* مطاطٌ منقولٌ كما كان لا يُرفض لسنٍّ خارج فكّ الجهاز الحالي */\n', ''),
  ('«تفاصيل أكثر» تُبقي المسودة تحت النافذة', 'quick', 'pp-ortho.js', '  _orthQv = null;\n  orthVisitOpen();\n', '  orthVisitOpen();\n'),
  ('«تفاصيل أكثر» بلا السلك', 'quick', 'pp-ortho.js', "  ['U', 'L'].forEach(function (a) { if (d.wire[a]) orthWireSet(a, d.wire[a]); });\n", ''),
  ('«تفاصيل أكثر» بلا المطاط', 'quick', 'pp-ortho.js', "  _orthElMode = mode;\n  _orthElRows = (mode === 'set' ? d.els : []).map(", "  _orthElMode = 'keep';\n  _orthElRows = (mode === 'x' ? d.els : []).map("),
  ('«تفاصيل أكثر» بلا «ما تمّ»', 'quick', 'pp-ortho.js', "b.classList.toggle('on', d.done.indexOf(b.getAttribute('data-done')) > -1); });\n  document.getElementById('orthVisitWeeks').value = d.weeks", "}); \n  document.getElementById('orthVisitWeeks').value = d.weeks"),
  ('«تفاصيل أكثر» بلا الأسابيع', 'quick', 'pp-ortho.js', "  document.getElementById('orthVisitWeeks').value = d.weeks ? String(d.weeks) : '';\n  orthRender();\n}", '  orthRender();\n}'),
  ('العنوانُ لا يتبدّل بوضع الزيارة', 'quick', 'pp-ortho.js', "(qv ? 'زيارة سريعة' : 'الجهاز على الأسنان')", "('الجهاز على الأسنان')"),
  ('السنُّ المختار غيرُ معلَّم', 'quick', 'pp-ortho.js', "(qTap && qv.pick === n ? ' pick' : '')", "('')"),
  ('زرُّ الحفظ السفلي غائب', 'quick', 'pp-ortho.js', '    + \'<div class="orth-part-row orth-qv-save"><button type="button" class="hist-btn orth-new" onclick="orthQvSave()">💾 حفظ الزيارة</button></div></div>\';', "    + '</div>';"),
  ('ملفٌّ مغلق يفتح زيارةً سريعة بلا رسالة', 'quick', 'pp-ortho.js', "  if (!orthIsOpen(c)) { showToast('⚠️ الملف مغلق — لا تُضاف إليه زيارات'); return; }\n  if (_orthBrDraft || _orthPartDraft) return;", '  if (_orthBrDraft || _orthPartDraft) return;'),
  ('الزيارةُ السريعة تُفتح بوضع القراءة', 'quick', 'pp-ortho.js', 'function orthQvOpen() {\n  if (orthLocked()) return;', 'function orthQvOpen() {'),
  ('زرُّ الزيارة السريعة ظاهرٌ بوضع القراءة', 'quick', 'patient-profile.css', '[onclick*="orthQvOpen("],[onclick*="orthQvSave("],', ''),
  ('ترجمةُ «تبديل إلى» غائبة', 'quick', 'i18n-en.js', "    'تبديل إلى': 'Change to',\n", ''),
  ('ترجمةُ «أسابيع» غائبة', 'quick', 'i18n-en.js', "    'أسابيع': 'weeks',\n", ''),
  ('ترجمةُ تلميح السن الثاني غائبة', 'quick', 'i18n-en.js', "    'اضغط السن الثاني لمدّ المطاط من السن':", "    'اضغط السن الثاني لمدّ المطاط':"),
  ('«سلك آخر» غائبٌ عن النافذة الكاملة', 'visits', 'pp-ortho.js', '  return h + (noOther ? \'\' : \'<option value="__other"\'', '  return h + (true ? \'\' : \'<option value="__other"\''),
  ('الموسّعُ يرسم حاصرات', 'other', 'pp-ortho.js', "c.appliance === 'functional' || c.appliance === 'aligners' || c.appliance === 'expander')); }", "c.appliance === 'functional' || c.appliance === 'aligners')); }"),
  ('هيكلُ الموسّع غائبٌ عن المخطط', 'other', 'pp-dental.js', '  if (part.frame) h += \'<line class="ortho-frame"', '  if (false) h += \'<line class="ortho-frame"'),
  ('هيكلُ الموسّع يتجاوز طوقه', 'other', 'pp-ortho.js', "frame: kind === 'expander' && far > 0 && p <= far,", "frame: kind === 'expander' && far > 0,"),
  ('البرغي غائبٌ عن المخطط', 'other', 'pp-dental.js', '  if (part.screw) h += \'<rect class="ortho-screw"', '  if (false) h += \'<rect class="ortho-screw"'),
  ('البرغي على كل الأسنان', 'other', 'pp-ortho.js', 'screw: p === 1 && st.extras.indexOf(', 'screw: st.extras.indexOf('),
  ('البرغي بلا تمييز الفك', 'other', 'pp-ortho.js', "screw: p === 1 && st.extras.indexOf(arch === 'U' ? 'screw_u' : 'screw_l') > -1,", "screw: p === 1 && st.extras.indexOf('screw_u') > -1,"),
  ('بلوكاتُ العضّ غائبةٌ عن المخطط', 'other', 'pp-dental.js', '  if (part.block) h += \'<rect class="ortho-block"', '  if (false) h += \'<rect class="ortho-block"'),
  ('بلوكاتُ السفلي على أسنان العلوي', 'other', 'pp-ortho.js', "(arch === 'U' ? (p === 5 || p === 6) : (p === 4 || p === 5)) };", '(p === 5 || p === 6) };'),
  ('صفيحةٌ للموسّع بالمخطط', 'other', 'pp-ortho.js', "plate: (kind === 'removable' || kind === 'functional') && p <= 6,", 'plate: p <= 6,'),
  ('صفيحةٌ للموسّع بالتبويب', 'other', 'pp-ortho.js', '    if (plateKind) h += \'<rect class="orth-p-plate"', '    if (true) h += \'<rect class="orth-p-plate"'),
  ('هيكلُ الموسّع غائبٌ عن التبويب', 'other', 'pp-ortho.js', "    if (st.kind === 'expander') {\n", '    if (false) {\n'),
  ('إطارُ القالب غائب', 'other', 'pp-ortho.js', '    if (st.kind === \'aligners\') h += \'<rect class="orth-p-tray"', '    if (false) h += \'<rect class="orth-p-tray"'),
  ('بلوكاتُ العضّ غائبةٌ عن التبويب', 'other', 'pp-ortho.js', "    if (st.extras.indexOf('blocks') > -1) {\n", '    if (false) {\n'),
  ('الطوقُ بلا رسمه بالتبويب', 'other', 'pp-ortho.js', "        : k === 'band' ? (n >= 51 ?", "        : k === 'bandx' ? (n >= 51 ?"),
  ('الأتاشمنت بلا رسمه بالتبويب', 'other', 'pp-ortho.js', '        : k === \'att\' ? \'<rect class="fill"', '        : k === \'attx\' ? \'<rect class="fill"'),
  ('الطوقُ بلا رسمه بالمخطط', 'other', 'pp-dental.js', "    else if (part.part === 'band') g =", "    else if (part.part === 'bandx') g ="),
  ('الأتاشمنت بلا رسمه بالمخطط', 'other', 'pp-dental.js', "    else if (part.part === 'att') g =", "    else if (part.part === 'attx') g ="),
  ('شريطُ التعديل بمكوّنات كل الأجهزة', 'other', 'pp-ortho.js', '  var tools = orthPartTools(d.kind).map(function (k) {', '  var tools = ORTH_PART_ORDER.map(function (k) {'),
  ('شريطُ التعديل بإضافات كل الأجهزة', 'other', 'pp-ortho.js', '  var xs = orthPartExtras(d.kind, arches).map(function (k) {', '  var xs = ORTH_PART_X_ORDER.map(function (k) {'),
  ('المكوّنُ المختار من جهازٍ آخر', 'other', 'pp-ortho.js', '  if (orthPartTools(st.kind).indexOf(_orthPartTool) < 0) _orthPartTool = orthPartTools(st.kind)[0];   /* ج2: المكوّنُ المختار من مكوّنات هذا الجهاز */\n', ''),
  ('مكوّنُ جهازٍ آخر يُختار', 'other', 'pp-ortho.js', 'function orthPartPick(k) { if (!_orthPartDraft || orthPartTools(_orthPartDraft.kind).indexOf(k) < 0) return; _orthPartTool = k; orthRender(); }', 'function orthPartPick(k) { if (!_orthPartDraft || !ORTH_PART[k]) return; _orthPartTool = k; orthRender(); }'),
  ('سطرُ «على الجهاز» فارغاً', 'other', 'pp-ortho.js', '(xs ? \'<div class="orth-part-row"><span class="orth-k">على الجهاز</span>\' + xs + \'</div>\' : \'\')', '(\'<div class="orth-part-row"><span class="orth-k">على الجهاز</span>\' + xs + \'</div>\')'),
  ('طوقُ الموسّع يبقى على الزرعة', 'other', 'pp-ortho.js', "        if (t || !orthPartStands(slots, k) || (kind === 'expander' && orthSlot(slots, k))) return;", "        if (t || !orthPartStands(slots, k)) return;"),
  ('الموسّعُ باسم «تقويم متحرك»', 'other', 'pp-ortho.js', "  if (appliance === 'lingual' || appliance === 'expander' || appliance === 'aligners' || appliance === 'removable') return k === appliance;\n  if (appliance === 'functional') return", "  if (appliance === 'lingual' || appliance === 'aligners' || appliance === 'removable') return k === appliance;\n  if (appliance === 'functional' || appliance === 'expander') return"),
  ('«ما تمّ» بلا مفاتيح الموسّع', 'other', 'pp-ortho.js', "  if (c && c.appliance === 'expander' && ORTH_DONE_EXPANDER.indexOf(k) > -1) return true;   /* ج2: تطويق · تفعيل البرغي · فكّ الجهاز */\n", ''),
  ('تلميحُ الشفاف «الجهاز التلقائي»', 'other', 'pp-ortho.js', "var t = g.kind === 'aligners' ? 'لا أتاشمنت مسجّلة بعد — «تعديل الجهاز» لوضعها على أسنانها.' : 'الجهاز المرسوم هو التلقائي — عدّله ليطابق جهاز المريض.';", "var t = 'الجهاز المرسوم هو التلقائي — عدّله ليطابق جهاز المريض.';"),
  ('وسيلةُ الشفاف الفارغة بنصّ غيره', 'other', 'pp-ortho.js', "(st.kind === 'aligners' ? 'لا أتاشمنت مسجّلة' : 'لا مكوّنات مسجّلة')", "('لا مكوّنات مسجّلة')"),
  ('اللسانيُّ بسلكٍ من الوجه', 'other', 'pp-dental.js', '    if (__orthoLing) __orthoWire = false;\n', ''),
  ('اللسانيُّ بحاصراتٍ من الوجه', 'other', 'pp-dental.js', "if (kind === 'gone' || (kind === 'site' && !__orthoBr) || __orthoLing) __orthoBr = 'none';", "if (kind === 'gone' || (kind === 'site' && !__orthoBr)) __orthoBr = 'none';"),
  ('اللسانيُّ بلا رسمٍ إطباقي', 'other', 'pp-dental.js', '  svg+=orthoOccLingual(num, isUpper, up);   /* ج2 */\n', ''),
  ('اللسانيُّ غيرُ معلَّم', 'other', 'pp-ortho.js', "out.__orthLingual = (c.appliance === 'lingual');", 'out.__orthLingual = false;'),
  ('الرسمُ اللساني لكل ثابت', 'other', 'pp-dental.js', "  if (!tr || !tr.__orthLingual || typeof orthChartBracket !== 'function') return '';", "  if (!tr || typeof orthChartBracket !== 'function') return '';"),
  ('السلكُ اللساني يتجاوز طوقه', 'other', 'pp-dental.js', '  if (typeof orthChartWireOn !== \'function\' || orthChartWireOn(num)) h += \'<line class="ortho-wire ortho-wire-lingual"', '  if (true) h += \'<line class="ortho-wire ortho-wire-lingual"'),
  ('الطوقُ اللساني حاصرةً', 'other', 'pp-dental.js', '  else if (st === \'band\') h += \'<rect class="ortho-lingual-b ortho-band"', '  else if (st === \'bandx\') h += \'<rect class="ortho-lingual-b ortho-band"'),
  ('الساقطةُ اللسانية بلا رسم', 'other', 'pp-dental.js', '  else if (st === \'off\') h += \'<rect class="ortho-lingual-b ortho-off"', '  else if (st === \'offx\') h += \'<rect class="ortho-lingual-b ortho-off"'),
  ('اللسانيُّ بلا مرساة المطاط', 'other', 'pp-dental.js', '    if (!__orthoRem && !__orthoRet && kind !== \'gone\') svg += \'<circle class="ortho-anchor"', '    if (!__orthoRem && !__orthoRet && !__orthoLing && kind !== \'gone\') svg += \'<circle class="ortho-anchor"'),
  ('التبويبُ بلا هيئة اللساني', 'other', 'pp-ortho.js', "(lingA.length ? ' lingual' : '')", "('')"),
  ('تلميحُ اللساني غائب', 'other', 'pp-ortho.js', "    if (brA.some(function (a) { return orthArchCase(c, a).appliance === 'lingual'; })) hints.push(", '    if (false) hints.push('),
  ('تلميحُ اللساني يسبق تلميحَ التعديل', 'other', 'pp-ortho.js', "  else if (editing) h += '<div class=\"orth-hint orth-app-help\">اضغط السن لتبديل حالته", "  else if (editing && c.appliance !== 'lingual') h += '<div class=\"orth-hint orth-app-help\">اضغط السن لتبديل حالته"),
  ('هيكلُ الموسّع بلا تمييز الجهة', 'other', 'pp-ortho.js', "if (Math.floor(pn / 10) === pq && st.teeth[k] === 'band') far =", "if (st.teeth[k] === 'band') far ="),
  ('سلكُ اللساني غيرُ متقطّع بالتبويب', 'other', 'patient-profile.css', '.orth-app-svg .orth-app-wire.lg{stroke-dasharray:7 5;}', ''),
  ('ترجمةُ الأتاشمنت غائبة', 'other', 'i18n-en.js', "    'أتاشمنت': 'Attachment',\n", ''),
  ('ترجمةُ بلوكات العضّ غائبة', 'other', 'i18n-en.js', "    'بلوكات العضّ': 'Bite blocks',\n", ''),
  ('ترجمةُ تلميح اللساني غائبة', 'other', 'i18n-en.js', "    'تقويم لساني — الحاصرات والسلك على الوجه اللساني (تظهر بالمنظر الإطباقي على المخطط).':", "    'تقويم لساني — الحاصرات والسلك على الوجه اللساني.':"),
  ('سلكٌ فوق طرف القوس بلا ملف', 'missing', 'pp-ortho.js', "  if (!c || c.status !== 'active') return orthToothOk(num) ? orthWireLegacy(num, orthSlots()) : true;", "  if (!c || c.status !== 'active') return true;"),
  ('الفراغُ الداخلي بلا سلك بلا ملف', 'missing', 'pp-ortho.js', "  return before && after;\n}", "  return false;\n}"),
  ('عنوانُ السلك يبقى فوق فراغ', 'removable', 'pp-ortho.js', "  if (wireTitle && wireTitle.classList.contains('orth-form-title')) wireTitle.style.display = anyWire ? '' : 'none';", ""),
  ('عنوانُ السلك يختفي عن الثابت', 'removable', 'pp-ortho.js', "wireTitle.style.display = anyWire ? '' : 'none';", "wireTitle.style.display = 'none';"),
  ('المتحرك يبقى خطاً مستقيماً بالمخطط', 'removable', 'pp-dental.js', '    if (__orthoPart) { svg += orthoRemovableSvg(num, anat, bxM, byM, __orthoC, __orthoPart, kind); __orthoWire = false; }\n', ''),
  ('القوسُ يمتدّ على الضواحك', 'removable', 'pp-ortho.js', '  return { kind: kind, bow: p <= 3 && st.extras.indexOf(', '  return { kind: kind, bow: st.extras.indexOf('),
  ('القوسُ بلا عروة الناب', 'removable', 'pp-dental.js', '    if (p < 3) h += \'<line class="ortho-wire ortho-bow"', '    if (p <= 3) h += \'<line class="ortho-wire ortho-bow"'),
  ('لا صفيحةَ بالمنظر الإطباقي', 'removable', 'pp-dental.js', '  svg+=orthoOccPlate(num, isUpper, b, up);   /* ج1 (M308) */\n', ''),
  ('الصفيحةُ تتجاوز الرحى الأولى', 'removable', 'pp-ortho.js', "plate: (kind === 'removable' || kind === 'functional') && p <= 6,", "plate: (kind === 'removable' || kind === 'functional'),"),
  ('المكوّناتُ لا تُرسم بالتبويب', 'removable', 'pp-ortho.js', '    h += orthPartSvg((pEdit && _orthPartDraft.col === g.col) ? orthPartDraftView(_orthPartDraft, g, slots) : orthPartState(g.view, slots), g.arches, slots);\n', ''),
  ('أسنانُ المتحرك قابلةٌ للنقر خارج التعديل', 'removable', 'pp-ortho.js', '(pEdit && pArches.indexOf(arch) > -1 && !gone ? \' onclick="orthPartTap(\' + n + \')"\' : \'\')', '(on && !gone ? \' onclick="orthPartTap(\' + n + \')"\' : \'\')'),
  ('ضغطُ المكوّن يكتب فوراً', 'removable', 'pp-ortho.js', '  orthPartToggle(_orthPartDraft, n, _orthPartTool);\n  orthRender();\n}', '  orthPartToggle(_orthPartDraft, n, _orthPartTool);\n  orthRender(); orthPartSave();\n}'),
  ('التلقائيُّ يُحفظ حالةً صريحة', 'removable', 'pp-ortho.js', '  return orthPartSame(st, orthPartDefault(kind, arches, slots)) ? {} : st;', '  return st;'),
  ('حالةُ نوعٍ آخر تُصدَّق', 'removable', 'pp-ortho.js', "  if (kind && st && typeof st === 'object' && st.kind === kind) {", "  if (kind && st && typeof st === 'object' && st.kind) {"),
  ('السنُّ المفقود يحمل مكوّناً', 'removable', 'pp-ortho.js', "  if (!orthPartStands(orthSlots(), n)) return;   /* ج5: سنٌّ ظاهرٌ بالمخطط (دائمٌ أو لبني) غيرُ مفقود */\n  orthPartToggle(", '  orthPartToggle('),
  ('ضمّةُ الرحى المقلوعة لا تنتقل', 'removable', 'pp-ortho.js', "      [n, n + 1, n + 39].forEach(function (k) {", "      [n].forEach(function (k) {"),
  ('إضافاتُ الفك غير المعالج معروضة', 'removable', 'pp-ortho.js', '  var xs = orthPartExtras(d.kind, arches).map(function (k) {', "  var xs = orthPartExtras(d.kind, ['U', 'L']).map(function (k) {"),
  ('إضافةُ الفك الآخر تُقبل', 'removable', 'pp-ortho.js', '  if (orthPartExtras(_orthPartDraft.kind, g.arches).indexOf(k) < 0) return;   /* إضافاتُ نوع الجهاز لفكٍّ معالج وحدها */\n', ''),
  ('سنُّ الفك الآخر يحمل مكوّناً', 'removable', 'pp-ortho.js', '  var g = orthPartLive(); if (!g || g.arches.indexOf(orthToothArch(n)) < 0) return;', '  var g = orthPartLive(); if (!g) return;'),
  ('زرُّ تعديل الجهاز ظاهرٌ بوضع القراءة', 'removable', 'patient-profile.css', '[onclick*="orthPartEdit("],[onclick*="orthPartSave("],', ''),
  ('تعديلُ الجهاز يُفتح بوضع القراءة', 'removable', 'pp-ortho.js', 'function orthPartEdit(col) {\n  if (orthLocked()) return;', 'function orthPartEdit(col) {'),
  ('«الجهاز التلقائي» لا يعيد شيئاً', 'removable', 'pp-ortho.js', '  _orthPartDraft = { kind: d.kind, teeth: d.teeth, extras: d.extras, col: g.col };\n  orthRender();', '  orthRender();'),
  ('الإلغاءُ يُبقي المسودة', 'removable', 'pp-ortho.js', 'function orthPartCancel() { _orthPartDraft = null; _orthPartDraftId = null; orthRender(); }', 'function orthPartCancel() { orthRender(); }'),
  ('اختيارُ المكوّن لا يتبدّل', 'removable', 'pp-ortho.js', 'function orthPartPick(k) { if (!_orthPartDraft || orthPartTools(_orthPartDraft.kind).indexOf(k) < 0) return; _orthPartTool = k; orthRender(); }', 'function orthPartPick(k) { if (!_orthPartDraft || orthPartTools(_orthPartDraft.kind).indexOf(k) < 0) return; orthRender(); }'),
  ('حقلا السلك للمتحرك', 'removable', 'pp-ortho.js', '    var has = orthBrArches(c).indexOf(a) > -1 || (v && v[orthWireKey(a)]);', '    var has = arches.indexOf(a) > -1 || (v && v[orthWireKey(a)]);'),
  ('«ما تمّ» بلا تمييز الجهاز', 'removable', 'pp-ortho.js', 'innerHTML = orthDoneKeysFor(c, done).map(function (k) {', 'innerHTML = ORTH_DONE_KEYS.map(function (k) {'),
  ('الطباعةُ بلا مكوّنات', 'removable', 'pp-ortho.js', '  if (pgs.length) {   /* ج1 (M308): مكوّناتُ الجهاز تُطبع ولو بلا زيارات · ج4: لكل مجموعة */', '  if (false) {'),
  ('المكوّناتُ تُطبع مع الزيارات فقط', 'removable', 'pp-ortho.js', "    if (!vs.length && cur.length) h += sec('الجهاز على الأسنان', cur);\n", ''),
  ('المتحركُ بلا ملف يبقى خطاً', 'removable', 'pp-ortho.js', "  else st = orthPartDefault('removable', [arch], slots);", '  else return null;'),
  ('وسيلةُ المكوّنات غائبة', 'removable', 'pp-ortho.js', '  groups.forEach(function (g) { h += orthPartLegendHtml(', '  [].forEach(function (g) { h += orthPartLegendHtml('),
  ('ترجمةُ ضمّة آدمز غائبة', 'removable', 'i18n-en.js', "    'ضمّة آدمز': 'Adams clasp',\n", ''),
  ('مستوى العضّ على الفكين', 'removable', 'pp-ortho.js', "    if (arch === bite && st.extras.indexOf('bite_ant') > -1) h +=", "    if (st.extras.indexOf('bite_ant') > -1) h +="),
  ('التلقائيُّ لا يُعلَن', 'removable', 'pp-ortho.js', '      if (orthPartState(g.view, slots).custom) return;\n      var t = g.kind', '      return;\n      var t = g.kind'),
  ('القلعُ المنجز لا يُقرأ', 'missing', 'pp-ortho.js', "    if ((typeof isExtractionDone === 'function' && isExtractionDone(n)) || (", "    if (("),
  ('الزرعةُ تُعامَل سنّاً قائماً', 'missing', 'pp-ortho.js', "    if ((typeof isImplant === 'function' && isImplant(n)) || (", "    if (("),
  ('موقعُ القلع بلا سلك', 'missing', 'pp-dental.js', "ghost + orthoCellOverlay(num, isUpper, anat, 'gone') + '</g></svg>'", "ghost + '</g></svg>'"),
  ('موقعُ القلع يعرض مرساةَ مطاط', 'missing', 'pp-dental.js', "if (!__orthoRem && !__orthoRet && kind !== 'gone') svg +=", "if (!__orthoRem && !__orthoRet) svg +="),
  ('الزرعةُ بلا طبقة تقويم', 'missing', 'pp-dental.js', "    + _iScrewClose\n    + orthoCellOverlay(num, isUpper, anat, 'site')   // ج0\n", "    + _iScrewClose\n"),
  ('الزرعةُ بحاصرةٍ بلا ملف', 'missing', 'pp-dental.js', "if (kind === 'gone' || (kind === 'site' && !__orthoBr) || __orthoLing) __orthoBr = 'none';", "if (kind === 'gone' || __orthoLing) __orthoBr = 'none';"),
  ('موقعُ القلع بحاصرةٍ بلا ملف', 'missing', 'pp-dental.js', "if (kind === 'gone' || (kind === 'site' && !__orthoBr) || __orthoLing) __orthoBr = 'none';", "if ((kind === 'site' && !__orthoBr) || __orthoLing) __orthoBr = 'none';"),
  ('السنُّ المفقود قابلٌ للنقر', 'missing', 'pp-ortho.js', '(editing && on && fixed && !gone ? \' onclick="orthBrTap(\' + n + \')"\' : \'\')', '(editing && on && fixed ? \' onclick="orthBrTap(\' + n + \')"\' : \'\')'),
  ('حالةٌ محفوظة تبقى على سنٍّ مفقود', 'missing', 'pp-ortho.js', "  if (!orthPartStands(slots, n)) return 'none';   /* مفقودٌ (ج0) أو سنٌّ لا يعرضه المخطط (ج6: الدائمُ الذي لم يبزغ مكان اللبني، واللبنيُّ بتسنينٍ دائم) */\n  var v = map", "  var v = map"),
  ('ضغطُ المفقود يبدّله', 'missing', 'pp-ortho.js', "  if (!orthPartStands(slots, n)) return;   /* ج0: سنٌّ مفقود · ج6: أو لا يعرضه المخطط */\n", ""),
  ('المفقودُ بلا إطارٍ متقطّع', 'missing', 'patient-profile.css', ".orth-t.gone .orth-t-body{fill:transparent;stroke-dasharray:4 3;}", ".orth-t.gone .orth-t-body{fill:transparent;}"),
  ('العدّادُ بلا المفقود', 'missing', 'pp-ortho.js', "(n.gone ? '<span class=\"orth-app-key st-gone\">", "(false ? '<span class=\"orth-app-key st-gone\">"),
  ('مطاطُ التبويب يُعلَّق بالمقلوع', 'missing', 'pp-ortho.js', "  els.forEach(function (e, i) {\n    orthElasticEnds(e, slots).forEach(function (p) {", "  els.forEach(function (e, i) {\n    orthElasticEnds(e).forEach(function (p) {"),
  ('مطاطُ المخطط يُعلَّق بالمقلوع', 'missing', 'pp-ortho.js', "  return orthElasticPairs(orthCurrentElastics(orthVisitsOf(c.id, _orthVisits)), orthSlots());", "  return orthElasticPairs(orthCurrentElastics(orthVisitsOf(c.id, _orthVisits)));"),
  ('الطوقُ لا ينتقل للرحى الثانية', 'missing', 'pp-ortho.js', "  if (p === 7) return orthSlot(slots, +n - 1) ? 'band' : 'none';", "  if (p === 7) return 'none';"),
  ('سلكُ المخطط يتجاهل المفقود', 'missing', 'pp-ortho.js', "span = orthWireSpan(c.brackets, arch, orthSlots());", "span = orthWireSpan(c.brackets, arch);"),
  ('طبيبُ التقويم لا يُقترح', 'orthdoc', 'pp-ortho.js', "if (!want && window.SySpecialty) {", "if (false) {"),
  ('التثبيتُ يُبقي السلك', 'flow', 'pp-ortho.js', "  if (c.status === 'assessment' || c.status === 'active') return true;\n  var off = orthOffDate(c)", "  if (c.status !== 'finished') return true;\n  var off = orthOffDate(c)"),
  ('المخططُ لا يُعاد رسمُه بعد الحفظ', 'flow', 'pp-ortho.js', "function orthChartRefresh() { if (typeof renderTeeth === 'function') { try { renderTeeth(); }", "function orthChartRefresh() { if (false) { try { renderTeeth(); }"),
  ('الفتحُ بلا مالك', 'flow', 'pp-ortho.js', "    row.doctor_id = currentUser.id; row.patient_id = patientId;", "    row.patient_id = patientId;"),
  ('الاقتراحُ لا يقرأ الجلسة', 'flow', 'pp-ortho.js', "  var pre = isNew ? orthPrefill() : c;", "  var pre = isNew ? { status: 'assessment', arches: 'both' } : c;"),
  ('الفارغُ يُحفظ صفراً', 'flow', 'pp-ortho.js', "  if (s === '') return null;\n  if (!/^-?", "  if (s === '') return 0;\n  if (!/^-?"),
  ('الخطُّ المتوسط بلا اتجاه', 'flow', 'pp-ortho.js', "return side === 'left' ? -Math.abs(mag) : Math.abs(mag);", "return Math.abs(mag);"),
  ('تاريخٌ مستقبلي يُقبل', 'flow', 'pp-ortho.js', "  if (_orthStatusTarget !== 'assessment' && date && date > orthToday()) { showToast('⚠️ التاريخ في المستقبل'); return; }\n", ""),
  ('إعادةُ الفتح مع ملفٍّ مفتوح', 'flow', 'pp-ortho.js', "    if (other && other.id !== c.id) { showToast('⚠️ للمريض ملف تقويم مفتوح — أغلقه قبل فتح ملف آخر'); return; }", ""),
  ('الحذفُ بلا سؤال', 'flow', 'pp-ortho.js', "  if (!ok) return;\n  var res = await window.sb.from('ortho_cases').delete()", "  var res = await window.sb.from('ortho_cases').delete()"),
  ('كتابةٌ بلا سجل نشاط', 'flow', 'pp-ortho.js', "  orthAudit('patient.ortho_case', c, 'حذف ملف التقويم', { op: 'delete', visits: orthVisitsOf(c.id, _orthVisits).length });\n", ""),
  ('الحالةُ تكتب بجلسة التقويم', 'flow', 'pp-ortho.js', "  closeModal('orthStatusModal');\n", "  closeModal('orthStatusModal');\n  await window.sb.from('ledger_sessions').update({ followup_state: 'closed' }).eq('id', 'S1');\n"),
  ('الملفُّ يُحمَّل بعد أول رسم', 'reload', 'patient-profile.html', "    (async function(){ if (typeof orthLoad === 'function') await orthLoad(); })(),", "    (async function(){ if (typeof orthLoad === 'function') setTimeout(orthLoad, 4000); })(),"),
  ('جلسةٌ لاحقة تبقى مخفيّة', 'reload', 'pp-ortho.js', "  return !!(off && d && d > off);", "  return false;"),
  ('مداخلُ الكتابة ظاهرةٌ بالقراءة', 'guard', 'patient-profile.css', ',[onclick*="orthStatusOpen("]', ''),
  ('الفتحُ بلا حارس', 'guard', 'pp-ortho.js', "function orthDxOpen() {\n  if (orthLocked()) return;", "function orthDxOpen() {"),
  ('الحذفُ بلا حارس', 'guard', 'pp-ortho.js', "async function _orthCaseDelete_inner() {\n  if (orthLocked()) return;", "async function _orthCaseDelete_inner() {\n  if (window.__historyMode) return;"),
  ('الشريحةُ بالعرض التاريخي', 'guard', 'pp-ortho.js', "  if (window.__historyMode) return '';\n  var c = orthOpenCase(_orthCases);", "  var c = orthOpenCase(_orthCases);"),
  ('جدولٌ غائب يعرض زرَّ الفتح', 'guard', 'pp-ortho.js', "    else { _orthMissing = !!(r && r.error && orthIsMissingTable(r.error));", "    else { _orthMissing = false;"),
  ('قراءةٌ فاشلة تعرض زرَّ الفتح', 'guard', 'pp-ortho.js', "  _orthFailed = failed;\n", "  _orthFailed = false;\n"),
  ('نصٌّ بلا ترجمة', 'looks-en', 'i18n-en.js', "    'الحالة باختصار': 'Case at a glance',\n", ""),
  ('«شهر» تُقرأ Month', 'looks-en', 'pp-ortho.js', "<span data-en=\"' + (+n === 1 ? 'month' : 'months') + '\">' + orthCountWord(n, 'شهر'", "<span>' + orthCountWord(n, 'شهر'"),
  ('الزيارةُ بلا ملفّها', 'visits', 'pp-ortho.js', "out.row.patient_id = patientId; out.row.case_id = c.id;", "out.row.patient_id = patientId;"),
  ('زيارةٌ فارغة تُقبل', 'visits', 'pp-ortho.js', "  if (!row.wire_u && !row.wire_l && mode === 'keep' && !row.done.length && !row.notes && !row.next_plan) return { error: 'empty' };\n", ""),
  ('أسنانُ المطاط من الفكّين دائماً', 'elarch', 'pp-ortho.js', "var box = document.getElementById('orthVisitEls'), arches = orthArchKeys(orthViewed());", "var box = document.getElementById('orthVisitEls'), arches = ['U', 'L'];"),
  ('الحفظُ لا يفحص فكَّ السنّين', 'elarch', 'pp-ortho.js', "  if (!out.error && !orthElTeethOk(", "  if (false && !orthElTeethOk("),
  ('المحفوظُ من فكٍّ آخر يُمحى', 'elarch', 'pp-ortho.js', "  if (sel != null && sel !== '' && arches.indexOf(orthArchOfTooth(sel)) < 0 && orthArchOfTooth(sel)) h += o(+sel);\n", ""),
  ('سطرُ المطاط بسطرٍ واحد (التخطيطُ القديم)', 'looks', 'patient-profile.css', ".orth-el-row{display:grid;grid-template-columns:minmax(0,1.3fr) minmax(0,1.2fr) minmax(0,1fr) auto;grid-template-areas:\"kind side size x\" \"hours from to .\";gap:6px;align-items:center;\n  border:1px solid var(--border);border-radius:12px;padding:6px;background:var(--bg2);}\n.orth-el-row > *{min-width:0;}\n.orth-el-row .orth-el-kind{grid-area:kind;} .orth-el-row .orth-el-sidesel{grid-area:side;} .orth-el-row .orth-el-size{grid-area:size;}\n.orth-el-row .orth-el-hours{grid-area:hours;} .orth-el-row .orth-el-from{grid-area:from;} .orth-el-row .orth-el-to{grid-area:to;} .orth-el-row .orth-el-x{grid-area:x;}", ".orth-el-row{display:grid;grid-template-columns:minmax(0,1.4fr) minmax(0,1.2fr) minmax(0,1fr) minmax(0,.8fr) minmax(0,.8fr) minmax(0,.8fr) auto;gap:6px;align-items:center;}\n.orth-el-row > *{min-width:0;}"),
  ('الجلسةُ لا تُربط بالزيارة', 'fee', 'patient-profile.html', "  if (typeof _afterOnce === 'function') { try { _afterOnce(newSess); }", "  if (false) { try { _afterOnce(newSess); }"),
  ('الخطةُ لا تُزاد بالرسم', 'fee', 'pp-ortho.js', "t.value = String(orthPlanTotalPlus(pl.total, sess.cost));", "t.value = String(pl.total);"),
  ('خطةٌ بعملةٍ أخرى تُعرض', 'fee', 'pp-ortho.js', "plans = orthChargePlans(typeof patientPlans !== 'undefined' ? patientPlans : [], price ? cur : null);", "plans = orthChargePlans(typeof patientPlans !== 'undefined' ? patientPlans : [], null);"),
  ('خانةُ الرسم لا تُفرَّغ', 'fee', 'pp-ortho.js', "  if (inp) inp.value = '';\n  var on = orthPriceOn(v);", "  var on = orthPriceOn(v);"),
  ('الرسمُ لا يُسأل عنه بعد الحفظ', 'fee', 'pp-ortho.js', "  if (pr.price) setTimeout(", "  if (false) setTimeout("),
  ('نافذةُ الجلسة بلا تاريخ الزيارة', 'fee', 'pp-ortho.js', "set('sDate', orthYmd(v.visit_date) || orthToday());", "set('sDate', '');"),
  ('خطةٌ جديدة بلا عدد أقساط', 'fee', 'pp-ortho.js', "  if (cur && c && c.est_months) { set('planCount',", "  if (false) { set('planCount',"),
  ('زيارةٌ برسمٍ مسجّل تعرض الخانة', 'fee', 'pp-ortho.js', "function orthPriceOn(v) { return !orthVisitCharged(v); }", "function orthPriceOn(v) { return true; }"),
  ('جلسةٌ محذوفة تُبقي الزيارةَ «مسجّلة»', 'fee', 'pp-ortho.js', "function orthVisitCharged(v) { return !!orthVisitSession(v); }", "function orthVisitCharged(v) { return !!(v && v.session_id); }"),
  ('الزيارةُ الجديدة تحمل السلكَ الحالي', 'visits', 'pp-ortho.js', "    orthWireSet(a, v ? (v[orthWireKey(a)] || '') : '');", "    orthWireSet(a, v ? (v[orthWireKey(a)] || '') : orthCurrentWire(prev, a));"),
  ('الزيارةُ الجديدة تحمل المطاطَ الحالي', 'blank', 'pp-ortho.js', "  _orthElRows = (_orthElMode === 'set' ? v.elastics : []).map(", "  _orthElMode = orthCurrentElastics(prev).length ? 'set' : _orthElMode; _orthElRows = (_orthElMode === 'set' ? (v ? v.elastics : orthCurrentElastics(prev)) : []).map("),
  ('«بلا تغيير» يُنهي المطاطَ الحالي', 'blank', 'pp-ortho.js', "if (L[i].elastics_set !== false) return", "if (true) return"),
  ('الحفظُ لا يُرسل الحالة', 'blank', 'pp-ortho.js', "elastics_mode: _orthElMode, elastics:", "elastics:"),
  ('صفُّ الإيقاف صامت', 'blank', 'pp-ortho.js', "  var els = em === 'stop' ? '<span class=\"sess-chip tone tone-gray orth-el-stop\">إيقاف المطاط</span>' :", "  var els = em === 'stop' ? '' :"),
  ('التعديلُ يفتح «بلا تغيير»', 'visits', 'pp-ortho.js', "  _orthElMode = orthVisitElMode(v);", "  _orthElMode = 'keep';"),
  ('«آخر زيارة» تُكتب عند التعديل', 'visits', 'pp-ortho.js', "  if (!editing && typeof patient !== 'undefined' && patient && (!patient.last_visit", "  if (typeof patient !== 'undefined' && patient && (true || !patient.last_visit"),
  ('الزياراتُ الأقدم أولاً', 'visits', 'pp-ortho.js', "  rows.sort(function (a, b) { var x = a.d + '|' + a.t, y = b.d + '|' + b.t; return x < y ? 1 : (x > y ? -1 : 0); });", "  rows.sort(function (a, b) { var x = a.d + '|' + a.t, y = b.d + '|' + b.t; return x < y ? -1 : (x > y ? 1 : 0); });"),
  ('حذفُ الزيارة بلا سؤال', 'visits', 'pp-ortho.js', "  if (!ok) return;\n  var res = await window.sb.from('ortho_visits').delete()", "  var res = await window.sb.from('ortho_visits').delete()"),
  ('زيارةٌ على ملفٍّ مغلق', 'visits', 'pp-ortho.js', "  if (!v && !orthIsOpen(c)) { showToast('⚠️ الملف مغلق — لا تُضاف إليه زيارات'); return; }\n", ""),
  ('متابعةُ السجل قابلةٌ للحذف من هنا', 'visits', 'pp-ortho.js', "<span class=\"sess-chip tone tone-lime\">من سجل الجلسات</span></div>'", "<span class=\"sess-chip tone tone-lime\">من سجل الجلسات</span><button type=\"button\">x</button></div>'"),
  ('أزرارُ الزيارة ظاهرةٌ بالقراءة', 'visits', 'patient-profile.css', ',[onclick*="orthVisitDelete("]', ''),
  ('جدولُ الزيارات الغائب يُسقط الملف', 'visits', 'pp-ortho.js', "if (!_orthVisitsMissing && !_orthMissing) { failed = true;", "if (!_orthMissing) { failed = true;"),
  ('أنماطُ التقويم محبوسةٌ باستعلام الهاتف', 'looks', 'patient-profile.css', "  .face-body{padding-bottom:72px;}   /* زرُّ الرسائل العائم لا يغطّي محرّرَ النقطة بآخر الصفحة */\n}\n", "  .face-body{padding-bottom:72px;}   /* زرُّ الرسائل العائم لا يغطّي محرّرَ النقطة بآخر الصفحة */\n"),
  ('الأرحاء بحاصرةٍ افتراضاً', 'appliance', 'pp-ortho.js', "  if (p === 7) return orthSlot(slots, +n - 1) ? 'band' : 'none';\n  return p === 6 ? 'band' : 'bracket';", "  return 'bracket';"),
  ('الرحى الأولى بحاصرةٍ افتراضاً بدل الطوق', 'appliance', 'pp-ortho.js', "  return p === 6 ? 'band' : 'bracket';\n}\nfunction orthBrState", "  return 'bracket';\n}\nfunction orthBrState"),
  ('الرحى الثانية بحاصرةٍ افتراضاً', 'appliance', 'pp-ortho.js', "  if (p === 7) return orthSlot(slots, +n - 1) ? 'band' : 'none';", "  if (p === 7) return orthSlot(slots, +n - 1) ? 'band' : 'bracket';"),
  ('المخططُ الرئيسي يتجاهل حالةَ السن', 'appliance', 'pp-dental.js', "var __orthoBr = (typeof orthChartBracket === 'function') ? orthChartBracket(num) : null;", "var __orthoBr = null;"),
  ('الضغطُ يعمل خارج وضع التعديل', 'appliance', 'pp-ortho.js', '(editing && on && fixed && !gone ? \' onclick="orthBrTap(\' + n + \')"\' : \'\')', '(on && fixed && !gone ? \' onclick="orthBrTap(\' + n + \')"\' : \'\')'),
  ('الضغطُ يكتب فوراً', 'appliance', 'pp-ortho.js', "  if (next === orthBrDefault(n, slots)) delete _orthBrDraft[String(n)]; else _orthBrDraft[String(n)] = next;\n  orthRender();", "  if (next === orthBrDefault(n, slots)) delete _orthBrDraft[String(n)]; else _orthBrDraft[String(n)] = next;\n  orthRender(); orthBrSave();"),
  ('الحفظُ يكتب الافتراضيات', 'appliance', 'pp-ortho.js', "if (v && ORTH_BR[v] && v !== orthBrDefault(n, slots)) out[String(n)] = v;", "if (ORTH_BR[orthBrState(map, n, slots)]) out[String(n)] = orthBrState(map, n, slots);"),
  ('الحفظُ لا يعيد رسمَ المخطط', 'appliance', 'pp-ortho.js', "  _orthBrDraft = null; _orthBrDraftId = null; _orthSub = 'appliance';\n  orthAfterWrite(res.data);", "  _orthBrDraft = null; _orthBrDraftId = null; _orthSub = 'appliance';\n  _orthCases = _orthCases.map(function (x) { return x.id === res.data.id ? res.data : x; }); orthRender();"),
  ('«إلغاء» يُبقي المسودة', 'appliance', 'pp-ortho.js', "function orthBrCancel() { _orthBrDraft = null; _orthBrDraftId = null; orthRender(); }", "function orthBrCancel() { orthRender(); }"),
  ('المطاطُ بسنٍّ واحد يُقبل', 'appliance', 'pp-ortho.js', "  if ((out.from == null) !== (out.to == null) || (out.from != null && out.from === out.to)) return undefined;", ""),
  ('السنّان المكتوبان لا يحدّدان الرسم', 'appliance', 'pp-ortho.js', "  if (orthToothOk(e.from) && orthToothOk(e.to) && +e.from !== +e.to) return (orthSlot(slots, e.from) === 'gone' || orthSlot(slots, e.to) === 'gone') ? [] : [[+e.from, +e.to]];\n", ""),
  ('السلكُ يبقى بالتثبيت', 'appliance', 'pp-ortho.js', "var wired = orthIsOpen(c) && c.status !== 'retention', brA = orthBrArches(c);", 'var wired = orthIsOpen(c), brA = orthBrArches(c);'),
  ('تعديلُ ملفٍّ مغلق', 'appliance', 'pp-ortho.js', "  var c = orthViewed(); if (!c || !orthIsOpen(c)) return;\n  if (_orthQv) return;   /* ج3: زيارةٌ سريعة قائمة — تُحفظ أو تُلغى أولاً (وضعٌ واحد بكل مرة) */", "  var c = orthViewed(); if (!c) return;\n  if (_orthQv) return;   /* ج3: زيارةٌ سريعة قائمة — تُحفظ أو تُلغى أولاً (وضعٌ واحد بكل مرة) */"),
  ('الشفافُ يرسم حاصرات', 'appliance', 'pp-ortho.js', "c.appliance === 'functional' || c.appliance === 'aligners' || c.appliance === 'expander')); }", "c.appliance === 'functional' || c.appliance === 'expander')); }"),
  ('زرُّ التعديل ظاهرٌ بالقراءة', 'appliance', 'patient-profile.css', ',[onclick*="orthBrEdit("]', ''),
  ('وضعُ التعديل بلا حارس', 'appliance', 'pp-ortho.js', "function orthBrEdit() {\n  if (orthLocked()) return;\n", "function orthBrEdit() {\n"),
  ('حاصراتٌ بلا سجل نشاط', 'appliance', 'pp-ortho.js', "  orthAudit('patient.ortho_case', res.data, 'حاصرات ملف التقويم', { op: 'brackets', band: n.band, off: n.off, none: n.none });\n", ""),
  ('نصُّ الجهاز بلا ترجمة', 'looks-en', 'i18n-en.js', "    '✏️ تعديل الحاصرات': '✏️ Edit brackets',\n", ""),
  ('مخطّطُ الجهاز يوسّع الصفحة على الهاتف', 'looks-phone', 'patient-profile.css', ".orth-app-scroll{overflow-x:auto;", ".orth-app-scroll{overflow-x:visible;"),
  ('تسميةُ الجانب مقصوصةٌ بالعربية', 'looks', 'pp-ortho.js', 'aria-label="مخطط الجهاز التقويمي" style="direction:ltr;">', 'aria-label="مخطط الجهاز التقويمي">'),
  ('صورُ ملفٍّ آخر تظهر', 'photos', 'pp-ortho.js', "return f && f.ortho_case_id === caseId && ORTH_PH_STAGE[f.ortho_stage]; })", "return f && ORTH_PH_STAGE[f.ortho_stage]; })"),
  ('الصورُ العامة تظهر بالتبويب', 'photos', 'pp-ortho.js', "_orthPhotos = rp.data.filter(function (f) { return f && f.ortho_case_id; });", "_orthPhotos = rp.data.map(function (f) { if (!f.ortho_case_id) { f.ortho_case_id = 'C1'; f.ortho_stage = 'before'; } return f; });"),
  ('المصغّراتُ بلا روابط', 'photos', 'pp-ortho.js', "  if (_orthSub === 'photos') orthPhEnsureUrls(c);\n", ""),
  ('الرفعُ بلا وسم', 'photos', 'pp-ortho.js', ".update({ ortho_case_id: c.id, ortho_stage: stage, ortho_view: view })", ".update({ ortho_case_id: c.id })"),
  ('فشلُ الوسم يُبقي الصورة', 'photos', 'pp-ortho.js', "        try { await window.SyDentFiles.remove(r.row); } catch (e) { console.warn('ortho photo rollback failed:', e); }\n", ""),
  ('ملفٌّ غيرُ صورة يُرفع', 'photos', 'pp-ortho.js', "  if (files.some(function (f) { return !/^image\\/(jpeg|png|webp)$/.test(f.type || ''); })) { showToast('⚠️ صور JPG أو PNG أو WebP فقط'); return; }\n", ""),
  ('حذفُ الصورة بلا سؤال', 'photos', 'pp-ortho.js', "  if (!ok) return;\n  var r = await window.SyDentFiles.remove(f);", "  var r = await window.SyDentFiles.remove(f);"),
  ('صورةٌ محذوفة تبقى بالتبويب', 'photos', 'pp-ortho.js', "  _orthPhotos = _orthPhotos.filter(function (x) { return x.id !== id; });\n", ""),
  ('المقارنةُ بأول مرحلتين', 'photos', 'pp-ortho.js', "return have.length >= 2 ? [have[0], have[have.length - 1]] : null;", "return have.length >= 2 ? [have[1] || have[0], have[have.length - 1]] : null;"),
  ('الزوجُ يفتح صورةً واحدة', 'photos', 'pp-ortho.js', "  if (window.SyXrayViewer && window.SyXrayViewer.compare) window.SyXrayViewer.compare({ docs: [a, b], urlFor: orthPhUrlFor, onClose: function () {} });\n  else orthPhotoView(bId);", "  orthPhotoView(bId);"),
  ('الصورُ الغائبةُ أعمدتُها تُسقط الملف', 'photos', 'pp-ortho.js', "if (!_orthPhotosMissing) console.warn('ortho photos load failed:', rp && rp.error); }", "throw (rp && rp.error) || new Error('photos'); }"),
  ('إضافةُ الصور ظاهرةٌ بالقراءة', 'photos', 'patient-profile.css', ',[onclick*="orthPhotoPick("]', ''),
  ('حذفُ الصورة بلا حارس', 'photos', 'pp-ortho.js', "async function _orthPhotoDelete_inner(id) {\n  if (orthLocked()) return;\n", "async function _orthPhotoDelete_inner(id) {\n"),
  ('رفعُ الصور بلا حارس', 'photos', 'pp-ortho.js', "async function _orthPhotoPicked_inner(inp) {\n  if (orthLocked()) return;\n", "async function _orthPhotoPicked_inner(inp) {\n"),
  ('نصُّ الصور بلا ترجمة', 'looks-en', 'i18n-en.js', "    'مقارنة مرحلتين': 'Compare two stages',\n", ""),
  ('زرُّ حذف الصورة يخرج من بطاقتها', 'photos', 'patient-profile.css', ".orth-ph-x{position:absolute;top:6px;inset-inline-end:6px;", ".orth-ph-x{position:absolute;top:-30px;inset-inline-end:-30px;"),
  ('سنٌّ خارج FDI يُقبل بالخطة', 'plan', 'pp-ortho.js', "    if (!/^([1-4][1-8]|[5-8][1-5])$/.test(x)) { bad = true; return; }\n", ""),
  ('الخطةُ تكتب حقولَ الجراحة', 'plan', 'pp-ortho.js', "  if (bad) return { error: bad };\n  return { row: row };\n}\n/* نموذجُ الخطة الجراحية", "  if (bad) return { error: bad };\n  row.surg_needed = false;\n  return { row: row };\n}\n/* نموذجُ الخطة الجراحية"),
  ('جراحةٌ أُجريت بلا تاريخ تُقبل', 'plan', 'pp-ortho.js', "    if (!row.surg_date) return { error: 'date_required' };\n", ""),
  ('جراحةٌ أُجريت بالمستقبل تُقبل', 'plan', 'pp-ortho.js', "    if (today && row.surg_date > orthYmd(today)) return { error: 'future' };\n  }\n  return { row: row };\n}\nfunction orthPlanHas", "  }\n  return { row: row };\n}\nfunction orthPlanHas"),
  ('بلا جراحةٍ تبقى حقولُها', 'plan', 'pp-ortho.js', "  if (!f.surg_needed) return { row: empty };\n", ""),
  ('نافذةُ الجراحة تعرض قسمَ الخطة', 'plan', 'pp-ortho.js', "  document.getElementById('orthPlanSecPlan').style.display = surg ? 'none' : '';", "  document.getElementById('orthPlanSecPlan').style.display = '';"),
  ('الطباعةُ من مؤقّت', 'plan', 'pp-ortho.js', "  window.print();   /* متزامنٌ داخل النقرة — iOS يمنع الطباعة من مؤقّت */\n  setTimeout(cleanup, 60000);\n}", "  setTimeout(function () { window.print(); }, 800);\n  setTimeout(cleanup, 60000);\n}"),
  ('المطبوعُ بلا الخطة', 'plan', 'pp-ortho.js', "  if (orthPlanHas(c)) {\n    h += sec('الخطة التقويمية'", "  if (false) {\n    h += sec('الخطة التقويمية'"),
  ('الجسمُ يبقى بوضع الطباعة', 'plan', 'pp-ortho.js', "  var cleanup = function () { document.body.classList.remove('printing'); window.removeEventListener('afterprint', cleanup); };\n  window.addEventListener('afterprint', cleanup);\n  window.print();   /* متزامنٌ داخل النقرة — iOS يمنع الطباعة من مؤقّت */", "  var cleanup = function () {};\n  window.print();   /* متزامنٌ داخل النقرة — iOS يمنع الطباعة من مؤقّت */"),
  ('الخطةُ بلا سجل نشاط', 'plan', 'pp-ortho.js', "  orthAudit('patient.ortho_case', res.data, surg ? 'الخطة الجراحية لملف التقويم' : 'خطة ملف التقويم',", "  if (false) orthAudit('patient.ortho_case', res.data, surg ? 'الخطة الجراحية لملف التقويم' : 'خطة ملف التقويم',"),
  ('زرُّ تعديل الخطة ظاهرٌ بالقراءة', 'plan', 'patient-profile.css', ',[onclick*="orthPlanOpen("]', ''),
  ('فتحُ الخطة بلا حارس', 'plan', 'pp-ortho.js', "function orthPlanOpen(mode) {\n  if (orthLocked()) return;\n", "function orthPlanOpen(mode) {\n"),
  ('نصُّ الخطة بلا ترجمة', 'looks-en', 'i18n-en.js', "    'علاج مع قلع': 'Extraction treatment',\n", ""),
  ('الملفُّ لا يرسم بلا جلسة', 'chart', 'pp-dental.js', "  if (__ft !== undefined) return __ft;\n", ""),
  ('السلكُ حتى الرحى الثالثة', 'chart', 'pp-ortho.js', "  return i >= span[0] && i <= span[1];\n}", "  return true;\n}"),
  ('لا طبقةَ مطاط', 'chart', 'pp-dental.js', "  if (typeof orthChartSchedule === 'function') orthChartSchedule();   // ج6: the elastics layer, after layout\n", ""),
  ('المطاطُ بلا تمرير المحتوى', 'chart', 'pp-ortho.js', "  return [x - wr.left + wrap.scrollLeft, y - wr.top + wrap.scrollTop];", "  return [x - wr.left, y - wr.top];"),
  ('طبقةٌ قديمة تبقى والمخططُ مخفي', 'chart', 'pp-ortho.js', "  if (!wr.width || !wr.height) { if (old) old.remove(); return; }", "  if (!wr.width || !wr.height) return;"),
  ('لا مراقبَ للمقاس', 'chart', 'pp-ortho.js', "  _orthChartRO = new ResizeObserver(function () { orthChartSchedule(); });", "  _orthChartRO = { observe: function () {} };"),
  ('المطاطُ على منتصف الخلية لا الحاصرة', 'chart', 'pp-ortho.js', "  var a = cell.querySelector('.ortho-anchor'), r = (a || cell).getBoundingClientRect();", "  var a = null, r = cell.getBoundingClientRect();"),
  ('الزيارةُ لا تُحدّث المخطط', 'chart', 'pp-ortho.js', "  orthRender();\n  orthChartRefresh();   /* ج6: السلكُ والمطاطُ على المخطط الرئيسي */", "  orthRender();"),
  ('الطبقةُ تلتقط النقر', 'chart', 'patient-profile.css', ".orth-el-layer{position:absolute;left:0;top:0;pointer-events:none;", ".orth-el-layer{position:absolute;left:0;top:0;"),
  ('المثبّتُ بحاصرات', 'chart', 'pp-dental.js', "    if (__orthoRet) {\n      /* المثبّت: لا حاصرات */\n    } else if", "    if (false) {\n    } else if"),
  ('الشفافُ يرسم الجلسة الثابتة', 'chart', 'pp-ortho.js', "  return orthHasBrackets(c) ? 'fixed' : 'removable';", "  return 'fixed';"),
  ('التثبيتُ يُبقي المطاط', 'chart', 'pp-ortho.js', "  if (!c || c.status !== 'active') return [];\n  return orthElasticPairs(", "  if (!c) return [];\n  return orthElasticPairs("),
  ('زرُّ الإخفاء لا يُخفي', 'chart', 'pp-dental.js', "  if (typeof orthChartHidden === 'function' && orthChartHidden()) return null;   // ج6: «إخفاء التقويم» — the drawing only, the data stay\n", ""),
  ('الإخفاءُ لا يُحفظ', 'chart', 'pp-ortho.js', "  try { if (h) window.localStorage.setItem(ORTH_HIDE_KEY, '1'); else window.localStorage.removeItem(ORTH_HIDE_KEY); } catch (e) { /* تخزينٌ ممنوع: يبقى الرسمُ ظاهراً */ }", "  window.__orthHid = h;"),
  ('الإخفاءُ يُبقي المطاط', 'chart', 'pp-ortho.js', "if (window.__historyMode || _orthVisitsMissing || orthChartHidden()) return [];", "if (window.__historyMode || _orthVisitsMissing) return [];"),
  ('الشريحةُ بلا السلك', 'chart', 'pp-ortho.js', "  return orthBannerFileChip(c) + orthBannerApplianceChips(c);", "  return orthBannerFileChip(c);"),
  ('التبويبُ يُقرأ روزنامة', 'looks-en', 'patient-profile.html', 'id="tabBtnOrtho" data-en="Orthodontics"', 'id="tabBtnOrtho"'),
  ('أزرارُ الملف تخرج من البطاقة على الهاتف', 'looks-phone', 'patient-profile.css', ".orth-actions{display:flex;flex-wrap:wrap;gap:6px;", ".orth-actions{display:flex;flex-wrap:nowrap;gap:6px;min-width:560px;"),
  ('نموذجُ التشخيص بثلاثة أعمدة على الهاتف', 'looks-phone', 'patient-profile.css', "  .orth-form-3{grid-template-columns:1fr;}", "  .orth-form-3{grid-template-columns:repeat(3,160px);}"),
]
def run(name, b):
    if name == 'looks-en': return sc_looks(b, [('desk', 'light', 'en')])
    if name == 'looks-phone': return sc_looks(b, [('phone', 'light', 'ar')])
    if name == 'looks' and SELF: return sc_looks(b, [('desk', 'light', 'ar')])
    return SCEN[name](b)
def launch(pw):
    try: return pw.chromium.launch()
    except Exception:
        return pw.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])   # آلةٌ بلا متصفح Playwright المنزَّل

with sync_playwright() as pw:
    b = launch(pw)
    only = [a for a in sys.argv[1:] if a in SCEN or a in ('looks-en', 'looks-phone')]
    if not SELF:
        for name in (only or list(SCEN)):
            try: run(name, b)
            except Exception as e: ok(name + ': السيناريو أكمل بلا استثناء', False, repr(e)[:300])
        b.close()
        for f in FAILS: print('FAIL', f)
        print(('✅' if not FAILS else '❌') + ' مثبت ملف التقويم على الصفحات الحقيقية: ' + str(N[0] - len(FAILS)) + '/' + str(N[0]))
        sys.exit(0 if not FAILS else 1)
    if only: MUTANTS = [m for m in MUTANTS if m[1] in only]
    dead = [t for t, sc, f, a, r in MUTANTS if open(os.path.join(ROOT, f), encoding='utf-8').read().count(a) != 1]
    if dead:
        for t in dead: print('  ✗ طفرةٌ بلا مرساةٍ فريدة:', t)
        print('❌ مثبت ملف التقويم على الصفحات الحقيقية: %d طفرة بلا مرساة' % len(dead)); sys.exit(1)
    bit = 0; T0 = time.time()
    for title, scen, fname, a, r in MUTANTS:
        MUT.clear(); MUT[fname] = (a, r); FAILS.clear(); N[0] = 0
        try: run(scen, b)
        except Exception as e: FAILS.append('exception ' + repr(e)[:120])
        while CTXS:
            try: CTXS.pop().close()
            except Exception: pass
        if FAILS: bit += 1
        else: print('  ✗ طفرةٌ لم تعضّ:', title)
        if '--times' in sys.argv: print('   %5.1fs  %s  ← %s' % (time.time() - T0, title, (FAILS or [''])[0][:70]))
        T0 = time.time()
    b.close()
    print(('✅' if bit == len(MUTANTS) else '❌') + ' مثبت ملف التقويم على الصفحات الحقيقية: %d/%d طفرات تعضّ' % (bit, len(MUTANTS)))
    sys.exit(0 if bit == len(MUTANTS) else 1)
