#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""مثبتُ شعار العيادة وعنوانها (M261) على الصفحات الحقيقية بمتصفحٍ حقيقي (خادمُ الذاكرة بـe2e/backend.py).
  settings — الكتلةُ تظهر حين يوجد العمودان وتُخفى قبل الترحيل · رفعُ صورةٍ كبيرة يُصغَّر ويُحفظ data URL نقطيةً
             ضمن الحدّ ثم تُضبط العلامة · المعاينة · العنوانُ يُحفظ مقصوصاً · الحذفُ يسأل أولاً ثم يُسقط العلامة
             والصف · لا تمريرَ أفقياً على الهاتف · ملفٌّ ليس صورةً يُرفض بلا كتابة.
  card     — بطاقة المريض: الشعار يُجلب مرةً ثم يُقرأ من نسخة المتصفح · يظهر مع العنوان بترويسة الروشتة
             وتعليمات ما بعد العلاج · قيمةٌ ليست صورةً نقطية (حقنُ وسوم) لا تُرسَم · بلا علامة لا طلب ولا شعار.
--self-test: كلُّ طفرةٍ (ملفٌّ يُخدَّم معدَّلاً) يجب أن تُسقطه."""
import os, sys, json, re, zlib, struct, tempfile
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'e2e'))
try:
    from playwright.sync_api import sync_playwright
except ImportError:
    print('⏭️  playwright غير مثبت — تخطّي مثبت شعار العيادة'); sys.exit(0)
from backend import *
SELF = '--self-test' in sys.argv
PORT = 8876 + (1 if SELF else 0)
serve(PORT)
BASE = 'http://127.0.0.1:%d/' % PORT
ROOT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', '..'))
F = []; N = [0]; MUT = [None]
class Bite(Exception): pass
def ok(tag, c, info=''):
    N[0] += 1
    if not c:
        F.append(tag + (' — ' + str(info)[:300] if info != '' else ''))
        if SELF: raise Bite(tag)
RE_LOGO = re.compile(r'^data:image/(png|jpeg|webp);base64,[A-Za-z0-9+/]+=*$')

def png(w, h):
    """صورةٌ حقيقية بألوانٍ متدرّجة وشفافية — أكبر من حدّ التصغير (320px)."""
    raw = b''
    for y in range(h):
        raw += b'\x00' + b''.join(bytes(((x * 7) % 256, (y * 5) % 256, (x + y) % 256, 255 if (x // 40 + y // 40) % 2 else 120)) for x in range(w))
    def chunk(t, d): return struct.pack('>I', len(d)) + t + d + struct.pack('>I', zlib.crc32(t + d) & 0xffffffff)
    return b'\x89PNG\r\n\x1a\n' + chunk(b'IHDR', struct.pack('>IIBBBBB', w, h, 8, 6, 0, 0, 0)) + chunk(b'IDAT', zlib.compress(raw, 6)) + chunk(b'IEND', b'')
TMP = tempfile.mkdtemp()
BIG = os.path.join(TMP, 'logo.png'); open(BIG, 'wb').write(png(900, 500))
TXT = os.path.join(TMP, 'note.txt'); open(TXT, 'w').write('not an image')
SVG = os.path.join(TMP, 'logo.svg'); open(SVG, 'w').write('<svg xmlns="http://www.w3.org/2000/svg" width="80" height="40"><rect width="80" height="40" fill="red"/></svg>')
SMALL = 'data:image/png;base64,' + __import__('base64').b64encode(png(60, 30)).decode()

def ctx_for(b, db, w, h, theme='light', lang='ar'):
    ctx = context(b, db, w, h, theme, lang)
    if MUT[0]:
        fn, a, c = MUT[0]
        src = open(os.path.join(ROOT, fn), encoding='utf-8').read()
        assert src.count(a) == 1, 'mutant anchor: ' + a[:60]
        body = src.replace(a, c)
        ctx.route(re.compile(r'/' + re.escape(fn)), lambda r: r.fulfill(body=body, content_type=('text/html' if fn.endswith('.html') else 'application/javascript') + '; charset=utf-8'))
    return ctx
def until(p, cond, ms=8000):
    t = 0
    while t < ms:
        if cond(): return True
        p.wait_for_timeout(100); t += 100
    return False

def settings(b, w, h, theme, lang):
    T = 'settings %d %s %s' % (w, theme, lang)
    db = base_db(); row = db.t['clinic_settings'][0]; row.update({'clinic_address': None, 'clinic_logo_at': None})
    ctx = ctx_for(b, db, w, h, theme, lang); p = ctx.new_page(); errs = []
    p.on('pageerror', lambda e: errs.append(str(e)[:200]))
    p.goto(BASE + 'settings.html#identity'); p.wait_for_selector('#stgShell'); p.wait_for_timeout(1800)
    ok(T + ' the block shows once the columns exist', p.evaluate("()=>document.getElementById('clinicBrandBox').getBoundingClientRect().height>0"))
    ok(T + ' starts with no logo and no delete button', p.evaluate("()=>document.getElementById('cidLogoEmpty').getBoundingClientRect().height>0 && document.getElementById('cidLogoImg').getBoundingClientRect().height===0 && document.getElementById('btnCidLogoDel').getBoundingClientRect().height===0"))
    # a file that is not an image: refused, nothing written
    p.set_input_files('#fClinicLogo', TXT); p.wait_for_timeout(400)
    ok(T + ' a non-image file is refused with nothing written', not db.rows('clinic_logos') and not row.get('clinic_logo_at'))
    p.set_input_files('#fClinicLogo', SVG); p.wait_for_timeout(700)
    ok(T + ' an SVG is refused too — raster images only', not db.rows('clinic_logos') and not row.get('clinic_logo_at'))
    # a big image: resized, stored as a small raster data URL, then the marker is set
    p.set_input_files('#fClinicLogo', BIG)
    ok(T + ' upload writes the logo row', until(p, lambda: len(db.rows('clinic_logos')) == 1), db.rows('clinic_logos'))
    until(p, lambda: bool(row.get('clinic_logo_at')))
    lg = (db.rows('clinic_logos') or [{}])[0]; data = lg.get('data') or ''
    ok(T + ' stored value is a raster data URL within the limit, owned by the clinic', bool(RE_LOGO.match(data)) and len(data) <= 150000 and lg.get('owner_id') == UID, (data[:40], len(data)))
    dim = p.evaluate("(d)=>new Promise(r=>{const i=new Image();i.onload=()=>r([i.naturalWidth,i.naturalHeight]);i.onerror=()=>r([0,0]);i.src=d})", data)
    ok(T + ' resized to 320px on its long side, proportions kept', dim[0] == 320 and abs(dim[1] - 178) <= 1, dim)
    ok(T + ' marker set after the logo is in', bool(row.get('clinic_logo_at')), row.get('clinic_logo_at'))
    order = [(t, m) for (t, m, _b, _q) in db.writes if t in ('clinic_logos', 'clinic_settings')]
    ok(T + ' logo row is written before the marker', order[:2] == [('clinic_logos', 'POST'), ('clinic_settings', 'PATCH')], order)
    p.wait_for_timeout(300)
    ok(T + ' preview and delete button appear', p.evaluate("()=>{const i=document.getElementById('cidLogoImg');return i.getBoundingClientRect().height>0 && i.naturalWidth===320 && document.getElementById('btnCidLogoDel').getBoundingClientRect().height>0 && document.getElementById('cidLogoEmpty').getBoundingClientRect().height===0}"))
    ok(T + ' no sideways overflow, every control inside the screen', p.evaluate("()=>document.documentElement.scrollWidth-innerWidth<=1 && [...document.querySelectorAll('#clinicBrandBox button, #clinicBrandBox input[type=text], #clinicBrandBox img')].every(e=>{const r=e.getBoundingClientRect();return r.width===0||(r.left>=-1&&r.right<=innerWidth+1)})"))
    if lang == 'en':
        ar = p.evaluate("()=>[...document.querySelectorAll('#clinicBrandBox *')].map(e=>[...e.childNodes].filter(n=>n.nodeType===3).map(n=>n.nodeValue).join('')+' '+(e.getAttribute('placeholder')||'')+(e.getAttribute('alt')||'')).filter(t=>/[\\u0600-\\u06FF]/.test(t))")
        ok(T + ' English: no Arabic left in the block', not ar, ar)
    # address: trimmed, saved, kept in the field
    p.fill('#fClinicAddress', '  دمشق،   ركن الدين  ')
    p.locator('#btnSaveClinicAddress').click()
    ok(T + ' address saved trimmed', until(p, lambda: row.get('clinic_address') == 'دمشق، ركن الدين'), row.get('clinic_address'))
    p.wait_for_selector('#btnSaveClinicAddress:not([disabled])')   # الزر مقفول حتى يعود ردّ الحفظ الأول
    p.fill('#fClinicAddress', ''); p.locator('#btnSaveClinicAddress').click()
    ok(T + ' an empty address is stored as null', until(p, lambda: row.get('clinic_address') is None), row.get('clinic_address'))
    # reload: the saved logo comes back
    p.reload(); p.wait_for_selector('#stgShell'); p.wait_for_timeout(1800)
    ok(T + ' after a reload the saved logo shows', p.evaluate("()=>{const i=document.getElementById('cidLogoImg');return i.getBoundingClientRect().height>0 && i.naturalWidth===320}"))
    # delete asks first
    p.locator('#btnCidLogoDel').click(); p.wait_for_timeout(300)
    ok(T + ' delete asks first, nothing removed yet', p.evaluate("()=>!!document.querySelector('.sy-dialog')") and len(db.rows('clinic_logos')) == 1 and bool(row.get('clinic_logo_at')))
    p.locator('.sy-dialog .btn-sy-ok').click()
    ok(T + ' confirmed: marker cleared and the row deleted', until(p, lambda: row.get('clinic_logo_at') is None and not db.rows('clinic_logos')), (row.get('clinic_logo_at'), len(db.rows('clinic_logos'))))
    p.wait_for_timeout(200)
    ok(T + ' preview back to «no logo»', p.evaluate("()=>document.getElementById('cidLogoImg').getBoundingClientRect().height===0 && document.getElementById('btnCidLogoDel').getBoundingClientRect().height===0"))
    ok(T + ' no JS errors', not errs, errs)
    ctx.close()

def settings_before_migration(b):
    db = base_db()   # الصف بلا العمودين
    ctx = ctx_for(b, db, 1366, 768); p = ctx.new_page()
    p.goto(BASE + 'settings.html#identity'); p.wait_for_selector('#stgShell'); p.wait_for_timeout(1800)
    ok('before the migration the block stays hidden and the name form works', p.evaluate("()=>document.getElementById('clinicBrandBox').getBoundingClientRect().height===0 && document.getElementById('fClinicName').getBoundingClientRect().height>0"))
    ctx.close()

HEAD = "()=>{const c=rxClinicInfo();return {logo:c.clinic_logo, addr:c.clinic_address, rx: buildPostOpHtml({body:'x', created_at:new Date().toISOString()})}}"
def card(b):
    T = 'card'
    db = base_db(); row = db.t['clinic_settings'][0]
    row.update({'clinic_address': 'دمشق <b>ركن الدين</b>', 'clinic_logo_at': '2026-12-12T08:00:00+00:00', 'clinic_phone': '0944000000'})
    db.t['clinic_logos'] = [{'owner_id': UID, 'data': SMALL, 'updated_at': '2026-12-12T08:00:00+00:00'}]
    ctx = ctx_for(b, db, 1366, 768); p = ctx.new_page(); errs = []
    p.on('pageerror', lambda e: errs.append(str(e)[:200]))
    p.goto(BASE + 'patient-profile.html?id=P1', wait_until='domcontentloaded')
    ok(T + ' the logo is fetched once the settings row is in', until(p, lambda: p.evaluate("()=>typeof rxLogoPeek==='function' && rxLogoPeek()!==''"), 15000))
    r = p.evaluate(HEAD)
    ok(T + ' header source carries the logo and the address', r['logo'] == SMALL and r['addr'] == 'دمشق <b>ركن الدين</b>')
    ok(T + ' printout header draws the logo image', '<img src="' + SMALL + '"' in r['rx'])
    ok(T + ' address printed escaped under the phone', '📞 0944000000</div><div>📍 دمشق &lt;b&gt;ركن الدين&lt;/b&gt;</div>' in r['rx'].replace('\n', ''), r['rx'][:600])
    rx = p.evaluate("()=>buildPrescriptionHtml({head:{created_at:new Date().toISOString()}, items:[]})")
    ok(T + ' prescription header: logo above the clinic name, address under the phone', rx.index('<img src="data:image/png') < rx.index('عيادة النور') and '📍' in rx)
    n1 = len([1 for (t, _q) in db.reads if t == 'clinic_logos'])
    ok(T + ' one request for the logo on open', n1 == 1, n1)
    p.evaluate("async()=>{_rxLogo=null; try{localStorage.removeItem(rxLogoKey())}catch(e){}; await Promise.all([rxLogoWarm(), rxLogoWarm(), rxLogoWarm()]);}")
    ok(T + ' three callers at once still make one request', len([1 for (t, _q) in db.reads if t == 'clinic_logos']) == n1 + 1 and p.evaluate('()=>rxLogoPeek()') == SMALL, len([1 for (t, _q) in db.reads if t == 'clinic_logos']) - n1)
    n1 = n1 + 1
    p.reload(wait_until='domcontentloaded')
    until(p, lambda: p.evaluate("()=>typeof rxLogoPeek==='function' && rxLogoPeek()!==''"), 15000)
    ok(T + ' next open reads it from the browser copy — no new request', len([1 for (t, _q) in db.reads if t == 'clinic_logos']) == n1 and p.evaluate("()=>rxLogoPeek()") == SMALL)
    # the logo changed elsewhere: new marker ⇒ fetched again
    row['clinic_logo_at'] = '2026-12-12T09:00:00+00:00'
    p.reload(wait_until='domcontentloaded')
    ok(T + ' a new marker fetches the logo again', until(p, lambda: len([1 for (t, _q) in db.reads if t == 'clinic_logos']) == n1 + 1, 15000))
    # a stored value that is not a raster image never reaches the page
    db.t['clinic_logos'][0]['data'] = 'data:image/svg+xml;base64,PHN2Zz48c2NyaXB0PmFsZXJ0KDEpPC9zY3JpcHQ+PC9zdmc+'
    row['clinic_logo_at'] = '2026-12-12T10:00:00+00:00'
    p.evaluate("()=>{try{localStorage.removeItem(rxLogoKey())}catch(e){}}")
    p.reload(wait_until='domcontentloaded')
    until(p, lambda: len([1 for (t, _q) in db.reads if t == 'clinic_logos']) == n1 + 2, 15000); p.wait_for_timeout(500)
    r = p.evaluate(HEAD)
    ok(T + ' a non-raster value is not drawn', r['logo'] == '' and '<img' not in r['rx'], r['logo'][:40])
    ok(T + ' markup forced into the header source is not drawn either', p.evaluate("()=>rxClinicLogoHtml({clinic_logo:'data:image/png;base64,AAAA\\\" onerror=\\\"alert(1)'})") == '')
    # no marker: no request, no logo, cached copy dropped
    row['clinic_logo_at'] = None; db.t['clinic_logos'] = [{'owner_id': UID, 'data': SMALL}]
    before = len([1 for (t, _q) in db.reads if t == 'clinic_logos'])
    p.reload(wait_until='domcontentloaded')
    until(p, lambda: p.evaluate("()=>typeof CLINIC_SETTINGS_WA!=='undefined' && !!CLINIC_SETTINGS_WA"), 15000); p.wait_for_timeout(700)
    r = p.evaluate(HEAD)
    ok(T + ' without a marker: no request and no logo', len([1 for (t, _q) in db.reads if t == 'clinic_logos']) == before and r['logo'] == '' and '<img' not in r['rx'])
    ok(T + ' without a marker the browser copy is dropped', p.evaluate("()=>localStorage.getItem(rxLogoKey())") is None)
    ok(T + ' no JS errors', not errs, errs)
    ctx.close()

def surfaces():
    """كلُّ ترويسةِ مطبوعٍ للمريض تحمل الشعار والعنوان من المصدر الواحد (rxClinicInfo): سبعُ ترويسات بخمسة ملفات."""
    want = {'pp-clinical.js': 2, 'pp-plan.js': 2, 'pp-dental.js': 1, 'pp-face.js': 1, 'pp-ortho.js': 1}
    for fn, n in want.items():
        src = open(os.path.join(ROOT, fn), encoding='utf-8').read()
        body = src.split('function rxClinicAddrHtml')[-1] if fn == 'pp-clinical.js' else src
        ok('surfaces: %s draws the logo in %d header(s)' % (fn, n), len(re.findall(r'rxClinicLogoHtml\((?:c|info)\)', body)) == n, len(re.findall(r'rxClinicLogoHtml\((?:c|info)\)', body)))
        ok('surfaces: %s prints the address in %d header(s)' % (fn, n), len(re.findall(r'rxClinicAddrHtml\((?:c|info)\)', body)) == n)
    src = open(os.path.join(ROOT, 'pp-clinical.js'), encoding='utf-8').read(); stg = open(os.path.join(ROOT, 'settings.html'), encoding='utf-8').read()
    mig = open(os.path.join(ROOT, 'migrations/261_clinic_brand.sql'), encoding='utf-8').read()
    rx = re.search(r'var RX_LOGO_RE = (/.*?/);', src).group(1); cid = re.search(r'var CID_LOGO_RE = (/.*?/);', stg).group(1)
    ok('surfaces: one logo pattern in the card, the settings page and the database check', rx == cid and "data ~ '^data:image/(png|jpeg|webp);base64,[A-Za-z0-9+/]+=*$'" in mig and rx == r'/^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+\/]+=*$/', (rx, cid))
    ok('surfaces: the browser limit sits under the database limit', 'var CID_LOGO_MAX = 150000;' in stg and 'char_length(data) <= 160000' in mig)

TOK = 'ab' * 32
def brand_rpc(db):
    """مرآةُ _clinic_brand (M263): العنوان دائماً، والشعار فقط حين توجد العلامة."""
    def f(a):
        if a.get('p_token') != TOK: return None
        cs = db.t['clinic_settings'][0]; lg = next((x for x in db.rows('clinic_logos') if x.get('owner_id') == UID), None)
        return {'clinic_address': cs.get('clinic_address'), 'logo': (lg or {}).get('data') if cs.get('clinic_logo_at') else None}
    return f
BRANDVIEW = "()=>{const b=document.getElementById('clinicBrand'),i=document.getElementById('cbLogo'),a=document.getElementById('cbAddr');const r=i.getBoundingClientRect();return {box:b.getBoundingClientRect().height>0, img:r.height>0, nat:i.naturalWidth, inside:r.left>=-1&&r.right<=innerWidth+1, addr:a.textContent, kids:a.children.length, over:document.documentElement.scrollWidth-innerWidth, keys:Object.keys(localStorage)}}"

def public_page(b, kind, w, h, theme):
    """بوابة المريض / استمارته: الشعار والعنوان فوق البطاقات لصاحب الرابط، بلا تخزينٍ بالمتصفح."""
    T = '%s %d %s' % (kind, w, theme)
    db = base_db(); row = db.t['clinic_settings'][0]
    row.update({'clinic_address': 'دمشق <b>ركن الدين</b>', 'clinic_logo_at': '2026-12-12T08:00:00+00:00'})
    db.t['clinic_logos'] = [{'owner_id': UID, 'data': SMALL}]
    if kind == 'portal':
        db.t['patient_portals'] = [{'id': 'PP1', 'owner_id': UID, 'patient_id': 'P1', 'token': TOK, 'revoked_at': None}]
        db.rpc['consent_sync'] = make_consent_sync(db, UID); portal_rpcs(db, UID); url = 'portal.html?t=' + TOK
    else:
        db.rpc['intake_info'] = lambda a: ([{'clinic_name': 'عيادة النور', 'clinic_phone': '0999999999', 'patient_name': 'مريض', 'patient_dob': None, 'status': 'pending', 'expired': False, 'submitted_at': None, 'intake_note': None, 'ask_signature': False}] if a.get('p_token') == TOK else [])
        url = 'intake.html?t=' + TOK
    db.rpc[kind + '_brand'] = brand_rpc(db)
    ctx = ctx_for(b, db, w, h, theme); p = ctx.new_page(); errs = []
    p.on('pageerror', lambda e: errs.append(str(e)[:200]))
    p.goto(BASE + url); ok(T + ' the page asks for the brand with its own token', until(p, lambda: any(n == kind + '_brand' and a == {'p_token': TOK} for (n, a) in db.rpc_calls)), [n for (n, _a) in db.rpc_calls])
    until(p, lambda: p.evaluate("()=>document.getElementById('cbLogo').naturalWidth>0"), 6000)
    v = p.evaluate(BRANDVIEW)
    ok(T + ' logo shown above the cards, inside the screen', v['box'] and v['img'] and v['nat'] == 60 and v['inside'], v)
    ok(T + ' address shown as plain text (markup inert)', v['addr'] == '📍 دمشق <b>ركن الدين</b>' and v['kids'] == 0, v)
    ok(T + ' no sideways overflow', v['over'] <= 1, v['over'])
    ok(T + ' the brand is not stored in the browser', set(v['keys']) <= set(['sydent_theme', 'sydent.auth', 'sydent.lang']), v['keys'])   # المفتاحان الأخيران يزرعهما سياقُ الاختبار
    ok(T + ' the page itself rendered', p.evaluate("()=>document.querySelectorAll('#app .card').length>0"))
    # a stored value that is not a raster image is not shown; the address still is
    db.t['clinic_logos'][0]['data'] = 'data:image/svg+xml;base64,PHN2Zz48c2NyaXB0PmFsZXJ0KDEpPC9zY3JpcHQ+PC9zdmc+'
    p.reload(); until(p, lambda: p.evaluate("()=>!document.getElementById('clinicBrand').hidden"), 6000)
    v = p.evaluate(BRANDVIEW)
    ok(T + ' a non-raster logo is not shown', v['box'] and not v['img'] and v['addr'].startswith('📍'), v)
    # no marker and no address: the block stays hidden
    row.update({'clinic_address': None, 'clinic_logo_at': None}); db.t['clinic_logos'][0]['data'] = SMALL
    n0 = len(db.rpc_calls); p.reload(); until(p, lambda: any(n == kind + '_brand' for (n, _a) in db.rpc_calls[n0:])); p.wait_for_timeout(400)
    v = p.evaluate(BRANDVIEW)
    ok(T + ' without a marker the logo is not sent, block hidden', not v['box'] and not v['img'], v)
    # a database before the migration (no such function): page unaffected
    db.rpc[kind + '_brand'] = None
    p.reload(); p.wait_for_timeout(1500)
    ok(T + ' before the migration the page works with no brand block', p.evaluate("()=>document.getElementById('clinicBrand').hidden && document.querySelectorAll('#app .card').length>0"))
    ok(T + ' no JS errors', not errs, errs)
    ctx.close()

def inventory(b):
    """طلبية المخزون: الشعار والعنوان بترويستها — يُطلب الشعار مرةً ثم يُقرأ من نسخة المتصفح المشتركة."""
    T = 'inventory'
    db = base_db(); row = db.t['clinic_settings'][0]
    row.update({'clinic_address': 'حلب <i>العزيزية</i>', 'clinic_logo_at': 'T1'})
    db.t['clinic_logos'] = [{'owner_id': UID, 'data': SMALL}]
    ctx = ctx_for(b, db, 1366, 768); p = ctx.new_page(); errs = []
    p.on('pageerror', lambda e: errs.append(str(e)[:200]))
    p.goto(BASE + 'inventory.html'); until(p, lambda: p.evaluate("()=>typeof _ivoLoadClinic==='function' && typeof currentUser!=='undefined' && !!currentUser"))
    sheet = "async()=>{ _ivoClinic=null; await _ivoLoadClinic(); const d=document.createElement('div'); d.innerHTML=SyDentInvOrder.sheet(ivoOrder()); const i=d.querySelector('img.ivo-logo'); return {logo:i?i.getAttribute('src'):'', txt:d.querySelector('.ivo-head').textContent, kids:d.querySelectorAll('.ivo-head i').length, cached:(JSON.parse(localStorage.getItem('sydent.logo.'+currentUser.id)||'{}').at)||''}}"
    n0 = len(db.reads); v = p.evaluate(sheet)
    ok(T + ' order sheet carries the logo and the address as text', v['logo'] == SMALL and '📍 حلب <i>العزيزية</i>' in v['txt'] and v['kids'] == 0, {k: str(x)[:60] for k, x in v.items()})
    ok(T + ' logo fetched once and kept under the shared key', v['cached'] == 'T1' and sum(1 for r in db.reads[n0:] if 'clinic_logos' in str(r)) == 1, [str(r)[:60] for r in db.reads[n0:]])
    n0 = len(db.reads); v = p.evaluate(sheet)
    ok(T + ' second time: no logo request', v['logo'] == SMALL and not any('clinic_logos' in str(r) for r in db.reads[n0:]))
    db.t['clinic_logos'][0]['data'] = 'data:image/svg+xml;base64,PHN2Zz4='; row['clinic_logo_at'] = 'T2'
    v = p.evaluate(sheet)
    ok(T + ' a non-raster logo is not printed, the address still is', v['logo'] == '' and '📍' in v['txt'], v)
    ok(T + ' no JS errors', not errs, errs)
    ctx.close()

def sql_gates():
    """بابا الزوار يحملان بوّابةَ portal_info / intake_info نفسها، والدالة الداخلية لا تُنفَّذ من الخارج."""
    m = open(os.path.join(ROOT, 'migrations/263_brand_public.sql'), encoding='utf-8').read()
    def body(name):
        i = m.index('FUNCTION public.%s(' % name); return m[i:m.index('$fn$;', i)]
    for name, tbl in (('portal_brand', 'patient_portals'), ('intake_brand', 'patient_intakes')):
        f = body(name)
        ok('sql %s: token shape, token row with its patient, clinic open — then the brand' % name,
           "p_token !~ '^[0-9a-f]{64}$' THEN RETURN NULL" in f and ('FROM public.%s' % tbl) in f and 'JOIN public.patients p ON p.id = ' in f and '.token = p_token LIMIT 1' in f
           and f.index('IF NOT FOUND THEN RETURN NULL') < f.index('IF NOT public._intake_clinic_open(v_owner) THEN RETURN NULL') < f.index('RETURN public._clinic_brand(v_owner)') and 'SECURITY DEFINER' in f and "SET search_path TO 'public'" in f)
        ok('sql %s: executable by visitors, not by PUBLIC' % name, ('REVOKE ALL ON FUNCTION public.%s(text) FROM PUBLIC;' % name) in m and ('GRANT EXECUTE ON FUNCTION public.%s(text) TO anon, authenticated, service_role;' % name) in m)
    f = body('_clinic_brand')
    ok('sql _clinic_brand: logo only with a marker, one clinic only', 'WHEN cs.clinic_logo_at IS NULL THEN NULL' in f and 'l.owner_id = p_owner' in f and 'WHERE cs.owner_id = p_owner' in f)
    ok('sql _clinic_brand: internal — revoked from PUBLIC, anon and authenticated', 'REVOKE ALL ON FUNCTION public._clinic_brand(uuid) FROM PUBLIC;' in m and 'REVOKE ALL ON FUNCTION public._clinic_brand(uuid) FROM anon, authenticated;' in m)
    for fn in ('portal.html', 'intake.html'):
        src = open(os.path.join(ROOT, fn), encoding='utf-8').read()
        ok('sql/%s: same logo pattern as the database check' % fn, "var BRAND_RE = /^data:image\\/(png|jpeg|webp);base64,[A-Za-z0-9+\\/]+=*$/;" in src)

def main(parts):
    with sync_playwright() as pw:
        b = pw.chromium.launch()
        try:
            for f in parts: f(b)
        finally:
            b.close()

PORTAL = lambda b: public_page(b, 'portal', 390, 844, 'dark'); INTAKE = lambda b: public_page(b, 'intake', 360, 740, 'light')
ALL = [lambda b: settings(b, 1366, 768, 'light', 'ar'), lambda b: settings(b, 390, 844, 'dark', 'en'), settings_before_migration, card, PORTAL, INTAKE, inventory]
if not SELF:
    surfaces(); sql_gates()
    main(ALL)
    for f in F: print('FAIL ' + f)
    print(('✅' if not F else '❌') + ' شعار العيادة وعنوانها (متصفح حقيقي): %d/%d' % (N[0] - len(F), N[0]) + ((' — ' + ' | '.join(F)[:400]) if F else ''))
    sys.exit(1 if F else 0)

S = [ALL[0]]; C = [card]; PP = [PORTAL]; PI = [INTAKE]; IV = [inventory]
MUTANTS = [
    ('الطلبية تقبل أي قيمة شعاراً', 'inventory.html', "    if (!IVO_LOGO_RE.test(d)) return '';\n", '', IV),
    ('الطلبية تطلب الشعار كل مرة', 'inventory.html', "if (j && j.at === at && IVO_LOGO_RE.test(j.data || '')) return j.data;", '', IV),
    ('الطلبية بلا عنوان', 'inventory.html', "address: r.data.clinic_address || '',", "address: '',", IV),
    ('البوابة تعرض أي قيمة شعاراً', 'portal.html', "  var okLogo = !!logo && BRAND_RE.test(logo);", "  var okLogo = !!logo;", PP),
    ('الاستمارة تعرض أي قيمة شعاراً', 'intake.html', "  var okLogo = !!logo && BRAND_RE.test(logo);", "  var okLogo = !!logo;", PI),
    ('عنوان البوابة يُحقن HTML', 'portal.html', "  ad.textContent = addr ? '📍 ' + addr : '';", "  ad.innerHTML = addr ? '📍 ' + addr : '';", PP),
    ('عنوان الاستمارة يُحقن HTML', 'intake.html', "  ad.textContent = addr ? '📍 ' + addr : '';", "  ad.innerHTML = addr ? '📍 ' + addr : '';", PI),
    ('البوابة لا تطلب الشعار', 'portal.html', "    loadBrand('portal_brand');   /* M263: ثانويّ — لا يؤخّر الصفحة */\n", '', PP),
    ('نداءاتٌ متزامنة تطلب الشعار مراراً', 'pp-clinical.js', "  if (_rxLogoBusy && _rxLogoBusy.at === at) return _rxLogoBusy.p;\n", "", C),
    ('الشعار يُحفظ بلا تصغير', 'settings.html', "var k = Math.min(1, 320 / Math.max(w, h));", "var k = 1;", S),
    ('العلامة لا تُضبط بعد الرفع', 'settings.html', ".update({ clinic_logo_at: at, updated_at: at })", ".update({ updated_at: at })", S),
    ('SVG يُقبل شعاراً', 'settings.html', "if (!/^image\\/(png|jpeg|webp)$/.test(f.type || '')) { showToast('❌ اختر صورة PNG أو JPG أو WebP', true); return; }", "", S),
    ('الحذف بلا سؤال', 'settings.html', "  if (!await SyDialog.confirm({ title: 'حذف الشعار', message: 'تُطبع المطبوعات بعدها بلا شعار. متابعة؟', danger: true })) return;\n", "", S),
    ('العنوان يُحفظ بلا قصّ', 'settings.html', "String(el.value || '').replace(/\\s+/g, ' ').trim().slice(0, 200)", "String(el.value || '')", S),
    ('قيمةٌ ليست صورةً نقطية تُرسَم', 'pp-clinical.js', "  return RX_LOGO_RE.test(d) ? '<img src=\"'", "  return d ? '<img src=\"'", C),
    ('القراءة تقبل أي قيمة', 'pp-clinical.js', "function rxLogoPeek() { return (_rxLogo && RX_LOGO_RE.test(_rxLogo.data || '')) ? _rxLogo.data : ''; }", "function rxLogoPeek() { return (_rxLogo && _rxLogo.data) || ''; }", C),
    ('الشعار يُطلب بكل فتح', 'pp-clinical.js', "    if (j && j.at === at && RX_LOGO_RE.test(j.data || '')) { _rxLogo = { at: at, data: j.data }; return j.data; }\n", "", C),
    ('العنوان بلا تهريب', 'pp-clinical.js', "'<div>📍 ' + escapeHtml(c.clinic_address) + '</div>'", "'<div>📍 ' + c.clinic_address + '</div>'", C),
    ('بلا علامة يبقى الشعار القديم', 'pp-clinical.js', "    _rxLogo = null;\n    try { localStorage.removeItem(rxLogoKey()); } catch (e) {}\n    return '';", "    return rxLogoPeek();", C),
]
bit = 0
for name, fn, a, c, parts in MUTANTS:
    MUT[0] = (fn, a, c); F[:] = []
    try: main(parts)
    except Bite: pass
    if F: bit += 1
    else: print('طفرةٌ لم تعضّ: ' + name)
print(('✅' if bit == len(MUTANTS) else '❌') + ' شعار العيادة وعنوانها — الطفرات: %d/%d' % (bit, len(MUTANTS)))
sys.exit(0 if bit == len(MUTANTS) else 1)
