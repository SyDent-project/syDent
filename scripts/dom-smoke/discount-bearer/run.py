#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""M286 ج1 — «مَن يتحمّل الخصم؟» على الصفحات الحقيقية بمتصفحٍ حقيقي فوق قاعدةٍ بالذاكرة (عُدّة ../e2e/backend.py).
طلبُ المالك (20/12/2026): «مو المفروض عند وضع الخصم يسأل هل يشمل نسبة او اجر الطبيب ام عالعيادة فقط؟» ثم «موافق ابدا».
  modal  — قائمةُ الجلسات (المنجزة المسعَّرة غير المتابعة بما بقي منها) · السؤالُ لطبيبٍ بنسبة غير المالك بافتراضه · التلميحُ بالأرقام ·
           الحفظُ يرسل الجلسة والاختيار بلا طبيب (القاعدةُ تأخذه من الجلسة) · صفُّ الخصم يقول مَن يتحمّل ·
           المالكُ وراتبُ الثابت بلا سؤال · بلا جلسة ⇒ كالسابق · الاسترداد بلا جلسة · ما يتجاوز المتبقي يُوقف بلا كتابة
  emp    — صفحةُ الموظفين: الاختيارُ الافتراضي بقيمته المحفوظة · تغييرُه يُكتب لبطاقة الطبيب وحدها · بلا تغيير لا كتابة
  looks  — هاتف/حاسوب × فاتح/داكن × عربي/إنجليزي: الخياراتُ الثلاثة داخل النافذة · لا تمريرَ أفقي · لا نصَّ عربياً بالإنجليزية
--self-test: كلُّ طفرةٍ (ملفٌ يُخدَّم معدَّلاً) يجب أن تُسقط سيناريوها."""
import os, sys, json, time, datetime, re
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, '..', 'e2e'))
try:
    from playwright.sync_api import sync_playwright
except ImportError:
    print('⏭️  playwright غير مثبت — تخطّي مثبت «مَن يتحمّل الخصم»'); sys.exit(0)
from backend import *
SELF = '--self-test' in sys.argv
PORT = 8896 + (1 if SELF else 0)
serve(PORT)
BASE = 'http://127.0.0.1:%d/' % PORT
FAILS, N, CTXS, MUT = [], [0], [], {}
W = 6000 if SELF else 15000
class Bite(Exception): pass
def ok(tag, c, info=''):
    N[0] += 1
    if not c:
        FAILS.append(tag + (' — ' + str(info)[:260] if info != '' else ''))
        if SELF: raise Bite(tag)
def day(n): return (datetime.date.today() + datetime.timedelta(days=n)).isoformat()

def link_trigger(db):
    """مرآةُ trg_session_link_account_adjustments (M286) على جداول الذاكرة: الطبيبُ من الجلسة · الاختيارُ افتراضاً «العيادة»."""
    def f(row):
        sid = row.get('session_id')
        if not sid: return
        s = next((x for x in db.rows('ledger_sessions') if x['id'] == sid), None)
        row['provider_id'] = s.get('provider_id') if s else None
        row['bearer'] = row.get('bearer') or 'clinic'
    return f

def mk_db():
    db = base_db()
    db.t['clinic_doctors'][0].update({'compensation_model': 'percentage', 'discount_bearer': 'provider'})   # المالكُ بنموذج القاعدة الافتراضي — ولا يُسأل عنه أبداً
    db.t['clinic_doctors'] += [
        {'id': 'D1', 'owner_id': UID, 'name': 'د. سامر الأحمد', 'is_owner': False, 'is_active': True, 'provider_type': 'doctor', 'color': '#7c3aed', 'compensation_model': 'percentage', 'share_percent': 30, 'discount_bearer': 'shared'},
        {'id': 'D2', 'owner_id': UID, 'name': 'د. ريم', 'is_owner': False, 'is_active': True, 'provider_type': 'doctor', 'color': '#f59e0b', 'compensation_model': 'salary', 'share_percent': None, 'discount_bearer': 'clinic'},
        {'id': 'D3', 'owner_id': UID, 'name': 'د. هاني', 'is_owner': False, 'is_active': True, 'provider_type': 'doctor', 'color': '#16a34a', 'compensation_model': 'hybrid', 'share_percent': 20, 'discount_bearer': 'clinic'}]
    S = lambda sid, st, d, cost, prov, **kw: dict({'id': sid, 'doctor_id': UID, 'patient_id': 'P1', 'type': 'تاج', 'treatment_key': 'crown', 'description': 'السن رقم 36 — تاج',
                                                  'cost': cost, 'currency': 'SYP', 'date': d, 'status': st, 'tooth_num': '36', 'surface': 'WHOLE', 'provider_id': prov,
                                                  'created_at': d + 'T09:00:00Z', 'appointment_id': None, 'parent_id': None}, **kw)
    db.t['ledger_sessions'] = [
        S('S1', 'completed', day(-3), 100000, 'D1'),
        S('S2', 'completed', day(-5), 40000, 'D0', type='حشوة', tooth_num='14', description='السن رقم 14 — حشوة'),
        S('S3', 'planned', day(4), 60000, 'D1', tooth_num='37', description='السن رقم 37 — تاج'),
        S('S4', 'completed', day(-1), 0, 'D1', parent_id='S1', type='متابعة — تاج', tooth_num=None, surface=None, treatment_key=None, description='تجربة'),
        S('S5', 'completed', day(-8), 30000, 'D2', type='تنظيف', tooth_num=None, surface=None, treatment_key=None, description='تنظيف'),
        S('S6', 'completed', day(-9), 50000, 'D3', type='حشوة', tooth_num='26', description='السن رقم 26 — حشوة'),
        S('S7', 'completed', day(-12), 20000, 'D1', type='حشوة', tooth_num='15', description='السن رقم 15 — حشوة'),
    ]
    db.t['account_adjustments'] = [   # S7 خُصم كاملاً سابقاً — لا يُعرض · وخصمٌ قديم بلا جلسة
        {'id': 'AJ1', 'doctor_id': UID, 'patient_id': 'P1', 'kind': 'discount', 'amount': 20000, 'currency': 'SYP', 'date': day(-12), 'session_id': 'S7', 'provider_id': 'D1', 'bearer': 'clinic', 'note': None, 'created_at': day(-12) + 'T10:00:00Z'},
        {'id': 'AJ0', 'doctor_id': UID, 'patient_id': 'P1', 'kind': 'discount', 'amount': 5000, 'currency': 'SYP', 'date': day(-20), 'session_id': None, 'provider_id': None, 'bearer': None, 'note': 'قديم', 'created_at': day(-20) + 'T10:00:00Z'}]
    db.t['ledger_payments'] = []; db.t['payment_splits'] = []
    db.defaults['account_adjustments'] = link_trigger(db)
    db.rpc['realloc_patient_splits'] = lambda a: []
    return db

def new_page(b, db, url, w=1366, h=768, theme='light', lang='ar'):
    ctx = context(b, db, w, h, theme=theme, lang=lang); CTXS.append(ctx)
    def serve_mut(rt):
        name = rt.request.url.split('?')[0].split('/')[-1]
        if name in MUT:
            src = open(os.path.join(ROOT, name), encoding='utf-8').read(); a, r = MUT[name]
            if a not in src: raise RuntimeError('طفرةٌ بلا مرساة: ' + name)
            return rt.fulfill(status=200, content_type='text/html; charset=utf-8' if name.endswith('.html') else ('text/css; charset=utf-8' if name.endswith('.css') else 'application/javascript; charset=utf-8'), body=src.replace(a, r))
        return rt.fallback()
    ctx.route('http://127.0.0.1:%d/**' % PORT, serve_mut)
    p = ctx.new_page(); p.set_default_timeout(15000); errs = []
    p.on('pageerror', lambda e: errs.append(str(e)[:200]))
    p.goto(BASE + url, wait_until='domcontentloaded')
    return ctx, p, errs
def until(p, fn, ms=W):
    t = time.time() + ms / 1000.0
    while time.time() < t:
        try:
            if fn(): return True
        except Exception: pass
        p.wait_for_timeout(120)
    return False
def open_card(b, db, w=1366, h=768, theme='light', lang='ar'):
    ctx, p, errs = new_page(b, db, 'patient-profile.html?id=P1', w, h, theme, lang)
    p.wait_for_function("typeof sessions !== 'undefined' && sessions.length > 0 && typeof CLINIC_DOCTORS !== 'undefined' && CLINIC_DOCTORS.length >= 4", timeout=30000)
    p.wait_for_timeout(400)
    p.evaluate("(function(){window.__toasts=[];var o=window.showToast;window.showToast=function(m){window.__toasts.push(String(m));return o&&o.apply(this,arguments);};})()")
    return ctx, p, errs
def open_adj(p):
    p.evaluate("openAdjustmentModal()")
    p.wait_for_function("document.getElementById('adjModal').classList.contains('open') || document.getElementById('adjModal').classList.contains('show')", timeout=W)
    p.wait_for_timeout(150)
def state(p):
    return p.evaluate("""({opts:[].map.call(document.getElementById('adjSession').options,function(o){return o.value}),
        sessShown:getComputedStyle(document.getElementById('adjSessionGroup')).display!=='none',
        ask:getComputedStyle(document.getElementById('adjBearerGroup')).display!=='none',
        picked:(document.querySelector('input[name="adjBearer"]:checked')||{}).value||null,
        hint:document.getElementById('adjBearerHint').innerText, shint:document.getElementById('adjSessionHint').innerText})""")
def pick(p, sid): p.select_option('#adjSession', sid); p.wait_for_timeout(120)
def adj_posts(db): return [w for w in db.writes if w[0] == 'account_adjustments' and w[1] == 'POST']
def toasts(p): return p.evaluate("window.__toasts || []")
def save(p): p.click('#adjModalSaveBtn')

def s_modal(b):
    db = mk_db(); ctx, p, errs = open_card(b, db)
    sel = [q.get('select', '') for t, q in db.reads if t == 'clinic_doctors']
    ok('modal: البطاقةُ تقرأ نموذجَ الأجر والنسبة والافتراض مع الأطباء', any(all(c in x for c in ('compensation_model', 'share_percent', 'discount_bearer')) for x in sel), sel)
    open_adj(p); st = state(p)
    ok('modal: الجلساتُ المؤهّلة وحدها: المنجزة المسعَّرة غير المتابعة بما بقي منها — الأحدثُ أولاً',
       st['opts'] == ['', 'S1', 'S2', 'S5', 'S6'], st['opts'])
    ok('modal: بلا جلسة وللمريض جلساتُ أطباء بنسبة ⇒ لا سؤال، والسطرُ يطلب الجلسة', not st['ask'] and 'اختر الجلسة' in st['shint'], st)
    pick(p, 'S1'); st = state(p)
    ok('modal: جلسةُ طبيبٍ بنسبة ⇒ السؤالُ يظهر بافتراض بطاقته («مشترك»)', st['ask'] and st['picked'] == 'shared', st)
    ok('modal: سطرُ المتبقي على الجلسة', '100,000' in st['shint'], st['shint'])
    p.fill('#adjAmount', '10000'); p.wait_for_timeout(120); st = state(p)
    ok('modal: سطرُ الجلسة يتبع المبلغ وهو يُكتب: 100,000 ← بعد هذا الخصم 90,000', 'بعد هذا الخصم' in st['shint'] and '100,000' in st['shint'] and '90,000' in st['shint'], st['shint'])
    p.fill('#adjAmount', '120000'); p.wait_for_timeout(120)
    RED = p.evaluate("(function(){var x=document.createElement('span');x.style.color='var(--red)';document.body.appendChild(x);var c=getComputedStyle(x).color;x.remove();return c;})()")
    sh = p.evaluate("(function(){var h=document.getElementById('adjSessionHint');return {t:h.innerText,c:getComputedStyle(h).color};})()")
    ok('modal: أكبرُ من المتبقي ⇒ السطرُ أحمر قبل الحفظ', 'أكبر من المتبقي' in sh['t'] and sh['c'] == RED, [sh, RED])
    p.fill('#adjAmount', ''); p.wait_for_timeout(120)
    sh = p.evaluate("(function(){var h=document.getElementById('adjSessionHint');return {t:h.innerText,c:getComputedStyle(h).color};})()")
    ok('modal: مسحُ المبلغ يعيد السطرَ العادي بلونه', 'بعد خصوماتها' in sh['t'] and sh['c'] != RED, [sh, RED])
    o1 = p.evaluate("document.getElementById('adjSession').options[1].text")
    ok('modal: المتبقي قبل اسم الطبيب بنص الخيار (لا يُقصّ إلى «000»)', o1.index('100,000') < o1.index('سامر'), o1)
    p.fill('#adjAmount', '10000'); p.wait_for_timeout(120); st = state(p)
    ok('modal: التلميحُ بالأرقام: 30% من 10,000 = 3,000 من حصته', '30%' in st['hint'] and '3,000' in st['hint'] and 'سامر' in st['hint'], st['hint'])
    p.check('input[name="adjBearer"][value="provider"]'); p.wait_for_timeout(100); st = state(p)
    ok('modal: «الطبيب كاملاً» ⇒ ينقص الخصمُ كلُّه', 'كاملاً' in st['hint'] and '10,000' in st['hint'], st['hint'])
    p.check('input[name="adjBearer"][value="clinic"]'); p.wait_for_timeout(100)
    ok('modal: «العيادة فقط» ⇒ حصتُه لا تتأثر', 'لا تتأثر' in state(p)['hint'], state(p)['hint'])
    p.check('input[name="adjBearer"][value="provider"]')
    save(p)
    ok('modal: الحفظُ يكتب', until(p, lambda: len(adj_posts(db)) == 1), db.writes[-3:])
    body = adj_posts(db)[0][2]
    ok('modal: الحمولةُ: الجلسة والاختيار، بلا طبيب (القاعدةُ تأخذه من الجلسة)', body.get('session_id') == 'S1' and body.get('bearer') == 'provider' and 'provider_id' not in body
       and body.get('kind') == 'discount' and float(body.get('amount')) == 10000 and body.get('currency') == 'SYP', body)
    ok('modal: النافذةُ أُغلقت', until(p, lambda: not p.evaluate("document.getElementById('adjModal').classList.contains('open')")))
    p.evaluate("switchTabByName && switchTabByName('payments')"); p.wait_for_timeout(300)
    row = p.evaluate("document.getElementById('adjustmentsContent').innerText")
    ok('modal: صفُّ الخصم يقول جلسته ومَن يتحمّله', 'تاج' in row and 'على د. سامر الأحمد كاملاً' in row, row)
    ok('modal: الخصمُ القديم بلا جلسة بلا سطرٍ جديد', 'قديم' in row, row)
    # المتبقي بعد الحفظ: 90,000
    open_adj(p); pick(p, 'S1')
    ok('modal: المتبقي يُحسب بعد الخصم الجديد', '90,000' in state(p)['shint'], state(p)['shint'])
    p.fill('#adjAmount', '95000'); save(p); p.wait_for_timeout(400)
    ok('modal: ما يتجاوز المتبقي يُوقف بلا كتابة', len(adj_posts(db)) == 1 and any('أكبر من المتبقي' in t for t in toasts(p)), toasts(p))
    # المالك ⇒ بلا سؤال، ويُحفظ «العيادة»
    pick(p, 'S2'); st = state(p)
    ok('modal: جلسةُ المالك ⇒ لا سؤال', not st['ask'], st)
    p.fill('#adjAmount', '4000'); save(p)
    ok('modal: جلسةُ المالك تُحفظ «على العيادة»', until(p, lambda: len(adj_posts(db)) == 2) and adj_posts(db)[1][2].get('session_id') == 'S2' and adj_posts(db)[1][2].get('bearer') == 'clinic', adj_posts(db)[-1:])
    until(p, lambda: not p.evaluate("document.getElementById('adjModal').classList.contains('open')"))
    # راتبٌ ثابت ⇒ بلا سؤال · راتب + نسبة ⇒ سؤالٌ بافتراضه
    open_adj(p); pick(p, 'S5')
    ok('modal: راتبٌ ثابت وحده ⇒ لا سؤال (لا حصة تنقص)', not state(p)['ask'], state(p))
    pick(p, 'S6'); st = state(p)
    ok('modal: راتب + نسبة ⇒ السؤالُ بافتراضه («العيادة»)', st['ask'] and st['picked'] == 'clinic', st)
    # بلا جلسة وللمريض جلسةُ طبيبٍ بنسبة (S1 · S6) ⇒ يُوقف الحفظ (21/12)
    pick(p, ''); p.fill('#adjAmount', '1500'); save(p); p.wait_for_timeout(400)
    ok('modal: بلا جلسة وللمريض جلساتُ أطباء بنسبة ⇒ يُوقف بلا كتابة', len(adj_posts(db)) == 2 and any('اختر الجلسة' in t for t in toasts(p)), [len(adj_posts(db)), toasts(p)[-2:]])
    p.evaluate("closeModal('adjModal')"); p.wait_for_timeout(150)
    # الاسترداد ⇒ لا جلسة ولا سؤال حتى لو اختيرت جلسةٌ قبل تبديل النوع[-1:])
    open_adj(p); pick(p, 'S1'); p.select_option('#adjKind', 'refund'); p.wait_for_timeout(150); st = state(p)
    ok('modal: الاسترداد يُخفي الجلسة والسؤال', not st['sessShown'] and not st['ask'], st)
    p.fill('#adjAmount', '2000'); save(p)
    ok('modal: الاسترداد يُحفظ بلا جلسة ولا اختيار (لا يُطلب له جلسة)', until(p, lambda: len(adj_posts(db)) == 3) and adj_posts(db)[2][2].get('kind') == 'refund' and adj_posts(db)[2][2].get('session_id') is None and adj_posts(db)[2][2].get('bearer') is None, adj_posts(db)[-1:])
    until(p, lambda: not p.evaluate("document.getElementById('adjModal').classList.contains('open')"))
    # إعدامُ الدين يُسأل عنه أيضاً
    open_adj(p); p.select_option('#adjKind', 'write_off'); p.wait_for_timeout(100); pick(p, 'S1')
    ok('modal: «إعدام الدين» يُسأل عنه كالخصم', state(p)['sessShown'] and state(p)['ask'], state(p))
    aud = [w for w in db.writes if w[0] == 'audit_log']
    ok('modal: سجلُّ النشاطات يحمل الجلسةَ ومَن يتحمّل', any('"bearer": "provider"' in json.dumps(w[2], ensure_ascii=False) and '"session_id": "S1"' in json.dumps(w[2], ensure_ascii=False) for w in aud), [w[2] for w in aud][:1])
    ok('modal: صفرُ خطأ JS', not errs, errs[:3])
    ctx.close()

def s_nolink(b):
    # جلساتُ المالك والراتب الثابت وحدها (أو لا جلسات) ⇒ بلا جلسة يبقى مسموحاً كالسابق تماماً
    db = mk_db(); db.t['ledger_sessions'] = [x for x in db.t['ledger_sessions'] if x['id'] in ('S2', 'S5', 'S3')]
    ctx, p, errs = open_card(b, db); open_adj(p); st = state(p)
    ok('nolink: جلساتُ المالك/الراتب وحدها ⇒ السطرُ العادي بلا إلزام', 'اربط' in st['shint'] and 'اختر الجلسة' not in st['shint'], st['shint'])
    p.fill('#adjAmount', '1500'); save(p)
    ok('nolink: بلا جلسة ⇒ الحمولةُ كالسابق (لا جلسة ولا اختيار)', until(p, lambda: len(adj_posts(db)) == 1) and adj_posts(db)[0][2].get('session_id') is None and adj_posts(db)[0][2].get('bearer') is None, adj_posts(db))
    ok('nolink: صفرُ خطأ JS', not errs, errs[:3])
    ctx.close()
    # جلسةُ طبيبٍ بنسبة خُصمت كلُّها (لم يبقَ منها شيء) ⇒ لا تُلزم
    db = mk_db(); db.t['ledger_sessions'] = [x for x in db.t['ledger_sessions'] if x['id'] in ('S2', 'S7')]
    ctx, p, errs = open_card(b, db); open_adj(p)
    ok('nolink: جلسةُ طبيبٍ بنسبة لم يبقَ منها شيء ⇒ لا إلزام', 'اختر الجلسة' not in state(p)['shint'], state(p)['shint'])
    ctx.close()

def s_curneed(b):
    # عيادةٌ بعملتين: جلساتُ طبيب النسبة بالليرة وحدها ⇒ خصمٌ بالدولار بلا جلسة مسموح؛ وبالليرة يُطلب الربط (مراجعة 21/12)
    db = mk_db(); db.t['ledger_sessions'] = [x for x in db.t['ledger_sessions'] if x['id'] in ('S1', 'S2')]
    for x in db.t['ledger_sessions']:
        if x['id'] == 'S2': x['currency'] = 'USD'; x['cost'] = 100
    ctx, p, errs = open_card(b, db)
    p.evaluate("window.SyDentCurrency.setMulti(true)"); open_adj(p)
    pills = p.evaluate("document.querySelectorAll('#adjModal .cur-pick button').length")
    ok('curneed: النافذةُ بمبدّل العملتين', pills == 2, pills)
    ok('curneed: بالليرة وللمريض جلسةُ طبيبٍ بنسبة بالليرة ⇒ يُطلب الربط', 'اختر الجلسة' in state(p)['shint'], state(p)['shint'])
    p.click('#adjModal .cur-pick button[data-curval="USD"]'); p.wait_for_timeout(150)
    ok('curneed: تبديلُ العملة إلى الدولار والمبلغُ فارغ ⇒ يعود السطرُ العادي فوراً', 'اختر الجلسة' not in state(p)['shint'] and 'اربط' in state(p)['shint'], state(p)['shint'])
    p.fill('#adjAmount', '10'); save(p)
    ok('curneed: خصمٌ بالدولار بلا جلسة يُحفظ (لا جلسةَ نسبةٍ بالدولار)', until(p, lambda: len(adj_posts(db)) == 1) and adj_posts(db)[0][2].get('currency') == 'USD' and adj_posts(db)[0][2].get('session_id') is None, adj_posts(db))
    until(p, lambda: not p.evaluate("document.getElementById('adjModal').classList.contains('open')"))
    open_adj(p); p.click('#adjModal .cur-pick button[data-curval="USD"]'); p.wait_for_timeout(100)
    p.click('#adjModal .cur-pick button[data-curval="SYP"]'); p.wait_for_timeout(150)
    ok('curneed: والرجوعُ إلى الليرة يعيد الطلب', 'اختر الجلسة' in state(p)['shint'], state(p)['shint'])
    p.fill('#adjAmount', '500'); save(p); p.wait_for_timeout(400)
    ok('curneed: وبالليرة بلا جلسة يُوقف', len(adj_posts(db)) == 1 and any('اختر الجلسة' in t for t in toasts(p)), toasts(p)[-2:])
    ok('curneed: صفرُ خطأ JS', not errs, errs[:3])
    ctx.close()

def s_emp(b):
    db = mk_db()
    db.t['clinic_employees'] = [{'id': 'E0', 'owner_id': UID, 'name': 'د. أيهم', 'role': 'owner', 'doctor_id': None, 'is_active': True, 'has_system_access': True, 'sort_order': 0},
                                {'id': 'E1', 'owner_id': UID, 'name': 'د. سامر الأحمد', 'role': 'doctor', 'doctor_id': 'D1', 'is_active': True, 'has_system_access': False, 'provider_type': 'doctor',
                                 'compensation_model': 'percentage', 'share_percent': 30, 'sort_order': 1}]
    ctx, p, errs = new_page(b, db, 'employees.html')
    p.wait_for_function("document.querySelectorAll('.emp-card').length >= 2", timeout=30000)
    p.evaluate("openEditModal('E1')"); p.wait_for_timeout(300)
    v = p.evaluate("({v:document.getElementById('eDocDiscountBearer').value, shown:!!document.getElementById('eDocDiscountBearer').offsetParent})")
    ok('emp: الاختيارُ الافتراضي يظهر بقيمته المحفوظة', v['shown'] and v['v'] == 'shared', v)
    n0 = len([w for w in db.writes if w[0] == 'clinic_doctors' and 'discount_bearer' in (w[2] or {})])
    p.click('#saveBtn'); until(p, lambda: not p.evaluate("document.getElementById('empModal').classList.contains('show')")); p.wait_for_timeout(300)
    ok('emp: حفظٌ بلا تغيير الاختيار لا يكتبه', len([w for w in db.writes if w[0] == 'clinic_doctors' and 'discount_bearer' in (w[2] or {})]) == n0)
    p.evaluate("openEditModal('E1')"); p.wait_for_timeout(300)
    p.select_option('#eDocDiscountBearer', 'provider'); p.click('#saveBtn')
    w = lambda: [x for x in db.writes if x[0] == 'clinic_doctors' and x[1] == 'PATCH' and (x[2] or {}).get('discount_bearer') == 'provider']
    ok('emp: تغييرُه يُكتب لبطاقة الطبيب وحدها', until(p, lambda: len(w()) == 1) and w()[0][3].get('id') == 'eq.D1' and w()[0][3].get('owner_id') == 'eq.' + UID, w())
    ok('emp: القيمةُ بالبطاقة', next(d for d in db.rows('clinic_doctors') if d['id'] == 'D1').get('discount_bearer') == 'provider')
    p.evaluate("openEditModal('E1')"); p.wait_for_timeout(300)
    p.select_option('#eDocCompensation', 'salary'); p.wait_for_timeout(100)
    ok('emp: راتبٌ ثابت ⇒ الاختيارُ يختفي مع النسبة', not p.evaluate("!!document.getElementById('eDocDiscountBearer').offsetParent"))
    ok('emp: صفرُ خطأ JS', not errs, errs[:3])
    ctx.close()

def s_looks(b, w, h, theme, lang):
    tag = 'looks[%d %s %s]' % (w, theme, lang)
    db = mk_db(); ctx, p, errs = open_card(b, db, w, h, theme, lang)
    open_adj(p); pick(p, 'S1'); p.fill('#adjAmount', '10000'); p.wait_for_timeout(200)
    box = p.evaluate("""(function(){var m=document.querySelector('#adjModal .modal-box').getBoundingClientRect(),out=[];
        document.querySelectorAll('#adjBearer label').forEach(function(l){var r=l.getBoundingClientRect();if(!(r.width>40&&r.left>=m.left-0.5&&r.right<=m.right+0.5))out.push(Math.round(r.left)+'-'+Math.round(r.right));});
        var s=document.getElementById('adjModalSaveBtn').getBoundingClientRect();
        return {bad:out,n:document.querySelectorAll('#adjBearer label').length,l:m.left,r:m.right,vw:innerWidth,save:s.left>=m.left-0.5&&s.right<=m.right+0.5,
                doc:document.documentElement.scrollWidth}})()""")
    ok(tag + ': الخياراتُ الثلاثة وزرُّ الحفظ داخل النافذة، والنافذةُ داخل الشاشة', box['n'] == 3 and not box['bad'] and box['save'] and box['l'] >= -0.5 and box['r'] <= box['vw'] + 0.5 and box['doc'] <= box['vw'] + 1, box)
    if w < 500:
        tops = p.evaluate("[].map.call(document.querySelectorAll('#adjBearer label'),function(l){return Math.round(l.getBoundingClientRect().top)})")
        ok(tag + ': على الهاتف الخياراتُ عمودٌ واحد', len(set(tops)) == 3, tops)
    if lang == 'en':
        txt = p.evaluate("""(function(){var m=document.querySelector('#adjModal .modal-box').cloneNode(true);
            m.querySelectorAll('#adjSession, textarea').forEach(function(x){x.remove()});   /* أسماءُ الجلسات والأطباء بياناتُ العيادة */
            return m.innerText.replace(/د\\. سامر الأحمد/g,'')})()""")
        ok(tag + ': لا نصَّ عربياً بالنافذة (خارج بيانات العيادة)', not re.search(r'[؀-ۿ]', txt), re.findall(r'[^\n]*[؀-ۿ][^\n]*', txt)[:4])
        ok(tag + ': السؤالُ وخياراتُه بالإنجليزية', 'Who bears the discount?' in txt and 'The clinic only' in txt and 'The doctor in full' in txt, txt)
    ok(tag + ': صفرُ خطأ JS', not errs, errs[:3])
    ctx.close()

# ── ج2 (21/12/2026): التوزيعُ بسعر الجلسة بعد خصوماتها · التقارير · الرواتب ──
def fifo_db():
    db = mk_db()
    db.t['ledger_sessions'] = [s for s in db.t['ledger_sessions'] if s['id'] in ('S1', 'S6')]
    for s in db.t['ledger_sessions']:
        s['cost'] = 100000
    db.t['ledger_sessions'][0]['date'] = day(-10)   # S1 · D1 (نسبة 30%) — الأقدم
    db.t['ledger_sessions'][1]['date'] = day(-5)    # S6 · D3 (راتب + نسبة 20%) — الأحدث
    db.t['account_adjustments'] = []
    db.t['ledger_payments'] = [{'id': 'PY1', 'doctor_id': UID, 'patient_id': 'P1', 'amount': 190000, 'currency': 'SYP', 'date': day(-1), 'method': 'cash',
                                'created_at': day(-1) + 'T10:00:00Z', 'manual_allocation': False}]
    db.t['payment_splits'] = [
        {'id': 'SP1', 'doctor_id': UID, 'patient_id': 'P1', 'payment_id': 'PY1', 'session_id': 'S1', 'provider_id': 'D1', 'amount': 100000, 'is_unearned': False, 'currency': 'SYP', 'payment_date': day(-1)},
        {'id': 'SP2', 'doctor_id': UID, 'patient_id': 'P1', 'payment_id': 'PY1', 'session_id': 'S6', 'provider_id': 'D3', 'amount': 90000, 'is_unearned': False, 'currency': 'SYP', 'payment_date': day(-1)}]
    calls = []
    def realloc(a):
        calls.append(a)
        db.t['payment_splits'] = [dict(r, id='N%d' % i, patient_id=a.get('p_patient_id'), doctor_id=UID) for i, r in enumerate(a.get('p_splits') or [])]
        return db.t['payment_splits']
    db.rpc['realloc_patient_splits'] = realloc
    return db, calls
def split_by(rows):
    out = {}
    for r in rows:
        k = r.get('session_id') or 'unearned'
        out[k] = out.get(k, 0) + float(r.get('amount') or 0)
    return out

def s_fifo(b):
    db, calls = fifo_db(); ctx, p, errs = open_card(b, db)
    p.evaluate("window.SyDialog = window.SyDialog || {}; window.SyDialog.confirm = function(){ return Promise.resolve(true); }")
    open_adj(p); pick(p, 'S1'); p.fill('#adjAmount', '10000'); p.check('input[name="adjBearer"][value="shared"]'); save(p)
    ok('fifo: حفظُ خصمٍ مربوط يعيد التوزيع', until(p, lambda: len(calls) >= 1), len(calls))
    by = split_by(calls[-1].get('p_splits') or []) if calls else {}
    ok('fifo: 190,000 ⇒ 90,000 للجلسة المخصومة و100,000 لجلسة الطبيب الآخر (لا يسقط النقصُ عليه)', by.get('S1') == 90000 and by.get('S6') == 100000 and not by.get('unearned'), by)
    p.evaluate("switchTabByName && switchTabByName('payments')"); p.wait_for_timeout(300)
    chips = p.evaluate("[].map.call(document.querySelectorAll('[data-test^=\"pp-session-paid-\"]'), e => e.getAttribute('data-test'))")
    ok('fifo: الجلستان «مدفوع» — المخصومةُ بسعرها بعد الخصم', chips.count('pp-session-paid-full') == 2 and 'pp-session-paid-partial' not in chips, chips)
    adj_id = next(a['id'] for a in db.rows('account_adjustments') if a.get('session_id') == 'S1')
    n = len(calls)
    p.evaluate("delAdjustment('%s')" % adj_id)
    ok('fifo: حذفُه يعيد التوزيع بالسعر كاملاً', until(p, lambda: len(calls) > n), len(calls))
    by = split_by(calls[-1].get('p_splits') or []) if len(calls) > n else {}
    ok('fifo: بعد الحذف 100,000 للأقدم و90,000 للأحدث (كما قبل)', by.get('S1') == 100000 and by.get('S6') == 90000, by)
    ok('fifo: صفرُ خطأ JS', not errs, errs[:3])
    ctx.close()

def rep_db(bearer):
    db = mk_db()
    s1 = next(s for s in db.t['ledger_sessions'] if s['id'] == 'S1')
    s1['date'] = day(-10)
    db.t['ledger_sessions'] = [s1]
    db.t['account_adjustments'] = [{'id': 'AX', 'doctor_id': UID, 'patient_id': 'P1', 'kind': 'discount', 'amount': 10000, 'currency': 'SYP', 'date': day(-9),
                                    'session_id': 'S1', 'provider_id': 'D1', 'bearer': bearer, 'note': None, 'created_at': day(-9) + 'T10:00:00Z',
                                    'ledger_sessions': {'date': day(-10)}}]
    db.t['ledger_payments'] = [{'id': 'PY1', 'doctor_id': UID, 'patient_id': 'P1', 'amount': 90000, 'currency': 'SYP', 'date': day(-8), 'method': 'cash', 'created_at': day(-8) + 'T10:00:00Z'}]
    db.t['payment_splits'] = [{'id': 'SP1', 'doctor_id': UID, 'patient_id': 'P1', 'payment_id': 'PY1', 'session_id': 'S1', 'provider_id': 'D1', 'amount': 90000, 'is_unearned': False,
                               'currency': 'SYP', 'payment_date': day(-8), 'ledger_payments': {'date': day(-8)}, 'ledger_sessions': {'status': 'completed'}}]
    db.t['provider_payouts'] = []; db.t['lab_orders'] = []
    db.t['clinic_employees'] = [{'id': 'E0', 'owner_id': UID, 'name': 'د. أيهم', 'role': 'owner', 'doctor_id': None, 'is_active': True, 'has_system_access': True, 'sort_order': 0},
                                {'id': 'E1', 'owner_id': UID, 'name': 'د. سامر الأحمد', 'role': 'doctor', 'doctor_id': 'D1', 'is_active': True, 'has_system_access': False,
                                 'provider_type': 'doctor', 'compensation_model': 'percentage', 'share_percent': 30, 'sort_order': 1}]
    return db

def s_reports(b):
    # المتوقَّع بنسبة 30% على جلسة 100,000 بخصم 10,000 قُبض بعده 90,000
    want = {('clinic', 'production'): 30000, ('shared', 'production'): 27000, ('provider', 'production'): 20000,
            ('clinic', 'collection'): 30000, ('shared', 'collection'): 27000, ('provider', 'collection'): 20000}
    for bearer in ('clinic', 'shared', 'provider'):
        db = rep_db(bearer)
        ctx, p, errs = new_page(b, db, 'provider-reports.html?from=%s&to=%s' % (day(-30), day(0)))
        p.wait_for_function("typeof doctors !== 'undefined' && doctors.length >= 2 && typeof provAdjs !== 'undefined' && provAdjs.length === 1", timeout=30000)
        p.wait_for_timeout(300)
        for basis in ('production', 'collection'):
            p.evaluate("setBasis('%s')" % basis); p.wait_for_timeout(400)
            got = p.evaluate("(function(){ var d = doctors.find(function(x){ return x.id === 'D1'; }); return computePayout(d, computeProviderStats('D1')); })()")
            ok('reports[%s · %s]: حصةُ د. سامر %s' % (bearer, basis, want[(bearer, basis)]), abs(got - want[(bearer, basis)]) < 0.01, got)
            if basis == 'production':
                card = p.evaluate("""(function(){ var c = [].find.call(document.querySelectorAll('.prov-card'), function(x){ return /سامر/.test(x.innerText); });
                    var a = c && c.querySelector('.payout-box .amt'); return a ? a.innerText : ''; })()""")
                ok('reports[%s]: البطاقةُ تعرضها' % bearer, ('{:,}'.format(want[(bearer, basis)])) in card, card)
            L = p.evaluate("(function(){ var d = doctors.find(function(x){ return x.id === 'D1'; }); var L = buildProviderLedger(d); return { due: L.due, disc: L.entries.filter(function(e){ return e.kind === 'disc'; }).map(function(e){ return [e.label, e.amt]; }), adj: L.entries.filter(function(e){ return e.kind === 'adj'; }).length }; })()")
            exp_line = abs(want[(bearer, basis)] - (30000 if basis == 'production' else 27000)) > 0.01
            ok('reports[%s · %s]: كشفُ الحساب يذكر الخصم بسطرٍ واحد ويطابق المستحق بلا «تسوية»' % (bearer, basis),
               (len(L['disc']) == 1) == exp_line and L['adj'] == 0 and abs(L['due'] - want[(bearer, basis)]) < 0.01, L)
        ok('reports[%s]: صفرُ خطأ JS' % bearer, not errs, errs[:3])
        ctx.close()

def s_payouts(b):
    for bearer, want, cut in (('shared', 27000, 3000), ('provider', 20000, 10000), ('clinic', 30000, 0)):
        db = rep_db(bearer)
        ctx, p, errs = new_page(b, db, 'payouts.html')
        p.wait_for_function("typeof doctors !== 'undefined' && doctors.length >= 1 && typeof provAdjs !== 'undefined' && provAdjs !== null", timeout=30000)
        p.wait_for_timeout(300)
        r = p.evaluate("(function(){ var d = doctors.find(function(x){ return x.doctorId === 'D1'; }); var s = computeSuggestion(d, '%s', '%s', null); return { share: s.share, cut: s.meta.discCut, txt: _suggestionDetail(s, 'ل.س') }; })()" % (day(-30), day(0)))
        ok('payouts[%s]: الاقتراح %s' % (bearer, want), abs(r['share'] - want) < 0.01 and abs((r['cut'] or 0) - cut) < 0.01, r)
        ok('payouts[%s]: سطرُ التفصيل يقول الخصم حين يوجد' % bearer, ('خصومات مرضاه' in r['txt']) == (cut > 0), r['txt'])
        ok('payouts[%s]: صفرُ خطأ JS' % bearer, not errs, errs[:3])
        ctx.close()

def s_display(b):
    # ج3 — العرض: صفُّ البطاقة · جدولُ التفاصيل · القسيمة · CSV · الإنجليزية
    cases = (('provider', 'production', 'ينقص بخصومات المرضى', '10,000', '−'), ('shared', 'production', 'ينقص بخصومات المرضى', '3,000', '−'),
             ('clinic', 'collection', 'يُضاف تعويضاً عن خصومات المرضى', '3,000', '+'), ('clinic', 'production', None, None, None))
    for bearer, basis, lbl, amt, sign in cases:
        db = rep_db(bearer)
        ctx, p, errs = new_page(b, db, 'provider-reports.html?from=%s&to=%s' % (day(-30), day(0)))
        p.wait_for_function("typeof doctors !== 'undefined' && doctors.length >= 2 && typeof provAdjs !== 'undefined' && provAdjs.length === 1", timeout=30000)
        p.evaluate("setBasis('%s')" % basis); p.wait_for_timeout(500)
        tag = 'display[%s · %s]' % (bearer, basis)
        row = p.evaluate("(function(){ var r = document.querySelector('[data-test=pr-disc-row]'); return r ? r.innerText : null; })()")
        if lbl is None:
            ok(tag + ': لا صفَّ حين لا أثر', row is None, row)
        else:
            ok(tag + ': صفُّ البطاقة «%s» %s%s' % (lbl, sign, amt), bool(row) and lbl in row and amt in row and sign in row, row)
            nxt = p.evaluate("(function(){ var r = document.querySelector('[data-test=pr-disc-row]'); var n = r && r.nextElementSibling; return n ? n.innerText : ''; })()")
            ok(tag + ': بعده مباشرةً «مستحق الفترة» ويذكر الخصومات', 'مستحق الفترة' in nxt and 'خصومات المرضى' in nxt, nxt)
        p.evaluate("showDetails('D1')"); p.wait_for_timeout(400)
        det = p.evaluate("document.getElementById('detailsBody').innerText")
        if lbl is None:
            ok(tag + ': التفاصيل بلا جدول خصومات', 'خصومات المرضى على جلساته' not in det, det[-200:])
        else:
            ok(tag + ': التفاصيل فيها الجدول والمريض والأثر', 'خصومات المرضى على جلساته' in det and 'سامر خليل' in det and amt in det, det[-300:])
        p.evaluate("closeModal('detailsModal')")
        rows = p.evaluate("buildCsvRows()")
        hi = rows[0].index('أثر خصومات المرضى'); r1 = next((r for r in rows[1:] if 'سامر' in str(r[1])), None)
        want = {'provider': -10000, 'shared': -3000}.get(bearer, 3000 if basis == 'collection' else 0)
        ok(tag + ': CSV عمودُه %s' % want, r1 is not None and abs((r1[hi] or 0) - want) < 0.01 and rows[0][hi + 1] == 'مستحق الفترة', r1 and r1[hi])
        if lbl:
            slip = p.evaluate("""(function(){ var html = ''; var o = window.open; window.open = function(){ return { document: { write: function(h){ html += h; }, close: function(){} }, focus: function(){}, print: function(){} }; };
                try { printSlip('D1'); } finally { window.open = o; } return html; })()""")
            ok(tag + ': القسيمةُ فيها الجدول بألوانٍ صريحة', 'خصومات المرضى على جلساته' in slip and ('#c2410c' in slip or '#15803d' in slip) and 'var(--' not in slip.split('خصومات المرضى على جلساته')[1][:3000], len(slip))
        ok(tag + ': صفرُ خطأ JS', not errs, errs[:3])
        ctx.close()
    # الإنجليزية + الجوال الداكن: لا عربيَّ متبقٍّ بالصفّ والجدول
    db = rep_db('shared')
    ctx, p, errs = new_page(b, db, 'provider-reports.html?from=%s&to=%s' % (day(-30), day(0)), 390, 844, 'dark', 'en')
    p.wait_for_function("typeof doctors !== 'undefined' && doctors.length >= 2 && typeof provAdjs !== 'undefined' && provAdjs.length === 1", timeout=30000)
    p.wait_for_timeout(900)
    row = p.evaluate("(function(){ var r = document.querySelector('[data-test=pr-disc-row]'); return r ? r.innerText : ''; })()")
    ok('display[en]: الصفُّ مترجم', 'Less patient discounts' in row and 'shared ×1' in row and not re.search('[\u0600-\u06FF]', row), row)
    p.evaluate("showDetails('D1')"); p.wait_for_timeout(900)
    t = p.evaluate("(function(){ var b = document.getElementById('detailsBody'); var tbs = b.querySelectorAll('table'); var t = tbs[tbs.length - 1]; var h = t ? t.previousElementSibling : null; return (h && h.previousElementSibling ? h.previousElementSibling.innerText + ' | ' + h.innerText : '') + ' | ' + (t ? t.querySelector('thead').innerText + ' | ' + t.querySelector('tbody').innerText.replace(/سامر خليل/g, '') : ''); })()")
    ok('display[en]: الجدولُ مترجم (عدا اسم المريض)', 'Patient discounts on their sessions' in t and 'Who bears it' in t and 'Shared by their share' in t and not re.search('[\u0600-\u06FF]', t), t)
    sw = p.evaluate("(function(){ var b = document.getElementById('detailsBody'); return b.scrollWidth <= b.clientWidth + 1 || getComputedStyle(b).overflowX === 'auto'; })()")
    ok('display[en · 390]: لا يتجاوز عرضَ الجوال بلا تمرير', sw, sw)
    p.screenshot(path='/tmp/display-en-390-dark.png')
    ok('display[en]: صفرُ خطأ JS', not errs, errs[:3])
    ctx.close()

SCEN = {'modal': s_modal, 'nolink': s_nolink, 'curneed': s_curneed, 'display': s_display, 'emp': s_emp, 'fifo': s_fifo, 'reports': s_reports, 'payouts': s_payouts,
        'looks': lambda b: [s_looks(b, *a) for a in ((390, 844, 'dark', 'en'), (1280, 800, 'light', 'ar'), (1366, 768, 'dark', 'ar'), (390, 844, 'light', 'ar'))]}
PP = 'patient-profile.html'
MUTANTS = [
    ('القائمةُ تعرض المخطّطة', 'modal', PP, "return s && (s.status || 'completed') === 'completed' && !s.parent_id", "return s && !s.parent_id"),
    ('السؤالُ للمالك', 'modal', PP, "return !!(doc && !doc.is_owner && (", "return !!(doc && ("),
    ('بلا افتراض البطاقة', 'modal', PP, "var def = adjBearerOf(doc.discount_bearer);", "var def = 'clinic';"),
    ('الجلسةُ لا تُرسل', 'modal', PP, "session_id: adjSess ? adjSess.s.id : null,", "session_id: null,"),
    ('الاختيارُ لا يُرسل', 'modal', PP, "      bearer: adjBearer,", "      bearer: null,"),
    ('الاسترداد يأخذ الجلسة', 'modal', PP, "var adjSess = (kind === 'refund') ? null : _adjPickedSession();", "var adjSess = _adjPickedSession();"),
    ('بلا إيقاف ما يتجاوز المتبقي', 'modal', PP, "if (adjSess && amount > adjSess.left + 0.005) {", "if (false) {"),
    ('الصفُّ بلا مَن يتحمّل', 'modal', PP, " + _adjLinkHtml(a) + ", " + "),
    ('البطاقةُ لا تقرأ الأعمدة', 'modal', 'pp-core.js', ", compensation_model, share_percent, share_history, discount_bearer')", "')"),
    ('الافتراضيُّ لا يُحفظ', 'emp', 'employees.html', "try { await _saveDiscountBearer(_m286DocId); }", "try { }"),
    ('الافتراضيُّ لا يُقرأ', 'emp', 'employees.html', "if ($('eDocDiscountBearer')) $('eDocDiscountBearer').value = _discountBearerOf(linkedDoc && linkedDoc.discount_bearer);", ""),
    ('يُكتب بلا تغيير', 'emp', 'employees.html', "if (orig && _discountBearerOf(orig.discount_bearer) === want) return;", ""),
    ('الخياراتُ صفٌّ لا يلتفّ', 'looks', PP, ".adj-bearer{display:flex;flex-wrap:wrap;gap:6px;}", ".adj-bearer{display:flex;flex-wrap:nowrap;gap:6px;} .adj-bearer label{min-width:200px !important;}"),
    ('السؤالُ بلا ترجمة', 'looks', 'i18n-en.js', '  "مَن يتحمّل الخصم؟": "Who bears the discount?",\n', ''),
    ('التوزيعُ بالسعر كاملاً', 'fifo', PP, "buildFifoSplits(payForFifo, _fifoSessions, accumulated)", "buildFifoSplits(payForFifo, sessions, accumulated)"),
    ('لا إعادةَ توزيعٍ بعد الحفظ', 'fifo', PP, "    if (res.data.session_id) await reallocatePatientFunds();\n", ""),
    ('لا إعادةَ توزيعٍ بعد الحذف', 'fifo', PP, "  if (orig && orig.session_id) await reallocatePatientFunds();", ""),
    ('الشارةُ بالسعر كاملاً', 'fifo', PP, "    var sessCost = _sessDue(s);   // M286 ج2: بعد خصوماتها المربوطة\n    var fullyPaid", "    var sessCost = parseFloat(s.cost) || 0;\n    var fullyPaid"),
    ('التقاريرُ تتجاهل الخصم', 'reports', 'provider-reports.html', "getShareBase(stats) * sharePct / 100 + disc\n", "getShareBase(stats) * sharePct / 100\n"),
    ('التقاريرُ لا تحمّله', 'reports', 'provider-reports.html', "    try { L.provAdjs = await _fetchProvAdjs(from, to); }", "    try { L.provAdjs = []; }"),
    ('كشفُ الحساب بلا سطره', 'reports', 'provider-reports.html', "  _discountItems(d).forEach(function(it){", "  [].forEach(function(it){"),
    ('الرواتبُ تتجاهله', 'payouts', 'payouts.html', "      _evs.push({ date: a.date, amt: -c });\n", ""),
    ('الرواتبُ لا تحمّله', 'payouts', 'payouts.html', "    loadProvAdjs(),\n", ""),
    ('البطاقةُ بلا صفّ الخصم', 'display', 'provider-reports.html', "          + discHtml\n", ""),
    ('التفاصيلُ بلا جدول', 'display', 'provider-reports.html', "    + _discountTableHtml(d, false);\n  openModal('detailsModal');", "    ;\n  openModal('detailsModal');"),
    ('القسيمةُ بلا جدول', 'display', 'provider-reports.html', "    + _discountTableHtml(d, true)   /* M286 ج3 */\n", ""),
    ('CSV بلا العمود', 'display', 'provider-reports.html', "_csvNum(getShareBase(st)), _csvNum(_discountDelta(d)), _csvNum(due)", "_csvNum(getShareBase(st)), _csvNum(due)"),
    ('الجدولُ بلا ترجمة', 'display', 'i18n-en.js', '  "مَن يتحمّل": "Who bears it",\n', ''),
    ('بلا جلسة مسموحٌ دائماً', 'modal', PP, "  if (!adjSess && kind !== 'refund' && _adjNeedsSession()) {", "  if (false) {"),
    ('بلا جلسة ممنوعٌ دائماً', 'nolink', PP, "  if (!adjSess && kind !== 'refund' && _adjNeedsSession()) {", "  if (!adjSess && kind !== 'refund') {"),
    ('العملةُ تُهمَل', 'curneed', PP, "return adjNeedsSession(adjEligibleSessions(sessions, adjustments), _adjDocById, cur);", "return adjNeedsSession(adjEligibleSessions(sessions, adjustments), _adjDocById, 'SYP');"),
    ('تبديلُ العملة لا يعيد الرسم', 'curneed', PP, "_cr.addEventListener('click', function () { setTimeout(onAdjAmountInput, 0); });", "void 0;"),
    ('سطرُ التفصيل غائب', 'payouts', 'payouts.html', "  if ((m.discCut || 0) > 0.004) {   // M286 ج2", "  if (false) {   // M286 ج2"),
]

if __name__ == '__main__':
    with sync_playwright() as pw:
        b = pw.chromium.launch()
        if not SELF:
            only = [a for a in sys.argv[1:] if a in SCEN]
            for k in (only or SCEN):
                try: SCEN[k](b)
                except Exception as e: ok(k + ': السيناريو أكمل بلا استثناء', False, repr(e)[:300])
                while CTXS:
                    try: CTXS.pop().close()
                    except Exception: pass
            b.close()
            for f in FAILS: print('FAIL', f)
            print(('✅' if not FAILS else '❌') + ' «مَن يتحمّل الخصم» على الصفحات الحقيقية: ' + str(N[0] - len(FAILS)) + '/' + str(N[0]) + ((' — ' + ' ‖ '.join(str(f)[:160] for f in FAILS[:4])) if FAILS else ''))
            sys.exit(0 if not FAILS else 1)
        bit = 0; alive = []
        dead = [t for t, sc, f, a, r in MUTANTS if a not in open(os.path.join(ROOT, f), encoding='utf-8').read()]
        if dead:
            for t in dead: print('  ✗ طفرةٌ بلا مرساة:', t)
            print('❌ «مَن يتحمّل الخصم» على الصفحات الحقيقية: %d طفرة بلا مرساة' % len(dead)); sys.exit(1)
        for title, scen, fname, a, r in MUTANTS:
            MUT.clear(); MUT[fname] = (a, r); FAILS.clear(); N[0] = 0
            try: SCEN[scen](b)
            except Exception as e: FAILS.append('exception ' + repr(e)[:120])
            while CTXS:
                try: CTXS.pop().close()
                except Exception: pass
            if FAILS: bit += 1
            else: print('  ✗ طفرةٌ لم تعضّ:', title); alive.append(title)
        b.close()
        print(('✅' if bit == len(MUTANTS) else '❌') + ' «مَن يتحمّل الخصم» على الصفحات الحقيقية: %d/%d طفرات تعضّ' % (bit, len(MUTANTS)) + ((' — لم تعضّ: ' + ' ‖ '.join(alive)) if alive else ''))
        sys.exit(0 if bit == len(MUTANTS) else 1)
