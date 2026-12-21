#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""M289 — Inlay و Onlay على الصفحات الحقيقية بمتصفحٍ حقيقي فوق القاعدة الوهمية (e2e/backend.py).
يكمّل prove-inlay-onlay.js (منطقٌ ورسمٌ بـjsdom) بما لا يراه إلا متصفح: النقرُ على سطح ضرسٍ حقيقي، شرائحُ الأسطح بالنقر الفعلي،
إطارُ المخبر وحدبةُ الـOnlay داخل سنّهما بالمنظورين، والوضعان والواجهتان واللغتان.
  single — نقرُ الإطباقي على 16 ⇒ العلاجان معروضان · الـOnlay يضيف الحدبةَ الحنكية وشريحتُها مؤشَّرة · نزعُ آخر حدبة مرفوضٌ برسالة ·
           الحفظُ على MODL ويحلّ محلّ الحشوة · الرسمُ: إطارٌ وحدبةٌ بعرض السن · السنُّ الأمامي لا يعرضهما
  looks  — حاسوب/هاتف × فاتح/داكن × عربي/إنجليزي: الإطارُ داخل سنّه ولا يلتقط النقر · لا إطارَ للمخطّط ولا للحشوة العادية ·
           الحدبةُ بعرض السن · ترجمةُ رسالة الحدبة
  treat  — صفحة العلاجات: البلاطتان والعلاجان المحميّان · التعديلُ مقفول على البلاطة · المادة · الحفظُ يُبقي الوسم · النسخةُ حرّة
--self-test: كلُّ طفرةٍ (ملفٌ يُخدَّم معدَّلاً) يجب أن تُسقط سيناريو."""
import os, sys, json, time
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'e2e'))
try:
    from playwright.sync_api import sync_playwright
except ImportError:
    print('⏭️  playwright غير مثبت — تخطّي مثبت Inlay/Onlay على الصفحات الحقيقية'); sys.exit(0)
from backend import *
SELF = '--self-test' in sys.argv
PORT = 8956 + (1 if SELF else 0)
serve(PORT)
BASE = 'http://127.0.0.1:%d/' % PORT
FAILS, N, CTXS, MUT = [], [0], [], {}
class Bite(Exception): pass
def ok(tag, c, info=''):
    N[0] += 1
    if not c:
        FAILS.append(tag + (' — ' + str(info)[:1500] if info != '' else ''))
        if SELF: raise Bite(tag)
IN = 'inlay'; ON = 'onlay'; COMP = 'custom_1781292854422'

def TS(tooth, sf, key, st): return {'doctor_id': UID, 'patient_id': 'P1', 'tooth_num': str(tooth), 'surface': sf, 'treatment_key': key, 'status': st, 'provider_id': None, 'review_at': None, 'dx_key': None, 'unit_id': None}
def mk_db():
    db = base_db()
    for r in db.t['treatments']:
        r.setdefault('resto_kind', None); r.setdefault('root_post', None); r.setdefault('denture_svc', None); r.setdefault('multi_visit', None); r.setdefault('accepts_units', False); r.setdefault('pulpotomy', None); r.setdefault('material', None)
    db.t['teeth_status'] = [TS(16, 'O', COMP, 'completed')]
    db.t['ledger_sessions'] = []
    return db

def ctx_for(b, db, w=1366, h=768, theme='light', lang='ar'):
    ctx = context(b, db, w, h, theme, lang); CTXS.append(ctx)
    def serve_mut(rt):
        name = rt.request.url.split('?')[0].split('/')[-1]
        if name in MUT:
            s = open(os.path.join(ROOT, name), encoding='utf-8').read(); a, r = MUT[name]
            if a not in s: raise RuntimeError('طفرةٌ بلا مرساة: ' + name)
            return rt.fulfill(status=200, content_type='text/html; charset=utf-8' if name.endswith('.html') else ('text/css; charset=utf-8' if name.endswith('.css') else 'application/javascript; charset=utf-8'), body=s.replace(a, r, 1))
        return rt.fallback()
    ctx.route('http://127.0.0.1:%d/**' % PORT, serve_mut)
    return ctx

def open_card(b, db, w=1366, h=768, theme='light', lang='ar'):
    ctx = ctx_for(b, db, w, h, theme, lang)
    p = ctx.new_page(); p.set_default_timeout(15000); errs = []
    p.on('pageerror', lambda e: errs.append(str(e)[:300]))
    p.goto(BASE + 'patient-profile.html?id=P1')
    p.wait_for_selector('#upperJaw [data-tooth-cell="16"] svg', timeout=20000)
    p.wait_for_timeout(500)
    return ctx, p, errs

def click_surface(p, tooth, sf):
    """نقرٌ حقيقي بالفأرة على أول نقطةٍ ظاهرة من السطح (المنظور الدهليزي ثم الإطباقي) — السطحُ الملوَّن يتجاوز حدودَ السن ثم يُقصّ"""
    sel = '.tooth-shape .crown-surface[data-tooth="%s"][data-surface="%s"]' % (tooth, sf)
    pt = p.evaluate("""(s)=>{ var els=Array.from(document.querySelectorAll(s));
      for (var i=0;i<els.length;i++){ var el=els[i]; el.scrollIntoView({block:'center',inline:'center'});
        var r=el.getBoundingClientRect(), v=el.closest('svg').getBoundingClientRect();
        var l=Math.max(r.left,v.left), rr=Math.min(r.right,v.right), t=Math.max(r.top,v.top), bb=Math.min(r.bottom,v.bottom);
        for (var fy of [0.5,0.35,0.65,0.8,0.2]) { var x=(l+rr)/2, y=t+(bb-t)*fy, e=document.elementFromPoint(x,y); if (e===el) return {x:x,y:y}; } }
      return null; }""", sel)
    if not pt: raise RuntimeError('surface not clickable: %s %s' % (tooth, sf))
    p.mouse.click(pt['x'], pt['y'])
    p.wait_for_selector('#toothModal.open', timeout=8000); p.wait_for_timeout(250)

def dialog_ok(p, which='ok'):
    p.wait_for_selector('.sy-dialog', timeout=8000)
    btns = p.query_selector_all('.sy-dialog button'); txt = p.inner_text('.sy-dialog')
    (btns[-1] if which == 'ok' else btns[0]).click(); p.wait_for_timeout(350)
    return txt

def rows(db, tooth): return sorted([(r['surface'], r['treatment_key'], r['status']) for r in db.t['teeth_status'] if r['tooth_num'] == str(tooth)])
GEOM = """(t)=>{
  var f=document.querySelector('#upperJaw [data-tooth-cell="'+t+'"], #lowerJaw [data-tooth-cell="'+t+'"]'), o=document.querySelector('[data-occ-cell="'+t+'"]');
  function rects(root, sel){ return root ? Array.from(root.querySelectorAll(sel)) : []; }
  function vis(el, svg){ var a=svg.getBoundingClientRect(), b=el.getBoundingClientRect(); return {l:Math.max(a.left,b.left), r:Math.min(a.right,b.right), t:Math.max(a.top,b.top), b:Math.min(a.bottom,b.bottom), sw:a.width, sl:a.left, sr:a.right, st:a.top, sb:a.bottom}; }
  var fs=f&&f.querySelector('svg.tooth-shape'), os=o&&o.querySelector('svg');
  var ff=rects(f,'.tx-lab-frame'), of=rects(o,'.tx-lab-frame');
  var res={ff:ff.length, of:of.length, stroke: ff.length?ff[0].getAttribute('stroke'):null, tip:(f&&f.querySelector('.tooth-tip')||{}).textContent||''};
  res.framesNoHit = ff.concat(of).every(function(x){ return x.getAttribute('pointer-events')==='none'; });
  res.inside = ff.every(function(x){ var v=vis(x, fs); return v.r-v.l>2 && v.b-v.t>2; });
  var ob=rects(o,'rect').filter(function(x){ return x.getAttribute('fill')==='#7c3aed' && !x.classList.contains('tx-lab-frame'); });
  res.onlayOccW = ob.length ? Math.max.apply(null, ob.map(function(x){ var v=vis(x, os); return v.r-v.l; })) : 0;
  res.occBoxW = os ? os.getBoundingClientRect().width : 0;
  var cs=rects(o,'rect').filter(function(x){ return x.getAttribute('fill')==='#0f6b99' && !x.classList.contains('tx-lab-frame'); });
  res.compOccW = cs.length ? Math.max.apply(null, cs.map(function(x){ var v=vis(x, os); return v.r-v.l; })) : 0;
  if (ff.length) { f.scrollIntoView({block:'center',inline:'center'}); var bb=ff[0].getBoundingClientRect(), e=document.elementFromPoint(bb.left+bb.width/2, bb.top+bb.height/2); res.hit=e?(e.getAttribute('class')||e.tagName):null; }
  return res; }"""

def chips_on(p): return p.evaluate("Array.from(document.querySelectorAll('#toothSurfaceChipsRow button')).filter(function(b){return /^✓/.test(b.textContent);}).length")
def click_chip(p, sk):
    p.click('#toothSurfaceChipsRow button[onclick="toggleSurfaceChip(\'%s\')"]' % sk); p.wait_for_timeout(200)
def toast(p):
    try: return p.inner_text('#syToast')
    except Exception: return ''

def sc_single(b):
    db = mk_db(); ctx, p, errs = open_card(b, db)
    click_surface(p, 16, 'O')
    allowed = p.evaluate("_txAllowed.map(function(t){return t.id;})")
    ok('inlay and onlay offered on a molar', IN in allowed and ON in allowed, allowed)
    p.evaluate("pickToothTreatment('%s','Onlay (حشوة مخبرية مغطية)')" % ON); p.wait_for_timeout(300)
    st = p.evaluate("({cs: currentSurface, chips: getComputedStyle(document.getElementById('toothSurfaceChips')).display, head: document.getElementById('toothModalTitle').textContent, lab: surfLabelFor('OL', 16)})")
    ok('the onlay adds the palatal cusp: O+L, chips shown with both on', st['cs'] == 'OL' and st['chips'] != 'none' and chips_on(p) == 2 and st['lab'] in st['head'], st)
    click_chip(p, 'L')
    ok('the last cusp cannot be removed, with a message', p.evaluate("currentSurface") == 'OL' and 'حدبة واحدة على الأقل' in toast(p), (p.evaluate("currentSurface"), toast(p)))
    click_chip(p, 'M'); click_chip(p, 'D')
    ok('other surfaces are free', p.evaluate("currentSurface") == 'MODL', p.evaluate("currentSurface"))
    p.click('#toothStatusPicker [data-status="completed"]'); p.wait_for_timeout(150)
    p.click('#toothFoot .btn-save-m'); p.wait_for_timeout(1000)
    ok('saved as one MODL row; the old occlusal filling is replaced', rows(db, 16) == [('MODL', ON, 'completed')], rows(db, 16))
    ses = [(s.get('surface'), s.get('treatment_key')) for s in db.t['ledger_sessions']]
    ok('one session on MODL', ses == [('MODL', ON)], ses)
    g = p.evaluate(GEOM, '16')
    ok('drawn: lab frame in both views, inside the tooth, never catching clicks', g['ff'] > 0 and g['of'] > 0 and g['stroke'] == '#4c1d95' and g['inside'] and g['framesNoHit'] and g['hit'] is not None and 'tx-lab-frame' not in g['hit'], g)
    ok('the cusp spans the tooth on the occlusal view', g['onlayOccW'] > g['occBoxW'] * 0.6, g)
    click_surface(p, 13, 'B')
    al = p.evaluate("_txAllowed.map(function(t){return t.id;})")
    ok('a front tooth does not offer them', IN not in al and ON not in al and COMP in al, al)
    p.evaluate("closeModal('toothModal')")
    ok('no page errors (single)', not errs, errs)
    ctx.close()

def sc_looks(b, combos=None):
    for (w, h, tag) in [(1366, 768, 'desk'), (390, 844, 'mob')]:
        for theme in ['light', 'dark']:
            for lang in ['ar', 'en']:
                if combos and (tag, theme, lang) not in combos: continue
                db = mk_db()
                db.t['teeth_status'] = [TS(26, 'MOD', IN, 'completed'), TS(46, 'MODB', ON, 'completed'), TS(36, 'MODB', COMP, 'completed'), TS(45, 'OD', IN, 'planned'), TS(16, 'O', COMP, 'completed')]
                ctx, p, errs = open_card(b, db, w, h, theme, lang)
                T = '%s/%s/%s' % (tag, theme, lang)
                g26, g46, g36, g45 = [p.evaluate(GEOM, t) for t in ('26', '46', '36', '45')]
                ok(T + ' lab frames on the inlay and the onlay, inside their teeth', g26['ff'] > 0 and g26['of'] > 0 and g46['ff'] > 0 and g46['of'] > 0 and g26['inside'] and g46['inside'] and g26['stroke'] == '#115e59', (g26, g46))
                ok(T + ' no frame on a planned inlay or a chairside filling', g45['ff'] == 0 and g45['of'] == 0 and g36['ff'] == 0 and g36['of'] == 0, (g45, g36))
                ok(T + ' frames never catch clicks', g26['framesNoHit'] and g26['hit'] is not None and 'tx-lab-frame' not in g26['hit'], g26.get('hit'))
                ok(T + ' the onlay cusp spans the tooth, the filling stays central', g46['onlayOccW'] > g36['compOccW'] + 8 and g46['onlayOccW'] > g46['occBoxW'] * 0.6, (g46['onlayOccW'], g36['compOccW'], g46['occBoxW']))
                if lang == 'en':
                    click_surface(p, 16, 'O'); p.evaluate("pickToothTreatment('%s','Onlay')" % ON); p.wait_for_timeout(300)
                    click_chip(p, 'L')
                    ok('en: the cusp message translated', 'An onlay covers at least one cusp' in toast(p), toast(p))
                    p.evaluate("closeModal('toothModal')")
                ok(T + ' no page errors', not errs, errs)
                ctx.close()

def sc_treatments(b):
    db = mk_db()
    ctx = ctx_for(b, db); p = ctx.new_page(); p.set_default_timeout(15000); errs = []
    p.on('pageerror', lambda e: errs.append(str(e)[:300]))
    p.goto(BASE + 'treatments.html'); p.wait_for_selector('#treatGrid > div', timeout=20000); p.wait_for_timeout(700)
    st = p.evaluate("(function(){function f(k){return treatments.find(function(t){return t.treatment_key===k;});} var ti=document.querySelector('.target-opt[data-target=\"inlay\"]'), to=document.querySelector('.target-opt[data-target=\"onlay\"]'); return {ti:ti?ti.style.display:'x', to:to?to.style.display:'x', pi:isProtectedTreatment(f('inlay')), po:isProtectedTreatment(f('onlay')), ui:uiTargetOf(f('inlay')), uo:uiTargetOf(f('onlay'))};})()")
    ok('both tiles visible; inlay and onlay protected, shown as their own targets', st == {'ti': '', 'to': '', 'pi': True, 'po': True, 'ui': 'inlay', 'uo': 'onlay'}, st)
    p.evaluate("(function(){var f=treatments.find(function(t){return t.treatment_key==='onlay';}); editTreatment(f.id);})()"); p.wait_for_timeout(700)
    lock = p.evaluate("({pe: document.getElementById('targetPartPicker').style.pointerEvents, sel: (document.querySelector('.target-opt.selected')||{getAttribute:function(){return null;}}).getAttribute('data-target'), mat: getComputedStyle(document.getElementById('tMaterialWrap')).display, mv: document.getElementById('tMaterial').value})")
    ok('editing the onlay: target locked on its tile, material e.max shown', lock['pe'] == 'none' and lock['sel'] == 'onlay' and lock['mat'] != 'none' and lock['mv'] == 'emax', lock)
    p.fill('#tPrice', '900000'); p.evaluate("pickTarget('crown')"); p.evaluate("saveTreatment()"); p.wait_for_timeout(900)
    orow = next(r for r in db.t['treatments'] if r['treatment_key'] == ON)
    ok('save keeps crown + resto_kind=onlay despite a tampered picker', orow['target_part'] == 'crown' and orow.get('resto_kind') == 'onlay' and str(orow['price']) in ('900000', '900000.0'), {k: orow.get(k) for k in ('target_part', 'resto_kind', 'price')})
    p.evaluate("loadTreatments()"); p.wait_for_timeout(700)
    p.evaluate("(function(){var f=treatments.find(function(t){return t.treatment_key==='inlay';}); duplicateTreatment(f.id);})()"); p.wait_for_timeout(500)
    sel = p.evaluate("(document.querySelector('.target-opt.selected')||{getAttribute:function(){return null;}}).getAttribute('data-target')")
    p.fill('#tName', 'Inlay ذهب'); p.evaluate("saveTreatment()"); p.wait_for_timeout(900)
    cp = [r for r in db.t['treatments'] if r['name'] == 'Inlay ذهب']
    ok('the copy keeps the inlay tile and tag under its own key, and is free', sel == 'inlay' and len(cp) == 1 and cp[0].get('resto_kind') == 'inlay' and cp[0]['target_part'] == 'crown' and str(cp[0]['treatment_key']).startswith('custom_')
       and p.evaluate("(function(){var c=treatments.find(function(t){return t.name==='Inlay ذهب';}); return c ? isProtectedTreatment(c) : null;})()") is False, (sel, cp))
    ok('no page errors (treatments)', not errs, errs)
    ctx.close()

SCEN = {'single': sc_single, 'looks': sc_looks, 'treat': sc_treatments}
MUTANTS = [
  ('الحدبةُ لا تُضاف', 'single', 'pp-dental.js', "      var _onC = onlaySurfaceCode(currentTooth, currentSurface);", "      var _onC = currentSurface;"),
  ('الشرائحُ تبقى بالخطوة الأولى', 'single', 'pp-dental.js', "window.__onlayPick = true; _onPick = true; toothChipsPlace(true); renderSurfaceChips();", "_onPick = true;"),
  ('آخرُ حدبةٍ تُنزع', 'single', 'pp-dental.js', "    if ((surf === 'B' || surf === 'L') && isOnlayKey(pendingToothStatus)", "    if (false"),
  ('الأماميُّ يعرضهما', 'single', 'pp-dental.js', "    if (inlayOnlayRefusal(n, t)) return false;", "    if (false) return false;"),
  ('الحدبةُ الحنكية بالسفلي', 'single', 'pp-dental.js', "return (q === 1 || q === 2) ? 'L' : 'B'; }", "return (q === 1 || q === 2) ? 'B' : 'L'; }"),
  ('لا إطارَ دهليزياً', 'looks', 'pp-dental.js', "  svg += overlayRect(s.O, true, 'u') + overlayRect(s.B, false, 'u') + overlayRect(s.L, false, 'u') + overlayRect(s.left, false, 'u') + overlayRect(s.right, false, 'u');   /* M289 */\n", ""),
  ('الإطارُ يلتقط النقر', 'looks', 'pp-dental.js', "\" stroke-width=\"3\" clip-path=\"url(#cc' + gid + ')\" pointer-events=\"none\"></rect>';", "\" stroke-width=\"3\" clip-path=\"url(#cc' + gid + ')\"></rect>';"),
  ('إطارٌ للمخطّط', 'looks', 'pp-dental.js', "      if (!useColor || !isLabSurfaceKey(tk) || txStatusOf(sm, fillKey) === 'planned') return '';", "      if (!useColor || !isLabSurfaceKey(tk)) return '';"),
  ('الحدبةُ وسطيةٌ إطباقياً', 'looks', 'pp-dental.js', "    if(!ant&&(key==='B'||key==='L')&&isOnlayKey(tk)){rx=b.x0-OS;rw=(b.x1-b.x0)+2*OS;}", ""),
  ('رسالةُ الحدبة عربيةٌ بالإنجليزية', 'looks-en', 'i18n-en.js', "    '🦷 الـ Onlay يغطي حدبة واحدة على الأقل (دهليزي أو لساني)': '🦷 An onlay covers at least one cusp (buccal or lingual)',\n", ""),
  ('الـOnlay يُحذف', 'treat', 'treatments.html', "  if ((key === 'inlay' || key === 'onlay') && t.resto_kind === key && tp === 'crown') return true;", ""),
  ('البلاطتان مخفيتان', 'treat', 'treatments.html', '<div class="target-opt" data-target="inlay" data-m287 style="display:none;">', '<div class="target-opt" data-target="inlay" style="display:none;">'),
  ('الحفظُ يُسقط الوسم', 'treat', 'treatments.html', "  if (ui === 'inlay' || ui === 'onlay') return { target_part: 'crown', denture_svc: null, resto_kind: ui };", ""),
  ('لا مادةَ للـOnlay', 'treat', 'treatments.html', "window.SyMaterial.applies((ui === 'veneer' || ui === 'inlay' || ui === 'onlay') ? 'crown' : ui, needsLab)", "window.SyMaterial.applies(ui === 'veneer' ? 'crown' : ui, needsLab)"),
]
def run(name, b):
    if name == 'looks-en': return sc_looks(b, [('desk', 'light', 'en')])
    if name == 'looks' and SELF: return sc_looks(b, [('desk', 'light', 'ar')])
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
            except Exception as e: ok(name + ': السيناريو أكمل بلا استثناء', False, repr(e)[:1500])
        b.close()
        for f in FAILS: print('FAIL', f)
        print(('✅' if not FAILS else '❌') + ' مثبت Inlay/Onlay على الصفحات الحقيقية: ' + str(N[0] - len(FAILS)) + '/' + str(N[0]))
        sys.exit(0 if not FAILS else 1)
    if only: MUTANTS = [m for m in MUTANTS if m[1] in only]
    dead = [t for t, sc, f, a, r in MUTANTS if open(os.path.join(ROOT, f), encoding='utf-8').read().count(a) != 1]
    if dead:
        for t in dead: print('  ✗ طفرةٌ بلا مرساةٍ فريدة:', t)
        print('❌ مثبت Inlay/Onlay على الصفحات الحقيقية: %d طفرة بلا مرساة' % len(dead)); sys.exit(1)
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
    print(('✅' if bit == len(MUTANTS) else '❌') + ' مثبت Inlay/Onlay على الصفحات الحقيقية: %d/%d طفرات تعضّ' % (bit, len(MUTANTS)))
    sys.exit(0 if bit == len(MUTANTS) else 1)
