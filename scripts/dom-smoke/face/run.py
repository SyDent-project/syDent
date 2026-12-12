#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""M243 — خريطةُ الوجه (حقن التجميل) على الصفحات الحقيقية بمتصفحٍ حقيقي فوق قاعدةٍ بالذاكرة (عُدّة ../e2e/backend.py).
كلُّ سيناريو يفتح الصفحةَ التي يفتحها الطبيب، ينقر ما ينقره، ويتحقّق ممّا يراه وممّا كُتب للقاعدة:
  card   — بطاقة المريض والميزةُ مفعّلة: التبويب يظهر · منطقةٌ جاهزة + أزرارٌ سريعة + نقطةٌ حرة لمنتجين · «حفظ الجلسة» يقترح
           التكلفة (سعر الوحدة × المجموع) ويكتب جلسةً لكل منتج بنقاطه · الجلستان بقائمة التبويب وبجدول الجلسات بشريحة
           «💉 الوجه» التي تفتح خريطتَها للقراءة · الحذفُ من القائمة يحذف الجلسة · علاجاتُ الوجه لا تظهر بنافذة السن.
  off    — الميزةُ مطفأة: التبويب مخفيّ؛ وبجلسةٍ سابقة يظهر للقراءة وحدها (لا مواضعَ جاهزة ولا حفظ).
  nocol  — قبل الهجرة (العمودُ غائب): لا تبويب ولا خطأ.
  ro     — اشتراكٌ بوضع القراءة: الجلساتُ السابقة تُعرض وأدواتُ التسجيل مخفية.
  tx     — صفحة العلاجات: بلاطةُ «الوجه» وتصنيفُها مع التفعيل · إضافةُ علاج وجهٍ تكتب (فم كامل + وحدة + سعر للوحدة) ·
           والميزةُ مطفأة بلا علاج وجه ⇒ لا بلاطة.
  set    — الإعدادات: التفعيلُ يكتب العلم ويضيف العلاجات الجاهزة مرةً واحدة · الإطفاءُ لا يحذف شيئاً.
  phone  — 360px: لا تمريرَ أفقياً للصفحة والتبويبُ مفتوحٌ بمحرّر النقطة · أزرارُ الحذف داخل بطاقاتها · نافذةُ الحفظ داخل الشاشة.
  en     — الإنجليزية والوضع الداكن: لا نصَّ عربياً بواجهة التبويب خارج بيانات العيادة.
  k1     — الوجهُ الجديد: نقاطٌ بلا كتابة · الاسمُ فقاعةٌ بالمرور أو لحظةً بعد اللمس · الداكن · الطباعةُ على ورقٍ فاتح.
--self-test: كلُّ طفرةٍ (ملفٌ يُخدَّم معدَّلاً) يجب أن تُسقط سيناريوها."""
import os, sys, json, time, subprocess
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, '..', 'e2e'))
try:
    from playwright.sync_api import sync_playwright
except ImportError:
    print('⏭️  playwright غير مثبت — تخطّي مثبت خريطة الوجه على الصفحات الحقيقية'); sys.exit(0)
from backend import *
SELF = '--self-test' in sys.argv
PORT = 8860 + (1 if SELF else 0)
serve(PORT)
BASE = 'http://127.0.0.1:%d/' % PORT
FAILS, N = [], [0]
class Bite(Exception): pass
W = 6000 if SELF else 15000
CTXS = []
def ok(tag, c, info=''):
    N[0] += 1
    if not c:
        FAILS.append(tag + (' — ' + str(info)[:220] if info != '' else ''))
        if SELF: raise Bite(tag)

MUT = {}
def new_page(b, db, w=1366, h=768, theme='light', lang='ar'):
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
    return ctx, p, errs
def until(p, fn, ms=W):
    t = time.time() + ms / 1000.0
    while time.time() < t:
        try:
            if fn(): return True
        except Exception: pass
        p.wait_for_timeout(120)
    return False
def toasts_on(p):
    p.evaluate("(function(){window.__toasts=[];var o=window.showToast;window.showToast=function(m){window.__toasts.push(String(m));return o&&o.apply(this,arguments);};})()")

def face_rows():
    js = "const C=require(%s);process.stdout.write(JSON.stringify(C.missingTemplates([], '%s')))" % (json.dumps(os.path.join(ROOT, 'face-core.js')), UID)
    rows = json.loads(subprocess.check_output(['node', '-e', js]).decode())
    for i, r in enumerate(rows):
        r['id'] = 'f%d' % i; r['currency'] = 'USD'; r['is_active'] = True; r['price_overrides'] = {}
    rows[0]['price'] = 5; rows[1]['price'] = 150
    return rows
PT = lambda z, s, x, y, a, u: {'z': z, 's': s, 'x': x, 'y': y, 'a': a, 'u': u}
def old_session(sid='OLD1', day='2026-11-20'):
    return {'id': sid, 'doctor_id': UID, 'patient_id': 'P1', 'type': 'بوتوكس', 'treatment_key': 'face-botox', 'description': 'الوجه: الجبهة 10 — الإجمالي 10 وحدة', 'cost': 50, 'currency': 'USD',
            'date': day, 'status': 'completed', 'tooth_num': None, 'surface': None, 'provider_id': 'D0', 'created_at': day + 'T09:00:00Z', 'face_points': [PT('forehead', 'M', 50, 20, 10, 'u')]}
def mk_db(on=True, col=True, face_tx=True, sessions=None, level='full', col244=True):
    db = base_db()
    for t in db.t['treatments']:
        t.setdefault('currency', 'USD'); t.setdefault('is_active', True)
        if col: t.setdefault('face_unit', None); t.setdefault('face_per_unit', False)
    if face_tx: db.t['treatments'] += face_rows()
    for t in db.t['treatments']:
        if col and col244: t.setdefault('recall_months', None)
        else: t.pop('recall_months', None)
    cs = db.t['clinic_settings'][0]; cs['currency'] = 'USD'
    if col: cs['facial_enabled'] = on
    db.t['ledger_sessions'] = list(sessions or [])
    db.rpc['my_subscription_state'] = {'level': level, 'plan': 'pro', 'status': 'active'}
    return db
def open_card(p, wait_tab=True):
    p.goto(BASE + 'patient-profile.html?id=P1', wait_until='domcontentloaded')
    p.wait_for_function("typeof FACE !== 'undefined' && FACE.booted === true && typeof sessions !== 'undefined' && !!document.getElementById('sessionsContent').innerHTML", timeout=30000)
    p.wait_for_timeout(500)
def tab_shown(p): return p.evaluate("getComputedStyle(document.getElementById('tabBtnFace')).display") != 'none'
def tap_preset(p, key):
    p.evaluate("document.querySelector('[data-face-preset=\"%s\"]').scrollIntoView({block:'center'})" % key)
    p.locator('[data-face-preset="%s"] .face-hit' % key).click(force=True)
    p.wait_for_selector('#faceAmt', timeout=W)

def s_card(b, w=1366, h=768):
    db = mk_db(); ctx, p, errs = new_page(b, db, w, h)
    open_card(p); toasts_on(p)
    ok('card: التبويب ظاهرٌ والميزةُ مفعّلة', tab_shown(p))
    p.click('#tabBtnFace'); p.wait_for_selector('#faceSvg', timeout=W)
    ok('card: المنتجاتُ الأربعة بشرائحها والأولُ نشط', p.evaluate("document.querySelectorAll('.face-prod').length") == 4 and p.evaluate("document.querySelector('.face-prod.on').getAttribute('data-face-prod')") == 'face-botox')
    ok('card: «حفظ الجلسة» معطَّل بلا نقاط', p.evaluate("document.getElementById('faceSaveBtn').disabled") is True)
    tap_preset(p, 'forehead|M'); p.fill('#faceAmt', '12'); p.click('[data-face-act="done"]')
    tap_preset(p, 'crow|R'); p.click('[data-face-q="10"]'); p.click('[data-face-step="1"]')
    ok('card: الأزرارُ السريعة والخطوةُ تكتبان الكمية', p.evaluate("document.getElementById('faceAmt').value") == '11')
    p.click('[data-face-act="done"]')
    tap_preset(p, 'forehead|M')
    ok('card: نقرُ منطقةٍ مسجَّلة يفتح نقطتَها نفسَها (لا تكرار)', p.evaluate("FACE.pts.length") == 2 and p.evaluate("document.getElementById('faceAmt').value") == '12')
    p.click('[data-face-act="done"]')
    p.click('[data-face-prod="face-filler"]'); tap_preset(p, 'cheek|L'); p.fill('#faceAmt', '1'); p.click('[data-face-act="done"]')
    p.click('#faceFreeBtn'); p.evaluate("document.getElementById('faceSvg').scrollIntoView({block:'center'})"); p.wait_for_timeout(250)
    bx = p.locator('#faceSvg').bounding_box(); p.mouse.click(bx['x'] + bx['width'] * 0.5, bx['y'] + bx['height'] * 0.29); p.wait_for_selector('#faceAmt', timeout=W)
    p.fill('#faceAmt', '0.3'); p.keyboard.press('Enter'); p.wait_for_timeout(150)
    ok('card: النقطةُ الحرة تُضاف بموضع النقر للمنتج النشط', p.evaluate("FACE.pts.filter(function(x){return x.k==='face-filler'}).length") == 2 and p.evaluate("FACE.pts.filter(function(x){return !x.preset})[0].y") > 24)
    ok('card: مجموعُ كل منتج بشريحته', '23' in p.evaluate("document.querySelector('[data-face-prod=\"face-botox\"]').innerText") and '1.3' in p.evaluate("document.querySelector('[data-face-prod=\"face-filler\"]').innerText"))
    tap_preset(p, 'chin|M'); p.fill('#faceAmt', '0'); p.click('[data-face-act="done"]')
    ok('card: نقطةٌ بلا كمية لا تبقى', p.evaluate("FACE.pts.length") == 4)
    p.click('#faceSaveBtn'); p.wait_for_function("document.getElementById('faceSaveModal').classList.contains('open')", timeout=W)
    ok('card: التكلفةُ المقترحة = سعر الوحدة × مجموع المنتج', p.evaluate("[].map.call(document.querySelectorAll('.face-cost'),function(i){return i.value})") == ['115', '195'])
    hints = p.evaluate("[].map.call(document.querySelectorAll('[id$=\"_h\"]'),function(h){return h.textContent.replace(/\\s+/g,' ').trim()})")
    ok('card: سطرُ الحساب مقروءٌ بوحدة كل منتج (سعر الوحدة × الوحدات · سعر المل × الكمية)', any(h.startswith('سعر الوحدة × عدد الوحدات') and h.endswith('23 وحدة') for h in hints) and any(h.startswith('سعر المل × الكمية') and h.endswith('1.3 مل') for h in hints), hints)
    box = p.evaluate("(function(){var r=document.querySelector('#faceSaveModal .modal-box').getBoundingClientRect();return [r.left>=0,r.right<=innerWidth+1,r.top>=0]})()")
    ok('card: نافذةُ الحفظ داخل الشاشة', all(box), box)
    p.fill('#faceNotes', 'تمديد 2.5 مل'); p.click('#faceSaveGo')
    ok('card: جلستان كُتبتا', until(p, lambda: len(db.rows('ledger_sessions')) == 2), db.writes[-3:])
    S = sorted(db.rows('ledger_sessions'), key=lambda s: s['type'])
    bt = next(s for s in S if s['treatment_key'] == 'face-botox'); fl = next(s for s in S if s['treatment_key'] == 'face-filler')
    ok('card: جلسةُ البوتوكس صفٌّ عادي بلا سن يحمل نقطتيه وتكلفتَه وعملتَه وطبيبَه', bt['tooth_num'] is None and bt['surface'] is None and bt['status'] == 'completed' and bt['cost'] == 115 and bt['currency'] == 'USD'
       and bt['provider_id'] == 'D0' and bt['notes'] == 'تمديد 2.5 مل' and len(bt['face_points']) == 2 and sum(x['a'] for x in bt['face_points']) == 23 and all(x['u'] == 'u' and set(x.keys()) == set('zsxyau') for x in bt['face_points']), bt)
    ok('card: جلسةُ الفيلر بنقطتيها بالمل', fl['cost'] == 195 and len(fl['face_points']) == 2 and all(x['u'] == 'ml' for x in fl['face_points']) and abs(sum(x['a'] for x in fl['face_points']) - 1.3) < 1e-9, fl)
    ok('card: الوصفُ المخزَّن يسمّي المناطق والمجموع', bt['description'] == 'الوجه: الجبهة 12 · قدم الغراب (يمين) 11 — الإجمالي 23 وحدة', bt['description'])
    p.wait_for_function("!document.getElementById('faceSaveModal').classList.contains('open')", timeout=W)
    ok('card: المسودةُ فرغت والقائمةُ تحمل الجلستين', p.evaluate("FACE.pts.length") == 0 and p.evaluate("document.querySelectorAll('.face-hist-row').length") == 2)
    ok('card: رسالةُ تأكيدٍ واحدة', p.evaluate("window.__toasts.filter(function(t){return /سُجّلت جلسة الوجه/.test(t)}).length") == 1, p.evaluate("window.__toasts"))
    p.locator('[data-face-view="%s"]' % bt['id']).click(); p.wait_for_timeout(250)
    ok('card: «عرض» يرسم نقاطَ الجلسة للقراءة (لا مواضعَ جاهزة ولا أدوات تسجيل)', p.evaluate("document.querySelectorAll('#faceSvg [data-face-pt]').length") == 2 and p.evaluate("document.querySelectorAll('#faceSvg [data-face-preset]').length") == 0
       and p.evaluate("getComputedStyle(document.getElementById('faceSaveBtn')).display") == 'none')
    p.click('[data-face-act="unview"]'); p.wait_for_timeout(150)
    p.evaluate("switchTabByName('sessions')"); p.wait_for_timeout(300)
    ok('card: جدولُ الجلسات يحمل شريحةَ «💉 الوجه» لكل جلسة وجه', p.evaluate("document.querySelectorAll('#sessionsContent .face-chip').length") == 2)
    p.locator('#sessionsContent .face-chip').first.click(); p.wait_for_timeout(350)
    ok('card: الشريحةُ تفتح التبويب على خريطة جلستها', p.evaluate("document.getElementById('tab-face').classList.contains('active')") and p.evaluate("!!FACE.view") and p.evaluate("document.querySelectorAll('#faceSvg [data-face-pt]').length") == 2)
    p.locator('[data-face-del="%s"]' % fl['id']).click(); p.wait_for_selector('.sy-dialog', timeout=W); p.wait_for_timeout(350)
    p.locator('.sy-dialog .btn-sy-ok').click()
    ok('card: الحذفُ من القائمة يحذف الجلسة بتأكيد', until(p, lambda: len(db.rows('ledger_sessions')) == 1) and until(p, lambda: p.evaluate("document.querySelectorAll('.face-hist-row').length") == 1))
    # علاجاتُ الوجه خارج منتقيات الأسنان، ومفتاحُها المخزَّن يُحَلّ
    ok('card: علاجاتُ الوجه ليست بين علاجات الأسنان', p.evaluate("TREATMENTS.every(function(t){return !t.face_unit && t.category!=='facial'})") and p.evaluate("FACE_TREATMENTS.length") == 4 and p.evaluate("!!getTreatment('face-botox')"))
    p.evaluate("switchTabByName('file')"); p.wait_for_timeout(200)
    p.evaluate("openToothModal(16)"); p.wait_for_function("document.getElementById('toothModal').classList.contains('open')", timeout=W); p.wait_for_timeout(300)
    ok('card: نافذةُ السن لا تعرض علاجَ وجه', p.evaluate("!/بوتوكس|فيلر|ميزوثيرابي/.test(document.getElementById('toothModal').innerText)"))
    ok('card: صفرُ خطأ JS', not errs, errs[:2]); ctx.close()

def s_off(b):
    db = mk_db(on=False); ctx, p, errs = new_page(b, db)
    open_card(p)
    ok('off: الميزةُ مطفأة وبلا جلسة وجه ⇒ لا تبويب', not tab_shown(p))
    ctx.close()
    db = mk_db(on=False, sessions=[old_session()]); ctx, p, errs = new_page(b, db)
    open_card(p)
    ok('off: جلسةٌ سابقة تُبقي التبويب ظاهراً', tab_shown(p))
    p.click('#tabBtnFace'); p.wait_for_selector('.face-hist-row', timeout=W)
    ok('off: للقراءة وحدها — لا شرائحَ منتج ولا لوحةَ تسجيل ولا حفظ', p.evaluate("document.querySelectorAll('.face-prod').length") == 0 and p.evaluate("!document.getElementById('faceSvg')") and p.evaluate("getComputedStyle(document.getElementById('faceSaveBtn')).display") == 'none')
    p.click('[data-face-view="OLD1"]'); p.wait_for_selector('#faceSvg', timeout=W)
    ok('off: «عرض» يرسم الجلسةَ السابقة', p.evaluate("document.querySelectorAll('#faceSvg [data-face-pt]').length") == 1 and p.evaluate("document.querySelectorAll('#faceSvg [data-face-preset]').length") == 0)
    ok('off: صفرُ خطأ JS', not errs, errs[:2]); ctx.close()

def s_nocol(b):
    db = mk_db(col=False, face_tx=False); ctx, p, errs = new_page(b, db)
    open_card(p)
    ok('nocol: قبل الهجرة لا تبويب', not tab_shown(p))
    ok('nocol: صفرُ خطأ JS', not errs, errs[:2]); ctx.close()

def s_ro(b):
    db = mk_db(sessions=[old_session()], level='read'); ctx, p, errs = new_page(b, db)
    open_card(p)
    p.wait_for_function("document.documentElement.getAttribute('data-sub-level') === 'read'", timeout=W)
    ok('ro: التبويب ظاهر', tab_shown(p))
    p.click('#tabBtnFace'); p.wait_for_selector('.face-hist-row', timeout=W)
    vis = p.evaluate("['faceSaveBtn','faceFreeBtn','faceClearBtn'].map(function(i){return getComputedStyle(document.getElementById(i)).display})")
    ok('ro: أدواتُ التسجيل مخفية ولا لوحةَ تسجيل', vis == ['none', 'none', 'none'] and p.evaluate("document.querySelectorAll('.face-prod').length") == 0 and p.evaluate("!document.getElementById('faceSvg')"), vis)
    ok('ro: زرُّ حذف الجلسة مخفيّ و«عرض» متاح', p.evaluate("getComputedStyle(document.querySelector('[data-face-del]')).display") == 'none' and p.evaluate("getComputedStyle(document.querySelector('[data-face-view]')).display") != 'none')
    p.click('[data-face-view="OLD1"]'); p.wait_for_selector('#faceSvg', timeout=W)
    ok('ro: العرضُ يعمل', p.evaluate("document.querySelectorAll('#faceSvg [data-face-pt]').length") == 1)
    n0 = len(db.writes); p.evaluate("faceOpenSave()"); p.wait_for_timeout(200)
    ok('ro: فتحُ الحفظ مرفوض', not p.evaluate("document.getElementById('faceSaveModal').classList.contains('open')") and len([w for w in db.writes[n0:] if w[0] == 'ledger_sessions']) == 0)
    ctx.close()

def tx_ready(p):
    p.goto(BASE + 'treatments.html', wait_until='domcontentloaded')
    p.wait_for_function("typeof treatments !== 'undefined' && treatments.length > 0 && document.querySelectorAll('.treat-card, [onclick*=\"editTreatment(\"]').length > 0", timeout=30000)
    p.wait_for_timeout(300)
def s_tx(b):
    db = mk_db(on=False, face_tx=False); ctx, p, errs = new_page(b, db)
    tx_ready(p)
    p.evaluate("openAddModal()"); p.wait_for_timeout(300)
    ok('tx: الميزةُ مطفأة وبلا علاج وجه ⇒ لا بلاطة ولا تصنيف', p.evaluate("getComputedStyle(document.querySelector('.target-opt[data-target=\"face\"]')).display") == 'none' and p.evaluate("!document.querySelector('#tCategory option[value=\"facial\"]')"))
    ctx.close()
    db = mk_db(on=True, face_tx=False); ctx, p, errs = new_page(b, db)
    tx_ready(p); toasts_on(p)
    p.evaluate("openAddModal()"); p.wait_for_timeout(300)
    ok('tx: مع التفعيل تظهر البلاطةُ والتصنيف', p.evaluate("getComputedStyle(document.querySelector('.target-opt[data-target=\"face\"]')).display") != 'none' and p.evaluate("!!document.querySelector('#tCategory option[value=\"facial\"]')"))
    ok('tx: حقلا الوجه مخفيان حتى تُختار بلاطتُه', p.evaluate("getComputedStyle(document.getElementById('faceOptsWrap')).display") == 'none')
    p.fill('#tName', 'بوتوكس تجريبي'); p.fill('#tPrice', '6')
    p.locator('.target-opt[data-target="root"]').click(); p.wait_for_timeout(100)   # الطبيبُ اختار بلاطةً بيده — التصنيفُ يغلب مع ذلك
    p.select_option('#tCategory', 'facial'); p.wait_for_timeout(200)
    ok('tx: اختيارُ التصنيف يختار بلاطةَ «الوجه» ويُظهر حقليها ويُخفي حقولَ الأسنان', p.evaluate("pickedTarget") == 'face' and p.evaluate("getComputedStyle(document.getElementById('faceOptsWrap')).display") != 'none'
       and p.evaluate("getComputedStyle(document.getElementById('dentScopeWrap')).display") == 'none')
    lay = p.evaluate("""(function(){var u=document.getElementById('tFaceUnit').getBoundingClientRect(), r=document.getElementById('tFaceRecall').getBoundingClientRect(),
      t=document.querySelector('#faceOptsWrap .tgl').getBoundingClientRect(), w=document.getElementById('faceOptsWrap').getBoundingClientRect(),
      c=document.querySelector('#scopeColorRow .tm-color').getBoundingClientRect(), row=document.getElementById('scopeColorRow').getBoundingClientRect();
      return {side: Math.abs(u.top-r.top)<1 && (r.right<=u.left+1 || r.left>=u.right-1), tglFull: t.width >= w.width - 2, tglBelow: t.top >= Math.max(u.bottom, r.bottom),
              colorFull: c.width >= row.width - 2, head: document.getElementById('tSec2T').textContent,
              lab: getComputedStyle(document.getElementById('needsLabWrap')).display, pv: document.getElementById('previewText').textContent};})()""")
    ok('tx: حقولُ الوجه متناسقة — الوحدةُ والتذكير جنباً إلى جنب، ومفتاحُ السعر للوحدة واللونُ بعرض النموذج', lay['side'] and lay['tglFull'] and lay['tglBelow'] and lay['colorFull'], lay)
    ok('tx: علاجُ الوجه بلا مفتاح مخبر، وقسمُه ومعاينتُه «على خريطة الوجه»', lay['lab'] == 'none' and lay['head'] == 'على خريطة الوجه' and 'خريطة الوجه' in lay['pv'], lay)
    p.select_option('#tFaceUnit', 'ml')
    p.evaluate("document.getElementById('tNeedsLab').checked = true")   # مفتاحٌ مخفيّ بقي مفعّلاً (من التصنيف أو قبل اختيار الوجه) لا يُحفظ
    ok('tx: حقلُ تذكير إعادة الحقن ظاهرٌ مع حقول الوجه', p.evaluate("getComputedStyle(document.getElementById('faceRecallWrap')).display") != 'none' and p.evaluate("document.getElementById('tFaceRecall').value") == '')
    p.fill('#tFaceRecall', '40'); nR = len(db.writes); p.evaluate("saveTreatment()"); p.wait_for_timeout(500)
    ok('tx: تذكيرٌ خارج 1..36 يُرفض قبل أي كتابة', len(db.writes) == nR and any('36' in t for t in p.evaluate("window.__toasts")), p.evaluate("window.__toasts"))
    p.fill('#tFaceRecall', '6')
    p.evaluate("saveTreatment()")
    ok('tx: الحفظُ يكتب صفّاً', until(p, lambda: any(w[0] == 'treatments' and w[1] == 'POST' for w in db.writes)), p.evaluate("window.__toasts"))
    row = next(w[2] for w in db.writes if w[0] == 'treatments' and w[1] == 'POST')
    ok('tx: علاجُ الوجه لا يُحفظ «يحتاج مخبراً» ولو بقي مفتاحُه المخفيّ مفعّلاً', row.get('needs_lab') is False and row.get('lab_days') is None, row)
    ok('tx: علاجُ الوجه = «فم كامل» موسومٌ بوحدته وسعرُه للوحدة وتصنيفُه «تجميل الوجه»', row.get('target_part') == 'mouth' and row.get('face_unit') == 'ml' and row.get('face_per_unit') is True and row.get('recall_months') == 6 and row.get('category') == 'facial' and row.get('price') == 6, row)
    # علاجٌ عادي لا يحمل وسماً
    p.wait_for_timeout(400); p.evaluate("openAddModal()"); p.wait_for_timeout(250)
    p.fill('#tName', 'حشوة تجريبية'); p.fill('#tPrice', '10'); n0 = len(db.writes); p.evaluate("saveTreatment()")
    ok('tx: الحفظُ الثاني يكتب صفّاً', until(p, lambda: any(w[0] == 'treatments' and w[1] == 'POST' for w in db.writes[n0:])))
    row2 = next(w[2] for w in db.writes[n0:] if w[0] == 'treatments' and w[1] == 'POST')
    ok('tx: علاجُ الأسنان: عنوانُه «على مخطط الأسنان» ومفتاحُ المخبر ظاهر', p.evaluate("document.getElementById('tSec2T').textContent") == 'على مخطط الأسنان' and p.evaluate("getComputedStyle(document.getElementById('needsLabWrap')).display") != 'none')
    ok('tx: علاجُ الأسنان بلا وسم وجه ولا تذكير', row2.get('face_unit') is None and row2.get('face_per_unit') is False and row2.get('recall_months', 'x') is None and row2.get('target_part') == 'crown', row2)
    # التصنيفُ بلا بلاطته مرفوض
    p.wait_for_timeout(400); p.evaluate("openAddModal()"); p.wait_for_timeout(250)
    p.fill('#tName', 'خطأ'); p.fill('#tPrice', '1'); p.select_option('#tCategory', 'facial'); p.wait_for_timeout(150)
    p.locator('.target-opt[data-target="mouth"]').click(); p.wait_for_timeout(150)
    ok('tx: اختيارُ بلاطةٍ أخرى يُخرج التصنيف من «تجميل الوجه»', p.evaluate("document.getElementById('tCategory').value") != 'facial')
    ok('tx: صفرُ خطأ JS', not errs, errs[:2]); ctx.close()
    # قبل M244: الحقلُ مخفي والحفظُ لا يرسل العمود
    db = mk_db(on=True, face_tx=True, col244=False); ctx, p, errs = new_page(b, db)
    tx_ready(p); toasts_on(p)
    p.evaluate("openAddModal()"); p.wait_for_timeout(300)
    p.fill('#tName', 'فيلر تجريبي'); p.fill('#tPrice', '9'); p.select_option('#tCategory', 'facial'); p.wait_for_timeout(200)
    ok('tx: قبل عمود التذكير — حقلُه مخفي', p.evaluate("getComputedStyle(document.getElementById('faceRecallWrap')).display") == 'none')
    n1 = len(db.writes); p.evaluate("saveTreatment()")
    ok('tx: قبل عمود التذكير — الحفظُ يتم', until(p, lambda: any(w[0] == 'treatments' and w[1] == 'POST' for w in db.writes[n1:])), p.evaluate("window.__toasts"))
    row3 = next(w[2] for w in db.writes[n1:] if w[0] == 'treatments' and w[1] == 'POST')
    ok('tx: قبل عمود التذكير — لا يُرسَل العمود', 'recall_months' not in row3 and row3.get('face_unit') == 'u', row3)
    ctx.close()

def s_set(b):
    db = mk_db(on=False, face_tx=False); ctx, p, errs = new_page(b, db)
    p.goto(BASE + 'settings.html', wait_until='domcontentloaded')
    p.wait_for_function("getComputedStyle(document.getElementById('facialSection')).display !== 'none'", timeout=30000)
    toasts_on(p)
    ok('set: المفتاحُ مطفأ افتراضياً', p.evaluate("document.getElementById('fFacial').checked") is False)
    p.evaluate("document.getElementById('fFacial').checked = true; saveFacial({preventDefault:function(){}})")
    ok('set: التفعيلُ يكتب العلم', until(p, lambda: db.t['clinic_settings'][0].get('facial_enabled') is True))
    ok('set: ويضيف العلاجات الأربعة الجاهزة موسومةً', until(p, lambda: len([t for t in db.rows('treatments') if t.get('face_unit')]) == 4), [t.get('treatment_key') for t in db.rows('treatments') if t.get('face_unit')])
    added = [t for t in db.rows('treatments') if t.get('face_unit')]
    ok('set: كلُّها «فم كامل» بتصنيف الوجه وسعر صفر وبترتيبٍ بعد كتالوج العيادة', all(t['target_part'] == 'mouth' and t['category'] == 'facial' and t['price'] == 0 and t['doctor_id'] == UID for t in added)
       and min(t['sort_order'] for t in added) > max((t.get('sort_order') or 0) for t in db.rows('treatments') if not t.get('face_unit')))
    p.wait_for_function("!document.getElementById('btnSaveFacial').disabled", timeout=W)
    p.evaluate("document.getElementById('fFacial').checked = true; saveFacial({preventDefault:function(){}})"); p.wait_for_timeout(700)
    ok('set: التفعيلُ ثانيةً لا يكرّر العلاجات', len([t for t in db.rows('treatments') if t.get('face_unit')]) == 4)
    p.wait_for_function("!document.getElementById('btnSaveFacial').disabled", timeout=W)
    p.evaluate("document.getElementById('fFacial').checked = false; saveFacial({preventDefault:function(){}})")
    ok('set: الإطفاءُ يكتب العلم ولا يحذف علاجاً', until(p, lambda: db.t['clinic_settings'][0].get('facial_enabled') is False) and len([t for t in db.rows('treatments') if t.get('face_unit')]) == 4)
    ok('set: صفرُ خطأ JS', not errs, errs[:2]); ctx.close()
    db = mk_db(col=False, face_tx=False); ctx, p, errs = new_page(b, db)
    p.goto(BASE + 'settings.html', wait_until='domcontentloaded')
    p.wait_for_function("!!document.getElementById('fClinicName') && document.getElementById('fClinicName').value !== ''", timeout=30000); p.wait_for_timeout(300)
    ok('set: قبل الهجرة القسمُ مخفيّ', p.evaluate("getComputedStyle(document.getElementById('facialSection')).display") == 'none')
    ctx.close()

# بلاغ المالك (10 كانون الأول): على الآيفون قد لا يردّ IndexedDB أبداً — فتحٌ معلّق بلا success ولا error.
# الإعدادات كانت تقف عند قراءة الغرف (قائمة SWR) فلا يظهر قسمُ العيادة: تجميل الوجه · تعدد العملات · القوالب.
STALL_IDB = "(()=>{try{Object.defineProperty(window,'indexedDB',{configurable:true,value:{open:function(){return {};},deleteDatabase:function(){return {};}}});}catch(e){}})()"
def s_stall(b):
    db = mk_db(on=False, face_tx=False); db.t['clinic_settings'][0]['multi_currency_enabled'] = True
    ctx, p, errs = new_page(b, db, 390, 844); ctx.add_init_script(STALL_IDB)
    p.goto(BASE + 'settings.html', wait_until='domcontentloaded')
    shown = until(p, lambda: p.evaluate("getComputedStyle(document.getElementById('facialSection')).display") != 'none', 12000)
    ok('stall: IndexedDB معلّق ⇒ قسمُ تجميل الوجه يظهر رغم ذلك', shown)
    ok('stall: ولا ينتظر قراءةَ الغرف (سلسلةٌ جانبية لا تحجب قسم العيادة)', shown and 'جارٍ التحميل' in p.evaluate("document.getElementById('operatoriesList').innerText"), p.evaluate("document.getElementById('operatoriesList').innerText")[:80])
    ok('stall: تعددُ العملات يُقرأ من القاعدة (مفعّل)', p.evaluate("document.getElementById('fMultiCurrency').checked") is True)
    ok('stall: قوالبُ الرسائل معبّأة', len(p.evaluate("document.getElementById('fRecallTemplate').value")) > 20 and len(p.evaluate("document.getElementById('fPortalTemplate').value")) > 20)
    ok('stall: والغرفُ تُحمَّل من الشبكة بعد مهلة الكاش (لا «جارٍ التحميل» أبداً)', until(p, lambda: 'جارٍ التحميل' not in p.evaluate("document.getElementById('operatoriesList').innerText"), 12000), p.evaluate("document.getElementById('operatoriesList').innerText")[:80])
    ok('stall: صفرُ خطأ JS', not errs, errs[:2]); ctx.close()

def s_phone(b):
    db = mk_db(sessions=[old_session()]); ctx, p, errs = new_page(b, db, 360, 740)
    open_card(p)
    p.click('#tabBtnFace'); p.wait_for_selector('#faceSvg', timeout=W)
    tap_preset(p, 'masseter|L'); p.wait_for_timeout(200)
    m = p.evaluate("""(function(){
      var de=document.documentElement, ed=document.getElementById('faceEd').getBoundingClientRect(), cv=document.getElementById('faceCanvas').getBoundingClientRect();
      var acts=[].map.call(document.querySelectorAll('.face-hist-row .sy-act'),function(b){var r=b.getBoundingClientRect(),c=b.closest('.card').getBoundingClientRect();return r.left>=c.left-0.5&&r.right<=c.right+0.5;});
      var head=[].map.call(document.querySelectorAll('.face-head-acts .hist-btn'),function(b){var r=b.getBoundingClientRect();return getComputedStyle(b).display==='none'||(r.left>=0&&r.right<=innerWidth+0.5);});
      return {overflow: de.scrollWidth - innerWidth, edIn: ed.left>=0&&ed.right<=innerWidth+0.5, cvIn: cv.left>=0&&cv.right<=innerWidth+0.5, cvW: cv.width, acts: acts, head: head,
              hit: document.querySelector('.face-preset .face-hit').getBoundingClientRect().width};})()""")
    ok('phone: لا تمريرَ أفقياً للصفحة', m['overflow'] <= 1, m)
    ok('phone: اللوحةُ والمحرّر داخل الشاشة', m['edIn'] and m['cvIn'] and m['cvW'] >= 280, m)
    ok('phone: أزرارُ القائمة (ومنها الحذف) داخل بطاقتها', len(m['acts']) == 3 and all(m['acts']), m)
    ok('phone: أزرارُ الرأس داخل الشاشة', all(m['head']), m)
    ok('phone: منطقةُ اللمس لكل موضعٍ 24px على الأقل', m['hit'] >= 24, m['hit'])
    p.fill('#faceAmt', '25'); p.click('[data-face-act="done"]'); p.click('#faceSaveBtn')
    p.wait_for_function("document.getElementById('faceSaveModal').classList.contains('open')", timeout=W); p.wait_for_timeout(450)
    box = p.evaluate("(function(){var r=document.querySelector('#faceSaveModal .modal-box').getBoundingClientRect(), g=document.getElementById('faceSaveGo').getBoundingClientRect();return [r.left>=-0.5, r.right<=innerWidth+0.5, g.bottom<=innerHeight+0.5, g.width>40]})()")
    ok('phone: نافذةُ الحفظ وزرُّها داخل الشاشة', all(box), box)
    ok('phone: صفرُ خطأ JS', not errs, errs[:2]); ctx.close()

def s_en(b):
    db = mk_db(sessions=[old_session()]); ctx, p, errs = new_page(b, db, 1366, 768, theme='dark', lang='en')
    open_card(p)
    p.click('#tabBtnFace'); p.wait_for_selector('#faceSvg', timeout=W)
    tap_preset(p, 'glabella|M'); p.wait_for_timeout(500)
    left = p.evaluate("""(function(){
      var AR=/[\\u0600-\\u06FF]/, out=[], root=document.getElementById('tab-face');
      var w=document.createTreeWalker(root, NodeFilter.SHOW_TEXT), n;
      while((n=w.nextNode())){ if(!AR.test(n.nodeValue)) continue; var e=n.parentElement; if(e.closest('[data-i18n-skip]')) continue; out.push(n.nodeValue.trim().slice(0,40)); }
      [].forEach.call(root.querySelectorAll('[title],[aria-label],[placeholder]'),function(e){['title','aria-label','placeholder'].forEach(function(a){var v=e.getAttribute(a); if(v&&AR.test(v)&&!e.closest('[data-i18n-skip]')) out.push(a+'='+v.slice(0,40));});});
      return out;})()""")
    ok('en: لا نصَّ عربياً بواجهة التبويب (خارج بيانات العيادة)', left == [], left[:6])
    ok('en: اسمُ المنطقة والوحدة بالإنجليزية', p.evaluate("/Glabella/.test(document.getElementById('faceEd').innerText)") and p.evaluate("/\\bu\\b/.test(document.querySelector('.face-hist-sum').innerText)"), p.evaluate("document.getElementById('faceEd').innerText"))
    ok('en: الداكن — خطوطُ الوجه تُقرأ على خلفيتها', p.evaluate("(function(){var s=getComputedStyle(document.querySelector('#faceSvg .syf-k')).stroke, b=getComputedStyle(document.getElementById('faceCanvas')).backgroundColor;return s!==b && s==='rgb(143, 124, 100)';})()"))
    p.fill('#faceAmt', '20'); p.click('[data-face-act="done"]'); p.click('#faceSaveBtn')
    p.wait_for_function("document.getElementById('faceSaveModal').classList.contains('open')", timeout=W); p.wait_for_timeout(500)
    left2 = p.evaluate("""(function(){var AR=/[\\u0600-\\u06FF]/, out=[], root=document.getElementById('faceSaveModal');
      var w=document.createTreeWalker(root, NodeFilter.SHOW_TEXT), n; while((n=w.nextNode())){ if(!AR.test(n.nodeValue)) continue; var e=n.parentElement; if(e.closest('[data-i18n-skip]')||e.tagName==='OPTION') continue; out.push(n.nodeValue.trim().slice(0,40)); }
      [].forEach.call(root.querySelectorAll('[placeholder]'),function(e){var v=e.getAttribute('placeholder'); if(v&&AR.test(v)) out.push('ph='+v.slice(0,30));}); return out;})()""")
    ok('en: نافذةُ الحفظ بالإنجليزية', left2 == [], left2[:6])
    ok('en: صفرُ خطأ JS', not errs, errs[:2]); ctx.close()

def s_j2(b, w=1366, h=768):
    T = 'j2[%d]: ' % w
    db = mk_db(sessions=[old_session()])
    db.t['treatment_materials'] = [{'id': 'M1', 'owner_id': UID, 'treatment_id': 'f0', 'item_id': 'I1', 'qty_per_use': 1}, {'id': 'M2', 'owner_id': UID, 'treatment_id': 'f0', 'item_id': 'I2', 'qty_per_use': 2}]
    db.t['inventory_items'] = [{'id': 'I1', 'owner_id': UID, 'name': 'توكسين', 'unit': 'وحدة', 'quantity': 500, 'is_active': True}, {'id': 'I2', 'owner_id': UID, 'name': 'إبرة', 'unit': 'قطعة', 'quantity': 90, 'is_active': True}]
    ctx, p, errs = new_page(b, db, w, h)
    open_card(p); toasts_on(p)
    p.click('#tabBtnFace'); p.wait_for_selector('#faceSvg', timeout=W)
    shown = lambda sel: p.evaluate("(function(){var e=document.querySelector('%s');return !!e&&getComputedStyle(e).display!=='none'&&e.getBoundingClientRect().width>0;})()" % sel)
    tap = lambda sel: (p.evaluate("document.querySelector('%s').scrollIntoView({block:'center'})" % sel), p.wait_for_timeout(120), p.click(sel))
    posts = lambda: [w_[2] for w_ in db.writes if w_[0] == 'ledger_sessions' and w_[1] == 'POST']
    ok(T + 'زرُّ «تكرار آخر جلسة» ظاهرٌ والمسودةُ فارغة', shown('#faceRepeatBtn'))
    tap('#faceRepeatBtn'); p.wait_for_timeout(350)
    ok(T + 'التكرارُ يعيد نقاطَ الجلسة مسودةً بلا أي كتابة', p.evaluate("FACE.pts.map(function(q){return [q.k,q.z,q.a];})") == [['face-botox', 'forehead', 10]] and not posts() and not shown('#faceRepeatBtn'), p.evaluate("JSON.stringify(FACE.pts)"))
    # مخطّطة
    tap('#faceSaveBtn'); p.wait_for_function("document.getElementById('faceSaveModal').classList.contains('open')", timeout=W); p.wait_for_timeout(400)
    p.click('#faceStatusGrp [data-face-status="planned"]'); p.wait_for_timeout(150)
    box = p.evaluate("(function(){var g=document.getElementById('faceStatusGrp').getBoundingClientRect(), m=document.querySelector('#faceSaveModal .modal-box').getBoundingClientRect();return [g.left>=m.left-0.5, g.right<=m.right+0.5, getComputedStyle(document.getElementById('faceStatusHint')).display!=='none', document.querySelector('[data-face-status=\"planned\"]').classList.contains('on')];})()")
    ok(T + 'اختيارُ «مخطّطة»: الزرُّ يقول «إضافة إلى الخطة» والشرحُ ظاهر داخل النافذة', p.evaluate("document.getElementById('faceSaveGo').textContent") == 'إضافة إلى الخطة' and all(box), box)
    p.click('#faceSaveGo')
    ok(T + 'الحفظُ يكتب جلسةً مخطّطة بنقاطها', until(p, lambda: len(posts()) == 1) and posts()[0].get('status') == 'planned' and len(posts()[0].get('face_points') or []) == 1, posts())
    p.wait_for_timeout(900)
    ok(T + 'المخطّطةُ لا تطلب خصمَ مواد وتظهر بشارتها في القائمة', not p.evaluate("document.getElementById('matDeductModal').classList.contains('open')") and p.evaluate("document.querySelectorAll('.face-hist-row .tone-yellow').length") == 1
       and any('الخطة' in t for t in p.evaluate("window.__toasts")), p.evaluate("window.__toasts"))
    # منجزة + مواد
    tap('[data-face-rep="OLD1"]'); p.wait_for_timeout(350)
    tap('#faceSaveBtn'); p.wait_for_function("document.getElementById('faceSaveModal').classList.contains('open')", timeout=W); p.wait_for_timeout(400)
    ok(T + 'كلُّ فتحٍ يبدأ «منجزة»', p.evaluate("document.querySelector('[data-face-status=\"completed\"]').classList.contains('on') && document.getElementById('faceSaveGo').textContent === 'حفظ الجلسة'"))
    p.click('#faceSaveGo')
    ok(T + 'الحفظُ الثاني يكتب جلسةً منجزة', until(p, lambda: len(posts()) == 2) and posts()[1].get('status') == 'completed', posts()[1:])
    ok(T + 'المنجزةُ تفتح نافذةَ خصم المواد', until(p, lambda: p.evaluate("document.getElementById('matDeductModal').classList.contains('open')")))
    p.wait_for_timeout(400)
    q = p.evaluate("[].map.call(document.querySelectorAll('#matDeductRows .mat-deduct-qty'),function(i){return i.value;})")
    ok(T + 'مادةٌ بوحدة الحقن = مجموعُ الجلسة (10) · غيرُها لكل جلسة (2)', q == ['10', '2'], q)
    p.click('#matDeductModal .btn-cancel-m'); p.wait_for_timeout(400)
    # عرض + طباعة
    p.evaluate("window.print=function(){window.__pr={cls:document.body.classList.contains('printing'),html:document.getElementById('printRoot').innerHTML};}")
    tap('[data-face-view="OLD1"]'); p.wait_for_timeout(300)
    inb = p.evaluate("(function(){var b=document.querySelector('.face-banner').getBoundingClientRect();return [].every.call(document.querySelectorAll('.face-banner .hist-btn'),function(x){var r=x.getBoundingClientRect();return r.left>=b.left-0.5&&r.right<=b.right+0.5;});})()")
    ok(T + 'زرّا شريط العرض (طباعة · رجوع) داخل الشريط', inb)
    tap('[data-face-act="print"]'); p.wait_for_timeout(200)
    pr = p.evaluate("window.__pr") or {}
    ok(T + 'الطباعةُ تملأ هدفَ الطباعة بخريطة الجلسة', pr.get('cls') is True and '<svg' in pr.get('html', '') and 'بوتوكس' in pr.get('html', '') and 'الجبهة' in pr.get('html', ''), str(pr)[:200])
    m = p.evaluate("""(function(){var de=document.documentElement;
      var acts=[].map.call(document.querySelectorAll('.face-hist-row .sy-act'),function(b){var r=b.getBoundingClientRect(),c=b.closest('.face-hist-row').getBoundingClientRect();return r.left>=c.left-0.5&&r.right<=c.right+0.5&&r.width>20;});
      return {overflow: de.scrollWidth - innerWidth, acts: acts};})()""")
    ok(T + 'أزرارُ كل صفٍّ (عرض · تكرار · حذف) داخل صفّها ولا تمريرَ أفقياً', len(m['acts']) == 9 and all(m['acts']) and m['overflow'] <= 1, m)
    ok(T + 'صفرُ خطأ JS', not errs, errs[:2]); ctx.close()

def _png(w=60, h=80):
    import zlib, struct
    raw = b''.join(b'\x00' + bytes([200, 170, 150]) * w for _ in range(h))
    ch = lambda t, d: struct.pack('>I', len(d)) + t + d + struct.pack('>I', zlib.crc32(t + d) & 0xffffffff)
    return b'\x89PNG\r\n\x1a\n' + ch(b'IHDR', struct.pack('>IIBBBBB', w, h, 8, 2, 0, 0, 0)) + ch(b'IDAT', zlib.compress(raw)) + ch(b'IEND', b'')
def _doc(i, **k):
    d = {'id': i, 'owner_id': UID, 'patient_id': 'P1', 'storage_path': '%s/P1/%s.png' % (UID, i), 'file_name': i + '.png', 'mime_type': 'image/png', 'size_bytes': 500, 'category': 'clinical_photo',
         'created_at': '2026-11-20T09:00:00Z', 'session_id': None, 'face_phase': None, 'teeth': [], 'annotations': [], 'portal_shared': False}
    d.update(k); return d
def storage_on(ctx):
    """توقيعُ الروابط وتنزيلُ الصور ورفعُها — ما يكفي ليرى التبويبُ صورَ المريض كما بالخادم."""
    def h(rt):
        req = rt.request; path = req.url.split('?')[0]
        if '/object/sign/' in path and req.method == 'POST':
            try: paths = json.loads(req.post_data or '{}').get('paths') or []
            except Exception: paths = []
            return rt.fulfill(status=200, content_type='application/json', body=json.dumps([{'path': x, 'signedURL': '/object/sign/patient-files/' + x + '?token=t', 'error': None} for x in paths]))
        if '/object/sign/' in path: return rt.fulfill(status=200, content_type='image/png', body=_png())
        return rt.fulfill(status=200, content_type='application/json', body='{"Key":"k","path":"p"}')
    ctx.route('**/storage/v1/**', h)
def s_j3(b, w=1366, h=768):
    T = 'j3[%d]: ' % w
    old = old_session(); old['face_photo_id'] = 'PH1'; old['face_points'] = [PT('free', 'R', 30, 40, 6, 'u')]
    db = mk_db(sessions=[old])
    db.t['clinic_settings'][0]['portal_show_face'] = False
    db.t['patient_documents'] = [_doc('PH1'), _doc('B1', session_id='OLD1', face_phase='before'), _doc('A1', session_id='OLD1', face_phase='after'), _doc('XR1', category='xray')]
    ctx, p, errs = new_page(b, db, w, h); storage_on(ctx)
    open_card(p); toasts_on(p)
    p.click('#tabBtnFace'); p.wait_for_selector('#faceSvg', timeout=W)
    tap = lambda sel: (p.evaluate("document.querySelector('%s').scrollIntoView({block:'center'})" % sel), p.wait_for_timeout(120), p.click(sel))
    ok(T + 'شريطُ الخلفية يعرض صورَ المريض السريرية وحدها', until(p, lambda: p.evaluate("document.querySelectorAll('.face-bg .face-bg-img').length") == 3), p.evaluate("(document.querySelector('.face-bg')||{}).innerHTML"))
    tap('[data-face-bg="PH1"]'); p.wait_for_timeout(400)
    st = p.evaluate("""(function(){var im=document.querySelector('#faceSvg image.face-photo');return {img: !!im, w: im?Math.round(im.getBBox().width):0, lines: !!document.querySelector('#faceSvg .face-lines'),
      presets: document.querySelectorAll('#faceSvg .face-preset').length, free: getComputedStyle(document.getElementById('faceFreeBtn')).display};})()""")
    ok(T + 'الصورةُ تملأ اللوحة بلا مخطط ولا مواضع جاهزة', st['img'] and st['w'] == 300 and not st['lines'] and st['presets'] == 0 and st['free'] == 'none', st)
    nat = p.evaluate("new Promise(function(res){var i=new Image();i.onload=function(){res(i.naturalWidth);};i.onerror=function(){res(-1);};i.src=document.querySelector('#faceSvg image.face-photo').getAttribute('href');setTimeout(function(){res(-2);},10000);})")
    ok(T + 'الصورةُ نزلت فعلاً', nat == 60, nat)   # ينتظر حدثَ التحميل — «complete» الفوري يتبع كاشَ المتصفح ونسختَه
    p.evaluate("document.getElementById('faceSvg').scrollIntoView({block:'center'})"); p.wait_for_timeout(150)
    bb = p.evaluate("(function(){var r=document.getElementById('faceSvg').getBoundingClientRect();return [r.left,r.top,r.width,r.height];})()")
    p.mouse.click(bb[0] + bb[2] * 0.70, bb[1] + bb[3] * 0.55); p.wait_for_selector('#faceZoneSel', timeout=W)
    pt = p.evaluate("FACE.pts.map(function(q){return [q.z,q.s,Math.round(q.x),Math.round(q.y),q.preset];})")
    ok(T + 'نقرةٌ على الصورة = نقطةٌ حرة بموضعها', pt == [['free', 'L', 70, 55, False]], pt)
    p.select_option('#faceZoneSel', 'cheek'); p.wait_for_selector('[data-face-side="R"]', timeout=W)
    tap('[data-face-side="R"]'); p.wait_for_timeout(150); p.fill('#faceAmt', '3')
    inv = p.evaluate("(function(){var e=document.getElementById('faceEd').getBoundingClientRect(), z=document.querySelector('.face-ed-zone').getBoundingClientRect();return [z.left>=e.left-0.5, z.right<=e.right+0.5, e.left>=0, e.right<=innerWidth+0.5, document.documentElement.scrollWidth-innerWidth<=1];})()")
    ok(T + 'محرّرُ التسمية داخل الشاشة', all(inv), inv)
    tap('[data-face-act="done"]'); tap('#faceSaveBtn')
    p.wait_for_function("document.getElementById('faceSaveModal').classList.contains('open')", timeout=W); p.wait_for_timeout(400)
    p.click('#faceSaveGo')
    posts = lambda: [w_[2] for w_ in db.writes if w_[0] == 'ledger_sessions' and w_[1] == 'POST']
    ok(T + 'الجلسةُ تُحفظ بصورتها ونقطتُها بالاسم والجهة اللذين اختارهما الطبيب', until(p, lambda: len(posts()) == 1) and posts()[0].get('face_photo_id') == 'PH1'
       and [(q['z'], q['s'], q['a']) for q in posts()[0]['face_points']] == [('cheek', 'R', 3)], posts())
    ok(T + 'بعد الحفظ تعود المسودةُ إلى المخطط', until(p, lambda: p.evaluate("FACE.photo === null && !document.getElementById('faceSaveModal').classList.contains('open') && !!document.querySelector('#faceSvg .face-lines')")), p.evaluate("[FACE.photo, FACE.pts.length]"))   # ينتظر اكتمالَ الحفظ نفسه لا مهلةً ثابتة
    # العرض + قبل/بعد
    tap('[data-face-view="OLD1"]'); p.wait_for_timeout(400)
    v = p.evaluate("""(function(){var c=document.querySelector('.face-ba').getBoundingClientRect();
      var th=[].map.call(document.querySelectorAll('.face-ba .face-ba-th, .face-ba .face-ba-add'),function(x){var r=x.getBoundingClientRect();return r.left>=c.left-0.5&&r.right<=c.right+0.5&&r.width>=44;});
      return {img: !!document.querySelector('#faceSvg image.face-photo'), th: th, docs: document.querySelectorAll('.face-ba [data-face-doc]').length, adds: document.querySelectorAll('.face-ba [data-face-ba]').length,
              cmp: !!document.querySelector('[data-face-act="compare"]'), over: document.documentElement.scrollWidth-innerWidth};})()""")
    ok(T + 'عرضُ الجلسة على صورتها، وصورُ قبل/بعد بأزرارها داخل بطاقتها', v['img'] and v['docs'] == 2 and v['adds'] == 2 and v['cmp'] and len(v['th']) == 4 and all(v['th']) and v['over'] <= 1, v)
    # الطباعةُ على الصورة: صورةٌ معروضة ⇒ الطباعةُ داخل النقرة نفسها (iOS)، وهدفُ الطباعة يحمل الصورة
    ok(T + 'الصورةُ المعروضة تُحمَّل مسبقاً للطباعة', until(p, lambda: p.evaluate("FACE_IMG_OK[document.querySelector('#faceSvg image.face-photo').getAttribute('href')] === true")))
    sync = p.evaluate("(function(){window.__prs=0;window.print=function(){window.__prs++;window.__prh=document.getElementById('printRoot').innerHTML;};document.querySelector('[data-face-act=\"print\"]').click();return window.__prs;})()")
    ok(T + 'طباعةُ جلسةٍ على صورة: فوراً داخل النقرة، والصورةُ في الورقة', sync == 1 and 'face-photo' not in (p.evaluate("window.__prh") or 'face-photo') and '<image href=' in (p.evaluate("window.__prh") or ''), sync)
    p.evaluate("document.body.classList.remove('printing')")
    p.evaluate("window.__cmp=null;(function(){var o=SyXrayViewer.compare;SyXrayViewer.compare=function(a){window.__cmp=a.docs.map(function(d){return d.id;});};})()")
    tap('[data-face-act="compare"]'); p.wait_for_timeout(200)
    ok(T + '«مقارنة» تفتح زوجَ قبل/بعد بالعارض', p.evaluate("window.__cmp") == ['B1', 'A1'], p.evaluate("window.__cmp"))
    png = '/tmp/sy-face-up.png'; open(png, 'wb').write(_png())
    p.evaluate("FACE.up = { phase: 'after', sid: 'OLD1' }"); p.set_input_files('#faceFileIn', png)
    docs = lambda: [w_[2] for w_ in db.writes if w_[0] == 'patient_documents' and w_[1] == 'POST']
    ok(T + 'رفعُ صورة «بعد» يكتبها صورةً سريرية مربوطة بالجلسة وموسومة', until(p, lambda: len(docs()) == 1) and docs()[0].get('session_id') == 'OLD1' and docs()[0].get('face_phase') == 'after' and docs()[0].get('category') == 'clinical_photo',
       (docs(), p.evaluate("window.__toasts")))
    ok(T + '… وتظهر في خانتها', until(p, lambda: p.evaluate("document.querySelectorAll('.face-ba [data-face-doc]').length") == 3))
    ok(T + 'صفرُ خطأ JS', not errs, errs[:2]); ctx.close()
    if w != 1366: return
    # الإعدادات: مفتاحُ البوابة
    db = mk_db(); db.t['clinic_settings'][0]['portal_show_face'] = False; db.t['clinic_settings'][0]['portal_show_balance'] = False
    ctx, p, errs = new_page(b, db)
    p.goto(BASE + 'settings.html', wait_until='domcontentloaded')
    p.wait_for_function("getComputedStyle(document.getElementById('facialSection')).display !== 'none'", timeout=30000); p.wait_for_timeout(600)
    p.evaluate("loadPortalSettings()"); p.wait_for_timeout(700)
    ok('j3: مفتاحُ خرائط الوجه بالبوابة ظاهرٌ ومطفأ افتراضياً', p.evaluate("getComputedStyle(document.getElementById('ptShowFaceRow')).display") != 'none' and p.evaluate("document.getElementById('ptShowFace').checked") is False, p.evaluate("JSON.stringify([typeof CLINIC_SETTINGS_WA, CLINIC_SETTINGS_WA && CLINIC_SETTINGS_WA.portal_show_face, window.__m246Cs, !!document.getElementById('ptShowFaceRow'), document.getElementById('portalSection') && document.getElementById('portalSection').innerText.slice(0,80)])"))
    p.evaluate("document.getElementById('ptShowFace').checked = true; savePortalSettings()")
    ok('j3: حفظُ إعدادات البوابة يكتب المفتاح', until(p, lambda: db.t['clinic_settings'][0].get('portal_show_face') is True))
    ctx.close()
    db = mk_db(); db.t['clinic_settings'][0]['portal_show_balance'] = False
    ctx, p, errs = new_page(b, db)
    p.goto(BASE + 'settings.html', wait_until='domcontentloaded')
    p.wait_for_function("getComputedStyle(document.getElementById('facialSection')).display !== 'none'", timeout=30000); p.wait_for_timeout(600)
    p.evaluate("loadPortalSettings()"); p.wait_for_timeout(700)
    n0 = len(db.writes); p.evaluate("savePortalSettings()")
    until(p, lambda: any(w_[0] == 'clinic_settings' for w_ in db.writes[n0:]))
    sent = [w_[2] for w_ in db.writes[n0:] if w_[0] == 'clinic_settings']
    ok('j3: قبل عمود البوابة — المفتاحُ مخفي ولا يُرسَل', p.evaluate("getComputedStyle(document.getElementById('ptShowFaceRow')).display") == 'none' and len(sent) >= 1 and all('portal_show_face' not in (x if isinstance(x, dict) else x[0]) for x in sent), sent[:1])
    ctx.close()
    # البوابة
    for ww in (1366, 390):
        db = mk_db(sessions=[old]); portal_rpcs(db, UID); db.rpc['portal_consents'] = {'ok': True, 'items': []}
        tok = 'a' * 64; db.t['patient_portals'] = [{'id': 'PP1', 'token': tok, 'owner_id': UID, 'patient_id': 'P1', 'revoked_at': None}]
        db.rpc['portal_face_list'] = {'ok': True, 'items': [{'id': 'OLD1', 'date': '2026-11-20', 'type': 'بوتوكس', 'unit': 'u', 'total': 6, 'points': [{'x': 30, 'y': 40, 'a': 6}, {'x': 70, 'y': 40, 'a': 6}]}]}
        ctx, p, errs = new_page(b, db, ww, 800)
        p.goto(BASE + 'portal.html?t=' + tok, wait_until='domcontentloaded')
        ok('j3[portal %d]: قسمُ جلسات التجميل يظهر بخريطته' % ww, until(p, lambda: p.evaluate("document.querySelectorAll('.fc-card').length") == 1) and p.evaluate("document.querySelectorAll('.fc-card svg circle[r=\"7\"]').length") == 2
           and p.evaluate("/بوتوكس/.test(document.querySelector('.fc-card').innerText) && /6 وحدة/.test(document.querySelector('.fc-card').innerText)"), p.evaluate("document.getElementById('app').innerText.slice(0,300)"))
        ok('j3[portal %d]: بلا تمريرٍ أفقي وبلا خطأ' % ww, p.evaluate("document.documentElement.scrollWidth-innerWidth") <= 1 and not errs, errs[:2])
        ctx.close()
    db = mk_db(sessions=[old]); portal_rpcs(db, UID); db.rpc['portal_consents'] = {'ok': True, 'items': []}; tok = 'b' * 64
    db.t['patient_portals'] = [{'id': 'PP1', 'token': tok, 'owner_id': UID, 'patient_id': 'P1', 'revoked_at': None}]
    db.rpc['portal_face_list'] = {'ok': False, 'reason': 'disabled'}
    ctx, p, errs = new_page(b, db)
    p.goto(BASE + 'portal.html?t=' + tok, wait_until='domcontentloaded')
    ok('j3[portal]: المفتاحُ مطفأ ⇒ الصفحةُ كما هي بلا القسم', until(p, lambda: any(c[0] == 'portal_face_list' for c in db.rpc_calls)) and p.evaluate("document.querySelectorAll('.fc-card').length") == 0 and p.evaluate("document.getElementById('app').innerText.length") > 20 and not errs, errs[:2])
    ctx.close()

def s_j4(b, w=1366, h=768):
    """M252: بيانات المنتج — الحقول بنافذة الحفظ، التعبئةُ من آخر جلسة ومن المخزون، الصلاحيةُ المنتهية، العرضُ والتعديل."""
    T = 'j4[%d]: ' % w
    old = old_session(); old['face_meta'] = {'lot': 'LAST1', 'exp': '2030-01-31', 'dil': 2.5, 'vial': 100, 'tech': 'needle'}
    db = mk_db(sessions=[old])
    bot = next(t for t in db.t['treatments'] if t.get('treatment_key') == 'face-botox')
    db.t['treatment_materials'] = [{'id': 'M1', 'owner_id': UID, 'treatment_id': bot['id'], 'item_id': 'I1', 'qty_per_use': 1}]
    db.t['inventory_items'] = [{'id': 'I1', 'owner_id': UID, 'name': 'Botox 100', 'unit': 'وحدة', 'quantity': 300, 'is_active': True}]
    db.t['inventory_batches'] = [{'id': 'B1', 'owner_id': UID, 'item_id': 'I1', 'lot': 'STK9', 'expiry_date': '2031-06-30', 'quantity': 200, 'is_finished': False}]
    ctx, p, errs = new_page(b, db, w, h)
    open_card(p); toasts_on(p)
    p.click('#tabBtnFace'); p.wait_for_selector('#faceSvg', timeout=W)
    tap = lambda sel: (p.evaluate("document.querySelector('%s').scrollIntoView({block:'center'})" % sel), p.wait_for_timeout(120), p.click(sel))
    tap('#faceRepeatBtn'); p.wait_for_timeout(300)
    tap('#faceSaveBtn'); p.wait_for_function("document.getElementById('faceSaveModal').classList.contains('open')", timeout=W)
    ok(T + 'التعبئةُ من آخر جلسة للمنتج نفسه', until(p, lambda: p.evaluate("document.getElementById('faceCost_0_lot').value") == 'LAST1')
       and p.evaluate("[document.getElementById('faceCost_0_dil').value, document.getElementById('faceCost_0_vial').value, document.getElementById('faceCost_0_tech').value]") == ['2.5', '100', 'needle'])
    ok(T + 'دفعاتُ المخزون المربوطة معروضة', until(p, lambda: p.evaluate("getComputedStyle(document.getElementById('faceCost_0_stkG')).display !== 'none' && /STK9/.test(document.getElementById('faceCost_0_stk').innerHTML)")))
    p.select_option('#faceCost_0_stk', 'B1'); p.wait_for_timeout(150)
    ok(T + 'اختيارُ دفعةٍ من المخزون يملأ رقمها وصلاحيتها', p.evaluate("[document.getElementById('faceCost_0_lot').value, document.getElementById('faceCost_0_exp').value]") == ['STK9', '2031-06-30'])
    p.fill('#faceCost_0_dil', '1'); p.wait_for_timeout(100)
    ok(T + 'سطرُ الشرح: وحداتُ كل 0.1 مل', '10' in p.evaluate("document.getElementById('faceCost_0_mh').textContent"), p.evaluate("document.getElementById('faceCost_0_mh').textContent"))
    box = p.evaluate("""(function(){var m=document.querySelector('#faceSaveModal .modal-box').getBoundingClientRect();
      return [].map.call(document.querySelectorAll('#faceSaveRows .face-meta input, #faceSaveRows .face-meta select'),function(x){var r=x.getBoundingClientRect();return r.left>=m.left-0.5&&r.right<=m.right+0.5&&r.height>=36;});})()""")
    ok(T + 'حقولُ المنتج داخل النافذة وبحجم لمسٍ مريح', len(box) >= 6 and all(box), box)
    # منتهي الصلاحية ⇒ سؤال؛ الرفضُ لا يكتب
    p.fill('#faceCost_0_exp', '2020-01-01')
    posts = lambda: [w_[2] for w_ in db.writes if w_[0] == 'ledger_sessions' and w_[1] == 'POST']
    p.click('#faceSaveGo')
    ok(T + 'منتجٌ منتهي الصلاحية يُسأل عنه قبل الحفظ', until(p, lambda: p.evaluate("!!document.querySelector('.sy-dialog')")))
    p.click('.sy-dialog .btn-sy-cancel'); p.wait_for_timeout(300)
    ok(T + 'الرفضُ لا يكتب شيئاً', not posts())
    p.fill('#faceCost_0_exp', '2031-06-30'); p.click('#faceSaveGo')
    ok(T + 'الجلسةُ تُحفظ ببيانات منتجها', until(p, lambda: len(posts()) == 1) and posts()[0].get('face_meta') == {'lot': 'STK9', 'exp': '2031-06-30', 'dil': 1, 'vial': 100, 'tech': 'needle'}, posts())
    p.wait_for_timeout(600)
    if p.evaluate("document.getElementById('matDeductModal').classList.contains('open')"): p.click('#matDeductModal .btn-cancel-m'); p.wait_for_timeout(300)
    # العرض والتعديل
    tap('[data-face-view="OLD1"]'); p.wait_for_selector('.face-metav', timeout=W)
    v = p.evaluate("document.querySelector('.face-metav').innerText")
    ok(T + 'عرضُ الجلسة يُظهر بيانات منتجها', 'LAST1' in v and '2.5' in v and '4' in v, v[:200])
    tap('[data-face-act="meta"]'); p.wait_for_function("document.getElementById('faceMetaModal').classList.contains('open')", timeout=W)
    p.fill('#faceMe_lot', 'FIX7'); n0 = len(db.writes)
    p.click('#faceMetaModal .btn-save-m')
    pat = lambda: [w_ for w_ in db.writes[n0:] if w_[0] == 'ledger_sessions' and w_[1] == 'PATCH']
    ok(T + 'التعديلُ يكتب بيانات المنتج وحدها', until(p, lambda: len(pat()) == 1) and list(pat()[0][2].keys()) == ['face_meta'] and pat()[0][2]['face_meta']['lot'] == 'FIX7', [x[2] for x in pat()])
    ok(T + 'ويظهر فوراً', until(p, lambda: 'FIX7' in p.evaluate("(document.querySelector('.face-metav')||{}).innerText||''")))
    over = p.evaluate("document.documentElement.scrollWidth - innerWidth")
    ok(T + 'بلا تمريرٍ أفقي', over <= 1, over)
    ok(T + 'صفرُ خطأ JS', not errs, errs[:2]); ctx.close()

PLACE_JS = """(function(){var c=document.getElementById('faceCanvas').getBoundingClientRect(), e=document.getElementById('faceEd').getBoundingClientRect(),
  l=document.querySelector('#faceBody .face-side-panel').getBoundingClientRect();
  return {cv:c.top, beside: (e.right <= c.left + 0.5 || e.left >= c.right - 0.5) && e.top < c.bottom, underList: e.top >= l.bottom - 0.5,
          under: e.top > c.top && e.top <= c.bottom + 24, edIn: e.top >= 0 && e.bottom <= innerHeight + 0.5,
          fullW: Math.abs(e.width - c.width) < 2, listAfterEd: l.top - c.bottom >= e.height};})()"""

HEAD_JS = """(function(){var bs=[].filter.call(document.querySelectorAll('#tab-face .face-head-acts .hist-btn'),function(b){return getComputedStyle(b).display!=='none';}),
  t=bs.map(function(b){return Math.round(b.getBoundingClientRect().top);}), hh=bs.map(function(b){return b.getBoundingClientRect().height;});
  return {n: bs.length, oneRow: t.every(function(x){return Math.abs(x-t[0])<1;}), tall: hh.every(function(x){return x>=43.5;}),
          h: Math.round(document.querySelector('#tab-face .face-head').getBoundingClientRect().height)};})()"""

def s_k1(b, w=1366, h=768, theme='light', lang='ar'):
    """v2: الوجهُ الجديد — نقاطٌ فقط بلا أسماء ثابتة؛ الاسمُ فقاعةٌ بالمرور (الفأرة) أو لحظةً بعد اللمس (الهاتف) · الداكنُ
    بألوانه · الطباعةُ من الداكن على ورقٍ فاتح وبمعرّفاتها الخاصة."""
    T = 'k1[%d %s %s]: ' % (w, theme, lang)
    db = mk_db(sessions=[old_session()]); ctx, p, errs = new_page(b, db, w, h, theme=theme, lang=lang)
    open_card(p)
    p.click('#tabBtnFace'); p.wait_for_selector('#faceSvg', timeout=W)
    st = p.evaluate("""(function(){var s=document.getElementById('faceSvg');return {pre: s.querySelectorAll('[data-face-preset]').length, texts: s.querySelectorAll('text').length, side: s.querySelectorAll('text.face-side').length,
      titles: s.querySelectorAll('title').length, named: s.querySelectorAll('[data-face-preset][data-face-name][data-face-name-en]').length,
      skin: getComputedStyle(s.querySelector('#syfSkin stop')).stopColor, ink: getComputedStyle(s.querySelector('.syf-k')).stroke, bg: getComputedStyle(document.getElementById('faceCanvas')).backgroundColor,
      drop: getComputedStyle(s.querySelector('.face-lines > path')).fill, plate: getComputedStyle(s).backgroundImage};})()""")
    ok(T + 'المواضعُ الـ28 كلُّها، ولا كتابةَ على الرسم غير «يمين/يسار المريض»', st['pre'] == 28 and st['texts'] == 2 and st['side'] == 2 and st['titles'] == 0 and st['named'] == 28, st)
    dark = theme == 'dark'
    ok(T + 'الوجهُ نفسُه بالفاتح والداكن (مجسَّمٌ أبيض بخطوطه)', st['skin'] == 'rgb(255, 255, 255)' and st['ink'] == 'rgb(143, 124, 100)' and st['ink'] != st['bg'], st)
    ok(T + 'اللوحةُ خلفه وظلُّه عليها يتبعان الوضع', st['drop'] == ('rgb(0, 0, 0)' if dark else 'rgb(167, 157, 146)') and (('rgb(26, 34, 48)' if dark else 'rgb(251, 250, 248)') in st['plate']), st)
    want = 'Tear trough (right)' if lang == 'en' else 'أخدود الدمع (يمين)'
    p.evaluate("document.getElementById('faceSvg').scrollIntoView({block:'center'})"); p.wait_for_timeout(200)
    def bub():
        return p.evaluate("""(function(){var b=document.getElementById('faceBub'), cv=document.getElementById('faceCanvas').getBoundingClientRect();
          if(!b||b.hidden) return {shown:false};
          var r=b.getBoundingClientRect();return {shown:true, text:b.textContent, inCv: r.left>=cv.left-0.5&&r.right<=cv.right+0.5&&r.top>=cv.top-0.5, inScr: r.left>=0&&r.right<=innerWidth+0.5};})()""")
    if w >= 800:
        p.locator('[data-face-preset="tear|R"] .face-hit').hover(); p.wait_for_timeout(150)
        b1 = bub(); ring = p.evaluate("document.querySelector('[data-face-preset=\"tear|R\"] .face-ring').getBoundingClientRect().top")
        bb = p.evaluate("document.getElementById('faceBub').getBoundingClientRect().bottom")
        ok(T + 'المرورُ على النقطة يُظهر اسمَها فوقها داخل اللوحة', b1.get('shown') and b1.get('text') == want and b1.get('inCv') and bb <= ring + 0.5, [b1, bb, ring])
        p.mouse.move(2, 2); p.wait_for_timeout(150)
        ok(T + 'ومغادرتُها تُخفيه', not bub()['shown'])
        c0 = p.evaluate("document.getElementById('faceCanvas').getBoundingClientRect().top")
        p.locator('[data-face-preset="masseter|L"] .face-hit').click(force=True); p.wait_for_selector('#faceAmt', timeout=W); p.wait_for_timeout(350)
        pl = p.evaluate(PLACE_JS)
        ok(T + 'وضعُ نقطة لا يحرّك الصفحة، والمحرّرُ بجانب الوجه تحت قائمة النقاط', abs(pl['cv'] - c0) < 1 and pl['beside'] and pl['underList'] and pl['edIn'], [c0, pl])
        b2 = bub()
        ok(T + 'النقرُ يضيف النقطة ويُبقي اسمَها ظاهراً عليها (زاوية الفك)', b2.get('shown') and b2.get('text', '').startswith('Jaw angle (left)' if lang == 'en' else 'زاوية الفك (يسار)'), b2)
    else:
        # الوجهُ بأسفل الشاشة: موضعُ المحرّر الطبيعي تحته خارجَها — فلا يُرى إلا لاصقاً (فحصٌ حتميّ لا يتعلّق بارتفاع ما فوق اللوحة)
        p.evaluate("document.getElementById('faceCanvas').scrollIntoView({block:'end'})"); p.wait_for_timeout(150)
        rect = "JSON.stringify(document.querySelector('[data-face-preset=\"bunny|L\"] .face-hit').getBoundingClientRect())"
        prev = [None]
        def steady():   # اللمسُ بعد سكون الصفحة (التمريرُ الناعم والتحميلُ المتأخر يحرّكانها تحت الإصبع)
            r = p.evaluate(rect); same = r == prev[0]; prev[0] = r; return same
        until(p, steady, 3000)
        c0 = p.evaluate("document.getElementById('faceCanvas').getBoundingClientRect().top"); h0 = p.evaluate(HEAD_JS)
        p.locator('[data-face-preset="bunny|L"] .face-hit').tap(force=True); p.wait_for_selector('#faceAmt', timeout=W); p.wait_for_timeout(350)
        pl = p.evaluate(PLACE_JS); h1 = p.evaluate(HEAD_JS)
        # «تكرار آخر جلسة» ← «مسح النقاط»: الرأسُ صفٌّ واحد بأزرارٍ بارتفاعٍ ثابت قبلها وبعدها (فحصٌ لا يتعلّق بعرض الخط)
        ok(T + 'رأسُ التبويب صفٌّ واحدٌ ثابتُ الارتفاع قبل أول نقطة وبعدها', h0['n'] >= 2 and h1['n'] >= 2 and h0['oneRow'] and h1['oneRow'] and h0['tall'] and h1['tall'] and h0['h'] == h1['h'], [h0, h1])
        ok(T + 'اللمسُ لا يحرّك الصفحة، والمحرّرُ تحت الوجه مباشرةً أو لاصقٌ بأسفل الشاشة — ظاهرٌ كلُّه', abs(pl['cv'] - c0) < 1 and pl['under'] and pl['edIn'] and pl['fullW'] and pl['listAfterEd'], [c0, pl])
        b1 = bub()
        ok(T + 'اللمسُ يُظهر اسمَ النقطة داخل الشاشة', b1.get('shown') and b1.get('text', '').startswith('Bunny lines (left)' if lang == 'en' else 'خطوط الأنف (يسار)') and b1.get('inScr') and b1.get('inCv'), b1)
        ok(T + 'ثم يختفي وحده بعد لحظة', until(p, lambda: not bub()['shown'], 3500))
    # الطباعة: ورقٌ فاتح حتى من الداكن، ورسمُها بمعرّفاته
    p.evaluate("window.print=function(){window.__printed=(window.__printed||0)+1}; facePrint('OLD1')"); p.wait_for_timeout(200)
    pr = p.evaluate("""(function(){var r=document.getElementById('printRoot'), st=r.querySelector('#syfpSkin stop');
      var d=r.querySelector('.face-lines > path');
      return {n: window.__printed||0, skin: st?getComputedStyle(st).stopColor:'', drop: d?getComputedStyle(d).fill:'', shared: /url\\(#syfSkin\\)/.test(r.innerHTML)};})()""")
    ok(T + 'الطباعةُ بمعرّفاتها الخاصة، وظلُّ الوجه فاتحٌ على الورق حتى من الداكن', pr['n'] == 1 and pr['skin'] == 'rgb(255, 255, 255)' and pr['drop'] == 'rgb(167, 157, 146)' and not pr['shared'], pr)
    ok(T + 'صفرُ خطأ JS', not errs, errs[:2]); ctx.close()

def s_k1_both(b):
    s_k1(b)                            # لابتوب فاتح/عربي: المرور · المحرّرُ بجانب الوجه
    s_k1(b, 390, 844, 'dark', 'en')    # هاتف داكن/إنجليزي: اللمس · المحرّرُ تحت الوجه لاصقاً · الوجهُ نفسُه بالداكن

SCEN = {'k1': s_k1_both, 'card': s_card, 'off': s_off, 'nocol': s_nocol, 'ro': s_ro, 'tx': s_tx, 'set': s_set, 'stall': s_stall, 'phone': s_phone, 'en': s_en, 'j2': s_j2, 'j3': s_j3, 'j4': s_j4}
MUTANTS = [
  ('الجلسةُ تُحفظ بلا نقاطها', 'card', 'pp-face.js', "      face_points: p.row.pts\n", "      face_points: null\n"),
  ('نقاطُ المنتجين على كل جلسة', 'card', 'pp-face.js', "var pts = faceCorePts(facePtsOf(t.id), t.face_unit);\n    if (pts.length) rows.push", "var pts = faceCorePts(FACE.pts, t.face_unit);\n    if (pts.length) rows.push"),
  ('التكلفةُ المقترحة تتجاهل المجموع', 'card', 'face-core.js', "var c = (tr && tr.face_per_unit === true) ? p * num(totalAmount) : p;", "var c = p;"),
  ('النقطةُ لا تُفتح بالنقر عليها', 'card', 'pp-face.js', "FACE.sel = el.getAttribute('data-face-pt');\n    var sp = faceSelPoint();", "FACE.sel = null;\n    var sp = faceSelPoint();"),
  ('شريحةُ الجلسات لا تفتح الخريطة', 'card', 'pp-face.js', "function faceShowSession(id) {\n  FACE.view = id;", "function faceShowSession(id) {\n  FACE.view = null;"),
  ('علاجاتُ الوجه بنافذة السن', 'card', 'pp-core.js', "TREATMENTS = _allTx.filter(function(t){ return !_ppIsFaceTx(t); });", "TREATMENTS = _allTx.map(function(t){ return t.face_unit ? Object.assign({}, t, { target_part: 'crown' }) : t; });"),
  ('التبويبُ ظاهرٌ والميزةُ مطفأة', 'off', 'pp-face.js', "function faceHasUi() { return FACE.on || faceSessions().length > 0; }", "function faceHasUi() { return true; }"),
  ('الجلساتُ السابقة تختفي بالإطفاء', 'off', 'pp-face.js', "function faceHasUi() { return FACE.on || faceSessions().length > 0; }", "function faceHasUi() { return FACE.on; }"),
  ('العرضُ يحمل مواضعَ التسجيل', 'off', 'pp-face.js', "var C = faceC(), viewing = !!FACE.view, canEdit = !viewing && faceWritable() && !!faceActiveTx();", "var C = faceC(), viewing = !!FACE.view, canEdit = true;"),
  ('صفُّ الإعدادات بلا العمود يُعدّ تفعيلاً', 'nocol', 'pp-face.js', "FACE.on = !!(r && !r.error && r.data && r.data.facial_enabled === true);", "FACE.on = !!(r && !r.error && r.data);"),
  ('وضعُ القراءة يسجّل', 'ro', 'pp-face.js', "function faceWritable() {\n  if (window.SyDentSub && typeof window.SyDentSub.isReadOnly === 'function' && window.SyDentSub.isReadOnly()) return false;", "function faceWritable() {"),
  ('حذفُ الجلسة ظاهرٌ بوضع القراءة', 'ro', 'pp-face.js', "<button type=\"button\" class=\"sy-act sy-act-danger\" data-sub-write data-face-del=", "<button type=\"button\" class=\"sy-act sy-act-danger\" data-face-del="),
  ('بلاطةُ الوجه بلا تفعيل', 'tx', 'treatments.html', "function faceUiOn() { return !!window.__m243T && (window.__faceOn === true || window.__faceAny === true); }", "function faceUiOn() { return !!window.__m243T; }"),
  ('علاجُ الوجه يُحفظ بلا وسمه', 'tx', 'treatments.html', "if (window.__m243T) { insertPayload.face_unit = faceUnit; insertPayload.face_per_unit = facePerUnit; }  // M243-gated", ""),
  ('التصنيفُ لا يختار بلاطتَه', 'tx', 'treatments.html', "document.getElementById('tCategory').addEventListener('change', faceCoupleFromCategory);   /* M243 */", ""),
  ('البلاطةُ لا تُخرج التصنيف', 'tx', 'treatments.html', "    faceCoupleFromTarget();   /* M243 */", ""),
  ('التفعيلُ بلا علاجاته', 'set', 'settings.html', "if (val && window.SyFaceCore) {", "if (false) {"),
  ('العلاجاتُ تتكرر بكل تفعيل', 'set', 'face-core.js', "if (haveKey[t.treatment_key] || haveName[t.name]) return;", ""),
  ('IndexedDB المعلّق بلا مهلة', 'stall', 'supabase-init.js', "var IDB_OPEN_MS = 2000, IDB_READ_MS = 2000", "var IDB_OPEN_MS = 9e9, IDB_READ_MS = 9e9"),
  ('الإعداداتُ تنتظر الغرفَ قبل قسم العيادة', 'stall', 'settings.html', "  var _apptChain = (async function", "  var _apptChain = await (async function"),
  ('قسمُ الإعدادات ظاهرٌ قبل الهجرة', 'set', 'settings.html', "if (_fcSec) _fcSec.style.display = _fcHas ? '' : 'none';", "if (_fcSec) _fcSec.style.display = '';"),
  ('المحرّر يخرج عن شاشة الهاتف', 'phone', 'patient-profile.css', ".face-amt-in{flex:1;min-width:0;", ".face-amt-in{flex:1;min-width:420px;"),
  ('منطقةُ اللمس صغيرة', 'phone', 'pp-face.js', "r=\"12\" fill=\"transparent\"/>'\n        + '<circle class=\"face-ring\"", "r=\"5\" fill=\"transparent\"/>'\n        + '<circle class=\"face-ring\""),
  ('اسمُ المنطقة يبقى عربياً', 'en', 'pp-face.js', "return '<span data-en=\"' + faceEsc(C.zoneLabel(z, s, true)) + '\">' + faceEsc(C.zoneLabel(z, s, false)) + '</span>'; }", "return '<span>' + faceEsc(C.zoneLabel(z, s, false)) + '</span>'; }"),
  ('نصُّ النافذة بلا ترجمة', 'en', 'i18n-en.js', "'حفظ جلسة تجميل الوجه': 'Save facial aesthetics session',", ""),
  ('المخطّطةُ تُحفظ منجزة', 'j2', 'pp-face.js', "var status = (FACE.status === 'planned') ? 'planned' : 'completed';", "var status = 'completed';"),
  ('الحالةُ تعلق بين فتحٍ وآخر', 'j2', 'pp-face.js', "  faceSetStatus('completed');   /* كلُّ فتحٍ يبدأ منجزاً */\n", ""),
  ('خصمُ المواد بلا مجموع الجلسة', 'j2', 'patient-profile.html', "if (_matScale && window.SyFaceCore.unitMatches(it.unit, _matScale.unit)) per =", "if (false) per ="),
  ('المنجزةُ لا تطلب موادَّها', 'j2', 'pp-face.js', "  if (status === 'completed') {\n    faceMatRun(", "  if (false) {\n    faceMatRun("),
  ('التكرارُ يضيّع الكميات', 'j2', 'pp-face.js', "var a = C.cleanAmount(q.a, x.t.face_unit); if (!(a > 0)) return;", "var a = 1;"),
  ('الطباعةُ لا تملأ هدفها', 'j2', 'pp-face.js', "  root.innerHTML = facePrintHtml(s);\n", ""),
  ('زرُّ التكرار ظاهرٌ والمسودةُ ممتلئة', 'j2', 'pp-face.js', "(drafting && !FACE.pts.length && faceLastIds().length) ? '' : 'none';", "(drafting && faceLastIds().length) ? '' : 'none';"),
  ('التذكيرُ لا يُحفظ مع العلاج', 'tx', 'treatments.html', "      if (window.__m244T) insertPayload.recall_months = faceRecall;  // M244-gated\n", ""),
  ('تذكيرٌ خارج المدى يُقبل', 'tx', 'treatments.html', "|| _rcN < 1 || _rcN > 36) { showToast(", "|| _rcN < 1 || _rcN > 99) { showToast("),
  ('حقلُ التذكير ظاهرٌ قبل عموده', 'tx', 'treatments.html', "if (rw) rw.style.display = window.__m244T ? '' : 'none';", "if (rw) rw.style.display = '';"),
  ('المواضعُ الجاهزة فوق الصورة', 'j3', 'pp-face.js', "  if (canEdit && !bg) {", "  if (canEdit) {"),
  ('نقرةُ الصورة تُسمّى من المخطط', 'j3', 'pp-face.js', "var nz = onPhoto ? { z: faceC().FREE.k, s: faceC().sideOfX(x) } : faceC().nearest(x, y);", "var nz = faceC().nearest(x, y);"),
  ('الجلسةُ تُحفظ بلا صورتها', 'j3', 'pp-face.js', "if (FACE.m246 && bgSave) payload.face_photo_id = bgSave.id;", ""),
  ('تسميةُ المنطقة لا تُحفظ', 'j3', 'pp-face.js', "  else if (ev.target && ev.target.id === 'faceZoneSel') faceSetZone(ev.target.value);\n", ""),
  ('صورةُ «بعد» بلا وسمها', 'j3', 'supabase-init.js', "docRow.face_phase = opts.facePhase;", "void 0;"),
  ('المسودةُ تبقى على الصورة بعد الحفظ', 'j3', 'pp-face.js', "  if (!FACE.pts.length) FACE.photo = null;", "  "),
  ('أشعةٌ بين صور الخلفية', 'j3', 'pp-face.js', "function faceIsPhoto(d) { return !!(d && d.category === 'clinical_photo' && ", "function faceIsPhoto(d) { return !!(d && "),
  ('مفتاحُ البوابة لا يُحفظ', 'j3', 'settings.html', "  if (window.__m246Cs) payload.portal_show_face = document.getElementById('ptShowFace').checked;", "  "),
  ('قسمُ البوابة بلا نقاطه', 'j3', 'portal.html', """    h += '<circle cx="' + (Math.round(x * 300) / 100)""", """    h += '<g data-x="' + (Math.round(x * 300) / 100)"""),
  ('الاسمُ مكتوبٌ على الرسم', 'k1', 'pp-face.js', "+ '\" cy=\"' + faceVy(p.y) + '\" r=\"2\"/></g>';", "+ '\" cy=\"' + faceVy(p.y) + '\" r=\"2\"/><text>' + faceEsc(la) + '</text></g>';"),
  ('المرورُ لا يُظهر الاسم', 'k1', 'pp-face.js', "      body.addEventListener('pointerover', faceBubOver);\n", ""),
  ('الاسمُ لا يختفي بالمغادرة', 'k1', 'pp-face.js', "if (g && !g.contains(ev.relatedTarget)) faceBubHide();", "void 0;"),
  ('النقرُ يُخفي الاسم', 'k1', 'pp-face.js', "      body.addEventListener('click', faceBubAfterClick);   /* بعد faceOnClick: الرسمُ الجديد قائم */\n", ""),
  ('المحرّرُ بعيدٌ تحت الوجه (لابتوب)', 'k1', 'patient-profile.css', '.face-grid>.face-ed-slot{grid-column:2;grid-row:2;min-width:0;}', '.face-grid>.face-ed-slot{grid-column:1 / span 2;grid-row:3;min-width:0;}'),
  ('المحرّرُ خارج الشبكة تحت الوجه', 'k1', 'pp-face.js', "+ '<div id=\"faceEdSlot\" class=\"face-ed-slot\">' + faceEditorHtml() + '</div></div>';", "+ '</div><div id=\"faceEdSlot\" class=\"face-ed-slot\">' + faceEditorHtml() + '</div>';"),
  ('المحرّرُ لا يلصق بأسفل الشاشة (هاتف)', 'k1', 'patient-profile.css', '  .face-grid>.face-ed-slot{position:sticky;bottom:72px;z-index:5;}', '  .face-grid>.face-ed-slot{position:relative;bottom:72px;z-index:5;}'),
  ('رأسُ التبويب يلفّ فتقفز الصفحة (هاتف)', 'k1', 'patient-profile.css', "  .face-head-acts{margin-inline-start:0;width:100%;display:grid;grid-auto-flow:column;grid-auto-columns:minmax(0,1fr);}\n  .face-head-acts .hist-btn{min-height:44px;min-width:0;white-space:normal;line-height:1.25;padding:4px 6px;font-size:12px;}", "  .face-head-acts{margin-inline-start:0;width:100%;}\n  .face-head-acts .hist-btn{flex:1;min-height:38px;white-space:nowrap;padding:5px 6px;font-size:12px;}"),
  ('المحرّرُ بعد قائمة النقاط (هاتف)', 'k1', 'patient-profile.css', '  .face-grid>.face-ed-slot{order:2;}', '  .face-grid>.face-ed-slot{order:4;}'),
  ('الوجهُ يتلوّن بالداكن', 'k1', 'patient-profile.css', ':root[data-theme="dark"]{--fa-drop:#000000;', ':root[data-theme="dark"]{--fa-skin1:#2a2c33;--fa-ink:#cdbfae;--fa-drop:#000000;'),
  ('ظلُّ الورق داكنٌ من الوضع الداكن', 'k1', 'patient-profile.css', '#printRoot{--fa-drop:#a79d92;}', '#printRootx{--fa-drop:#a79d92;}'),
  ('الطباعةُ بمعرّفات التبويب', 'k1', 'pp-face.js', "faceSvgFace().split('syf').join('syfp')", "faceSvgFace()"),
  ('حقولُ الوجه بصفٍّ واحد مختلط', 'tx', 'treatments.html', '          </div>\n          <div class="form-group">\n            <label class="tgl">\n              <span class="tgl-txt">\n                <span class="tgl-t">السعر للوحدة</span>', '          <div class="form-group">\n            <label class="tgl">\n              <span class="tgl-txt">\n                <span class="tgl-t">السعر للوحدة</span>'),
  ('اللونُ بنصف الصف لعلاج الوجه', 'tx', 'treatments.html', "if (sc) sc.classList.toggle('fr-one', isFace || !window.__m146T);", "void 0;"),
  ('مفتاحُ المخبر ظاهرٌ لعلاج الوجه', 'tx', 'treatments.html', "if (lw) lw.style.display = isFace ? 'none' : '';", "void 0;"),
  ('علاجُ الوجه يُحفظ «يحتاج مخبراً»', 'tx', 'treatments.html', "acceptsUnits = false; needsLab = false; labDays = null; }", "acceptsUnits = false; }"),
  ('عنوانُ القسم لا يتبع الوجه', 'tx', 'treatments.html', "if (h2) h2.textContent = isFace ? 'على خريطة الوجه' : 'على مخطط الأسنان';", "void 0;"),
  ('سطرُ الحساب بلا وحدة', 'card', 'pp-face.js', "' <span data-en=\"' + U.en + '\">' + U.ar + '</span></bdi>'", "'</bdi>'"),
  ('بيانات المنتج لا تُحفظ', 'j4', 'pp-face.js', "if (FACE.m252 && p.meta) payload.face_meta = p.meta;", ""),
  ('لا تعبئة من آخر جلسة', 'j4', 'pp-face.js', "        faceMetaFill(r.costId, m, true); faceMetaHint(r.costId);", "        void m;"),
  ('دفعاتُ المخزون لا تظهر', 'j4', 'pp-face.js', "  sel.innerHTML = h; grp.style.display = '';", "  sel.innerHTML = h;"),
  ('المنتهي يُحفظ بلا سؤال', 'j4', 'pp-face.js', "    if (exp.length && !await SyDialog.confirm(", "    if (false && !await SyDialog.confirm("),
  ('التعديلُ يكتب أكثر من بيانات المنتج', 'j4', 'pp-face.js', ".update({ face_meta: mc.meta })", ".update({ face_meta: mc.meta, notes: s.notes || null })"),
]

with sync_playwright() as pw:
    b = pw.chromium.launch()
    if not SELF:
        only = [a for a in sys.argv[1:] if a in SCEN]
        for name in (only or list(SCEN)):
            try: SCEN[name](b)
            except Exception as e: ok(name + ': السيناريو أكمل بلا استثناء', False, repr(e)[:300])
            while CTXS:
                try: CTXS.pop().close()
                except Exception: pass
        if not only:
            try: s_card(b, 390, 844)   # المسارُ الكامل على الهاتف
            except Exception as e: ok('card[390]: السيناريو أكمل بلا استثناء', False, repr(e)[:300])
            try: s_j2(b, 390, 844)   # ج2 على الهاتف
            except Exception as e: ok('j2[390]: السيناريو أكمل بلا استثناء', False, repr(e)[:300])
            try: s_j3(b, 390, 844)   # ج3 على الهاتف
            except Exception as e: ok('j3[390]: السيناريو أكمل بلا استثناء', False, repr(e)[:300])
            try: s_j4(b, 390, 844)   # M252 على الهاتف
            except Exception as e: ok('j4[390]: السيناريو أكمل بلا استثناء', False, repr(e)[:300])
            for args in [(390, 844, 'light', 'ar'), (1366, 768, 'dark', 'en')]:   # v2: الهاتف · الداكن · الإنجليزية
                try: s_k1(b, *args)
                except Exception as e: ok('k1%s: السيناريو أكمل بلا استثناء' % (args,), False, repr(e)[:300])
        b.close()
        for f in FAILS: print('FAIL', f)
        print(('✅' if not FAILS else '❌') + ' خريطة الوجه على الصفحات الحقيقية: ' + str(N[0] - len(FAILS)) + '/' + str(N[0]) + ((' — ' + ' ‖ '.join(str(f)[:160] for f in FAILS[:4])) if FAILS else ''))   # الفاشلُ بالسطر الأخير: validate.sh لا يعرض غيره
        sys.exit(0 if not FAILS else 1)
    bit = 0; alive = []
    only = [a for a in sys.argv[1:] if a in SCEN]
    if only: MUTANTS = [m for m in MUTANTS if m[1] in only]
    dead = [t for t, sc, f, a, r in MUTANTS if a not in open(os.path.join(ROOT, f), encoding='utf-8').read()]
    if dead:
        for t in dead: print('  ✗ طفرةٌ بلا مرساة:', t)
        print('❌ خريطة الوجه على الصفحات الحقيقية: %d طفرة بلا مرساة' % len(dead)); sys.exit(1)
    T0 = time.time()
    for title, scen, fname, a, r in MUTANTS:
        MUT.clear(); MUT[fname] = (a, r); FAILS.clear(); N[0] = 0
        try: SCEN[scen](b)
        except Exception as e: FAILS.append('exception ' + repr(e)[:120])
        while CTXS:
            try: CTXS.pop().close()
            except Exception: pass
        if FAILS: bit += 1
        else: print('  ✗ طفرةٌ لم تعضّ:', title); alive.append(title)
        if '--times' in sys.argv: print('   %5.1fs  %s  ← %s' % (time.time() - T0, title, (FAILS or [''])[0][:70]))
        T0 = time.time()
    b.close()
    # السطرُ الأخير وحده يصل سجلَّ CI (validate.sh | tail -1): يسمّي الطفراتِ الناجية
    print(('✅' if bit == len(MUTANTS) else '❌') + ' خريطة الوجه على الصفحات الحقيقية: %d/%d طفرات تعضّ' % (bit, len(MUTANTS)) + ((' — لم تعضّ: ' + ' ‖ '.join(alive)) if alive else ''))
    sys.exit(0 if bit == len(MUTANTS) else 1)
