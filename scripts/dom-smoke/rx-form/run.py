#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""M296 (24/12/2026) — خاناتُ الروشتة على الصفحات الحقيقية بمتصفحٍ حقيقي (خادمُ الذاكرة بـe2e/backend.py):
  form    — الوحدةُ تتبع الشكل · الجلُّ بلا كمية · «تكرار آخر» · الأرقامُ العربية · التنبيهُ يمنع ثم «حفظ كما هي» · ما يُكتب بالقاعدة ·
            الرسالةُ بالعناوين · الطباعة · لا شيء خارج البطاقة وزرُّ الحذف داخلها — لابتوب وموبايل · فاتح وداكن · عربي وإنجليزي.
  template— قالبٌ قديم («3» بلا شرح): لا تخمين، والقيمةُ لا تضيع عند «تحديث القالب» · نصُّ مدةٍ حرّ ينتقل للتعليمات.
  portal  — بوابةُ المريض: الجديدُ والقديم.
--self-test: كلُّ طفرةٍ (ملفٌّ يُخدَّم معدَّلاً) يجب أن تُسقطه."""
import os, sys, re
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'e2e'))
try:
    from playwright.sync_api import sync_playwright
except ImportError:
    print('⏭️  playwright غير مثبت — تخطّي مثبت خانات الروشتة'); sys.exit(0)
from backend import *
SELF = '--self-test' in sys.argv
PORT = 8926 + (1 if SELF else 0)
serve(PORT)
BASE = 'http://127.0.0.1:%d/' % PORT
F = []; N = [0]; MUT = [None]
class Bite(Exception): pass
def ok(tag, c, info=''):
    N[0] += 1
    if not c:
        F.append(tag + (' — ' + str(info)[:300] if info != '' else ''))
        if SELF: raise Bite(tag)
def ctx_for(b, db, w=1366, h=768, theme='light', lang='ar'):
    ctx = context(b, db, w, h, theme, lang)
    if MUT[0]:
        fn, a, c = MUT[0]
        src = open(os.path.join(ROOT, fn), encoding='utf-8').read()
        assert src.count(a) == 1, 'mutant anchor: ' + a[:60]
        ctype = {'html': 'text/html', 'css': 'text/css'}.get(fn.rsplit('.', 1)[1], 'application/javascript') + '; charset=utf-8'
        ctx.route(re.compile(r'/' + re.escape(fn)), lambda r: r.fulfill(body=src.replace(a, c), content_type=ctype))
    return ctx
def until(p, cond, ms=8000):
    t = 0
    while t < ms:
        if cond(): return True
        p.wait_for_timeout(100); t += 100
    return False
OLD = {'drug_name': 'augmantin', 'dosage': '457', 'frequency': '3', 'duration': '5', 'instructions': 'بعد الأكل'}
def data():
    db = base_db()
    db.t['prescriptions'] = [{'id': 'R0', 'owner_id': UID, 'patient_id': 'P1', 'provider_id': 'D0', 'notes': None, 'created_at': '2026-12-20T10:00:00Z'}]
    db.t['prescription_items'] = [dict(OLD, id='I0', owner_id=UID, prescription_id='R0', sort_order=0, drug_form=None, dose_qty=None)]
    db.t['prescription_templates'] = [{'id': 'T0', 'owner_id': UID, 'name': 'قديم', 'created_at': '2026-12-01T10:00:00Z',
        'items': [{'drug_name': 'Ibuprofen', 'dosage': '400mg', 'frequency': '3', 'duration': 'حتى زوال الألم', 'instructions': ''}]}]
    return db
def openp(ctx, errs):
    p = ctx.new_page(); p.on('pageerror', lambda e: errs.append(str(e)[:200]))
    p.goto(BASE + 'patient-profile.html?id=P1', wait_until='domcontentloaded')
    p.wait_for_function("()=>typeof openRxModal==='function' && typeof rxShareText==='function' && typeof patient!=='undefined' && patient && patient.name && typeof currentUser!=='undefined' && currentUser", timeout=20000)
    p.wait_for_timeout(600); return p
CLEAN = "t=>t.replace(/[\\u200F\\u2068\\u2069]/g,'')"

def form(b, w, h, theme, lang):
    T = 'form %d %s %s' % (w, theme, lang); db = data(); errs = []
    ctx = ctx_for(b, db, w, h, theme, lang); p = openp(ctx, errs)
    p.evaluate('openRxModal()'); p.wait_for_selector('#rxModal .rx-item-row')
    R = p.locator('#rxModal .rx-item-row')
    unit = lambda: p.evaluate("()=>{const s=document.querySelector('.rx-spoon'),u=document.querySelector('.rx-unit');if(s.getBoundingClientRect().width>0)return [...s.options].map(o=>o.textContent).join('|')+(u.textContent||'');return u.getBoundingClientRect().width>0?u.textContent:''}")
    qv = lambda: p.evaluate("()=>document.querySelector('.rx-qty').getBoundingClientRect().height>0")
    units = {}
    for f in ('tablet', 'capsule', 'syrup', 'mouthwash', 'injection'):
        p.select_option('.rx-form', f); p.wait_for_timeout(40); units[f] = unit()
    ok(T + ' the unit follows the form', units == ({'tablet': 'حبة', 'capsule': 'كبسولة', 'syrup': 'ملعقة صغيرة|مل', 'mouthwash': 'مل', 'injection': 'إبرة'} if lang == 'ar'
        else {'tablet': 'tablet', 'capsule': 'capsule', 'syrup': 'teaspoon|ml', 'mouthwash': 'ml', 'injection': 'injection'}), units)
    p.select_option('.rx-form', 'gel'); ok(T + ' gel has no amount box', not qv()); p.select_option('.rx-form', 'syrup'); ok(T + ' syrup has it back', qv())
    ok(T + ' «another frequency» box hidden until chosen', p.locator('.rx-freq-other').is_hidden())
    p.fill('.rx-drug', 'Augmentin'); p.fill('.rx-dosage', '457mg/5ml'); p.fill('.rx-instr', 'بعد الأكل'); p.fill('.rx-dur', '٥')
    ok(T + ' an Arabic digit turns Latin while typing', p.input_value('.rx-dur') == '5', p.input_value('.rx-dur'))
    fit = p.evaluate("()=>{const c=document.createElement('canvas').getContext('2d');return ['.rx-form','.rx-spoon','.rx-freq','.rx-dur-unit'].map(q=>{const s=document.querySelector(q),g=getComputedStyle(s);c.font=g.fontWeight+' '+g.fontSize+' '+g.fontFamily;return Math.round(s.clientWidth-parseFloat(g.paddingLeft)-parseFloat(g.paddingRight)-14-Math.max(...[...s.options].filter(o=>o.value&&o.value!=='__other').map(o=>c.measureText(o.textContent).width)))}).concat(['.rx-qty','.rx-dur'].map(q=>document.querySelector(q).clientWidth-36))}")
    ok(T + ' every choice and number is readable in its box', min(fit) >= 0, fit)
    # nothing leaves the card; the delete button is inside it; one height for the fields
    lay = p.evaluate("""()=>{const c=document.querySelector('.rx-item-row'),k=c.getBoundingClientRect(),d=c.querySelector('.rx-del').getBoundingClientRect();
      const o=[...c.querySelectorAll('*')].filter(e=>{const r=e.getBoundingClientRect();return r.width&&(r.left<k.left-1||r.right>k.right+1)}).length;
      const hs=new Set([...c.querySelectorAll('.wa-field')].map(e=>Math.round(e.getBoundingClientRect().height)).filter(Boolean));
      return {o, del:d.width>=40&&d.left>=k.left&&d.right<=k.right&&d.top>=k.top, hs:[...hs], page:document.documentElement.scrollWidth-innerWidth}}""")
    ok(T + ' everything inside the card, delete button too', lay['o'] == 0 and lay['del'] and lay['page'] <= 1 and lay['hs'] == [46], lay)
    if lang == 'en':
        ar = p.evaluate("()=>[...document.querySelectorAll('.rx-item-row span,.rx-item-row b,.rx-item-row option')].map(e=>e.textContent).concat([...document.querySelectorAll('.rx-item-row [placeholder]')].map(e=>e.placeholder)).filter(t=>/[\\u0600-\\u06FF]/.test(t))")
        ok(T + ' no Arabic left in the medicine card', not ar, ar)
    # missing ml and frequency → asks first, «complete» writes nothing
    p.click('#rxSaveBtn'); p.wait_for_selector('.sy-dialog'); msg = p.inner_text('.sy-dialog-msg')
    ok(T + ' the warning names what is missing', msg.strip() == ('Augmentin: الكمية كل مرة، التكرار\nبلا الكمية لن يعرف المريض كم يأخذ كل مرة.' if lang == 'ar' else 'Augmentin: amount each time, frequency\nWithout the amount the patient will not know how much to take each time.'), msg)
    p.locator('.sy-dialog button', has_text=('إكمال النقص' if lang == 'ar' else 'Fill them in')).click(); p.wait_for_timeout(300)
    ok(T + ' back to the form, nothing written', not [x for x in db.writes if x[0].startswith('prescription')] and p.locator('#rxModal .rx-drug').first.is_visible())
    # a bad amount is refused; a medicine with no name is refused, not dropped
    p.fill('.rx-qty', 'خمسة'); p.click('#rxSaveBtn'); p.wait_for_timeout(250)
    ok(T + ' an amount that is not a number is refused', not [x for x in db.writes if x[0].startswith('prescription')])
    # «5» out of habit under «teaspoon» = 25 ml: refused
    p.fill('.rx-qty', '5'); p.click('#rxSaveBtn'); p.wait_for_timeout(250)
    ok(T + ' five teaspoons are refused', not [x for x in db.writes if x[0].startswith('prescription')])
    p.fill('.rx-qty', '٠٫٥'); p.select_option('.rx-freq', 'مرتين يومياً')
    p.evaluate('rxAddItemRow()'); R.nth(1).locator('.rx-dosage').fill('500mg'); p.click('#rxSaveBtn'); p.wait_for_timeout(250)
    ok(T + ' a medicine with no name is refused, not dropped', not [x for x in db.writes if x[0].startswith('prescription')])
    R.nth(1).locator('.rx-drug').fill('Amoxicillin'); R.nth(1).locator('.rx-form').select_option('capsule'); R.nth(1).locator('.rx-qty').fill('1')
    R.nth(1).locator('.rx-freq').select_option('__other'); ok(T + ' «another frequency» shows its box', R.nth(1).locator('.rx-freq-other').is_visible())
    R.nth(1).locator('.rx-freq-other').fill('كل 4 ساعات')
    p.evaluate('rxAddItemRow()')   # an empty third card is ignored
    p.click('#rxSaveBtn')
    ok(T + ' complete ⇒ saved with no question', until(p, lambda: any(x[0] == 'prescription_items' for x in db.writes)))
    it = [x for x in db.writes if x[0] == 'prescription_items'][-1][2]
    ok(T + ' what is written', [(i['drug_name'], i['drug_form'], i['dosage'], i['dose_qty'], i['frequency'], i['duration']) for i in it] ==
       [('Augmentin', 'syrup', '457mg/5ml', 2.5, 'مرتين يومياً', '5 أيام'), ('Amoxicillin', 'capsule', '500mg', 1, 'كل 4 ساعات', None)], it)
    rid = it[0]['prescription_id']; p.wait_for_timeout(500)
    p.evaluate('id=>ppWaHubRx(id)', rid); p.wait_for_selector('#ppWaComposeModal.open'); p.wait_for_timeout(300)
    m = p.evaluate("()=>(%s)([...document.querySelectorAll('#ppWaComposeModal textarea')].map(e=>e.value).find(v=>/روشتة طبية/.test(v))||'')" % CLEAN)
    ok(T + ' the WhatsApp message', '1. Augmentin 457mg/5ml — شراب\nالجرعة: نصف ملعقة صغيرة (2.5 مل) كل مرة\nالتكرار: مرتين يومياً\nالمدة: 5 أيام\n📌 بعد الأكل\n\n2. Amoxicillin 500mg — كبسول\nالجرعة: كبسولة واحدة كل مرة\nالتكرار: كل 4 ساعات' in m, m)
    o = p.evaluate("async()=>(%s)(rxShareText(await rxFetchFull('R0')))" % CLEAN)
    ok(T + ' an old prescription keeps its numbers under labels', '1. augmantin\nالعيار: 457\nالتكرار: 3\nالمدة: 5\n📌 بعد الأكل' in o, o)
    p.evaluate("async id=>{document.getElementById('printRoot').innerHTML=buildPrescriptionHtml(await rxFetchFull(id))+buildPrescriptionHtml(await rxFetchFull('R0'))}", rid); p.wait_for_timeout(200)
    pr = p.evaluate("()=>[...document.querySelectorAll('#printRoot tbody tr')].map(r=>[...r.cells].map(c=>c.textContent.trim()))")
    want = [['1', 'Augmentin457mg/5ml — شراب', 'نصف ملعقة صغيرة (2.5 مل) كل مرة', 'مرتين يومياً', '5 أيام'], ['2', 'Amoxicillin500mg — كبسول', 'كبسولة واحدة كل مرة', 'كل 4 ساعات', '—'], ['1', 'augmantinالعيار: 457', '—', '3', '5']] if lang == 'ar' else \
           [['1', 'Augmentin457mg/5ml — Syrup', '0.5 teaspoon (2.5 ml) each time', 'Twice a day', '5 days'], ['2', 'Amoxicillin500mg — Capsules', '1 capsule each time', 'كل 4 ساعات', '—'], ['1', 'augmantinStrength: 457', '—', '3', '5']]
    ok(T + ' the printed table', [r for r in pr if len(r) == 5] == want, pr)
    ok(T + ' no JS errors', not errs, errs); ctx.close()

def template(b):
    T = 'old template'; db = data(); errs = []; ctx = ctx_for(b, db); p = openp(ctx, errs)
    p.evaluate('openRxModal()'); p.wait_for_selector('#rxModal .rx-item-row'); p.wait_for_timeout(300)
    p.select_option('#rxTemplatePick', 'T0'); p.wait_for_timeout(200)
    st = p.evaluate("()=>({f:document.querySelector('.rx-freq').value,o:document.querySelector('.rx-old').innerText.trim(),i:document.querySelector('.rx-instr').value,d:document.querySelector('.rx-dur').value})")
    ok(T + ' «3» is shown, not guessed', st['f'] == '' and st['o'].endswith('3'), st)
    ok(T + ' a free-text duration moves to the instructions', st['i'] == 'المدة: حتى زوال الألم' and st['d'] == '', st)
    p.select_option('.rx-freq', '3 مرات يومياً'); p.wait_for_timeout(80); ok(T + ' the note goes once a frequency is chosen', p.locator('.rx-old').is_hidden())
    p.evaluate("closeModal('rxModal')"); p.wait_for_timeout(300)
    p.evaluate("rxEditTemplate('T0')"); p.wait_for_function("()=>document.getElementById('rxSaveBtn').textContent.includes('تحديث القالب')"); p.wait_for_timeout(200)
    p.select_option('.rx-form', 'tablet'); p.fill('.rx-qty', '1'); p.click('#rxSaveBtn')
    ok(T + ' updated in place', until(p, lambda: any(x[0] == 'prescription_templates' and x[1] == 'PATCH' for x in db.writes)))
    i = db.t['prescription_templates'][0]['items'][0]
    ok(T + ' the update keeps the old frequency and adds form and amount', (i['frequency'], i['drug_form'], i['dose_qty'], i['dosage']) == ('3', 'tablet', 1, '400mg') and not [x for x in db.writes if x[0] == 'prescriptions'], i)
    ok(T + ' no JS errors', not errs, errs); ctx.close()

def switching(b):
    T = 'switching'; db = data(); errs = []; ctx = ctx_for(b, db); p = openp(ctx, errs)
    p.evaluate('openRxModal()'); p.wait_for_selector('#rxModal .rx-item-row'); q = lambda: p.input_value('.rx-qty')
    p.fill('.rx-qty', '5'); p.select_option('.rx-form', 'syrup'); ok(T + ' an amount typed before the form stays', q() == '5', q())
    p.select_option('.rx-spoon', 'ml'); ok(T + ' teaspoon → ml clears the number', q() == '', q())
    p.fill('.rx-qty', '5'); p.select_option('.rx-form', 'mouthwash'); ok(T + ' the same unit keeps the amount', q() == '5', q())
    one = lambda n: p.evaluate("n=>{const w=document.createElement('div');w.innerHTML=rxItemRowHtml({drug_name:'S',drug_form:'syrup',dose_qty:n});rxFormSync(w.firstElementChild);return [w.querySelector('.rx-qty').value,w.querySelector('.rx-spoon').value]}", n)
    ok(T + ' a saved amount opens in its unit', [one(5), one(7.5), one(4), one(None)] == [['1', 'spoon'], ['1.5', 'spoon'], ['4', 'ml'], ['', 'spoon']], [one(5), one(7.5), one(4), one(None)])
    p.select_option('.rx-form', 'gel'); p.select_option('.rx-form', 'tablet'); ok(T + ' «5 ml» never turns into «5 tablets», even through gel', q() == '', q())
    p.fill('.rx-qty', '4'); p.fill('.rx-drug', 'A'); p.fill('.rx-dosage', '500mg'); p.fill('.rx-dur', '5'); p.select_option('.rx-freq', 'جرعة واحدة فقط')
    ok(T + ' a single dose has no duration', p.locator('.rx-dur').is_hidden() and p.evaluate('rxCollectItems()')[0]['duration'] == '')
    p.select_option('.rx-freq', 'كل 8 ساعات'); ok(T + ' the duration comes back as typed', p.locator('.rx-dur').is_visible() and p.input_value('.rx-dur') == '5')
    p.select_option('.rx-form', 'other'); ok(T + ' «another form» asks for it in the instructions', 'شكل الدواء' in (p.get_attribute('.rx-instr', 'placeholder') or ''))
    # the medicines fail to save: no empty prescription is left, the form stays open as typed
    p.select_option('.rx-form', 'tablet'); p.fill('.rx-qty', '1'); n = len(db.rows('prescriptions'))
    p.evaluate("()=>{const f=window.sb.from.bind(window.sb);window.sb.from=t=>t==='prescription_items'?{insert:async()=>({error:{message:'x'}})}:f(t)}")
    p.click('#rxSaveBtn'); until(p, lambda: any(x[:2] == ('prescriptions', 'DELETE') for x in db.writes), 3000)
    ok(T + ' a failed save leaves no empty prescription and keeps the form', len(db.rows('prescriptions')) == n and any(x[:2] == ('prescriptions', 'POST') for x in db.writes) and p.locator('#rxModal .rx-drug').is_visible() and p.input_value('.rx-drug') == 'A')
    ok(T + ' no JS errors', not errs, errs); ctx.close()

def portal(b):
    T = 'portal 390'; db = data(); errs = []
    db.rpc['portal_info'] = {'status': 'ok', 'clinic_name': 'عيادة النور', 'clinic_phone': '0999999999', 'patient_name': 'سامر', 'expires_at': '2099-01-01T10:00:00Z', 'show': {'notes': True},
        'notes': {'postop': [], 'rx': [{'created_at': '2026-12-24T10:00:00Z', 'doctor': 'د. أيهم', 'notes': None, 'items': [
            {'drug': '<i>A</i>', 'form': 'syrup', 'qty': 5, 'dosage': '457mg/5ml', 'frequency': 'مرتين يومياً', 'duration': '5 أيام', 'instructions': 'بعد الأكل'},
            {'drug': 'augmantin', 'form': None, 'qty': None, 'dosage': '457', 'frequency': '3', 'duration': '5', 'instructions': None}]}]}}
    ctx = ctx_for(b, db, 390, 844); p = ctx.new_page(); p.on('pageerror', lambda e: errs.append(str(e)[:200]))
    p.goto(BASE + 'portal.html?t=' + 'ab' * 32); p.wait_for_selector('.rx-item', state='attached', timeout=15000)
    t = p.evaluate("()=>[...document.querySelectorAll('.rx-item')].map(e=>[...e.children].map(c=>c.textContent))")
    ok(T + ' labelled lines, new and old', t == [['<i>A</i> 457mg/5ml — شراب', 'الجرعة: ملعقة صغيرة (5 مل) كل مرة', 'التكرار: مرتين يومياً', 'المدة: 5 أيام', '📌 بعد الأكل'], ['augmantin', 'العيار: 457', 'التكرار: 3', 'المدة: 5']], t)
    ok(T + ' no sideways scroll, no JS errors', p.evaluate('()=>document.documentElement.scrollWidth-innerWidth<=1') and not errs, errs); ctx.close()

def everything(b, quick=False):
    for a in ([(390, 844, 'light', 'ar')] if quick else [(1366, 768, 'light', 'ar'), (1366, 768, 'dark', 'en'), (390, 844, 'dark', 'ar'), (360, 740, 'light', 'en')]): form(b, *a)
    template(b); switching(b); portal(b)
CLP, CSS = 'pp-clinical.js', 'patient-profile.css'
MUTANTS = [
    ('the unit does not follow the form', CLP, "u.textContent = f && !syrup ? f.unit : '';", "u.textContent = '';"),
    ('gel keeps an amount box', CLP, "row.querySelector('.rx-f-qty').hidden = !!(f && !f.unit);", ''),
    ('Arabic digits stay as typed', CLP, 'el.value = rxDigits(el.value); }', '{} }'),
    ('no warning before saving', CLP, 'if (_miss.length) {', 'if (false) {'),
    ('«complete» saves anyway', CLP, 'if (!_go) { _savePrescriptionInFlight = false; return; }', ''),
    ('a nameless medicine is dropped silently', CLP, "return stop(el('.rx-drug'), '⚠️ اكتب اسم الدواء');", ''),
    ('a non-number amount passes', CLP, "return stop(el('.rx-qty'), '⚠️ الكمية كل مرة رقم (مثال: 1 أو 2.5)');", '{}'),
    ('the typed frequency is lost', CLP, "freq = val('.rx-freq-other');", "freq = '';"),
    ('the old frequency is lost on update', CLP, "freq = r.getAttribute('data-old-freq') || '';", "freq = '';"),
    ('free-text duration lost', CLP, "instr = [instr, 'المدة: ' + it.duration].filter(Boolean).join(' — ');", ''),
    ('the hidden boxes show', CSS, '.rx-f[hidden],.rx-spoon[hidden],.rx-freq-other[hidden],.rx-old[hidden]{display:none;}', '.rx-freq-other,.rx-old{display:block;}'),
    ('fields overflow the card', CSS, '.rx-grid{display:grid;grid-template-columns:repeat(6,minmax(0,1fr));', '.rx-grid{display:grid;grid-template-columns:repeat(6,90px);'),
    ('the amount survives a unit change', CLP, "if (was && was !== now) row.querySelector('.rx-qty').value = '';", ''),
    ('five teaspoons pass', CLP, "if (qtyRaw && spoon && Number(qtyRaw) > 4) return", 'if (false) return'),
    ('teaspoons saved as ml', CLP, 'spoon ? Math.round(Number(qtyRaw) * 500) / 100 : Number(qtyRaw)', 'Number(qtyRaw)'),
    ('a saved 5 ml opens as five teaspoons', CLP, "if (form === 'syrup' && qty !== '' && spoon) qty = Number(qty) / 5;", ''),
    ('a single dose keeps a duration', CLP, "durRaw = freq === RX_ONCE ? '' : rxDigits", 'durRaw = rxDigits'),
    ('an empty prescription is left behind', CLP, "try { await window.sb.from('prescriptions').delete().eq('id', rxId).eq('owner_id', currentUser.id); } catch (e) {}", ''),
    ('the printed dose is empty', CLP, "escapeHtml(v.qty ? v.lines[0][1] : '—')", "'—'"),
    ('the portal shows bare numbers', 'portal.html', "esc(l[0]) + ': <bdi>'", "'<bdi>'"),
    ('the portal name unescaped', 'portal.html', '<b><bdi>\' + esc(v.name)', '<b><bdi>\' + (v.name)'),
]
with sync_playwright() as pw:
    b = pw.chromium.launch()
    if not SELF:
        everything(b)
        for f in F: print('FAIL ' + f)
        print(('✅' if not F else '❌') + ' خاناتُ الروشتة بمتصفحٍ حقيقي (M296): %d/%d' % (N[0] - len(F), N[0])); sys.exit(1 if F else 0)
    red = 0
    for name, fn, a, c in MUTANTS:
        MUT[0] = (fn, a, c); bit = None
        try: everything(b, True)
        except Bite as e: bit = str(e)
        except AssertionError as e: print('⛔ ' + str(e)); sys.exit(1)
        except Exception as e: bit = 'timeout: ' + str(e).split('\n')[0][:80]
        if bit: red += 1
        else: print('MUTANT SURVIVED: ' + name)
        if os.environ.get('RX_VERBOSE'): print('  %s ⇐ %s' % (name, bit))
    print(('✅' if red == len(MUTANTS) else '❌') + ' خاناتُ الروشتة (M296): %d/%d طفرة تعضّ' % (red, len(MUTANTS))); sys.exit(0 if red == len(MUTANTS) else 1)
