#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""M301 (29/12/2026) — متطلباتُ التسجيل يحدّدها المشرف + صورةُ البطاقة النقابية، بمتصفحٍ حقيقي على auth.html نفسها.
الصفحةُ تُخدَّم كما هي من المستودع؛ نداءاتُ Supabase ومربعُ Cloudflare يجيب عنها هذا الملف ويسجّل كلَّ كتابة.
  default  — الثلاثة إلزامي: الحقولُ ظاهرة بنجمتها · بلا رقمٍ نقابي أو بلا صورة ⇒ رسالةٌ ولا حسابَ يُنشأ ·
             بالصورة ⇒ تُصغَّر إلى JPEG وتُرفع لمجلد الحساب الجديد ثم يُسجَّل الطلبُ بمسارها ⇒ صفحةُ الانتظار
  relaxed  — فرعٌ اختياري · رقمٌ مخفي · صورةٌ اختيارية ⇒ يُنشأ الحساب بلا رفعٍ وبلا مفتاح المسار
  hidden   — الثلاثة مخفية ⇒ لا تظهر، وما كُتب قبل وصول الإعداد لا يُرسل
  noload   — الخادمُ لا يجيب بالمتطلبات ⇒ لا حسابَ يُنشأ ورسالةٌ واضحة
  upfail   — الرفعُ يفشل مرتين ⇒ الطلبُ يُسجَّل بلا مسار، والجلسةُ تبقى ليرفعها صاحبُه من صفحة الانتظار (M303)
  rowfail  — تسجيلُ الطلب يفشل ⇒ الصورةُ المرفوعة تُحذف (لا صورةَ يتيمة)
  badfile  — ملفٌّ ليس صورة، أو صورةٌ لا يفكّها المتصفح (HEIC خارج Safari · ملفٌّ تالف) ⇒ رسالةٌ ولا معاينة ولا رفع
  looks    — حاسوب/هاتف · فاتح/داكن · عربي/إنجليزي: الحقولُ والرسائلُ مترجمة، بلا فيضٍ أفقي وبلا أخطاء JS
--self-test: كلُّ طفرةٍ (auth.html تُخدَّم معدَّلة) يجب أن تُسقط سيناريو."""
import os, sys, json, re, struct, zlib, time, base64, threading
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'e2e'))
try:
    from playwright.sync_api import sync_playwright
except ImportError:
    print('⏭️  playwright غير مثبت — تخطّي مثبت «متطلبات التسجيل»'); sys.exit(0)
from backend import serve, ROOT, b64
from _fonts.hermetic import hermetic_fonts
SELF = '--self-test' in sys.argv
PORT = 8911 + (1 if SELF else 0)
serve(PORT)
BASE = 'http://127.0.0.1:%d/' % PORT
FAILS, N, MUT = [], [0], {}
SHOTS = os.environ.get('SRQ_SHOTS')
NEW_UID = '22222222-2222-2222-2222-222222222222'
EXP = int(time.time()) + 86400
USER = {'id': NEW_UID, 'aud': 'authenticated', 'role': 'authenticated', 'email': 'new@t.t', 'app_metadata': {}, 'user_metadata': {}, 'created_at': '2026-12-29T00:00:00Z'}
SESSION = {'access_token': b64({'alg': 'HS256', 'typ': 'JWT'}) + '.' + b64({'sub': NEW_UID, 'role': 'authenticated', 'exp': EXP, 'aud': 'authenticated'}) + '.sig',
           'refresh_token': 'r', 'token_type': 'bearer', 'expires_in': 86400, 'expires_at': EXP, 'user': USER}
TURNSTILE = """(function(){var n=0;window.turnstile={render:function(el,o){var id='w'+(++n);el.setAttribute('data-ts',id);
  setTimeout(function(){try{o.callback&&o.callback('TOK-'+id);}catch(e){}},20);return id;},getResponse:function(id){return 'TOK-'+id;},reset:function(){},remove:function(){}};
  if(window.onSyDentTurnstileLoad)window.onSyDentTurnstileLoad();})();"""
class Bite(Exception): pass
def ok(tag, c, info=''):
    N[0] += 1
    if not c:
        FAILS.append(tag + (' — ' + str(info)[:300] if info != '' else ''))
        if SELF: raise Bite(tag)

def png(w, h):
    """صورةُ PNG حقيقية (تدرّجٌ رمادي) — يفكّها المتصفح ويصغّرها كما يفعل بصورة الكاميرا."""
    raw = b''.join(b'\x00' + bytes(((x + y) % 256 for x in range(w))) for y in range(h))
    def chunk(t, d): return struct.pack('>I', len(d)) + t + d + struct.pack('>I', zlib.crc32(t + d) & 0xffffffff)
    return b'\x89PNG\r\n\x1a\n' + chunk(b'IHDR', struct.pack('>IIBBBBB', w, h, 8, 0, 0, 0, 0)) + chunk(b'IDAT', zlib.compress(raw, 6)) + chunk(b'IEND', b'')
CARD_PNG = png(2400, 1500)

class Back:
    """ما يجيب به الخادم، وما وصله."""
    def __init__(self, req=None, settings_fail=False, upload_fail=0, row_fail=False):
        self.req = {'signup_req_branch': 'required', 'signup_req_syndicate_no': 'required', 'signup_req_card': 'required'} if req is None else req
        self.settings_fail = settings_fail; self.upload_fail = upload_fail; self.row_fail = row_fail
        self.settings_reads = 0; self.signups = []; self.uploads = []; self.upload_tries = 0; self.rows = []; self.removed = []; self.settings_auth = []
    def handle(self, rt):
        r = rt.request; url = r.url; path = url.split('?')[0]
        J = lambda o, s=200: rt.fulfill(status=s, content_type='application/json', body=json.dumps(o))
        if 'challenges.cloudflare.com' in url: return rt.fulfill(status=200, content_type='application/javascript', body=TURNSTILE)
        if '/rest/v1/platform_settings' in path:
            if 'signup_req_' in url:
                self.settings_reads += 1; self.settings_auth.append(r.headers.get('authorization', ''))
                if self.settings_fail: return J({'message': 'down'}, 503)
                if 'key=eq.signup_req_card' in url: return J([{'value': self.req.get('signup_req_card', 'required')}])   # صفحةُ الانتظار تقرأ مفتاحاً واحداً
                return J([{'key': k, 'value': v} for k, v in self.req.items()])
            return J([])
        if '/rest/v1/rpc/signup_identity_available' in path: return J({'phone_taken': False, 'email_taken': False})
        if '/rest/v1/rpc/' in path: return J(None)
        if '/auth/v1/signup' in path:
            try: self.signups.append(json.loads(r.post_data or '{}'))
            except Exception: self.signups.append({})
            return J(SESSION)
        if '/auth/v1/user' in path: return J(USER)
        if '/auth/v1/logout' in path: return rt.fulfill(status=204, body='')
        if '/auth/v1/' in path: return J(SESSION)
        if '/storage/v1/object/syndicate-cards' in path:
            if r.method == 'DELETE':
                try: self.removed += json.loads(r.post_data or '{}').get('prefixes', [])
                except Exception: pass
                return J([])
            self.upload_tries += 1
            if self.upload_tries <= self.upload_fail: return J({'statusCode': '500', 'error': 'Internal', 'message': 'storage down'}, 500)
            body = r.post_data_buffer or b''
            name = path.split('/storage/v1/object/syndicate-cards/')[1]
            self.uploads.append({'name': name, 'body': bytes(body), 'bearer': r.headers.get('authorization', '')})
            return J({'Key': 'syndicate-cards/' + name, 'Id': 'obj1'})
        if '/rest/v1/trial_requests' in path:
            if r.method == 'POST':
                try: row = json.loads(r.post_data or '{}')
                except Exception: row = {}
                if self.row_fail: return J({'code': '42501', 'message': 'denied', 'details': None, 'hint': None}, 403)
                self.rows.append(row); return rt.fulfill(status=201, body='')
            return J([{'status': 'new', 'syndicate_card_path': self.rows[-1].get('syndicate_card_path')}] if self.rows else [])
        if 'supabase.co' in url: return J([])
        if url.startswith('http://127.0.0.1:'):
            name = path.split('/')[-1]
            if name in MUT:
                s = open(os.path.join(ROOT, name), encoding='utf-8').read(); a, b = MUT[name]
                if a not in s: raise RuntimeError('طفرةٌ بلا مرساة: ' + name)
                return rt.fulfill(status=200, content_type='text/html; charset=utf-8' if name.endswith('.html') else 'application/javascript; charset=utf-8', body=s.replace(a, b, 1))
            return rt.continue_()
        return rt.abort()

def open_page(b, back, w=1366, h=900, theme='light', lang='ar', url='auth.html'):
    ctx = b.new_context(viewport={'width': w, 'height': h}, service_workers='block', has_touch=(w < 800))
    ctx.route('**/*', back.handle)
    hermetic_fonts(ctx)
    L = {'sydent.lang': lang, 'sydent_theme': theme}
    ctx.add_init_script('(()=>{const L=%s;for(const k in L){try{if(localStorage.getItem(k)===null)localStorage.setItem(k,L[k])}catch(e){}}})()' % json.dumps(L))
    p = ctx.new_page(); p.set_default_timeout(15000); errs = []
    p.on('pageerror', lambda e: errs.append(str(e)[:300]))
    p.goto(BASE + url)
    return ctx, p, errs

def to_register(p, back, expect_loaded=True):
    p.wait_for_function("()=>typeof doRegister==='function' && typeof regReqLoad==='function'")
    p.evaluate("()=>switchTab('register')")
    if expect_loaded: p.wait_for_function("()=>regReqLoaded===true")
    else: p.wait_for_timeout(700)
    p.wait_for_function("()=>!!window.getTurnstileToken('register')")

STATE = """()=>{const o={};document.querySelectorAll('#registerForm [data-signup-field]').forEach(g=>{
  const vis=e=>!!(e&&e.getClientRects().length);
  o[g.getAttribute('data-signup-field')]={shown:vis(g),star:vis(g.querySelector('label .req')),opt:vis(g.querySelector('label [data-opt]'))};});
  o.cityReq=document.getElementById('regCity').required;o.synReq=document.getElementById('regSyndicateNo').required;return o;}"""
def fill(p, city='دمشق', syn='12345', card=True, wait_card=True):
    p.fill('#regName', 'رامي يوسف'); p.fill('#regPhone', '0944123456'); p.fill('#regEmail', 'rami@gmail.com'); p.fill('#regPass', 'Xk9$mQ2vLp7w')
    if city is not None and p.evaluate("()=>!!document.getElementById('regCity').getClientRects().length"): p.select_option('#regCity', index=1)   # «دمشق» — بالفهرس: نصُّ الخيار يُترجَم بالإنجليزية
    if syn is not None and p.evaluate("()=>!!document.getElementById('regSyndicateNo').getClientRects().length"): p.fill('#regSyndicateNo', syn)
    if card:
        p.set_input_files('#regCardFile', {'name': 'card.png', 'mimeType': 'image/png', 'buffer': CARD_PNG})
        if wait_card: p.wait_for_function("()=>regCard!==null && !regCardBusy")
def submit(p):
    p.evaluate("()=>document.getElementById('registerForm').requestSubmit()")
def msg(p):
    return p.evaluate("()=>{const m=document.getElementById('msg');return m.classList.contains('show')?m.textContent:''}")
AR = re.compile('[\u0600-\u06FF]')

def s_default(b):
    back = Back(); ctx, p, errs = open_page(b, back)
    to_register(p, back)
    st = p.evaluate(STATE)
    ok('default: الحقولُ الثلاثة ظاهرة بنجمة الإلزام وبلا «اختياري»', all(st[f]['shown'] and st[f]['star'] and not st[f]['opt'] for f in ('branch', 'syndicate_no', 'card')), st)
    ok('default: required على الفرع والرقم', st['cityReq'] and st['synReq'], st)
    ok('default: القراءةُ بمفتاح النشر (كزائر) لا بجلسة', back.settings_auth and all(a.lower().startswith('bearer ') and '.sig' not in a for a in back.settings_auth), back.settings_auth[:1])
    # بلا رقمٍ نقابي: السمةُ required تُزال لتُرى رسالةُ الصفحة لا رسالةُ المتصفح
    fill(p, syn='', card=True)
    p.evaluate("()=>{document.getElementById('regSyndicateNo').required=false}")
    submit(p); p.wait_for_timeout(500)
    ok('default: بلا رقمٍ نقابي ⇒ رسالةٌ ولا حساب', 'الرقم النقابي إلزامي' in msg(p) and not back.signups, msg(p))
    # بلا صورة
    p.fill('#regSyndicateNo', '12345'); p.evaluate("()=>regCardClear()")
    ok('default: «إزالة» تعيد زرَّ الاختيار وتُخفي المعاينة', p.evaluate("()=>regCard===null && !document.getElementById('regCardBtn').classList.contains('hidden') && document.getElementById('regCardPrev').classList.contains('hidden') && document.getElementById('regCardFile').value===''"))
    submit(p); p.wait_for_timeout(500)
    ok('default: بلا صورة البطاقة ⇒ رسالةٌ ولا حساب', 'صورة البطاقة النقابية إلزامية' in msg(p) and not back.signups and not back.uploads, msg(p))
    ok('default: الرسالةُ داخل الشاشة (النموذج طويل)', p.evaluate("()=>{const r=document.getElementById('msg').getBoundingClientRect();return r.top>=0&&r.bottom<=innerHeight}"))
    # بالصورة
    p.set_input_files('#regCardFile', {'name': 'card.png', 'mimeType': 'image/png', 'buffer': CARD_PNG})
    p.wait_for_function("()=>regCard!==null && !regCardBusy")
    c = p.evaluate("()=>({type:regCard.type,ext:regCard.ext,size:regCard.blob.size,prev:!document.getElementById('regCardPrev').classList.contains('hidden'),btn:document.getElementById('regCardBtn').classList.contains('hidden'),img:document.getElementById('regCardImg').naturalWidth})")
    ok('default: الصورةُ تُصغَّر إلى JPEG أطولُ ضلعها 1800', c['type'] == 'image/jpeg' and c['ext'] == 'jpg' and 0 < c['size'] < 5 * 1024 * 1024, c)
    p.wait_for_function("()=>document.getElementById('regCardImg').naturalWidth>0")
    ok('default: المعاينةُ تظهر مكان الزر', c['prev'] and c['btn'] and p.evaluate("()=>document.getElementById('regCardImg').naturalWidth") == 1800, c)
    if SHOTS: p.screenshot(path=os.path.join(SHOTS, 'default-desktop-light-ar.png'), full_page=True)
    submit(p)
    p.wait_for_url('**/pending.html**', timeout=15000)
    ok('default: حسابٌ واحد أُنشئ والبيانات النقابية بـuser_metadata', len(back.signups) == 1 and back.signups[0].get('data', {}).get('syndicate_no') == '12345' and back.signups[0].get('data', {}).get('syndicate_branch') == 'دمشق', back.signups[:1])
    up = back.uploads[0] if back.uploads else {'name': '', 'body': b'', 'bearer': ''}
    ok('default: رفعٌ واحد لمجلد الحساب الجديد بامتداد jpg', len(back.uploads) == 1 and re.match(r'^' + NEW_UID + r'/card-\d+\.jpg$', up['name']) is not None, up['name'])
    # العميلُ يرفع multipart: نوعُ الجزء image/jpeg وبعد ترويسته مباشرةً توقيعُ JPEG
    ok('default: المرفوعُ JPEG فعلاً وبجلسة الحساب الجديد', re.search(rb'Content-Type: image/jpeg\r\n\r\n\xff\xd8\xff', up['body']) is not None and '.sig' in up['bearer'], (up['body'][:160], up['bearer'][:20]))
    row = back.rows[0] if back.rows else {}
    ok('default: الطلبُ يحمل مسارَ الصورة والرقمَ والفرع', len(back.rows) == 1 and row.get('syndicate_card_path') == up['name'] and row.get('syndicate_no') == '12345' and row.get('city') == 'دمشق' and row.get('status') == 'new' and row.get('user_id') == NEW_UID, row)
    ok('default: صفحةُ الانتظار بلا تنبيه البطاقة', 'card=missing' not in p.url and not p.evaluate("()=>document.getElementById('cardNote').classList.contains('show')"), p.url)
    ok('default: لا أخطاء JS', not errs, errs[:2]); ctx.close()

def s_relaxed(b):
    back = Back({'signup_req_branch': 'optional', 'signup_req_syndicate_no': 'hidden', 'signup_req_card': 'optional'}); ctx, p, errs = open_page(b, back)
    to_register(p, back)
    st = p.evaluate(STATE)
    ok('relaxed: الفرعُ والصورة «اختياري» بلا نجمة، والرقمُ مخفي', st['branch']['shown'] and st['branch']['opt'] and not st['branch']['star'] and not st['syndicate_no']['shown'] and st['card']['shown'] and st['card']['opt'] and not st['card']['star'], st)
    ok('relaxed: لا required على حقلٍ اختياري أو مخفي', not st['cityReq'] and not st['synReq'], st)
    fill(p, city=None, syn=None, card=False)
    submit(p); p.wait_for_url('**/pending.html**', timeout=15000)
    row = back.rows[0] if back.rows else {'x': 1}
    ok('relaxed: يُنشأ الحساب بلا رفعٍ وبلا مفتاح المسار', len(back.signups) == 1 and not back.uploads and len(back.rows) == 1 and 'syndicate_card_path' not in row and row.get('city') is None and row.get('syndicate_no') is None, row)
    ok('relaxed: لا أخطاء JS', not errs, errs[:2]); ctx.close()

def s_hidden(b):
    back = Back({'signup_req_branch': 'hidden', 'signup_req_syndicate_no': 'hidden', 'signup_req_card': 'hidden'}); ctx, p, errs = open_page(b, back)
    to_register(p, back)
    st = p.evaluate(STATE)
    ok('hidden: الحقولُ الثلاثة لا تظهر', not any(st[f]['shown'] for f in ('branch', 'syndicate_no', 'card')), st)
    # قيمٌ بقيت بالحقول (كُتبت قبل وصول الإعداد) لا تُرسل
    p.evaluate("()=>{document.getElementById('regCity').value='حلب';document.getElementById('regSyndicateNo').value='999';regCard={blob:new Blob(['x'],{type:'image/jpeg'}),type:'image/jpeg',ext:'jpg',url:''}}")
    fill(p, city=None, syn=None, card=False)
    submit(p); p.wait_for_url('**/pending.html**', timeout=15000)
    row = back.rows[0] if back.rows else {'x': 1}
    ok('hidden: حقلٌ مخفيٌّ لا تُرسل قيمته ولا صورته', len(back.rows) == 1 and row.get('city') is None and row.get('syndicate_no') is None and 'syndicate_card_path' not in row and not back.uploads and back.signups[0].get('data', {}).get('syndicate_no') == '', row)
    ok('hidden: لا أخطاء JS', not errs, errs[:2]); ctx.close()

def s_unknown(b):
    back = Back({'signup_req_branch': 'whatever', 'signup_req_card': ''}); ctx, p, errs = open_page(b, back)   # قيمةٌ مجهولة · فارغة · مفتاحٌ غائب
    to_register(p, back)
    st = p.evaluate(STATE)
    ok('unknown: قيمةٌ مجهولة أو مفتاحٌ غائب ⇒ إلزامي', all(st[f]['shown'] and st[f]['star'] for f in ('branch', 'syndicate_no', 'card')), st)
    ctx.close()

def s_noload(b):
    back = Back(settings_fail=True); ctx, p, errs = open_page(b, back)
    to_register(p, back, expect_loaded=False)
    st = p.evaluate(STATE)
    ok('noload: بلا جوابٍ يُرسم الافتراضي (الثلاثة إلزامي)', all(st[f]['shown'] and st[f]['star'] for f in ('branch', 'syndicate_no', 'card')), st)
    fill(p)
    before = back.settings_reads
    submit(p); p.wait_for_timeout(900)
    ok('noload: محاولةُ تحميلٍ أخيرة عند الإرسال', back.settings_reads > before, (before, back.settings_reads))
    ok('noload: لا حسابَ يُنشأ ورسالةٌ واضحة', not back.signups and not back.uploads and 'تعذّر تحميل متطلبات التسجيل' in msg(p), msg(p))
    ok('noload: الزرُّ يعود حراً', p.evaluate("()=>!document.getElementById('regBtn').disabled"))
    back.settings_fail = False                 # عادت الشبكة ⇒ الإرسالُ نفسُه ينجح
    submit(p); p.wait_for_url('**/pending.html**', timeout=15000)
    ok('noload: بعد عودة الخادم يكتمل التسجيل', len(back.signups) == 1 and len(back.rows) == 1 and back.rows[0].get('syndicate_card_path'), back.rows[:1])
    ctx.close()

def s_upfail(b):
    back = Back(upload_fail=2); ctx, p, errs = open_page(b, back)
    to_register(p, back); fill(p); submit(p)
    p.wait_for_url('**/pending.html**', timeout=15000)
    row = back.rows[0] if back.rows else {'x': 1}
    ok('upfail: محاولتان ثم الطلبُ يُسجَّل بلا مسار', back.upload_tries == 2 and not back.uploads and len(back.rows) == 1 and 'syndicate_card_path' not in row and row.get('syndicate_no') == '12345', (back.upload_tries, row))
    p.wait_for_function("()=>document.getElementById('cardBox').getClientRects().length>0")
    ok('upfail: الجلسةُ تبقى وصفحةُ الانتظار تعرض صندوقَ رفع الصورة الناقصة (M303)', 'card=missing' in p.url and p.evaluate("()=>!!localStorage.getItem('sydent.auth') && document.getElementById('cardBox').classList.contains('need') && document.getElementById('cardNote').getClientRects().length===0"), p.url)
    if SHOTS: p.screenshot(path=os.path.join(SHOTS, 'pending-card-missing.png'), full_page=True)
    ctx.close()
    back = Back(upload_fail=1); ctx, p, errs = open_page(b, back)
    to_register(p, back); fill(p); submit(p)
    p.wait_for_url('**/pending.html**', timeout=15000)
    ok('upfail: فشلٌ واحد ⇒ المحاولةُ الثانية ترفع والطلبُ يحمل المسار', back.upload_tries == 2 and len(back.uploads) == 1 and back.rows and back.rows[0].get('syndicate_card_path') == back.uploads[0]['name'] and 'card=missing' not in p.url, (back.upload_tries, back.rows[:1]))
    p.wait_for_function("()=>typeof pendLoad==='function'"); p.wait_for_timeout(500)
    ok('upfail: رفعٌ نجح ⇒ تسجيلُ الخروج كما كان ولا صندوقَ بصفحة الانتظار', p.evaluate("()=>!localStorage.getItem('sydent.auth') && document.getElementById('cardBox').getClientRects().length===0"))
    ctx.close()

def s_rowfail(b):
    back = Back(row_fail=True); ctx, p, errs = open_page(b, back)
    to_register(p, back); fill(p); submit(p)
    p.wait_for_function("()=>document.getElementById('msg').classList.contains('show')")
    p.wait_for_timeout(600)
    ok('rowfail: الصورةُ المرفوعة تُحذف حين يفشل تسجيل الطلب', len(back.uploads) == 1 and back.removed == [back.uploads[0]['name']], (back.uploads and back.uploads[0]['name'], back.removed))
    ok('rowfail: يبقى على صفحة التسجيل برسالة', 'auth.html' in p.url and msg(p) != '', (p.url, msg(p)))
    ctx.close()

def s_badfile(b):
    back = Back(); ctx, p, errs = open_page(b, back)
    to_register(p, back)
    p.set_input_files('#regCardFile', {'name': 'notes.txt', 'mimeType': 'text/plain', 'buffer': b'hello'})
    p.wait_for_timeout(500)
    ok('badfile: ملفٌّ ليس صورة ⇒ رسالةٌ ولا معاينة', 'ليس صورة مدعومة' in msg(p) and p.evaluate("()=>regCard===null && document.getElementById('regCardPrev').classList.contains('hidden')"), msg(p))
    p.set_input_files('#regCardFile', {'name': 'broken.jpg', 'mimeType': 'image/jpeg', 'buffer': b'\xff\xd8\xff' + b'not a real image'})
    p.wait_for_function("()=>!regCardBusy"); p.wait_for_timeout(300)
    ok('badfile: ملفٌّ بامتداد صورة لا يُفكّ ⇒ يُرفض (M305: لا يُرفع إلا ما فكّه المتصفح)', 'تعذّرت قراءة الصورة' in msg(p) and p.evaluate("()=>regCard===null && document.getElementById('regCardPrev').classList.contains('hidden') && !document.getElementById('regCardBtn').disabled"), msg(p))
    p.set_input_files('#regCardFile', {'name': 'IMG_0042.HEIC', 'mimeType': 'image/heic', 'buffer': b'\x00\x00\x00\x18ftypheic' + b'\x00' * 64})
    p.wait_for_function("()=>!regCardBusy"); p.wait_for_timeout(300)
    ok('badfile: HEIC لا يفكّها هذا المتصفح ⇒ رسالةٌ تقول ماذا يفعل، ولا صورة', 'HEIC' in msg(p) and 'بالكاميرا مباشرة' in msg(p) and p.evaluate("()=>regCard===null"), msg(p))
    fill(p, card=False); submit(p); p.wait_for_timeout(500)
    ok('badfile: والتسجيلُ بلا صورة يبقى مرفوضاً', 'صورة البطاقة النقابية إلزامية' in msg(p) and not back.signups, msg(p))
    ok('badfile: لا أخطاء JS', not errs, errs[:2]); ctx.close()

def s_looks(b):
    for (w, h, theme, lang) in [(1366, 900, 'dark', 'en'), (390, 844, 'light', 'ar'), (390, 844, 'dark', 'en'), (360, 740, 'light', 'en')]:
        tag = 'looks %dx%d %s %s' % (w, h, theme, lang)
        back = Back(); ctx, p, errs = open_page(b, back, w, h, theme, lang)
        to_register(p, back)
        p.wait_for_timeout(400)
        ok(tag + ': بلا فيضٍ أفقي', p.evaluate("()=>document.documentElement.scrollWidth<=innerWidth+1"), p.evaluate("()=>[document.documentElement.scrollWidth,innerWidth]"))
        fill(p)
        p.wait_for_function("()=>document.getElementById('regCardImg').naturalWidth>0")
        inside = p.evaluate("""()=>{const g=document.querySelector('[data-signup-field="card"]').getBoundingClientRect();
          return ['#regCardPrev','#regCardImg','.reg-file-x','.reg-file-ok'].every(s=>{const r=document.querySelector(s).getBoundingClientRect();return r.width>0&&r.left>=g.left-1&&r.right<=g.right+1;});}""")
        ok(tag + ': المعاينةُ وزرُّ الإزالة داخل الحقل', inside)
        if lang == 'en':
            txt = p.evaluate("()=>[...document.querySelectorAll('#registerForm [data-signup-field]')].map(g=>g.innerText).join(' | ')")
            ok(tag + ': الحقولُ الثلاثة مترجمة كاملةً', not AR.search(txt), txt[:300])
            p.evaluate("()=>regCardClear()"); submit(p); p.wait_for_timeout(600)
            ok(tag + ': رسالةُ الصورة الإلزامية مترجمة', msg(p) != '' and not AR.search(msg(p)), msg(p))
            p.evaluate("()=>{const b=document.getElementById('regCardBtn');b.textContent='جارٍ تجهيز الصورة…'}"); p.wait_for_timeout(200)
            ok(tag + ': نصُّ «جارٍ تجهيز الصورة» مترجم', not AR.search(p.evaluate("()=>document.getElementById('regCardBtn').textContent")))
        if SHOTS: p.screenshot(path=os.path.join(SHOTS, 'looks-%d-%s-%s.png' % (w, theme, lang)), full_page=True)
        ok(tag + ': لا أخطاء JS', not errs, errs[:2]); ctx.close()
    for lang in ('ar', 'en'):
        back = Back(); ctx, p, errs = open_page(b, back, 390, 844, 'dark', lang, 'pending.html?contact=0944123456&type=phone&card=missing')
        p.wait_for_timeout(500)
        t = p.evaluate("()=>{const n=document.getElementById('cardNote');return n.getClientRects().length?n.innerText:''}")
        ok('looks pending %s: تنبيهُ البطاقة ظاهر%s' % (lang, ' ومترجم' if lang == 'en' else ''), t != '' and (lang == 'ar' or not AR.search(t)), t)
        ok('looks pending %s: بلا فيضٍ أفقي وبلا أخطاء' % lang, p.evaluate("()=>document.documentElement.scrollWidth<=innerWidth+1") and not errs, errs[:2])
        ctx.close()
    back = Back(); ctx, p, errs = open_page(b, back, 390, 844, 'light', 'ar', 'pending.html?contact=0944123456&type=phone')
    p.wait_for_timeout(300)
    ok('looks pending: بلا ?card=missing لا تنبيه', p.evaluate("()=>document.getElementById('cardNote').getClientRects().length===0"))
    ctx.close()

SCEN = [('default', s_default), ('relaxed', s_relaxed), ('hidden', s_hidden), ('unknown', s_unknown), ('noload', s_noload),
        ('upfail', s_upfail), ('rowfail', s_rowfail), ('badfile', s_badfile), ('looks', s_looks)]
MUTANTS = [   # الاسم · الملف · المرساة · البديل · السيناريو الذي يجب أن يسقط
    ('الصورة الإلزامية لا تُفحص', 'auth.html', "  if (regReq.card === 'required' && !card) {", "  if (false) {", s_default),
    ('الرقم الإلزامي لا يُفحص', 'auth.html', "  if (regReq.syndicate_no === 'required' && !syndicateNo) {", "  if (false) {", s_default),
    ('الصورة تُرفع كما هي بلا تصغير', 'signup-card.js', "            end(resolve, { blob: b, type: 'image/jpeg', ext: 'jpg' });", "            end(resolve, { blob: file, type: 'image/png', ext: 'png' });", s_default),
    ('الطلب لا يحمل مسار الصورة', 'auth.html', "    if (cardPath) trRow.syndicate_card_path = cardPath;", "", s_default),
    ('الصورة تُرفع خارج مجلد الحساب', 'signup-card.js', "    var path = uid + '/card-' + Date.now() + '.' + card.ext;", "    var path = 'cards/card-' + Date.now() + '.' + card.ext;", s_default),
    ('الإعداد لا يُطبَّق على النموذج', 'auth.html', "      regReqLoaded = true;\n      regReqApply();", "      regReqLoaded = true;", s_relaxed),
    ('حقلٌ اختياري يبقى required', 'auth.html', "  if (c) c.required = (regReq.branch === 'required');", "", s_relaxed),
    ('حقلٌ مخفي تُرسل قيمته', 'auth.html', "  const syndicateNo = (synEl && regReq.syndicate_no !== 'hidden') ? synEl.value.trim() : '';", "  const syndicateNo = synEl ? synEl.value.trim() : '';", s_hidden),
    ('صورةُ حقلٍ مخفي تُرفع', 'auth.html', "  const card = (regReq.card === 'hidden') ? null : regCard;", "  const card = regCard;", s_hidden),
    ('قيمةٌ مجهولة تُخفي الحقل', 'auth.html', "  return REG_REQ_MODES.indexOf(v) > -1 ? v : 'required';", "  return REG_REQ_MODES.indexOf(v) > -1 ? v : 'hidden';", s_unknown),
    ('حسابٌ يُنشأ بلا جواب المتطلبات', 'auth.html', "    if (!regReqLoaded) { showMsg('❌ تعذّر تحميل متطلبات التسجيل — تحقّق من اتصالك ثم أعد المحاولة', 'error'); return; }", "", s_noload),
    ('فشلُ الرفع يُسقط الطلب', 'auth.html', "      cardFailed = !cardPath;", "      cardFailed = !cardPath; if (cardFailed) throw new Error('upload');", s_upfail),
    ('محاولةُ رفعٍ واحدة', 'signup-card.js', "    for (var i = 0; i < 2; i++) {", "    for (var i = 0; i < 1; i++) {", s_upfail),
    ('صفحة الانتظار لا تُخبَر', 'auth.html', " + (cardFailed ? '&card=missing' : '');", ";", s_upfail),
    ('صورةٌ يتيمة تبقى', 'auth.html', "      if (cardPath) { try { await window.sb.storage.from('syndicate-cards').remove([cardPath]); } catch (eRm) {} }", "", s_rowfail),
    ('HEIC غير مفكوكة تُرفع كما هي', 'signup-card.js', "        end(reject, new Error((t === 'image/heic' || t === 'image/heif') ? 'heic' : 'type'));", "        end(resolve, { blob: file, type: t, ext: 'heic' });", s_badfile),
    ('HEIC بلا رسالتها', 'auth.html', "      : (e && e.message === 'heic')", "      : (false)", s_badfile),
    ('ملفٌّ غير صورة يُقبل', 'signup-card.js', "    if (t) return '';                         // نوعٌ معلَن وليس صورةً مدعومة", "    if (t) return 'image/jpeg';", s_badfile),
    ('فشلُ الرفع يُخرج صاحبَه قبل أن يرفعها', 'auth.html', "    if (!cardFailed) { try { await window.sb.auth.signOut({ scope: 'local' }); } catch(e) {} }", "    try { await window.sb.auth.signOut({ scope: 'local' }); } catch(e) {}", s_upfail),
    ('رفعٌ نجح يُبقي الجلسة', 'auth.html', "    if (!cardFailed) { try { await window.sb.auth.signOut({ scope: 'local' }); } catch(e) {} }", "", s_upfail),
]

with sync_playwright() as pw:
    b = pw.chromium.launch()
    if not SELF:
        for name, fn in SCEN:
            try: fn(b)
            except Exception as e: FAILS.append('%s: استثناء — %s' % (name, str(e)[:300]))
        b.close()
        for f in FAILS: print('FAIL', f)
        print(('✅' if not FAILS else '❌') + ' dom-smoke/signup-req: %d/%d' % (N[0] - len(FAILS), N[0]))
        sys.exit(0 if not FAILS else 1)
    bit = 0
    for name, f, a, r, fn in MUTANTS:
        MUT.clear(); MUT[f] = (a, r); FAILS[:] = []
        try: fn(b); print('MUTANT SURVIVED:', name)
        except Bite: bit += 1
        except RuntimeError as e:
            if 'طفرةٌ بلا مرساة' in str(e): print('MUTANT DID NOT APPLY:', name)
            else: bit += 1
        except Exception: bit += 1   # مهلةٌ أو استثناءُ صفحة ⇒ السيناريو سقط
    b.close()
    print(('✅' if bit == len(MUTANTS) else '❌') + ' dom-smoke/signup-req --self-test: mutants %d/%d' % (bit, len(MUTANTS)))
    sys.exit(0 if bit == len(MUTANTS) else 1)
