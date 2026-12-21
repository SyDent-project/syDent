#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""M287 — الفينير (مباشر · غير مباشر) على الصفحات الحقيقية بمتصفحٍ حقيقي فوق القاعدة الوهمية (e2e/backend.py).
يكمّل prove-veneer.js (منطقٌ ورسمٌ بـjsdom) بما لا يراه إلا متصفح: النقرُ على سطحٍ دهليزي، الحوارات، مكانُ الزر داخل النافذة،
الفينيرُ داخل سنّه بالمنظورين، والوضعان والواجهتان واللغتان.
  single — نقرُ الدهليزي على 12 ⇒ الفينيرُ معروض · يُرسى على الوجه كاملاً بلا شرائح · الحفظُ على VENEER ويمحو الحشوة الدهليزية
           والحالةَ ويحملها · الرسمُ بالمنظورين · زرُّ الإزالة داخل النافذة والحوار · الإزالةُ تعيد الحالة · الضرسُ لا يعرضه
  looks  — حاسوب/هاتف × فاتح/داكن × عربي/إنجليزي: الوجهُ كلُّه داخل سنّه · الشريطُ الإطباقي عند الحافة الدهليزية · المخطّطُ مهشّر ·
           التلميح · الترجمة · لا يلتقط النقر
  treat  — صفحة العلاجات: الفينيران محميّان ببلاطتهما · التعديلُ مقفول · المادةُ للمخبري · النسخةُ حرّة بوسمها · قبل الهجرة
--self-test: كلُّ طفرةٍ (ملفٌ يُخدَّم معدَّلاً) يجب أن تُسقط سيناريو."""
import os, sys, json, time
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'e2e'))
try:
    from playwright.sync_api import sync_playwright
except ImportError:
    print('⏭️  playwright غير مثبت — تخطّي مثبت الفينير على الصفحات الحقيقية'); sys.exit(0)
from backend import *
SELF = '--self-test' in sys.argv
PORT = 8954 + (1 if SELF else 0)
serve(PORT)
BASE = 'http://127.0.0.1:%d/' % PORT
FAILS, N, CTXS, MUT = [], [0], [], {}
class Bite(Exception): pass
def ok(tag, c, info=''):
    N[0] += 1
    if not c:
        FAILS.append(tag + (' — ' + str(info)[:300] if info != '' else ''))
        if SELF: raise Bite(tag)
VI = 'veneer'; VD = 'veneer-direct'; COMP = 'custom_1781292854422'

def TS(tooth, sf, key, st): return {'doctor_id': UID, 'patient_id': 'P1', 'tooth_num': str(tooth), 'surface': sf, 'treatment_key': key, 'status': st, 'provider_id': None, 'review_at': None, 'dx_key': None, 'unit_id': None}
def mk_db(tagged=True):
    db = base_db()
    for r in db.t['treatments']:
        r.setdefault('resto_kind', None); r.setdefault('root_post', None); r.setdefault('denture_svc', None); r.setdefault('multi_visit', None); r.setdefault('accepts_units', False); r.setdefault('pulpotomy', None); r.setdefault('material', None)
        if not tagged: r.pop('resto_kind', None)
    db.t['teeth_status'] = [TS(12, 'B', COMP, 'completed'), TS(12, 'V', 'cond-caries', 'condition'), TS(12, 'M', COMP, 'completed')]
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
    p.wait_for_selector('#upperJaw [data-tooth-cell="12"] svg', timeout=20000)
    p.wait_for_timeout(500)
    return ctx, p, errs

def click_surface(p, tooth, sf):
    sel = '.tooth-shape .crown-surface[data-tooth="%s"][data-surface="%s"]' % (tooth, sf)
    p.evaluate("(s)=>document.querySelector(s).scrollIntoView({block:'center',inline:'center'})", sel); p.wait_for_timeout(150)
    p.click(sel, force=True)
    p.wait_for_selector('#toothModal.open', timeout=8000); p.wait_for_timeout(250)

def dialog_ok(p, which='ok'):
    p.wait_for_selector('.sy-dialog', timeout=8000)
    btns = p.query_selector_all('.sy-dialog button'); txt = p.inner_text('.sy-dialog')
    (btns[-1] if which == 'ok' else btns[0]).click(); p.wait_for_timeout(350)
    return txt

def rows(db, tooth): return sorted([(r['surface'], r['treatment_key'], r['status']) for r in db.t['teeth_status'] if r['tooth_num'] == str(tooth)])
GEOM = """(t)=>{
  function cell(sel){ return document.querySelector(sel); }
  var f=cell('#upperJaw [data-tooth-cell="'+t+'"], #lowerJaw [data-tooth-cell="'+t+'"]'), o=cell('[data-occ-cell="'+t+'"]');
  var vf=f&&f.querySelector('path.tx-veneer'), vo=o&&o.querySelector('rect.tx-veneer');
  function inside(el, box){ if(!el) return null; var a=box.getBoundingClientRect(), b=el.getBoundingClientRect(); return b.left>=a.left-0.5 && b.right<=a.right+0.5 && b.top>=a.top-0.5 && b.bottom<=a.bottom+0.5 && b.width>8 && b.height>8; }
  var res={face:!!vf, occ:!!vo, faceFill: vf?vf.getAttribute('fill'):null, occFill: vo?vo.getAttribute('fill'):null,
    faceIn: vf?inside(vf, f.querySelector('svg.tooth-shape')):null, tip:(f&&f.querySelector('.tooth-tip')||{}).textContent||'', otip:(o&&o.querySelector('.tooth-tip')||{}).textContent||''};
  if (vo) { var sv=o.querySelector('svg'), a=sv.getBoundingClientRect(), b=vo.getBoundingClientRect(), cl=Math.max(a.top,b.top), cb=Math.min(a.bottom,b.bottom);
    res.occMidY=((cl+cb)/2-a.top)/a.height; res.occW=Math.min(a.right,b.right)-Math.max(a.left,b.left); res.occBoxW=a.width; }
  if (vf) { var c=f.querySelector('.crown-surface').getBoundingClientRect(); f.scrollIntoView({block:'center',inline:'center'}); var bb=vf.getBoundingClientRect(), e=document.elementFromPoint(bb.left+bb.width/2, bb.top+bb.height/2); res.hit=e?(e.getAttribute('class')||e.tagName):null; }
  return res; }"""

def sc_single(b):
    db = mk_db(); ctx, p, errs = open_card(b, db)
    click_surface(p, 12, 'B')
    allowed = p.evaluate("_txAllowed.map(function(t){return t.id;})")
    ok('both veneers offered on a front tooth', VI in allowed and VD in allowed, allowed)
    p.evaluate("pickToothTreatment('%s','فينير غير مباشر (مخبري)')" % VI); p.wait_for_timeout(300)
    st = p.evaluate("({cs: currentSurface, chips: getComputedStyle(document.getElementById('toothSurfaceChips')).display, head: document.getElementById('toothModalTitle').textContent})")
    ok('anchors on the whole facial face, no surface chips', st['cs'] == 'VENEER' and st['chips'] == 'none' and 'الوجه الدهليزي كاملاً' in st['head'], st)
    p.click('#toothStatusPicker [data-status="completed"]'); p.wait_for_timeout(150)
    p.click('#toothFoot .btn-save-m'); p.wait_for_timeout(1000)
    ok('saved on VENEER; the facial filling and caries cleared; the mesial filling stays', rows(db, 12) == [('M', COMP, 'completed'), ('VENEER', VI, 'completed')], rows(db, 12))
    vr = [r for r in db.t['teeth_status'] if r['tooth_num'] == '12' and r['surface'] == 'VENEER']
    ok('the caries is carried on the veneer row', len(vr) == 1 and 'V:cond-caries' in (vr[0].get('dx_key') or ''), vr)
    ses = [(s.get('surface'), s.get('treatment_key'), s.get('description')) for s in db.t['ledger_sessions']]
    ok('session on VENEER named «الوجه الدهليزي كاملاً»', len(ses) == 1 and ses[0][0] == 'VENEER' and (ses[0][2] or '').endswith('— الوجه الدهليزي كاملاً'), ses)
    g = p.evaluate(GEOM, '12')
    ok('drawn: the whole face and the facial band, in its colour', g['face'] and g['occ'] and g['faceFill'] == '#db2777' and g['occFill'] == '#db2777' and g['faceIn'] is True, g)
    ok('tooltips name it in both views', 'الوجه الدهليزي كاملاً' in g['tip'] and 'فينير غير مباشر' in g['tip'] and 'فينير غير مباشر' in g['otip'], (g['tip'], g['otip']))
    # remove: its button inside the modal, the confirm, the caries back on V
    click_surface(p, 12, 'B')
    btn = p.evaluate("(function(){var b=document.querySelector('#toothOptsContainer .tx-veneer-remove'); if(!b) return null; var r=b.getBoundingClientRect(), m=document.querySelector('#toothModal .modal-box').getBoundingClientRect(); return {t:b.textContent, inside: r.left>=m.left-1 && r.right<=m.right+1 && r.width>20};})()")
    ok('remove button names it and sits inside the modal', btn and btn['t'] == '🦷 إزالة «فينير غير مباشر (مخبري)»' and btn['inside'], btn)
    p.click('#toothOptsContainer .tx-veneer-remove'); txt = dialog_ok(p); p.wait_for_timeout(700)
    ok('confirm names it and the tooth', 'فينير غير مباشر (مخبري)' in txt and 'السن 12' in txt and 'الفينير وحده' in txt, txt)
    try:
        if p.query_selector('.sy-dialog'): dialog_ok(p, 'cancel'); p.wait_for_timeout(400)
    except Exception: pass
    ok('after removal: the caries is back on V, the filling stays, no veneer', rows(db, 12) == [('M', COMP, 'completed'), ('V', 'cond-caries', 'condition')], rows(db, 12))
    ok('chart: no veneer drawn on 12', not p.evaluate(GEOM, '12')['face'])
    # a molar does not offer it
    click_surface(p, 16, 'B')
    al16 = p.evaluate("_txAllowed.map(function(t){return t.id;})")
    ok('a molar does not offer the veneers', VI not in al16 and VD not in al16 and COMP in al16, al16)
    p.evaluate("closeModal('toothModal')")
    ok('no page errors (single)', not errs, errs)
    ctx.close()

def sc_looks(b, combos=None):
    for (w, h, tag) in [(1366, 768, 'desk'), (390, 844, 'mob')]:
        for theme in ['light', 'dark']:
            for lang in ['ar', 'en']:
                if combos and (tag, theme, lang) not in combos: continue
                db = mk_db()
                db.t['teeth_status'] += [TS(11, 'VENEER', VI, 'completed'), TS(21, 'VENEER', VD, 'planned'), TS(41, 'VENEER', VI, 'existing_other'), TS(14, 'VENEER', VI, 'completed')]
                ctx, p, errs = open_card(b, db, w, h, theme, lang)
                T = '%s/%s/%s' % (tag, theme, lang)
                g11, g21, g41, g14 = [p.evaluate(GEOM, t) for t in ('11', '21', '41', '14')]
                ok(T + ' faces drawn inside their teeth', all(g['face'] and g['faceIn'] is True for g in (g11, g21, g41, g14)), (g11, g21))
                ok(T + ' planned hatched · existing dashed', str(g21['faceFill']).startswith('url(#pv') and p.evaluate("document.querySelector('#lowerJaw [data-tooth-cell=\"41\"] path.tx-veneer').getAttribute('stroke-dasharray')") == '2.2 2', g21)
                ok(T + ' occlusal band on the facial edge, full width', g11['occMidY'] < 0.5 and g14['occMidY'] < 0.5 and g41['occMidY'] > 0.5 and g11['occW'] > g11['occBoxW'] * 0.6, (g11.get('occMidY'), g41.get('occMidY'), g11.get('occW'), g11.get('occBoxW')))
                ok(T + ' the face does not catch clicks', g11['hit'] is not None and 'crown-surface' in g11['hit'], g11['hit'])
                if lang == 'en':
                    ok('en: tooltip label translated', 'Whole facial surface:' in g11['tip'], g11['tip'])
                    click_surface(p, 11, 'B')
                    bt = p.evaluate("(function(){var b=document.querySelector('#toothOptsContainer .tx-veneer-remove'); return b ? {t:b.textContent, title:b.getAttribute('title')} : null;})()")
                    ok('en: remove button translated around the clinic name', bt and bt['t'] == '🦷 Remove «فينير غير مباشر (مخبري)»' and 'Removes the veneer only' in (bt['title'] or ''), bt)
                    p.click('#toothOptsContainer .tx-veneer-remove'); p.wait_for_selector('.sy-dialog'); p.wait_for_timeout(300)
                    dt = p.inner_text('.sy-dialog')
                    ok('en: confirm translated', 'Remove «فينير غير مباشر (مخبري)» from tooth 11?' in dt and 'Only the veneer is removed' in dt, dt)
                    p.query_selector_all('.sy-dialog button')[0].click(); p.wait_for_timeout(300)
                    p.evaluate("closeModal('toothModal')")
                ok(T + ' no page errors', not errs, errs)
                ctx.close()

def sc_treatments(b):
    db = mk_db()
    ctx = ctx_for(b, db); p = ctx.new_page(); p.set_default_timeout(15000); errs = []
    p.on('pageerror', lambda e: errs.append(str(e)[:300]))
    p.goto(BASE + 'treatments.html'); p.wait_for_selector('#treatGrid > div', timeout=20000); p.wait_for_timeout(700)
    st = p.evaluate("(function(){function f(k){return treatments.find(function(t){return t.treatment_key===k;});} return {m:window.__m287T, tile:document.querySelector('.target-opt[data-m287]').style.display, pi:isProtectedTreatment(f('veneer')), pd:isProtectedTreatment(f('veneer-direct')), ui:uiTargetOf(f('veneer')), comp:isProtectedTreatment(f('custom_1781292854422'))};})()")
    ok('veneers protected, shown as their own target; the tile is visible', st['m'] is True and st['tile'] == '' and st['pi'] is True and st['pd'] is True and st['ui'] == 'veneer' and st['comp'] is False, st)
    p.evaluate("(function(){var f=treatments.find(function(t){return t.treatment_key==='veneer';}); editTreatment(f.id);})()"); p.wait_for_timeout(700)
    lock = p.evaluate("({pe: document.getElementById('targetPartPicker').style.pointerEvents, sel: (document.querySelector('.target-opt.selected')||{getAttribute:function(){return null;}}).getAttribute('data-target'), mat: getComputedStyle(document.getElementById('tMaterialWrap')).display, mv: document.getElementById('tMaterial').value})")
    ok('editing the lab veneer: target locked on the veneer tile, material e.max shown', lock['pe'] == 'none' and lock['sel'] == 'veneer' and lock['mat'] != 'none' and lock['mv'] == 'emax', lock)
    p.fill('#tPrice', '400000'); p.evaluate("pickTarget('crown')"); p.evaluate("saveTreatment()"); p.wait_for_timeout(900)
    vr = next(r for r in db.t['treatments'] if r['treatment_key'] == VI)
    ok('save keeps crown + resto_kind=veneer despite a tampered picker', vr['target_part'] == 'crown' and vr.get('resto_kind') == 'veneer' and str(vr['price']) in ('400000', '400000.0'), {k: vr.get(k) for k in ('target_part', 'resto_kind', 'price')})
    p.evaluate("loadTreatments()"); p.wait_for_timeout(700)
    p.evaluate("(function(){var f=treatments.find(function(t){return t.treatment_key==='veneer';}); duplicateTreatment(f.id);})()"); p.wait_for_timeout(500)
    sel = p.evaluate("(document.querySelector('.target-opt.selected')||{getAttribute:function(){return null;}}).getAttribute('data-target')")
    p.fill('#tName', 'فينير زركون'); p.evaluate("saveTreatment()"); p.wait_for_timeout(900)
    cp = [r for r in db.t['treatments'] if r['name'] == 'فينير زركون']
    ok('the copy keeps the veneer tile and tag under its own key, and is free', sel == 'veneer' and len(cp) == 1 and cp[0].get('resto_kind') == 'veneer' and cp[0]['target_part'] == 'crown' and str(cp[0]['treatment_key']).startswith('custom_')
       and p.evaluate("(function(){var c=treatments.find(function(t){return t.name==='فينير زركون';}); return c ? isProtectedTreatment(c) : null;})()") is False, (sel, cp))
    p.evaluate("openAddModal()"); p.wait_for_timeout(300); p.fill('#tName', 'حشوة اختبار'); p.fill('#tPrice', '0'); p.evaluate("pickTarget('veneer'); pickTarget('crown')"); p.evaluate("saveTreatment()"); p.wait_for_timeout(900)
    nt = [r for r in db.t['treatments'] if r['name'] == 'حشوة اختبار']
    ok('a crown treatment is saved with resto_kind NULL', len(nt) == 1 and nt[0]['target_part'] == 'crown' and nt[0].get('resto_kind') is None, nt)
    ok('no page errors (treatments)', not errs, errs)
    ctx.close()
    db2 = mk_db(tagged=False)
    ctx = ctx_for(b, db2); p = ctx.new_page(); p.set_default_timeout(15000)
    p.goto(BASE + 'treatments.html'); p.wait_for_selector('#treatGrid > div', timeout=20000); p.wait_for_timeout(700)
    st = p.evaluate("(function(){var f=treatments.find(function(t){return t.treatment_key==='veneer';}); return {m:window.__m287T, tile:document.querySelector('.target-opt[data-m287]').style.display, ui:f?uiTargetOf(f):null};})()")
    ok('before the migration: tile hidden, a veneer row is a plain crown surface', st['m'] is False and st['tile'] == 'none' and st['ui'] == 'crown', st)
    ctx.close()

SCEN = {'single': sc_single, 'looks': sc_looks, 'treat': sc_treatments}
MUTANTS = [
  ('الفينيرُ يُرسى على السطح المنقور', 'single', 'pp-dental.js', "    currentSurface = VENEER_SURFACE; currentSurfaces = [];", "    currentSurfaces = [];"),
  ('الوجهُ لا يُمحى', 'single', 'pp-dental.js', "      var _vdx = await subsumeVeneerFace(currentTooth, isExtractionLandedStatus(pendingTreatStatus), patientId);", "      var _vdx = '';"),
  ('زرُّ الإزالة يختفي', 'single', 'pp-dental.js', "  if (_vnSm[VENEER_SURFACE]) {", "  if (false) {"),
  ('الإزالةُ لا تعيد الحالة', 'single', 'pp-dental.js', "  if (_dxBack.length) await dxRestoreAfterRemoval(num, VENEER_SURFACE, _dxBack);", ""),
  ('الضرسُ يعرضه', 'single', 'pp-dental.js', "    if (veneerRefusal(n, t)) return false;   /* M287", "    if (false) return false;   /* M287"),
  ('الوجهُ لا يُرسم', 'looks', 'pp-dental.js', "  if (sm[VENEER_SURFACE] && T_FILL[sm[VENEER_SURFACE]] && !hasCrownFull) {", "  if (false) {"),
  ('الوجهُ يلتقط النقر', 'looks', 'pp-dental.js', "' stroke-linejoin=\"round\" pointer-events=\"none\"></path>';\n  }", "' stroke-linejoin=\"round\"></path>';\n  }"),
  ('الشريطُ على الحافة الأخرى', 'looks', 'pp-dental.js', "b.x0-OS, bTop?b.y0-OS:b.y1-_vh,", "b.x0-OS, bTop?b.y1-_vh:b.y0-OS,"),
  ('الحالةُ لا تُرسم', 'looks', 'pp-dental.js', "    var _vna = txPathAttrs(txStatusOf(sm, VENEER_SURFACE), T_FILL[_vnK], _vnS, 'pv' + gid, 0.9);", "    var _vna = txPathAttrs('completed', T_FILL[_vnK], _vnS, 'pv' + gid, 0.9);"),
  ('التلميحُ عربيٌّ بالإنجليزية', 'looks-en', 'i18n-en.js', "    'الوجه الدهليزي كاملاً': 'Whole facial surface',\n", ""),
  ('الفينيرُ يُحذف', 'treat', 'treatments.html', "  if ((key === 'veneer' || key === 'veneer-direct') && t.resto_kind === 'veneer' && tp === 'crown') return true;", ""),
  ('الحفظُ يُسقط الوسم', 'treat', 'treatments.html', "      if (window.__m287T) insertPayload.resto_kind = dbTargetOf(pickedTarget).resto_kind || null;", ""),
  ('لا مادةَ للفينير المخبري', 'treat', 'treatments.html', "window.SyMaterial.applies((ui === 'veneer' || ui === 'inlay' || ui === 'onlay') ? 'crown' : ui, needsLab)", "window.SyMaterial.applies((ui === 'inlay' || ui === 'onlay') ? 'crown' : ui, needsLab)"),
  ('البلاطةُ ظاهرةٌ قبل الهجرة', 'treat', 'treatments.html', "  for (var i = 0; i < ts.length; i++) ts[i].style.display = window.__m287T ? '' : 'none';", "  for (var i = 0; i < ts.length; i++) ts[i].style.display = '';"),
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
            except Exception as e: ok(name + ': السيناريو أكمل بلا استثناء', False, repr(e)[:300])
        b.close()
        for f in FAILS: print('FAIL', f)
        print(('✅' if not FAILS else '❌') + ' مثبت الفينير على الصفحات الحقيقية: ' + str(N[0] - len(FAILS)) + '/' + str(N[0]))
        sys.exit(0 if not FAILS else 1)
    if only: MUTANTS = [m for m in MUTANTS if m[1] in only]
    dead = [t for t, sc, f, a, r in MUTANTS if open(os.path.join(ROOT, f), encoding='utf-8').read().count(a) != 1]
    if dead:
        for t in dead: print('  ✗ طفرةٌ بلا مرساةٍ فريدة:', t)
        print('❌ مثبت الفينير على الصفحات الحقيقية: %d طفرة بلا مرساة' % len(dead)); sys.exit(1)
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
    print(('✅' if bit == len(MUTANTS) else '❌') + ' مثبت الفينير على الصفحات الحقيقية: %d/%d طفرات تعضّ' % (bit, len(MUTANTS)))
    sys.exit(0 if bit == len(MUTANTS) else 1)
