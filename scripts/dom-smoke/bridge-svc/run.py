#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""M266 — «خدمات الجسر» على الصفحات الحقيقية بمتصفحٍ حقيقي فوق القاعدة الوهمية (e2e/backend.py).
الخدمةُ (إلصاق · فك · إصلاح) جلسةُ فكٍّ مربوطةٌ بأسنان جسرٍ قائم — صفرُ كتابةٍ على المخطط.
  flow  — الزرُّ وقائمةُ العلاجات على أسنان الجسر وحدها (لا على جسرٍ مخطّط ولا على سنٍّ عادي) · الحفظُ من الزر ومن
          القائمة (منجز · مخطّط) · لا صفَّ مخطط يُكتب · الجسرُ يبقى مرسوماً · العدُّ والتلميح · الإنجازُ والحذفُ لا يمسّان
          صفوف الجسر · المنطقةُ والتحديد المتعدد والفحص لا تعرضها
  looks — حاسوب فاتح عربي · هاتف داكن إنجليزي: الزرُّ داخل النافذة · الترجمة · بلا أخطاء
  portal — بوابةُ المريض (M270): خدمةُ الجسر بأسنانه بالسابقة والخطة · الفكُّ العادي باقٍ
  treat — صفحة العلاجات: البلاطة · بطاقةُ «الصاق جسر» · اقتراحُ الاسم · الحفظُ بالوسم · قبل الترحيل البلاطةُ مخفية
--self-test: كلُّ طفرةٍ (ملفٌ يُخدَّم معدَّلاً) يجب أن تُسقط سيناريو."""
import os, sys, json, time
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'e2e'))
try:
    from playwright.sync_api import sync_playwright
except ImportError:
    print('⏭️  playwright غير مثبت — تخطّي مثبت خدمات الجسر'); sys.exit(0)
from backend import *
SELF = '--self-test' in sys.argv
PORT = 8852 + (1 if SELF else 0)
serve(PORT)
BASE = 'http://127.0.0.1:%d/' % PORT
FAILS, N, CTXS, MUT = [], [0], [], {}
SHOTS = os.environ.get('BSV_SHOTS')
class Bite(Exception): pass
def ok(tag, c, info=''):
    N[0] += 1
    if not c:
        FAILS.append(tag + (' — ' + str(info)[:300] if info != '' else ''))
        if SELF: raise Bite(tag)
CEM = 'custom_1797092825110'

def mk_db(migrated=True):
    db = base_db()
    for r in db.t['treatments']:
        for k in ('root_post', 'denture_svc', 'multi_visit', 'pulpotomy', 'material'): r.setdefault(k, None)
        r.setdefault('accepts_units', False)
        if migrated: r.setdefault('bridge_svc', None)
        else: r.pop('bridge_svc', None)
        if not migrated and r['treatment_key'] == CEM: r.update({'target_part': 'bridge', 'post_extraction': True})
    def ts(tooth, sf, key, st, unit=None):
        return {'doctor_id': UID, 'patient_id': 'P1', 'tooth_num': str(tooth), 'surface': sf, 'treatment_key': key, 'status': st,
                'provider_id': None, 'review_at': None, 'unit_id': unit}
    db.t['teeth_status'] = [ts(14, 'WHOLE', 'bridge', 'completed', 'U1'), ts(15, 'WHOLE', 'extracted', 'completed'), ts(15, 'PONTIC', 'bridge', 'completed', 'U1'),
                            ts(16, 'WHOLE', 'bridge', 'completed', 'U1'),
                            ts(24, 'WHOLE', 'bridge', 'planned', 'U2'), ts(25, 'WHOLE', 'extracted', 'completed'), ts(25, 'PONTIC', 'bridge', 'planned', 'U2'),
                            ts(26, 'WHOLE', 'bridge', 'planned', 'U2')]
    db.t['ledger_sessions'] = []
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

def open_card(b, db, w=1366, h=768, theme='light', lang='ar'):
    ctx = ctx_for(b, db, w, h, theme, lang)
    p = ctx.new_page(); p.set_default_timeout(15000); errs = []
    p.on('pageerror', lambda e: errs.append(str(e)[:300]))
    p.goto(BASE + 'patient-profile.html?id=P1')
    p.wait_for_selector('#upperJaw [data-tooth-cell="16"] svg', timeout=20000)
    p.wait_for_timeout(500)
    p.evaluate("(function(){window.__toasts=[];var o=window.showToast;window.showToast=function(m){window.__toasts.push(String(m));return o&&o.apply(this,arguments);};})()")
    return ctx, p, errs

def open_tooth(p, n, click=False):
    if click:
        p.evaluate("(n)=>document.querySelector('#upperJaw [data-tooth-cell=\"'+n+'\"], #lowerJaw [data-tooth-cell=\"'+n+'\"]').scrollIntoView({block:'center'})", str(n))
        p.click('[data-tooth-cell="%s"] svg' % n, force=True)
    else:
        p.evaluate("(n)=>openToothModal(n,'WHOLE')", n)
    p.wait_for_selector('#toothModal.open', timeout=8000); p.wait_for_timeout(250)

def close_tooth(p):
    p.evaluate("closeModal('toothModal')"); p.wait_for_timeout(150)

def dialog(p, which='ok', pick=None):
    p.wait_for_selector('.sy-dialog', timeout=8000)
    txt = p.inner_text('.sy-dialog')
    if pick is not None: p.click('.sy-dialog .sy-dialog-choice:has-text("%s")' % pick)
    else:
        btns = p.query_selector_all('.sy-dialog .modal-foot button')
        (btns[-1] if which == 'ok' else btns[0]).click()
    p.wait_for_timeout(400)
    return txt

def tx_names(p):
    p.evaluate("(function(){var t=document.querySelector('#txTabs .tx-tab[data-txtab=prosthodontics]'); if(t) switchTxTab('prosthodontics');})()"); p.wait_for_timeout(100)
    return p.evaluate("Array.from(document.querySelectorAll('#toothOptsContainer .topt span')).map(x=>x.textContent.trim())")
def seps(p): return p.evaluate("Array.from(document.querySelectorAll('#toothOptsContainer .tx-sep')).map(x=>x.textContent.trim())")
def bsv_btn(p): return p.evaluate("(function(){var b=document.querySelector('#toothModal .bsv-open'); if(!b) return null; var box=document.querySelector('#toothModal .modal-box').getBoundingClientRect(), r=b.getBoundingClientRect(); return {txt:b.textContent.trim(), inRow:!!b.closest('.tx-special-row'), inside: r.left>=box.left-1 && r.right<=box.right+1 && r.width>0};})()")
def bridge_rows(db): return sorted([(r['tooth_num'], r['surface'], r['treatment_key'], r['status']) for r in db.t['teeth_status']])
def ts_writes(db): return [w for w in db.writes if w[0] == 'teeth_status' and w[1] in ('POST', 'PATCH', 'DELETE')]
def drawn(p): return p.evaluate("({a14: isBridgeAbut(14), a16: isBridgeAbut(16), p15: isPonticTooth(15), cell15: !!document.querySelector('.pontic-cell[data-tooth-cell=\"15\"]')})")

def sc_flow(b):
    db = mk_db(); ctx, p, errs = open_card(b, db)
    rows0 = bridge_rows(db)
    # ① pontic of a fitted bridge: button + the service in the list under its own separator
    open_tooth(p, 15, click=True)
    bt = bsv_btn(p); ok('pontic: «🔧 خدمة على الجسر» inside the special row, within the window', bt and bt['inRow'] and bt['inside'] and 'خدمة على الجسر' in bt['txt'], bt)
    nm = tx_names(p)
    ok('pontic: the service is offered in the treatment list (its own group)', 'الصاق جسر' in nm and ('خدمات الجسر' in seps(p) or [x for x in nm if x] == ['الصاق جسر']), [nm[-4:], seps(p)])
    close_tooth(p)
    open_tooth(p, 14)
    nm = tx_names(p)
    ok('abutment: button + service offered after a separator «خدمات الجسر»', bsv_btn(p) is not None and 'الصاق جسر' in nm and 'خدمات الجسر' in seps(p), [nm[-4:], seps(p)])
    close_tooth(p)
    # ② a planned bridge and a plain tooth: neither
    for n in (25, 26, 36):
        open_tooth(p, n)
        ok('tooth %d (planned bridge / no bridge): no button, no service' % n, bsv_btn(p) is None and 'الصاق جسر' not in tx_names(p), [bsv_btn(p), tx_names(p)[-3:]])
        close_tooth(p)
    # ③ record from the button (completed) — zero chart writes, bridge still drawn
    open_tooth(p, 16)
    p.click('#toothModal .bsv-open'); txt = dialog(p, pick='الصاق جسر')
    ok('the chooser names the bridge teeth', '14' in txt and '15' in txt and '16' in txt, txt[:200])
    st = p.evaluate("({t: document.getElementById('toothStep2Title').textContent, step2: getComputedStyle(document.getElementById('toothStep2')).display, open: document.getElementById('toothModal').classList.contains('open')})")
    ok('step 2 opens titled with the bridge', st['open'] and st['step2'] == 'block' and 'جسر الأسنان' in st['t'], st)
    p.fill('#toothCost', '20000'); p.click('#toothFoot button[onclick="saveToothTreatment()"]'); p.wait_for_timeout(900)
    ls = [w for w in db.writes if w[0] == 'ledger_sessions' and w[1] == 'POST']
    body = ls[-1][2] if ls else {}
    if isinstance(body, list): body = body[0]
    ok('one session: jaw session tied to the bridge teeth', body.get('bridge_teeth') == '14,15,16' and body.get('tooth_num') is None and body.get('arch') == 'U'
       and body.get('treatment_key') == CEM and body.get('status') == 'completed' and float(body.get('cost') or 0) == 20000, body)
    ok('zero chart writes and the rows are unchanged', not ts_writes(db) and bridge_rows(db) == rows0, ts_writes(db))
    ok('the bridge is still drawn (abutments + pontic)', all(drawn(p).values()), drawn(p))
    chip = p.evaluate("(function(){var c=Array.from(document.querySelectorAll('.sess-chip')).map(function(x){return x.textContent.trim();});return c;})()")
    ok('the session row shows the bridge teeth, not the whole jaw', any(c.startswith('🌉 جسر الأسنان') for c in chip) and not any('الفك العلوي' in c for c in chip), chip)
    wh = p.evaluate("(function(){var s=sessions.find(function(x){return x.bridge_teeth;}); return {d: SyDenture.sessWhere(s), lab: window.SyLabSlip ? SyLabSlip.area({arch:'U', bridge_teeth:'14,15,16'}) : null};})()")
    ok('every other list (appointments · plan · timeline) and the lab order show the bridge teeth', (wh['d'] or '').startswith('جسر الأسنان') and wh['lab'] and wh['lab']['teeth'] == [14, 15, 16], wh)
    ok('toast names the bridge', any('✅ تم تسجيل الصاق جسر' in t and 'جسر الأسنان' in t for t in p.evaluate('window.__toasts')), p.evaluate('window.__toasts'))
    # ④ history: count on the button, tooltip line, and the chooser lists it
    open_tooth(p, 14)
    ok('button shows the count', '(1)' in (bsv_btn(p) or {}).get('txt', ''), bsv_btn(p))
    close_tooth(p)
    tip = p.evaluate("document.querySelector('[data-tooth-cell=\"15\"] .tooth-tip').textContent")
    ok('tooltip of the pontic shows the last service', 'خدمات الجسر' in tip and 'الصاق جسر' in tip, tip[-120:])
    tip14 = p.evaluate("document.querySelector('[data-tooth-cell=\"14\"] .tooth-tip').textContent")
    ok('tooltip of an abutment shows it too', 'خدمات الجسر' in tip14, tip14[-120:])
    # ⑤ record from the treatment list as planned
    open_tooth(p, 14); tx_names(p)
    p.click('#toothOptsContainer button:has-text("الصاق جسر")'); p.wait_for_timeout(350)
    p.evaluate("pickStatus('planned')"); p.click('#toothFoot button[onclick="saveToothTreatment()"]'); p.wait_for_timeout(900)
    pl = [s for s in db.t['ledger_sessions'] if s.get('status') == 'planned']
    ok('list path: planned service saved with the bridge teeth', len(pl) == 1 and pl[0].get('bridge_teeth') == '14,15,16' and pl[0].get('tooth_num') is None, pl)
    ok('still zero chart writes', not ts_writes(db), ts_writes(db))
    # ⑥ complete the planned one, then delete both — the bridge rows never move
    sid = pl[0]['id'] if pl else None
    p.evaluate("(i)=>{completeSessionFromProfile(i)}", sid); p.wait_for_timeout(400)
    if p.query_selector('.sy-dialog'): dialog(p, 'ok')
    p.wait_for_timeout(800)
    ok('completing it writes no chart row', not ts_writes(db) and bridge_rows(db) == rows0, ts_writes(db))
    ids = [s['id'] for s in db.t['ledger_sessions']]
    for i in ids:
        p.evaluate("(i)=>{delSession(i,{skipConfirm:true})}", i); p.wait_for_timeout(400)
        if p.query_selector('.sy-dialog'): dialog(p, 'ok')
        p.wait_for_timeout(700)
    ok('deleting them writes no chart row', not ts_writes(db) and bridge_rows(db) == rows0 and not db.t['ledger_sessions'], [ts_writes(db), len(db.t['ledger_sessions'])])
    ok('bridge still drawn after delete', all(drawn(p).values()), drawn(p))
    # ⑦ regional picker never lists it; batch / exam palettes either
    p.evaluate("openRegionalTreatmentPicker()"); p.wait_for_timeout(500)
    reg = p.evaluate("Array.from(document.querySelectorAll('#toothOptsContainer .topt span')).map(x=>x.textContent.trim())")
    ok('the jaw/mouth picker does not offer it (and does list jaw treatments)', 'الصاق جسر' not in reg and 'تبييض' in reg, reg[-5:])
    pal = p.evaluate("(function(){var o=[];TREATMENTS.forEach(function(t){var tp=t.target_part||'crown'; if(t.bridge_svc&&tp!=='arch')o.push(t.id);});return o;})()")
    ok('the service is a jaw treatment (batch/exam palettes skip jaw treatments)', pal == [], pal)
    close_tooth(p)
    ok('no page errors', not errs, errs)

def sc_looks(b, combos=(('desk', 'light', 'ar'), ('phone', 'dark', 'en'))):
    for dev, theme, lang in combos:
        w, h = (1366, 768) if dev == 'desk' else (390, 844)
        db = mk_db(); ctx, p, errs = open_card(b, db, w, h, theme, lang)
        open_tooth(p, 15)
        bt = bsv_btn(p)
        ok('%s/%s/%s: button inside the window' % (dev, theme, lang), bt and bt['inside'], bt)
        if lang == 'en': ok('%s/%s/%s: button translated' % (dev, theme, lang), bt and 'Service on the bridge' in bt['txt'], bt)
        if SHOTS: p.screenshot(path=os.path.join(SHOTS, 'bsv-%s-%s-%s-tooth.png' % (dev, theme, lang)))
        p.click('#toothModal .bsv-open'); p.wait_for_selector('.sy-dialog'); p.wait_for_timeout(600)
        if SHOTS: p.screenshot(path=os.path.join(SHOTS, 'bsv-%s-%s-%s-choose.png' % (dev, theme, lang)))
        p.click('.sy-dialog .sy-dialog-choice'); p.wait_for_timeout(400)
        t = p.evaluate("document.getElementById('toothStep2Title').textContent")
        if lang == 'en': ok('%s/%s/%s: step title translated' % (dev, theme, lang), 'bridge on teeth' in t, t)
        if SHOTS: p.screenshot(path=os.path.join(SHOTS, 'bsv-%s-%s-%s-step2.png' % (dev, theme, lang)))
        ok('%s/%s/%s: no page errors' % (dev, theme, lang), not errs, errs)
        ctx.close(); CTXS.remove(ctx)

def open_tx(b, db, w=1366, h=768, theme='light', lang='ar'):
    ctx = ctx_for(b, db, w, h, theme, lang)
    p = ctx.new_page(); p.set_default_timeout(15000); errs = []
    p.on('pageerror', lambda e: errs.append(str(e)[:300]))
    p.goto(BASE + 'treatments.html'); p.wait_for_selector('.tx-card, .treat-card, [data-tx-id]', timeout=20000); p.wait_for_timeout(600)
    return ctx, p, errs

def sc_treat(b):
    db = mk_db(); ctx, p, errs = open_tx(b, db)
    st = p.evaluate("({m: window.__m266T, tile: getComputedStyle(document.querySelector('.target-opt[data-target=\"bridge_service\"]')).display, ui: uiTargetOf(treatments.find(function(t){return t.treatment_key==='%s'})), sug: suggestTargetFromName('إعادة إلصاق جسر'), sug2: suggestTargetFromName('فك جسر'), br: suggestTargetFromName('جسر زركون')})" % CEM)
    ok('migrated: tile shown · «الصاق جسر» maps to it · names suggest it (a plain bridge stays a bridge)',
       st['m'] and st['tile'] != 'none' and st['ui'] == 'bridge_service' and st['sug'] == 'bridge_service' and st['sug2'] == 'bridge_service' and st['br'] == 'bridge', st)
    db2 = dbt = p.evaluate("dbTargetOf('bridge_service')")
    ok('tile → arch + bridge_svc', dbt.get('target_part') == 'arch' and dbt.get('bridge_svc') is True and not dbt.get('denture_svc'), dbt)
    # a new treatment: the name picks the tile, save carries the tag
    p.evaluate("openAddModal ? openAddModal() : openModal('treatmentModal')"); p.wait_for_timeout(400)
    p.fill('#tName', 'اعادة الصاق جسر'); p.dispatch_event('#tName', 'input'); p.wait_for_timeout(300)
    picked = p.evaluate("pickedTarget")
    ok('typing the name selects «خدمة على جسر»', picked == 'bridge_service', picked)
    p.fill('#tPrice', '0'); p.evaluate("saveTreatment()"); p.wait_for_timeout(900)
    ins = [w for w in db.writes if w[0] == 'treatments' and w[1] == 'POST']
    body = ins[-1][2] if ins else {}
    if isinstance(body, list): body = body[0]
    ok('saved with arch + bridge_svc', body.get('target_part') == 'arch' and body.get('bridge_svc') is True, body)
    ok('no page errors (migrated)', not errs, errs)
    ctx.close(); CTXS.remove(ctx)
    # before the migration: tile hidden, the name falls back to «جسر»
    db = mk_db(migrated=False); ctx, p, errs = open_tx(b, db)
    st = p.evaluate("({m: window.__m266T, tile: getComputedStyle(document.querySelector('.target-opt[data-target=\"bridge_service\"]')).display, sug: suggestTargetFromName('الصاق جسر')})")
    ok('pre-migration: tile hidden and no suggestion at all (never «جسر»)', not st['m'] and st['tile'] == 'none' and st['sug'] is None, st)
    ok('no page errors (pre-migration)', not errs, errs)

def sc_portal(b):
    """M270: بوابةُ المريض تعرض خدمةَ الجسر بأسنانه (السابقة والخطة)، والجلسةُ الإقليمية العادية تبقى «الفك»."""
    for ww in (1366, 390):
        db = mk_db(); portal_rpcs(db, UID); db.rpc['portal_consents'] = {'ok': True, 'items': []}
        tok = 'c' * 64; db.t['patient_portals'] = [{'id': 'PP1', 'token': tok, 'owner_id': UID, 'patient_id': 'P1', 'revoked_at': None}]
        base = db.rpc['portal_info']
        def info(a, base=base):
            r = base(a)
            if not r: return r
            r = dict(r); r['show'] = {'plan': True, 'history': True}
            r['history'] = {'items': [{'date': '2026-12-10', 'type': 'الصاق جسر', 'arch': 'U', 'bridge': '14,15,16'},
                                      {'date': '2026-12-09', 'type': 'تبييض', 'arch': 'U'}], 'more': False}
            r['plan'] = {'pending_options': False, 'items': [{'type': 'الصاق جسر', 'tooth': None, 'arch': 'L', 'teeth': None, 'bridge': '35,36,37', 'phase': None, 'units': 1, 'cost': 0, 'currency': 'SYP'}],
                         'totals': [{'currency': 'SYP', 'total': 0}], 'groups': []}
            return r
        db.rpc['portal_info'] = info
        ctx = ctx_for(b, db, ww, 800); p = ctx.new_page(); errs = []
        p.on('pageerror', lambda e: errs.append(str(e)[:300]))
        p.goto(BASE + 'portal.html?t=' + tok, wait_until='domcontentloaded')
        p.wait_for_selector('.pl-row', timeout=15000); p.wait_for_timeout(400)
        txt = p.evaluate("document.body.innerText")
        ok('portal %d: past bridge service shows the bridge teeth' % ww, 'جسر الأسنان 14، 15، 16' in txt, txt[:400])
        ok('portal %d: planned bridge service shows the bridge teeth' % ww, 'جسر الأسنان 35، 36، 37' in txt, txt[:400])
        ok('portal %d: an ordinary jaw treatment still reads the jaw' % ww, 'الفك العلوي' in txt, txt[:400])
        ok('portal %d: no horizontal scroll, no error' % ww, p.evaluate("document.documentElement.scrollWidth-innerWidth") <= 1 and not errs, errs[:2])
        if SHOTS: p.screenshot(path=os.path.join(SHOTS, 'bsv-portal-%d.png' % ww), full_page=True)
        ctx.close(); CTXS.remove(ctx)

SCEN = {'flow': sc_flow, 'looks': sc_looks, 'treat': sc_treat, 'portal': sc_portal}
MUTANTS = [
  ('الزرُّ لا يظهر', 'flow', 'pp-dental.js', "  if (window.SyBridgeSvc && !isSupTooth(n)) _special = window.SyBridgeSvc.btnHtml(n) + _special;", ""),
  ('الخدمةُ على كل سن', 'flow', 'pp-dental.js', "    if (window.SyBridgeSvc && window.SyBridgeSvc.isTreatment(t)) return window.SyBridgeSvc.allowedOnTooth(n);", "    if (window.SyBridgeSvc && window.SyBridgeSvc.isTreatment(t)) return true;"),
  ('الجسرُ المخطّط يقبلها', 'flow', 'pp-bridge-svc.js', "  if (bsvPlanned(m)) return 'الجسر مخطّط ولم يُركَّب بعد — الخدمةُ لجسرٍ قائم';", ""),
  ('الحفظُ بلا أسنان الجسر', 'flow', 'pp-bridge-svc.js', "    bridge_teeth: p.teeth.join(',')                      /* M266 */", "    bridge_teeth: null"),
  ('الحفظُ بمسار المنطقة', 'flow', 'pp-dental.js', "  if (window.SyBridgeSvc && window.SyBridgeSvc.saveReady()) { await window.SyBridgeSvc.save(cost, units, date, notes); return; }", ""),
  ('القائمةُ تذهب لمنتقي الفك', 'flow', 'pp-dental.js', "    window.SyBridgeSvc.start(status, label, { tooth: _bsTooth });\n    return;", "    window.__x = 1;"),
  ('التلميحُ بلا سطر الخدمة', 'flow', 'pp-bridge-svc.js', "  if (!list.length) return '';\n  return '<div class=\"tip-row\">", "  return '';\n  return '<div class=\"tip-row\">"),
  ('شارةُ الجلسة تعود «الفك»', 'flow', 'patient-profile.html', "    } else if (window.SyBridgeSvc && window.SyBridgeSvc.isSession(s) && window.SyBridgeSvc.where(s)) {   /* M266: خدمةُ جسرٍ قائم — أسنانُه لا «الفك» */", "    } else if (false) {"),
  ('القوائمُ الأخرى تعرض «الفك»', 'flow', 'pp-denture.js', "  if (s && window.SyBridgeSvc && window.SyBridgeSvc.isSession(s)) return window.SyBridgeSvc.where(s);", ""),
  ('طلبُ المخبر بلا موضع', 'flow', 'lab-slip.js', "    if (sess.bridge_teeth) {", "    if (false) {"),
  ('البوابةُ تعرض الفكّ للجسر', 'portal', 'portal.html', "  if (it.bridge && /^[1-4][1-8](,[1-4][1-8])+$/.test(String(it.bridge)))", "  if (false)"),
  ('العدُّ يختفي', 'flow', 'pp-bridge-svc.js', "+ (c ? ' (' + c + ')' : '')", ""),
  ('الزرُّ إنجليزيٌّ بلا ترجمة', 'looks', 'i18n-en.js', "    '🔧 خدمة على الجسر': '🔧 Service on the bridge',", ""),
  ('البلاطةُ لا تُطابَق', 'treat', 'treatments.html', "  if (tp === 'arch' && !sv && t && t.bridge_svc === true) return 'bridge_service';", ""),
  ('الحفظُ يُسقط الوسم', 'treat', 'treatments.html', "      if (window.__m266T) insertPayload.bridge_svc = dbTargetOf(pickedTarget).bridge_svc === true ? true : null;  // M266-gated", ""),
  ('الاسمُ يقترح جسراً', 'treat', 'treatments.html', "  [/(?:الصاق|لصق", "  [/(?:xx"),
  ('البلاطةُ ظاهرةٌ قبل الترحيل', 'treat', 'treatments.html', "  for (var i = 0; i < ts.length; i++) ts[i].style.display = window.__m266T ? '' : 'none';", ""),
]
def run(name, b):
    if name == 'looks' and SELF: return sc_looks(b, [('phone', 'dark', 'en')])
    return SCEN[name](b)
def launch(pw):
    try: return pw.chromium.launch()
    except Exception:
        return pw.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])

with sync_playwright() as pw:
    b = launch(pw)
    only = [a for a in sys.argv[1:] if a in SCEN]
    if not SELF:
        for name in (only or list(SCEN)):
            try: run(name, b)
            except Exception as e: ok(name + ': السيناريو أكمل بلا استثناء', False, repr(e)[:300])
        b.close()
        for f in FAILS: print('FAIL', f)
        print(('✅' if not FAILS else '❌') + ' مثبت خدمات الجسر على الصفحات الحقيقية: ' + str(N[0] - len(FAILS)) + '/' + str(N[0]))
        sys.exit(0 if not FAILS else 1)
    if only: MUTANTS = [m for m in MUTANTS if m[1] in only]
    dead = [t for t, sc, f, a, r in MUTANTS if open(os.path.join(ROOT, f), encoding='utf-8').read().count(a) != 1]
    if dead:
        for t in dead: print('  ✗ طفرةٌ بلا مرساةٍ فريدة:', t)
        print('❌ مثبت خدمات الجسر: %d طفرة بلا مرساة' % len(dead)); sys.exit(1)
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
    print(('✅' if bit == len(MUTANTS) else '❌') + ' مثبت خدمات الجسر على الصفحات الحقيقية: %d/%d طفرات تعضّ' % (bit, len(MUTANTS)))
    sys.exit(0 if bit == len(MUTANTS) else 1)
