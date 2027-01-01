#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""مثبتُ الجولات التعريفية (tour.js) بمتصفحٍ حقيقي على الصفحات الحقيقية نفسها.
الخلفيةُ مصطنعة بالكامل (لا شبكة): Supabase يُلبّى محلياً — حسابٌ مقبول بعيادةٍ جديدة فارغة + كتالوج العلاجات الافتراضي.
يمشي كما يمشي الطبيب، بالضغط على زر البطاقة وحده:
  • لوحة التحكم: تبدأ الجولة وحدها عند أول زيارة · 13 خطوة · تنتهي وتُختم «انتهت» فلا تعود بعد التحديث.
  • البطاقة التجريبية: الفصل التفاعلي كاملاً بـ«نفّذ عنّي» — السن 27 ← التاج ← «حفظ + إرسال لمخبر» ← «مخبر تجريبي» وموعد التركيب
    في نافذة الطلب ← الحفظ ← الطلب يظهر في تبويب المخابر.
  • نافذة الطلب البطيئة (شبكة الموبايل): تُفتح بعد 4 ثوانٍ من «حفظ + إرسال لمخبر» — الجولة تنتظرها ولا تعود إلى السن في الفراغ.
  • صفحة المرضى: البطاقة التجريبية سطرٌ مثبّت أعلى القائمة بلا رقم ولا تُعدّ، تختفي أثناء البحث، و«✕ حذف» يزيلها نهائياً.
  • بطاقة مريضٍ حقيقي: لا خطوات تفاعلية (الجولة لا تُنشئ شيئاً على مريضٍ حقيقي).
  • المخابر: الخطوات التي لا عنصر لها في عيادةٍ بلا مخابر لا تُعدّ.
  • نافذة سنٍّ بطيئة (الموبايل، بلاغ المالك): تُفتح بعد 3 ثوانٍ من النقر — الفصول لا تعود إلى أولها، وتصل إلى ختامها.
  • فصل المخبر والمخطط ممرَّرٌ إلى 46 (بعد فصلَي الحشوة والمعالجة): السن 27 يُمرَّر إليه، والمخبر يُختار بخطوة تنفيذ قبل «حفظ».
  • الطبيب يسبق الجولة: ينقر السن 15 بنفسه وهو على «مداخل أخرى» — الفصل يلحق به إلى «فئة العلاج» ولا يعود إلى أوله.
  • الجولة المفصّلة: زرّ «🧭 جولة مفصّلة» على بطاقةٍ حقيقية يفتح البطاقة التجريبية بقائمة الفصول (ومعه from)، وكل فصلٍ من الستة
    يُمشى بـ«نفّذ عنّي» حتى خطوة ختامه (الجلسة · الحشوة والأسطح MOD · المعالجة اللبية بكل الجذور · المخبر · الدفعات · الموعد) — بلا قفزٍ ولا تكرار.
  • فصولُ التشخيص (29/11): التشخيص ← العلاج (تسوسٌ على 45 ← حشوةٌ مخطّطة مربوطةٌ به) · تشخيص اللب والجذور (التهابُ لبٍّ وخراجٌ على 37
    ← معالجةٌ لبية واحدة تحمل التشخيصين) · الحالات السريرية والفحص الأولي (قلحٌ على 44 بلا جلسة · تسوسٌ موسومٌ على 34 · الفحصُ يُغلق) —
    والفصولُ العشرة متتاليةً بـ«الفصل التالي» على بطاقةٍ واحدة تصل كلُّها إلى ختامها، ورصيدُ المريض بعدها كما كان. وتقدّمٌ محفوظٌ قبل التحديث
    بمفتاح الفصل يبقى على فصله بعد إعادة الترقيم. وإعادةُ فصل تشخيصٍ على البطاقة نفسها تبدأ على أول سنٍّ فارغ من مجموعته وتكتمل.
  • مخططٌ يُرسم متأخراً بعد الحفظ (جهازٌ بطيء): بطاقةُ الختام في الوسط حتى يظهر السن، ثم يُمرَّر إليه ولا يُضاء خارج الشاشة.
  • المخزون: فارغاً 8 خطوات (البطاقات المخفية لا تُعدّ) · وبأصنافٍ ناقصة ودفعةٍ قاربت صلاحيتها 13 خطوة كاملة.
  • كل خطوة: البطاقة داخل الشاشة ولا تغطّي العنصر، صفرُ تمريرٍ أفقي، وصفرُ خطأ JS — على اللابتوب والموبايل.
--part 1|2 (31/12/2026): نصفا المشاهد على جهازين بالبوابة (كان أطولَ فحصٍ: 21 د) — 1: جولاتُ الصفحات والفصولُ فصلاً فصلاً · 2: ما بعدها. بلا --part: الكل.
--self-test: يُخدَم tour.js بمعرّفٍ مكسور (زر الحفظ) فيجب أن يحمرّ."""
import os, sys, json, time, base64, threading, http.server, socketserver
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
try:
    from playwright.sync_api import sync_playwright
except ImportError:
    print('⏭️  playwright غير مثبت — تخطّي مثبت الجولات'); sys.exit(0)
try:
    from _fonts.hermetic import hermetic_fonts
except Exception:
    hermetic_fonts = None
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..', '..'))
SELF = '--self-test' in sys.argv
PART = 0   # بلا --part: كلُّ المشاهد. النصفان لا يتقاطعان ولا يتركان مشهداً: الأولُ PART != 2 والثاني PART != 1
if '--part' in sys.argv:
    _p = sys.argv[sys.argv.index('--part') + 1:][:1]
    if _p not in (['1'], ['2']) or SELF: sys.exit('⛔ --part يأخذ 1 أو 2 (وليس مع --self-test)')
    PART = int(_p[0])
PORT = 8790 + (1 if SELF else PART * 2)
UID = '11111111-1111-1111-1111-111111111111'

def b64(o): return base64.urlsafe_b64encode(json.dumps(o).encode()).decode().rstrip('=')
EXP = int(time.time()) + 86400 * 30
USER = {'id': UID, 'aud': 'authenticated', 'role': 'authenticated', 'email': 't@t.t', 'app_metadata': {}, 'user_metadata': {}, 'created_at': '2026-01-01T00:00:00Z'}
SESSION = {'access_token': b64({'alg': 'HS256', 'typ': 'JWT'}) + '.' + b64({'sub': UID, 'role': 'authenticated', 'exp': EXP, 'aud': 'authenticated'}) + '.sig',
           'refresh_token': 'r', 'token_type': 'bearer', 'expires_in': 86400 * 30, 'expires_at': EXP, 'user': USER}

def catalog():
    s = open(os.path.join(ROOT, 'treatments.html'), encoding='utf-8').read()
    i = s.index('const CLINIC_CATALOG = ['); j = s.index('];', i) + 2
    import subprocess
    js = s[i:j].replace('const CLINIC_CATALOG', 'const C') + ';process.stdout.write(JSON.stringify(C))'
    rows = json.loads(subprocess.check_output(['node', '-e', js]).decode())
    for k, r in enumerate(rows):
        r.setdefault('id', 't%d' % k); r['doctor_id'] = UID
        if r.get('needs_lab'): r['lab_days'] = 4
    return rows
TABLES = {'trial_requests': [{'status': 'accepted', 'plan': 'pro', 'user_id': UID}], 'treatments': catalog(),
          'patients': [{'id': 'P1', 'doctor_id': UID, 'name': 'سامر خليل', 'phone': '0933000001', 'gender': 'ذكر', 'created_at': '2026-11-01T10:00:00Z'}]}
_soon = time.strftime('%Y-%m-%d', time.localtime(time.time() + 86400 * 10))
INV = {'inventory_items': [
    {'id': 'I1', 'owner_id': UID, 'name': 'بنج موضعي', 'unit': 'كبسولة', 'quantity': 3, 'reorder_level': 10, 'reorder_qty': 50, 'purchase_price': 2000, 'currency': 'SYP', 'is_active': True},
    {'id': 'I2', 'owner_id': UID, 'name': 'كمبوزيت — تطبيق', 'unit': 'تطبيق', 'quantity': 40, 'reorder_level': 5, 'reorder_qty': 25, 'purchase_price': 90000, 'currency': 'SYP', 'is_active': True},
    {'id': 'I3', 'owner_id': UID, 'name': 'قطن', 'unit': 'رول', 'quantity': 0, 'reorder_level': 3, 'is_active': True}],
  'inventory_batches': [{'id': 'B1', 'owner_id': UID, 'item_id': 'I2', 'quantity': 12, 'received_qty': 25, 'expiry_date': _soon, 'lot': 'A123', 'is_finished': False}]}
WRITES = []   # كتابات الصفحة (جدول، طريقة، جسم) — لتوكيد ما يُحفظ على الحساب
RPC = {'my_subscription_state': {'level': 'full', 'plan': 'pro', 'status': 'active'}}
TOUR_SRC = open(os.path.join(ROOT, 'tour.js'), encoding='utf-8').read()

def route(rt):
    u = rt.request.url
    if SELF and '/tour.js' in u:
        return rt.fulfill(status=200, content_type='application/javascript', body=TOUR_SRC.replace("$('#labOrderSaveBtn')", "$('#labOrderSaveButton')"))
    if '/auth/v1/user' in u: return rt.fulfill(status=200, content_type='application/json', body=json.dumps(USER))
    if '/auth/v1/' in u: return rt.fulfill(status=200, content_type='application/json', body=json.dumps(SESSION))
    if '/rest/v1/rpc/' in u:
        n = u.split('/rest/v1/rpc/')[1].split('?')[0]
        return rt.fulfill(status=200, content_type='application/json', body=json.dumps(RPC.get(n)))
    if '/rest/v1/' in u:
        acc = rt.request.headers.get('accept', ''); tbl = u.split('/rest/v1/')[1].split('?')[0]
        if rt.request.method != 'GET':
            WRITES.append((tbl, rt.request.method, rt.request.post_data or '')); return rt.fulfill(status=201, content_type='application/json', body='[]')
        rows = TABLES.get(tbl, [])
        if 'vnd.pgrst.object' in acc:
            return rt.fulfill(status=200, content_type='application/json', body=json.dumps(rows[0])) if rows else rt.fulfill(status=406, content_type='application/json', body='{"code":"PGRST116"}')
        return rt.fulfill(status=200, content_type='application/json', headers={'content-range': '*/%d' % len(rows)}, body=json.dumps(rows))
    if '/functions/v1/' in u or '/storage/v1/' in u: return rt.fulfill(status=200, content_type='application/json', body='[]')
    if u.startswith('http://127.0.0.1:%d' % PORT): return rt.continue_()
    return rt.abort()

class Q(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *a, **k): super().__init__(*a, directory=ROOT, **k)
    def log_message(self, *a): pass
socketserver.TCPServer.allow_reuse_address = True
httpd = socketserver.ThreadingTCPServer(('127.0.0.1', PORT), Q)
threading.Thread(target=httpd.serve_forever, daemon=True).start()

FAILS, N = [], [0]
def ok(tag, c, info=''):
    N[0] += 1
    if not c: FAILS.append(tag + (' — ' + str(info) if info != '' else ''))

GEO = """()=>{const sp=document.querySelector('.sdt-spot'),c=document.querySelector('.sdt-card');const s=sp.getBoundingClientRect(),k=c.getBoundingClientRect();
const T=window.SyDentTour&&SyDentTour.target();let cov=false;
if(T&&sp.classList.contains('on')){const L=[...document.querySelectorAll('.sdt-blk,.sdt-card,.sdt-scrim')];L.forEach(b=>b.style.visibility='hidden');const r=T.getBoundingClientRect();
 const y0=Math.max(r.top,s.top),y1=Math.min(r.bottom,s.bottom);const e=document.elementFromPoint(Math.min(Math.max(r.left+r.width/2,1),innerWidth-2),Math.min(Math.max((y0+y1)/2,1),innerHeight-2));
 cov=!(e&&(T.contains(e)||e.contains(T)));if(cov)window.__cov=(e?e.tagName+'#'+e.id+'.'+String(e.className).slice(0,50):'none')+' T='+JSON.stringify([r.top,r.bottom,r.left,r.right]);L.forEach(b=>b.style.visibility='');}
return {ttl:document.querySelector('.sdt-ttl').textContent,s:[s.top,s.bottom,s.left,s.right],c:[k.top,k.bottom,k.left,k.right],on:sp.classList.contains('on'),vh:innerHeight,vw:innerWidth,sx:document.documentElement.scrollWidth,cov:cov,act:!!document.querySelector('.sdt-wait:not([hidden])')}}"""

def walk(b, tag, path, w, h, sc, ls=None, until=None, maxn=40, lang='ar', init=None, begin=None):
    ctx = b.new_context(viewport={'width': w, 'height': h}, device_scale_factor=sc, service_workers='block')
    ctx.route('**/*', route)
    L = {'sydent.auth': json.dumps(SESSION), 'sydent.lang': lang, 'sydent_theme': 'light', 'sydent.tour.autostart': '1'}; L.update(ls or {})
    ctx.add_init_script('(()=>{const L=%s;for(const k in L){try{if(localStorage.getItem(k)===null)localStorage.setItem(k,L[k])}catch(e){}}})()' % json.dumps(L))
    if init: ctx.add_init_script(init)
    p = ctx.new_page(); errs = []
    if os.environ.get('TOUR_SLOW'):   # محلياً: محاكاة مشغّلٍ بطيء (CI) لكشف ما يتعلّق بالتوقيت
        ctx.new_cdp_session(p).send('Emulation.setCPUThrottlingRate', {'rate': int(os.environ['TOUR_SLOW'])})
    p.on('pageerror', lambda e: errs.append(str(e)))
    if hermetic_fonts:
        try: hermetic_fonts(p)
        except Exception: pass
    p.goto('http://127.0.0.1:%d/%s' % (PORT, path))
    titles, acts = [], 0
    if begin: begin(p)
    try: p.wait_for_selector('.sdt-card.on', timeout=30000)
    except Exception:
        ok(tag + ': الجولة تبدأ وحدها عند أول زيارة', False); ctx.close(); return p, titles, errs, acts
    for i in range(maxn):
        p.wait_for_timeout(900)
        if not p.evaluate("!!document.querySelector('.sdt-card.on')"):
            p.wait_for_timeout(1200)
            if not p.evaluate("!!document.querySelector('.sdt-card.on')"): break
        # انتظر استقرار المشهد (الانتقال والتمرير الناعم ينتهيان) قبل القياس — المشغّل البطيء يحتاج وقتاً أطول
        g = p.evaluate(GEO); key = None
        for _ in range(30):
            k2 = json.dumps([g['ttl'], [round(x) for x in g['s']], [round(x) for x in g['c']], g['cov']])
            if k2 == key: break
            key = k2; p.wait_for_timeout(150); g = p.evaluate(GEO)
        if g['cov']:   # العنصر غاب للتوّ (نافذةٌ تُغلق): الجولة تلحق به في نبضتها التالية (300 م.ث) — نقيس بعدها لا قبلها
            p.wait_for_timeout(450); g = p.evaluate(GEO)
        s, c = g['s'], g['c']; t = g['ttl']
        if not titles or titles[-1] != t: titles.append(t)
        acts += 1 if g['act'] else 0
        ok('%s «%s»: البطاقة داخل الشاشة' % (tag, t), c[0] >= -1 and c[1] <= g['vh'] + 1 and c[2] >= -1 and c[3] <= g['vw'] + 1, c)
        ok('%s «%s»: البطاقة لا تغطّي العنصر' % (tag, t), not g['on'] or s[1] <= c[0] + 1 or s[0] >= c[1] - 1 or s[3] <= c[2] + 1 or s[2] >= c[3] - 1)
        ok('%s «%s»: العنصر ظاهرٌ غير مغطّى' % (tag, t), not g['cov'], p.evaluate('window.__cov||""') if g['cov'] else '')
        ok('%s «%s»: لا تمرير أفقي' % (tag, t), g['sx'] <= g['vw'] + 1)
        ok('%s «%s»: العنصر المضاء داخل الشاشة أفقياً (المخطط يُمرَّر إليه)' % (tag, t), not g['on'] or (s[3] > 8 and s[2] < g['vw'] - 8), s)
        bad = p.evaluate("(function(){var c=document.querySelector('.sdt-card');var x=c?c.innerText:'';var m=x.match(/undefined|null|NaN|\\[object|\\{T\\}/);return m?m[0]:''})()")
        ok('%s «%s»: لا «undefined» ولا قالبٌ غير مملوء بالبطاقة' % (tag, t), not bad, bad)
        if until and until(p, t): break
        if lang == 'en':
            e = p.evaluate("[getComputedStyle(document.querySelector('.sdt-body')).direction, /[\\u0600-\\u06FF]/.test(document.querySelector('.sdt-card').innerText)]")
            ok('%s «%s»: الإنجليزية من اليسار وبلا حرفٍ عربي' % (tag, t), e[0] == 'ltr' and not e[1], e)
        if p.evaluate("document.querySelector('.sdt-next').textContent") in ('تمّ', 'Done'):
            p.click('.sdt-next'); p.wait_for_timeout(500); break
        p.click('.sdt-next')
    ok(tag + ': صفرُ خطأ JS', not errs, errs[:2])
    return p, titles, errs, acts

with sync_playwright() as pw:
    b = pw.chromium.launch()
    sizes = [('لابتوب', 1366, 768, 1), ('موبايل', 390, 844, 2)]
    for nm, w, h, sc in (sizes[:1] if SELF else sizes if PART != 2 else []):
        if not SELF:
            p, T, E, _ = walk(b, nm + '/لوحة التحكم', 'index.html', w, h, sc)
            ok(nm + ': جولة اللوحة 14 خطوة (مع «خطوات البداية» لحسابٍ جديد)', len(T) == 14, T)
            ok(nm + ': اللوحة تُختم «انتهت»', p.evaluate("localStorage.getItem('sydent.tour.v1.dashboard')") == '{"done":true}')
            p.reload(); p.wait_for_timeout(4500)
            ok(nm + ': لا تعود وحدها بعد انتهائها', not p.evaluate("!!document.querySelector('.sdt-card.on')"))
            ok(nm + ': زرّ «🧭 جولة تعريفية» في رأس الصفحة', p.evaluate("(document.querySelector('.sd-tour-btn')||{}).textContent||''").strip() == '🧭 جولة تعريفية')
            p.context.close()
        done = lambda p, t: t == 'الطلب في تبويب «المخابر»'
        p, T, E, A = walk(b, nm + '/البطاقة التجريبية', 'patient-profile.html?id=demo', w, h, sc, until=done, maxn=45)
        ok(nm + ': الفصل التفاعلي يصل إلى الطلب في تبويب المخابر', T and T[-1] == 'الطلب في تبويب «المخابر»', T[-4:])
        ok(nm + ': نافذة الطلب عرضت «مخبر تجريبي» وموعد التركيب', 'المخبر' in T and 'اربطه بموعد التركيب' in T)
        ok(nm + ': لا خطوة تُقفز (25 خطوةً متتالية حتى تبويب المخابر)', len(T) == 25, T)
        n = p.evaluate("document.querySelectorAll('#labOrdersContent .sy-act-primary, #labOrdersContent .sy-acts').length") if T else 0
        ok(nm + ': الطلب المحفوظ يظهر في تبويب المخابر', n > 0)
        p.context.close()
        if SELF: break
        SLOW_LAB = "addEventListener('load',()=>{const o=window.openModal;window.openModal=function(id){if(id==='labOrderModal'){setTimeout(()=>o.apply(this,arguments),4000);return}return o.apply(this,arguments)}})"
        p, T, E, A = walk(b, nm + '/نافذة طلبٍ بطيئة', 'patient-profile.html?id=demo', w, h, sc, until=done, maxn=50, init=SLOW_LAB)
        ok(nm + ': نافذة الطلب البطيئة — لا رجوع إلى السن ولا خطوة مكرّرة (25 خطوة حتى تبويب المخابر)', len(T) == 25 and T[-1] == 'الطلب في تبويب «المخابر»' and T.count('ابدأ من السن') == 1, T)
        p.context.close()
        p, T, E, A = walk(b, nm + '/المخابر', 'labs.html', w, h, sc)
        ok(nm + ': المخابر بلا مخابر = 7 خطوات (ما لا عنصر له لا يُعدّ)', len(T) == 7, T)
        p.context.close()
        p, T, E, A = walk(b, nm + '/المخزون الفارغ', 'inventory.html', w, h, sc)
        ok(nm + ': المخزون الفارغ = 8 خطوات (البطاقات المخفية لا تُعدّ)', len(T) == 8, T)
        p.context.close()
        TABLES.update(INV)
        try:
            p, T, E, A = walk(b, nm + '/المخزون', 'inventory.html', w, h, sc)
            ok(nm + ': المخزون بأصنافٍ ونواقص وصلاحية = 13 خطوة', len(T) == 13, T)
            ok(nm + ': المخزون يمرّ على النواقص والصلاحية وسطر الصنف', all(x in T for x in ('أصناف تحتاج إعادة طلب', 'الصلاحية', 'سطر الصنف', 'حركة مخزون')), T)
            p.context.close()
            if nm == 'لابتوب':
                p, T, E, A = walk(b, 'English/المخزون', 'inventory.html', 1366, 768, 1, lang='en')
                ok('English: جولة المخزون 13 خطوة', len(T) == 13, T)
                p.context.close()
        finally:
            for k in INV: TABLES.pop(k, None)
    if not SELF:
        # نتيجةُ كلِّ فصلٍ من فصول التشخيص على البطاقة (اللابتوب منفرداً · الموبايل ضمن الثلاثة عشر المتتالية أدناه)
        DXCHK = {
            'd-dx': (': فصل التشخيص — حشوةٌ مخطّطة على 45 مربوطةٌ بالتسوس، بلا علاجٍ منجز', "(function(){var m=teethMap['45']||{},k=Object.keys(m).filter(function(x){return x.charAt(0)!=='_'&&m[x]&&m[x].indexOf('cond-')!==0})[0];return !!k&&(m.__status||{})[k]==='planned'&&dxOf(45,k).some(function(p){return p.key==='cond-caries'})&&(sessions||[]).filter(function(s){return String(s.tooth_num)==='45'}).every(function(s){return s.status==='planned'})})()"),
            'd-dxroot': (': فصل الجذور — معالجةٌ لبية مخطّطة على 37 تحمل التهابَ اللب والخراج معاً', "(function(){var m=teethMap['37']||{},k=Object.keys(m).filter(function(x){return /^(R[123])+$/.test(x)&&m[x]&&m[x].indexOf('cond-')!==0})[0];if(!k)return false;var d=dxOf(37,k).map(function(p){return p.key});return (m.__status||{})[k]==='planned'&&d.indexOf('cond-abscess')>-1&&d.indexOf('cond-pulpitis-irrev')>-1})()"),
            'd-cond': (': فصل الحالات — قلحٌ على 44 بلا جلسة، وتسوسٌ موسومٌ على 34 بالفحص الأولي، والفحص مُغلق', "(teethMap['44']||{}).B==='cond-calculus' && !(sessions||[]).some(function(s){return String(s.tooth_num)==='44'||String(s.tooth_num)==='34'}) && (teethMap['34']||{}).O==='cond-caries' && window.__examMode!==true && !document.body.classList.contains('exam-on')"),
        }
        # 27/12/2026: +1 «أزرار سطر الجلسة» (d-sess) · +2 «📏 أطوال الأقنية» وبطاقتها (d-endo) · +1 «الجلسة، ومَن يتحمّل الخصم» (d-pay)
        # فصل الخطة (28/12/2026): تاجٌ مخطّط ثم قلعٌ مخطّط على 11 ⇒ بديلان أ/ب ⇒ توصية ⇒ اعتماد التاج ⇒ القلع بسجلّ المرفوض — ولا شيء منجز
        DXCHK['d-plan'] = (': فصل الخطة — التاج المعتمد وحده مخطّطاً على 11 بلا حرف، والقلع بسجلّ البدائل المرفوضة، وشريط الخيارات زال', "(function(){var s=(window.sessions||[]).filter(function(x){return String(x.tooth_num)==='11'});return s.length===1&&s[0].status==='planned'&&!s[0].plan_option&&/^(crown)$/.test(sessionTreatmentKey(s[0]))&&(window.planRejected||[]).length===1&&!document.querySelector('.plan-opt-bar')&&!document.querySelector('.modal-overlay.open')})()")
        # فصل الأجهزة (28/12/2026): درد جزئي 31 و41 بلا جلسة ⇒ جهاز جزئي سفلي مخطّط على 31 · 36 · 41 ⇒ شريحته تحت المخطط — ولا شيء منجز
        DXCHK['d-dent'] = (': فصل الأجهزة — 31 و41 مفقودان بلا جلسة، وجهاز جزئي سفلي واحد مخطّط على 31 · 36 · 41 بشريحته', "(function(){var m=function(n){return ((window.teethMap||{})[String(n)]||{}).WHOLE==='extracted'};var s=(window.sessions||[]).filter(function(x){return x.arch==='L'&&x.unit_teeth});return m(31)&&m(41)&&s.length===1&&s[0].status==='planned'&&String(s[0].unit_teeth)==='31,36,41'&&!(window.sessions||[]).some(function(x){return String(x.tooth_num)==='31'||String(x.tooth_num)==='41'})&&!document.querySelector('.modal-overlay.open')&&!!document.querySelector('#dentureBanner .dent-chip')})()")
        # فصلا الجسر والزرع (28/12/2026): 22 مفقود موثَّق وجسر مخطّط 21–22–23 بسطرٍ واحد · 13 مفقود موثَّق وزرعة مخطّطة وتبويب «الزرع» ظاهر — ولا شيء منجز
        DXCHK['d-fixed'] = (': فصل الجسر — 22 مفقود بلا جلسة، وجسر واحد مخطّط على 21 · 22 · 23 (دمية ودعامتان) بلا حرف بديل', "(function(){var tm=window.teethMap||{};var s=(window.sessions||[]).filter(function(x){return /(^|,)22(,|$)/.test(String(x.tooth_num||''))});return (tm['22']||{}).WHOLE==='extracted'&&(tm['22']||{}).PONTIC==='bridge'&&(tm['21']||{}).WHOLE==='bridge'&&(tm['23']||{}).WHOLE==='bridge'&&s.length===1&&s[0].status==='planned'&&String(s[0].tooth_num).split(',').sort().join(',')==='21,22,23'&&!s[0].plan_option&&!document.querySelector('.modal-overlay.open')})()")
        DXCHK['d-impl'] = (': فصل الزرع — زرعة واحدة مخطّطة على 13 بلا جلسة قلع، وتبويب «الزرع» ظاهر، وسجل الزرعة مغلق', "(function(){var tm=window.teethMap||{};var s=(window.sessions||[]).filter(function(x){return String(x.tooth_num)==='13'});var b=document.getElementById('tabBtnImplant');return (tm['13']||{}).WHOLE==='implant'&&((tm['13']||{}).__status||{}).WHOLE==='planned'&&s.length===1&&s[0].status==='planned'&&!s[0].plan_option&&!!b&&b.style.display!=='none'&&!document.querySelector('.modal-overlay.open')})()")
        # فصل التقويم (28/12/2026): ملفٌّ مفتوح «قيد الدراسة» بتبويباته، ولا نافذة بقيت مفتوحة (الزيارة فُتحت ولم تُحفظ)
        DXCHK['d-ortho'] = (': فصل التقويم — ملف التقويم مفتوح بتبويباته ولا نافذة مفتوحة', "(function(){var t=document.getElementById('orthSubtabs');return !!t&&t.style.display!=='none'&&!document.querySelector('.modal-overlay.open')})()")
        # فصل الوثائق (28/12/2026): النافذتان فُتحتا بخطوتيهما ثم أُغلقتا، ولا روشتة ولا ملف حُفظ
        DXCHK['d-docs'] = (': فصل الوثائق — لا نافذة مفتوحة، ولا روشتة ولا تعليمات ولا ملف محفوظ', "(function(){return !document.querySelector('.modal-overlay.open') && !document.querySelector('#rxList [onclick^=printPrescription], #postopList [onclick^=printPostOp], #pfFilesGrid [onclick^=pfOpenFile]')})()")
        # فصل المتابعة (طلب المالك 31/12/2026): على بطاقةٍ جديدة يسجّل معالجة 47 اللبية أولاً (21 خطوة)، وبعد فصل اللبية يكمل عليها (16) —
        # زيارةٌ تمّت بخطوتها وزيارةٌ تالية مخطّطة مربوطة بموعد البطاقة القادم، كلتاهما بلا تكلفة، والعلاج «قيد الإنجاز»
        FUCHK = "(function(){var S=window.sessions||[],b=S.filter(function(s){return String(s.tooth_num)==='47'&&!s.parent_id})[0];if(!b)return false;var k=S.filter(function(s){return s.parent_id===b.id}),d=k.filter(function(s){return (s.status||'completed')==='completed'}),p=k.filter(function(s){return s.status==='planned'});return b.followup_state==='open'&&d.length===1&&p.length===1&&p[0].appointment_id==='demo-a1'&&!(Number(d[0].cost)||0)&&!(Number(p[0].cost)||0)&&!document.querySelector('.modal-overlay.open')})()"
        CH = {'d-sess': 14, 'd-fill': 8, 'd-endo': 10, 'd-fu': 21, 'd-dx': 13, 'd-dxroot': 14, 'd-cond': 14, 'd-plan': 16, 'd-perio': 8, 'd-lab': 19, 'd-fixed': 10, 'd-impl': 13, 'd-dent': 13, 'd-ortho': 18, 'd-face': 5, 'd-docs': 13, 'd-pay': 7, 'd-appt': 12, 'd-card': 7}
        for nm, w, h, sc in (sizes if PART != 2 else []):
            for k, n in CH.items():
                if k in DXCHK and nm == 'موبايل': continue   # على الموبايل تُمشى ضمن «الفصول التسعة عشر متتالية» وتُفحص نتيجتُها هناك
                def begin(p, k=k):
                    p.wait_for_selector('.sdt-pick:not([hidden]) .sdt-ch', timeout=30000)
                    p.click('.sdt-ch[data-k="%s"]' % k)
                fin = lambda p, t: p.evaluate("!document.querySelector('.sdt-cend').hidden")
                p, T, E, A = walk(b, nm + '/فصل ' + k, 'patient-profile.html?id=demo&tour=detail&from=P1', w, h, sc, until=fin, maxn=40, begin=begin)
                ok(nm + ': فصل %s يصل إلى ختامه بـ%d خطوة متتالية' % (k, n), len(T) == n and len(set(T)) == len(T) and fin(p, ''), T)
                if k == 'd-fill':
                    ok(nm + ': الحشوة حُفظت سطراً واحداً على ثلاثة أسطح', p.evaluate("(window.sessions||[]).some(function(s){return String(s.tooth_num)==='46' && /^[MODBLV]{3}$/.test(s.surface||'') && s.surface.indexOf('M')>-1 && s.surface.indexOf('D')>-1})"))
                if k == 'd-endo':
                    ok(nm + ': المعالجة اللبية حُفظت على كل الجذور', p.evaluate("(window.sessions||[]).some(function(s){return String(s.tooth_num)==='47' && /R1/.test(s.surface||'') && /R2/.test(s.surface||'')})"))
                    ok(nm + ': بطاقة الأقنية فُتحت للسن 47 بخطوتها ثم أُغلقت عند الختام، ولا بطاقة حُفظت', '«📏 أطوال الأقنية»' in T and 'بطاقة أقنية السن' in T and p.evaluate("!document.querySelector('.modal-overlay.open') && /47/.test((document.getElementById('cnTitle')||{}).textContent||'')"), T)
                if k == 'd-appt':   # تبويب «المواعيد» (1/1/2027): شرحٌ على سجلّ البطاقة — لا موعد يُضاف ولا يُغيَّر ولا نافذة تبقى
                    ok(nm + ': فصل المواعيد يمرّ على تبويب «المواعيد» بسجلّه، ولا يغيّر موعداً ولا يترك نافذة', all(x in T for x in ('تبويب «المواعيد»', 'الموعد القادم', 'الفلاتر ونسبة الحضور', 'موعدٌ حضره', 'موعدٌ فاته', 'يومَ الموعد')) and p.evaluate("(function(){var A=window.allAppointmentsForTl||[];var g=function(id){return A.filter(function(a){return a.id===id})[0]||{}};return A.length===4&&g('demo-a1').status==='confirmed'&&!g('demo-a1').arrived_at&&g('demo-a4').status==='no_show'&&!document.querySelector('.modal-overlay.open')&&/67%/.test((document.getElementById('apptsChips')||{}).textContent||'')})()"), T)
                if k == 'd-perio':   # فحص اللثة (1/1/2027): فحصٌ واحد فارغ بالذاكرة، بلا قيمة ولا حفظ ولا نافذة
                    ok(nm + ': فصل فحص اللثة يفتح فحصاً واحداً فارغاً ويشرح المخطط — لا قيمة كُتبت ولا نافذة بقيت', p.evaluate("(function(){return (window.perioExams||[]).length===1 && window.perioDirty===false && document.getElementById('perioNewModal').style.display==='none' && document.getElementById('perioBody').style.display==='block' && ![].some.call(document.querySelectorAll('#perioUpper input, #perioLower input'),function(i){return i.value!==''}) && (window.sessions||[]).length===3})()") and 'ملخّص الفحص' in T, T)
                if k == 'd-card':   # الملف والسجل (1/1/2027): شرحٌ فقط
                    ok(nm + ': فصل الملف والسجل لا يفتح نافذة ولا يكتب شيئاً وينتهي على «كل الأحداث»', p.evaluate("!document.querySelector('.modal-overlay.open') && document.getElementById('famLinkModal').style.display==='none' && (window.sessions||[]).length===3 && window.__demoTouched!==true && document.getElementById('tab-timeline').classList.contains('active')") and 'العائلة' in T, T)
                if k == 'd-fu':
                    ok(nm + ': فصل المتابعة — زيارةٌ تمّت وزيارةٌ تالية مربوطة بموعد البطاقة على معالجة 47، بلا تكلفة ولا نافذة مفتوحة', p.evaluate(FUCHK) and 'الربط بالموعد' in T and 'الزيارة القادمة؟' in T, T)
                if k == 'd-sess':
                    ok(nm + ': خطوة «أزرار سطر الجلسة» على أزرار سطرٍ ظاهر ونافذة التعديل لم تُفتح', 'أزرار سطر الجلسة' in T and p.evaluate("!document.querySelector('.modal-overlay.open')"), T)
                if k in DXCHK:
                    ok(nm + DXCHK[k][0], p.evaluate(DXCHK[k][1]))
                if k == 'd-pay':
                    ok(nm + ': فصل الدفعات لا يسجّل دفعة', p.evaluate("!document.querySelector('.modal-overlay.open')"))
                    ok(nm + ': نافذة التسوية فُتحت بخطوتها ثم أُغلقت بلا تسويةٍ محفوظة', 'الجلسة، ومَن يتحمّل الخصم' in T and p.evaluate("!(window.adjustments||[]).length"), T)
                p.context.close()
    if not SELF and PART != 1:   # ── النصفُ الثاني يبدأ هنا
        # خريطة الوجه بعيادةٍ فعّلت الميزة (28/12/2026): الفصل يمشي على التبويب نفسه — بمنتجٍ 8 خطوات وبلا منتجٍ 5 — ولا نقطة تُضاف ولا جلسة تُحفظ
        _tx0 = TABLES['treatments']
        TABLES['clinic_settings'] = [{'owner_id': UID, 'facial_enabled': True}]
        def begin(p):
            p.wait_for_selector('.sdt-pick:not([hidden]) .sdt-ch', timeout=30000); p.click('.sdt-ch[data-k="d-face"]')
        fin = lambda p, t: p.evaluate("!document.querySelector('.sdt-cend').hidden")
        p, T, E, A = walk(b, 'لابتوب/فصل d-face (مفعّلة بلا منتج)', 'patient-profile.html?id=demo&tour=detail&from=P1', 1366, 768, 1, until=fin, maxn=40, begin=begin)
        ok('خريطة الوجه مفعّلة بلا علاجات تجميل: الفصل يفتح التبويب ويدلّ على قائمة العلاجات (5)', len(T) == 5 and len(set(T)) == len(T) and fin(p, '') and 'علاجات التجميل أولاً' in T and 'ميزةٌ تفعّلها العيادة' not in T, T)
        p.context.close()
        TABLES['treatments'] = _tx0 + [{'id': 'face1', 'doctor_id': UID, 'name': 'بوتوكس', 'treatment_key': 'custom_face1', 'category': 'facial', 'fill': '#7c3aed', 'face_unit': 'u', 'face_per_unit': True, 'price': 5000, 'is_active': True, 'target_part': 'face'}]
        for nm, w, h, sc in sizes:
            p, T, E, A = walk(b, nm + '/فصل d-face (مفعّلة بمنتج)', 'patient-profile.html?id=demo&tour=detail&from=P1', w, h, sc, until=fin, maxn=40, begin=begin)
            ok(nm + ': خريطة الوجه مفعّلة بمنتج — الفصل يمشي على التبويب بـ8 خطوات', len(T) == 8 and len(set(T)) == len(T) and fin(p, '') and 'نقاط الحقن' in T and '«💾 حفظ الجلسة»' in T and 'ميزةٌ تفعّلها العيادة' not in T, T)
            ok(nm + ': فصل خريطة الوجه لا يضيف نقطة ولا يحفظ جلسة ولا يترك نافذة', p.evaluate("(window.FACE && FACE.pts || []).length === 0 && (window.sessions || []).length === 3 && !document.querySelector('.modal-overlay.open')"))
            ok(nm + ': لا أخطاء JS بفصل خريطة الوجه', not E, E[:2])
            p.context.close()
        TABLES['treatments'] = _tx0; TABLES.pop('clinic_settings', None)
        SLOW_TOOTH = "addEventListener('load',()=>{const o=window.openToothModal;window.openToothModal=function(){const a=arguments,t=this;return new Promise(r=>setTimeout(()=>r(o.apply(t,a)),3000))}})"
        for k, n in (('d-sess', 14), ('d-fill', 8), ('d-endo', 10)):
            def begin(p, k=k):
                p.wait_for_selector('.sdt-pick:not([hidden]) .sdt-ch', timeout=30000); p.click('.sdt-ch[data-k="%s"]' % k)
            fin = lambda p, t: p.evaluate("!document.querySelector('.sdt-cend').hidden")
            p, T, E, A = walk(b, 'موبايل/نافذة سنٍّ بطيئة ' + k, 'patient-profile.html?id=demo&tour=detail', 390, 844, 2, until=fin, maxn=45, begin=begin, init=SLOW_TOOTH)
            ok('موبايل: نافذة سنٍّ بطيئة — فصل %s يصل إلى ختامه بلا رجوعٍ ولا تكرار (%d)' % (k, n), len(T) == n and len(set(T)) == len(T) and fin(p, ''), T)
            p.context.close()
        # ومضةُ CI (1/4335): بعد الحفظ تغيّر ارتفاعُ ما فوق المخطط وبطاقةُ الختام ظاهرة ⇒ السنُّ انزاح خارج الشاشة والإطارُ تبعه.
        # المحاكاة: 450 بكسل تُدرج فوق المخطط بعد ظهور الختام بربع ثانية — الجولة تعيد السنَّ إلى الشاشة
        SHIFT = """setInterval(()=>{const t=document.querySelector('.sdt-ttl');if(!window.__shifted&&t&&t.textContent==='الأسطح في المخطط'&&document.querySelector('.sdt-card.on')){window.__shifted=1;setTimeout(()=>{const j=document.getElementById('jawWrap');const d=document.createElement('div');d.style.height='450px';j.parentNode.insertBefore(d,j)},250)}},50)"""
        def begin(p):
            p.wait_for_selector('.sdt-pick:not([hidden]) .sdt-ch', timeout=30000); p.click('.sdt-ch[data-k="d-fill"]')
        shifted = {}
        def fin_shift(p, t):
            if t != 'الأسطح في المخطط': return False
            p.wait_for_timeout(1500); shifted['ok'] = p.evaluate("window.__shifted===1"); return False
        p, T, E, A = walk(b, 'لابتوب/انزياحٌ فوق المخطط بعد الختام', 'patient-profile.html?id=demo&tour=detail', 1366, 768, 1, until=fin_shift, maxn=12, begin=begin, init=SHIFT)
        ok('لابتوب: ما فوق المخطط تغيّر بعد بطاقة الختام ⇒ السنُّ يعود إلى الشاشة والفصل يصل إلى ختامه (الفحوصُ لكل خطوةٍ أعلاه)', shifted.get('ok') and len(T) == 8, (shifted, T))
        p.context.close()
        # ومضةُ CI على main (5/12، 1/3934 — «عند الذروة وفي الجلسات»، الموبايل): بعد الحفظ رُسم المخطط متأخراً، فعُرضت بطاقةُ الختام
        # في الوسط بانتظاره؛ ولما ظهر السنُّ كان فوق الشاشة والإطارُ رُسم عليه هناك (ارتفاعه صفر) بلا تمرير.
        # المحاكاة: بعد «حفظ كجلسة» المخططُ مخفيٌّ 3 ث والصفحةُ ممرَّرةٌ إلى أسفلها — الختامُ في الوسط ثم يُمرَّر السنُّ إلى الشاشة
        LATE = """setInterval(()=>{const t=document.querySelector('.sdt-ttl');const m=document.getElementById('toothModal');const o=!!(m&&(m.classList.contains('open')||m.classList.contains('show')));
if(!window.__late&&t&&t.textContent==='«حفظ كجلسة»'&&window.__wasOpen&&!o){window.__late=1;const j=document.getElementById('jawWrap');j.style.visibility='hidden';
scrollTo(0,document.documentElement.scrollHeight);setTimeout(()=>{j.style.visibility='';window.__late=2},3000)}window.__wasOpen=o;
if(window.__late===1&&t&&t.textContent==='الأسطح في المخطط'&&document.querySelector('.sdt-card.on')){if(document.querySelector('.sdt-spot').classList.contains('on'))window.__spotHidden=1;else if(document.querySelector('.sdt-card').classList.contains('center'))window.__sawCenter=1}},20)"""
        for nm, w, h, sc in sizes:
            def begin(p):
                p.wait_for_selector('.sdt-pick:not([hidden]) .sdt-ch', timeout=30000); p.click('.sdt-ch[data-k="d-fill"]')
            late = {}
            def fin_late(p, t):
                if p.evaluate("document.querySelector('.sdt-cend').hidden"): return False
                p.wait_for_function("window.__late===2", timeout=20000)
                late['center'] = p.evaluate("[window.__sawCenter===1, window.__spotHidden===1]")
                p.wait_for_timeout(900); g = p.evaluate(GEO)
                for _ in range(20):   # نبضةُ الجولة (300 م.ث) تلحق بالسن — مشغّلٌ بطيء يحتاج أكثر؛ خطأٌ حقيقي يبقى أحمر بعدها
                    if g['on'] and not g['cov']: break
                    p.wait_for_timeout(150); g = p.evaluate(GEO)
                late['g'] = g; late['cov'] = p.evaluate('window.__cov||""'); return True
            p, T, E, A = walk(b, nm + '/مخططٌ يُرسم متأخراً بعد الحفظ', 'patient-profile.html?id=demo&tour=detail', w, h, sc, until=fin_late, maxn=12, begin=begin, init=LATE)
            g = late.get('g') or {}
            ok(nm + ': المخططُ يُرسم متأخراً بعد الحفظ ⇒ بطاقةُ الختام في الوسط بلا إطارٍ على سنٍّ مخفي', late.get('center') == [True, False], late.get('center'))
            ok(nm + ': … ولما يظهر السنُّ خارج الشاشة يُمرَّر إليه والإطارُ عليه ظاهراً غير مغطّى', len(T) == 8 and g.get('on') and not g.get('cov') and g['s'][0] >= 0 and g['s'][1] <= g['vh'] and g['s'][1] - g['s'][0] > 20, (T[-1:], g.get('s'), late.get('cov')))
            p.context.close()
        def begin(p):   # بلاغ المالك: بعد فصلَي الحشوة والمعالجة كان المخطط ممرَّراً إلى 46/47 فيبقى السن 27 خارج الشاشة
            p.wait_for_selector('.sdt-pick:not([hidden]) .sdt-ch', timeout=30000)
            p.evaluate("document.querySelector('[data-occ-cell=\"46\"]').scrollIntoView({inline:'center',block:'nearest'})")
            p.click('.sdt-ch[data-k="d-lab"]')
        fin = lambda p, t: p.evaluate("!document.querySelector('.sdt-cend').hidden")
        p, T, E, A = walk(b, 'موبايل/المخبر بعد تمرير المخطط', 'patient-profile.html?id=demo&tour=detail', 390, 844, 2, until=fin, maxn=40, begin=begin)
        ok('موبايل: فصل المخبر والمخطط ممرَّرٌ بعيداً عن 27 — السن يُعرض ويصل الفصل إلى ختامه، والطلب محفوظ بمخبر', fin(p, '') and len(T) == 19 and p.evaluate("document.querySelectorAll('#labOrdersContent .sy-act-primary, #labOrdersContent .sy-acts').length") > 0, T)
        p.context.close()
        def begin(p):
            p.wait_for_selector('.sdt-pick:not([hidden]) .sdt-ch', timeout=30000); p.click('.sdt-ch[data-k="d-sess"]')
        def ahead(p, t):
            if t == 'مداخل أخرى' and not getattr(p, '_tapped', False):
                p._tapped = True; p.evaluate("document.querySelector('#nseGrid [onclick=\"nsePick(15)\"]').click()")
            return t == 'الأسطح'
        p, T, E, A = walk(b, 'موبايل/الطبيب يسبق الجولة', 'patient-profile.html?id=demo&tour=detail', 390, 844, 2, until=ahead, maxn=30, begin=begin, init=SLOW_TOOTH)
        ok('الطبيب يسبق الجولة (نقر السن بنفسه على نافذةٍ بطيئة): الفصل يلحق به ولا يعود إلى أوله', T and T[-1] == 'الأسطح' and T.count('كيف تُسجَّل جلسة؟') == 1, T)
        p.context.close()
        # الفصول التسعة عشر متتاليةً على بطاقةٍ واحدة («الفصل التالي»): ما تكتبه فصولُ التشخيص لا يكسر ما بعدها
        SEEN = []
        def begin(p):
            p.wait_for_selector('.sdt-pick:not([hidden]) .sdt-ch', timeout=30000)
            p.click('.sdt-ch[data-k="d-sess"]')
        def nxt(p, t):
            if not p.evaluate("!document.querySelector('.sdt-cend').hidden"): return False
            SEEN.append(p.evaluate("document.querySelector('.sdt-chap').textContent"))
            if p.evaluate("document.querySelector('.sdt-nchap').hidden"): return True
            p.click('.sdt-nchap'); p.wait_for_timeout(1500); return False
        for nm, w, h, sc in sizes[1:]:   # الموبايل وحده: المخططُ يُمرَّر والبطاقةُ ورقة — اللابتوب يمشي كلَّ فصلٍ منفرداً أعلاه
            del SEEN[:]
            p, T, E, A = walk(b, nm + '/الفصول التسعة عشر متتالية', 'patient-profile.html?id=demo&tour=detail&from=P1', w, h, sc, until=nxt, maxn=270, begin=begin)
            ok(nm + ': الفصول التسعة عشر متتاليةً تصل كلُّها إلى ختامها بترتيبها', [x.split('. ')[0] for x in SEEN] == [str(i) for i in range(1, 20)] and len(T) == 212, (SEEN, len(T)))   # 230 خطوة بالفصول التسعة عشر (فصل المتابعة بعد اللبية 16: معالجة 47 مسجَّلة · المواعيد 12 · فحص اللثة 8 · الملف والسجل 7) − 18 (أولُ كل فصلٍ تالٍ يُعرض أثناء انتظار «الفصل التالي»)
            for k in DXCHK: ok(nm + ' (متتالية)' + DXCHK[k][0], p.evaluate(DXCHK[k][1]))
            ok(nm + ' (متتالية): فصل المتابعة أكمل على معالجة 47 من فصل اللبية — زيارةٌ تمّت وزيارةٌ تالية مربوطة بالموعد، وبقيتا بعد الفصول التالية', p.evaluate(FUCHK.replace("&&!document.querySelector('.modal-overlay.open')", '')) and T.count('«＋ متابعة»') == 1 and 'أولاً: علاجٌ على زيارات' not in T, T.count('«＋ متابعة»'))
            ok(nm + ': بعد فصول التشخيص طلبُ المخبر محفوظ، ولا علاجَ منجزٌ من فصول التشخيص (رصيدُ فصل الدفعات كما هو)', p.evaluate("document.querySelectorAll('#labOrdersContent .sy-act-primary, #labOrdersContent .sy-acts').length") > 0 and p.evaluate("(sessions||[]).filter(function(s){return ['45','37','44','34'].indexOf(String(s.tooth_num))>-1}).every(function(s){return s.status==='planned'})"))
            p.context.close()
        for k, n in (('d-dx', 13),):   # النصوصُ الإنجليزية كلُّها يفحصها prove-tour؛ هنا العرضُ من اليسار بلا حرفٍ عربي
            def begin(p, k=k):
                p.wait_for_selector('.sdt-pick:not([hidden]) .sdt-ch', timeout=30000); p.click('.sdt-ch[data-k="%s"]' % k)
            fin = lambda p, t: p.evaluate("!document.querySelector('.sdt-cend').hidden")
            p, T, E, A = walk(b, 'English/فصل ' + k, 'patient-profile.html?id=demo&tour=detail', 1366, 768, 1, until=fin, maxn=40, begin=begin, lang='en')
            ok('English: فصل %s يكتمل بالإنجليزية (%d خطوة)' % (k, n), len(T) == n and fin(p, ''), T)
            p.context.close()
        # إعادة فصل التشخيص من القائمة (28/12/2026): البطاقة كُتب عليها ⇒ بطاقةٌ جديدة، فيكتمل مرتين وكلتاهما على سنِّه الأول، ومرةً واحدة مسجّل
        # (اختيارُ سنٍّ فارغٍ آخر حين يُعاد على البطاقة نفسها يحرسه prove-tour بطفرة)
        RERUN = {'d-dx': ('45', '45', "dxOf(45,'O').some(function(p){return p.key==='cond-caries'}) && !Object.keys(teethMap['24']||{}).length"),
                 'd-dxroot': ('37', '37', "(function(){var m=teethMap['37']||{},k=Object.keys(m).filter(function(x){return /^(R[123])+$/.test(x)&&m[x]&&m[x].indexOf('cond-')!==0})[0];return !!k&&dxOf(37,k).map(function(p){return p.key}).indexOf('cond-abscess')>-1&&!Object.keys(teethMap['17']||{}).length})()")}
        for k, (t1, t2, js) in RERUN.items():
            runs = [0]
            def begin(p, k=k):
                p.wait_for_selector('.sdt-pick:not([hidden]) .sdt-ch', timeout=30000); p.click('.sdt-ch[data-k="%s"]' % k)
            def twice(p, t, k=k):
                if not p.evaluate("!document.querySelector('.sdt-cend').hidden"): return False
                runs[0] += 1
                if runs[0] >= 2: return True
                p.click('.sdt-all'); p.wait_for_timeout(1200); p.click('.sdt-ch[data-k="%s"]' % k); p.wait_for_timeout(1500); p.wait_for_selector('.sdt-card.on', timeout=30000); return False
            p, T, E, A = walk(b, 'إعادة ' + k, 'patient-profile.html?id=demo&tour=detail', 1366, 768, 1, until=twice, maxn=45, begin=begin)
            ok('إعادة فصل %s من القائمة: يكتمل مرتين، والثانية على بطاقةٍ جديدة وسنُّها %s' % (k, t2), runs[0] == 2 and p.evaluate(js) and (t2 in p.evaluate("document.querySelector('.sdt-body').innerText") or k == 'd-dxroot' or k == 'd-cond'), (runs[0], T[-4:]))
            p.context.close()
        # بلاغ المالك 28/12/2026: «بس اضغط نفّذ عنّي بالضغطة الخامسة بيرجع يعيد من الأول» — البطاقة التجريبية جُرّبت عليها زرعاتٌ وقلعٌ قبل الجولة (15 مزروعة…)
        DIRTY = '''async () => { const imp=[15,13,24,26,43,33,36,46,14], ext=[17,16,12,23,25,27,28,48,47,45,44,42,41,31,32,34,35,37,38];
          const mk=(n,k)=>({patient_id:'demo',doctor_id:'*',tooth_num:n,surface:'WHOLE',treatment_key:k,status:'completed'});
          await window.sb.from('teeth_status').delete().eq('patient_id','demo'); await window.sb.from('teeth_status').insert(imp.map(n=>mk(n,'implant')).concat(ext.map(n=>mk(n,'extracted')))); await loadAll(); }'''
        for k, n in (('d-sess', 14), ('d-fill', 8), ('d-lab', 19)):
            clean = []
            def begin(p, k=k):
                p.wait_for_selector('.sdt-pick:not([hidden]) .sdt-ch', timeout=30000); p.wait_for_timeout(2500)
                clean.append(p.evaluate('window.__demoTouched')); p.evaluate(DIRTY); p.wait_for_timeout(500)
                clean.append(p.evaluate("(teethMap['15']||{}).WHOLE")); p.click('.sdt-ch[data-k="%s"]' % k)
            fin = lambda p, t: p.evaluate("!document.querySelector('.sdt-cend').hidden")
            p, T, E, A = walk(b, 'بطاقة مستعملة/فصل ' + k, 'patient-profile.html?id=demo&tour=detail&from=P1', 1366, 768, 1, until=fin, maxn=40, begin=begin)
            ok('فصل %s على بطاقةٍ تجريبية معبّأة قبل الجولة: بطاقةٌ جديدة ويكتمل بـ%d خطوة بلا رجوعٍ إلى أوله' % (k, n), clean == [False, 'implant'] and len(T) == n and len(set(T)) == n and fin(p, '') and p.evaluate("(teethMap['15']||{}).WHOLE || ''") != 'implant', (clean, len(T), T))
            ok('… والعنوان نُظِّف: تحديثُ الصفحة يعيد قائمة الفصول لا الفصل، و«ارجع لبطاقة المريض» باقٍ', p.url.endswith('patient-profile.html?id=demo&tour=detail&from=P1'), p.url)
            p.context.close()
        # علاجُ الفصل ليس في قائمة العيادة: يعود مرةً واحدة ثم يتوقّف ويقول ذلك — لا يدور
        _tx1 = TABLES['treatments']; TABLES['treatments'] = [t for t in _tx1 if t.get('category') != 'restorative']
        def begin(p):
            p.wait_for_selector('.sdt-pick:not([hidden]) .sdt-ch', timeout=30000); p.click('.sdt-ch[data-k="d-sess"]')
        p, T, E, A = walk(b, 'قائمة بلا ترميمي/فصل d-sess', 'patient-profile.html?id=demo&tour=detail', 1366, 768, 1, until=lambda p, t: p.evaluate("!document.querySelector('.sdt-pick').hidden"), maxn=30, begin=begin)
        ok('لا علاجَ ترميمياً بقائمة العيادة: الفصل يتوقّف بعد رجوعٍ واحد ويعيد قائمة الفصول', T.count('كيف تُسجَّل جلسة؟') == 2 and p.evaluate("!document.querySelector('.sdt-pick').hidden && !document.querySelector('.modal-overlay.open')"), T)
        p.context.close(); TABLES['treatments'] = _tx1
        ctx = b.new_context(viewport={'width': 1366, 'height': 768}, service_workers='block'); ctx.route('**/*', route)
        ctx.add_init_script('(()=>{try{if(!sessionStorage.getItem("o")){sessionStorage.setItem("o",1);localStorage.setItem("sydent.tour.v1.d-lab","{\\"done\\":true}");localStorage.setItem("sydent.tour.v1.d-pay","{\\"at\\":3}")}localStorage.setItem("sydent.auth",%s);localStorage.setItem("sydent.lang","ar")}catch(e){}})()' % json.dumps(json.dumps(SESSION)))
        q = ctx.new_page(); q.goto('http://127.0.0.1:%d/patient-profile.html?id=P1' % PORT); q.wait_for_selector('.sd-tour-detail', timeout=30000)
        q.click('.sd-tour-detail'); q.wait_for_selector('.sdt-pick:not([hidden]) .sdt-ch', timeout=30000)
        ok('بطاقة حقيقية: «🧭 جولة مفصّلة» يفتح البطاقة التجريبية بقائمة الفصول التسعة عشر', '/patient-profile.html?id=demo&tour=detail&from=P1' in q.url and q.evaluate("document.querySelectorAll('.sdt-ch').length") == 19, q.url)
        ok('تقدّمٌ محفوظ قبل التحديث يبقى على فصله (بالمفتاح لا بالرقم): «المخبر» صار العاشر وما زال «✓ تمّ»', q.evaluate("(function(){var b=document.querySelector('.sdt-ch[data-k=\"d-lab\"]');return !!b&&b.classList.contains('done')&&/^10\\./.test(b.querySelector('b').textContent)})()") and q.evaluate("localStorage.getItem('sydent.tour.v1.d-pay')") == '{"at":3}')
        q.click('.sdt-ch[data-k="d-pay"]'); q.wait_for_timeout(1800); q.click('.sdt-next'); q.wait_for_timeout(1500); q.click('.sdt-next'); q.wait_for_timeout(1800); q.click('.sdt-x'); q.wait_for_timeout(700)
        ok('إغلاق الفصل (✕) يعيد إلى قائمة الفصول ويغلق نوافذه، و«ارجع لبطاقة المريض» فيها', q.evaluate("!document.querySelector('.sdt-pick').hidden && !document.querySelector('.sdt-pick-f').hidden && !document.querySelector('.modal-overlay.open') && !document.querySelector('.sdt-card.on')"))
        q.click('.sdt-ch[data-k="d-appt"]'); q.wait_for_timeout(1500)
        for i in range(16):   # فصل المواعيد 12 خطوة (كان 5 قبل خطوات تبويب «المواعيد»)
            if q.evaluate("!document.querySelector('.sdt-cend').hidden"): break
            q.click('.sdt-next'); q.wait_for_timeout(1300)
        q.click('.sdt-back'); q.wait_for_timeout(2500)
        ok('«ارجع لبطاقة المريض» يعيد إلى البطاقة الحقيقية، والفصل يُختم «تمّ»', q.url.endswith('patient-profile.html?id=P1') and q.evaluate("localStorage.getItem('sydent.tour.v1.d-appt')") == '{"done":true}', q.url)
        ctx.close()
        for nm, w, h, sc in sizes:
            ctx = b.new_context(viewport={'width': w, 'height': h}, device_scale_factor=sc, service_workers='block'); ctx.route('**/*', route)
            ctx.add_init_script('(()=>{try{if(!sessionStorage.getItem("i")){sessionStorage.setItem("i",1);localStorage.setItem("sydent.auth",%s);localStorage.setItem("sydent.lang","ar")}}catch(e){}})()' % json.dumps(json.dumps(SESSION)))
            q = ctx.new_page(); perr = []; q.on('pageerror', lambda e: perr.append(str(e)))
            q.goto('http://127.0.0.1:%d/patients.html' % PORT); q.wait_for_selector('tr[data-patient-id]', timeout=30000); q.wait_for_timeout(600)
            g = q.evaluate("(()=>{const r=[...document.querySelectorAll('#tableBody tr')];const d=r[0];return {first:!!(d&&d.hasAttribute('data-demo-row')),n:r.filter(x=>x.hasAttribute('data-demo-row')).length,badge:document.getElementById('countBadge').textContent,seq:d?d.querySelector('.seq-badge').textContent:'',vis:d?d.getBoundingClientRect().height>0:false,sx:document.documentElement.scrollWidth<=innerWidth+1}})()")
            ok(nm + ': صفحة المرضى — البطاقة التجريبية أول سطر مع وجود مرضى', g['first'] and g['n'] == 1 and g['vis'], g)
            ok(nm + ': صفحة المرضى — بلا رقم ولا تُعدّ في «N مريض»', g['seq'] == '🧪' and g['badge'].strip().startswith('1 '), g)
            ok(nm + ': صفحة المرضى — لا تمرير أفقي', g['sx'], g)
            q.fill('#searchInput', 'سامر'); q.wait_for_timeout(500)
            ok(nm + ': صفحة المرضى — تختفي أثناء البحث', q.evaluate("!document.querySelector('#tableBody tr[data-demo-row]')"))
            q.fill('#searchInput', ''); q.dispatch_event('#searchInput', 'input'); q.wait_for_timeout(500)
            del WRITES[:]
            q.click('#tableBody tr[data-demo-row] .sy-act-danger'); q.wait_for_selector('[data-sy-act="ok"]', timeout=5000); q.click('[data-sy-act="ok"]'); q.wait_for_timeout(400)
            ok(nm + ': صفحة المرضى — «✕ حذف» يُحفظ على الحساب (clinic_settings.demo_patient_hidden_at)', any(w[0] == 'clinic_settings' and w[1] == 'PATCH' and 'demo_patient_hidden_at' in w[2] for w in WRITES), WRITES)
            q.reload(); q.wait_for_selector('tr[data-patient-id]', timeout=30000); q.wait_for_timeout(600)
            ok(nm + ': صفحة المرضى — «✕ حذف» يزيلها ولا تعود بعد التحديث', q.evaluate("!document.querySelector('#tableBody tr[data-demo-row]')") and q.evaluate("localStorage.getItem('sydent.demoPatient.hidden.%s')" % UID) == '1')
            ok(nm + ': صفحة المرضى — صفرُ خطأ JS', not perr, perr[:2])
            ctx.close()
        # طلب المالك: الحذف نهائيّ للحساب — جهازٌ آخر (بلا علامةٍ محلية) لا يرى السطر · حذفٌ قديم محلّي يُنقل إلى الحساب · بلا العمود يبقى كما كان
        # بلاغ المالك (9 كانون الأول): العلامة المحلية باسم الحساب — حذفٌ بحسابٍ آخر على نفس المتصفح لا يخفيها ولا يُنقل
        def demo_dev(cs, local, tag):
            TABLES['clinic_settings'] = cs; del WRITES[:]
            keys = {True: ['sydent.demoPatient.hidden.' + UID], False: [], 'other': ['sydent.demoPatient.hidden.another-account-uid'], 'legacy': ['sydent.demoPatient.hidden']}[local]
            ctx = b.new_context(viewport={'width': 1366, 'height': 768}, service_workers='block'); ctx.route('**/*', route)
            ctx.add_init_script('(()=>{try{if(!sessionStorage.getItem("i")){sessionStorage.setItem("i",1);localStorage.setItem("sydent.auth",%s);localStorage.setItem("sydent.lang","ar");%s}}catch(e){}})()' % (json.dumps(json.dumps(SESSION)), ''.join('localStorage.setItem(%s,"1");' % json.dumps(k) for k in keys)))
            q = ctx.new_page(); perr = []; q.on('pageerror', lambda e: perr.append(str(e)))
            q.goto('http://127.0.0.1:%d/patients.html' % PORT); q.wait_for_selector('tr[data-patient-id]', timeout=30000); q.wait_for_timeout(2500)
            r = {'row': q.evaluate("!!document.querySelector('#tableBody tr[data-demo-row]')"), 'local': q.evaluate("localStorage.getItem('sydent.demoPatient.hidden.%s')" % UID), 'legacy': q.evaluate("localStorage.getItem('sydent.demoPatient.hidden')"),
                 'patch': any(w[0] == 'clinic_settings' and w[1] == 'PATCH' and 'demo_patient_hidden_at' in w[2] for w in WRITES)}
            ok(tag + ': صفرُ خطأ JS', not perr, perr[:2]); ctx.close(); return r
        r = demo_dev([{'owner_id': UID, 'demo_patient_hidden_at': '2026-11-19T20:00:00Z'}], False, 'جهازٌ آخر بعد الحذف')
        ok('صفحة المرضى — حُذفت على جهاز ⇒ لا تظهر على جهازٍ آخر (والعلامة المحلية تُضبط)', not r['row'] and r['local'] == '1' and not r['patch'], r)
        r = demo_dev([{'owner_id': UID, 'demo_patient_hidden_at': None}], True, 'حذفٌ محلي قديم')
        ok('صفحة المرضى — حذفٌ لهذا الحساب لم يصل للقاعدة ⇒ يُكمَل على الحساب', not r['row'] and r['patch'], r)
        r = demo_dev([{'owner_id': UID, 'demo_patient_hidden_at': None}], False, 'لم تُحذف')
        ok('صفحة المرضى — لم تُحذف ⇒ تظهر ولا كتابة', r['row'] and not r['patch'] and r['local'] is None, r)
        r = demo_dev([{'owner_id': UID, 'demo_patient_hidden_at': None}], 'other', 'حذفٌ بحسابٍ آخر على هذا المتصفح')
        ok('صفحة المرضى — حُذفت بحسابٍ آخر على نفس المتصفح ⇒ تظهر لهذا الحساب ولا يُكتب حذفٌ عليه', r['row'] and not r['patch'] and r['local'] is None, r)
        r = demo_dev([{'owner_id': UID, 'demo_patient_hidden_at': None}], 'legacy', 'علامةٌ عامة قديمة')
        ok('صفحة المرضى — العلامة العامة القديمة (لا يُعرف حسابها) لا تخفيها ولا تُنقل، وتُمسح', r['row'] and not r['patch'] and r['legacy'] is None, r)
        r = demo_dev([{'owner_id': UID}], False, 'العمود غائب')
        ok('صفحة المرضى — بلا العمود (الهجرة لم تُطبَّق) ⇒ السلوك المحلي كما كان', r['row'] and not r['patch'], r)
        TABLES.pop('clinic_settings', None)
        ctx = b.new_context(viewport={'width': 1366, 'height': 768}, service_workers='block'); ctx.route('**/*', route)
        ctx.add_init_script('(()=>{try{localStorage.setItem("sydent.auth",%s);localStorage.setItem("sydent.lang","ar")}catch(e){}})()' % json.dumps(json.dumps(SESSION)))
        q = ctx.new_page(); q.goto('http://127.0.0.1:%d/patient-profile.html?id=P1' % PORT); q.wait_for_timeout(7000)
        ok('متصفحٌ آلي (E2E) بلا طلبٍ صريح: لا بدء ذاتي يحجب النقرات', not q.evaluate("!!document.querySelector('.sdt-card.on')") and q.evaluate("!!document.querySelector('.sd-tour-btn')"))
        ctx.close()
        # بلاغ المالك (12 كانون الأول): جهازٌ مقفول على طبيبٍ غير المالك — البطاقة التجريبية لا تحسبه «غير نشط» ولا تقفل أزرار الحفظ
        TABLES['clinic_doctors'] = [{'id': 'D0', 'owner_id': UID, 'name': 'د. المالك', 'is_owner': True, 'is_active': True}, {'id': 'D1', 'owner_id': UID, 'name': 'د. موظف', 'is_owner': False, 'is_active': True}]
        TABLES['clinic_employees'] = [{'id': 'E0', 'owner_id': UID, 'name': 'د. المالك', 'role': 'owner', 'doctor_id': 'D0', 'pin_hash': None, 'is_active': True, 'has_system_access': True},
                                      {'id': 'E1', 'owner_id': UID, 'name': 'د. موظف', 'role': 'doctor', 'doctor_id': 'D1', 'pin_hash': None, 'is_active': True, 'has_system_access': True}]
        LOCKJS = "({inactive:!!(window.SyDentLock&&SyDentLock.isDoctorAccountInactive&&SyDentLock.isDoctorAccountInactive()),banner:!!document.getElementById('sdInactiveBanner'),locked:document.querySelectorAll('[data-doctor-inactive-disabled-by-lock]').length,lock:!!window.SyDentLock})"
        for emp, tag, want in (('E1', 'طبيبٌ نشط غير المالك', False), ('E9', 'موظفٌ معطَّل (غير موجود بالقائمة)', True)):
            ctx = b.new_context(viewport={'width': 1366, 'height': 768}, service_workers='block'); ctx.route('**/*', route)
            ctx.add_init_script('(()=>{try{localStorage.setItem("sydent.auth",%s);localStorage.setItem("sydent.lang","ar");localStorage.setItem("sydent.lock.role","doctor");localStorage.setItem("sydent.lock.employeeId",%s);localStorage.setItem("sydent.lock.doctorId","D1")}catch(e){}})()' % (json.dumps(json.dumps(SESSION)), json.dumps(emp)))
            q = ctx.new_page(); q.goto('http://127.0.0.1:%d/patient-profile.html?id=demo' % PORT); q.wait_for_selector('#demoBanner', timeout=30000); q.wait_for_timeout(5000)
            g = q.evaluate(LOCKJS)
            ok('البطاقة التجريبية بجهاز %s: «حسابك غير نشط» %s' % (tag, 'يظهر ويقفل' if want else 'لا يظهر ولا يقفل شيئاً'), g['lock'] and g['inactive'] == want and g['banner'] == want and (g['locked'] > 0) == want, g)
            ctx.close()
        TABLES.pop('clinic_doctors', None); TABLES.pop('clinic_employees', None)
        p, T, E, A = walk(b, 'English/البطاقة التجريبية', 'patient-profile.html?id=demo', 1366, 768, 1, lang='en', until=lambda p, t: t == 'The order in the «Labs» tab', maxn=45)
        ok('English: الفصل التفاعلي يكتمل بالإنجليزية', T and T[-1] == 'The order in the «Labs» tab', T[-3:])
        p.context.close()
        p, T, E, A = walk(b, 'بطاقة مريض حقيقي', 'patient-profile.html?id=P1', 1366, 768, 1)
        ok('بطاقة حقيقية: لا خطوة تفاعلية', A == 0)
        ok('بطاقة حقيقية: شرحُ المخبر بلا تنفيذ', 'إرسال عملٍ إلى المخبر' in T and 'ابدأ من السن' not in T, T)
        p.context.close()
    b.close()
httpd.shutdown()
if SELF:
    if FAILS: print('✅ مثبت الجولات --self-test: معرّفٌ مكسور ⇒ أحمر (%d فشل)' % len(FAILS)); sys.exit(0)
    print('❌ مثبت الجولات --self-test: معرّفٌ مكسور مرّ أخضر'); sys.exit(1)
if FAILS:
    for f in FAILS[:15]: print('✗', f)
    print('❌ مثبت الجولات: %d فشل من %d — أولها: %s' % (len(FAILS), N[0], FAILS[0][:220])); sys.exit(1)
print('✅ مثبت الجولات (متصفح حقيقي): %d توكيداً — اللوحة · البطاقة التجريبية تفاعلياً (ونافذة طلبٍ بطيئة) · الجولة المفصّلة بفصولها التسعة عشر · سطر البطاقة التجريبية بصفحة المرضى · بطاقة حقيقية · المخابر · المخزون · لابتوب وموبايل' % N[0])
