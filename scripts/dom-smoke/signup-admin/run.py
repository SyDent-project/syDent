#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""M301 ج2 (30/12/2026) — مراجعةُ طلب التسجيل بلوحة المشرف، بمتصفحٍ حقيقي على admin.html نفسها فوق القاعدة الوهمية (e2e/backend.py).
  missing — طلبٌ جديد ينقصه ما يطلبه المشرف يحمل سطر «ناقص» بأسماء الحقول · يتبع الإعداد (حفظُ «اختياري» يُسقط الحقل من السطر بلا تحديث)
  nudge   — زرُّ «اطلب استكماله» على سطر «ناقص»: رسالةُ واتساب بما ينقص (قالب wa_incomplete — M305) بلا أي كتابة · التبويبُ السادس بالمحرّر · تنبيهُ نافذة الرفض
  accept  — قبولُ طلبٍ ناقص يسأل أولاً («قبول على أي حال») · الإلغاءُ لا يكتب شيئاً · طلبٌ كامل يُقبل بلا سؤال
  reject  — «❌ رفض» يفتح نافذة الأسباب (لا رفضَ بنقرةٍ واحدة) · الرفضُ يكتب الحالة ويصفّر مسار البطاقة بكتابةٍ واحدة،
            يحذف كلَّ صور المجلد، يسجّل السبب بالحدث · ثم «إبلاغه عبر واتساب» برسالةٍ تحمل الاسم والسبب
  other   — «سبب آخر» يُلزم بنصّ (الزرُّ معطَّل دونه) ويُكتب كما هو بالحدث وبالرسالة
  fail    — فشلُ الكتابة: لا حذفَ للصور، النافذةُ تبقى والزرُّ يعود · فشلُ حذف الصور يُقال بالنتيجة ولا يُلغي الرفض
  delete  — حذفُ الحساب يحذف صور بطاقته
  looks   — حاسوب/هاتف · فاتح/داكن: النافذةُ داخل الشاشة بلا فيض، أزرارُ الصف داخل بطاقتها، بلا أخطاء JS
--self-test: كلُّ طفرةٍ (ملفٌّ يُخدَّم معدَّلاً) يجب أن تُسقط سيناريو."""
import os, sys, json, re
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'e2e'))
try:
    from playwright.sync_api import sync_playwright
except ImportError:
    print('⏭️  playwright غير مثبت — تخطّي مثبت «مراجعة طلب التسجيل»'); sys.exit(0)
from urllib.parse import unquote
from backend import *
from _fonts.hermetic import hermetic_fonts
SELF = '--self-test' in sys.argv
PORT = 8921 + (1 if SELF else 0)
serve(PORT)
BASE = 'http://127.0.0.1:%d/' % PORT
FAILS, N, MUT = [], [0], {}
SHOTS = os.environ.get('SRA_SHOTS')
U1, U2, U3 = '22222222-2222-2222-2222-222222222222', '33333333-3333-3333-3333-333333333333', '44444444-4444-4444-4444-444444444444'
class Bite(Exception): pass
def ok(tag, c, info=''):
    N[0] += 1
    if not c:
        FAILS.append(tag + (' — ' + str(info)[:300] if info != '' else ''))
        if SELF: raise Bite(tag)

def mk_db(req=None):
    db = base_db()
    db.t['platform_admins'] = [{'user_id': UID}]
    db.rpc['is_platform_admin'] = True
    db.t['platform_settings'] = [{'key': 'support_phone', 'value': '963934012433'}] + [{'key': k, 'value': v} for k, v in (req or {}).items()]
    db.t['trial_requests'] = [
        {'id': 'R1', 'name': 'د. رامي يوسف', 'phone': '0944123456', 'email': 'rami@gmail.com', 'city': 'دمشق', 'syndicate_no': '12345', 'status': 'new', 'plan': 'trial',
         'user_id': U1, 'created_at': '2026-12-29T10:00:00Z', 'syndicate_card_path': U1 + '/card-1.jpg'},
        {'id': 'R2', 'name': 'سامر الحلبي', 'phone': '0933111222', 'email': 'samer@gmail.com', 'city': 'حلب', 'syndicate_no': None, 'status': 'new', 'plan': 'trial',
         'user_id': U2, 'created_at': '2026-12-28T10:00:00Z', 'syndicate_card_path': None},
        {'id': 'R3', 'name': 'د. هبة النجار', 'phone': '0955000111', 'email': 'heba@gmail.com', 'city': 'حمص', 'syndicate_no': '777', 'status': 'accepted', 'plan': 'trial',
         'trial_end': '2027-01-20T00:00:00Z', 'user_id': U3, 'created_at': '2026-12-20T10:00:00Z', 'syndicate_card_path': U3 + '/card-9.jpg'}]
    db.t['platform_settings_audit'] = []; db.t['subscription_events'] = []
    return db

class Sto:
    """الحاويةُ syndicate-cards: ما بكل مجلد، وما طُلب حذفُه."""
    def __init__(self, files=None, deny_delete=False, patch_fail=False):
        self.files = files if files is not None else {U1: ['card-1.jpg', 'card-0.jpg'], U3: ['card-9.jpg']}
        self.deny_delete = deny_delete; self.patch_fail = patch_fail
        self.listed = []; self.removed = []; self.signed = []
    def route(self, rt):
        r = rt.request; u = r.url; path = u.split('?')[0]
        J = lambda o, s=200: rt.fulfill(status=s, content_type='application/json', body=json.dumps(o))
        if '/storage/v1/object/list/syndicate-cards' in path:
            try: pre = json.loads(r.post_data or '{}').get('prefix', '')
            except Exception: pre = ''
            self.listed.append(pre)
            return J([{'name': n, 'id': 'o-' + n} for n in self.files.get(pre.strip('/'), [])])
        if '/storage/v1/object/sign/syndicate-cards/' in path:
            self.signed.append(path.split('/object/sign/syndicate-cards/')[1]); return J({'signedURL': '/object/sign/syndicate-cards/x?token=t'})
        if '/storage/v1/object/syndicate-cards' in path and r.method == 'DELETE':
            try: pre = json.loads(r.post_data or '{}').get('prefixes', [])
            except Exception: pre = []
            if self.deny_delete: return J([])
            self.removed += pre
            return J([{'name': p} for p in pre])
        if self.patch_fail and '/rest/v1/trial_requests' in path and r.method == 'PATCH':
            return J({'code': '42501', 'message': 'permission denied', 'details': None, 'hint': None}, 403)
        if u.startswith('http://127.0.0.1:'):
            name = path.split('/')[-1]
            if name in MUT:
                s = open(os.path.join(ROOT, name), encoding='utf-8').read(); a, b = MUT[name]
                if a not in s: raise RuntimeError('طفرةٌ بلا مرساة: ' + name)
                return rt.fulfill(status=200, content_type='text/html; charset=utf-8' if name.endswith('.html') else ('text/css; charset=utf-8' if name.endswith('.css') else 'application/javascript; charset=utf-8'), body=s.replace(a, b, 1))
        return rt.fallback()

def page(b, db, sto, w=1366, h=900, theme='light'):
    ctx = context(b, db, w, h, theme, 'ar'); hermetic_fonts(ctx)
    ctx.route('**/*', sto.route)
    p = ctx.new_page(); p.set_default_timeout(15000); errs = []
    p.on('pageerror', lambda e: errs.append(str(e)[:300]))
    p.goto(BASE + 'admin.html', wait_until='domcontentloaded')
    p.wait_for_function("()=>typeof allRequests!=='undefined' && allRequests.length===3 && typeof signupMissing==='function' && document.querySelectorAll('.req-card, [data-id]').length>0", timeout=20000)
    p.evaluate("()=>{adminGo('cu'); window.__wa=[]; window.SyDentWA.open=function(u){window.__wa.push(u)};}")
    p.wait_for_timeout(500)
    return ctx, p, errs

MISSING = "()=>[...document.querySelectorAll('.req-missing')].map(e=>{const c=e.cloneNode(true);c.querySelectorAll('button').forEach(b=>b.remove());return c.textContent.replace(/\\s+/g,' ').trim()})"   # نصُّ السطر بلا زرّ «اطلب استكماله"
def writes(db, table, method=None): return [w for w in db.writes if w[0] == table and (method is None or w[1] == method)]
def dialog(p): return p.evaluate("()=>{const d=document.querySelector('.sy-dialog');return d&&d.getClientRects().length?d.innerText:''}")
def modal_open(p): return p.evaluate("()=>document.getElementById('rejectModal').classList.contains('open')")

def s_missing(b):
    db, sto = mk_db(), Sto(); ctx, p, errs = page(b, db, sto)
    m = p.evaluate(MISSING)
    ok('missing: الطلبُ الناقص وحده يحمل السطر، بأسماء ما ينقصه', len(m) == 1 and 'ناقص: الرقم النقابي · صورة البطاقة النقابية' in m[0], m)
    ok('missing: السطرُ على بطاقة صاحبه لا على غيرها', p.evaluate("()=>{const e=document.querySelector('.req-missing');const t=e.parentElement.parentElement.innerText;return t.includes('سامر الحلبي')&&!t.includes('رامي يوسف')}"))
    ok('missing: حسابٌ مقبول بلا شيءٍ ناقص لا يُفحص أصلاً', p.evaluate("()=>signupMissing(allRequests.find(r=>r.id==='R3')).length===0 && signupMissing(allRequests.find(r=>r.id==='R1')).length===0"))
    # المشرف يجعل صورة البطاقة «اختياري» ⇒ السطرُ يتبع بلا تحديث صفحة
    p.evaluate("()=>{adminGo('st'); stOpen('psSection','psToggle');}"); p.wait_for_timeout(400)
    p.select_option('#psReqCard', 'optional'); p.click('#btnPsSaveSignupReq'); p.wait_for_timeout(900)
    p.evaluate("()=>{const d=document.querySelector('.sy-dialog .btn-sy-ok'); if(d) d.click(); adminGo('cu');}"); p.wait_for_timeout(500)
    m = p.evaluate(MISSING)
    ok('missing: بعد جعل الصورة «اختياري» يبقى الرقم وحده', len(m) == 1 and m[0].endswith('ناقص: الرقم النقابي'), m)
    ok('missing: لا أخطاء JS', not errs, errs[:2]); ctx.close()
    # M304: صاحبُ الطلب رفع صورتَه من صفحة الانتظار والمشرفُ على الصفحة (حدثُ UPDATE من Realtime)
    db, sto = mk_db(), Sto(); ctx, p, errs = page(b, db, sto)
    CARD = "()=>[...document.querySelectorAll('.req-card-link')].length"
    n0 = p.evaluate(CARD)
    r = p.evaluate("()=>onSignupCardChanged({id:'R2', status:'new', syndicate_card_path:'%s/card-5.jpg'})" % U2)
    m = p.evaluate(MISSING)
    ok('live: وصولُ الصورة يُسقط «صورة البطاقة» من سطر «ناقص» ويُظهر زرَّ عرضها بلا تحديث صفحة', r is True and len(m) == 1 and m[0].endswith('ناقص: الرقم النقابي') and p.evaluate(CARD) == n0 + 1, (r, m, n0))
    ok('live: الحدثُ نفسه مرةً ثانية لا يعيد الرسم', p.evaluate("()=>onSignupCardChanged({id:'R2', syndicate_card_path:'%s/card-5.jpg'})" % U2) is False)
    ok('live: تحديثٌ لا يمسّ الصورة (قبول · تمديد…) لا يُعامَل هنا', p.evaluate("()=>onSignupCardChanged({id:'R1', status:'accepted', syndicate_card_path:'%s/card-1.jpg'})" % U1) is False and p.evaluate("()=>allRequests.find(r=>r.id==='R1').status") == 'new')
    ok('live: صفٌّ غير محمَّل أو حدثٌ فارغ لا يكسر شيئاً', p.evaluate("()=>onSignupCardChanged({id:'R99', syndicate_card_path:'x/y.jpg'})===false && onSignupCardChanged(null)===false && onSignupCardChanged({})===false") and not errs, errs[:2])
    ok('live: الصفحةُ تشترك بتحديثات الطلبات لا بإدراجها وحده', p.evaluate("()=>/event: 'UPDATE', schema: 'public', table: 'trial_requests'/.test(subscribeNewSignups.toString()) && /event: 'INSERT', schema: 'public', table: 'trial_requests'/.test(subscribeNewSignups.toString())"))
    ctx.close()
    # الإعدادُ محفوظٌ مسبقاً «مخفي/اختياري» ⇒ لا سطر من أول رسم
    db = mk_db({'signup_req_syndicate_no': 'optional', 'signup_req_card': 'hidden'}); ctx, p, errs = page(b, db, Sto())
    p.wait_for_timeout(600)
    ok('missing: ما ليس «إلزامي» بالإعداد لا يُحسب ناقصاً', p.evaluate(MISSING) == [], p.evaluate(MISSING))
    ctx.close()

def s_nudge(b):
    db, sto = mk_db(), Sto(); ctx, p, errs = page(b, db, sto)
    btns = p.evaluate("()=>[...document.querySelectorAll('.req-miss-wa')].map(b=>({t:b.innerText, row:b.closest('.req-missing').innerText, card:b.closest('.req-missing').parentElement.parentElement.innerText.includes('سامر الحلبي')}))")
    ok('nudge: الطلبُ الناقص وحده يحمل زرَّ «اطلب استكماله» على سطر «ناقص»', len(btns) == 1 and 'اطلب استكماله' in btns[0]['t'] and 'ناقص: الرقم النقابي' in btns[0]['row'] and btns[0]['card'], btns)
    writes0 = len(db.writes)
    p.click('.req-miss-wa'); p.wait_for_function("()=>window.__wa.length>0")
    url = p.evaluate("()=>window.__wa[0]"); body = unquote(url.split('?text=')[1]) if '?text=' in url else ''
    ok('nudge: رسالةُ واتساب لرقمه باسمه، وكلُّ ناقصٍ بسطره', url.startswith('https://wa.me/963933111222?text=') and 'مرحباً سامر الحلبي' in body and '• الرقم النقابي\n• صورة البطاقة النقابية' in body, body)
    ok('nudge: الناقصان معاً ⇒ سطرُ رفع الصورة وسطرُ «أرسلها بالرد» باسم المطلوب', '📷 صورة البطاقة النقابية: سجّل الدخول' in body and '✍️ الرقم النقابي: أرسلها بالرد' in body, body)
    ok('nudge: فيها رابطُ الدخول ورقمُ الدعم وبلا متغيّرٍ خام', 'www.sydent.app' in body and '963934012433' in body and not re.search(r'\{[a-z_]+\}', body), body)
    ok('nudge: الضغطُ لا يكتب شيئاً بالقاعدة ولا يغيّر حالةَ الطلب (يبقى جديداً)', len(db.writes) == writes0 and p.evaluate("()=>allRequests.find(r=>r.id==='R2').status") == 'new', db.writes[writes0:])
    # وصلت صورتُه (M304) ⇒ الرسالةُ التالية بما بقي ناقصاً وحده
    p.evaluate("()=>{window.__wa=[]; onSignupCardChanged({id:'R2', syndicate_card_path:'%s/card-5.jpg'})}" % U2)
    p.click('.req-miss-wa'); p.wait_for_function("()=>window.__wa.length>0")
    body = unquote(p.evaluate("()=>window.__wa[0]").split('?text=')[1])
    ok('nudge: بعد وصول الصورة تذكر الرسالةُ الرقمَ النقابي وحده', '• الرقم النقابي' in body and '• صورة البطاقة النقابية' not in body, body)
    ok('nudge: … وبلا سطر رفع الصورة ولا رابط الدخول، وسطرُ الرد يسمّي المطلوب (M306)', '📷' not in body and 'sydent.app' not in body and '✍️ الرقم النقابي: أرسلها بالرد' in body and not re.search(r'\{[a-z_]+\}', body) and '\n\n\n' not in body, body)
    # الناقصُ الصورةُ وحدها ⇒ لا سطرَ «أرسلها بالرد»
    p.evaluate("()=>{window.__wa=[]; const r=allRequests.find(r=>r.id==='R2'); r.syndicate_no='777'; r.syndicate_card_path=null; renderAll();}")
    p.click('.req-miss-wa'); p.wait_for_function("()=>window.__wa.length>0")
    body = unquote(p.evaluate("()=>window.__wa[0]").split('?text=')[1])
    ok('nudge: الناقصُ الصورةُ وحدها ⇒ سطرُ الرفع برابطه وبلا سطر «أرسلها بالرد»', '📷 صورة البطاقة النقابية: سجّل الدخول' in body and 'www.sydent.app' in body and '✍️' not in body and not re.search(r'\{[a-z_]+\}', body), body)
    # طلبٌ ناقص بلا رقم هاتف ⇒ لا زر
    p.evaluate("()=>{allRequests.find(r=>r.id==='R2').phone=''; renderAll();}")
    ok('nudge: بلا رقم هاتف لا زر (السطرُ باقٍ)', p.evaluate("()=>document.querySelectorAll('.req-miss-wa').length===0 && document.querySelectorAll('.req-missing').length===1"))
    ok('nudge: لا أخطاء JS', not errs, errs[:2]); ctx.close()
    # محرّرُ القوالب: التبويبُ السادس ونصُّه الافتراضي
    db, sto = mk_db(), Sto(); ctx, p, errs = page(b, db, sto)
    tabs = p.evaluate("()=>[...document.querySelectorAll('#tplTabsWrap .tpl-tab')].map(t=>t.getAttribute('data-tpl-code'))")
    ok('nudge: محرّرُ القوالب فيه «استكمال طلب» قبل «رفض طلب»', tabs == ['wa_welcome', 'wa_reminder', 'wa_suspended', 'wa_renewed', 'wa_incomplete', 'wa_rejected'], tabs)
    ok('nudge: للقالب اسمُه ومتغيّراتُه ونصُّه الاحتياطي', p.evaluate("()=>tplCodeLabel('wa_incomplete')==='طلب استكمال بيانات التسجيل' && TPL_VAR_DEFS.wa_incomplete.map(v=>v.key).join()==='name,missing,login_url,other_missing,support_phone,support_email' && /\\{missing\\}/.test(FALLBACK_TEMPLATES.wa_incomplete)"))
    # نافذةُ الرفض: سببُ «ناقصة» ينبّه أن المرفوض لا يسجّل من جديد
    p.evaluate("()=>{adminGo('cu'); reject('R2');}"); p.wait_for_function("()=>document.getElementById('rejectModal').classList.contains('open')")
    HINT = "()=>document.getElementById('rejectIncompleteHint').getClientRects().length>0"
    h0 = p.evaluate(HINT)
    p.check('input[name="rejectReason"][value="incomplete"]'); p.wait_for_timeout(150)
    h1 = p.evaluate(HINT); txt = p.evaluate("()=>document.getElementById('rejectIncompleteHint').innerText")
    p.check('input[name="rejectReason"][value="duplicate"]'); p.wait_for_timeout(150)
    ok('nudge: التنبيهُ يظهر مع سبب «البيانات النقابية ناقصة» وحده', h0 is False and h1 is True and p.evaluate(HINT) is False and 'لا يستطيع التسجيل من جديد' in txt and 'اطلب استكماله' in txt, (h0, h1, txt))
    p.evaluate("()=>{closeRejectModal(); reject('R1');}"); p.wait_for_timeout(300)
    p.check('input[name="rejectReason"][value="incomplete"]'); p.wait_for_timeout(150)
    txt1 = p.evaluate("()=>document.getElementById('rejectIncompleteHint').innerText")
    ok('nudge: طلبٌ كامل (صورتُه غير واضحة مثلاً) لا زرَّ عليه ⇒ التنبيهُ لا يشير إلى زرٍّ غير موجود', p.evaluate(HINT) is True and 'لا يستطيع التسجيل من جديد' in txt1 and 'اطلب استكماله' not in txt1 and 'صورة أوضح' in txt1, txt1)
    p.evaluate("()=>{closeRejectModal(); reject('R2');}"); p.wait_for_timeout(300)
    p.check('input[name="rejectReason"][value="incomplete"]'); p.wait_for_timeout(150)
    ok('nudge: والعودةُ إلى طلبٍ ناقص تعيد نصَّ الزرّ', 'اطلب استكماله' in p.evaluate("()=>document.getElementById('rejectIncompleteHint').innerText"))
    ok('nudge: التنبيهُ لا يمنع الرفض (القرارُ للمشرف)', p.evaluate("()=>!document.getElementById('rejectConfirmBtn').disabled") and not errs, errs[:2])
    ctx.close()

def s_accept(b):
    db, sto = mk_db(), Sto(); ctx, p, errs = page(b, db, sto)
    p.evaluate("()=>{accept('R2')}"); p.wait_for_timeout(500)
    d = dialog(p)
    ok('accept: طلبٌ ناقص يسأل قبل القبول ويسمّي ما ينقص', 'الرقم النقابي · صورة البطاقة النقابية' in d and 'قبول على أي حال' in d, d)
    p.click('.sy-dialog .btn-sy-cancel'); p.wait_for_timeout(500)
    ok('accept: الإلغاءُ لا يكتب شيئاً', not writes(db, 'trial_requests') and not writes(db, 'subscription_events'), db.writes[-3:])
    p.evaluate("()=>{accept('R2')}"); p.wait_for_timeout(500); p.click('.sy-dialog .btn-sy-ok'); p.wait_for_timeout(1500)
    w = writes(db, 'trial_requests', 'PATCH')
    ok('accept: «قبول على أي حال» يقبل', len(w) == 1 and w[0][2].get('status') == 'accepted', w)
    n0 = len(writes(db, 'trial_requests', 'PATCH'))
    p.evaluate("()=>{accept('R1')}"); p.wait_for_timeout(1500)
    ok('accept: طلبٌ كامل يُقبل بلا سؤال', dialog(p) == '' and len(writes(db, 'trial_requests', 'PATCH')) == n0 + 1, dialog(p))
    ok('accept: القبولُ لا يمسّ صورة البطاقة', not sto.removed and 'syndicate_card_path' not in writes(db, 'trial_requests', 'PATCH')[-1][2], sto.removed)
    ok('accept: لا أخطاء JS', not errs, errs[:2]); ctx.close()

def s_reject(b):
    db, sto = mk_db(), Sto(); ctx, p, errs = page(b, db, sto)
    p.evaluate("()=>{document.querySelector('button[onclick=\"reject(\\'R1\\')\"]').click()}"); p.wait_for_timeout(500)
    ok('reject: الزرُّ يفتح نافذة الأسباب ولا يكتب شيئاً', modal_open(p) and not writes(db, 'trial_requests'), db.writes[-2:])
    st = p.evaluate("""()=>({who:document.getElementById('rejectWho').innerText, picked:document.querySelector('input[name=rejectReason]:checked').value,
      n:document.querySelectorAll('input[name=rejectReason]').length, hint:document.getElementById('rejectCardHint').getClientRects().length>0,
      wa:document.getElementById('rejectWaBtn').getClientRects().length>0, other:document.getElementById('rejectOtherWrap').getClientRects().length>0})""")
    ok('reject: الاسمُ والرقم · أربعةُ أسباب · «ليس طبيب أسنان» مختارٌ · تنبيهُ حذف الصورة', 'رامي يوسف' in st['who'] and '0944123456' in st['who'] and st['picked'] == 'not_dentist' and st['n'] == 4 and st['hint'] and not st['wa'] and not st['other'], st)
    if SHOTS: p.screenshot(path=os.path.join(SHOTS, 'reject-pick.png'))
    p.keyboard.press('Escape'); p.wait_for_timeout(300)
    ok('reject: Escape يغلق النافذة بلا رفض', not modal_open(p) and not writes(db, 'trial_requests'))
    p.evaluate("()=>reject('R1')"); p.wait_for_timeout(400)
    p.click('#rejectConfirmBtn'); p.wait_for_function("()=>document.getElementById('rejectStepDone').getClientRects().length>0"); p.wait_for_timeout(600)
    w = writes(db, 'trial_requests', 'PATCH')
    ok('reject: كتابةٌ واحدة — الحالةُ والمسارُ معاً', len(w) == 1 and w[0][2] == {'status': 'rejected', 'syndicate_card_path': None}, w)
    ok('reject: كلُّ صور المجلد تُحذف (لا المسارُ المسجَّل وحده)', sto.listed == [U1] and sorted(sto.removed) == [U1 + '/card-0.jpg', U1 + '/card-1.jpg'], (sto.listed, sto.removed))
    ev = writes(db, 'subscription_events', 'POST')
    ok('reject: الحدثُ يحمل السبب', len(ev) == 1 and ev[0][2].get('event_type') == 'reject' and ev[0][2].get('notes') == 'Rejected at intake — ليس طبيب أسنان', ev)
    done = p.evaluate("()=>document.getElementById('rejectDoneMsg').innerText")
    btns = p.evaluate("()=>({wa:document.getElementById('rejectWaBtn').getClientRects().length>0, cf:document.getElementById('rejectConfirmBtn').getClientRects().length>0, cancel:document.getElementById('rejectCancelBtn').innerText})")
    ok('reject: النتيجةُ تُقال — رُفض وحُذفت الصورة', 'رُفض الطلب: ليس طبيب أسنان' in done and 'حُذفت صورة البطاقة النقابية' in done, done)
    ok('reject: بعد الرفض يظهر «إبلاغه عبر واتساب» ويختفي زرُّ الرفض', btns['wa'] and not btns['cf'] and btns['cancel'] == 'إغلاق', btns)
    if SHOTS: p.screenshot(path=os.path.join(SHOTS, 'reject-done.png'))
    p.evaluate("()=>confirmReject()"); p.wait_for_timeout(400)
    ok('reject: ضغطةٌ ثانية لا ترفض مرتين', len(writes(db, 'trial_requests', 'PATCH')) == 1)
    p.click('#rejectWaBtn'); p.wait_for_function("()=>window.__wa.length>0")
    url = p.evaluate("()=>window.__wa[0]"); body = unquote(url.split('?text=')[1]) if '?text=' in url else ''
    ok('reject: رسالةُ واتساب لرقمه، باسمه وبالسبب ورقم الدعم', url.startswith('https://wa.me/963944123456?text=') and 'مرحباً رامي يوسف' in body and 'SyDent منصة مخصّصة لأطباء الأسنان' in body and '963934012433' in body and '{' not in body, body)
    p.click('#rejectCancelBtn'); p.wait_for_timeout(600)
    ok('reject: الطلبُ صار موقوفاً بلا زرّ «عرض البطاقة»', not modal_open(p) and p.evaluate("()=>document.querySelectorAll('.req-card-link').length") == 1, p.evaluate("()=>document.querySelectorAll('.req-card-link').length"))
    ok('reject: لا أخطاء JS', not errs, errs[:2]); ctx.close()

def s_other(b):
    db, sto = mk_db(), Sto(); ctx, p, errs = page(b, db, sto)
    p.evaluate("()=>reject('R2')"); p.wait_for_timeout(400)
    ok('other: طلبٌ بلا صورة ⇒ لا تنبيهَ حذف', p.evaluate("()=>document.getElementById('rejectCardHint').getClientRects().length===0"))
    p.check('input[name=rejectReason][value=other]'); p.wait_for_timeout(200)
    ok('other: يظهر حقلُ السبب والزرُّ معطَّل دونه', p.evaluate("()=>document.getElementById('rejectOtherWrap').getClientRects().length>0 && document.getElementById('rejectConfirmBtn').disabled"))
    p.evaluate("()=>confirmReject()"); p.wait_for_timeout(400)
    ok('other: بلا نصٍّ لا رفض', not writes(db, 'trial_requests'))
    p.fill('#rejectOtherText', 'الاسم لا يطابق البطاقة'); p.wait_for_timeout(200)
    p.click('#rejectConfirmBtn'); p.wait_for_function("()=>document.getElementById('rejectStepDone').getClientRects().length>0"); p.wait_for_timeout(400)
    w = writes(db, 'trial_requests', 'PATCH'); ev = writes(db, 'subscription_events', 'POST')
    ok('other: النصُّ يُسجَّل بالحدث، ولا مسارَ يُصفَّر حيث لا صورة', len(w) == 1 and w[0][2] == {'status': 'rejected'} and ev and ev[0][2].get('notes') == 'Rejected at intake — الاسم لا يطابق البطاقة', (w, ev))
    done = p.evaluate("()=>document.getElementById('rejectDoneMsg').innerText")
    ok('other: لا يُقال «حُذفت» حيث لا صورة', 'حُذفت' not in done and 'تعذّر' not in done, done)
    p.click('#rejectWaBtn'); p.wait_for_function("()=>window.__wa.length>0")
    body = unquote(p.evaluate("()=>window.__wa[0]").split('?text=')[1])
    ok('other: والرسالةُ تحمله كما كُتب', 'الاسم لا يطابق البطاقة' in body and 'مرحباً سامر الحلبي' in body, body)
    ctx.close()
    for key, label in (('incomplete', 'البيانات النقابية ناقصة أو غير واضحة'), ('duplicate', 'طلب مكرر')):
        db, sto = mk_db(), Sto(); ctx, p, errs = page(b, db, sto)
        p.evaluate("()=>reject('R2')"); p.wait_for_timeout(300); p.check('input[name=rejectReason][value=%s]' % key)
        p.click('#rejectConfirmBtn'); p.wait_for_function("()=>document.getElementById('rejectStepDone').getClientRects().length>0"); p.wait_for_timeout(300)
        ev = writes(db, 'subscription_events', 'POST')
        ok('other: السبب «%s» يُسجَّل باسمه' % label, ev and ev[0][2].get('notes') == 'Rejected at intake — ' + label, ev)
        ctx.close()

def s_fail(b):
    db, sto = mk_db(), Sto(patch_fail=True); ctx, p, errs = page(b, db, sto)
    p.evaluate("()=>reject('R1')"); p.wait_for_timeout(400); p.click('#rejectConfirmBtn'); p.wait_for_timeout(1500)
    d = dialog(p)
    ok('fail: فشلُ الكتابة يُقال ولا تُحذف صورة', 'فشل الرفض' in d and not sto.removed and not sto.listed and not writes(db, 'subscription_events'), (d, sto.removed))
    p.evaluate("()=>{const d=document.querySelector('.sy-dialog .btn-sy-ok'); if(d) d.click();}"); p.wait_for_timeout(300)
    ok('fail: النافذةُ تبقى على الأسباب والزرُّ يعود', modal_open(p) and p.evaluate("()=>{const b=document.getElementById('rejectConfirmBtn');return !b.disabled && b.getClientRects().length>0 && document.getElementById('rejectStepPick').getClientRects().length>0}"))
    ctx.close()
    db, sto = mk_db(), Sto(deny_delete=True); ctx, p, errs = page(b, db, sto)
    p.evaluate("()=>reject('R1')"); p.wait_for_timeout(400); p.click('#rejectConfirmBtn'); p.wait_for_function("()=>document.getElementById('rejectStepDone').getClientRects().length>0"); p.wait_for_timeout(300)
    done = p.evaluate("()=>document.getElementById('rejectDoneMsg').innerText")
    ok('fail: حذفٌ رفضته السياسة يُقال ولا يُلغي الرفض', 'رُفض الطلب' in done and 'تعذّر حذف صورة البطاقة النقابية' in done and 'حُذفت' not in done and len(writes(db, 'trial_requests', 'PATCH')) == 1, done)
    ctx.close()

def s_delete(b):
    db, sto = mk_db(), Sto(); ctx, p, errs = page(b, db, sto)
    r = p.evaluate("async()=>{const r=allRequests.find(x=>x.id==='R3'); const o=await transitionAccount('delete', r, {}); return o.ok}")
    ok('delete: حذفُ الحساب يحذف صور بطاقته', r is True and sto.listed == [U3] and sto.removed == [U3 + '/card-9.jpg'], (r, sto.listed, sto.removed))
    db, sto = mk_db(), Sto(); ctx2, p2, errs2 = page(b, db, sto)
    r = p2.evaluate("async()=>{const r=allRequests.find(x=>x.id==='R3'); const o=await transitionAccount('suspend', r, {}); return o.ok}")
    w = writes(db, 'trial_requests', 'PATCH')
    ok('delete: الإيقافُ (لا الرفض) لا يمسّ الصورة ولا مسارَها', r is True and not sto.removed and not sto.listed and w and w[-1][2] == {'status': 'rejected'}, (sto.removed, w))
    ctx.close(); ctx2.close()

def s_looks(b):
    for (w, h, theme) in [(1366, 900, 'dark'), (390, 844, 'light'), (360, 740, 'dark')]:
        tag = 'looks %dx%d %s' % (w, h, theme)
        db, sto = mk_db(), Sto(); ctx, p, errs = page(b, db, sto, w, h, theme)
        ok(tag + ': سطرُ «ناقص» وأزرارُ الصف داخل بطاقتها', p.evaluate("""()=>[...document.querySelectorAll('.req-missing')].concat([...document.querySelectorAll('.req-actions .sy-act')]).every(e=>{
          let c=e; while(c && !/\\breq-card\\b|\\breq-item\\b/.test(c.className||'')) c=c.parentElement; c=c||e.parentElement.parentElement;
          const a=e.getBoundingClientRect(), k=c.getBoundingClientRect(); return a.width===0 || (a.left>=k.left-1 && a.right<=k.right+1);})"""))
        nb = p.evaluate("""()=>{const e=document.querySelector('.req-miss-wa'); if(!e) return null; let c=e; while(c && !/\\breq-card\\b|\\breq-item\\b/.test(c.className||'')) c=c.parentElement; c=c||e.closest('.req-missing').parentElement.parentElement;
          const a=e.getBoundingClientRect(), k=c.getBoundingClientRect(), row=e.closest('.req-missing').getBoundingClientRect(); return {in:a.left>=k.left-1&&a.right<=k.right+1&&a.left>=row.left-1&&a.right<=row.right+1&&a.bottom<=row.bottom+1, h:Math.round(a.height), w:Math.round(a.width)}}""")
        ok(tag + ': زرُّ «اطلب استكماله» داخل سطره وبطاقته، بارتفاع لمسٍ كافٍ على الهاتف', nb and nb['in'] and nb['w'] > 60 and (nb['h'] >= 40 if w < 800 else nb['h'] >= 28), nb)
        if SHOTS: p.evaluate("()=>document.querySelector('.req-miss-wa').scrollIntoView({block:'center'})"); p.wait_for_timeout(150); p.screenshot(path=os.path.join(SHOTS, 'nudge-%d-%s.png' % (w, theme)))
        p.evaluate("()=>reject('R1')"); p.wait_for_timeout(500)
        p.check('input[name=rejectReason][value=incomplete]'); p.wait_for_timeout(250)
        gi = p.evaluate("""()=>{const bx=document.querySelector('#rejectModal .modal-box').getBoundingClientRect(); const ft=document.querySelector('#rejectModal .modal-foot').getBoundingClientRect(); const h=document.getElementById('rejectIncompleteHint').getBoundingClientRect();
          const over=[...document.querySelectorAll('#rejectModal .modal-box *')].filter(e=>{const r=e.getBoundingClientRect();return r.width>0&&(r.right>bx.right+1.5||r.left<bx.left-1.5)}).length;
          return {fits:bx.top>=-1&&bx.bottom<=innerHeight+1, foot:ft.bottom<=innerHeight+1, over:over, hint:h.width>0&&h.height>0}}""")
        ok(tag + ': نافذةُ الرفض بتنبيه «ناقصة» داخل الشاشة بلا فيض وذيلُها ظاهر', gi['fits'] and gi['foot'] and gi['over'] == 0 and gi['hint'], gi)
        if SHOTS: p.screenshot(path=os.path.join(SHOTS, 'reject-incomplete-%d-%s.png' % (w, theme)))
        p.check('input[name=rejectReason][value=other]'); p.wait_for_timeout(250)
        g = p.evaluate("""()=>{const bx=document.querySelector('#rejectModal .modal-box').getBoundingClientRect(); const ft=document.querySelector('#rejectModal .modal-foot').getBoundingClientRect();
          const over=[...document.querySelectorAll('#rejectModal .modal-box *')].filter(e=>{const r=e.getBoundingClientRect();return r.width>0&&(r.right>bx.right+1.5||r.left<bx.left-1.5)}).length;
          return {fits:bx.top>=-1&&bx.bottom<=innerHeight+1, foot:ft.bottom<=innerHeight+1, over:over, w:Math.round(bx.width), page:document.documentElement.scrollWidth<=innerWidth+1}}""")
        # عرضُ الصفحة كلّها يُفحص من 390 فما فوق: عند 360 شريطُ اللوحة العلوي (زرّ الخروج) يتجاوز بـ7px منذ ما قبل هذه الجولة.
        ok(tag + ': نافذةُ الرفض داخل الشاشة بلا فيض وذيلُها ظاهر', g['fits'] and g['foot'] and g['over'] == 0 and (g['page'] or w < 390) and (g['w'] == 480 if w > 800 else g['w'] == w), g)
        if SHOTS: p.screenshot(path=os.path.join(SHOTS, 'looks-%d-%s.png' % (w, theme)))
        ok(tag + ': لا أخطاء JS', not errs, errs[:2]); ctx.close()

SCEN = [('missing', s_missing), ('nudge', s_nudge), ('accept', s_accept), ('reject', s_reject), ('other', s_other), ('fail', s_fail), ('delete', s_delete), ('looks', s_looks)]
MUTANTS = [   # الاسم · الملف · المرساة · البديل · السيناريو الذي يجب أن يسقط
    ('لا زرَّ استكمال', 'admin-render.js', "(String(r.phone || '').replace(/\\D/g, '') ? '<button type=\"button\" class=\"req-miss-wa\"", "(false ? '<button type=\"button\" class=\"req-miss-wa\"", s_nudge),
    ('زرُّ الاستكمال بلا رقم', 'admin-render.js', "(String(r.phone || '').replace(/\\D/g, '') ? '<button type=\"button\" class=\"req-miss-wa\"", "(true ? '<button type=\"button\" class=\"req-miss-wa\"", s_nudge),
    ('الناقصُ بسطرٍ واحد', 'admin-wa.js', ".filter(function(m) { return m.length > 2; }).join('\\n');", ".filter(function(m) { return m.length > 2; }).join(' · ');", s_nudge),
    ('الرسالةُ بلا رابط الدخول', 'admin-wa.js', "  if (items.indexOf(CARD) !== -1) vars.login_url = 'www.sydent.app';", "", s_nudge),
    ('سطرُ الصورة يظهر دائماً', 'admin-wa.js', "  if (items.indexOf(CARD) !== -1) vars.login_url = 'www.sydent.app';", "  vars.login_url = 'www.sydent.app';", s_nudge),
    ('سطرُ الرد يظهر دائماً', 'admin-wa.js', "  if (others.length) vars.other_missing = others.join(' و');", "  vars.other_missing = others.join(' و') || 'أي بيانات أخرى';", s_nudge),
    ('سطرٌ بمتغيّرٍ فارغ يبقى', 'admin-wa.js', "    return line.indexOf('{login_url}') === -1 && line.indexOf('{other_missing}') === -1;", "    return true;", s_nudge),
    ('الرسالةُ من قالب الرفض', 'admin-wa.js', "  var body = await renderTemplate('wa_incomplete', vars);", "  var body = await renderTemplate('wa_rejected', vars);", s_nudge),
    ('تبويبُ القالب مفقود', 'admin.html', 'data-tpl-code="wa_incomplete" onclick="selectTplTab(\'wa_incomplete\',this)"', 'data-tpl-code="wa_x" onclick="selectTplTab(\'wa_x\',this)"', s_nudge),
    ('تنبيهُ نافذة الرفض لا يظهر', 'admin-settings.js', "  _rejShow('rejectIncompleteHint', rejectReasonPicked() === 'incomplete');", "", s_nudge),
    ('التنبيهُ يشير إلى زرٍّ غير موجود', 'admin-settings.js', "    hint.textContent = hasBtn ? REJECT_HINT_NUDGE : REJECT_HINT_PLAIN;", "    hint.textContent = REJECT_HINT_NUDGE;", s_nudge),
    ('التنبيهُ يظهر مع كل سبب', 'admin-settings.js', "  _rejShow('rejectIncompleteHint', rejectReasonPicked() === 'incomplete');", "  _rejShow('rejectIncompleteHint', true);", s_nudge),
    ('وصولُ الصورة لا يُرسم', 'admin-render.js', "  r.syndicate_card_path = path;\n  if (typeof renderAll === 'function') renderAll();", "  r.syndicate_card_path = path;", s_missing),
    ('لا اشتراك بتحديث الطلبات', 'admin-render.js', "          { event: 'UPDATE', schema: 'public', table: 'trial_requests' },", "          { event: 'DELETE', schema: 'public', table: 'trial_requests' },", s_missing),
    ('كلُّ تحديثٍ يعيد الرسم', 'admin-render.js', "  if (!r || (r.syndicate_card_path || null) === path) return false;", "  if (!r) return false;", s_missing),
    ('سطر «ناقص» لا يُرسم', 'admin-render.js', "((s.state === 'new' && typeof signupMissing === 'function' && signupMissing(r).length)", "((false)", s_missing),
    ('«ناقص» يتجاهل الإعداد', 'admin-settings.js', "    if (signupReqNorm(c[f.key]) === 'required' && !has[f.key]) out.push(SIGNUP_FIELD_AR[f.key]);", "    if (!has[f.key]) out.push(SIGNUP_FIELD_AR[f.key]);", s_missing),
    ('القائمة لا تُعاد بعد حفظ الإعداد', 'admin-settings.js', "    if (typeof renderAll === 'function') { try { renderAll(); } catch (_) {} }", "", s_missing),
    ('القبولُ الناقص بلا سؤال', 'admin.html', "  if (_miss.length) {", "  if (false) {", s_accept),
    ('الإلغاءُ يقبل', 'admin.html', "    if (!_go) return;", "", s_accept),
    ('رفضٌ بنقرةٍ واحدة', 'admin.html', "  if (typeof openRejectModal === 'function') { openRejectModal(id); return; }", "  var result0 = await transitionAccount('reject', r, { notes: 'Rejected at intake' }); loadAndRender(); return;", s_reject),
    ('المسارُ يبقى بعد الرفض', 'admin.html', "      if (eventType === 'reject' && r.syndicate_card_path) updatePayload.syndicate_card_path = null;", "", s_reject),
    ('الصورُ تبقى بعد الرفض', 'admin.html', "  if (eventType === 'reject' && newUserId && typeof purgeSyndicateCards === 'function') {", "  if (false) {", s_reject),
    ('المسارُ المسجَّل وحده يُحذف', 'admin-settings.js', "    var paths = (ls.data || []).filter(function (o) { return o && o.name; }).map(function (o) { return userId + '/' + o.name; });", "    var paths = (ls.data || []).slice(0, 1).map(function (o) { return userId + '/' + o.name; });", s_reject),
    ('السببُ لا يُسجَّل', 'admin-settings.js', "{ notes: 'Rejected at intake — ' + label }", "{ notes: 'Rejected at intake' }", s_reject),
    ('رفضٌ مرتين', 'admin-settings.js', "  if (!rejectCtx || rejectCtx.inFlight || rejectCtx.done) return;", "  if (!rejectCtx || rejectCtx.inFlight) return;", s_reject),
    ('الرسالةُ بلا السبب', 'admin-wa.js', "  var vars = { name: stripDoctorHonorific(name), reason: String(reason || '').trim() };", "  var vars = { name: stripDoctorHonorific(name) };", s_reject),
    ('«سبب آخر» بلا نص', 'admin-settings.js', "    if (txt.length < 3) { onRejectReasonChange(); return; }", "", s_other),
    ('الزرُّ لا يُعطَّل بلا نص', 'admin-settings.js', "btn.disabled = other && String((ta && ta.value) || '').trim().length < 3;", "btn.disabled = false;", s_other),
    ('حذفٌ مرفوض يُحسب نجاحاً', 'admin-settings.js', "    if (n !== paths.length) return { ok: false, removed: n, error: 'removed ' + n + ' of ' + paths.length };", "", s_fail),
    ('فشلُ الكتابة يُعرض رفضاً', 'admin-settings.js', "  if (!result || !result.ok) {", "  if (false) {", s_fail),
    ('حذفُ الحساب يترك الصور', 'admin.html', "      if (newUserId && typeof purgeSyndicateCards === 'function') {\n        var _pgD", "      if (false) {\n        var _pgD", s_delete),
    ('الإيقافُ يحذف الصورة', 'admin.html', "  if (eventType === 'reject' && newUserId && typeof purgeSyndicateCards === 'function') {", "  if (newUserId && typeof purgeSyndicateCards === 'function') {", s_delete),
]

with sync_playwright() as pw:
    b = pw.chromium.launch()
    if not SELF:
        for name, fn in SCEN:
            try: fn(b)
            except Exception as e: FAILS.append('%s: استثناء — %s' % (name, str(e)[:300]))
        b.close()
        for f in FAILS: print('FAIL', f)
        print(('✅' if not FAILS else '❌') + ' dom-smoke/signup-admin: %d/%d' % (N[0] - len(FAILS), N[0]))
        sys.stdout.flush(); os._exit(0 if not FAILS else 1)
    bit = 0
    for name, f, a, r, fn in MUTANTS:
        MUT.clear(); MUT[f] = (a, r); FAILS[:] = []
        try: fn(b); print('MUTANT SURVIVED:', name)
        except Bite: bit += 1
        except RuntimeError as e:
            if 'طفرةٌ بلا مرساة' in str(e): print('MUTANT DID NOT APPLY:', name)
            else: bit += 1
        except Exception: bit += 1   # مهلةٌ أو استثناءُ صفحة ⇒ السيناريو سقط
    try: b.close()
    except Exception: pass
    print(('✅' if bit == len(MUTANTS) else '❌') + ' dom-smoke/signup-admin --self-test: mutants %d/%d' % (bit, len(MUTANTS)))
    sys.stdout.flush(); os._exit(0 if bit == len(MUTANTS) else 1)
