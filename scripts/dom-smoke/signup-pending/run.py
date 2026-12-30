#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""M303 (30/12/2026) — صاحبُ طلبٍ «جديد» يرفع صورةَ بطاقته النقابية أو يبدّلها من صفحة الانتظار، بمتصفحٍ حقيقي.
pending.html و auth.html و signup-card.js تُخدَّم كما هي من المستودع؛ نداءاتُ Supabase يجيب عنها هذا الملف ويسجّل كلَّ كتابة.
  guest     — بلا جلسة: الصفحةُ كما كانت · ?card=missing ⇒ تنبيهٌ يدلّ على تسجيل الدخول · لا قراءةَ للطلب
  missing   — جلسةٌ وطلبٌ جديد بلا صورة والصورةُ إلزامية ⇒ صندوقٌ «ناقصة» · اختيارُ صورة ⇒ تُصغَّر وتُرفع لمجلد الحساب
              ثم تُربط بالطلب (signup_attach_card) ⇒ «مرفوعة» ومعاينة وزرُّ «تغيير الصورة»
  replace   — صورةٌ مربوطة + صورةٌ يتيمة بالمجلد ⇒ اليتيمةُ تُحذف قبل الرفع، والقديمةُ بعد الربط، والحاليةُ لا تُمسّ قبله
  optional  — الصورةُ اختيارية ⇒ صندوقٌ محايد · hidden ⇒ لا صندوق · تعذّرت قراءةُ الإعداد ⇒ لا صندوق
  status    — مقبول ⇒ التطبيق (تحويلٌ تلقائي واحد كلَّ نصف دقيقة — حارسُ ارتداد) · مرفوض/موقوف ⇒ صفحةُ الدخول برسالتها وتُمسح الجلسة · «تحديث حالة الطلب» · «تسجيل الخروج»
  upfail    — الرفعُ يفشل مرتين ⇒ رسالةٌ ولا ربط · attachfail ⇒ الصورةُ المرفوعة تُحذف ورسالة · جوابٌ ضاع ⇒ محاولةٌ ثانية
  lost      — الخادمُ ربط الصورة وضاع جوابُه ⇒ الحقيقةُ تُقرأ من الطلب · تبويبٌ قديم لا يحذف الصورةَ المربوطة (M304)
  reviewed  — رُوجع الطلب أثناء الرفع (not_pending) ⇒ تُقرأ الحالة من جديد
  badfile   — ملفٌّ ليس صورة، أو صورةٌ لا يفكّها المتصفح (HEIC خارج Safari · ملفٌّ تالف) ⇒ رسالةٌ ولا رفع
  login     — دخولٌ بطلبٍ جديد من auth.html ⇒ صفحةُ الانتظار والجلسةُ باقية (الرفعُ يحتاجها)
  looks     — حاسوب/هاتف · فاتح/داكن · عربي/إنجليزي: بلا فيضٍ أفقي وبلا أخطاء JS والنصوصُ مترجمة
--self-test: كلُّ طفرةٍ (الملفُّ يُخدَّم معدَّلاً) يجب أن تُسقط سيناريو."""
import os, sys, json, re, struct, zlib, time
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'e2e'))
try:
    from playwright.sync_api import sync_playwright
except ImportError:
    print('⏭️  playwright غير مثبت — تخطّي مثبت «رفع البطاقة من صفحة الانتظار»'); sys.exit(0)
from backend import serve, ROOT, b64
from _fonts.hermetic import hermetic_fonts
SELF = '--self-test' in sys.argv
PORT = 8921 + (1 if SELF else 0)
serve(PORT)
BASE = 'http://127.0.0.1:%d/' % PORT
FAILS, N, MUT = [], [0], {}
SHOTS = os.environ.get('SRP_SHOTS')
UID = '33333333-3333-3333-3333-333333333333'
EXP = int(time.time()) + 86400
USER = {'id': UID, 'aud': 'authenticated', 'role': 'authenticated', 'email': 'rami@gmail.com', 'app_metadata': {}, 'user_metadata': {}, 'created_at': '2026-12-29T00:00:00Z'}
TOKEN = b64({'alg': 'HS256', 'typ': 'JWT'}) + '.' + b64({'sub': UID, 'role': 'authenticated', 'exp': EXP, 'aud': 'authenticated', 'email': 'rami@gmail.com'}) + '.sig'
SESSION = {'access_token': TOKEN, 'refresh_token': 'r', 'token_type': 'bearer', 'expires_in': 86400, 'expires_at': EXP, 'user': USER}
TURNSTILE = """(function(){var n=0;window.turnstile={render:function(el,o){var id='w'+(++n);el.setAttribute('data-ts',id);
  setTimeout(function(){try{o.callback&&o.callback('TOK-'+id);}catch(e){}},20);return id;},getResponse:function(id){return 'TOK-'+id;},reset:function(){},remove:function(){}};
  if(window.onSyDentTurnstileLoad)window.onSyDentTurnstileLoad();})();"""
STUB = '<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><title>stub</title></head><body data-stub="%s">stub</body></html>'
class Bite(Exception): pass
def ok(tag, c, info=''):
    N[0] += 1
    if not c:
        FAILS.append(tag + (' — ' + str(info)[:300] if info != '' else ''))
        if SELF: raise Bite(tag)

def png(w, h):
    raw = b''.join(b'\x00' + bytes(((x + y) % 256 for x in range(w))) for y in range(h))
    def chunk(t, d): return struct.pack('>I', len(d)) + t + d + struct.pack('>I', zlib.crc32(t + d) & 0xffffffff)
    return b'\x89PNG\r\n\x1a\n' + chunk(b'IHDR', struct.pack('>IIBBBBB', w, h, 8, 0, 0, 0, 0)) + chunk(b'IDAT', zlib.compress(raw, 6)) + chunk(b'IEND', b'')
CARD_PNG = png(2400, 1500)
THUMB = png(180, 116)
OLD = UID + '/card-1.jpg'
STRAY = UID + '/card-0.jpg'

class Back:
    """ما يجيب به الخادم، وما وصله."""
    def __init__(self, status='new', path=None, mode='required', folder=None, upload_fail=0, attach=None, attach_drop=0, attach_lost=0, mode_fail=False, row_fail=False):
        self.row = None if status is None else {'status': status, 'syndicate_card_path': path}
        self.mode = mode; self.mode_fail = mode_fail; self.row_fail = row_fail
        self.folder = list(folder if folder is not None else ([path] if path else []))
        self.upload_fail = upload_fail; self.attach = attach; self.attach_drop = attach_drop; self.attach_lost = attach_lost
        self.upload_tries = 0; self.uploads = []; self.removed = []; self.attach_calls = []; self.row_reads = 0; self.signs = []; self.log = []
        self.logouts = 0; self.logins = 0; self.asked = []
    def handle(self, rt):
        r = rt.request; url = r.url; path = url.split('?')[0]
        J = lambda o, s=200: rt.fulfill(status=s, content_type='application/json', body=json.dumps(o))
        if 'challenges.cloudflare.com' in url: return rt.fulfill(status=200, content_type='application/javascript', body=TURNSTILE)
        if '/rest/v1/platform_settings' in path:
            if 'signup_req_card' in url and 'signup_req_branch' not in url:
                if self.mode_fail: return J({'message': 'down'}, 503)
                return J([{'value': self.mode}])
            if 'signup_req_' in url:
                return J([{'key': 'signup_req_branch', 'value': 'required'}, {'key': 'signup_req_syndicate_no', 'value': 'required'}, {'key': 'signup_req_card', 'value': self.mode}])
            return J([])
        if '/rest/v1/rpc/signup_attach_card' in path:
            try: p_path = json.loads(r.post_data or '{}').get('p_path')
            except Exception: p_path = None
            self.attach_calls.append({'path': p_path, 'bearer': r.headers.get('authorization', '')}); self.log.append('attach')
            if len(self.attach_calls) <= self.attach_drop: return rt.abort()
            if self.attach is not None: return J(self.attach)
            if not self.row or self.row['status'] != 'new': return J({'ok': False, 'error': 'not_pending'})
            if p_path not in self.folder: return J({'ok': False, 'error': 'no_file'})
            prev = self.row['syndicate_card_path']; self.row['syndicate_card_path'] = p_path
            if len(self.attach_calls) <= self.attach_lost: return rt.abort()   # الخادمُ ربطها والجوابُ ضاع
            return J({'ok': True, 'previous': prev})
        if '/rest/v1/rpc/' in path: return J(None)
        if '/auth/v1/token' in path: self.logins += 1; return J(SESSION)
        if '/auth/v1/user' in path: return J(USER)
        if '/auth/v1/logout' in path: self.logouts += 1; return rt.fulfill(status=204, body='')
        if '/auth/v1/' in path: return J(SESSION)
        if '/storage/v1/object/list/syndicate-cards' in path:
            return J([{'name': n.split('/', 1)[1], 'id': 'o' + str(i)} for i, n in enumerate(self.folder)])
        if '/storage/v1/object/sign/syndicate-cards/' in path:
            if r.method == 'POST':
                name = path.split('/storage/v1/object/sign/syndicate-cards/')[1]; self.signs.append(name)
                return J({'signedURL': '/object/sign/syndicate-cards/' + name + '?token=t'})
            return rt.fulfill(status=200, content_type='image/png', body=THUMB)
        if '/storage/v1/object/syndicate-cards' in path:
            if r.method == 'DELETE':
                try: gone = json.loads(r.post_data or '{}').get('prefixes', [])
                except Exception: gone = []
                att = self.row['syndicate_card_path'] if self.row else None
                self.asked.append({'want': list(gone), 'attached': att})   # ما طلب المتصفحُ حذفَه، وما كان مربوطاً لحظتها
                gone = [g for g in gone if g != att]        # M304: المربوطةُ بالطلب لا يحذفها صاحبُها (الخادمُ يتخطّاها بصمت)
                self.removed.append(list(gone)); self.log.append('remove:' + ','.join(str(g) for g in gone))
                self.folder = [n for n in self.folder if n not in gone]
                return J([{'name': g} for g in gone])
            self.upload_tries += 1
            if self.row and self.row['status'] != 'new':      # M304: الرفعُ لطلبٍ لم يُراجَع بعد
                return J({'statusCode': '403', 'error': 'Unauthorized', 'message': 'new row violates row-level security policy'}, 400)
            if self.upload_tries <= self.upload_fail: return J({'statusCode': '500', 'error': 'Internal', 'message': 'storage down'}, 500)
            name = path.split('/storage/v1/object/syndicate-cards/')[1]
            self.uploads.append({'name': name, 'body': bytes(r.post_data_buffer or b''), 'bearer': r.headers.get('authorization', '')}); self.log.append('upload')
            self.folder.append(name)
            return J({'Key': 'syndicate-cards/' + name, 'Id': 'obj1'})
        if '/rest/v1/trial_requests' in path:
            if r.method == 'GET':
                self.row_reads += 1
                if self.row_fail: return J({'message': 'down'}, 503)
                return J([self.row] if self.row else [])
            return J([])
        if 'supabase.co' in url: return J([])
        if url.startswith('http://127.0.0.1:'):
            name = path.split('/')[-1]
            if name in ('index.html', 'landing.html'): return rt.fulfill(status=200, content_type='text/html; charset=utf-8', body=STUB % name)
            if name in MUT:
                s = open(os.path.join(ROOT, name), encoding='utf-8').read(); a, b = MUT[name]
                if a not in s: raise RuntimeError('طفرةٌ بلا مرساة: ' + name)
                return rt.fulfill(status=200, content_type='text/html; charset=utf-8' if name.endswith('.html') else 'application/javascript; charset=utf-8', body=s.replace(a, b, 1))
            return rt.continue_()
        return rt.abort()

def open_page(b, back, w=1366, h=900, theme='light', lang='ar', url='pending.html', signed=True, ss=None):
    ctx = b.new_context(viewport={'width': w, 'height': h}, service_workers='block', has_touch=(w < 800))
    ctx.route('**/*', back.handle)
    hermetic_fonts(ctx)
    L = {'sydent.lang': lang, 'sydent_theme': theme}
    if signed: L['sydent.auth'] = json.dumps(SESSION)
    # مرةً واحدة لكل سياق: صفحةٌ تالية (بعد خروج) لا تُعاد لها الجلسة
    ctx.add_init_script('(()=>{try{if(sessionStorage.getItem("__seed"))return;sessionStorage.setItem("__seed","1");const L=%s,S=%s;for(const k in L)localStorage.setItem(k,L[k]);for(const k in S)sessionStorage.setItem(k,S[k]==="NOW"?String(Date.now()):S[k])}catch(e){}})()' % (json.dumps(L), json.dumps(ss or {})))
    p = ctx.new_page(); p.set_default_timeout(15000); errs = []
    p.on('pageerror', lambda e: errs.append(str(e)[:300]))
    p.goto(BASE + url)
    return ctx, p, errs

VIEW = """()=>{const v=e=>!!(e&&e.getClientRects().length),g=id=>document.getElementById(id),box=g('cardBox');
  return {box:v(box),need:box.classList.contains('need'),done:box.classList.contains('done'),title:g('cardTitle').textContent,text:g('cardText').textContent,
    btn:g('cardBtn').textContent,btnOff:g('cardBtn').disabled,alt:g('cardBtn').classList.contains('alt'),prev:v(g('cardPrev')),src:g('cardImg').getAttribute('src')||'',
    msg:v(g('cardMsg'))?g('cardMsg').textContent:'',err:g('cardMsg').classList.contains('err'),note:v(g('cardNote'))?g('cardNote').textContent:'',
    guest:v(g('guestActions')),user:v(g('userActions')),state:v(g('stateNote'))?g('stateNote').textContent:'',sess:!!localStorage.getItem('sydent.auth')};}"""
def settled(p):
    p.wait_for_function("()=>typeof pendLoad==='function' && PEND.loaded===true && document.getElementById('userActions').getClientRects().length>0", timeout=30000)
    p.wait_for_timeout(150)
def pick(p, name='card.png', mime='image/png', buf=None):
    p.set_input_files('#cardFile', {'name': name, 'mimeType': mime, 'buffer': CARD_PNG if buf is None else buf})
def idle(p):
    p.wait_for_function("()=>PEND.busy===false && document.getElementById('cardBtn').disabled===false")
AR = re.compile('[\u0600-\u06FF]')

def s_guest(b):
    back = Back(); ctx, p, errs = open_page(b, back, url='pending.html?contact=0944123456&type=phone&card=missing', signed=False)
    p.wait_for_function("()=>typeof pendLoad==='function'"); p.wait_for_timeout(500)
    v = p.evaluate(VIEW)
    ok('guest: بلا جلسة لا صندوقَ رفع ولا أزرارَ حساب', not v['box'] and v['guest'] and not v['user'], v)
    ok('guest: ?card=missing ⇒ تنبيهٌ يدلّ على تسجيل الدخول', 'سجّل الدخول بحسابك لرفعها' in v['note'], v['note'])
    ok('guest: لا قراءةَ لطلبٍ ولا رفع', back.row_reads == 0 and not back.uploads and not back.attach_calls, (back.row_reads, back.log))
    ok('guest: رقمُ التواصل ظاهر كما كان', p.evaluate("()=>document.getElementById('contactValue').textContent") == '0944123456')
    ok('guest: بلا أخطاء JS', not errs, errs[:2])
    ctx.close()
    back = Back(); ctx, p, errs = open_page(b, back, url='pending.html?contact=0944123456&type=phone', signed=False)
    p.wait_for_function("()=>typeof pendLoad==='function'"); p.wait_for_timeout(400)
    v = p.evaluate(VIEW)
    ok('guest: بلا ?card=missing لا تنبيه', v['note'] == '' and not v['box'], v)
    ctx.close()
    back = Back(status=None); ctx, p, errs = open_page(b, back)   # جلسةٌ بلا طلب (مشرف المنصة مثلاً)
    p.wait_for_function("()=>typeof pendLoad==='function'"); p.wait_for_timeout(600)
    v = p.evaluate(VIEW)
    ok('guest: جلسةٌ بلا طلب ⇒ الصفحةُ كما هي', back.row_reads >= 1 and not v['box'] and v['guest'] and not v['user'] and not errs, (v, errs[:1]))
    ctx.close()
    back = Back(row_fail=True); ctx, p, errs = open_page(b, back, url='pending.html?card=missing')
    p.wait_for_function("()=>typeof pendLoad==='function'"); p.wait_for_timeout(600)
    v = p.evaluate(VIEW)
    ok('guest: تعذّرت قراءةُ الطلب ⇒ الصفحةُ كما هي والتنبيهُ باقٍ', not v['box'] and v['guest'] and v['note'] != '' and v['sess'], v)
    ctx.close()

def s_missing(b):
    back = Back(); ctx, p, errs = open_page(b, back, url='pending.html?contact=0944123456&type=phone&card=missing')
    settled(p); v = p.evaluate(VIEW)
    ok('missing: صندوقٌ «ناقصة» بزرّ الاختيار', v['box'] and v['need'] and not v['done'] and v['title'] == 'صورة البطاقة النقابية ناقصة' and 'التقط صورة' in v['btn'] and not v['alt'] and not v['prev'], v)
    ok('missing: بجلسةٍ حيّة الصندوقُ يغني عن التنبيه، وأزرارُ الحساب مكان أزرار الزائر', v['note'] == '' and v['user'] and not v['guest'], v)
    if SHOTS: p.screenshot(path=os.path.join(SHOTS, 'pending-need.png'), full_page=True)
    pick(p); idle(p); v = p.evaluate(VIEW)
    up = back.uploads[0] if back.uploads else {'name': '', 'body': b'', 'bearer': ''}
    ok('missing: رفعٌ واحد إلى مجلد الحساب باسم card-<وقت>.jpg وبجلسة صاحبه', len(back.uploads) == 1 and re.match('^' + UID + r'/card-\d{13}\.jpg$', up['name']) and up['bearer'] == 'Bearer ' + TOKEN, (len(back.uploads), up['name']))
    ok('missing: المرفوعُ JPEG مصغَّر لا الملفُّ الأصلي', b'Content-Type: image/jpeg\r\n\r\n\xff\xd8\xff' in up['body'] and b'\x89PNG' not in up['body'][:400], len(up['body']))
    ok('missing: الصورةُ تُربط بالطلب بمسارها نفسه وبجلسة صاحبه', len(back.attach_calls) == 1 and back.attach_calls[0]['path'] == up['name'] and back.attach_calls[0]['bearer'] == 'Bearer ' + TOKEN and back.row['syndicate_card_path'] == up['name'], back.attach_calls)
    ok('missing: الرفعُ قبل الربط', back.log.index('upload') < back.log.index('attach') if 'upload' in back.log and 'attach' in back.log else False, back.log)
    ok('missing: بعد الرفع «مرفوعة» ومعاينة وزرُّ «تغيير الصورة»', v['done'] and not v['need'] and v['title'] == '✓ صورة البطاقة النقابية مرفوعة' and v['btn'] == 'تغيير الصورة' and v['alt'] and v['prev'] and v['src'].startswith('blob:'), v)
    ok('missing: رسالةُ نجاح ليست خطأ', v['msg'].startswith('✓ تم رفع الصورة') and not v['err'], v['msg'])
    p.wait_for_function("()=>document.getElementById('cardImg').naturalWidth>0")
    ok('missing: المعاينةُ هي الصورةُ المصغَّرة (أطول ضلع 1800)', p.evaluate("()=>document.getElementById('cardImg').naturalWidth") == 1800)
    ok('missing: لا شيء حُذف (لا قديمةَ ولا يتيمة)', not [g for g in back.removed if g], back.removed)
    ok('missing: الجلسةُ باقية وبلا أخطاء JS', v['sess'] and not errs, errs[:2])
    if SHOTS: p.screenshot(path=os.path.join(SHOTS, 'pending-done.png'), full_page=True)
    ctx.close()

def s_replace(b):
    back = Back(path=OLD, folder=[STRAY, OLD]); ctx, p, errs = open_page(b, back)
    settled(p); p.wait_for_function("()=>document.getElementById('cardImg').naturalWidth>0")
    v = p.evaluate(VIEW)
    ok('replace: صورةٌ مربوطة ⇒ «مرفوعة» ومعاينتُها برابطٍ موقَّع وزرُّ «تغيير الصورة»', v['done'] and v['btn'] == 'تغيير الصورة' and v['prev'] and '/object/sign/syndicate-cards/' + OLD in v['src'] and back.signs == [OLD], (v, back.signs))
    ok('replace: مجرّدُ فتح الصفحة لا يحذف ولا يرفع', not back.removed and not back.uploads and not back.attach_calls, back.log)
    pick(p); idle(p); v = p.evaluate(VIEW)
    new = back.uploads[0]['name'] if back.uploads else ''
    ok('replace: اليتيمةُ تُحذف قبل الرفع والحاليةُ لا تُمسّ قبل الربط', back.log[:3] == ['remove:' + STRAY, 'upload', 'attach'], back.log)
    ok('replace: القديمةُ تُحذف بعد الربط — ويبقى بالمجلد الجديدةُ وحدها', back.log[3:] == ['remove:' + OLD] and back.folder == [new] and back.row['syndicate_card_path'] == new, (back.log, back.folder))
    ok('replace: المتصفحُ نفسه لا يطلب حذفَ المربوطة أبداً (لا يتّكل على حماية الخادم)', back.asked and all(q['attached'] not in q['want'] for q in back.asked), back.asked)
    ok('replace: الصندوقُ يعرض الجديدة', v['done'] and v['src'].startswith('blob:') and v['msg'].startswith('✓') and not errs, (v, errs[:1]))
    pick(p); idle(p)
    ok('replace: تبديلٌ ثانٍ يعمل بالطريقة نفسها', len(back.uploads) == 2 and back.folder == [back.uploads[1]['name']] and back.row['syndicate_card_path'] == back.uploads[1]['name'], (back.log, back.folder))
    ctx.close()

def s_optional(b):
    back = Back(mode='optional'); ctx, p, errs = open_page(b, back)
    settled(p); v = p.evaluate(VIEW)
    ok('optional: صندوقٌ محايد «اختيارية»', v['box'] and not v['need'] and not v['done'] and v['title'] == 'صورة البطاقة النقابية (اختيارية)' and 'التقط صورة' in v['btn'], v)
    pick(p); idle(p); v = p.evaluate(VIEW)
    ok('optional: الرفعُ يعمل كالإلزامي', v['done'] and len(back.uploads) == 1 and back.row['syndicate_card_path'] == back.uploads[0]['name'], v)
    ctx.close()
    back = Back(mode='hidden', path=OLD); ctx, p, errs = open_page(b, back)
    settled(p); v = p.evaluate(VIEW)
    ok('hidden: الحقلُ مخفيٌّ بإعداد المشرف ⇒ لا صندوق ولا رابطَ موقَّع، وأزرارُ الحساب ظاهرة', not v['box'] and v['user'] and not back.signs and not errs, (v, back.signs))
    ctx.close()
    back = Back(mode='whatever'); ctx, p, errs = open_page(b, back)
    settled(p); v = p.evaluate(VIEW)
    ok('unknown: قيمةٌ غريبة = الافتراضي (إلزامي)', v['box'] and v['need'], v)
    ctx.close()
    back = Back(mode_fail=True); ctx, p, errs = open_page(b, back)
    t0 = time.time(); settled(p); v = p.evaluate(VIEW)
    ok('nomode: تعذّرت قراءةُ الإعداد ⇒ لا صندوق (لا طلبَ صورةٍ قد لا يريدها المشرف)', not v['box'] and v['user'] and not errs, v)
    ctx.close()

def s_status(b):
    back = Back(status='accepted'); ctx, p, errs = open_page(b, back)
    p.wait_for_url('**/index.html', timeout=15000)
    ok('status: طلبٌ مقبول ⇒ التطبيق والجلسةُ باقية', p.evaluate("()=>!!localStorage.getItem('sydent.auth')") and back.logouts == 0)
    ok('status: التحويلُ التلقائي يترك علامتَه (حارسُ الارتداد)', abs(int(p.evaluate("()=>sessionStorage.getItem('sydent.pend.hop')") or 0) / 1000 - time.time()) < 30)
    # بوّابةُ التطبيق أعادت إلى هنا (قراءةٌ مكاشة قديمة على شبكةٍ ضعيفة): لا تحويلَ ثانٍ تلقائي
    p.goto(BASE + 'pending.html'); settled(p); v = p.evaluate(VIEW)
    ok('status: ارتدادٌ خلال نصف دقيقة ⇒ تبقى الصفحة وتقول إن الحساب فُعِّل، بلا صندوق صورة', p.url.endswith('pending.html') and 'تم تفعيل حسابك' in v['state'] and not v['box'] and v['user'] and not v['guest'], v)
    p.click('#refreshBtn'); p.wait_for_url('**/index.html', timeout=15000)
    ok('status: وضغطةُ «تحديث حالة الطلب» تفتح التطبيق', True)
    ctx.close()
    back = Back(status='accepted'); ctx, p, errs = open_page(b, back, ss={'sydent.pend.hop': str(int(time.time() * 1000) - 120000)})
    p.wait_for_url('**/index.html', timeout=15000)
    ok('status: علامةٌ قديمة (دقيقتان) لا تمنع التحويل', not errs, errs[:1])
    ctx.close()
    back = Back(status='accepted'); ctx, p, errs = open_page(b, back, 390, 844, 'dark', 'en', ss={'sydent.pend.hop': 'NOW'})
    settled(p); p.wait_for_timeout(300); v = p.evaluate(VIEW)
    ok('status: ملاحظةُ التفعيل مترجمة وبلا فيض', v['state'] != '' and not AR.search(v['state']) and p.evaluate("()=>document.documentElement.scrollWidth<=innerWidth+1") and not errs, (v['state'], errs[:1]))
    ctx.close()
    for st in ('rejected', 'suspended'):
        back = Back(status=st); ctx, p, errs = open_page(b, back)
        p.wait_for_url('**/auth.html?denied=' + st, timeout=15000)
        ok('status: طلبٌ %s ⇒ صفحةُ الدخول برسالته وتُمسح الجلسة' % st, p.evaluate("()=>!localStorage.getItem('sydent.auth')"))
        ctx.close()
    back = Back(); ctx, p, errs = open_page(b, back)
    settled(p); n0 = back.row_reads
    p.click('#refreshBtn'); p.wait_for_function("()=>document.getElementById('stateNote').getClientRects().length>0")
    v = p.evaluate(VIEW)
    ok('status: «تحديث حالة الطلب» يقرأ الحالة من جديد ويقول إنها قيد المراجعة', back.row_reads == n0 + 1 and v['state'] == 'ما زال طلبك قيد المراجعة.' and v['box'] and p.evaluate("()=>!document.getElementById('refreshBtn').disabled"), (back.row_reads, n0, v['state']))
    back.row['status'] = 'accepted'
    p.click('#refreshBtn'); p.wait_for_url('**/index.html', timeout=15000)
    ok('status: قُبل الطلب ⇒ التحديثُ يفتح التطبيق', True)
    ctx.close()
    back = Back(); ctx, p, errs = open_page(b, back)
    settled(p); p.click('#logoutBtn'); p.wait_for_url('**/auth.html', timeout=15000)
    ok('status: «تسجيل الخروج» يمسح الجلسة ويفتح صفحة الدخول', p.evaluate("()=>!localStorage.getItem('sydent.auth')"))
    ctx.close()

def s_upfail(b):
    back = Back(upload_fail=2); ctx, p, errs = open_page(b, back)
    settled(p); pick(p); idle(p); v = p.evaluate(VIEW)
    ok('upfail: محاولتان ثم رسالةُ خطأ ولا ربط', back.upload_tries == 2 and not back.uploads and not back.attach_calls and v['err'] and 'تعذّر رفع الصورة' in v['msg'], (back.upload_tries, v['msg']))
    ok('upfail: الصندوقُ يبقى «ناقصة» والزرُّ يعود حراً', v['need'] and not v['done'] and 'التقط صورة' in v['btn'] and not v['btnOff'] and back.row['syndicate_card_path'] is None, v)
    pick(p); idle(p); v = p.evaluate(VIEW)
    ok('upfail: إعادةُ المحاولة تنجح والرسالةُ تتبدّل', v['done'] and not v['err'] and len(back.uploads) == 1 and back.row['syndicate_card_path'] == back.uploads[0]['name'], v)
    ctx.close()
    back = Back(upload_fail=1); ctx, p, errs = open_page(b, back)
    settled(p); pick(p); idle(p); v = p.evaluate(VIEW)
    ok('upfail: فشلٌ واحد ⇒ المحاولةُ الثانية ترفع', back.upload_tries == 2 and len(back.uploads) == 1 and v['done'], (back.upload_tries, v))
    ctx.close()
    back = Back(attach={'ok': False, 'error': 'no_file'}); ctx, p, errs = open_page(b, back)
    settled(p); pick(p); idle(p); v = p.evaluate(VIEW)
    up = back.uploads[0]['name'] if back.uploads else ''
    ok('attachfail: الخادمُ رفض الربط ⇒ الصورةُ المرفوعة تُحذف ورسالةُ خطأ والصندوقُ «ناقصة»', back.removed[-1:] == [[up]] and back.folder == [] and v['err'] and 'لم تُربط بطلبك' in v['msg'] and v['need'] and not v['prev'], (back.log, v))
    ok('attachfail: رفضٌ صريح لا تُعاد محاولته', len(back.attach_calls) == 1, len(back.attach_calls))
    ctx.close()
    back = Back(attach_drop=1); ctx, p, errs = open_page(b, back)
    settled(p); pick(p); idle(p); v = p.evaluate(VIEW)
    ok('attachfail: نداءٌ لم يصل ⇒ محاولةٌ ثانية تربط', len(back.attach_calls) == 2 and v['done'] and back.row['syndicate_card_path'] == back.uploads[0]['name'], (len(back.attach_calls), v))
    ctx.close()
    back = Back(attach_drop=2, path=OLD); ctx, p, errs = open_page(b, back)
    settled(p); pick(p); idle(p); v = p.evaluate(VIEW)
    ok('attachfail: الربطُ لم يصل مرتين ⇒ الجديدةُ تُحذف والقديمةُ باقيةٌ مربوطة', back.folder == [OLD] and back.row['syndicate_card_path'] == OLD and v['done'] and v['err'] and v['btn'] == 'تغيير الصورة', (back.folder, v))
    ctx.close()

def s_lost(b):
    back = Back(attach_lost=2); ctx, p, errs = open_page(b, back)
    settled(p); pick(p); idle(p); v = p.evaluate(VIEW)
    up = back.uploads[0]['name'] if back.uploads else ''
    ok('lost: الخادمُ ربط الصورة وجوابُه ضاع مرتين ⇒ تُقرأ الحقيقةُ من الطلب: «مرفوعة» بلا رسالة خطأ', len(back.attach_calls) == 2 and v['done'] and not v['err'] and v['msg'].startswith('✓'), (len(back.attach_calls), v))
    ok('lost: الصورةُ المربوطة باقية بالمجلد', back.folder == [up] and back.row['syndicate_card_path'] == up, (back.folder, back.log))
    ctx.close()
    back = Back(attach_lost=2, row_fail=False, path=OLD); ctx, p, errs = open_page(b, back)
    settled(p); back.row_fail = True          # والقراءةُ نفسها تتعذّر بعدها
    pick(p); idle(p); v = p.evaluate(VIEW)
    up = back.uploads[0]['name'] if back.uploads else ''
    ok('lost: تعذّرت معرفةُ الحقيقة ⇒ رسالةُ خطأ، ومحاولةُ حذف الجديدة لا تمسّ المربوطة (الخادمُ يحميها)', v['err'] and up in back.folder and back.row['syndicate_card_path'] == up, (v['msg'], back.folder))
    ctx.close()
    # تبويبٌ قديم: صورةٌ أخرى رُبطت من جهازٍ ثانٍ وهذه الصفحةُ لا تعرفها
    back = Back(path=OLD, folder=[OLD]); ctx, p, errs = open_page(b, back)
    settled(p); OTHER = UID + '/card-777.jpg'; back.folder = [OTHER]; back.row['syndicate_card_path'] = OTHER
    back.upload_fail = 2; pick(p); idle(p); v = p.evaluate(VIEW)
    ok('lost: تبويبٌ قديم وفشلَ رفعُه ⇒ الصورةُ المربوطة من الجهاز الآخر لم تُحذف', back.folder == [OTHER] and back.row['syndicate_card_path'] == OTHER and v['err'], (back.folder, back.log))
    back.upload_fail = 0; back.upload_tries = 0; pick(p); idle(p); v = p.evaluate(VIEW)
    new = back.uploads[0]['name'] if back.uploads else ''
    ok('lost: ثم نجح ⇒ تُربط الجديدة وتُحذف السابقة بعد الربط لا قبله', back.folder == [new] and back.row['syndicate_card_path'] == new and v['done'] and back.log.index('attach') < back.log.index('remove:' + OTHER), (back.folder, back.log))
    ctx.close()

def s_reviewed(b):
    back = Back(); ctx, p, errs = open_page(b, back)
    settled(p); back.row['status'] = 'accepted'      # المشرفُ قبل الطلب والصفحةُ مفتوحة
    pick(p); p.wait_for_url('**/index.html', timeout=15000)
    ok('reviewed: قُبل الطلب والصفحةُ مفتوحة ⇒ الرفعُ يُرفض، فتُقرأ الحالة ويُفتح التطبيق (لا رسالةَ «تحقّق من الاتصال»)', back.folder == [] and not back.uploads and back.row['syndicate_card_path'] is None, (back.folder, back.log))
    ctx.close()
    back = Back(); ctx, p, errs = open_page(b, back)
    settled(p); back.row['status'] = 'rejected'
    pick(p); p.wait_for_url('**/auth.html?denied=rejected', timeout=15000)
    ok('reviewed: رُفض الطلب والصفحةُ مفتوحة ⇒ لا رفع، وصفحةُ الدخول برسالتها وتُمسح الجلسة', not back.uploads and p.evaluate("()=>!localStorage.getItem('sydent.auth')"), back.log)
    ctx.close()
    # الطلبُ رُوجع بين الرفع والربط (الرفعُ سبق المراجعة): الربطُ يُرفض not_pending
    back = Back(attach={'ok': False, 'error': 'not_pending'}); ctx, p, errs = open_page(b, back)
    settled(p); pick(p); idle(p); v = p.evaluate(VIEW)
    ok('reviewed: الربطُ رُفض not_pending ⇒ الصورةُ المرفوعة تُحذف وتُقرأ الحالة من جديد بلا رسالة خطأ', back.folder == [] and len(back.uploads) == 1 and not v['err'] and back.row_reads >= 2, (back.folder, v, back.row_reads))
    ctx.close()

def s_badfile(b):
    back = Back(); ctx, p, errs = open_page(b, back)
    settled(p); pick(p, 'notes.txt', 'text/plain', b'hello'); p.wait_for_timeout(400); v = p.evaluate(VIEW)
    ok('badfile: ملفٌّ ليس صورة ⇒ رسالةٌ ولا رفع', v['err'] and 'ليس صورة مدعومة' in v['msg'] and back.upload_tries == 0 and v['need'] and not v['btnOff'], v)
    pick(p, 'broken.jpg', 'image/jpeg', b'\xff\xd8\xff' + b'not a real image'); idle(p); v = p.evaluate(VIEW)
    ok('badfile: امتدادُ صورة لا يُفكّ ⇒ يُرفض ولا رفع (M305)', v['err'] and 'تعذّرت قراءة الصورة' in v['msg'] and back.upload_tries == 0 and v['need'] and not v['btnOff'], v)
    pick(p, 'IMG_0042.HEIC', 'image/heic', b'\x00\x00\x00\x18ftypheic' + b'\x00' * 64); idle(p); v = p.evaluate(VIEW)
    ok('badfile: HEIC لا يفكّها هذا المتصفح ⇒ رسالةٌ تقول ماذا يفعل، ولا رفع', v['err'] and 'HEIC' in v['msg'] and 'بالكاميرا مباشرة' in v['msg'] and back.upload_tries == 0 and v['need'], v)
    pick(p); idle(p); v = p.evaluate(VIEW)
    ok('badfile: وبعدها صورةٌ سليمة تُرفع JPEG', v['done'] and len(back.uploads) == 1 and back.uploads[0]['name'].endswith('.jpg') and not v['err'], v)
    ctx.close()
    back = Back(); ctx, p, errs = open_page(b, back)
    settled(p); p.evaluate("()=>{PEND.busy=true}"); pick(p); p.wait_for_timeout(400)
    ok('badfile: اختيارٌ أثناء رفعٍ جارٍ لا يبدأ رفعاً ثانياً', back.upload_tries == 0)
    ctx.close()

def s_login(b):
    back = Back(); ctx, p, errs = open_page(b, back, url='auth.html', signed=False)
    p.wait_for_function("()=>typeof doLogin==='function' && authSettled===true")
    p.fill('#loginEmail', 'rami@gmail.com'); p.fill('#loginPass', 'Xk9$mQ2vLp7w')
    p.evaluate("()=>document.getElementById('loginForm').requestSubmit()")
    p.wait_for_url('**/pending.html', timeout=25000)
    settled(p); v = p.evaluate(VIEW)
    ok('login: دخولٌ بطلبٍ جديد ⇒ صفحةُ الانتظار', back.logins >= 1, back.logins)
    ok('login: الجلسةُ باقية (لا تسجيلَ خروج) وصندوقُ الصورة ظاهر', v['sess'] and back.logouts == 0 and v['box'] and v['need'] and v['user'], (v, back.logouts))
    ctx.close()

def s_looks(b):
    for w, h, theme, lang in ((1366, 900, 'light', 'ar'), (390, 844, 'dark', 'ar'), (390, 844, 'light', 'en'), (360, 740, 'dark', 'en'), (1366, 900, 'dark', 'en')):
        tag = 'looks %dx%d %s %s' % (w, h, theme, lang)
        back = Back(); ctx, p, errs = open_page(b, back, w, h, theme, lang)
        settled(p); p.wait_for_timeout(300); v = p.evaluate(VIEW)
        fits = "()=>{const c=document.querySelector('.pending-card').getBoundingClientRect();return ['#cardBox','#cardBtn','#refreshBtn','#logoutBtn'].every(s=>{const r=document.querySelector(s).getBoundingClientRect();return r.width>0&&r.left>=c.left-1&&r.right<=c.right+1})&&document.documentElement.scrollWidth<=innerWidth+1}"
        ok(tag + ': «ناقصة» داخل البطاقة وبلا فيضٍ أفقي', v['box'] and p.evaluate(fits), v)
        ok(tag + ': زرُّ الرفع بارتفاع لمسٍ كافٍ', p.evaluate("()=>document.getElementById('cardBtn').getBoundingClientRect().height") >= 44)
        if lang == 'en':
            ok(tag + ': نصوصُ «ناقصة» مترجمة', not AR.search(v['title'] + v['text'] + v['btn']) and v['title'] == 'The syndicate card photo is missing', v)
            ok(tag + ': أزرارُ الحساب مترجمة', not AR.search(p.evaluate("()=>document.getElementById('userActions').textContent")))
        if SHOTS: p.screenshot(path=os.path.join(SHOTS, 'need-%d-%s-%s.png' % (w, theme, lang)), full_page=True)
        pick(p); idle(p); p.wait_for_timeout(250); v = p.evaluate(VIEW)
        ok(tag + ': «مرفوعة» داخل البطاقة وبلا فيضٍ أفقي', v['done'] and v['prev'] and p.evaluate(fits) and p.evaluate("()=>{const c=document.querySelector('.pending-card').getBoundingClientRect(),r=document.getElementById('cardImg').getBoundingClientRect();return r.width>0&&r.left>=c.left-1&&r.right<=c.right+1}"), v)
        if lang == 'en':
            ok(tag + ': نصوصُ «مرفوعة» ورسالةُ النجاح مترجمة', not AR.search(v['title'] + v['text'] + v['btn'] + v['msg']) and v['btn'] == 'Change the photo', v)
        if SHOTS: p.screenshot(path=os.path.join(SHOTS, 'done-%d-%s-%s.png' % (w, theme, lang)), full_page=True)
        p.click('#refreshBtn'); p.wait_for_function("()=>document.getElementById('stateNote').getClientRects().length>0"); p.wait_for_timeout(200)
        st = p.evaluate(VIEW)['state']
        ok(tag + ': ملاحظةُ التحديث ظاهرة%s' % (' ومترجمة' if lang == 'en' else ''), st != '' and (lang == 'ar' or not AR.search(st)), st)
        ok(tag + ': بلا أخطاء JS', not errs, errs[:2])
        ctx.close()
    for lang in ('ar', 'en'):
        back = Back(); ctx, p, errs = open_page(b, back, 360, 740, 'dark', lang)
        settled(p); pick(p, 'IMG_0042.HEIC', 'image/heic', b'\x00\x00\x00\x18ftypheic' + b'\x00' * 64); idle(p); p.wait_for_timeout(250); v = p.evaluate(VIEW)
        ok('looks heic %s: رسالةُ HEIC ظاهرة%s وبلا فيض' % (lang, ' ومترجمة' if lang == 'en' else ''), v['err'] and 'HEIC' in v['msg'] and (lang == 'ar' or not AR.search(v['msg'])) and p.evaluate("()=>document.documentElement.scrollWidth<=innerWidth+1"), v['msg'])
        if SHOTS: p.screenshot(path=os.path.join(SHOTS, 'heic-%s.png' % lang), full_page=True)
        ctx.close()
        back = Back(upload_fail=2); ctx, p, errs = open_page(b, back, 390, 844, 'light', lang)
        settled(p); pick(p); idle(p); p.wait_for_timeout(250); v = p.evaluate(VIEW)
        ok('looks err %s: رسالةُ الخطأ ظاهرة%s وبلا فيض' % (lang, ' ومترجمة' if lang == 'en' else ''), v['err'] and v['msg'] != '' and (lang == 'ar' or not AR.search(v['msg'])) and p.evaluate("()=>document.documentElement.scrollWidth<=innerWidth+1"), v['msg'])
        if SHOTS: p.screenshot(path=os.path.join(SHOTS, 'err-%s.png' % lang), full_page=True)
        ctx.close()
        back = Back(); ctx, p, errs = open_page(b, back, 390, 844, 'dark', lang, url='pending.html?contact=0944123456&type=phone&card=missing', signed=False)
        p.wait_for_function("()=>typeof pendLoad==='function'"); p.wait_for_timeout(400); v = p.evaluate(VIEW)
        ok('looks guest %s: التنبيهُ ظاهر%s وبلا فيض وبلا أخطاء' % (lang, ' ومترجم' if lang == 'en' else ''), v['note'] != '' and (lang == 'ar' or not AR.search(v['note'])) and p.evaluate("()=>document.documentElement.scrollWidth<=innerWidth+1") and not errs, (v['note'], errs[:1]))
        if SHOTS: p.screenshot(path=os.path.join(SHOTS, 'guest-%s.png' % lang), full_page=True)
        ctx.close()

SCEN = [('guest', s_guest), ('missing', s_missing), ('replace', s_replace), ('optional', s_optional), ('status', s_status),
        ('upfail', s_upfail), ('lost', s_lost), ('reviewed', s_reviewed), ('badfile', s_badfile), ('login', s_login), ('looks', s_looks)]
MUTANTS = [   # الاسم · الملف · المرساة · البديل · السيناريو الذي يجب أن يسقط
    ('جلسةٌ بلا طلب تكسر الصفحة', 'pending.html', "  if (!tr || tr.error || !tr.data) return true;", "  if (!tr || tr.error) return true;", s_guest),
    ('تنبيهُ الانتظار لا يظهر', 'pending.html', "      if (cn) cn.classList.add('show');", "", s_guest),
    ('الصورةُ لا تُربط بالطلب', 'pending.html', "    var res = await pendAttach(path);", "    var res = { ok: true };", s_missing),
    ('الربطُ بمسارٍ غير المرفوع', 'pending.html', "      var r = await window.sb.rpc('signup_attach_card', { p_path: path });", "      var r = await window.sb.rpc('signup_attach_card', { p_path: PEND.uid + '/card.jpg' });", s_missing),
    ('الصورة تُرفع بلا تصغير', 'signup-card.js', "            end(resolve, { blob: b, type: 'image/jpeg', ext: 'jpg' });", "            end(resolve, { blob: file, type: 'image/png', ext: 'png' });", s_missing),
    ('الصورة تُرفع خارج مجلد الحساب', 'signup-card.js', "    var path = uid + '/card-' + Date.now() + '.' + card.ext;", "    var path = 'cards/card-' + Date.now() + '.' + card.ext;", s_missing),
    ('الصندوق لا يتحدّث بعد الرفع', 'pending.html', "    PEND.path = path;\n    await pendSweep(path);", "    await pendSweep(path);", s_missing),
    ('التنبيهُ يبقى فوق الصندوق', 'pending.html', "  var cn = pendEl('cardNote'); if (cn) cn.classList.remove('show');", "", s_missing),
    ('القديمةُ لا تُحذف', 'pending.html', "    PEND.path = path;\n    await pendSweep(path);", "    PEND.path = path;", s_replace),
    ('الحاليةُ تُحذف قبل الربط', 'pending.html', "    await pendSweep(PEND.path);", "    await pendSweep(null);", s_replace),
    ('اليتيمةُ لا تُحذف قبل الرفع', 'pending.html', "    await pendSweep(PEND.path);", "", s_replace),
    ('الكنسُ يحذف المحتفَظ بها', 'pending.html', "      .filter(function (pth) { return pth !== keep; });", ";", s_replace),
    ('لا معاينةَ للمربوطة', 'pending.html', "  if (PEND.mode === 'required' || PEND.mode === 'optional') pendShowStored();", "", s_replace),
    ('حقلٌ مخفي يظهر صندوقُه', 'pending.html', "        return (v === 'optional' || v === 'hidden') ? v : 'required';", "        return (v === 'optional') ? v : 'required';", s_optional),
    ('الاختياري يُعرض ناقصاً', 'pending.html', "  var has = !!PEND.path, need = !has && PEND.mode === 'required';", "  var has = !!PEND.path, need = !has;", s_optional),
    ('تعذّرُ قراءة الإعداد يطلب الصورة', 'pending.html', "  return null;\n}\n\n// يقرأ الجلسة", "  return 'required';\n}\n\n// يقرأ الجلسة", s_optional),
    ('المقبول يبقى بصفحة الانتظار', 'pending.html', "    try { sessionStorage.setItem(PEND_HOP_KEY, String(Date.now())); } catch (e) {}\n    window.location.replace('index.html');\n    return false;", "    return true;", s_status),
    ('لا حارسَ ارتداد', 'pending.html', "    if (!manual && hop && Date.now() - hop >= 0 && Date.now() - hop < PEND_HOP_MS) { pendAccepted(); return true; }", "", s_status),
    ('الحارسُ يحبس الضغطةَ اليدوية أيضاً', 'pending.html', "  try { stay = await pendLoad(true); } catch (e) {}", "  try { stay = await pendLoad(); } catch (e) {}", s_status),
    ('العلامةُ لا تُكتب', 'pending.html', "    try { sessionStorage.setItem(PEND_HOP_KEY, String(Date.now())); } catch (e) {}", "", s_status),
    ('المرفوض يبقى بجلسته', 'pending.html', "    try { await window.sb.auth.signOut({ scope: 'local' }); } catch (e) {}\n    window.location.replace('auth.html?denied='", "    window.location.replace('auth.html?denied='", s_status),
    ('التحديث لا يقرأ الحالة', 'pending.html', "  try { stay = await pendLoad(true); } catch (e) {}", "", s_status),
    ('الخروج لا يمسح الجلسة', 'pending.html', "  try { if (window.sb) await window.sb.auth.signOut({ scope: 'local' }); } catch (e) {}\n  window.location.href = 'auth.html';", "  window.location.href = 'auth.html';", s_status),
    ('محاولةُ رفعٍ واحدة', 'signup-card.js', "    for (var i = 0; i < 2; i++) {", "    for (var i = 0; i < 1; i++) {", s_upfail),
    ('فشلُ الرفع يمرّ بلا رسالة', 'pending.html', "      if (await pendLoad()) pendMsg('تعذّر رفع الصورة — تحقّق من الاتصال ثم أعد المحاولة.', true);", "      await pendLoad();", s_upfail),
    ('صورةٌ غيرُ مربوطة تبقى', 'pending.html', "      try { await window.sb.storage.from(window.SyCard.BUCKET).remove([path]); } catch (eR) {}", "", s_upfail),
    ('رفضُ الربط يُعرض نجاحاً', 'pending.html', "    if (!res || !res.ok) {", "    if (false) {", s_upfail),
    ('محاولةُ ربطٍ واحدة', 'pending.html', "  for (var i = 0; i < 2; i++) {\n    try {\n      var r = await window.sb.rpc(", "  for (var i = 0; i < 1; i++) {\n    try {\n      var r = await window.sb.rpc(", s_upfail),
    ('جوابٌ ضاع يُعامَل فشلاً', 'pending.html', "      if (now.ok && now.path === path) res = { ok: true };", "", s_lost),
    ('قراءةٌ متعذّرة تُعامَل نجاحاً', 'pending.html', "      if (now.ok && now.path === path) res = { ok: true };", "      res = { ok: true };", s_lost),
    ('طلبٌ رُوجع لا تُقرأ حالته', 'pending.html', "      if (res && res.error === 'not_pending') { PEND.busy = false; await pendLoad(); return; }", "", s_reviewed),
    ('رفعٌ مرفوض لطلبٍ رُوجع يُلام عليه الاتصال', 'pending.html', "      if (await pendLoad()) pendMsg('تعذّر رفع الصورة — تحقّق من الاتصال ثم أعد المحاولة.', true);", "      pendMsg('تعذّر رفع الصورة — تحقّق من الاتصال ثم أعد المحاولة.', true);", s_reviewed),
    ('ملفٌّ غير صورة يُرفع', 'pending.html', "  if (!window.SyCard.type(file)) {", "  if (false) {", s_badfile),
    ('HEIC غير مفكوكة تُرفع كما هي', 'signup-card.js', "        end(reject, new Error((t === 'image/heic' || t === 'image/heif') ? 'heic' : 'type'));", "        end(resolve, { blob: file, type: t, ext: 'heic' });", s_badfile),
    ('HEIC بلا رسالتها', 'pending.html', "            : (eS && eS.message === 'heic') ?", "            : (false) ?", s_badfile),
    ('رفعان بالوقت نفسه', 'pending.html', "  if (!file || PEND.busy || !PEND.uid || !window.SyCard || !window.sb) return;", "  if (!file || !PEND.uid || !window.SyCard || !window.sb) return;", s_badfile),
    ('الدخول بطلبٍ جديد يُخرج صاحبه', 'auth.html', "        signedIn = true;\n        showMsg('🕐 حسابك قيد المراجعة — جارٍ فتح صفحة الطلب...', 'success');", "        try { await window.sb.auth.signOut({ scope: 'local' }); } catch(e){}\n        showMsg('🕐 حسابك قيد المراجعة — جارٍ فتح صفحة الطلب...', 'success');", s_login),
    ('الدخول بطلبٍ جديد يبقى بصفحة الدخول', 'auth.html', "        window.location.replace('pending.html');\n        return;", "        return;", s_login),
]

with sync_playwright() as pw:
    b = pw.chromium.launch()
    if not SELF:
        only = [a for a in sys.argv[1:] if not a.startswith('--')]
        for name, fn in SCEN:
            if only and name not in only: continue
            try: fn(b)
            except Exception as e: FAILS.append('%s: استثناء — %s' % (name, str(e)[:300]))
        b.close()
        for f in FAILS: print('FAIL', f)
        print(('✅' if not FAILS else '❌') + ' dom-smoke/signup-pending: %d/%d' % (N[0] - len(FAILS), N[0]))
        sys.stdout.flush(); os._exit(0 if not FAILS else 1)
    bit = 0
    for name, f, a, r, fn in MUTANTS:
        MUT.clear(); MUT[f] = (a, r); FAILS[:] = []
        try: fn(b); print('MUTANT SURVIVED:', name)
        except Bite: bit += 1
        except Exception as e:
            if 'طفرةٌ بلا مرساة' in str(e): print('MUTANT WITHOUT ANCHOR:', name)
            else: bit += 1
    MUT.clear()
    try: b.close()
    except Exception: pass
    print(('✅' if bit == len(MUTANTS) else '❌') + ' dom-smoke/signup-pending self-test: %d/%d طفرة أسقطت سيناريو' % (bit, len(MUTANTS)))
    sys.stdout.flush(); os._exit(0 if bit == len(MUTANTS) else 1)
