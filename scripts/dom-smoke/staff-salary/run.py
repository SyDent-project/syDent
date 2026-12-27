#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""M295 — «💵 رواتب الموظفين» على الصفحات الحقيقية بمتصفحٍ حقيقي فوق قاعدةٍ بالذاكرة (عُدّة ../e2e/backend.py). اليومُ ثابت: 23/12/2026.
طلبُ المالك (23/12/2026): «ضيف تبويب للموظفين متل السكرتيرة شو ندفع وشو باقي … دفعات اسبوعية او لقدام … اديش الي واديش عليي» ثم «بدي اخصم لموظف كمان».
  suggest — (ج2) اقتراحُ الدفعة بصفحة المستحقات من الرصيد نفسه: البداية · المقدَّم · الباقي القديم · الخصم · الغيابُ مرّةً واحدة · فشلُ القراءة
  tabs2  — تبويبُ الأطباء: قسمةُ الدفعة نفسُها، والدفعةُ السريعة لصاحب «راتب + نسبة» حصّة
  tab    — الأرقامُ على البطاقات (حالةُ المالك حرفياً) · الفلاترُ تختفي هنا وتعود بغيره · المعطَّل · بلا بداية · عملةٌ أخرى · زرُّ الدفعة يفتح نافذتها لصاحبها
  start  — بدايةُ الراتب: التاريخُ المقترح ولا كتابةَ قبل الحفظ · الكتابةُ على صفّه وحده · سجلُّ النشاط
  cycle  — (M297) أسبوعي ↔ شهري من البطاقة: كتابةُ حقلٍ واحد والرصيدُ نفسُه · الأسهم · الدفعةُ تفتح على فترتها · القسيمة · منتصفُ الليل · نافذةُ الموظف
  deduct — خصمٌ بمبلغ وبأيام · الرفضُ بلا كتابة · غيابٌ مسجَّل يُسأل عنه · تعديلٌ وحذفٌ من الكشف · الرصيدُ يتبع فوراً
  roles  — الطبيبُ بلا تبويب ولا قراءة (ولا بالرابط) · المحاسبُ يراه · اشتراكٌ للقراءة بلا أزرار كتابة · فشلُ القراءة يُعلَن
  emp    — نافذةُ الموظف: البداية · «يسري من» يظهر عند تغيير الراتب وحده · إعادةُ التأريخ من السجلّ المخزَّن
  print  — الكشفُ المطبوع وExcel
  looks  — هاتف/حاسوب × فاتح/داكن × عربي/إنجليزي: لا تمريرَ أفقي · الأزرارُ داخل بطاقتها ونافذتها · التبويباتُ كلُّها ظاهرة · لا عربيةَ بالإنجليزية إلا البيانات
--self-test: كلُّ طفرةٍ (ملفٌ يُخدَّم معدَّلاً) يجب أن تُسقط سيناريوها."""
import re
try:
    from playwright.sync_api import sync_playwright
except ImportError:
    import sys; print('⏭️  playwright غير مثبت — تخطّي مثبت رواتب الموظفين'); sys.exit(0)
from common import *
SELF = '--self-test' in sys.argv
SHOT = bool(os.environ.get('SY_SHOTS'))
PORT = 8940 + (1 if SELF else 0)
serve(PORT)
BASE = 'http://127.0.0.1:%d/' % PORT
FAILS, N, CTXS, MUT = [], [0], [], {}
W = 5000 if SELF else 15000
class Bite(Exception): pass
def ok(tag, c, info=''):
    N[0] += 1
    if not c:
        FAILS.append(tag + (' — ' + str(info)[:260] if info != '' else ''))
        if SELF: raise Bite(tag)
def new_page(b, db, url, w=1366, h=768, theme='light', lang='ar', ls=None, fail=None, now='2026-12-23T12:00:00Z'):
    ctx = context(b, db, w, h, theme=theme, lang=lang, extra_ls=ls); CTXS.append(ctx)
    def serve_mut(rt):
        name = rt.request.url.split('?')[0].split('/')[-1]
        if name in MUT:
            src = open(os.path.join(ROOT, name), encoding='utf-8').read(); a, r = MUT[name]
            if a not in src: raise RuntimeError('طفرةٌ بلا مرساة: ' + name)
            return rt.fulfill(status=200, content_type='text/html; charset=utf-8' if name.endswith('.html') else 'application/javascript; charset=utf-8', body=src.replace(a, r))
        return rt.fallback()
    ctx.route('http://127.0.0.1:%d/**' % PORT, serve_mut)
    if fail: ctx.route('**/rest/v1/%s*' % fail, lambda rt: rt.fulfill(status=500, content_type='application/json', body='{"message":"boom","code":"XX000"}'))
    p = ctx.new_page(); p.set_default_timeout(15000); errs = []
    p.on('pageerror', lambda e: errs.append(str(e)[:200]))
    p.clock.set_fixed_time(now)
    p.goto(BASE + url, wait_until='domcontentloaded')
    return ctx, p, errs
def until(p, fn, ms=W):
    t = time.time() + ms / 1000.0
    while time.time() < t:
        try:
            if fn(): return True
        except Exception: pass
        p.wait_for_timeout(100)
    return False
def open_tab(b, db, **kw):
    ctx, p, errs = new_page(b, db, 'provider-reports.html?tab=staff', **kw)
    p.wait_for_selector('.sl-card', timeout=W); p.wait_for_timeout(200)
    p.evaluate("(function(){window.__toasts=[];var o=window.showToast;window.showToast=function(m){window.__toasts.push(String(m));return o&&o.apply(this,arguments);};})()")
    return ctx, p, errs
def card(p, i): return re.sub(r'[\u2066-\u2069]', '', p.inner_text('[data-staff="%s"]' % i))
def bal(p, i): return p.inner_text('[data-staff="%s"] .sl-bal' % i).replace('\n', ' ')
def W_(db, t): return [w for w in db.writes if w[0] == t]
def shown(p, m): return p.evaluate("document.getElementById('%s').classList.contains('show')" % m)
def val(p, i): return p.evaluate("document.getElementById('%s').value" % i)   # حقولُ التاريخ بالمنصّة تعرض يوم/شهر/سنة وقيمتُها ISO
def err(p, i): return p.evaluate("(function(){var e=document.getElementById('%s');return getComputedStyle(e).display==='none'?'':e.textContent})()" % i)

def s_tab(b):
    db = mk_db(); db.t['provider_payouts'].append(pay('p9', 'E1', '2026-12-19', '2026-12-25', 10, '2026-12-22', currency='USD'))
    ctx, p, errs = open_tab(b, db)
    c = card(p, 'E1')
    ok('tab: حالةُ المالك: عليك 2,406 (استحقّ 5,806 · دفعت 3,400 · لآخر الشهر 6,277)', 'عليك' in bal(p, 'E1') and '2,406' in bal(p, 'E1') and all(x in c for x in ('5,806', '3,400', '6,277')), c)
    ok('tab: دفعةٌ بعملةٍ أخرى تُعلَن ولا تُحسم', 'بعملةٍ غير عملة الراتب' in c and '10' in c.split('غير عملة الراتب')[1], c)
    c = card(p, 'E2')
    ok('tab: الدفعاتُ لقدّام: لك (مقدّم) 4,071 حتى اليوم، والباقي لهذا الشهر 4,800، ودفعةُ الشهر القادم بسطرها (5,000)', 'لك (مقدّم)' in bal(p, 'E2') and '4,071' in bal(p, 'E2') and '4,800' in c and 'ودفعت عن فترة لاحقة: 5,000' in c, c)
    c = card(p, 'E3'); ok('tab: بلا بداية ⇒ زرُّ التحديد بلا رقمِ رصيد', 'تحديد بداية الراتب' in c and 'عليك' not in c, c)
    c = card(p, 'E4'); ok('tab: راتب + نسبة: جزءُ الراتب وحده بعملته (دُفع 100 من 150)', '122.58' in bal(p, 'E4') and 'نسبة الإنتاج' in c, c)
    ok('tab: طبيبُ النسبة والمالكُ خارجه', not p.query_selector('[data-staff="E5"]') and not p.query_selector('[data-staff="E0"]'))
    c = card(p, 'E6'); ok('tab: مَن غادر وله باقٍ يبقى ظاهراً ويُدفع له', 'معطّل' in c and '4,000' in bal(p, 'E6') and 'تسجيل دفعة' in c, c)
    top = p.inner_text('#staffHost .rt-summary'); ok('tab: المجاميعُ أعلاه', '6,406' in top and '122.58' in top and '4,071' in top, top)
    vis = "getComputedStyle(document.querySelector('%s')).display!=='none'"
    ok('tab: فلاترُ الفترة والطبيب مخفيّة هنا', not p.evaluate(vis % '.filters-bar') and not p.evaluate(vis % '#presetRow'))
    p.click('[data-rpt-tab="treat"]'); p.wait_for_timeout(150)
    ok('tab: … وتعود بتبويبٍ آخر', p.evaluate(vis % '.filters-bar') and p.evaluate("document.getElementById('staffHost').hidden"))
    p.click('#rptTabStaff'); p.wait_for_timeout(150)
    p.click('[data-staff="E1"] .sy-act-primary'); p.wait_for_url('**/payouts.html**')
    ok('tab: «تسجيل دفعة» يفتح نافذتها لصاحبتها', until(p, lambda: p.evaluate("document.getElementById('fldProvider').value") == 'E1'), p.url)
    ok('tab: صفرُ خطأ JS وصفرُ كتابة', not errs and not [w for w in db.writes if w[0] not in ('audit_log', 'staff_messages')], [errs[:2], db.writes[:2]])

NOW26 = '2026-12-26T11:20:00Z'   # لحظةُ بلاغ المالك: السبت 26/12، أولُ أسبوعٍ جديد بعد دفعتين 3,400
def owner_db(cycle='month'):
    db = mk_db(); db.t['provider_payouts'].append(pay('p10', 'E1', '2026-12-19', '2026-12-25', 3400, '2026-12-25'))
    next(x for x in db.t['clinic_employees'] if x['id'] == 'E1')['pay_cycle'] = cycle; return db
def lines(p, i): return re.sub(r'\s+', ' ', p.inner_text('[data-staff="%s"] .sl-lines' % i))
def s_cycle(b):
    E = '[data-staff="E1"] '
    db = owner_db(); ctx, p, errs = open_tab(b, db, now=NOW26); c = re.sub(r'\s+', ' ', card(p, 'E1'))
    ok('cycle: صورةُ المالك: 458 حتى اليوم، والشهرُ يقول 9,677 (20 من 31) − 6,800 = 2,877', '458' in bal(p, 'E1') and '20 يوم من 31' in c and all(x in lines(p, 'E1') for x in ('9,677', '6,800', '2,877')), c)
    top = p.inner_text('#staffHost .rt-summary'); p.click(E + '[onclick*="\'week\'"]')
    ok('cycle: أسبوعي ⇒ هذا الأسبوع 26/12 ← 01/01: 3,387 − 26 = 3,361', until(p, lambda: '3,361' in lines(p, 'E1')) and all(x in lines(p, 'E1') for x in ('3,387', '26')) and 'من 26/12/2026 إلى 01/01/2027' in card(p, 'E1'), card(p, 'E1'))
    w = W_(db, 'clinic_employees'); ok('cycle: الكتابةُ على صفّها وحقلِها وحده', len(w) == 1 and w[0][1] == 'PATCH' and w[0][2] == {'pay_cycle': 'week'} and w[0][3].get('id') == 'eq.E1' and w[0][3].get('owner_id') == 'eq.' + UID, w)
    ok('cycle: لا رقمَ من الرصيد يتغيّر', '458' in bal(p, 'E1') and p.inner_text('#staffHost .rt-summary') == top and not W_(db, 'provider_payouts'))
    ok('cycle: الشهرُ يبقى أمام العين', all(x in p.inner_text(E + '.sl-sub.month') for x in ('12/2026', '9,677', '6,800', '2,877')), p.inner_text(E + '.sl-sub.month'))
    ok('cycle: سجلُّ النشاط', until(p, lambda: any(x[2].get('action_type') == 'employee.pay_cycle' and x[2].get('entity_id') == 'E1' for x in W_(db, 'audit_log'))))
    p.click(E + '[data-nav="-1"]'); c = card(p, 'E1'); ok('cycle: السهمُ السابق: أسبوع 19 ← 25 مسدَّد بزيادة 26', 'من 19/12/2026 إلى 25/12/2026' in c and 'مسدَّدة' in c and 'زيادة' in lines(p, 'E1') and '3,400' in lines(p, 'E1'), c)
    ok('cycle: … والتركيزُ يبقى على السهم', p.evaluate("document.activeElement.getAttribute('data-nav')") == '-1')
    p.click(E + '[data-nav="-1"]'); ok('cycle: لا سابقَ قبل البداية', p.is_disabled(E + '[data-nav="-1"]') and '12/12/2026' in card(p, 'E1'))
    p.click(E + '.sl-back'); ok('cycle: العودةُ للحالية', 'هذا الأسبوع' in card(p, 'E1') and not p.query_selector(E + '.sl-back'))
    # الكشفُ بالأسابيع والقسيمة
    p.click(E + '[onclick^="staffStatement"]'); D = p.locator('#staffStmtBody details.sl-per')
    ok('cycle: الكشفُ أسابيع، الأحدثُ أولاً والحاليُّ مفتوح', D.count() == 3 and D.nth(0).get_attribute('data-per') == '2026-12-26' and D.nth(0).get_attribute('open') is not None and D.nth(1).get_attribute('open') is None, D.count())
    D.nth(1).locator('summary').click(); t = D.nth(1).inner_text(); ok('cycle: الدفعةُ تُسمّي فترتَها ويومَها', 'دفعة عن 19/12 ← 25/12' in t and '25/12/2026' in t and 'نقد' in t, t)
    p.evaluate("window.open=function(){return {document:{write:function(h){window.__p=h},close:function(){}},print:function(){}}}"); D.nth(1).locator('.sl-slip').click()
    t = re.sub(r'\s+', ' ', re.sub(r'<[^>]+>', ' ', p.evaluate("window.__p"))); ok('cycle: القسيمةُ لأسبوعها: العيادة · الراتبُ الشهري · المدفوع · التوقيع', all(x in t for x in ('عيادة النور', 'قسيمة راتب أسبوعية', 'الراتب الشهري: 15,000', 'من 19/12/2026 إلى 25/12/2026', 'المدفوع −3,400', 'توقيع الموظف')) and 'دفعت' not in t, t)
    p.evaluate("staffStatementClose()")
    # تعديلٌ من جهازٍ آخر لا يعيد الفترةَ المعروضة، ومنتصفُ الليل يحسب اليومَ الجديد بلا قراءة
    p.click(E + '[data-nav="-1"]'); p.evaluate("SyRptStaff.live()"); p.wait_for_timeout(400); ok('cycle: التحديثُ اللحظي يبقي الفترةَ المعروضة', '19/12/2026' in card(p, 'E1')); p.click(E + '.sl-back')
    n = len(db.reads); p.clock.set_fixed_time('2026-12-27T11:20:00Z'); p.evaluate("SyRptStaff.tick()"); ok('cycle: صفحةٌ بقيت مفتوحةً لليوم التالي: اليومُ الجديد محسوب: 942، بلا قراءة', '942' in bal(p, 'E1') and len([x for x in db.reads[n:] if x[0] == 'provider_payouts']) == 0, bal(p, 'E1'))
    p.clock.set_fixed_time(NOW26); p.evaluate("SyRptStaff.tick()")
    # 27/12: «شلون باقي لاخر الاسبوع 3361 وتحت لاخر الشهر 2877» ⇒ راتبُ الأسبوع مفصولٌ بين الشهرين
    t = re.sub(r'\s+', ' ', p.inner_text(E + '.sl-sub.split')); ok('cycle: أسبوعٌ بين شهرين يقول 2,903 + 484', '2,903' in t and '484' in t and '01/01' in t and '12/2026' in t, t)
    p.click(E + '[data-nav="-1"]'); ok('cycle: … وأسبوعٌ بشهرٍ واحد لا', not p.query_selector(E + '.sl-sub.split')); p.click(E + '.sl-back')
    # الدفعةُ على فترتها
    p.click(E + '[data-nav="-1"]'); p.click(E + '.sy-act-primary'); p.wait_for_url('**/payouts.html**')
    ok('cycle: دفعةٌ من أسبوعٍ سابق تفتح على تاريخيه', until(p, lambda: val(p, 'fldPeriodStart') == '2026-12-19' and val(p, 'fldPeriodEnd') == '2026-12-25'), p.url)
    ctx, p, errs2 = new_page(b, db, 'payouts.html?action=new&provider=E1', now=NOW26); p.wait_for_selector('#modalOverlay.show', timeout=W); p.wait_for_timeout(300)
    act = "Array.prototype.map.call(document.querySelectorAll('#periodChips .method-chip.active'),function(c){return c.dataset.preset}).join()"
    ok('cycle: «تسجيل دفعة» لأسبوعية يفتح على هذا الأسبوع باقتراح البطاقة نفسه (3,361)', val(p, 'fldPeriodStart') == '2026-12-26' and val(p, 'fldPeriodEnd') == '2027-01-01' and p.evaluate(act) == 'week' and '3,361' in p.inner_text('#hintSuggest'), [val(p, 'fldPeriodStart'), p.inner_text('#hintSuggest')])
    pick = "(e)=>{var d=doctors.find(function(x){return x._emp&&x._emp.id===e});var s=document.getElementById('fldProvider');s.value=d.id;s.dispatchEvent(new Event('change',{bubbles:true}));}"
    p.evaluate(pick, 'E2'); p.wait_for_timeout(150); ok('cycle: تبديلُ الموظف يتبع دورتَه (شهري)', p.evaluate(act) == 'month' and val(p, 'fldPeriodStart') == '2026-12-01')
    p.click('#periodChips [data-preset="lastweek"]'); p.evaluate(pick, 'E1'); p.wait_for_timeout(150); ok('cycle: … وزرٌّ ضغطه المالك لا يتبدّل', p.evaluate(act) == 'lastweek' and val(p, 'fldPeriodStart') == '2026-12-19')
    ok('cycle: صفرُ خطأ JS', not errs and not errs2, [errs[:2], errs2[:2]])
    # فشلُ الحفظ يُقال ولا يبدّل شيئاً
    db = owner_db(); ctx, p, errs = open_tab(b, db, now=NOW26); ctx.route('**/rest/v1/clinic_employees*', lambda rt: rt.fulfill(status=500, content_type='application/json', body='{"message":"boom","code":"XX000"}') if rt.request.method == 'PATCH' else rt.fallback())
    p.click(E + '[onclick*="\'week\'"]'); ok('cycle: فشلُ الحفظ يُعلَن والعرضُ كما هو', until(p, lambda: any('تعذّر الحفظ' in t for t in p.evaluate('window.__toasts'))) and 'هذا الشهر' in card(p, 'E1'))
    # نافذةُ الموظف
    db = owner_db('week'); ctx, p, errs = new_page(b, db, 'employees.html', now=NOW26); p.wait_for_function("typeof employees!=='undefined' && employees.length>3"); p.wait_for_timeout(300)
    p.evaluate("openEditModal('E1')"); ok('cycle: نافذةُ الموظف تقرأ دورتَه', until(p, lambda: p.input_value('#ePayCycle') == 'week'))
    p.select_option('#ePayCycle', 'month'); p.click('#saveBtn'); C = lambda: [w for w in W_(db, 'clinic_employees') if w[2] and 'pay_cycle' in w[2]]
    ok('cycle: … وتحفظها بطلبٍ منفصل على صفّه', until(p, lambda: len(C()) == 1) and C()[0][2] == {'pay_cycle': 'month'} and C()[0][3].get('id') == 'eq.E1', C())
    ok('cycle: … بلا خطأ JS', not errs, errs[:3])
    # نتٌّ ضعيف: اختيارٌ قبل وصول الحساب لا يرتدّ
    db = owner_db(); ctx, p, errs = new_page(b, db, 'employees.html', now=NOW26); p.wait_for_function("typeof employees!=='undefined' && employees.length>3"); p.wait_for_timeout(300)
    held = []; ctx.route(re.compile(r'/rest/v1/clinic_employees\?select=id.{1,6}salary_start.*id=eq\.E1'), lambda rt: held.append(rt) if rt.request.method == 'GET' and not held else rt.fallback())   # الردُّ محجوزٌ باليد لا بمهلة
    p.evaluate("openEditModal('E1')"); ok('cycle: … والحسابُ لم يصل بعد', until(p, lambda: len(held) == 1) and p.evaluate("_salAcc===null")); p.select_option('#ePayCycle', 'week')
    if held: held[0].fallback()
    p.wait_for_function("_salAcc!==null"); ok('cycle: نتٌّ ضعيف: الدورةُ المختارة قبل التحميل تبقى', p.input_value('#ePayCycle') == 'week')
    p.click('#saveBtn'); ok('cycle: … وتُحفظ', until(p, lambda: any(w[2] == {'pay_cycle': 'week'} for w in W_(db, 'clinic_employees'))), W_(db, 'clinic_employees'))
    # شهرٌ مدفوعٌ كلُّه يُعرض بالأسابيع، والكشفُ على شاشة 320 بمبالغ كبيرة
    db = owner_db('week'); db.t['provider_payouts'] = [pay('w1', 'E1', '2026-12-12', '2026-12-31', 9677, '2026-12-20')]
    ctx, p, errs = open_tab(b, db, now=NOW26); p.click(E + '[data-nav="-1"]'); p.click(E + '[data-nav="-1"]')
    ok('cycle: دفعةُ شهرٍ بالعرض الأسبوعي تُسمّي فترتَها لا الأسبوع', 'دفعت عن 12/12 ← 31/12' in lines(p, 'E1') and 'مدفوع عن الأيام التي بعده' in lines(p, 'E1') and 'دفعت عن هذا الأسبوع' not in lines(p, 'E1'), lines(p, 'E1'))
    for w_, h_, th, lg in ([(320, 640, 'light', 'ar'), (390, 844, 'dark', 'ar'), (390, 844, 'light', 'en'), (1366, 768, 'dark', 'en'), (1366, 768, 'light', 'ar')] if not SELF else [(390, 844, 'light', 'en')]):
        ctx, p, errs = open_tab(b, owner_db('week'), w=w_, h=h_, theme=th, lang=lg, now='2026-12-27T12:36:00Z'); tag = 'cycle: الفصلُ بين شهرين %d/%s/%s: ' % (w_, th, lg)
        ok(tag + 'داخل البطاقة بلا تمريرٍ أفقي', p.is_visible(E + '.sl-sub.split') and p.evaluate("document.documentElement.scrollWidth<=innerWidth+1") and p.evaluate(INSIDE + "('.sl-sub.split, .sl-sub.split .sl-bit','.sl-card')") == [])
        if lg == 'en': ok(tag + 'لا عربية', left_ar(p, E + '.sl-sub.split') == [], p.inner_text(E + '.sl-sub.split'))
        if os.environ.get('SY_SHOTS'): p.locator(E.strip()).screenshot(path='/tmp/sp_%d_%s_%s.png' % (w_, th, lg))
        ok(tag + 'صفرُ خطأ JS', not errs, errs[:2])
    for lg in ('ar', 'en'):
        db = owner_db('week'); db.t['provider_payouts'].append(pay('big', 'E1', '2026-12-26', '2027-01-01', 123456789, '2026-12-26'))
        ctx, p, errs = open_tab(b, db, w=320, h=640, lang=lg, now=NOW26); p.evaluate("staffStatement('E1')"); p.wait_for_timeout(200)
        ok('cycle: الكشفُ داخل نافذته على 320 بمبلغٍ كبير (%s)' % lg, p.evaluate("(function(){var b=document.querySelector('#staffStmtBody');return b.scrollWidth-b.clientWidth})()") <= 0)

def s_start(b):
    db = mk_db(); ctx, p, errs = open_tab(b, db)
    p.click('[data-staff="E3"] .sl-setup button')
    ok('start: التاريخُ المقترح = يومُ إضافتها، ولا كتابة', val(p, 'ssDate') == '2026-12-10' and not W_(db, 'clinic_employees'), val(p, 'ssDate'))
    p.fill('#ssDate', ''); p.click('#ssSave'); p.wait_for_timeout(200)
    ok('start: تاريخٌ فارغ يُرفض بلا كتابة', 'صحيحاً' in err(p, 'ssErr') and not W_(db, 'clinic_employees'))
    p.fill('#ssDate', '2026-12-01'); p.click('#ssSave')
    ok('start: الحفظُ يفتح الحساب', until(p, lambda: '11,129' in bal(p, 'E3')), card(p, 'E3'))
    w = W_(db, 'clinic_employees'); ok('start: الكتابةُ على صفّها وحقلِها وحده', len(w) == 1 and w[0][1] == 'PATCH' and w[0][2] == {'salary_start': '2026-12-01'} and w[0][3].get('id') == 'eq.E3' and w[0][3].get('owner_id') == 'eq.' + UID, w)
    ok('start: سجلُّ النشاط', until(p, lambda: any(x[2].get('action_type') == 'employee.salary_start' and x[2].get('entity_id') == 'E3' for x in W_(db, 'audit_log'))), W_(db, 'audit_log'))
    ok('start: صفرُ خطأ JS', not errs, errs[:3])

def s_deduct(b):
    db = mk_db(); db.t['staff_leaves'] = [dict(id='l1', owner_id=UID, employee_id='E1', kind='absence', date_from='2026-12-20', date_to='2026-12-20')]
    ctx, p, errs = open_tab(b, db); D = lambda: W_(db, 'staff_deductions')
    ok('deduct: الغيابُ محسومٌ وحده (2,406 − 538)', '1,868' in bal(p, 'E1'), bal(p, 'E1'))
    btn = '[data-staff="E1"] .sl-acts [onclick^="staffDedOpen"]'
    p.click(btn); p.click('#sdSave'); p.wait_for_timeout(200)
    ok('deduct: بلا مبلغ يُرفض بلا كتابة', 'أكبر من صفر' in err(p, 'sdErr') and not D(), err(p, 'sdErr'))
    p.fill('#sdAmount', '100'); p.select_option('#sdReason', 'other'); p.click('#sdSave'); p.wait_for_timeout(200)
    ok('deduct: «سبب آخر» بلا نص يُرفض', 'سبب الخصم' in err(p, 'sdErr') and not D(), err(p, 'sdErr'))
    p.fill('#sdDate', '2026-12-05'); p.select_option('#sdReason', 'late'); p.click('#sdSave'); p.wait_for_timeout(200)
    ok('deduct: قبل بداية الراتب يُرفض', 'قبل بداية' in err(p, 'sdErr') and not D(), err(p, 'sdErr'))
    p.fill('#sdDate', '2026-12-24'); p.click('#sdSave'); p.wait_for_timeout(200)
    ok('deduct: بعد اليوم يُرفض', 'بعد اليوم' in err(p, 'sdErr') and not D(), err(p, 'sdErr'))
    p.fill('#sdDate', '2026-12-22'); p.fill('#sdNote', 'ملاحظة <i>'); p.click('#sdSave')
    ok('deduct: الحفظُ بمبلغ ⇒ الرصيدُ يتبع فوراً (1,768)', until(p, lambda: '1,768' in bal(p, 'E1')), bal(p, 'E1'))
    r = D()[0][2]; ok('deduct: الحمولة', len(D()) == 1 and r.get('owner_id') == UID and r.get('employee_id') == 'E1' and float(r['amount']) == 100 and r['currency'] == 'SYP' and r['days'] is None and r['reason'] == 'late' and r['date'] == '2026-12-22', r)
    ok('deduct: لا دفعةَ تُكتب ولا مصروف', not W_(db, 'provider_payouts') and not W_(db, 'expenses'))
    # أيام
    p.click(btn); p.click('#sdMode_days'); p.fill('#sdDays', '1')
    h = p.inner_text('#sdHint'); ok('deduct: سعرُ اليوم وقاعدتُه ظاهران', '538' in h and '9,677 ÷ 18' in h and 'شهر ناقص' in h, h)
    p.fill('#sdDays', '0.3'); p.click('#sdSave'); p.wait_for_timeout(200); ok('deduct: ثلثُ يوم يُرفض', 'نصف يوم' in err(p, 'sdErr') and len(D()) == 1, err(p, 'sdErr'))
    p.fill('#sdDays', '1'); p.fill('#sdDate', '2026-12-20'); p.click('#sdSave')
    ok('deduct: يومُ غيابٍ مسجَّل ⇒ سؤالٌ قبل الكتابة', until(p, lambda: p.evaluate("document.body.innerText.indexOf('غياب مسجَّل بهذا اليوم')>-1")) and len(D()) == 1)
    p.get_by_role('button', name='إلغاء').last.click(); p.wait_for_timeout(200); ok('deduct: «إلغاء» لا يكتب والنافذةُ باقية', len(D()) == 1 and shown(p, 'staffDedModal'))
    p.fill('#sdDate', '2026-12-23'); p.click('#sdSave')
    ok('deduct: خصمُ يوم ⇒ 1,230', until(p, lambda: '1,230' in bal(p, 'E1')), bal(p, 'E1'))
    r = D()[1][2]; ok('deduct: الأيامُ تُحفظ مع مبلغها', float(r['amount']) == 538 and float(r['days']) == 1, r)
    # الكشف: تعديل وحذف
    p.click('[data-staff="E1"] [onclick^="staffStatement"]'); t = p.inner_text('#staffStmtBody')
    ok('deduct: الكشفُ يسمّي كلَّ حركة', all(x in t for x in ('راتب 12/12', 'دفعة', 'أسبوع أول', 'غياب', 'خصم: تأخير', 'ملاحظة <i>')) and p.evaluate("!document.querySelector('#staffStmtBody i')"), t)
    p.locator('#staffStmtBody tr.sl-deduct').first.locator('[onclick^="staffDedEdit"]').click()
    ok('deduct: التعديلُ يفتح بقيمه', p.input_value('#sdAmount') == '100' and p.input_value('#sdNote') == 'ملاحظة <i>' and val(p, 'sdDate') == '2026-12-22')
    p.fill('#sdAmount', '50'); p.click('#sdSave')
    ok('deduct: التعديلُ يحدّث الصفَّ نفسَه', until(p, lambda: '1,280' in bal(p, 'E1')) and D()[2][1] == 'PATCH' and D()[2][3].get('owner_id') == 'eq.' + UID and len(db.rows('staff_deductions')) == 2, D()[-1])
    ok('deduct: … والكشفُ المفتوح يتبع', until(p, lambda: '1,280' in p.inner_text('#staffStmtBody')), p.inner_text('#staffStmtBody'))
    p.locator('#staffStmtBody tr.sl-deduct').first.locator('[onclick^="staffDedDelete"]').click()
    until(p, lambda: p.evaluate("document.body.innerText.indexOf('ويعود إلى مستحقّ الموظف')>-1")); ok('deduct: الحذفُ يُسأل عنه', len(db.rows('staff_deductions')) == 2)
    p.get_by_role('button', name='حذف', exact=True).last.click()
    ok('deduct: الحذفُ يعيد المبلغ', until(p, lambda: '1,330' in bal(p, 'E1')) and len(db.rows('staff_deductions')) == 1, bal(p, 'E1'))
    a = [x[2].get('action_type') for x in W_(db, 'audit_log')]; ok('deduct: سجلُّ النشاط للثلاثة', all('employee.deduction_' + k in a for k in ('add', 'edit', 'delete')), a)
    ok('deduct: صفرُ خطأ JS', not errs, errs[:3])

def s_roles(b):
    db = mk_db(); ctx, p, errs = new_page(b, db, 'provider-reports.html?tab=staff', ls={'sydent.lock.role': 'doctor', 'sydent.lock.employeeId': 'E5', 'sydent.lock.doctorId': 'D1'})
    until(p, lambda: p.evaluate("typeof _prLoaded!=='undefined' && _prLoaded")); p.wait_for_timeout(500)
    ok('roles: الطبيبُ بلا تبويب ولا بالرابط', p.evaluate("!document.getElementById('rptTabStaff') && document.getElementById('staffHost').hidden && rptTab==='prov'"))
    p.evaluate("setRptTab('staff')"); p.wait_for_timeout(300)
    ok('roles: ولا تُقرأ بياناتُه', not [t for t, q in db.reads if t == 'staff_deductions'] and p.evaluate("rptTab") == 'prov')
    db = mk_db(); ctx, p, errs = new_page(b, db, 'provider-reports.html?tab=staff', ls={'sydent.lock.role': 'secretary', 'sydent.lock.employeeId': 'E3'})
    ok('roles: المحاسبُ يراه', until(p, lambda: '2,406' in bal(p, 'E1')), p.inner_text('body')[:200])
    db = mk_db(); db.rpc['my_subscription_state'] = {'level': 'read', 'plan': 'pro', 'status': 'expired'}
    ctx, p, errs = open_tab(b, db); until(p, lambda: p.evaluate("document.documentElement.getAttribute('data-sub-level')") == 'read')
    ok('roles: القراءةُ فقط: الأرقامُ والكشفُ بلا أزرار كتابة', '2,406' in bal(p, 'E1') and p.is_visible('[data-staff="E1"] [onclick^="staffStatement"]') and not p.is_visible('[data-staff="E1"] [onclick^="staffDedOpen"]') and not p.is_visible('[data-staff="E1"] [onclick^="staffPay"]') and not p.is_visible('[data-staff="E1"] .sl-start'))
    for t in ('staff_deductions', 'provider_payouts', 'staff_leaves'):
        db = mk_db(); ctx, p, errs = new_page(b, db, 'provider-reports.html?tab=staff', fail=t)
        ok('roles: فشلُ قراءة %s يُعلَن بلا أرقام' % t, until(p, lambda: 'تعذّر تحميل رواتب الموظفين' in p.inner_text('#staffHost'), 20000) and not p.query_selector('.sl-card'), p.inner_text('#staffHost')[:200])

def s_emp(b):
    db = mk_db(); ctx, p, errs = new_page(b, db, 'employees.html')
    p.wait_for_function("typeof employees!=='undefined' && employees.length>3"); p.wait_for_timeout(300)
    p.evaluate("openEditModal('E1')")
    ok('emp: بدايةُ الراتب من القاعدة، و«يسري من» مخفيّ', until(p, lambda: val(p, 'eSalaryStart') == '2026-12-12') and not p.is_visible('#salaryFromRow'))
    p.fill('#eDocMonthlySalary', '18000'); ok('emp: تغييرُ الراتب يُظهر «يسري من» = اليوم', p.is_visible('#salaryFromRow') and val(p, 'eSalaryFrom') == '2026-12-23', val(p, 'eSalaryFrom'))
    p.fill('#eDocMonthlySalary', '15000'); ok('emp: … والعودةُ تخفيه', not p.is_visible('#salaryFromRow'))
    p.fill('#eDocMonthlySalary', '18000'); p.fill('#eSalaryFrom', '2026-12-15')
    e = next(x for x in db.rows('clinic_employees') if x['id'] == 'E1')
    e['salary_history'] = [{'from': '2026-12-12', 'amount': 15000, 'cur': 'SYP'}, {'from': '2026-12-23', 'amount': 18000, 'cur': 'SYP'}]   # ما يكتبه المشغّلُ مع الحفظ (M295 — مثبتُه على Postgres)
    p.click('#saveBtn')
    H = lambda: [w for w in W_(db, 'clinic_employees') if w[2] and 'salary_history' in w[2]]
    ok('emp: السجلُّ يُعاد تأريخُه بطلبٍ منفصل', until(p, lambda: len(H()) == 1) and H()[0][2] == {'salary_history': [{'from': '2026-12-12', 'amount': 15000, 'cur': 'SYP'}, {'from': '2026-12-15', 'amount': 18000, 'cur': 'SYP'}]} and H()[0][3].get('id') == 'eq.E1', H())
    until(p, lambda: not shown(p, 'empModal')); db.writes.clear(); p.wait_for_timeout(300)
    p.evaluate("openEditModal('E1')"); until(p, lambda: val(p, 'eSalaryStart') == '2026-12-12'); p.click('#saveBtn'); until(p, lambda: not shown(p, 'empModal')); p.wait_for_timeout(200)
    ok('emp: حفظٌ بلا تغيير لا يمسّ حسابَ الراتب', len(W_(db, 'clinic_employees')) == 1 and not [w for w in W_(db, 'clinic_employees') if 'salary_start' in w[2] or 'salary_history' in w[2]], W_(db, 'clinic_employees'))
    db.writes.clear(); p.evaluate("openAddModal()"); ok('emp: موظفٌ جديد يبدأ اليوم افتراضاً', val(p, 'eSalaryStart') == '2026-12-23')
    p.fill('#eName', 'جديدة'); p.fill('#eDocMonthlySalary', '9000'); p.fill('#eSalaryStart', '2026-12-20'); p.click('#saveBtn')
    ok('emp: … وبدايتُها المختارة تُحفظ لصفّها', until(p, lambda: any(w[1] == 'PATCH' and w[2] == {'salary_start': '2026-12-20'} for w in W_(db, 'clinic_employees'))), W_(db, 'clinic_employees'))
    ok('emp: صفرُ خطأ JS', not errs, errs[:3])

def s_print(b):
    db = mk_db(); db.t['staff_deductions'] = [dict(id='x1', owner_id=UID, employee_id='E1', date='2026-12-23', amount=556, currency='SYP', days=1, reason='late', note='<u>ن</u>', created_at='2026-12-23T08:00:00Z')]
    ctx, p, errs = open_tab(b, db)
    p.evaluate("window.open=function(){return {document:{write:function(h){window.__p=h},close:function(){}},print:function(){}}}; window.SyDentXlsx={save:async function(o){window.__x=o;return 'xlsx'}}; staffStatement('E1'); staffStatementPrint();")
    h = p.evaluate("window.__p"); t = re.sub(r'<[^>]+>', ' ', h)
    ok('print: الاسمُ والأرقامُ والتوقيع', all(x in t for x in ('علا', '5,806', '556', '3,400', '1,850', 'الباقي للموظف', 'توقيع الموظف')) and '<u>' not in h and '✏️' not in h, t[:300])
    p.evaluate("staffStatementClose()"); p.click('#exportXlsxBtn'); until(p, lambda: p.evaluate("!!window.__x"))
    x = p.evaluate("window.__x"); sh = {s['name']: s for s in x['sheets']}; mv = sh['الحركات']
    ok('print: Excel ثلاثُ أوراق: الملخّصُ والفتراتُ والحركات، والتاريخُ يوم/شهر/سنة', list(sh) == ['ملخص', 'الفترات', 'الحركات'] and any(r and r[0] == 'علا' and r[5] == 1850 for r in mv['rows'] if len(r) > 5) and any(r[0] == 'علا' and r[10] == 1850 and r[8] == 556 for r in sh['ملخص']['rows']) and any(r and r[2:3] == ['لم تُحدَّد بداية الراتب'] for r in mv['rows']) and any(r and r[1] == '23/12/2026' for r in mv['rows']), mv['rows'][:3])
    ok('print: صفرُ خطأ JS', not errs, errs[:3])

INSIDE = """(function(sel,boxSel){var bad=[];document.querySelectorAll(sel).forEach(function(e){var r=e.getBoundingClientRect(),b=e.closest(boxSel).getBoundingClientRect();if(r.width<1)return;if(r.left<b.left-1||r.right>b.right+1||r.left<-1||r.right>innerWidth+1)bad.push(e.textContent.trim().slice(0,30));});return bad;})"""
def left_ar(p, sel):
    t = p.inner_text(sel)
    for n in ('علا', 'براء المقدَّم', 'هبة', 'د. ريم', 'رائد المتروك', 'أسبوع أول', 'سلفة <b>', 'تأخر ساعتين'): t = t.replace(n, '')
    return [l for l in t.split('\n') if re.search('[\u0621-\u064a]', l)]
def looks(b, w, h, theme, lang, cycle='month'):
    tag = 'looks %d/%s/%s/%s: ' % (w, theme, lang, cycle)
    db = mk_db()
    for e in db.t['clinic_employees']: e['pay_cycle'] = cycle
    db.t['staff_deductions'] = [dict(id='x1', owner_id=UID, employee_id='E1', date='2026-12-23', amount=556, currency='SYP', days=1, reason='late', note='تأخر ساعتين', created_at='2026-12-23T08:00:00Z')]
    db.t['staff_leaves'] = [dict(id='l1', owner_id=UID, employee_id='E1', kind='unpaid', date_from='2026-12-20', date_to='2026-12-21')]
    db.t['provider_payouts'].append(pay('p9', 'E1', '2026-12-19', '2026-12-25', 10, '2026-12-22', currency='USD'))
    ctx, p, errs = open_tab(b, db, w=w, h=h, theme=theme, lang=lang)
    ok(tag + 'لا تمريرَ أفقي', p.evaluate("document.documentElement.scrollWidth<=innerWidth+1"))
    ok(tag + 'أزرارُ البطاقات داخلها', p.evaluate(INSIDE + "('.sl-card button, .sl-card .sl-n','.sl-card')") == [], p.evaluate(INSIDE + "('.sl-card button','.sl-card')"))
    ok(tag + 'التبويباتُ كلُّها ظاهرة', p.evaluate("[].every.call(document.querySelectorAll('.rpt-tab'),function(e){var r=e.getBoundingClientRect();return r.left>=-1&&r.right<=innerWidth+1&&r.width>20})"))
    if lang == 'en': ok(tag + 'لا عربيةَ بالتبويب', left_ar(p, '#staffHost') == [] and left_ar(p, '.rpt-tabs') == [], left_ar(p, '#staffHost'))
    p.evaluate("staffStatement('E1')"); p.wait_for_timeout(250)
    ok(tag + 'أزرارُ الكشف (الحذفُ منها) داخله', p.evaluate(INSIDE + "('#staffStmtModal button','.modal-box')") == [] and p.evaluate("(function(){var b=document.querySelector('#staffStmtBody');return b.scrollWidth-b.clientWidth})()") <= 1)
    if lang == 'en': ok(tag + 'لا عربيةَ بالكشف', left_ar(p, '#staffStmtModal') == [], left_ar(p, '#staffStmtModal'))
    p.evaluate("staffStatementClose(); staffDedOpen('E1'); staffDedMode('days'); document.getElementById('sdDays').value=2; staffDedCalc()"); p.wait_for_timeout(250)
    ok(tag + 'نافذةُ الخصم وزرُّ حفظها داخل الشاشة', p.evaluate("(function(){var r=document.getElementById('sdSave').getBoundingClientRect();return r.bottom<=innerHeight+1&&r.top>0&&r.left>=-1&&r.right<=innerWidth+1})()"))
    if lang == 'en': ok(tag + 'لا عربيةَ بنافذة الخصم', left_ar(p, '#staffDedModal') == [] and p.evaluate("[].every.call(document.getElementById('sdReason').options,function(o){return !/[\\u0621-\\u064a]/.test(o.text)})"), left_ar(p, '#staffDedModal'))
    p.evaluate("staffDedClose(); staffStartOpen('E1')"); p.wait_for_timeout(200)
    if lang == 'en': ok(tag + 'لا عربيةَ بنافذة البداية', left_ar(p, '#staffStartModal') == [], left_ar(p, '#staffStartModal'))
    ok(tag + 'صفرُ خطأ JS', not errs, errs[:3])
def s_looks(b):
    for w, h, t, l in ([(390, 844, 'dark', 'ar'), (390, 844, 'light', 'en'), (820, 1180, 'light', 'ar'), (1366, 768, 'dark', 'en'), (1366, 768, 'light', 'ar')] if not SELF else [(390, 844, 'light', 'en'), (1366, 768, 'light', 'ar')]): looks(b, w, h, t, l); looks(b, w, h, t, l, 'week')

def s_suggest(b):
    def pay_page(db, **kw):
        ctx, p, errs = new_page(b, db, 'payouts.html', **kw)
        p.wait_for_function("typeof doctors!=='undefined'&&doctors.length>0&&staffLeaves!==null", timeout=W); p.wait_for_timeout(300)
        return ctx, p, errs
    def fill(p, emp, a, z):
        p.evaluate("([e,a,z])=>{if(!document.getElementById('payModal')||!document.querySelector('#fldProvider').offsetParent)openModal();var d=doctors.find(function(x){return x.employeeId===e||(x._emp&&x._emp.id===e)});document.getElementById('fldProvider').value=d.id;document.getElementById('fldPeriodStart').value=a;document.getElementById('fldPeriodEnd').value=z;updateSuggestion();}", [emp, a, z])
        p.wait_for_timeout(150); return p.inner_text('#hintSuggest')
    db = mk_db(); ctx, p, errs = pay_page(db)
    t = fill(p, 'E1', '2026-12-01', '2026-12-31')
    ok('اقتراح: كانون من 12/12 = 6,277 لا 11,600', '6,277' in t and '12/12/2026' in t and '11,600' not in t, t)
    t = fill(p, 'E2', '2027-01-01', '2027-01-31')
    ok('اقتراح: كانون الثاني وحده بعد سلفته (15,000 − 5,000) وباقي كانون الأول بسطره (4,800)', '10,000' in t and '14,800' not in t and '4,800' in p.inner_text('#hintArrears'), [t, p.inner_text('#hintArrears')])
    t = fill(p, 'E2', '2026-12-01', '2026-12-31')
    ok('اقتراح: سلفةُ كانون الثاني لا تُنقص كانون الأول (4,800)', '4,800' in t, t)
    t = fill(p, 'E3', '2026-12-01', '2026-12-31')
    ok('اقتراح: بلا بداية راتب ⇒ كما كان', '15,000' in t and 'راتب الفترة من' not in t and not p.is_visible('#hintArrears'), t)
    ok('اقتراح: صفرُ خطأ JS', not errs, errs[:3])
    db = mk_db()
    db.t['staff_deductions'] = [dict(id='x1', owner_id=UID, employee_id='E1', date='2026-12-20', amount=556, currency='SYP', days=1, reason='late', note=None, created_at='2026-12-20T10:00:00Z')]
    db.t['staff_leaves'] = [dict(id='l1', owner_id=UID, employee_id='E1', kind='absence', date_from='2026-12-21', date_to='2026-12-21', note=None, created_at='2026-12-21T10:00:00Z')]
    ctx, p, errs = pay_page(db); t = fill(p, 'E1', '2026-12-01', '2026-12-31')
    ok('اقتراح: الخصمُ والغيابُ محسومان (5,183–5,184)', ('5,183' in t or '5,184' in t) and '556' in t, t)
    h = p.inner_text('#hintLeave')
    ok('اقتراح: لا خصمَ ثانٍ للغياب نفسه', 'خصم مقترح' not in h and 'محسوم' in h and p.evaluate("document.getElementById('hintLeave').dataset.amount") == '0', h)
    p.evaluate("applyLeaveDeduction()"); ok('اقتراح: الضغطُ عليه لا يغيّر الراتب', p.input_value('#fldSalary') in ('', '0'), p.input_value('#fldSalary'))
    ctx, p, errs = pay_page(db, w=390, h=844, lang='en'); fill(p, 'E1', '2026-12-01', '2026-12-31'); p.wait_for_timeout(400)
    ok('اقتراح: لا عربيةَ بالإنجليزية', left_ar(p, '#hintSuggest') == [] and left_ar(p, '#hintLeave') == [], [left_ar(p, '#hintSuggest'), left_ar(p, '#hintLeave')])
    fill(p, 'E2', '2027-01-01', '2027-01-31'); p.wait_for_timeout(400); en = [p.inner_text('#hintSuggest'), p.inner_text('#hintArrears'), p.inner_text('#periodChips')]
    ok('اقتراح: الباقي القديم والأزرار بالإنجليزية', left_ar(p, '#hintSuggest') == [] and left_ar(p, '#hintArrears') == [] and left_ar(p, '#periodChips') == [] and 'Left from before this period' in en[1] and 'Paid ahead' not in en[0] and 'This week' in en[2] and 'Last month' in en[2], en)
    ctx, p, errs = pay_page(mk_db(), fail='staff_deductions'); t = fill(p, 'E1', '2026-12-01', '2026-12-31')
    ok('اقتراح: فشلُ قراءة الخصومات يُعلَن', 'تعذّر تحميل' in t, t)
    # مراجعةُ 23/12: من ترك العمل من رابط التبويب · المستحقُّ حتى اليوم · المدفوعُ عن فترةٍ لاحقة · العملةُ القديمة
    ctx, p, errs = new_page(b, mk_db(), 'payouts.html?action=new&provider=E6'); p.wait_for_selector('#modalOverlay.show', timeout=W); p.wait_for_timeout(300)
    t = p.inner_text('#hintSuggest'); a = p.inner_text('#hintArrears'); ok('اقتراح: من ترك العمل: النافذةُ تفتح عليه، وباقيه بسطره (لا راتبَ عن هذا الشهر)', p.input_value('#fldProvider') == 'E6' and 'لا راتب مستحق عن هذه الفترة' in t and '4,000' in a, [p.input_value('#fldProvider'), t, a])
    p.click('#hintArrears'); p.wait_for_timeout(100); a = p.inner_text('#hintArrears'); ok('اقتراح: الضغطُ على الباقي يضيفه راتباً ولا يمحو نصَّه', '4,000' in a and '✓' in a and p.input_value('#fldAmount') == '4000' and p.input_value('#fldSalary') == '4000', a)
    p.evaluate("()=>{closeModal();openModal(doctors.find(function(x){return x._emp&&x._emp.id==='E2'}).id)}"); p.wait_for_timeout(200); t0 = p.inner_text('#hintSuggest')
    p.evaluate('applySuggestion()'); p.wait_for_timeout(100); t = p.inner_text('#hintSuggest'); ok('اقتراح: فتحُ النافذة والضغطُ عليه لا يمحوان نصَّه', '4,800' in t0 and '4,800' in t and p.input_value('#fldAmount') == '4800', [t0, t])
    db = mk_db(); ctx, p, errs = pay_page(db); t = fill(p, 'E1', '2026-12-01', '2026-12-31'); ok('اقتراح: يقول المستحقَّ حتى اليوم كما بالتقرير', 'المستحقّ حتى اليوم: 2,406' in t, t)
    t = fill(p, 'E2', '2026-12-01', '2026-12-31'); ok('اقتراح: سلفةُ الشهر القادم تُقال', 'مدفوع عن فترة لاحقة ولم يُحسم هنا: 5,000' in t, t)
    db = mk_db(); e1 = [x for x in db.t['clinic_employees'] if x['id'] == 'E1'][0]
    e1.update(monthly_salary=150, salary_currency='USD', salary_history=[{'from': '2026-12-12', 'amount': 15000, 'cur': 'SYP'}, {'from': '2027-01-01', 'amount': 150, 'cur': 'USD'}])
    ctx, p, errs = pay_page(db); t = fill(p, 'E1', '2026-12-01', '2026-12-31'); p.evaluate('applySuggestion()'); ok('اقتراح: شهرٌ قبل التحوّل للدولار بعملته', '6,277' in t and p.input_value('#fldAmount') == '6277' and p.evaluate("window.SyDentCurPick.read('fldAmount')") == 'SYP', t)
    t = fill(p, 'E1', '2027-01-01', '2027-01-31'); ok('اقتراح: … وباقيه بالليرة يُقال', '150' in t and 'باقٍ له من راتب سابق: 6,277' in t, t); ok('اقتراح: صفرُ خطأ JS بعد التعديل', not errs, errs[:3])
    ctx, p, errs = pay_page(db, lang='en'); fill(p, 'E1', '2027-01-01', '2027-01-31'); p.wait_for_timeout(400); a1 = left_ar(p, '#hintSuggest'); fill(p, 'E2', '2026-12-01', '2026-12-31'); p.wait_for_timeout(400)
    ok('اقتراح: الأسطرُ الجديدة بالإنجليزية', a1 == [] and left_ar(p, '#hintSuggest') == [] and 'later period' in p.inner_text('#hintSuggest'), [a1, p.inner_text('#hintSuggest')])

def s_tabs2(b):   # تبويبُ الأطباء والدفعةُ السريعة: قسمةُ الدفعة نفسُها، وحصّةُ «راتب + نسبة» تُسجَّل حصّةً
    db = mk_db(); db.t['ledger_sessions'] = []
    ctx, p, errs = new_page(b, db, 'provider-reports.html'); p.wait_for_function("typeof doctors!=='undefined'&&doctors.length>0&&typeof staffAccs!=='undefined'&&!!staffAccs.D2", timeout=W); p.wait_for_timeout(300)
    r = p.evaluate("[staffAccs.D2.start, _payoutShareOf({provider_id:'D2',period_start:'2026-11-16',period_end:'2026-12-31',amount:400,currency:'USD'}), !!staffAccs.D1]")
    ok('الأطباء: قسمةُ الدفعة من بداية الراتب (400 − 300)', r == ['2026-12-01', 100, False], r)
    for d, hyb in (('D2', True), ('D1', False)):
        n = len(W_(db, 'provider_payouts'))
        p.evaluate("(d)=>{openPayoutModal(d)}", d); p.wait_for_timeout(200)
        ok('الأطباء: التنبيهُ لصاحب «راتب + نسبة» وحده ' + d, (p.evaluate("document.getElementById('payoutShareNote').style.display") == 'block') == hyb)
        p.evaluate("()=>{var f=function(i,v){document.getElementById(i).value=v};f('payoutFrom','2026-12-01');f('payoutTo','2026-12-31');f('payoutAmount','70');return savePayout()}"); p.wait_for_timeout(300)
        w = W_(db, 'provider_payouts')[n:]; row = w[0][2] if w else {}
        ok('الأطباء: الدفعةُ السريعة ' + d, len(w) == 1 and row.get('amount') == 70 and row.get('breakdown_share') == (70 if hyb else None), w)
    ok('الأطباء: صفرُ خطأ JS', not errs, errs[:3])

def s_presets(b):   # 25/12/2026 — «هذا الأسبوع او هذا الشهر ويزبط التاريخ لحالو · الاسبوع من السبت للجمعة» + «ليش الاقتراح عم يطلع كبير». اليوم: الأربعاء 23/12/2026
    def pay_page(db, url='payouts.html', **kw):
        ctx, p, errs = new_page(b, db, url, **kw)
        p.wait_for_function("typeof doctors!=='undefined'&&doctors.length>0&&staffLeaves!==null", timeout=W); p.wait_for_timeout(300)
        return ctx, p, errs
    def pick(p, emp):
        p.evaluate("(e)=>{var d=doctors.find(function(x){return x.employeeId===e||x.doctorId===e||(x._emp&&x._emp.id===e)});var s=document.getElementById('fldProvider');s.value=d.id;s.dispatchEvent(new Event('change',{bubbles:true}));}", emp); p.wait_for_timeout(150)
    def per(p): return [val(p, 'fldPeriodStart'), val(p, 'fldPeriodEnd'), p.evaluate("Array.prototype.map.call(document.querySelectorAll('#periodChips .method-chip.active'),function(c){return c.dataset.preset}).join()")]
    def chip(p, k): p.click('#periodChips [data-preset="%s"]' % k); p.wait_for_timeout(150)
    def typed(p, a, z):
        p.evaluate("([a,z])=>{var f=document.getElementById('fldPeriodStart'),t=document.getElementById('fldPeriodEnd');f.value=a;t.value=z;t.dispatchEvent(new Event('change',{bubbles:true}));}", [a, z]); p.wait_for_timeout(150)
    db = mk_db(); ctx, p, errs = pay_page(db)
    p.click('.sd-page-head__actions [onclick*="openModal("]'); p.wait_for_selector('#modalOverlay.show', timeout=W)
    ok('أزرار: النافذةُ تفتح على «هذا الشهر»', per(p)[2] == 'month' and per(p)[0] == '2026-12-01', per(p))
    pick(p, 'E1'); ok('أزرار: شهرُ السكرتيرة من بداية راتبها 12/12 لآخره', per(p) == ['2026-12-12', '2026-12-31', 'month'] and '6,277' in p.inner_text('#hintSuggest'), [per(p), p.inner_text('#hintSuggest')])
    chip(p, 'week'); t = p.inner_text('#hintSuggest'); ok('أزرار: هذا الأسبوع = السبت 19 ← الجمعة 25 واقتراحُه 3,374', per(p) == ['2026-12-19', '2026-12-25', 'week'] and '3,374' in t and '13' in t, [per(p), t])
    chip(p, 'lastweek'); t = p.inner_text('#hintSuggest'); ok('أزرار: الأسبوع الماضي 12 ← 18 مسدَّد', per(p) == ['2026-12-12', '2026-12-18', 'lastweek'] and 'الاقتراح: 0' in t and not p.is_visible('#hintArrears'), [per(p), t])
    chip(p, 'lastmonth'); ok('أزرار: الشهر الماضي', per(p) == ['2026-11-01', '2026-11-30', 'lastmonth'], per(p))
    chip(p, 'week'); pick(p, 'D1'); ok('أزرار: الطبيبُ بالنسبة — أسبوعُه يقف عند اليوم', per(p) == ['2026-12-19', '2026-12-23', 'week'], per(p))
    pick(p, 'E2'); ok('أزرار: … ويعود كاملاً لصاحب الراتب', per(p) == ['2026-12-19', '2026-12-25', 'week'], per(p))
    pick(p, 'E1'); typed(p, '2027-01-01', '2027-01-31'); t = p.inner_text('#hintSuggest'); a = p.inner_text('#hintArrears')
    ok('بلاغُ المالك: الشهرُ القادم وحده 15,000 لا 21,283', per(p)[2] == '' and '15,000' in t.split('\n')[0] and '21,2' not in t and '24,6' not in t, t)
    ok('بلاغُ المالك: باقي كانون الأول سطرٌ مستقل يُضغط', '6,277' in a and 'اضغط لإضافته' in a, a)
    pick(p, 'E2'); ok('أزرار: تاريخٌ مكتوب باليد لا يتبدّل بتبديل الموظف', per(p) == ['2027-01-01', '2027-01-31', ''], per(p)); pick(p, 'E1')
    p.click('#hintSuggest'); p.wait_for_timeout(100); ok('الاقتراح: الضغطُ يضع 15,000 راتباً', p.input_value('#fldAmount') == '15000' and p.input_value('#fldSalary') == '15000', p.input_value('#fldAmount'))
    p.click('#hintArrears'); p.wait_for_timeout(100); p.click('#hintArrears'); p.wait_for_timeout(100)
    ok('الباقي: يُضاف مرّةً واحدة (21,277) وبندُه راتب', p.input_value('#fldAmount') == '21277' and p.input_value('#fldSalary') == '21277' and '✓' in p.inner_text('#hintArrears'), [p.input_value('#fldAmount'), p.inner_text('#hintArrears')])
    n = len(W_(db, 'provider_payouts')); p.evaluate("()=>{var a=document.getElementById('fldSalary');a.value='22000';a.dispatchEvent(new Event('input',{bubbles:true}));onBreakdownChange();}")
    p.click('#payModal .btn-save, #modalOverlay [onclick*="savePayout("]'); p.wait_for_selector('.sy-dialog-msg', timeout=W); m = p.inner_text('.sy-dialog-msg')
    ok('الزيادة: الحفظُ يسأل ويسمّي الفرق (723)', '723' in m and 'سلفة' in m and len(W_(db, 'provider_payouts')) == n, m)
    p.click('[data-sy-act="cancel"]'); p.wait_for_timeout(300); ok('الزيادة: «إلغاء» لا يكتب شيئاً والنافذةُ باقية', len(W_(db, 'provider_payouts')) == n and shown(p, 'modalOverlay'))
    p.evaluate("()=>{var a=document.getElementById('fldSalary');a.value='21277';onBreakdownChange();}")
    p.click('#modalOverlay [onclick*="savePayout("]'); until(p, lambda: len(W_(db, 'provider_payouts')) > n); p.wait_for_timeout(300)
    w = W_(db, 'provider_payouts')[n:]; row = w[0][2] if w else {}
    ok('الحفظ: المبلغُ المطابق يُحفظ بلا سؤال، راتباً صريحاً عن كانون الثاني', len(w) == 1 and row.get('amount') == 21277 and row.get('breakdown_salary') == 21277 and row.get('period_start') == '2027-01-01' and not p.is_visible('.sy-dialog-msg'), w)
    until(p, lambda: not shown(p, 'modalOverlay')); p.click('.sd-page-head__actions [onclick*="openModal("]'); p.wait_for_selector('#modalOverlay.show', timeout=W); pick(p, 'E1'); t = p.inner_text('#hintSuggest')
    ok('بعد الدفع: كانون الأول لا يُقترح ثانيةً (كان يعرض 6,277 مرّةً أخرى)', per(p) == ['2026-12-12', '2026-12-31', 'month'] and 'الاقتراح: 0' in t and 'دُفع زيادةً عن فترة لاحقة: 6,277' in t and not p.is_visible('#hintArrears'), t)
    typed(p, '2027-01-01', '2027-01-31'); t = p.inner_text('#hintSuggest'); ok('بعد الدفع: كانون الثاني مسدَّد بلا باقٍ', 'الاقتراح: 0' in t and not p.is_visible('#hintArrears'), t)
    ok('أزرار: صفرُ خطأ JS', not errs, errs[:3])
    # تعديلُ دفعةٍ محفوظة: فترتُها كما هي ولا زرَّ مضاء إلا إن طابق؛ الرابطُ بفترةٍ ممرَّرة لا يُستبدل
    ctx, p, errs = pay_page(mk_db()); p.evaluate("openEditModal('p1')"); p.wait_for_timeout(200)
    ok('تعديل: فترةُ الدفعة المحفوظة لا تُمسّ', per(p) == ['2026-12-12', '2026-12-18', ''], per(p))
    ctx, p, errs = new_page(b, mk_db(), 'payouts.html?action=new&provider=E1&from=2026-12-05&to=2026-12-20'); p.wait_for_selector('#modalOverlay.show', timeout=W); p.wait_for_timeout(300)
    ok('رابط: الفترةُ الممرَّرة تبقى', per(p) == ['2026-12-05', '2026-12-20', ''], per(p))
    ctx, p, errs = new_page(b, mk_db(), 'payouts.html?action=new&provider=E1'); p.wait_for_selector('#modalOverlay.show', timeout=W); p.wait_for_timeout(300)
    ok('رابط: زرُّ «تسجيل دفعة» من التقرير يفتح على شهرها من 12/12', per(p) == ['2026-12-12', '2026-12-31', 'month'] and '6,277' in p.inner_text('#hintSuggest'), per(p))
    # الشكل: هاتف وحاسوب × فاتح وداكن × عربي وإنجليزي
    for w_, h_, th, lg in ([(390, 844, 'dark', 'ar'), (390, 844, 'light', 'en'), (1366, 768, 'dark', 'en'), (1366, 768, 'light', 'ar')] if not SELF else [(390, 844, 'light', 'en')]):
        tag = 'شكل %d/%s/%s: ' % (w_, th, lg)
        ctx, p, errs = pay_page(mk_db(), w=w_, h=h_, theme=th, lang=lg); p.evaluate("openModal()"); p.wait_for_selector('#modalOverlay.show', timeout=W); pick(p, 'E1'); typed(p, '2027-01-01', '2027-01-31'); p.wait_for_timeout(400)
        ok(tag + 'لا تمريرَ أفقي والأزرارُ والسطران داخل النافذة', p.evaluate("document.documentElement.scrollWidth<=innerWidth+1") and p.evaluate(INSIDE + "('#periodChips .method-chip, #hintSuggest, #hintArrears','#modalOverlay .modal')") == [], p.evaluate(INSIDE + "('#periodChips .method-chip, #hintSuggest, #hintArrears','#modalOverlay .modal')"))
        ok(tag + 'الأزرارُ الأربعة ظاهرة ومقروءة', p.evaluate("Array.prototype.every.call(document.querySelectorAll('#periodChips .method-chip'),function(c){var r=c.getBoundingClientRect();return r.width>40&&r.height>=28&&c.scrollWidth<=c.clientWidth+1})") and p.locator('#periodChips .method-chip').count() == 4)
        if lg == 'en': ok(tag + 'لا عربيةَ بالأزرار والسطرين', left_ar(p, '#periodChips') == [] and left_ar(p, '#hintSuggest') == [] and left_ar(p, '#hintArrears') == [], [left_ar(p, '#periodChips'), left_ar(p, '#hintSuggest'), left_ar(p, '#hintArrears')])
        ok(tag + 'صفرُ خطأ JS', not errs, errs[:3])

def s_share(b):   # 25/12/2026 — «ابدا» على فصل رصيد الطبيب القديم: الاقتراحُ لحصّة الفترة وحدها، والقديمُ سطرٌ يُضاف بضغطة لبند «نسبة»
    S = lambda i, pid, d, c, cur='SYP': dict(id=i, doctor_id=UID, patient_id='P1', provider_id=pid, date=d, cost=c, currency=cur, status='completed', tooth_num=11, treatment_type='x', created_at=d + 'T10:00:00Z')
    def db_():
        db = mk_db(); db.t['ledger_sessions'] = [S('s1', 'D1', '2026-11-10', 10000), S('s2', 'D1', '2026-12-20', 20000), S('s3', 'D2', '2026-11-20', 500, 'USD'), S('s4', 'D2', '2026-12-20', 1000, 'USD')]
        db.t['provider_payouts'] = [x for x in db.t['provider_payouts'] if x.get('provider_id') is None]; return db
    def go(db, who, **kw):
        ctx, p, errs = new_page(b, db, 'payouts.html', **kw)
        p.wait_for_function("typeof doctors!=='undefined'&&doctors.length>0&&staffLeaves!==null&&sessions.length>=4", timeout=W); p.wait_for_timeout(300)
        p.evaluate("(e)=>{openModal(doctors.find(function(x){return x.doctorId===e||x.id===e}).id);setPayBasis('production');setPeriodPreset('month')}", who); p.wait_for_timeout(250); return ctx, p, errs
    db = db_(); ctx, p, errs = go(db, 'D1'); t = p.inner_text('#hintSuggest'); a = p.inner_text('#hintArrears')
    ok('نسبة: «هذا الشهر» = حصّةُ كانون الأول وحده 6,000 (كان 9,000)', '6,000' in t.split('\n')[0] and '9,000' not in t, t)
    ok('نسبة: باقي تشرين الثاني 3,000 بسطره', '3,000' in a and 'اضغط لإضافته' in a and p.is_visible('#hintArrears'), a)
    p.click('#hintArrears'); p.wait_for_timeout(100); p.click('#hintArrears'); p.wait_for_timeout(100)
    ok('نسبة: الضغطُ يضيف الاقتراحَ والباقي مرّةً واحدة لبند النسبة لا الراتب', p.input_value('#fldAmount') == '9000' and p.input_value('#fldShare') == '9000' and p.input_value('#fldSalary') in ('', '0'), [p.input_value('#fldAmount'), p.input_value('#fldShare'), p.input_value('#fldSalary')])
    n = len(W_(db, 'provider_payouts')); p.click('#modalOverlay [onclick*="savePayout("]'); until(p, lambda: len(W_(db, 'provider_payouts')) > n); p.wait_for_timeout(300); w = W_(db, 'provider_payouts')[n:]; row = w[0][2] if w else {}
    ok('نسبة: تُحفظ حصّةً صريحة', len(w) == 1 and row.get('amount') == 9000 and row.get('breakdown_share') == 9000 and row.get('breakdown_salary') == 0 and row.get('provider_id') == 'D1', w)
    until(p, lambda: not shown(p, 'modalOverlay')); p.evaluate("()=>{openModal(doctors.find(function(x){return x.doctorId==='D1'||x.id==='D1'}).id);setPeriodPreset('lastmonth')}"); p.wait_for_timeout(250); t = p.inner_text('#hintSuggest')
    ok('نسبة: تشرين الثاني لا يُقترح ثانيةً ويُقال لماذا', 'الاقتراح: 0' in t and 'فترة لاحقة: 3,000' in t and not p.is_visible('#hintArrears'), t)
    ok('نسبة: صفرُ خطأ JS', not errs, errs[:3])
    ctx, p, errs = go(db_(), 'D1'); p.evaluate("()=>{var a=document.getElementById('fldAmount');a.value='5000';a.dispatchEvent(new Event('input',{bubbles:true}));}"); p.click('#hintArrears'); p.wait_for_timeout(100)
    ok('نسبة: فوق مبلغٍ مكتوب باليد (5,000 + 3,000)', p.input_value('#fldAmount') == '8000' and p.input_value('#fldShare') == '8000', [p.input_value('#fldAmount'), p.input_value('#fldShare')])
    # راتب + نسبة: كلُّ باقٍ لبنده (راتب 300$ من 1/12؛ يُفتح على كانون الثاني)
    ctx, p, errs2 = go(db_(), 'D2'); p.evaluate("()=>{var f=document.getElementById('fldPeriodStart'),t=document.getElementById('fldPeriodEnd');f.value='2027-01-01';t.value='2027-01-31';t.dispatchEvent(new Event('change',{bubbles:true}));}"); p.wait_for_timeout(200)
    t = p.inner_text('#hintSuggest'); a = p.inner_text('#hintArrears'); ok('راتب + نسبة: كانون الثاني 300$ وحده، والباقي مفصَّل (راتب 300 + نسبة 300)', '300' in t.split('\n')[0] and '600' in a and 'راتب 300 + نسبة 300' in a, [t, a])
    p.click('#hintArrears'); p.wait_for_timeout(100); ok('راتب + نسبة: كلُّ جزءٍ لبنده وبالدولار', [float(p.input_value(i) or 0) for i in ('#fldAmount', '#fldSalary', '#fldShare')] == [900, 600, 300] and p.evaluate("window.SyDentCurPick.read('fldAmount')") == 'USD', [p.input_value('#fldAmount'), p.input_value('#fldSalary'), p.input_value('#fldShare')])
    ok('راتب + نسبة: صفرُ خطأ JS', not errs2, errs2[:3])
    for w_, h_, th, lg in ([(390, 844, 'dark', 'ar'), (390, 844, 'light', 'en'), (1366, 768, 'dark', 'en'), (1366, 768, 'light', 'ar')] if not SELF else [(390, 844, 'light', 'en')]):
        for who in ('D1', 'D2'):
            ctx, p, errs = go(db_(), who, w=w_, h=h_, theme=th, lang=lg)
            if who == 'D2': p.evaluate("()=>{var f=document.getElementById('fldPeriodStart'),t=document.getElementById('fldPeriodEnd');f.value='2027-01-01';t.value='2027-01-31';t.dispatchEvent(new Event('change',{bubbles:true}));}")
            p.wait_for_timeout(400); tag = 'شكل الحصّة %s %d/%s/%s: ' % (who, w_, th, lg)
            ok(tag + 'السطران داخل النافذة بلا تمريرٍ أفقي', p.is_visible('#hintArrears') and p.evaluate("document.documentElement.scrollWidth<=innerWidth+1") and p.evaluate(INSIDE + "('#hintSuggest, #hintArrears','#modalOverlay .modal')") == [])
            if lg == 'en': ok(tag + 'لا عربية', left_ar(p, '#hintArrears') == [] and left_ar(p, '#hintSuggest') == [], [p.inner_text('#hintArrears'), p.inner_text('#hintSuggest')])
            if SHOT: p.evaluate("document.getElementById('hintSuggest').scrollIntoView({block:'center'})"); p.wait_for_timeout(150); p.locator('#modalOverlay .modal').screenshot(path='/tmp/sh_%s_%d_%s.png' % (who, w_, lg))
            ok(tag + 'صفرُ خطأ JS', not errs, errs[:3])

SCEN = {'cycle': s_cycle, 'share': s_share, 'presets': s_presets, 'suggest': s_suggest, 'tabs2': s_tabs2, 'tab': s_tab, 'start': s_start, 'deduct': s_deduct, 'roles': s_roles, 'emp': s_emp, 'print': s_print, 'looks': s_looks}
RS, PR, PY = 'rpt-staff.js', 'provider-reports.html', 'payouts.html'
MUTANTS = [
    ('الأسبوعُ بين شهرين بلا تفسير', 'cycle', RS, "    h += splitHtml(p);   //", "    //"),
    ('الفصلُ بلا ترجمة', 'cycle', RS, "en('راتب الأسبوع بين شهرين: ', 'The week’s salary spans two months: ')", "'راتب الأسبوع بين شهرين: '"),
    ('الاقتراحُ بلا الرصيد', 'suggest', PY, "salaryPart = ledger.split.per;", ""),
    ('الاقتراحُ الرصيدُ كلُّه (بلاغُ المالك)', 'presets', PY, "var per = Math.min(Math.max(0, R(L.main.balance - Math.max(0, pb.balance))), total);", "var per = total;"),
    ('رصيدُ الطبيب القديم يُجمع بالاقتراح', 'share', PY, "PR.roundCur(balance - Math.max(0, priorShare), sugCur)", "balance"),
    ('باقي النسبة يُسجَّل راتباً', 'share', PY, "if (addShr > 0) $('fldShare').value  = R((Number($('fldShare').value) || 0) + addShr);", "if (addShr > 0) $('fldSalary').value  = R((Number($('fldSalary').value) || 0) + addShr);"),
    ('حصّةٌ دُفعت لاحقاً تُقترح ثانيةً', 'share', PY, "      if (!(p.from > periodEnd)) return;\n", "      return;\n"),
    ('باقي الاثنين بلا ترجمة', 'share', 'i18n-en.js', "\\(راتب ([\\d,.]+) \\+ نسبة", "\\(راتبٌ ([\\d,.]+) \\+ نسبة"),
    ('ما دُفع لاحقاً يُقترح ثانيةً', 'presets', PY, "var total = cap === null ? owed : Math.min(owed, Math.max(0, cap));", "var total = owed;"),
    ('الأسبوعُ من الأحد', 'presets', PY, "var sat = d - (new Date(y, m, d).getDay() + 1) % 7;", "var sat = d - new Date(y, m, d).getDay();"),
    ('حصّةُ الطبيب لأيامٍ لم تأتِ', 'presets', PY, "} else if (to > today) to = today;", "}"),
    ('الشهرُ قبل بداية الراتب', 'presets', PY, "if (st && st > from && st <= to) from = st;", ""),
    ('الزرُّ لا يتبع الموظف', 'presets', PY, "    _applyPeriodPreset(_p);   //", "    //"),
    ('تاريخٌ باليد يبقي الزرَّ مضاءً', 'presets', PY, "  _periodPreset = ''; _syncPeriodChips();\n  updateSuggestion();", "  updateSuggestion();"),
    ('تعديلُ دفعةٍ يضيء زراً', 'presets', PY, "  _periodPreset = ''; _syncPeriodChips();\n  $('fldPaidAt').value      = _payoutDay(po)", "  _periodPreset = 'week'; _syncPeriodChips();\n  $('fldPaidAt').value      = _payoutDay(po)"),
    ('الباقي القديم بلا سطر', 'presets', PY, "  el.style.display = 'block';\n}\n/* كلُّ جزءٍ يُضاف", "}\n/* كلُّ جزءٍ يُضاف"),
    ('الباقي يُضاف مرّتين', 'presets', PY, "  if (el.dataset.applied === '1') { showToast('الباقي مضاف إلى هذه الدفعة'); return; }\n", ""),
    ('الزيادةُ تُحفظ بلا سؤال', 'presets', PY, "  if (_over > 0) {\n", "  if (false) {\n"),
    ('«إلغاء» يحفظ', 'presets', PY, "    if (!_go) return;\n", ""),
    ('الفترةُ الممرَّرة تُستبدل', 'presets', PY, "_periodPreset = (!prefillFrom && !prefillTo && !$('filterFrom').value && !$('filterTo').value) ? _cyclePreset(_prov0) : '';", "_periodPreset = 'month';"),
    ('الباقي بلا ترجمة', 'presets', 'i18n-en.js', "  [/^➕ باقٍ له من قبل هذه الفترة: ", "  [/^➕➕ باقٍ له من قبل هذه الفترة: "),
    ('الاقتراحُ بيوم التسديد', 'suggest', PY, "{ byPeriod: true, exclude: excludeId || null }", "{ exclude: excludeId || null }"),
    ('الخصوماتُ لا تُحمَّل', 'suggest', PY, "    loadLeaves(),\n    loadStaffDeds()\n", "    loadLeaves()\n"),
    ('الغيابُ يُخصم مرّتين', 'suggest', PY, "  if (inLedger) {\n", "  if (false) {\n"),
    ('فشلُ الخصومات صامتٌ بالاقتراح', 'suggest', PY, "if (ledger.partial) warnings.push({ code: 'staff_extras_unavailable' });", ""),
    ('الاقتراحُ بلا ترجمة', 'suggest', 'i18n-en.js', "['راتب الفترة من', 'Salary for the period from'], ", ""),
    ('من ترك العمل لا يُفتح له', 'suggest', PY, "$('fldShowInactive').checked = !!(_preP && _preP.is_active === false);", "$('fldShowInactive').checked = false;"),
    ('مبدّلُ العملة يمحو الاقتراح', 'suggest', PY, "hint.dataset.sugcur = (sug", "hint.dataset.cur = (sug"),
    ('شهرٌ قديم بعملة اليوم', 'suggest', PY, "if (ledger && isSal) salCur = ledger.cur;", ""),
    ('الحصّةُ تُسجَّل راتباً', 'tabs2', PR, "if (_payoutIsHybrid(provId)) payload.breakdown_share = amount;", ""),
    ('قسمتان بين التبويبين', 'tabs2', PR, "if (_acc && !(po.period_end && po.period_end < _acc.start)) return", "if (false) return"),
    ('التبديلُ بلا كتابة', 'cycle', RS, ".update({ pay_cycle: c }).eq('id', id).eq('owner_id', u)", ".select('id').eq('id', id).eq('owner_id', u)"),
    ('التبديلُ بلا نطاق المالك', 'cycle', RS, ".update({ pay_cycle: c }).eq('id', id).eq('owner_id', u)", ".update({ pay_cycle: c }).eq('id', id)"),
    ('الشهرُ يختفي بالأسبوعي', 'cycle', RS, "      if (M && x) h +=", "      if (false) h +="),
    ('السهمُ لا ينقل', 'cycle', RS, "S.view[id] = q.from; }", "}"),
    ('الدفعةُ من فترةٍ سابقة على الحالية', 'cycle', RS, "(p && p.state !== 'now' ? ", "(false ? "),
    ('اليومُ يبقى الأمس', 'cycle', RS, "S.model.day !== today()) draw(); }", "false) draw(); }"),
    ('القسيمةُ بلا عيادة', 'cycle', RS, "((S.data && S.data.clinic) ?", "(false ?"),
    ('النافذةُ دائماً على الشهر', 'cycle', PY, "? _cyclePreset(_prov0) : '';", "? 'month' : '';"),
    ('زرُّ المالك يتبدّل بالموظف', 'cycle', PY, "    if (!_presetPicked) {", "    if (true) {"),
    ('نافذةُ الموظف لا تحفظ الدورة', 'cycle', 'employees.html', "upd.pay_cycle = plan.cycle;", ";"),
    ('زرُّ الدورة بلا ترجمة', 'looks', RS, "seg('week', 'أسبوعي', 'Weekly')", "seg('week', 'أسبوعيٌّ', 'أسبوعيٌّ')"),
    ('الاختيارُ يرتدّ بالنتّ الضعيف', 'cycle', 'employees.html', "if (!$('ePayCycle').dataset.picked) $('ePayCycle').value", "$('ePayCycle').value"),
    ('الكشفُ يفيض على 320', 'cycle', PR, "@media (max-width:359px){ .sl-per", "@media (max-width:1px){ .sl-per"),
    ('الفلاترُ تبقى', 'tab', PR, 'body[data-rpt-tab="staff"] #presetRow,body[data-rpt-tab="staff"] .filters-bar{display:none !important;}', ''),
    ('العملةُ الأخرى صامتة', 'tab', RS, "r.now.foreign.forEach(function (f) {", "[].forEach(function (f) {"),
    ('زرُّ الدفعة بلا صاحب', 'tab', RS, "action=new&provider=' + encodeURIComponent(r.payTo)", "action=new'"),
    ('البدايةُ بلا نطاق المالك', 'start', RS, ".update({ salary_start: d }).eq('id', r.id).eq('owner_id', u)", ".update({ salary_start: d }).eq('id', r.id)"),
    ('البدايةُ بلا سجلّ', 'start', RS, "audit('employee.salary_start'", "void ('employee.salary_start'"),
    ('خصمٌ بلا مبلغ', 'deduct', RS, "if (!(v.amount > 0)) return dedErr(", "if (false) return dedErr("),
    ('«سبب آخر» بلا نص', 'deduct', RS, "if (reason === 'other' && !note)", "if (false)"),
    ('خصمٌ قبل البداية', 'deduct', RS, "if (d < r.now.start) return dedErr", "if (false) return dedErr"),
    ('خصمٌ بالمستقبل', 'deduct', RS, "if (d > today()) return dedErr", "if (false) return dedErr"),
    ('يومُ الغياب بلا سؤال', 'deduct', RS, "if (S.ded.mode === 'days' && LG().overlapsAbsence(r.acc, d)", "if (false && LG().overlapsAbsence(r.acc, d)"),
    ('الرصيدُ لا يتبع الخصم', 'deduct', RS, "toast(x ? '✅ تم تعديل الخصم' : '✅ تم تسجيل الخصم');\n      await load();", "toast('');"),
    ('التعديلُ يضيف صفاً', 'deduct', RS, "if (x) q = await", "if (false) q = await"),
    ('الحذفُ بلا سؤال', 'deduct', RS, "if (!await window.SyDialog.confirm({ title: 'حذف الخصم'", "if (false && !await window.SyDialog.confirm({ title: 'حذف الخصم'"),
    ('ملاحظةٌ غير مهرَّبة', 'deduct', RS, "'<div class=\"sub\">' + esc(t[2]) + '</div>' : '') + acts", "'<div class=\"sub\">' + t[2] + '</div>' : '') + acts"),
    ('التبويبُ للطبيب', 'roles', PR, "if (t === 'staff' && window.SyDentLock && window.SyDentLock.isDoctor()) t = 'prov';", ""),
    ('المحاسبُ ممنوع', 'roles', RS, "return !L || L.isOwner() || (typeof L.isAccountant === 'function' && L.isAccountant());", "return !L || L.isOwner();"),
    ('أزرارُ الكتابة بالقراءة', 'roles', PR, '[onclick*="staffDedOpen("],', ''),
    ('فشلُ الخصومات صامت', 'roles', RS, "for (var i = 0; i < 4; i++) if (rs[i].error) throw rs[i].error;", "for (var i = 0; i < 3; i++) if (rs[i].error) throw rs[i].error;"),
    ('فشلُ الإجازات صامت', 'roles', RS, "if (!rs[4] || !rs[4].ok) throw new Error('staff_leaves');", ""),
    ('التأريخُ لا يُحفظ', 'emp', 'employees.html', "if (h.length) upd.salary_history = h;", ""),
    ('«يسري من» لا يظهر', 'emp', 'employees.html', "$('salaryFromRow').style.display = on ? '' : 'none';", ""),
    ('بدايةُ الجديد لا تُحفظ', 'emp', 'employees.html', "if (plan.start && plan.start !== r.data.salary_start) upd.salary_start = plan.start;", ""),
    ('البدايةُ تُكتب كلَّ حفظ', 'emp', 'employees.html', "if (plan.start && plan.start !== r.data.salary_start)", "if (plan.start)"),
    ('الطباعةُ تحمل وسوماً', 'print', RS, "color:#666;\">' + esc(t[2]) + '</div>'", "color:#666;\">' + t[2] + '</div>'"),
    ('Excel تبويبٍ آخر', 'print', PR, "if (rptTab === 'staff') return window.SyRptStaff.exportXlsx();", ""),
    ('التبويباتُ خارج الشاشة', 'looks', PR, "@container (max-width:1200px){\n  .rpt-tabs{", "@container (max-width:720px){\n  .rpt-tabs{"),
    ('تبويبٌ بلا ترجمة', 'looks', 'i18n-en.js', '  "💵 رواتب الموظفين": "💵 Staff salaries",\n', ''),
    ('سببٌ بلا ترجمة', 'looks', RS, "'<option value=\"' + q[0] + '\" data-en=\"' + q[2] + '\">'", "'<option value=\"' + q[0] + '\">'"),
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
                except Exception as e: ok(k + ': السيناريو أكمل بلا استثناء', False, repr(e)[:300])
                close_all()
            b.close()
            for f in FAILS: print('FAIL', f)
            print(('✅' if not FAILS else '❌') + ' «رواتب الموظفين» على الصفحات الحقيقية: %d/%d' % (N[0] - len(FAILS), N[0]) + ((' — ' + ' ‖ '.join(f[:160] for f in FAILS[:4])) if FAILS else ''))
            sys.exit(0 if not FAILS else 1)
        dead = [t for t, sc, f, a, r in MUTANTS if a not in open(os.path.join(ROOT, f), encoding='utf-8').read()]
        if dead: print('❌ «رواتب الموظفين»: طفراتٌ بلا مرساة: ' + ' ‖ '.join(dead)); sys.exit(1)
        alive = []
        for title, scen, fname, a, r in MUTANTS:
            MUT.clear(); MUT[fname] = (a, r); FAILS.clear()
            try: SCEN[scen](b)
            except Exception as e: FAILS.append(repr(e)[:120])
            close_all()
            if not FAILS: print('  ✗ طفرةٌ لم تعضّ:', title); alive.append(title)
        b.close()
        print(('✅' if not alive else '❌') + ' «رواتب الموظفين» على الصفحات الحقيقية: %d/%d طفرات تعضّ' % (len(MUTANTS) - len(alive), len(MUTANTS)) + ((' — لم تعضّ: ' + ' ‖ '.join(alive)) if alive else ''))
        sys.exit(0 if not alive else 1)
