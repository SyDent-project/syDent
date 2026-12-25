#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""24/12/2026 — حصّةُ الطبيب على الأسس الأربعة بمتصفحٍ حقيقي فوق قاعدةٍ بالذاكرة (عُدّة ../e2e/backend.py). اليومُ ثابت: 24/12/2026.
طلبُ المالك: «المفروض الانتاج يعطيني الانتاج والمقبوض يعطيني المقبوض». شهرُ مثالٍ كامل (13 جلسة · نسبة 33٪ · دُفع 7,100):
  basis   — كلُّ زرٍّ بالتقرير وبصفحة الرواتب يعطي الرقمَ نفسه · الأساسُ ينتقل من التقرير للرواتب · تطبيقُ الاقتراح وحفظُه
  carry   — مخبرٌ أكبر من حصّة الأسبوع يبقى سالباً ويُحسم بالأسبوع التالي · الاستردادُ سطرٌ على البطاقة والكشف
  advance — سلفةٌ عن أسبوعٍ لاحق لا تُقترح ثانيةً بالصفحتين · بعد الحفظ لا يبقى «المقترح» على ما دُفع · المخططةُ لا يُدفع عليها
  fail    — فشلُ قراءة المقبوض أو المستردّ يُعلَن ولا رقمَ كاذب · نقرةٌ ثانية تعيد المحاولة
  week    — «هذا الأسبوع» من السبت و«الأسبوع الماضي» سبعةُ أيامٍ قبله
  names   — أسماءُ من جلستُه أقدم من الفترة تصل قبل الرسم (نتٌّ ضعيف) · فشلُها لا يمسّ الأرقام
  slip    — الكشفُ المطبوع بأساسَي التحصيل: المقبوضُ أولاً بمجموعٍ = المستحق ثم جلساتُ الفترة · بالإنتاج كما كان
  details — تفاصيلُ التحصيل: كلُّ مبلغٍ وجلستُه (ولو أقدم من الفترة) واسمُ المريض، والمجموعُ = البطاقة
  live    — جهازٌ آخر يسجّل فيتحدّث التقريرُ لحاله بفلاتره · نافذةٌ مفتوحة تؤجّله · فشلُ قراءةٍ يُبقي المعروض · حذفُ عيادةٍ أخرى لا يحمّل ·
            تغييرُ الفترة وسطه يغلب · بعد منتصف الليل يشمل اليومَ الجديد · تبويبُ الموظفين بلا ومضة
  looks   — هاتف/حاسوب × فاتح/داكن × عربي/إنجليزي: الأزرارُ داخل نافذتها · لا تمريرَ أفقي · لا عربيةَ بالإنجليزية
--self-test: كلُّ طفرةٍ يجب أن تُسقط سيناريوها."""
import re, sys, os, json, time
try:
    from playwright.sync_api import sync_playwright
except ImportError:
    print('⏭️  playwright غير مثبت — تخطّي مثبت حصّة الطبيب'); sys.exit(0)
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, '..', 'e2e'))
from backend import *
SELF = '--self-test' in sys.argv
SHOTS = os.environ.get('DSHARE_SHOTS')
PORT = 8960 + (1 if SELF else 0)
serve(PORT)
BASE = 'http://127.0.0.1:%d/' % PORT
FAILS, N, CTXS, MUT = [], [0], [], {}
W = 6000 if SELF else 15000
class Bite(Exception): pass
def ok(tag, c, info=''):
    N[0] += 1
    if not c:
        FAILS.append(tag + (' — ' + str(info)[:300] if info != '' else ''))
        if SELF: raise Bite(tag)

SESS = [(12, 3000), (12, 2750), (12, 2750), (13, 2500), (15, 3000), (15, 500), (15, 7000), (19, 3000), (20, 2000), (21, 1500), (21, 1000), (22, 500), (24, 3000)]
PAID = [(1, 1000, 12), (0, 2000, 12), (1, 1750, 14), (2, 2250, 14), (5, 500, 15), (0, 1000, 15), (4, 3000, 15), (7, 2000, 19), (8, 2000, 20), (9, 1500, 21), (7, 1000, 21), (10, 1000, 21), (11, 500, 22), (12, 2000, 24)]
def D(n): return '2026-12-%02d' % n
def sess(i, date, cost, **kw):
    r = dict(id=i, doctor_id=UID, patient_id='P1', provider_id='B', type='حشوة كومبوزت', treatment_key='filling', cost=cost, currency='SYP', date=date, status='completed', tooth_num='16', parent_id=None, created_at=date + 'T10:00:00Z')
    r.update(kw); return r
def paid(db, i, s, amt, date, **kw):
    db.t['ledger_payments'].append(dict(id='y' + i, doctor_id=UID, patient_id='P1', amount=amt, currency='SYP', date=date, method='نقداً', created_at=date + 'T11:00:00Z'))
    ss = next((x for x in db.t['ledger_sessions'] if x['id'] == s), None)
    r = dict(id='x' + i, doctor_id=UID, patient_id='P1', payment_id='y' + i, session_id=s, provider_id=ss and ss['provider_id'], amount=amt, currency='SYP', is_unearned=ss is None, payment_date=date,
             ledger_payments=dict(date=date, created_at=date + 'T11:00:00Z'), ledger_sessions=ss and dict(status=ss['status'], date=ss['date']))
    r['ledger_payments.date'] = date   # مرشّحُ العمود المضمَّن بعُدّة الذاكرة
    r.update(kw); db.t['payment_splits'].append(r)
def lab(i, s, cost, date, **kw):
    r = dict(id=i, doctor_id=UID, patient_id='P1', provider_id='B', session_id=s, cost=cost, currency='SYP', status='sent', date_sent=date + 'T10:00:00+00:00', tooth_num='16', work_type='تاج'); r.update(kw); return r
def payout(i, amt, a, z, at):
    return dict(id=i, owner_id=UID, provider_id='B', employee_id=None, period_start=a, period_end=z, amount=amt, currency='SYP', paid_at=at + 'T12:00:00+00:00', created_at=at + 'T12:00:00+00:00', notes=None, payment_method='cash',
                cash_source='drawer', breakdown_salary=0, breakdown_share=amt, breakdown_bonus=0)
def mk(owner=True):
    db = base_db()
    db.t['clinic_doctors'].append(dict(id='B', owner_id=UID, name='رامي', is_owner=False, is_active=True, provider_type='doctor', share_percent=33, share_history=[{'from': '2000-01-01', 'pct': 33}], compensation_model='percentage',
                                       salary_currency='SYP', color='#7c3aed', created_at='2026-12-08T10:00:00Z', discount_bearer='clinic', user_id=None))
    db.t['clinic_employees'] = [dict(id='E0', owner_id=UID, name='المالك', role='owner', is_active=True), dict(id='EB', owner_id=UID, name='رامي', role='doctor', doctor_id='B', is_active=True, provider_type='doctor', compensation_model='percentage',
                                share_percent=33, monthly_salary=None, salary_currency='SYP', salary_start=None, salary_history=[], created_at='2026-12-08T10:00:00Z', sort_order=1)]
    for t in ('ledger_sessions', 'ledger_payments', 'payment_splits', 'lab_orders', 'account_adjustments', 'provider_payouts', 'staff_deductions', 'staff_leaves', 'appointments', 'inventory_items', 'inventory_movements'): db.t[t] = []
    if owner:
        db.t['ledger_sessions'] = [sess('s%d' % i, D(d), c) for i, (d, c) in enumerate(SESS)]
        for i, (s, a, d) in enumerate(PAID): paid(db, str(i), 's%d' % s, a, D(d))
        db.t['provider_payouts'] = [payout('o1', 7100, D(1), D(17), D(17))]
    return db
def new_page(b, db, url, w=1366, h=768, theme='light', lang='ar', ls=None, fail=None):
    ctx = context(b, db, w, h, theme=theme, lang=lang, extra_ls=ls); CTXS.append(ctx)
    def serve_mut(rt):
        name = rt.request.url.split('?')[0].split('/')[-1]
        if name in MUT:
            src = open(os.path.join(ROOT, name), encoding='utf-8').read(); a, r = MUT[name]
            return rt.fulfill(status=200, content_type='text/html; charset=utf-8' if name.endswith('.html') else 'application/javascript; charset=utf-8', body=src.replace(a, r))
        return rt.fallback()
    ctx.route('http://127.0.0.1:%d/**' % PORT, serve_mut)
    p = ctx.new_page(); p.set_default_timeout(W); errs = []
    if fail:
        p.fail = {'on': True}
        ctx.route('**/rest/v1/%s*' % fail, lambda rt: rt.fulfill(status=500, content_type='application/json', body='{"message":"boom","code":"XX000"}') if p.fail['on'] else rt.fallback())
    p.on('pageerror', lambda e: errs.append(str(e)[:200]))
    p.clock.set_fixed_time('2026-12-24T12:00:00Z')
    p.goto(BASE + url, wait_until='domcontentloaded')
    return ctx, p, errs
def report(b, db, frm=D(1), to=D(24), extra='', **kw):
    ctx, p, errs = new_page(b, db, 'provider-reports.html?from=%s&to=%s%s' % (frm, to, extra), **kw)
    p.wait_for_function("typeof _prLoaded!=='undefined'&&_prLoaded&&document.querySelector('#provList .prov-card')"); p.wait_for_timeout(250)
    p.evaluate("(function(){window.__t=[];var o=window.showToast;window.showToast=function(m){window.__t.push(String(m));return o&&o.apply(this,arguments);};})()")
    return ctx, p, errs
def basis(p, x):
    p.click('#basisToggle [data-basis="%s"]' % x); p.wait_for_function("(b)=>document.querySelector('#basisToggle .active').dataset.basis===b&&!_cnPending()", arg=x); p.wait_for_timeout(120)
def card(p): return re.sub(r'[\u2066-\u2069]', '', p.evaluate("[].filter.call(document.querySelectorAll('.prov-card'),function(c){return /رامي/.test(c.innerText)})[0].innerText"))
def box(p): return re.sub(r'\s+', ' ', re.sub(r'[\u2066-\u2069]', '', p.evaluate("[].filter.call(document.querySelectorAll('.prov-card'),function(c){return /رامي/.test(c.innerText)})[0].querySelector('.payout-box').innerText")))
def payform(b, db, q='', **kw):
    ctx, p, errs = new_page(b, db, 'payouts.html?action=new&provider=B&from=%s&to=%s%s' % (D(1), D(24), q), **kw)
    p.wait_for_selector('#modalOverlay.show'); p.wait_for_timeout(400); return ctx, p, errs
def hint(p): return re.sub(r'[\u2066-\u2069]', '', p.inner_text('#hintSuggest'))
def pick(p, x):
    p.click('#basisChips [data-basis="%s"]' % x); p.wait_for_function("!/⏳/.test(document.getElementById('hintSuggest').textContent)"); p.wait_for_timeout(120); return hint(p)
def num(t): m = re.search(r'([\d,]+(?:\.\d+)?)', t); return float(m.group(1).replace(',', '')) if m else None
def left_ar(p, sel):   # عربيةٌ باقية (بعد إسقاط الأسماء والعلاجات)
    return p.evaluate("""(s)=>{const out=[];document.querySelectorAll(s).forEach(r=>{const w=document.createTreeWalker(r,NodeFilter.SHOW_TEXT);while(w.nextNode()){const n=w.currentNode,e=n.parentElement;if(!e||!e.offsetParent)continue;
      const t=n.nodeValue.replace(/رامي|سامر خليل|حشوة كومبوزت|د\\. أيهم|تاج|ل\\.س/g,'');if(/[\\u0621-\\u064a]/.test(t)&&!e.closest('.prov-avatar'))out.push(n.nodeValue.trim().slice(0,90));}
      r.querySelectorAll('[placeholder]').forEach(e=>{if(e.offsetParent&&/[\\u0621-\\u064a]/.test(e.placeholder))out.push(e.placeholder)});});return out}""", sel)
def shot(p, name):
    if SHOTS: p.screenshot(path=os.path.join(SHOTS, name + '.png'))

EXP = {'production': 3625, 'net': 3625, 'collection': 0, 'collection_net': 0}
def s_basis(b):
    db = mk(); db.t['lab_orders'] = [lab('l1', 's3', 1000, D(20))]   # مخبرٌ على جلسةٍ لم يُقبض عنها شيء
    exp = dict(EXP, net=3295)
    ctx, p, errs = report(b, db); seen = {}
    for x in exp:
        basis(p, x); ok('التقرير يحفظ الأساس ' + x, p.evaluate("localStorage.getItem('sydent_pr_basis')") == x); t = box(p); seen[x] = num(t.split('=')[-1].split('مدفوع')[-1])
        ok('التقرير %s: %s' % (x, exp[x] or '5 لصالح العيادة'), (seen[x] == exp[x]) if exp[x] else (seen[x] == 5 and 'لصالح العيادة' in t), t)
        p.evaluate("openPayoutModal('B', _activeCursPR().length?'SYP':null)"); p.wait_for_timeout(120)
        v = p.input_value('#payoutAmount'); n = p.inner_text('#payoutSuggestNote')
        ok('الدفعة السريعة %s تتبع الأساس واسمُه مكتوب' % x, (float(v) if v else 0) == exp[x] and p.evaluate("basisLabelOf(basis,true)") in n, [v, n]); p.evaluate("closeModal('payoutModal')")
    ctx2, q, errs2 = payform(b, db)
    ok('الرواتب: تفتح على أساس الجهاز وتقترح', q.evaluate("document.querySelector('#basisChips .active').dataset.basis") == 'production' and num(hint(q)) == 3625, hint(q))
    for x in exp: t = pick(q, x); ok('الرواتب %s = التقرير' % x, num(t) == exp[x], t)
    ok('الأساسُ محفوظٌ للصفحتين', q.evaluate("localStorage.getItem('sydent_pr_basis')") == 'collection_net')
    pick(q, 'net'); q.click('#hintSuggest'); q.wait_for_timeout(100)
    ok('الرواتب: الضغطُ يملأ المبلغ والنسبة', q.input_value('#fldAmount') == '3295' and q.input_value('#fldShare') == '3295', [q.input_value('#fldAmount'), q.input_value('#fldShare')])
    n = len(db.writes); q.click('#modalOverlay .btn.primary'); q.wait_for_timeout(500)
    w = [x for x in db.writes[n:] if x[0] == 'provider_payouts']
    ok('الرواتب: دفعةٌ واحدة بحصّتها', len(w) == 1 and w[0][2]['amount'] == 3295 and w[0][2]['breakdown_share'] == 3295 and w[0][2]['provider_id'] == 'B', w)
    # الانتقال من التقرير
    basis(p, 'collection'); p.evaluate("openPayoutModal('B','SYP')"); p.wait_for_timeout(100); p.click('text=الصفحة الكاملة'); p.wait_for_url('**/payouts.html*'); p.wait_for_function("typeof doctors!=='undefined'&&doctors.length>0"); p.wait_for_timeout(300)
    p.evaluate("openModal('B')"); p.wait_for_timeout(500)
    ok('الأساسُ ينتقل من التقرير لصفحة الرواتب', p.evaluate("document.querySelector('#basisChips .active').dataset.basis") == 'collection', p.url)
    p.evaluate("(function(){var s=document.getElementById('fldProvider');s.value='';onProviderChange()})()"); ok('بلا طبيب: لا أزرارَ أساس', not p.is_visible('#basisField'))
    ok('صفرُ خطأ JS', not errs and not errs2, (errs + errs2)[:3])

def s_carry(b):
    db = mk(False); db.t['ledger_sessions'] = [sess('a', D(5), 1000), sess('c', D(14), 5000)]; db.t['lab_orders'] = [lab('l', 'a', 3000, D(6))]
    ctx, p, errs = report(b, db, D(5), D(11)); basis(p, 'net'); t = card(p)
    ok('أسبوعُ المخبر الكبير: −660 مُعلَن', '− 660' in t and 'يُحسم من رصيده' in t and 'لصالح العيادة' in box(p) and num(box(p).split('مدفوع')[-1]) == 660, t)
    ctx, p, errs2 = report(b, db, D(12), D(18), ls={'sydent_pr_basis': 'net'}); t = box(p)
    ok('الأسبوعُ التالي: 1,650 − 660 = 990', num(t.split('مدفوع')[-1]) == 990, t)
    db = mk(False); db.t['ledger_sessions'] = [sess('a', D(20), 1000)]; paid(db, '1', 'a', 1000, D(20))
    db.t['account_adjustments'] = [dict(id='r1', doctor_id=UID, patient_id='P1', kind='refund', amount=400, currency='SYP', date=D(22), session_id=None, provider_id=None, bearer=None, created_at=D(22) + 'T10:00:00Z')]
    ctx, p, errs3 = report(b, db, D(19)); basis(p, 'collection'); t = card(p)
    ok('الاسترداد: سطرٌ على البطاقة و(1,000 − 400) × 33%', 'مبالغ أُعيدت للمرضى' in t and num(box(p).split('مدفوع')[-1]) == 198, t)
    p.evaluate("openLedger('B','SYP')"); p.wait_for_timeout(200); t = p.inner_text('#ledgerBody')
    ok('الاسترداد: سطرٌ بالكشف', 'مبلغ أُعيد للمريض' in t and '132' in t and 'تسوية' not in t, t[-400:])
    ctx, q, errs4 = payform(b, db); t = pick(q, 'collection'); ok('الاسترداد: وصفحةُ الرواتب', num(t) == 198, t)
    ok('صفرُ خطأ JS (carry)', not (errs + errs2 + errs3 + errs4), (errs + errs2 + errs3 + errs4)[:3])

def s_advance(b):
    db = mk(); db.t['provider_payouts'].append(payout('o2', 3625, D(26), D(31), D(24)))
    ctx, p, errs = report(b, db, D(19)); p.evaluate("openPayoutModal('B','SYP')"); p.wait_for_timeout(200)
    ok('سلفة: لا مقترحَ ثانٍ ويُقال لماذا', p.input_value('#payoutAmount') == '' and 'فترة لاحقة' in p.inner_text('#payoutSuggestNote'), [p.input_value('#payoutAmount'), p.inner_text('#payoutSuggestNote')])
    ctx, q, errs2 = payform(b, db); t = hint(q); ok('سلفة: وصفحةُ الرواتب', num(t) == 0 and 'فترة لاحقة' in t, t)
    # فترةٌ منتهية قديمة غير مدفوعة، والدفعةُ اللاحقة عن شغلها هي
    db = mk(False); db.t['ledger_sessions'] = [sess('a', D(5), 1000), sess('c', D(20), 1000)]; db.t['provider_payouts'] = [payout('o', 330, D(19), D(24), D(24))]
    ctx, p, errs3 = report(b, db, D(1), D(10)); p.evaluate("openPayoutModal('B','SYP')")
    try: p.wait_for_function("document.getElementById('payoutAmount').value!==''")
    except Exception: pass
    ok('فترةٌ قديمة لم تُدفع: مقترحُها باقٍ', p.input_value('#payoutAmount') == '330', [p.input_value('#payoutAmount'), p.get_attribute('#payoutAmount', 'placeholder')])
    # 25/12/2026: باقي أسبوعٍ قديم دُفع مع الذي بعده، ثم شغلٌ جديد لم يُدفع ⇒ لا يعود — والأسبوعُ الذي لم يُدفع يبقى مقترحاً وبعد حفظه 0 لا «تعذّر»
    def old():
        db = mk(False); db.t['ledger_sessions'] = [sess('a', D(2), 1000), sess('b', D(10), 2000), sess('c', D(20), 9000)]; return db
    for amt, want in ((990, 0), (660, 330)):
        for w, h, th, lg in ([(390, 844, 'dark', 'ar'), (390, 844, 'light', 'en'), (1366, 768, 'dark', 'en'), (1366, 768, 'light', 'ar')] if not SELF else [(1366, 768, 'light', 'ar')]):
            db = old(); db.t['provider_payouts'] = [payout('o', amt, D(8), D(14), D(14))]; ctx, p, e = report(b, db, D(1), D(7), w=w, h=h, theme=th, lang=lg); p.evaluate("openPayoutModal('B','SYP')")
            try: p.wait_for_function("!/جارٍ|Working|Calculating/.test(document.getElementById('payoutAmount').placeholder)", timeout=8000)
            except Exception: pass
            p.wait_for_timeout(250); v = p.input_value('#payoutAmount'); n = p.inner_text('#payoutSuggestNote'); tag = 'أسبوعٌ قديم (دُفع بعده %d) %d/%s/%s: ' % (amt, w, th, lg)
            ok(tag + ('لا يُقترح ثانيةً ويُقال كم حُسم' if not want else 'باقيه مقترح'), (v == '' and '330' in n) if not want else v == '330', [v, n])
            ok(tag + 'السطرُ داخل النافذة بلا تمرير', p.evaluate("(function(){var a=document.getElementById('payoutSuggestNote').getBoundingClientRect();return a.left>=0&&a.right<=innerWidth+1&&document.documentElement.scrollWidth<=innerWidth+1})()"))
            if lg == 'en': ok(tag + 'لا عربية', left_ar(p, '#payoutSuggestNote') == [], left_ar(p, '#payoutSuggestNote'))
            if want:
                k = len(db.writes); p.locator('#payoutModal .btn-primary').click()
                try: p.wait_for_function("/(^|\\D)0(\\D|$)/.test(document.getElementById('payoutAmount').placeholder)", timeout=8000)
                except Exception: pass
                p.wait_for_timeout(200); x = [y for y in db.writes[k:] if y[0] == 'provider_payouts']
                ok(tag + 'بعد الحفظ: دفعةٌ واحدة، الحقلُ فارغ والمقترحُ 0 لا «تعذّر»', len(x) == 1 and x[0][2]['amount'] == 330 and p.input_value('#payoutAmount') == '' and num(p.get_attribute('#payoutAmount', 'placeholder')) == 0 and '⚠️' not in p.inner_text('#payoutSuggestNote'), [x, p.get_attribute('#payoutAmount', 'placeholder'), p.inner_text('#payoutSuggestNote')])
            ok(tag + 'صفرُ خطأ JS', not e, e[:3])
    # بعد الحفظ
    db = mk(); ctx, p, errs4 = report(b, db); p.evaluate("openPayoutModal('B','SYP')"); p.wait_for_timeout(150); n = len(db.writes); p.click('#payoutModal .btn-primary'); p.wait_for_timeout(500)
    w = [x for x in db.writes[n:] if x[0] == 'provider_payouts']
    ok('بعد الحفظ: دفعةٌ واحدة والحقلُ فارغ والمقترحُ صار 0', len(w) == 1 and w[0][2]['amount'] == 3625 and p.input_value('#payoutAmount') == '' and num(p.get_attribute('#payoutAmount', 'placeholder')) == 0, [w, p.get_attribute('#payoutAmount', 'placeholder')])
    # المخططة
    db = mk(False); db.t['ledger_sessions'] = [sess('a', D(20), 1000), sess('c', D(21), 9000, status='planned')]
    ctx, p, errs5 = report(b, db, D(19), extra='&status=completed_planned'); p.evaluate("openPayoutModal('B','SYP')"); p.wait_for_timeout(200)
    ok('المخططةُ بالعرض لا بالمقترح', num(box(p).split('مدفوع')[-1]) == 3300 and p.input_value('#payoutAmount') == '330' and 'المخططة' in p.inner_text('#payoutSuggestNote'), [box(p), p.input_value('#payoutAmount')])
    ok('صفرُ خطأ JS (advance)', not (errs + errs2 + errs3 + errs4 + errs5), (errs + errs2 + errs3 + errs4 + errs5)[:3])

def s_fail(b):
    ctx, p, errs = payform(b, mk(), fail='payment_splits'); t = pick(p, 'collection')
    ok('فشلُ المقبوض: يُعلَن ولا رقم', 'تعذّر' in t and p.evaluate("document.getElementById('hintSuggest').dataset.amount") == '0', t)
    p.fail['on'] = False; t = pick(p, 'collection'); ok('نقرةٌ ثانية تعيد المحاولة', num(t) == 0 and 'تعذّر' not in t, t)
    db = mk(); ctx, p, errs2 = new_page(b, db, 'provider-reports.html?from=%s&to=%s' % (D(1), D(24)), fail='account_adjustments')
    p.wait_for_function("typeof _prLoaded!=='undefined'&&_prLoaded"); p.wait_for_timeout(200)
    t = p.evaluate("document.body.innerText"); ok('فشلُ المستردّ: يُعلَن والتقريرُ يُرسم بالفترة وحدها', '10,725' in box(p) and 'تعذّر' in t, [box(p), [l for l in t.split('\n') if 'تعذّر' in l]])
    ok('صفرُ خطأ JS (fail)', not (errs + errs2), (errs + errs2)[:3])

def s_week(b):
    ctx, p, errs = report(b, mk(), D(24), D(24)); t = p.inner_text('#presetRow'); ok('زرُّ «الأسبوع الماضي» بعد «هذا الأسبوع»', 'هذا الأسبوع' in t and 0 < t.find('هذا الأسبوع') < t.find('الأسبوع الماضي'), t)
    rng = lambda: [p.evaluate("fromDate.value"), p.evaluate("toDate.value")]
    for k, r, v in (('this_week', [D(19), D(24)], 3630), ('last_week', [D(12), D(18)], 7095)):
        p.click('[data-preset="%s"]' % k); p.wait_for_function("(v)=>sessions.length&&sessions.every(function(s){return s.date>=v[0]&&s.date<=v[1]})&&document.querySelector('.prov-card')", arg=r); p.wait_for_timeout(200)
        ok(k + ': الفترة', rng() == r, rng()); ok(k + ': حصّةُ الأسبوع كاملة', p.evaluate("computePayout(doctors.find(function(d){return d.id==='B'}),computeProviderStats('B'))") == v, card(p))
    ok('صفرُ خطأ JS (week)', not errs, errs[:3])

def det(p): p.evaluate("showDetails('B','SYP')"); p.wait_for_timeout(150); return re.sub(r'[\u2066-\u2069]', '', p.inner_text('#detailsBody')), p.evaluate("[].map.call(document.querySelectorAll('#detailsBody tbody tr'),function(r){return r.innerText.replace(/[\u2066-\u2069]/g,'').replace(/\\s+/g,' ')})")
def dmk():
    db = mk(False); db.t['patients'].append(dict(db.t['patients'][0], id='P9', name='هناء القديمة'))
    db.t['ledger_sessions'] = [sess('a', D(5), 4000, patient_id='P9', type='تلبيس زيركون', tooth_num='26'), sess('c', D(20), 1000), sess('n', D(21), 9000)]
    paid(db, '1', 'a', 3000, D(22)); db.t['ledger_payments'][-1]['patient_id'] = 'P9'; db.t['payment_splits'][-1]['patient_id'] = 'P9'
    paid(db, '2', 'c', 1000, D(20)); db.t['lab_orders'] = [lab('l', 'a', 1200, D(6), patient_id='P9'), lab('m', None, 200, D(23))]
    db.t['account_adjustments'] = [dict(id='r1', doctor_id=UID, patient_id='P1', kind='refund', amount=400, currency='SYP', date=D(22), session_id=None, provider_id=None, bearer=None, created_at=D(22) + 'T10:00:00Z')]
    return db
def s_details(b):
    ctx, p, errs = report(b, dmk(), D(19)); basis(p, 'collection'); p.wait_for_function("patientNames.P9"); t, r = det(p)
    ok('تفاصيلُ التحصيل: العنوانُ والملاحظةُ الخاطئة راحت', 'المقبوض' in p.inner_text('#detailsTitle') and 'لا يمكن' not in t, t)
    ok('جلسةٌ أقدم من الفترة: اسمُ المريض والعلاجُ وتاريخُها', any('هناء القديمة' in x and 'تلبيس زيركون' in x and '26' in x and '3,000' in x and '990' in x and 'جلسة' in x and '5/12/2026' in x for x in r), r)
    ok('جلسةٌ لم يُقبض عنها شيء لا تظهر', '9,000' not in t, t); ok('المستردُّ سطرٌ سالب', any('مبلغ أُعيد للمريض' in x and '− 400' in x and '− 132' in x for x in r), r)
    ok('المجموعُ = البطاقة: 3,600 × 33% = 1,188', '3,600' in r[-1] and '1,188' in r[-1] and '1,188' in card(p), [r[-1], card(p)]); shot(p, 'details-coll'); p.evaluate("closeModal('detailsModal')")
    basis(p, 'collection_net'); t, r = det(p)
    ok('بعد المخبر: ما راح للمخبر على سطره', any('3,000' in x and '1,200' in x and '594' in x for x in r) and any('خصم مخبر' in x and '− 66' in x for x in r), r)
    ok('بعد المخبر: المجموعُ = البطاقة: 2,200 × 33% = 726', '1,400' in r[-1] and '726' in r[-1] and '726' in card(p), [r[-1], card(p)]); shot(p, 'details-net'); p.evaluate("closeModal('detailsModal')")
    basis(p, 'production'); t, r = det(p); ok('الإنتاج: جلساتُ الفترة كما كانت', len(r) == 2 and '9,000' in t and '2,970' in t and 'هناء' not in t, r); p.evaluate("closeModal('detailsModal')")
    db = mk(False); db.t['ledger_sessions'] = [sess('n', D(21), 9000)]; ctx, p, e2 = report(b, db, D(19)); basis(p, 'collection'); t, r = det(p); ok('لا مقبوض: يُقال ذلك', 'لم يُقبض شيء' in t, t)
    for w, l in ((390, 'en'), (1366, 'en'), (390, 'ar')):
        ctx, p, e3 = report(b, dmk(), D(19), w=w, h=800, lang=l, theme='dark' if l == 'ar' else 'light'); basis(p, 'collection_net'); p.wait_for_function("patientNames.P9"); det(p)
        if l == 'en':
            bad = [x for x in left_ar(p, '#detailsModal') if x not in ('هناء القديمة', 'تلبيس زيركون')]; ok('%d·en: لا عربيةَ بالتفاصيل' % w, bad == [], bad)
            ok('%d·en: زرُّ الأسبوع الماضي مترجم' % w, left_ar(p, '#presetRow') == [], left_ar(p, '#presetRow'))
        ok('%d·%s: أرقامُ التفاصيل كلُّها داخل النافذة بلا تمرير' % (w, l), p.evaluate("(function(){var b=document.getElementById('detailsBody');return b.scrollWidth<=b.clientWidth+1})()"))
        ok('%d·%s: لا تمريرَ أفقي للصفحة' % (w, l), p.evaluate("document.documentElement.scrollWidth<=innerWidth+1")); shot(p, 'details-%d-%s' % (w, l)); e2 += e3
    ok('صفرُ خطأ JS (details)', not (errs + e2), (errs + e2)[:3])

SLIP = "(function(){var h='',o=window.open;window.open=function(){return{document:{write:function(x){h+=x},close:function(){}},focus:function(){},print:function(){}}};try{printSlip('B','SYP')}finally{window.open=o}return h})()"
def s_slip(b):
    ctx, p, errs = report(b, dmk(), D(19)); plain = lambda h: re.sub(r'\s+', ' ', re.sub(r'[\u2066-\u2069]', '', re.sub('<[^>]+>', ' ', h)))
    for x, due, last in (('collection', '1,188', ('3,600', '1,188')), ('collection_net', '726', ('3,600', '1,400', '726'))):
        basis(p, x); p.wait_for_function("patientNames.P9"); h = p.evaluate(SLIP); t = plain(h); i, j = t.find('المقبوض ونصيب الطبيب'), t.find('تفاصيل الجلسات')
        ok('كشف %s: المقبوضُ أولاً ثم الجلسات' % x, 0 < i < j and 'كشف مقبوض طبيب' in t and 'المخبر' not in t[j:], t[:200] + t[j:]); c = t[i:j]
        ok('كشف %s: جلسةٌ أقدم باسمها وتاريخها والمستردّ' % x, 'هناء القديمة' in c and 'تلبيس زيركون' in c and 'جلسة 5/12/2026' in c and 'مبلغ أُعيد للمريض' in c, c)
        tot = c[c.rfind('المجموع'):]; ok('كشف %s: المجموعُ = المستحق' % x, all(v in tot for v in last) and due in t[:i], [tot, t[:i][-200:]])
        s = h[h.find('المقبوض ونصيب الطبيب'):h.find('تفاصيل الجلسات')]; ok('كشف %s: بلا متغيّرات ثيم ولا ترويسةٍ مكررة' % x, 'var(--' not in s and s.count('style="') and not re.search(r'<t[dh][^>]*style="[^>]*style="', s), s[:300])
        if SHOTS: q = ctx.new_page(); q.set_viewport_size(dict(width=820, height=1000)); q.set_content(h.replace('href="/', 'href="' + BASE)); q.wait_for_timeout(400); q.screenshot(path=os.path.join(SHOTS, 'slip-%s.png' % x), full_page=True); q.close()
    basis(p, 'production'); t = plain(p.evaluate(SLIP)); ok('كشف الإنتاج كما كان', 'كشف إنتاج طبيب' in t and 'المقبوض ونصيب' not in t and '9,000' in t, t[:200])
    db = mk(False); db.t['ledger_sessions'] = [sess('n', D(21), 9000)]; ctx, p, e2 = report(b, db, D(19)); basis(p, 'collection'); t = plain(p.evaluate(SLIP)); ok('كشفٌ بلا مقبوض: يُقال ذلك', 'لم يُقبض شيء' in t and '9,000' in t, t)
    ok('صفرُ خطأ JS (slip)', not (errs + e2), (errs + e2)[:3])

def s_names(b):   # نتٌّ ضعيف: طلبُ أسماء ما قبل الفترة محجوز
    late = lambda u: 'P9' in u and 'P1' not in u
    def opened(on):
        ctx = context(b, dmk(), 1366, 768, extra_ls={'sydent_pr_basis': 'collection'}); CTXS.append(ctx); errs = []
        def serve_mut(rt):
            name = rt.request.url.split('?')[0].split('/')[-1]
            if name in MUT: a, r = MUT[name]; return rt.fulfill(status=200, content_type='text/html; charset=utf-8', body=open(os.path.join(ROOT, name), encoding='utf-8').read().replace(a, r))
            return rt.fallback()
        ctx.route('http://127.0.0.1:%d/**' % PORT, serve_mut); ctx.route('**/rest/v1/patients*', lambda rt: on(rt) if late(rt.request.url) else rt.fallback())
        p = ctx.new_page(); p.set_default_timeout(W); p.on('pageerror', lambda e: errs.append(str(e)[:200])); p.clock.set_fixed_time('2026-12-24T12:00:00Z')
        p.goto(BASE + 'provider-reports.html?from=%s&to=%s' % (D(19), D(24)), wait_until='domcontentloaded'); return p, errs
    drawn = "typeof _prLoaded!=='undefined'&&_prLoaded&&!!document.querySelector('#provList .prov-card')"
    hold = []; p, errs = opened(hold.append); t0 = time.time()
    while not hold and time.time() - t0 < W / 1000: p.wait_for_timeout(100)
    p.wait_for_timeout(700); ok('أسماءٌ متأخرة: لا يُرسم تقريرٌ بأسماءٍ ناقصة', len(hold) == 1 and not p.evaluate(drawn), len(hold))
    for r in hold: r.fallback()
    p.wait_for_function(drawn); ok('أسماءٌ متأخرة: كاملةٌ من أول فتحةٍ وبالكشف', 'هناء القديمة' in det(p)[0] and 'هناء القديمة' in p.evaluate(SLIP))
    p, e2 = opened(lambda rt: rt.fulfill(status=500, content_type='application/json', body='{"message":"boom","code":"XX000"}')); p.wait_for_function(drawn); r = det(p)[1]
    ok('فشلُ الأسماء: التقريرُ يُرسم وأرقامُه كاملة', '3,600' in r[-1] and '1,188' in r[-1], r[-1]); ok('صفرُ خطأ JS (names)', not (errs + e2), (errs + e2)[:3])

FIRE = "(a)=>{var w=SyLive._watchers().filter(function(x){return x.name==='provider-reports'})[0],row=a[2];w.chan.bindings.postgres_changes.filter(function(b){return b.filter.table===a[0]&&b.filter.event===a[1]}).forEach(function(b){b.callback({eventType:a[1],new:row,old:row})});return w.runs}"
def fire(p, t, ev='INSERT', id='zz'): return p.evaluate(FIRE, [t, ev, {'id': id}])
def runs(p): return p.evaluate("SyLive._watchers().filter(function(x){return x.name==='provider-reports'})[0].runs")
def s_live(b):
    db = mk(); ctx, p, errs = report(b, db, D(19)); toasts = lambda: p.evaluate("window.__t.length")
    def settle(n): p.wait_for_function("(n)=>SyLive._watchers().filter(function(x){return x.name==='provider-reports'})[0].runs>n", arg=n); p.wait_for_timeout(150)
    due = lambda: p.evaluate("computePayout(doctors.find(function(d){return d.id==='B'}),computeProviderStats('B'))")
    p.select_option('#providerFilter', 'B'); p.wait_for_timeout(300); basis(p, 'collection_net'); a = due(); n = runs(p)
    db.t['ledger_sessions'].append(sess('z1', D(24), 4000)); paid(db, 'z1', 'z1', 4000, D(24)); fire(p, 'ledger_payments'); settle(n)
    ok('لحظي: المقبوضُ الجديد ظهر لحاله', abs(due() - a - 1320) < 0.01, [a, due()])
    ok('لحظي: الفلاترُ والأساسُ كما هي وبلا رسالة', p.input_value('#providerFilter') == 'B' and p.evaluate("fromDate.value") == D(19) and p.evaluate("basis") == 'collection_net' and toasts() == 0 and p.evaluate("document.querySelectorAll('.prov-card').length") == 1, toasts())
    n = runs(p); a = due(); shown = p.inner_text('#provList'); det(p); db.t['lab_orders'].append(lab('lz', None, 1000, D(24))); fire(p, 'lab_orders'); p.wait_for_timeout(2200)
    ok('لحظي: نافذةٌ مفتوحة تؤجّله', runs(p) == n and due() == a); p.evaluate("closeModal('detailsModal')"); settle(n); ok('لحظي: ويُطبَّق بعد إغلاقها', abs(due() - a + 330) < 0.01, [a, due()])
    # فشلُ قراءةٍ واحدة — كلُّ جدولٍ وحده
    for tb in ('ledger_sessions', 'ledger_payments', 'payment_splits', 'lab_orders', 'provider_payouts', 'account_adjustments', 'clinic_doctors', 'clinic_employees', 'patients'):
        h = lambda rt: rt.fulfill(status=500, content_type='application/json', body='{"message":"boom","code":"XX000"}'); ctx.route('**/rest/v1/%s*' % tb, h)
        html = p.inner_html('#provList'); n = runs(p); db.t['ledger_sessions'].append(sess('f' + tb, D(24), 100)); fire(p, 'ledger_sessions'); settle(n)
        ok('لحظي: فشلُ %s يُبقي المعروض بلا رسالة' % tb, p.inner_html('#provList') == html and toasts() == 0 and p.evaluate("!sessions.some(function(s){return s.id==='f%s'})" % tb), toasts()); ctx.unroute('**/rest/v1/%s*' % tb, h)
    n = runs(p); fire(p, 'ledger_sessions'); settle(n); ok('لحظي: واللحاقُ التالي يكمله', p.evaluate("sessions.filter(function(s){return s.id[0]==='f'}).length") == 9)
    # الحذف
    n = runs(p)
    for tb in ('ledger_sessions', 'ledger_payments', 'payment_splits', 'lab_orders', 'account_adjustments', 'provider_payouts', 'clinic_doctors', 'clinic_employees', 'staff_deductions'): fire(p, tb, 'DELETE', 'other-clinic')
    p.wait_for_timeout(1800); ok('لحظي: حذفُ عيادةٍ أخرى لا يحمّل شيئاً', runs(p) == n)
    db.t['provider_payouts'] = []; fire(p, 'provider_payouts', 'DELETE', 'o1'); settle(n); ok('لحظي: حذفُ دفعةٍ له يظهر', p.evaluate("payouts.length") == 0)
    # تغييرُ الفترة وسط التحديث
    n = runs(p); hold = []; h = lambda rt: hold.append(rt); ctx.route('**/rest/v1/lab_orders*', h); fire(p, 'lab_orders'); t0 = time.time()
    while not hold and time.time() - t0 < 8: p.wait_for_timeout(100)
    ctx.unroute('**/rest/v1/lab_orders*', h); p.evaluate("document.getElementById('fromDate').value='%s';document.getElementById('toDate').value='%s';onFilterChange()" % (D(12), D(18)))
    p.wait_for_function("sessions.length&&sessions.every(function(s){return s.date<='%s'})" % D(18)); w = p.inner_text('#provList')
    for r in hold: r.fulfill(status=200, content_type='application/json', body='[]')
    settle(n); ok('لحظي: الفترةُ التي اخترتَها وسطه هي الباقية', p.inner_text('#provList') == w and p.evaluate("sessions.every(function(s){return s.date<='%s'})" % D(18)) and p.evaluate("toDate.value") == D(18))
    # بعد منتصف الليل
    p.click('[data-preset="this_week"]'); p.wait_for_function("sessions.some(function(s){return s.date==='%s'})" % D(24)); p.wait_for_timeout(300); p.clock.set_fixed_time('2026-12-25T09:00:00Z'); n = runs(p)
    db.t['ledger_sessions'].append(sess('nx', D(25), 700)); fire(p, 'ledger_sessions'); settle(n); ok('لحظي: اليومُ الجديد داخل «هذا الأسبوع»', p.evaluate("toDate.value") == D(25) and p.evaluate("sessions.some(function(s){return s.id==='nx'})"), p.evaluate("toDate.value"))
    # تبويبُ الموظفين
    p.evaluate("setRptTab('staff')"); p.wait_for_function("SyRptStaff._s.data&&!SyRptStaff._s.data.loading"); p.evaluate("window.__f=0;new MutationObserver(function(){if(/جارٍ التحميل/.test(document.getElementById('staffHost').innerText))window.__f++}).observe(document.getElementById('staffHost'),{childList:true,subtree:true})")
    n = runs(p); db.t['staff_deductions'] = [dict(id='sd', owner_id=UID, employee_id='EB', date=D(24), amount=50, currency='SYP', days=None, reason='other', note='', created_by=None, created_at=D(24) + 'T10:00:00Z')]; fire(p, 'staff_deductions'); settle(n)
    ok('لحظي: تبويبُ الموظفين يتحدّث بلا ومضة', p.evaluate("SyRptStaff._s.data.deds.length") == 1 and p.evaluate("window.__f") == 0, p.evaluate("window.__f"))
    p.evaluate("setRptTab('new')"); p.wait_for_function("_newData&&!_newData.loading"); p.evaluate("window.__f=0;new MutationObserver(function(){if(/جارٍ التحميل/.test(document.getElementById('newHost').innerText))window.__f++}).observe(document.getElementById('newHost'),{childList:true,subtree:true})")
    n = runs(p); fire(p, 'ledger_sessions'); settle(n); p.wait_for_timeout(300); ok('لحظي: وتبويبُ المرضى الجدد بلا ومضة', p.evaluate("window.__f") == 0 and p.evaluate("!!_newData&&!_newData.loading"))
    ok('صفرُ خطأ JS (live)', not errs, errs[:3])

INSIDE = "(function(sel,box){var bad=[];document.querySelectorAll(sel).forEach(function(e){if(!e.offsetParent)return;var r=e.getBoundingClientRect(),k=e.closest(box).getBoundingClientRect();if(r.left<k.left-1||r.right>k.right+1||e.scrollWidth>e.clientWidth+1)bad.push(e.textContent.trim().slice(0,30))});return bad})"
def looks(b, w, h, theme, lang):
    tag = '%d·%s·%s: ' % (w, theme, lang)
    db = mk(); db.t['lab_orders'] = [lab('l1', 's8', 9000, D(20))]; db.t['provider_payouts'].append(payout('o2', 100, D(26), D(31), D(24)))
    db.t['account_adjustments'] = [dict(id='r1', doctor_id=UID, patient_id='P1', kind='refund', amount=400, currency='SYP', date=D(22), session_id=None, provider_id=None, bearer=None, created_at=D(22) + 'T10:00:00Z')]
    ctx, p, errs = report(b, db, D(19), w=w, h=h, theme=theme, lang=lang); nm = '%d-%s-%s' % (w, theme, lang)
    for x in ('net', 'collection_net'):
        basis(p, x)
        ok(tag + x + ': لا تمريرَ أفقي وأزرارُ البطاقة داخلها', p.evaluate("document.documentElement.scrollWidth<=innerWidth+1") and p.evaluate(INSIDE + "('.prov-card .sy-act','.prov-card')") == [])
        if lang == 'en': ok(tag + x + ': لا عربيةَ بالبطاقة', left_ar(p, '#provList') == [], left_ar(p, '#provList'))
    basis(p, 'net'); p.evaluate("[].filter.call(document.querySelectorAll('.prov-card'),function(c){return /رامي/.test(c.innerText)})[0].scrollIntoView()"); p.wait_for_timeout(150); shot(p, 'card-' + nm)
    basis(p, 'collection'); p.evaluate("openLedger('B','SYP')"); p.wait_for_timeout(250)
    if lang == 'en': ok(tag + 'لا عربيةَ بالكشف', left_ar(p, '#ledgerModal') == [], left_ar(p, '#ledgerModal'))
    p.evaluate("closeModal('ledgerModal'); openPayoutModal('B','SYP')"); p.wait_for_timeout(250); shot(p, 'quick-' + nm)
    if lang == 'en': ok(tag + 'لا عربيةَ بالدفعة السريعة', left_ar(p, '#payoutModal') == [], left_ar(p, '#payoutModal'))
    ctx, q, errs2 = payform(b, db, w=w, h=h, theme=theme, lang=lang)
    for x in ('net', 'collection', 'collection_net', 'production'):
        pick(q, x)
        if lang == 'en': ok(tag + x + ': لا عربيةَ بنافذة الرواتب', left_ar(q, '#modalOverlay .modal-body') == [], left_ar(q, '#modalOverlay .modal-body'))
    ok(tag + 'أزرارُ الأساس داخل النافذة بلا قصّ', q.evaluate(INSIDE + "('#basisChips button','.modal')") == [] and q.evaluate("document.documentElement.scrollWidth<=innerWidth+1"), q.evaluate(INSIDE + "('#basisChips button','.modal')"))
    ok(tag + 'زرُّ الحفظ داخل الشاشة', q.evaluate("(function(){var r=document.querySelector('#modalOverlay .btn.primary').getBoundingClientRect();return r.bottom<=innerHeight+1&&r.left>=-1&&r.right<=innerWidth+1})()"))
    q.evaluate("document.getElementById('basisField').scrollIntoView({block:'start'})"); q.wait_for_timeout(150); shot(q, 'pay-' + nm)
    ok(tag + 'صفرُ خطأ JS', not (errs + errs2), (errs + errs2)[:3])
def s_looks(b):
    for w, h, t, l in ([(390, 844, 'dark', 'ar'), (390, 844, 'light', 'en'), (1366, 768, 'light', 'ar'), (1366, 768, 'dark', 'en')] if not SELF else [(390, 844, 'light', 'en')]): looks(b, w, h, t, l)

SCEN = {'basis': s_basis, 'carry': s_carry, 'advance': s_advance, 'fail': s_fail, 'week': s_week, 'details': s_details, 'slip': s_slip, 'names': s_names, 'live': s_live, 'looks': s_looks}
DS, PR, PY, EN = 'doctor-share.js', 'provider-reports.html', 'payouts.html', 'i18n-en.js'
MUTANTS = [
    ('الأسبوعُ من الأحد', 'week', PR, "- (n.getDay() + 1) % 7 -", "- n.getDay() -"),
    ('التفاصيلُ على جلسات الفترة وحدها', 'details', PR, "  if (window.SyDoctorShare.isCash(basis)) { _showCollectedDetails(d, stats); return; }\n", ""),
    ('بلا أسماء ما قبل الفترة', 'names', PR, "  var _names = _addPatientNames(L.patientNames, [L.payments, L.labOrders, L.provRefunds, L.provAdjs]);\n", "  var _names = true;\n"),
    ('الأسماءُ بعد الرسم', 'names', PR, "  if (!(await _names)) fail();\n", ""),
    ('فشلُ الأسماء يُسقط التقرير', 'names', PR, "console.warn('more patient names:', e); return false;", "throw e;"),
    ('مجموعُ التفاصيل بلا المستردّ', 'details', PR, "if (r.kind === 'refund') return line(", "if (r.kind === 'refund') return ''; if (0) return line("),
    ('الكشفُ بلا المقبوض', 'slip', PR, "    + collected\n", ""),
    ('الكشفُ بألوان الشاشة', 'slip', PR, "_collectedTableHtml(d, stats, true)", "_collectedTableHtml(d, stats, false)"),
    ('لا تحديثَ لحظي', 'live', PR, "  if (window.SyLive) window.SyLive.watch({ name: 'provider-reports'", "  if (window.SyLive) window.SyLive.watch({ name: 'provider-reports', hold: false"),
    ('فشلٌ لحظي يمسح المعروض', 'live', PR, "=== false || liveBad) return false; }", "=== false) return false; }"),
    ('قائمةُ الأطباء تفشل بصمت', 'live', PR, "      return !!docs && !!accs;\n", "      docs = docs || []; accs = accs || {}; return true;\n"),
    ('تحميلٌ قديم يغلب الفترةَ الجديدة', 'live', PR, "  if (myN < _prDoneN || myKey !== _prWinKey()) return false;", "  if (false) return false;"),
    ('كلُّ حذفٍ يحمّل', 'live', PR, "uid: currentUser.id, knows: _prKnows,", "uid: currentUser.id, knows: function(){ return true; },"),
    ('اليومُ الجديد يسقط', 'live', PR, "  if (r) { fEl.value = r.from; tEl.value = r.to; }\n", ""),
    ('تبويبُ الموظفين يومض', 'live', 'rpt-staff.js', "    if (!quiet) S.data = d;\n", "    S.data = d; if (quiet) draw();\n"),
    ('التبويباتُ تومض', 'live', PR, "  _prQuiet = !!live;", "  _prQuiet = false;"),
    ('الرواتبُ على الإنتاج دائماً', 'basis', PY, "var bs = typeof payBasis === 'string' ? payBasis : 'production';", "var bs = 'production';"),
    ('الأساسُ لا يُحفظ بالتقرير', 'basis', PR, "  window.SyDoctorShare.save(b);", "  "),
    ('أزرارُ الأساس لا تظهر', 'basis', PY, "$('basisField').style.display = _sharesProduction(provider) ? '' : 'none';", "$('basisField').style.display = 'none';"),
    ('أسبوعٌ سالبٌ يضيع', 'carry', PR, "return provider.is_owner ? Math.max(0, v) : v;", "return Math.max(0, v);"),
    ('الاستردادُ لا يصل النافذة', 'carry', PR, "  L.provRefunds = _refundsIn(from, to, _refTakes);\n", "  L.provRefunds = [];\n"),
    ('سلفةٌ تُقترح ثانيةً بالتقرير', 'advance', PR, "    if (r.later > 0.004) {", "    if (false) {"),
    ('الشغلُ الجديد يعيد المدفوع', 'advance', PR, "withCtx(_ctxUpTo(laterCtx, p.end), _renderCur", "withCtx(laterCtx, _renderCur"),
    ('«تعذّر» بعد حفظ فترةٍ قديمة', 'advance', PR, "if (sg.pending) _suggestWithLater(d, to, _renderCur, true);", "if (sg.pending) _fillSuggested({ failed: true });"),
    ('ما كسبه بعدها لا يُجلب', 'advance', PR, "  if (sg.pending) _suggestWithLater(d, to, _renderCur);\n", ""),
    ('المقترحُ يبقى بعد الحفظ', 'advance', PR, "  _resuggest(provId);\n", ""),
    ('المخططةُ تُدفع', 'advance', PR, "    sessions = sessions.filter(done);\n", ""),
    ('فشلٌ صامت بالرواتب', 'fail', PY, "bag[provId] = 'failed'; }", "bag[provId] = { splits: [], labs: [], refunds: [], sdate: {}, link: { sess: {}, spDed: {} } }; }"),
    ('نصٌّ بلا ترجمة', 'looks', EN, '  "أساس حساب النسبة": "Share worked out on",\n', ''),
    ('أزرارُ الأساس تخرج من النافذة', 'looks', PY, '<div class="method-chips" id="basisChips">', '<div class="method-chips" id="basisChips" style="flex-wrap:nowrap;width:700px">'),
]
if __name__ == '__main__':
    def close_all():
        while CTXS:
            try: CTXS.pop().close()
            except Exception: pass
    with sync_playwright() as pw:
        b = pw.chromium.launch()
        if not SELF:
            for k in ([a for a in sys.argv[1:] if a in SCEN] or SCEN):
                try: SCEN[k](b)
                except Exception as e: ok(k + ': السيناريو أكمل بلا استثناء', False, repr(e)[:400])
                close_all()
            b.close()
            for f in FAILS: print('FAIL', f)
            print(('✅' if not FAILS else '❌') + ' «حصّة الطبيب» على الصفحات الحقيقية: %d/%d' % (N[0] - len(FAILS), N[0]))
            sys.exit(0 if not FAILS else 1)
        dead = [t for t, sc, f, a, r in MUTANTS if open(os.path.join(ROOT, f), encoding='utf-8').read().count(a) != 1]
        if dead: print('❌ «حصّة الطبيب»: طفراتٌ بلا مرساة: ' + ' ‖ '.join(dead)); sys.exit(1)
        alive = []
        for title, scen, fname, a, r in MUTANTS:
            MUT.clear(); MUT[fname] = (a, r); FAILS.clear()
            try: SCEN[scen](b)
            except Exception as e: FAILS.append(repr(e)[:120])
            close_all()
            if not FAILS: print('  ✗ طفرةٌ لم تعضّ:', title); alive.append(title)
        b.close()
        print(('✅' if not alive else '❌') + ' «حصّة الطبيب» على الصفحات الحقيقية: %d/%d طفرات تعضّ' % (len(MUTANTS) - len(alive), len(MUTANTS)))
        sys.exit(0 if not alive else 1)
