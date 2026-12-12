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

def main(parts):
    with sync_playwright() as pw:
        b = pw.chromium.launch()
        try:
            for f in parts: f(b)
        finally:
            b.close()

ALL = [lambda b: settings(b, 1366, 768, 'light', 'ar'), lambda b: settings(b, 390, 844, 'dark', 'en'), settings_before_migration, card]
if not SELF:
    surfaces()
    main(ALL)
    for f in F: print('FAIL ' + f)
    print(('✅' if not F else '❌') + ' شعار العيادة وعنوانها (متصفح حقيقي): %d/%d' % (N[0] - len(F), N[0]) + ((' — ' + ' | '.join(F)[:400]) if F else ''))
    sys.exit(1 if F else 0)

S = [ALL[0]]; C = [card]
MUTANTS = [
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
