#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""27/12/2026 — «جسرٌ أو زرعة فوق جهازٍ متحرك قائم» على الصفحات الحقيقية بمتصفحٍ حقيقي فوق القاعدة الوهمية (e2e/backend.py).
البلاغ (المالك بصورة): جسرٌ منجز فوق جهازٍ منجز على السن نفسه، ونقرةُ الجهاز تعرض الجسر والزرع بدل خدماته.
  save  — نقرةُ سنّ الجهاز تفتح على خدماته · جسرٌ منجز: سؤالٌ (الإلغاءُ لا يكتب) ثم الأسنانُ تخرج وباقي الجهاز يبقى · المخطّطُ
          لا يُخرج شيئاً، وإنجازُه من البطاقة يُخرجها
  batch — جسران بالتحديد المتعدد فوق جهازين: سؤالٌ واحد
  crown — «تاج على زرعة» منجزٌ على زرعةٍ تحت جهازٍ جزئي: يسأل ثم يُخرج السن
  appt  — إكمالُ موعدٍ فيه جسرٌ مخطّط وتاجُ زرعة مخطّط ⇒ أسنانُهما تخرج من الجهاز
  looks — الحالةُ القديمة (المتعارضة): زرُّ «إخراج … من الجهاز» داخل النافذة · هاتف داكن إنجليزي · حاسوب فاتح عربي
--self-test: كلُّ طفرةٍ يجب أن تُسقط سيناريو."""
import os, sys, time
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'e2e'))
try:
    from playwright.sync_api import sync_playwright
except ImportError:
    print('⏭️  playwright غير مثبت — تخطّي مثبت الجسر فوق الجهاز'); sys.exit(0)
from backend import *
SELF = '--self-test' in sys.argv
PORT = 8894 + (1 if SELF else 0)
serve(PORT)
BASE = 'http://127.0.0.1:%d/' % PORT
FAILS, N, CTXS, MUT = [], [0], [], {}
SHOTS = os.environ.get('DFX_SHOTS')
PART = 'denture-partial-acrylic'
class Bite(Exception): pass
def ok(tag, c, info=''):
    N[0] += 1
    if not c:
        FAILS.append(tag + (' — ' + str(info)[:400] if info != '' else ''))
        if SELF: raise Bite(tag)
def ts(tooth, sf, key, st, unit=None):
    return {'doctor_id': UID, 'patient_id': 'P1', 'tooth_num': str(tooth), 'surface': sf, 'treatment_key': key, 'status': st,
            'provider_id': None, 'review_at': None, 'unit_id': unit, 'denture_clasps': None}
def X(*teeth): return [ts(t, 'WHOLE', 'extracted', 'completed') for t in teeth]
def D(unit, *teeth): return [ts(t, 'DENTURE', PART, 'completed', unit) for t in teeth]
def mk_db(rows, sess=None):
    db = base_db()
    for r in db.t['treatments']:
        for k in ('root_post', 'denture_svc', 'multi_visit', 'pulpotomy', 'material', 'bridge_svc', 'implant_svc'): r.setdefault(k, None)
        r.setdefault('accepts_units', False)
        r['multi_visit'] = False
    db.t['teeth_status'] = rows; db.t['ledger_sessions'] = sess or []
    return db
def ctx_for(b, db, w=1366, h=768, theme='light', lang='ar'):
    ctx = context(b, db, w, h, theme, lang); CTXS.append(ctx)
    def serve_mut(rt):
        name = rt.request.url.split('?')[0].split('/')[-1]
        if name in MUT:
            s = open(os.path.join(ROOT, name), encoding='utf-8').read(); a, r = MUT[name]
            ct = 'text/html; charset=utf-8' if name.endswith('.html') else 'application/javascript; charset=utf-8'
            return rt.fulfill(status=200, content_type=ct, body=s.replace(a, r, 1))
        return rt.fallback()
    ctx.route('http://127.0.0.1:%d/**' % PORT, serve_mut)
    return ctx
WATCH = "(function(){window.__toasts=[];var o=window.showToast;window.showToast=function(m){window.__toasts.push(String(m));return o&&o.apply(this,arguments);};})()"
def open_card(b, db, w=1366, h=768, theme='light', lang='ar'):
    ctx = ctx_for(b, db, w, h, theme, lang); p = ctx.new_page(); p.set_default_timeout(6000 if SELF else 15000); errs = []
    p.on('pageerror', lambda e: errs.append(str(e)[:300]))
    p.goto(BASE + 'patient-profile.html?id=P1'); p.wait_for_selector('#lowerJaw [data-tooth-cell="36"] svg', timeout=20000)
    p.wait_for_timeout(500); p.evaluate(WATCH)
    return ctx, p, errs
def click_tooth(p, n):
    p.evaluate("(n)=>document.querySelector('.tooth-cell[data-tooth-cell=\"'+n+'\"]').scrollIntoView({block:'center'})", str(n))
    p.click('.tooth-cell[data-tooth-cell="%s"] svg' % n, force=True)
    p.wait_for_selector('#toothModal.open'); p.wait_for_timeout(250)
def pick(p, tab, name):
    p.evaluate("(t)=>switchTxTab(t)", tab)
    p.evaluate("(n)=>Array.from(document.querySelectorAll('#toothOptsContainer .topt')).find(x=>x.textContent.trim().indexOf(n)===0).click()", name)
    p.wait_for_timeout(250)
def save(p): p.click('#toothFoot button[onclick="saveToothTreatment()"]'); p.wait_for_timeout(700)
def dialog(p, yes=True):
    p.wait_for_selector('.sy-dialog'); t = p.inner_text('.sy-dialog')
    bs = p.query_selector_all('.sy-dialog .modal-foot button'); (bs[-1] if yes else bs[0]).click(); p.wait_for_timeout(900)
    return t
def dent(db): return sorted(r['tooth_num'] for r in db.t['teeth_status'] if r['surface'] == 'DENTURE')
def pont(db): return sorted(r['tooth_num'] + ':' + r['status'] for r in db.t['teeth_status'] if r['surface'] == 'PONTIC')
def drawn(p, n): return p.evaluate("(n)=>!!document.querySelector('.tooth-cell[data-tooth-cell=\"'+n+'\"] g.dent-layer path.dent-tooth, .tooth-cell[data-tooth-cell=\"'+n+'\"] g.dent-layer .dent-base')", str(n))
def toasts(p): return p.evaluate('window.__toasts')
def shot(p, name):
    if SHOTS: p.screenshot(path=os.path.join(SHOTS, name + '.png'))
def done(ctx): ctx.close(); CTXS.remove(ctx)

def sc_save(b):
    db = mk_db(X(34, 35, 44, 45) + D('U1', 34, 35, 44, 45)); ctx, p, errs = open_card(b, db)
    click_tooth(p, 34)
    act = p.evaluate("document.querySelector('#txTabs .tx-tab-active').getAttribute('data-txtab')")
    first = p.evaluate("Array.from(document.querySelectorAll('#toothOptsContainer > *')).slice(0,2).map(x=>x.textContent.trim())")
    body = p.evaluate("Array.from(document.querySelectorAll('#toothOptsContainer > .topt')).map(x=>x.textContent.trim())")
    ok('denture tooth: the window opens on the denture services, no bridge or implant among them', act == 'prosth_removable' and first[0] == 'خدمات الجهاز' and not [x for x in body if x.startswith('جسر') or x.startswith('زراعة')], [act, first, body])
    shot(p, 'open-services')
    pick(p, 'prosthodontics', 'جسر'); p.evaluate("pickStatus('completed')"); save(p)
    if not p.query_selector('.sy-dialog'): ok('completed bridge over a standing denture asks first', False, toasts(p)); return
    shot(p, 'ask-swap'); t = dialog(p, False)
    ok('the question names the teeth and the denture; cancel writes nothing', 'الأسنان 34، 35 ضمن «' in t and dent(db) == ['34', '35', '44', '45'] and not pont(db) and not db.t['ledger_sessions'], t)
    save(p); dialog(p, True); p.wait_for_timeout(600)
    ok('completed bridge: its teeth leave the denture, the other side stays, one session', dent(db) == ['44', '45'] and pont(db) == ['34:completed', '35:completed'] and len(db.t['ledger_sessions']) == 1, [dent(db), pont(db)])
    ok('… and the chart follows at once', not drawn(p, 34) and drawn(p, 44) and any('خرج من الجهاز المتحرك: الأسنان 34، 35' in x for x in toasts(p)), toasts(p))
    shot(p, 'after-swap')
    # planned on the other side: nothing leaves until it is completed
    click_tooth(p, 44); pick(p, 'prosthodontics', 'جسر'); p.evaluate("pickStatus('planned')"); save(p); t = dialog(p, True); p.wait_for_timeout(500)
    ok('planned bridge: told, and the denture stays as it is', 'عند إنجاز الجسر يخرج منه' in t and dent(db) == ['44', '45'] and pont(db)[2:] == ['44:planned', '45:planned'], [t, dent(db), pont(db)])
    sid = [s for s in db.t['ledger_sessions'] if s['status'] == 'planned'][0]['id']
    p.evaluate("(id)=>{completeSessionFromProfile(id);}", sid); t = dialog(p, True); p.wait_for_timeout(1200)
    ok('completing it from the card: announced, then its teeth leave the denture', 'يخرج من الجهاز المتحرك: الأسنان 44، 45' in t and dent(db) == [] and '44:completed' in pont(db), [t, dent(db), pont(db)])
    ok('save: no page errors', not errs, errs); done(ctx)

def sc_batch(b):
    db = mk_db(X(34, 35, 44, 45, 25) + D('U1', 34, 35, 44, 45) + D('U2', 25)); ctx, p, errs = open_card(b, db)
    p.evaluate("toggleBatchMode()"); p.wait_for_timeout(400)
    p.evaluate("batchPickTx('bridge')"); p.wait_for_timeout(300)
    for n in (34, 44):
        p.evaluate("(n)=>batchBridgeClick(n, getTreatment('bridge'))", n); p.wait_for_timeout(150)
    p.evaluate("batchApply()"); p.wait_for_timeout(500); p.evaluate("pickStatus('completed')"); save(p)
    n = 0
    while p.query_selector('.sy-dialog') and n < 4: t = dialog(p, True); n += 1; p.wait_for_timeout(700)
    ok('batch of two bridges over a denture: one question, all four teeth leave', n == 1 and '34، 35، 44، 45' in t and dent(db) == ['25'] and len(db.t['ledger_sessions']) == 2, [n, dent(db), len(db.t['ledger_sessions']), toasts(p)])
    ok('batch: no page errors', not errs, errs); done(ctx)

def sc_crown(b):
    db = mk_db([ts(36, 'WHOLE', 'implant', 'completed')] + X(35) + D('U1', 35, 36)); ctx, p, errs = open_card(b, db)
    click_tooth(p, 36); pick(p, 'implantology', 'تاج على زرعة'); save(p); t = dialog(p, False)
    ok('crown on an implant under a partial denture asks; cancel writes nothing', 'السن 36 ضمن جهاز متحرك جزئي' in t and dent(db) == ['35', '36'] and not db.t['ledger_sessions'], t)
    save(p); dialog(p, True); p.wait_for_timeout(700)
    ok('… then the tooth leaves the denture and the crown is drawn', dent(db) == ['35'] and len(db.t['ledger_sessions']) == 1 and any('خرج من الجهاز المتحرك: السن 36' in x for x in toasts(p)), [dent(db), toasts(p)])
    ok('crown: no page errors', not errs, errs); done(ctx)

def sc_appt(b):
    TODAY = time.strftime('%Y-%m-%d')
    mk = lambda sid, typ, key, tooth, arch, desc, site: {'id': sid, 'doctor_id': UID, 'patient_id': 'P1', 'appointment_id': 'A1', 'type': typ, 'description': desc, 'cost': 100,
        'currency': 'USD', 'date': TODAY, 'status': 'planned', 'tooth_num': tooth, 'surface': ('WHOLE' if tooth else None), 'quadrant': None, 'arch': arch, 'provider_id': None,
        'notes': None, 'treatment_key': key, 'parent_id': None, 'plan_option': None, 'implant_site': site, 'implant_mat': None, 'unit_teeth': None, 'denture_unit': None, 'denture_add': None, 'created_at': TODAY + 'T09:00:00Z'}
    rows = X(34, 35, 25) + D('U1', 34, 35, 46) + D('U2', 25) + [ts(46, 'WHOLE', 'implant', 'completed'), ts(33, 'WHOLE', 'bridge', 'planned', 'B1'), ts(36, 'WHOLE', 'bridge', 'planned', 'B1'),
           ts(34, 'PONTIC', 'bridge', 'planned', 'B1'), ts(35, 'PONTIC', 'bridge', 'planned', 'B1')]
    db = mk_db(rows, [mk('SB', 'جسر', 'bridge', '33,34,35,36', None, 'جسر يشمل الأسنان 33، 34، 35، 36', None), mk('SC', 'تاج على زرعة', 'implant-crown', None, 'L', 'موقع الزرعة 46', '46')])
    db.t['appointments'] = [{'id': 'A1', 'doctor_id': UID, 'patient_id': 'P1', 'patient_name': 'سامر خليل', 'date': TODAY, 'time': '10:00', 'duration': 30, 'status': 'confirmed',
        'is_planned': False, 'provider_id': None, 'type': 'علاج', 'notes': None, 'arrived_at': None, 'seated_at': None, 'dismissed_at': None, 'created_at': TODAY + 'T08:00:00Z'}]
    ctx = ctx_for(b, db); p = ctx.new_page(); p.set_default_timeout(15000); errs = []
    p.on('pageerror', lambda e: errs.append(str(e)[:300]))
    p.goto(BASE + 'appointments.html'); p.wait_for_timeout(2500); p.evaluate(WATCH)
    p.evaluate("(function(){completeApptWithProcedures('A1');})()"); p.wait_for_timeout(700)
    for _ in range(3):
        if db.t['appointments'][0]['status'] == 'completed' or not p.query_selector('.sy-dialog'): break
        dialog(p, True)
    p.wait_for_timeout(1500)
    ok('completing the appointment: the bridge and the implant crown take their teeth out of the denture, the other denture stays',
       dent(db) == ['25'] and pont(db) == ['34:completed', '35:completed'] and all(s['status'] == 'completed' for s in db.t['ledger_sessions']), [dent(db), pont(db), [s['status'] for s in db.t['ledger_sessions']], toasts(p)])
    ok('appt: no page errors', not errs, errs); done(ctx)

def sc_looks(b, modes=(('desk', 'light', 'ar'), ('phone', 'dark', 'en'), ('phone', 'light', 'ar'), ('desk', 'dark', 'en'))):
    for dev, theme, lang in modes:
        rows = X(34, 35, 44) + D('U1', 34, 35, 44) + [ts(33, 'WHOLE', 'bridge', 'completed', 'B1'), ts(36, 'WHOLE', 'bridge', 'completed', 'B1'), ts(34, 'PONTIC', 'bridge', 'completed', 'B1'), ts(35, 'PONTIC', 'bridge', 'completed', 'B1')]
        db = mk_db(rows); w, h = (1366, 768) if dev == 'desk' else (390, 844)
        ctx, p, errs = open_card(b, db, w, h, theme, lang); tag = '%s/%s/%s: ' % (dev, theme, lang)
        click_tooth(p, 34)
        btn = p.evaluate("""(function(){var b=document.querySelector('#toothModal .dent-release'); if(!b) return null; b.scrollIntoView({block:'center'});
          var box=document.querySelector('#toothModal .modal-box').getBoundingClientRect(), r=b.getBoundingClientRect();
          return {t:b.textContent.trim(), inside:r.left>=box.left-1&&r.right<=box.right+1&&r.width>40, over:document.documentElement.scrollWidth<=innerWidth+1};})()""")
        want = 'إخراج الأسنان 34، 35 من الجهاز' if lang == 'ar' else 'Take teeth 34, 35 out of the denture'
        ok(tag + 'an old bridge+denture conflict shows the release button, inside the window, in the page language', btn and want in btn['t'] and btn['inside'] and btn['over'], btn)
        seps = p.evaluate("Array.from(document.querySelectorAll('#toothOptsContainer .tx-sep')).map(x=>x.textContent.trim())")
        ok(tag + 'service list headings in the page language', seps == (['خدمات الجهاز', 'جهاز آخر (بديل أو تبديل)'] if lang == 'ar' else ['Denture services', 'Another denture (alternative or replacement)']), seps)
        shot(p, 'looks-%s-%s-%s' % (dev, theme, lang))
        p.click('#toothModal .dent-release'); t = dialog(p, True)
        ok(tag + 'the button takes both bridge teeth out and leaves the bridge', dent(db) == ['44'] and pont(db) == ['34:completed', '35:completed'], [dent(db), t])
        if lang == 'en':
            tx = p.inner_text('#syToast'); ok(tag + 'dialog and toast carry no Arabic', not re.search('[\u0621-\u064a]', t + tx), [t, tx])
        ok(tag + 'no page errors', not errs, errs); done(ctx)

SCEN = {'save': sc_save, 'batch': sc_batch, 'crown': sc_crown, 'appt': sc_appt, 'looks': sc_looks}
MUTANTS = [
  ('النافذةُ تفتح على المفضلة', 'save', 'pp-dental.js', "      if (_dT) _txTab = _dT.category || 'other';", ""),
  ('لا سؤالَ قبل الجسر', 'save', 'pp-dental.js', "if (window.SyDenture && window.__batchMode !== true) { _dnFree = await", "if (false) { _dnFree = await"),
  ('الإنجازُ من البطاقة لا يُخرج السن', 'save', 'patient-profile.html', "  if (window.SyDenture) { await window.SyDenture.release(window.SyDenture.freedBy(sess)); return window.SyDenture.freeText(); }\n  return '';", "  return '';"),
  ('تأكيدُ الإنجاز لا يذكر الجهاز', 'save', 'patient-profile.html', "(window.SyDenture ? window.SyDenture.completeAsk(sess) : '')", "''"),
  ('الدفعةُ لا تُسأل', 'batch', 'pp-dental.js', "    if (_bUnitKind === 'bridge' && window.SyDenture) {", "    if (false) {"),
  ('الدفعةُ لا تُخرج', 'batch', 'pp-dental.js', "      if (_bDent.length) await window.SyDenture.release(", "      if (false) await window.SyDenture.release("),
  ('التاجُ يُحفظ بلا سؤال', 'crown', 'pp-implant-svc.js', "  if (dnFree.length && !(await SyDialog.confirm(", "  if (false && !(await SyDialog.confirm("),
  ('التاجُ لا يُخرج السن', 'crown', 'pp-implant-svc.js', "  if (dnFree.length) await window.SyDenture.release(dnFree);", ""),
  ('الموعدُ لا يُخرج أسنانَ الجسر', 'appt', 'appointments.html', "  await _apptDentureFree(s, hits.filter(function(h){ return h.surface === 'PONTIC' || h.surface === 'BRIDGE'; })", "  await _apptDentureFree(s, hits.filter(function(h){ return false; })"),
  ('الموعدُ لا يُخرج سنَّ التاج', 'appt', 'appointments.html', "  if (_cr && _cr.implant_svc === 'crown' && apptImplantSite(s)) {", "  if (false) {"),
  ('الزرُّ غائب', 'looks', 'pp-dental.js', "    _special = window.SyDenture.releaseBtnHtml(n) + _special;", "    "),
  ('الزرُّ بلا ترجمة', 'looks', 'i18n-en.js', "    [R('^🦷 إخراج ' + T1 + ' من الجهاز$'), function (m, one, many) { return '🦷 Take ' + t1(one, many).toLowerCase() + ' out of the denture'; }],", ""),
]
def run(name, b):
    if name == 'looks' and SELF: return sc_looks(b, [('phone', 'dark', 'en')])
    return SCEN[name](b)
def launch(pw):
    try: return pw.chromium.launch()
    except Exception: return pw.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
with sync_playwright() as pw:
    b = launch(pw)
    only = [a for a in sys.argv[1:] if a in SCEN]
    if not SELF:
        for name in (only or list(SCEN)):
            try: run(name, b)
            except Exception as e: ok(name + ': السيناريو أكمل بلا استثناء', False, repr(e)[:400])
        b.close()
        for f in FAILS: print('FAIL', f)
        print(('✅' if not FAILS else '❌') + ' مثبت الجسر والزرعة فوق الجهاز على الصفحات الحقيقية: ' + str(N[0] - len(FAILS)) + '/' + str(N[0]))
        sys.exit(0 if not FAILS else 1)
    if only: MUTANTS = [m for m in MUTANTS if m[1] in only]
    dead = [t for t, sc, f, a, r in MUTANTS if open(os.path.join(ROOT, f), encoding='utf-8').read().count(a) != 1]
    if dead:
        for t in dead: print('  ✗ طفرةٌ بلا مرساةٍ فريدة:', t)
        print('❌ مثبت الجسر فوق الجهاز: %d طفرة بلا مرساة' % len(dead)); sys.exit(1)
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
    print(('✅' if bit == len(MUTANTS) else '❌') + ' مثبت الجسر والزرعة فوق الجهاز على الصفحات الحقيقية: %d/%d طفرات تعضّ' % (bit, len(MUTANTS)))
    sys.exit(0 if bit == len(MUTANTS) else 1)
