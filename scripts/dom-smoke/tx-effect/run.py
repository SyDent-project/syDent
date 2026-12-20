#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""ج1 (11/12/2026) — «الأثر على المخطط» بصفحة العلاجات على متصفحٍ حقيقي فوق القاعدة الوهمية (e2e/backend.py).
يكمّل prove-tx-effect.js (القاموس والمنطق) بما لا يراه إلا متصفح:
  flow  — الشريطُ يعدّ غيرَ المستعمَل وحده · «لاحقاً» يخفيه حتى يتغيّر ما يُقترح · النافذة: «مقترح» مُعبّأ ·
          المستعمَلُ والمحميّ مقفلان · تغييرُ صفٍّ مستعمَل يعود ويُقفل · «حفظ» يكتب المتغيّرَ وحده بوسومه · الشريطُ يختفي
  add   — نافذة «علاج جديد»: الاسمُ يغلب التصنيف · اختيارُ الطبيب بيده لا يُمسّ
  ro    — الاشتراك للقراءة: لا شريط ولا نافذة
  looks — حاسوب/هاتف × فاتح/داكن × عربي/إنجليزي: لا خطأ · لا تمرير أفقي · الأزرار داخل النافذة · الترجمة
--self-test: كلُّ طفرةٍ (ملفٌ يُخدَّم معدَّلاً) يجب أن تُسقط سيناريو."""
import os, sys, json, time, re
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'e2e'))
try:
    from playwright.sync_api import sync_playwright
except ImportError:
    print('⏭️  playwright غير مثبت — تخطّي مثبت «الأثر على المخطط»'); sys.exit(0)
from backend import *
SELF = '--self-test' in sys.argv
SHOTS = os.environ.get('TXE_SHOTS')   # مجلدٌ لحفظ لقطات المراجعة البصرية (اختياري)
PORT = 8866 + (1 if SELF else 0)
serve(PORT)
BASE = 'http://127.0.0.1:%d/' % PORT
FAILS, N, CTXS, MUT = [], [0], [], {}
class Bite(Exception): pass
def ok(tag, c, info=''):
    N[0] += 1
    if not c:
        FAILS.append(tag + (' — ' + str(info)[:300] if info != '' else ''))
        if SELF: raise Bite(tag)

def mk_db(ro=False, mat=True):
    db = base_db()
    for r in db.t['treatments']:
        for k in ('root_post', 'denture_svc', 'multi_visit', 'pulpotomy', 'face_unit'): r.setdefault(k, None)
        if mat: r.setdefault('material', 'zirconia' if r['name'] == 'تاج زركون' else None)
        r.setdefault('accepts_units', False)
    add = lambda i, key, name, tp, cat: db.t['treatments'].append({'id': i, 'doctor_id': UID, 'treatment_key': key, 'name': name, 'label': name[0],
        'fill': '#c44dff', 'stroke': '#8936b3', 'price': 0, 'builtin': False, 'needs_lab': False, 'target_part': tp, 'category': cat,
        'sort_order': 100 + len(db.t['treatments']),   # ثلاثُ خاناتٍ دائماً: القاعدةُ الوهمية ترتّب الأعمدةَ نصّاً («100» قبل «99») — الكتالوجُ بلغ 48 صفاً (M283) فعبرت القيمُ حدَّ الخانتين 'post_extraction': False, 'dentition_scope': 'all', 'root_post': None, 'denture_svc': None,
        'multi_visit': None, 'pulpotomy': None, 'face_unit': None, 'accepts_units': False, 'is_active': True})
    if mat:
        add('X5', 'custom_905', 'تاج مؤقت', 'crown_full', 'prosthodontics')
        for r in db.t['treatments']: r.setdefault('material', None)
        db.t['treatments'][-1]['material'] = 'temp'
    add('X1', 'custom_901', 'جسر زيركون', 'crown_full', 'prosthodontics')     # مقترح: جسر
    add('X2', 'custom_902', 'حشوة عصب مؤقتة', 'crown', 'restorative')       # مقترح: جذر
    add('X3', 'custom_903', 'تاج إيماكس', 'crown', 'prosth_cosmetic')       # مستعمَل ⇒ ثابت بلا اقتراح
    add('X4', 'custom_904', 'خدمة خاصة', 'whole', 'other')                  # لا اقتراح
    db.t['teeth_status'] = [{'doctor_id': UID, 'patient_id': 'P1', 'tooth_num': '21', 'surface': 'O', 'treatment_key': 'custom_903', 'status': 'completed'}]
    db.t['ledger_sessions'] = []; db.t['appointments'] = []
    if ro: db.rpc['my_subscription_state'] = {'level': 'read', 'plan': 'pro', 'status': 'expired'}
    return db

def ctx_for(b, db, w=1366, h=768, theme='light', lang='ar'):
    ctx = context(b, db, w, h, theme, lang); CTXS.append(ctx)
    def serve_mut(rt):
        name = rt.request.url.split('?')[0].split('/')[-1]
        if name in MUT:
            s = open(os.path.join(ROOT, name), encoding='utf-8').read(); a, r = MUT[name]
            if a not in s: raise RuntimeError('طفرةٌ بلا مرساة: ' + name)
            ct = 'text/html; charset=utf-8' if name.endswith('.html') else 'application/javascript; charset=utf-8'
            return rt.fulfill(status=200, content_type=ct, body=s.replace(a, r, 1))
        return rt.fallback()
    ctx.route('http://127.0.0.1:%d/**' % PORT, serve_mut)
    return ctx

def open_page(b, db, w=1366, h=768, theme='light', lang='ar'):
    ctx = ctx_for(b, db, w, h, theme, lang)
    p = ctx.new_page(); p.set_default_timeout(15000); errs = []
    p.on('pageerror', lambda e: errs.append(str(e)[:300]))
    p.goto(BASE + 'treatments.html')
    p.wait_for_selector('#treatGrid .treat-card', timeout=20000); p.wait_for_timeout(900)
    p.evaluate("(function(){window.__toasts=[];var o=window.showToast;window.showToast=function(m){window.__toasts.push(String(m));return o&&o.apply(this,arguments);};})()")
    return ctx, p, errs

def row(p, tid):
    return p.evaluate("(id)=>{var i=_effRows.findIndex(function(r){return r.t.id===id;}); if(i<0) return null; var r=_effRows[i];"
                      "var el=document.querySelector('#effList .eff-row[data-i=\"'+i+'\"]');"
                      "return {i:i,cur:r.cur,sel:r.sel,sug:r.sug,lock:r.lock,tag:!!(el&&el.querySelector('.eff-tag')),dis:!!(el&&el.querySelector('select').disabled),txt:el?el.innerText:''};}", tid)

def sc_flow(b):
    db = mk_db(); ctx, p, errs = open_page(b, db)
    bar = p.evaluate("({h:document.getElementById('effBar').hidden, t:document.getElementById('effBarText').textContent})")
    ok('الشريطُ يظهر ويعدّ غيرَ المستعمَل وحده (علاجين)', bar['h'] is False and 'لـ 2 علاجين' in bar['t'], bar)
    p.click('#effBar .sd-btn--secondary'); p.wait_for_timeout(400)
    ok('«لاحقاً» يخفي الشريط', p.evaluate("document.getElementById('effBar').hidden") is True)
    r0 = len(db.reads)
    p.reload(); p.wait_for_selector('#treatGrid .treat-card'); p.wait_for_timeout(900)
    ok('… ويبقى مخفياً بعد إعادة التحميل', p.evaluate("document.getElementById('effBar').hidden") is True)
    heads = [r for r in db.reads[r0:] if r[0] in ('teeth_status', 'ledger_sessions', 'appointments') and r[1].get('select') in ('tooth_num', 'id')]
    ok('… وبلا استعلامات استعمال', not heads, heads[:3])
    p.evaluate("localStorage.removeItem('sy_eff_later_' + currentDoctor.id)")
    p.reload(); p.wait_for_selector('#treatGrid .treat-card'); p.wait_for_timeout(900)
    p.evaluate("(function(){window.__toasts=[];var o=window.showToast;window.showToast=function(m){window.__toasts.push(String(m));return o&&o.apply(this,arguments);};})()")
    p.click('#effBar .sd-btn--primary'); p.wait_for_selector('#effectModal.open'); p.wait_for_timeout(700)
    first = p.evaluate("Array.from(document.querySelectorAll('#effList .eff-row .eff-name')).map(function(e){return e.firstChild.textContent;})")
    ok('من الشريط: المقترحةُ وحدها', first == ['جسر زيركون', 'حشوة عصب مؤقتة'], first)
    p.click('#effOnlySug'); p.wait_for_timeout(200)
    first = p.evaluate("Array.from(document.querySelectorAll('#effList .eff-row .eff-name')).slice(0,2).map(function(e){return e.firstChild.textContent;})")
    ok('… والمقترحةُ أولُ القائمة كاملةً', first == ['جسر زيركون', 'حشوة عصب مؤقتة'], first)
    r1, r2, r3, r4 = row(p, 'X1'), row(p, 'X2'), row(p, 'X3'), row(p, 'X4')
    ok('«جسر زيركون»: مقترح «جسر» مُعبّأ بشارته', r1 and r1['sel'] == 'bridge' and r1['cur'] == 'crown_full' and r1['tag'] and not r1['dis'], r1)
    ok('«حشوة عصب مؤقتة»: مقترح «جذر السن»', r2 and r2['sel'] == 'root' and r2['tag'], r2)
    ok('… وسطرُه يقول ما كان', r1 and 'كان:' in r1['txt'], r1 and r1['txt'])
    ok('المستعمَلُ ثابت بلا اقتراح', r3 and r3['lock'] == 'used' and r3['dis'] and r3['sel'] == 'crown' and not r3['tag'], r3)
    ok('غيرُ المفهوم بلا اقتراح ومفتوح', r4 and r4['sug'] is None and not r4['dis'] and r4['sel'] == 'whole', r4)
    prot = p.evaluate("_effRows.filter(function(r){return isProtectedTreatment(r.t);}).every(function(r){return r.lock==='geometry';})")
    ok('المحميُّ هندسياً مقفل', prot is True)
    ok('العدّاد: «سيُحدَّث 2 علاجان»', p.inner_text('#effCount').strip() == 'سيُحدَّث 2 علاجان', p.inner_text('#effCount'))
    # تغييرُ المستعمَل عبر DOM (تلاعب) ⇒ يعود ويبقى مقفلاً؛ وتغييرُ غير المستعمَل يُقبل
    p.evaluate("(i)=>onEffectPick(i,'root')", r3['i']); p.wait_for_timeout(300)
    r3b = row(p, 'X3'); ok('صفٌّ مقفلٌ لا يتغيّر', r3b['sel'] == 'crown' and r3b['lock'] == 'used', r3b)
    # مراجعة 12/12: الحفظُ معطّلٌ ما دام صفٌّ قيد فحص الاستعمال (كان تغييرُه يضيع بصمت)
    p.evaluate("(i)=>{window.__slowUse=treatmentUsage; treatmentUsage=function(t){return new Promise(function(res){window.__relUse=function(){window.__slowUse(t).then(res);};});}; onEffectPick(i,'mouth');}", r4['i']); p.wait_for_timeout(250)
    ok('صفٌّ قيد الفحص: «حفظ» معطّل', p.evaluate("document.getElementById('effSaveBtn').disabled") is True and row(p, 'X4')['lock'] == 'checking')
    p.evaluate("window.__relUse(); treatmentUsage=window.__slowUse;"); p.wait_for_timeout(600)
    ok('… ويعود بعد الفحص', p.evaluate("document.getElementById('effSaveBtn').disabled") is False and row(p, 'X4')['sel'] == 'mouth')
    r4b = row(p, 'X4'); ok('غيرُ المستعمَل يُغيَّر بعد فحصه', r4b['sel'] == 'mouth' and r4b['lock'] == '', r4b)
    p.select_option('#effList .eff-row[data-i="%d"] select' % r4['i'], 'whole'); p.wait_for_timeout(300)
    # البحث و«المقترحة فقط»
    p.click('#effOnlySug'); p.wait_for_timeout(200)
    ok('«المقترحة فقط (2)» تعرض صفّين', p.evaluate("document.querySelectorAll('#effList .eff-row').length") == 2 and '(2)' in p.inner_text('#effOnlySug'))
    p.click('#effOnlySug'); p.fill('#effSearch', 'زيركون'); p.wait_for_timeout(200)
    ok('البحث يجد «جسر زيركون» وحده', p.evaluate("document.querySelectorAll('#effList .eff-row').length") == 1)
    p.fill('#effSearch', ''); p.wait_for_timeout(150)
    before = len(db.writes)
    p.click('#effSaveBtn'); p.wait_for_timeout(1500)
    w = [x for x in db.writes[before:] if x[0] == 'treatments']
    ids = sorted(x[3].get('id', '') for x in w)
    ok('«حفظ» يكتب المتغيّرَ وحده', ids == ['eq.X1', 'eq.X2'], w)
    body = dict((x[3].get('id'), x[2]) for x in w)
    ok('المادةُ لا تُكتب لصفٍّ لم تتغيّر مادته', 'material' not in body.get('eq.X2', {}), body.get('eq.X2'))
    ok('… بوسومه (جسر · جذر بلا وتد)', body.get('eq.X1', {}).get('target_part') == 'bridge' and body.get('eq.X2', {}).get('target_part') == 'root'
       and 'root_post' in body.get('eq.X2', {}) and body['eq.X2']['root_post'] is None, body)
    ok('النافذةُ تُغلق ورسالةُ النجاح', not p.evaluate("document.getElementById('effectModal').classList.contains('open')")
       and any('حُفظت التعديلات على 2 علاجين' in t for t in p.evaluate('window.__toasts')), p.evaluate('window.__toasts'))
    p.wait_for_timeout(600)
    ok('الشريطُ يختفي بعد الاعتماد', p.evaluate("document.getElementById('effBar').hidden") is True)
    tags = p.evaluate("Array.from(document.querySelectorAll('.treat-card')).filter(function(c){return c.innerText.indexOf('جسر زيركون')>=0;}).map(function(c){return c.innerText;})[0]||''")
    ok('بطاقةُ العلاج تقول «جسر» الآن', '🦷 جسر' in tags, tags[:120])
    ok('بلا أخطاء JS', not errs, errs)
    ctx.close()

def sc_race(b):
    """جلسةٌ تُسجَّل من جهازٍ آخر بعد فتح النافذة ⇒ «حفظ» يفحص طازجاً ولا يكتب"""
    db = mk_db(); ctx, p, errs = open_page(b, db)
    p.evaluate("openEffectModal()"); p.wait_for_selector('#effectModal.open'); p.wait_for_timeout(700)
    db.t['ledger_sessions'].append({'id': 'S9', 'doctor_id': UID, 'treatment_key': 'custom_901'})
    before = len(db.writes)
    p.click('#effSaveBtn'); p.wait_for_timeout(1500)
    w = dict((x[3].get('id'), x[2]) for x in db.writes[before:] if x[0] == 'treatments')
    ok('صفٌّ صار مستعمَلاً بالأثناء: أثرُه لا يُكتب (والمادةُ وحدها تُحفظ — لا تغيّر الرسم)', 'target_part' not in w.get('eq.X1', {}) and w.get('eq.X1', {}).get('material') == 'zirconia'
       and w.get('eq.X2', {}).get('target_part') == 'root', w)
    ok('… ويُقال للطبيب', any('مستعمَل بسجلات المرضى' in t and 'جسر زيركون' in t for t in p.evaluate('window.__toasts')), p.evaluate('window.__toasts'))
    ok('بلا أخطاء JS', not errs, errs)
    ctx.close()

def sc_add(b):
    db = mk_db(); ctx, p, errs = open_page(b, db)
    p.evaluate("openAddModal()"); p.wait_for_selector('#treatModal.open'); p.wait_for_timeout(300)
    p.select_option('#tCategory', 'prosthodontics'); p.wait_for_timeout(150)
    ok('التصنيف وحده ⇒ «التاج كامل»', p.evaluate('pickedTarget') == 'crown_full', p.evaluate('pickedTarget'))
    p.fill('#tName', 'جسر زيركون'); p.wait_for_timeout(200)
    ok('الاسم يغلب التصنيف ⇒ «جسر»', p.evaluate('pickedTarget') == 'bridge' and p.evaluate("document.querySelector('.target-opt.selected').dataset.target") == 'bridge')
    ok('رسالةٌ «حسب اسم العلاج»', any('حسب اسم العلاج' in t for t in p.evaluate('window.__toasts')), p.evaluate('window.__toasts'))
    p.click('.target-opt[data-target="crown"]'); p.fill('#tName', 'جسر زيركون كامل'); p.wait_for_timeout(200)
    ok('اختيارُ الطبيب بيده لا يُمسّ', p.evaluate('pickedTarget') == 'crown', p.evaluate('pickedTarget'))
    p.evaluate("closeModal()"); p.wait_for_timeout(100)
    p.evaluate("editTreatment('X2')"); p.wait_for_selector('#treatModal.open'); p.wait_for_timeout(500)
    p.fill('#tName', 'جسر'); p.wait_for_timeout(200)
    ok('نافذةُ التعديل لا تقترح', p.evaluate('pickedTarget') == 'crown', p.evaluate('pickedTarget'))
    ok('بلا أخطاء JS', not errs, errs)
    ctx.close()

def sc_ro(b):
    db = mk_db(ro=True); ctx, p, errs = open_page(b, db)
    ok('للقراءة: لا شريط', p.evaluate("document.getElementById('effBar').hidden") is True)
    p.evaluate("document.documentElement.setAttribute('data-sub-level','read'); document.getElementById('effBar').hidden=false;"); p.wait_for_timeout(100)
    ok('للقراءة: الشريطُ مخفيٌّ بالـCSS ولو ظهر قبل معرفة الاشتراك', p.evaluate("getComputedStyle(document.getElementById('effBar')).display") == 'none')
    p.evaluate("openEffectModal()"); p.wait_for_timeout(500)
    ok('للقراءة: النافذة لا تُفتح', not p.evaluate("document.getElementById('effectModal').classList.contains('open')"))
    ctx.close()

def sc_mat(b):
    """ج2 (M256): المادة — الحقلُ يتبع البلاطة والمخبر · الاسمُ يقترحها · البطاقة · نافذةُ الأثر (بلا قفل) · ورقةُ المخبر"""
    db = mk_db(); ctx, p, errs = open_page(b, db)
    card = p.evaluate("Array.from(document.querySelectorAll('.treat-card')).filter(function(c){return c.querySelector('.treat-name').textContent==='تاج زركون';}).map(function(c){return c.innerText;})[0]||''")
    ok('البطاقةُ تحمل المادة', '🔷 زركون' in card, card[:120])
    vis = lambda: p.evaluate("getComputedStyle(document.getElementById('tMaterialWrap')).display !== 'none'")
    p.evaluate("openAddModal()"); p.wait_for_selector('#treatModal.open'); p.wait_for_timeout(300)
    ok('سطحُ التاج بلا مخبر: لا حقل مادة', vis() is False)
    p.select_option('#tCategory', 'prosthodontics'); p.fill('#tName', 'تاج إيماكس'); p.wait_for_timeout(200)
    ok('التاجُ الكامل: الحقلُ ظاهر والمادةُ من الاسم', vis() is True and p.input_value('#tMaterial') == 'emax', p.input_value('#tMaterial'))
    p.click('.target-opt[data-target="root"]'); p.wait_for_timeout(100)
    ok('الجذر: الحقلُ يختفي', vis() is False)
    p.fill('#tPrice', '0'); before = len(db.writes); p.evaluate("saveTreatment()"); p.wait_for_timeout(1200)
    ins = [x for x in db.writes[before:] if x[0] == 'treatments' and x[1] == 'POST']
    ok('علاجُ جذرٍ يُحفظ بلا مادة ولو بقيت مختارةً بالحقل المخفي', ins and (ins[0][2] if isinstance(ins[0][2], dict) else ins[0][2][0]).get('material', 'x') is None, ins[:1])
    p.evaluate("openAddModal()"); p.wait_for_selector('#treatModal.open'); p.wait_for_timeout(300)
    p.select_option('#tCategory', 'restorative'); p.wait_for_timeout(100)
    ok('حشوةٌ بلا مخبر: لا حقل', vis() is False and not p.is_checked('#tNeedsLab'))
    p.click('#tNeedsLab + .lab-toggle-slider'); p.wait_for_timeout(150)
    ok('تفعيلُ المخبر لسطح التاج: الحقلُ يظهر', vis() is True)
    p.click('.target-opt[data-target="crown_full"]'); p.select_option('#tMaterial', 'gold'); p.fill('#tName', 'تاج زركون مخصص'); p.wait_for_timeout(150)
    ok('اختيارُ الطبيب للمادة لا يمسّه الاسم', p.input_value('#tMaterial') == 'gold')
    p.fill('#tPrice', '0'); before = len(db.writes); p.evaluate("saveTreatment()"); p.wait_for_timeout(1200)
    ins = [x for x in db.writes[before:] if x[0] == 'treatments' and x[1] == 'POST']
    ok('الإنشاءُ يحفظ المادة', ins and (ins[0][2] if isinstance(ins[0][2], dict) else ins[0][2][0]).get('material') == 'gold', ins[:1])
    p.evaluate("editTreatment('X2')"); p.wait_for_selector('#treatModal.open'); p.wait_for_timeout(500)
    p.fill('#tPrice', '0'); before = len(db.writes); p.evaluate("saveTreatment()"); p.wait_for_timeout(1200)
    up = [x for x in db.writes[before:] if x[0] == 'treatments' and x[1] == 'PATCH']
    ok('تعديلُ حشوةٍ بلا مخبر: المادة NULL', up and 'material' in up[0][2] and up[0][2]['material'] is None, up[:1])
    # نافذةُ الأثر
    p.evaluate("openEffectModal()"); p.wait_for_selector('#effectModal.open'); p.wait_for_timeout(800)
    zr = p.evaluate("_effRows.findIndex(function(r){return r.t.name==='تاج زركون';})")
    x1 = p.evaluate("_effRows.findIndex(function(r){return r.t.id==='X1';})")
    ok('جسرٌ مقترح: المادةُ من الاسم', p.evaluate("(i)=>_effRows[i].msel", x1) == 'zirconia')
    has = p.evaluate("(i)=>!!document.querySelector('#effList .eff-row[data-i=\"'+i+'\"] select.eff-mat')", zr)
    ok('صفُّ التاج الكامل يحمل قائمةَ المادة', has is True)
    p.select_option('#effList .eff-row[data-i="%d"] select.eff-mat' % zr, 'gold'); p.wait_for_timeout(200)
    x5 = p.evaluate("_effRows.findIndex(function(r){return r.t.id==='X5';})")
    p.select_option('#effList .eff-row[data-i="%d"] select:not(.eff-mat)' % x5, 'root'); p.wait_for_timeout(600)
    ok('أثرٌ لا يحمل مادة: قائمتُها تختفي', p.evaluate("(i)=>!document.querySelector('#effList .eff-row[data-i=\"'+i+'\"] select.eff-mat')", x5) is True)
    before = len(db.writes); p.click('#effSaveBtn'); p.wait_for_timeout(1500)
    w = dict((x[3].get('id'), x[2]) for x in db.writes[before:] if x[0] == 'treatments')
    zid = 'eq.' + [r['id'] for r in db.t['treatments'] if r['name'] == 'تاج زركون'][0]
    ok('المادةُ وحدها تُكتب (لا أثر)', w.get(zid) == {'material': 'gold'}, w.get(zid))
    ok('المقترحُ يُكتب بأثره ومادته', w.get('eq.X1', {}).get('target_part') == 'bridge' and w.get('eq.X1', {}).get('material') == 'zirconia', w.get('eq.X1'))
    ok('أثرٌ لا يحمل مادة يُفرغها', w.get('eq.X5', {}).get('target_part') == 'root' and 'material' in w.get('eq.X5', {}) and w['eq.X5']['material'] is None, w.get('eq.X5'))
    ok('بلا أخطاء JS', not errs, errs)
    ctx.close()
    # قبل الهجرة: لا حقل · لا قائمة · لا مفتاح
    db = mk_db(mat=False); ctx, p, errs = open_page(b, db)
    p.evaluate("openAddModal()"); p.wait_for_selector('#treatModal.open'); p.click('.target-opt[data-target="crown_full"]'); p.wait_for_timeout(100)
    ok('قبل M256: لا حقل مادة', p.evaluate("getComputedStyle(document.getElementById('tMaterialWrap')).display") == 'none')
    p.fill('#tName', 'تاج زركون ٢'); p.fill('#tPrice', '0'); before = len(db.writes); p.evaluate("saveTreatment()"); p.wait_for_timeout(1200)
    ins = [x for x in db.writes[before:] if x[0] == 'treatments' and x[1] == 'POST']
    ok('قبل M256: الإنشاءُ بلا مفتاح المادة', ins and 'material' not in (ins[0][2] if isinstance(ins[0][2], dict) else ins[0][2][0]), ins[:1])
    p.evaluate("openEffectModal()"); p.wait_for_selector('#effectModal.open'); p.wait_for_timeout(600)
    ok('قبل M256: نافذةُ الأثر بلا قائمة مادة', p.evaluate("document.querySelectorAll('#effList select.eff-mat').length") == 0)
    ok('قبل M256: بلا أخطاء JS', not errs, errs)
    ctx.close()
    # ورقةُ طلب المخبر
    db = mk_db(); ctx = ctx_for(b, db); p = ctx.new_page(); errs = []; p.on('pageerror', lambda e: errs.append(str(e)[:300]))
    db.t['labs'] = [{'id': 'L1', 'doctor_id': UID, 'name': 'مخبر الشام', 'is_active': True}]
    p.goto(BASE + 'labs.html'); p.wait_for_function("window.TREATMENTS && window.TREATMENTS.length > 0", timeout=20000); p.wait_for_timeout(500)
    key = [r['treatment_key'] for r in db.t['treatments'] if r['name'] == 'تاج زركون'][0]
    html = p.evaluate("(k)=>{populateWorkTypeSelect(k);var d=SyLabSlip.fromForm({patientName:'س'});return SyLabSlip.build(d);}", key)
    ok('ورقةُ المخبر: «المادة: زركون»', '<th>المادة</th><td colspan="3"><strong>زركون</strong>' in html, html[:200])
    html2 = p.evaluate("()=>{populateWorkTypeSelect('_other');var d=SyLabSlip.fromForm({patientName:'س'});return SyLabSlip.build(d);}")
    ok('ورقةُ المخبر: «أخرى» بلا سطر مادة', '<th>المادة</th>' not in html2)
    ok('صفحة المخابر: بلا أخطاء JS', not errs, errs)
    ctx.close()

def sc_looks(b, combos=None):
    combos = combos or [(w, h, th, lg) for (w, h) in ((1366, 768), (390, 844)) for th in ('light', 'dark') for lg in ('ar', 'en')]
    for (w, h, th, lg) in combos:
        tag = '%dx%d %s %s' % (w, h, th, lg)
        db = mk_db(); ctx, p, errs = open_page(b, db, w, h, th, lg)
        bar = p.evaluate("(function(){var b=document.getElementById('effBar');var r=b.getBoundingClientRect();return {h:b.hidden,w:r.width,t:b.innerText};})()")
        ok(tag + ': الشريطُ ظاهر', bar['h'] is False and bar['w'] > 200, bar)
        if SHOTS: p.screenshot(path=os.path.join(SHOTS, 'page_%s.png' % tag.replace(' ', '_')))
        p.evaluate("openEffectModal()"); p.wait_for_selector('#effectModal.open'); p.wait_for_timeout(800)
        geo = p.evaluate("""(function(){var box=document.querySelector('#effectModal .modal-box').getBoundingClientRect();
          var body=document.querySelector('#effectModal .modal-body');
          var out=[];document.querySelectorAll('#effectModal .eff-row select, #effectModal .modal-foot button').forEach(function(e){var r=e.getBoundingClientRect(); if(r.width&&(r.left<box.left-1||r.right>box.right+1)) out.push(e.outerHTML.slice(0,60));});
          return {vw:innerWidth, bw:box.width, left:box.left, right:box.right, hs:body.scrollWidth-body.clientWidth, out:out,
                  doc:document.documentElement.scrollWidth-document.documentElement.clientWidth};})()""")
        ok(tag + ': النافذةُ داخل الشاشة بلا تمرير أفقي', geo['left'] >= -1 and geo['right'] <= geo['vw'] + 1 and geo['hs'] <= 1 and not geo['out'], geo)
        if lg == 'en':
            txt = p.evaluate("document.querySelector('#effectModal .modal-box').innerText + ' ' + document.getElementById('effBar').innerText")
            names = p.evaluate("_effRows.map(function(r){return r.t.name;})")
            for n in sorted(names, key=len, reverse=True): txt = txt.replace(n, '')
            left = sorted(set(re.findall(r'[؀-ۿ][؀-ۿ\s«»·،:()0-9]*', txt)))
            ok(tag + ': كلُّ نصوص النافذة والشريط مترجمة (سوى أسماء العلاجات)', not left, left[:8])
        if SHOTS: p.screenshot(path=os.path.join(SHOTS, 'modal_%s.png' % tag.replace(' ', '_')))
        ok(tag + ': بلا أخطاء JS', not errs, errs)
        ctx.close()

SCEN = {'flow': sc_flow, 'race': sc_race, 'add': sc_add, 'ro': sc_ro, 'mat': sc_mat, 'looks': sc_looks}
MUTANTS = [
  ('الشريطُ يعدّ المستعمَل', 'flow', 'treatments.html', "  return c.filter(function (t, i) { return us[i] && us[i].n === 0; });", "  return c;"),
  ('«لاحقاً» لا يُحفظ', 'flow', 'treatments.html', "  try { localStorage.setItem(_effDismissKey(), _effSig(effCandidates())); } catch (e) {}", ""),
  ('الشريطُ يفتح القائمةَ كاملة', 'flow', 'treatments.html', "  _effOnlySug = onlySug === true;", "  _effOnlySug = false;"),
  ('«لاحقاً» يُفحص بعد الاستعلامات', 'flow', 'treatments.html', "  if (!cand.length || ro || later === _effSig(cand)) { bar.hidden = true; return; }", "  if (!cand.length || ro) { bar.hidden = true; return; }"),
  ('المقترحُ لا يُعبّأ', 'flow', 'treatments.html', "    if (u && u.n === 0) { r.lock = ''; r.sel = r.sug; if (!r.msel)", "    if (u && u.n === 0) { r.lock = ''; if (!r.msel)"),
  ('المستعمَلُ غيرُ مقفل بالنافذة', 'flow', 'treatments.html', "    else { r.lock = u ? 'used' : 'unknown'; r.sug = null; }\n  });", "    else { r.lock = ''; }\n  });"),
  ('المحميُّ غيرُ مقفل', 'flow', 'treatments.html', "  if (isProtectedTreatment(t)) return 'geometry';", ""),
  ('الحفظُ يكتب مادةً لم تتغيّر', 'flow', 'treatments.html', "    if (effMatChanged(r)) pl.material = effMatOf(r) || null;   /* M256 */", "    if (window.__m256T) pl.material = effMatOf(r) || null;   /* M256 */"),
  ('الحفظُ يكتب أثرَ المستعمَل', 'race', 'treatments.html', "      if (!u || u.n > 0) { used.push(r.t.name); r.sel = r.cur; }", "      if (false) { used.push(r.t.name); r.sel = r.cur; }"),
  ('الحفظُ يُسقط وسمَ الوتد', 'flow', 'treatments.html', "    if (window.__m233T) pl.root_post = db.root_post || null;", ""),
  ('الحفظُ بلا فحصٍ طازج', 'race', 'treatments.html', "      var u = await effUsage(r.t, true);", "      var u = await effUsage(r.t);"),
  ('الاسمُ لا يقترح بالنافذة', 'add', 'treatments.html', "document.getElementById('tName').addEventListener('input', applyCategoryTargetDefault);", ""),
  ('القراءةُ وحدها تفتح النافذة', 'ro', 'treatments.html', "async function openEffectModal(onlySug) {\n  if (window.SyDentSub && window.SyDentSub.blockReadOnly()) return;   /* M141-ب */", "async function openEffectModal(onlySug) {"),
  ('النافذةُ تتمدّد أفقياً على الهاتف', 'looks', 'treatments.html', "  #effectModal .eff-ctl{grid-column:1 / -1;}", "  #effectModal .eff-ctl{grid-column:1 / -1;min-width:520px;}"),
  ('M256: الحقلُ لا يتبع المخبر', 'mat', 'treatments.html', "  syncMaterialField();       /* M256: سطحُ التاج المخبري يحمل مادة */", ""),
  ('M256: الاسمُ يدوس اختيارَ الطبيب', 'mat', 'treatments.html', "  if (userTouchedMaterial || editingId) return;", "  if (editingId) return;"),
  ('M256: حشوةٌ بلا مخبر تحفظ مادة', 'mat', 'treatments.html', "  if (!_matApplies(ui, needsLab)) return null;", ""),
  ('M256: الورقةُ بلا مادة', 'mat', 'lab-slip.js', "    if (d.material) h += '<tr><th>المادة</th>", "    if (false) h += '<tr><th>المادة</th>"),
  ('M256: صفحةُ المخابر تُسقط المادة', 'mat', 'labs.html', "               material: (window.SyMaterial ? window.SyMaterial.norm(t.material) : '') };", "               material: '' };"),
  ('الحفظُ متاحٌ وصفٌّ قيد الفحص', 'flow', 'treatments.html', "  if (sv) sv.disabled = !nChg || _effRows.some(function (r) { return r.lock === 'checking'; });", "  if (sv) sv.disabled = !nChg;"),
  ('الشريطُ ظاهرٌ بالقراءة', 'ro', 'treatments.html', 'html[data-sub-level="read"] #effBar{display:none !important;}', ''),
  ('نصٌّ بلا ترجمة', 'looks-en', 'i18n-en.js', "    'الأثر على مخطط الأسنان': 'Effect on the dental chart',", ""),
]
def run(name, b):
    if name == 'looks-en': return sc_looks(b, [(1366, 768, 'light', 'en')])
    if name == 'looks' and SELF: return sc_looks(b, [(390, 844, 'dark', 'ar')])
    return SCEN[name](b)
def launch(pw):
    try: return pw.chromium.launch()
    except Exception:
        return pw.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])

with sync_playwright() as pw:
    b = launch(pw)
    only = [a for a in sys.argv[1:] if a in SCEN or a == 'looks-en']
    if not SELF:
        for name in (only or list(SCEN)):
            try: run(name, b)
            except Exception as e: ok(name + ': السيناريو أكمل بلا استثناء', False, repr(e)[:300])
            while CTXS:
                try: CTXS.pop().close()
                except Exception: pass
        b.close()
        for f in FAILS: print('FAIL', f)
        print(('✅' if not FAILS else '❌') + ' مثبت «الأثر على المخطط» على الصفحة الحقيقية: ' + str(N[0] - len(FAILS)) + '/' + str(N[0]))
        sys.exit(0 if not FAILS else 1)
    if only: MUTANTS = [m for m in MUTANTS if m[1] in only]
    dead = [t for t, sc, f, a, r in MUTANTS if open(os.path.join(ROOT, f), encoding='utf-8').read().count(a) != 1]
    if dead:
        for t in dead: print('  ✗ طفرةٌ بلا مرساةٍ فريدة:', t)
        print('❌ مثبت «الأثر على المخطط» على الصفحة الحقيقية: %d طفرة بلا مرساة' % len(dead)); sys.exit(1)
    bit = 0
    for title, scen, fname, a, r in MUTANTS:
        MUT.clear(); MUT[fname] = (a, r); FAILS.clear(); N[0] = 0
        try: run(scen, b)
        except Exception as e: FAILS.append('exception ' + repr(e)[:120])
        while CTXS:
            try: CTXS.pop().close()
            except Exception: pass
        if FAILS: bit += 1
        else: print('  ✗ طفرةٌ لم تعضّ:', title)
    b.close()
    print(('✅' if bit == len(MUTANTS) else '❌') + ' مثبت «الأثر على المخطط» على الصفحة الحقيقية: %d/%d طفرات تعضّ' % (bit, len(MUTANTS)))
    sys.exit(0 if bit == len(MUTANTS) else 1)
