#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""ج4 (28/12/2026) — «جهاز جزئي فوق زرعات منجزة» على الصفحات الحقيقية بمتصفحٍ حقيقي فوق القاعدة الوهمية (e2e/backend.py).
البلاغ (المالك بصورة): «ركبت جهاز جزئي على زرعات ما حط التيجان» — كان الجزئي يرفض الزرعة المنجزة («مزروع») فتبقى عاريةً بين أسنانه.
  own     — حالةُ البلاغ: ستةُ مفقودة وأربعُ زرعات؛ (ج6) الزرعاتُ محدَّدةٌ مسبقاً كالجهاز الكامل، فيركب الجهازُ فوقها (10 أسنان)،
            وصفوفُ الزرعات كما هي، والرسمُ سنُّ جهازٍ فوق البرغي بلا إطار تاج
  skip    — نقرُ الزرعات يستبعدها: الجهازُ على المفقود وحده
  btn     — ج6 (29/12/2026): «➕ إضافة السن للجهاز» بنافذة السن (تصحيحُ رسمٍ بلا جلسة · خدمةٌ بتكلفتها) ومقابلُه «إخراج» للمفقود
  fullcr  — ج6: الجهازُ الكامل لا يُسجَّل فوق زرعةٍ عليها تاجٌ منجز (وتاجُها المخطّط لا يمنع)
  crowned — زرعةٌ عليها تاجٌ منجز أو هي دعامةُ جسر: سنٌّ قائم لا يدخل الجزئي ويُقال لماذا
  add     — جهازٌ قائم (كالمسجَّل عند المالك): «إضافة سن» تضيف سنَّ الجهاز فوق الزرعة
  bridge  — جسرٌ على زرعةٍ يركب عليها جزئي: يُسأل، وبإنجازه تخرج الزرعةُ من الجهاز
  plan    — ج5 (29/12/2026): جسرٌ مخطّط على زرعاتٍ تحت جزئيٍّ — إنجازُه (بطاقة/مواعيد) يُخرج الزرعاتِ الدعامات مع الفجوة ويسمّيها
  temp    — ج5: جهازٌ مؤقت فوق زرعاتِ جسرٍ مخطّط يُقبل، ومخطّطاً يصير بديلاً عنه (أ/ب)
  full    — ج5: جسرٌ مخطّط موضعُه ضمن جهازٍ كامل قائم لا يُنجز قبل إزالة الجهاز (بطاقة/مواعيد)
  later   — ج7 (29/12/2026): الثابتُ والجهاز عند **الإنجاز** — تاجٌ منجز تحت جهازٍ كامل (بطاقة · مواعيد · حفظٌ مباشر)، وجهازٌ مخطّط
            رُكّب على زرعته تاجٌ قبل تسليمه، و«إضافة سن» مخطّطة فوق زرعةٍ تُنجز من المواعيد
  fail    — ج7: حفظٌ بلا إنترنت لا يقول «✅ تمت إضافة»
  looks   — هاتف داكن إنجليزي: الخلايا والسطران داخل النافذة وبلغة الصفحة
--self-test: كلُّ طفرةٍ يجب أن تُسقط سيناريو."""
import os, sys, time, re
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'e2e'))
try:
    from playwright.sync_api import sync_playwright
except ImportError:
    print('⏭️  playwright غير مثبت — تخطّي مثبت الجزئي فوق الزرعات'); sys.exit(0)
from backend import *
SELF = '--self-test' in sys.argv
PORT = 8906 + (1 if SELF else 0)
serve(PORT)
BASE = 'http://127.0.0.1:%d/' % PORT
FAILS, N, CTXS, MUT = [], [0], [], {}
SHOTS = os.environ.get('DOI_SHOTS')
TODAY = time.strftime('%Y-%m-%d')
# جلساتُ البذر أقدمُ من الآن يقيناً (أمس بتوقيت UTC): ملفُّ الزرع يعدّ تعويضاً ما سُجّل بعد جلسة الزرعة، وTODAY بتوقيت الجهاز قد يسبق UTC
PAST = time.strftime('%Y-%m-%dT09:00:00Z', time.gmtime(time.time() - 86400))
class Bite(Exception): pass
def ok(tag, c, info=''):
    N[0] += 1
    if not c:
        FAILS.append(tag + (' — ' + str(info)[:500] if info != '' else ''))
        if SELF: raise Bite(tag)
def ts(tooth, sf, key, st, unit=None):
    return {'doctor_id': UID, 'patient_id': 'P1', 'tooth_num': str(tooth), 'surface': sf, 'treatment_key': key, 'status': st,
            'provider_id': None, 'review_at': None, 'unit_id': unit, 'denture_clasps': None}
def X(*teeth): return [ts(t, 'WHOLE', 'extracted', 'completed') for t in teeth]
def I(*teeth, st='completed'): return [ts(t, 'WHOLE', 'implant', st) for t in teeth]
def sess(sid, typ, key, tooth, st='completed', site=None, arch=None, appt=None):
    return {'id': sid, 'doctor_id': UID, 'patient_id': 'P1', 'appointment_id': appt, 'type': typ, 'description': '', 'cost': 100, 'currency': 'USD', 'date': TODAY, 'status': st,
            'tooth_num': tooth, 'surface': ('WHOLE' if tooth else None), 'quadrant': None, 'arch': arch, 'provider_id': None, 'notes': None, 'treatment_key': key, 'parent_id': None,
            'plan_option': None, 'implant_site': site, 'implant_mat': None, 'unit_teeth': None, 'denture_unit': None, 'denture_add': None,
            'created_at': PAST}
def mk_db(rows, ss=None):
    db = base_db()
    for r in db.t['treatments']:
        for k in ('root_post', 'denture_svc', 'multi_visit', 'pulpotomy', 'material', 'bridge_svc', 'implant_svc'): r.setdefault(k, None)
        r.setdefault('accepts_units', False)
        r['multi_visit'] = False
    db.t['teeth_status'] = rows; db.t['ledger_sessions'] = ss or []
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
def save(p): p.click('#toothFoot button[onclick="saveToothTreatment()"]'); p.wait_for_timeout(800)
def close(p): p.evaluate("closeModal('toothModal')"); p.wait_for_timeout(150)
def dialog(p, yes=True):
    p.wait_for_selector('.sy-dialog'); t = p.inner_text('.sy-dialog')
    bs = p.query_selector_all('.sy-dialog .modal-foot button'); (bs[-1] if yes else bs[0]).click(); p.wait_for_timeout(900)
    return t
def R(db): return ' '.join(sorted('%s/%s=%s:%s' % (r['tooth_num'], r['surface'], r['treatment_key'], r['status']) for r in db.t['teeth_status']))
def unit(db, t, sf): return ([r['unit_id'] for r in db.t['teeth_status'] if r['tooth_num'] == str(t) and r['surface'] == sf] or [None])[0]
def toasts(p): return p.evaluate('window.__toasts')
def chips(p): return p.evaluate("""(function(){var r=document.getElementById('bridgeUnitRow'); if(!r||r.style.display==='none') return null;
  return {unit:Array.from(r.querySelectorAll('span')).map(x=>x.textContent.trim()).filter(x=>/^\\d\\d$/.test(x)).join(), imp:Array.from(r.querySelectorAll('.bridge-chip-implant')).map(x=>x.textContent.trim()).join(),
    legend:!!r.querySelector('.bridge-implant-legend'), mixed:(r.querySelector('.bridge-mixed')||{}).textContent||'', no:(r.querySelector('.bridge-implant-no')||{}).textContent||''};})()""")
def special(p): return p.evaluate("Array.from(document.querySelectorAll('#toothModal button.topt')).map(x=>x.textContent.trim()).filter(x=>/إزالة|Remove/.test(x))")
def shot(p, name):
    if SHOTS: p.screenshot(path=os.path.join(SHOTS, name + '.png'))
def done(ctx): ctx.close(); CTXS.remove(ctx)
PART = 'denture-partial-acrylic'
def D(unit, *teeth, st='completed'): return [ts(t, 'DENTURE', PART, st, unit) for t in teeth]

def dent(db): return sorted(int(r['tooth_num']) for r in db.t['teeth_status'] if r['surface'] == 'DENTURE')
def imps(db): return sorted(int(r['tooth_num']) for r in db.t['teeth_status'] if r['surface'] == 'WHOLE' and r['treatment_key'] == 'implant' and r['status'] == 'completed')
def open_picker(p):
    p.evaluate("(function(){window.__regionalPickerMode=true; openToothModal(null,null).then(function(){pickToothTreatment('" + PART + "','جهاز متحرك جزئي (أكريل)');});})()")
    p.wait_for_selector('#dentTeethGrid [data-dent-tooth]'); p.wait_for_timeout(300)
def grid(p): return p.evaluate("""(function(){var o={on:[],imp:[],onimp:[],off:{}};Array.from(document.querySelectorAll('#dentTeethGrid [data-dent-tooth]')).forEach(function(c){var t=+c.getAttribute('data-dent-tooth'),k=c.classList;
  if(k.contains('dent-on'))o.on.push(t); if(k.contains('dent-imp'))o.imp.push(t); if(k.contains('dent-onimp'))o.onimp.push(t); if(k.contains('dent-off'))o.off[t]=c.getAttribute('title');});
  ['on','imp','onimp'].forEach(function(k){o[k].sort(function(a,b){return a-b;});}); o.note=document.getElementById('dentPickNote').textContent; return o;})()""")
def tap(p, *teeth):
    for t in teeth: p.click('#dentTeethGrid [data-dent-tooth="%d"]' % t); p.wait_for_timeout(120)
def go_save(p, status='completed'):
    p.evaluate("(function(){confirmRegionalAreaPick();})()"); p.wait_for_timeout(700)
    for _ in range(3):
        if not p.query_selector('.sy-dialog'): break
        dialog(p, True)
    p.wait_for_selector('#toothStep2', state='visible'); p.evaluate("(s)=>pickStatus(s)", status); p.wait_for_timeout(150)
    p.evaluate("(function(){saveToothTreatment();})()"); p.wait_for_timeout(900)
    for _ in range(4):
        if not p.query_selector('.sy-dialog'): break
        dialog(p, True)
    p.wait_for_timeout(700)
OWN = dict(miss=(12, 14, 16, 18, 23, 25, 27, 28), imp=(13, 15, 24, 26))
def own_rows(): return X(*OWN['miss']) + I(*OWN['imp'])
def drawn(p, n): return p.evaluate("""(n)=>{var c=document.querySelector('.tooth-cell[data-tooth-cell="'+n+'"]'), s=c&&c.querySelector('svg'); if(!s) return null;
  var crown=s.querySelector('.implant-crown-none, path.implant-crown'), cs=crown?getComputedStyle(crown):null;
  return {has:SyDenture.has(n), layer:!!s.querySelector('[class*="dent"]'), screw:s.getAttribute('data-implant')==='1', crownShown:!!crown&&cs.display!=='none'&&cs.visibility!=='hidden'&&crown.getAttribute('display')!=='none'};}""", n)

def sc_own(b):
    db = mk_db(own_rows()); ctx, p, errs = open_card(b, db); open_picker(p); g = grid(p)
    ok('like a complete denture: the missing teeth and the four bare implants are preselected, and the note names the implants', g['on'] == [12, 13, 14, 15, 16, 23, 24, 25, 26, 27] and g['onimp'] == [13, 15, 24, 26]
       and 'جهاز فوق الزرعات — الزرعات 13، 15، 24، 26: سنّ الجهاز فوقها بلا تاج، وسجلّ الزرعة لا يتغيّر. انقر الزرعة لاستبعادها.' in g['note'] and 'تُعلَّم «مفقودة مسبقاً»' not in g['note'], g)
    shot(p, 'own-picked'); go_save(p)
    u = set(r['unit_id'] for r in db.t['teeth_status'] if r['surface'] == 'DENTURE')
    ok('saved: one ten-tooth denture, the four implant rows untouched, one session', dent(db) == [12, 13, 14, 15, 16, 23, 24, 25, 26, 27] and len(u) == 1 and imps(db) == [13, 15, 24, 26]
       and len(db.t['ledger_sessions']) == 1 and len(db.t['teeth_status']) == 8 + 4 + 10, [R(db), toasts(p)])
    d13, d12 = drawn(p, 13), drawn(p, 12)
    ok('the chart draws the denture tooth over the implant: the screw stays, no crown outline', d13 and d13['has'] and d13['layer'] and d13['screw'] and not d13['crownShown'] and d12 and d12['has'], [d13, d12])
    p.evaluate("(function(){var t=document.getElementById('toothModal'); if(t&&t.classList.contains('open')) closeModal('toothModal'); document.querySelector('.tooth-cell[data-tooth-cell=\"13\"]').scrollIntoView({block:'center'});})()"); p.wait_for_timeout(700)
    shot(p, 'own-chart'); ok('own: no page errors', not errs, errs); done(ctx)

def sc_skip(b):
    db = mk_db(own_rows()); ctx, p, errs = open_card(b, db); open_picker(p); tap(p, 13, 15, 24, 26); g = grid(p)
    ok('tapping the implants leaves them out, and the note says how to bring them back', g['on'] == [12, 14, 16, 23, 25, 27] and g['imp'] == [13, 15, 24, 26] and 'الزرعات 13، 15، 24، 26 — انقرها إن كان الجهاز يركب فوقها.' in g['note'], g)
    go_save(p); d13 = drawn(p, 13)
    ok('with the implants left out the denture takes the missing teeth only', dent(db) == [12, 14, 16, 23, 25, 27] and imps(db) == [13, 15, 24, 26] and d13 and not d13['has'] and d13['crownShown'], [R(db), d13])
    ok('skip: no page errors', not errs, errs); done(ctx)

def sc_crowned(b):
    rows = own_rows() + X(21, 22) + [ts(11, 'WHOLE', 'bridge', 'completed', 'B1')]
    rows = [r for r in rows if not (r['tooth_num'] == '12' and r['treatment_key'] == 'extracted')] + I(12) + [ts(12, 'BRIDGE', 'bridge', 'completed', 'B1')]
    db = mk_db(rows, [sess('SC', 'تاج على زرعة', 'implant-crown', None, 'completed', '13', 'U'), sess('SP', 'تاج على زرعة', 'implant-crown', None, 'planned', '15', 'U')]); ctx, p, errs = open_card(b, db); open_picker(p); g = grid(p)
    ok('an implant with a completed crown and one that is a bridge abutment are standing teeth: refused with the reason; a planned crown does not refuse', 'زرعة عليها تاج' in (g['off'].get('13') or '') and 'زرعة دعامة جسر' in (g['off'].get('12') or '')
       and g['imp'] == [15] and g['onimp'] == [24, 26] and 13 not in g['on'], g)
    p.evaluate("(function(){dentToothToggle(13); dentToothToggle(12);})()"); p.wait_for_timeout(200); g = grid(p)
    ok('… and tapping them does not select them', 13 not in g['on'] and 12 not in g['on'], g)
    ok('crowned: no page errors', not errs, errs); done(ctx)

def sc_add(b):
    db = mk_db(own_rows() + D('SD', 12, 14, 16, 23, 25, 27), [sess('SD', 'جهاز متحرك جزئي (أكريل)', PART, None, 'completed', None, 'U')]); ctx, p, errs = open_card(b, db)
    p.evaluate("(function(){SyDentSvc.open('SD');})()"); p.wait_for_selector('[data-dsv-tx]'); txs = p.evaluate("Array.from(document.querySelectorAll('[data-dsv-tx]')).map(function(x){return x.getAttribute('data-dsv-tx');})")
    add = [x for x in txs if 'add' in x]
    if not add: ok('the add-tooth service is offered on the standing denture', False, txs); done(ctx); return
    p.click('[data-dsv-tx="%s"]' % add[0]); p.wait_for_selector('[data-dsv-tooth]'); p.wait_for_timeout(200)
    st = p.evaluate("(function(){var o={};Array.from(document.querySelectorAll('[data-dsv-tooth]')).forEach(function(c){o[c.getAttribute('data-dsv-tooth')]=[c.className,c.getAttribute('title')];});return o;})()")
    ok('add tooth: the placed implants are offered', all('dent-miss' in st[str(n)][0] and 'يُضاف سنّ الجهاز فوقها' in st[str(n)][1] for n in OWN['imp']), st)
    for n in OWN['imp']: p.click('[data-dsv-tooth="%d"]' % n); p.wait_for_timeout(100)
    shot(p, 'add-picker'); p.click('[data-dsv-act="next"]'); p.wait_for_timeout(600)
    p.evaluate("pickStatus('completed')"); p.evaluate("(function(){saveToothTreatment();})()"); p.wait_for_timeout(900)
    for _ in range(3):
        if not p.query_selector('.sy-dialog'): break
        dialog(p, True)
    p.wait_for_timeout(600); d13 = drawn(p, 13); sx = [s_ for s_ in db.t['ledger_sessions'] if s_.get('denture_add')]
    ok('the standing denture now covers the four implants, by one add-tooth session; the implant rows are untouched', dent(db) == [12, 13, 14, 15, 16, 23, 24, 25, 26, 27] and imps(db) == [13, 15, 24, 26]
       and len(sx) == 1 and sorted(sx[0]['denture_add'].split(',')) == ['13', '15', '24', '26'] and sx[0]['denture_unit'] == 'SD' and d13 and d13['has'] and not d13['crownShown'], [R(db), toasts(p), d13])
    ok('add: no page errors', not errs, errs); done(ctx)

def sc_bridge(b):
    # 24 و26 زرعتان تحت جزئيٍّ قائم و25 مفقود ضمنه ⇒ جسرٌ منجز 24-25-26: يُسأل، وتخرج الثلاثةُ من الجهاز
    db = mk_db(own_rows() + D('SD', 12, 13, 14, 15, 16, 23, 24, 25, 26, 27), [sess('SD', 'جهاز متحرك جزئي (أكريل)', PART, None, 'completed', None, 'U')]); ctx, p, errs = open_card(b, db)
    click_tooth(p, 25); p.evaluate("pickToothTreatment('bridge','جسر')"); p.wait_for_timeout(250); p.evaluate("pickStatus('completed')"); save(p)
    if not p.query_selector('.sy-dialog'): ok('a bridge over implants that carry a denture asks first', False, [R(db), toasts(p)]); done(ctx); return
    t = dialog(p, True); p.wait_for_timeout(700)
    ok('the question names the implant sites with the gap, and on yes all three leave the denture', '24' in t and '25' in t and '26' in t and dent(db) == [12, 13, 14, 15, 16, 23, 27]
       and '24/BRIDGE=bridge:completed' in R(db) and '26/BRIDGE=bridge:completed' in R(db) and imps(db) == [13, 15, 24, 26], [t, R(db)])
    ok('bridge: no page errors', not errs, errs); done(ctx)

BR_PLAN = lambda: [ts(24, 'BRIDGE', 'bridge', 'planned', 'B1'), ts(25, 'PONTIC', 'bridge', 'planned', 'B1'), ts(26, 'BRIDGE', 'bridge', 'planned', 'B1')]
def brs(db): return sorted('%s/%s:%s' % (r['tooth_num'], r['surface'], r['status']) for r in db.t['teeth_status'] if r['treatment_key'] == 'bridge')
BR_DONE = ['24/BRIDGE:completed', '25/PONTIC:completed', '26/BRIDGE:completed']
BR_WAIT = ['24/BRIDGE:planned', '25/PONTIC:planned', '26/BRIDGE:planned']
def appt_complete(b, db):
    db.t['appointments'] = [{'id': 'A1', 'doctor_id': UID, 'patient_id': 'P1', 'patient_name': 'سامر خليل', 'date': TODAY, 'time': '10:00', 'duration': 30, 'status': 'confirmed',
        'is_planned': False, 'provider_id': None, 'type': 'علاج', 'notes': None, 'arrived_at': None, 'seated_at': None, 'dismissed_at': None, 'created_at': PAST}]
    ctx = ctx_for(b, db); p = ctx.new_page(); p.set_default_timeout(15000); errs = []
    p.on('pageerror', lambda e: errs.append(str(e)[:300]))
    p.goto(BASE + 'appointments.html'); p.wait_for_timeout(2500); p.evaluate(WATCH)
    p.evaluate("(function(){completeApptWithProcedures('A1');})()"); p.wait_for_timeout(900)
    for _ in range(4):
        if db.t['appointments'][0]['status'] == 'completed' or not p.query_selector('.sy-dialog'): break
        dialog(p, True)
    # الكتاباتُ بعد التأكيد متتابعة: يُنتظر أثرُها لا زمنٌ ثابت
    for _ in range(20):
        if db.t['appointments'][0]['status'] == 'completed' and 25 not in dent(db): break
        p.wait_for_timeout(250)
        if _ > 7 and db.t['appointments'][0]['status'] != 'completed': break
    p.wait_for_timeout(400); t = toasts(p); done(ctx); return t, errs

def sc_plan(b):
    SD = lambda: sess('SD', 'جهاز متحرك جزئي (أكريل)', PART, None, 'completed', None, 'U')
    ten = lambda: own_rows() + D('SD', 12, 13, 14, 15, 16, 23, 24, 25, 26, 27) + BR_PLAN()
    db = mk_db(ten(), [SD(), sess('SB', 'جسر', 'bridge', '24,25,26', 'planned')]); ctx, p, errs = open_card(b, db)
    p.evaluate("(function(){completeSessionFromProfile('SB');})()"); p.wait_for_selector('.sy-dialog'); t = p.inner_text('.sy-dialog'); dialog(p, True); p.wait_for_timeout(900)
    line = [x for x in t.split('\n') if 'يخرج من الجهاز المتحرك' in x]
    ok('card: the confirmation names the implant abutments with the gap', line and all(n in line[0] for n in ('24', '25', '26')), t)
    ok('card: completing the planned bridge takes its implants and its gap out of the partial; the implant rows stay', dent(db) == [12, 13, 14, 15, 16, 23, 27] and brs(db) == BR_DONE and imps(db) == [13, 15, 24, 26], [dent(db), brs(db)])
    ok('plan (card): no page errors', not errs, errs); done(ctx)
    db = mk_db(ten(), [SD(), sess('SB', 'جسر', 'bridge', '24,25,26', 'planned', appt='A1')]); t, errs = appt_complete(b, db)
    ok('appointments: the same three teeth leave the partial', dent(db) == [12, 13, 14, 15, 16, 23, 27] and brs(db) == BR_DONE and imps(db) == [13, 15, 24, 26], [dent(db), brs(db), t])
    ok('plan (appt): no page errors', not errs, errs)
    # ما بقي مختلطاً من قبل ج5 (جسرٌ منجز وزرعاتُه ضمن الجهاز): زرُّ «إخراج من الجهاز» يخرجها معاً
    mixed = [dict(r, status='completed') if r['treatment_key'] == 'bridge' else r for r in ten() if not (r['tooth_num'] == '25' and r['surface'] == 'DENTURE')]
    db = mk_db(mixed, [SD(), sess('SB', 'جسر', 'bridge', '24,25,26')]); ctx, p, errs = open_card(b, db); click_tooth(p, 24)
    btn = p.evaluate("(document.querySelector('#toothModal .dent-release')||{}).textContent||''")
    ok('an abutment left inside the denture is offered a way out, the whole unit at once', '24' in btn and '26' in btn, btn)
    p.click('#toothModal .dent-release'); dialog(p, True); p.wait_for_timeout(700)
    ok('… and it leaves the denture, the bridge stays', dent(db) == [12, 13, 14, 15, 16, 23, 27] and brs(db) == BR_DONE, [dent(db), brs(db)]); ok('plan (release): no page errors', not errs, errs); done(ctx)

def sc_temp(b):
    SB = lambda: sess('SB', 'جسر', 'bridge', '24,25,26', 'planned')
    db = mk_db(own_rows() + BR_PLAN(), [SB()]); ctx, p, errs = open_card(b, db); open_picker(p); g = grid(p)
    ok('a planned bridge does not refuse a denture over its implants', g['onimp'] == [13, 15] and g['imp'] == [24, 26] and not g['off'].get('24') and not g['off'].get('26'), g)
    tap(p, 24, 25, 26); go_save(p)
    ok('a temporary partial is recorded over them; the planned bridge is untouched', dent(db) == [12, 13, 14, 15, 16, 23, 24, 25, 26, 27] and brs(db) == BR_WAIT and imps(db) == [13, 15, 24, 26], [dent(db), brs(db), toasts(p)])
    p.evaluate("document.querySelector('.tooth-cell[data-tooth-cell=\"24\"]').scrollIntoView({block:'center'})"); p.wait_for_timeout(4500); shot(p, 'temp'); ok('temp: no page errors', not errs, errs); done(ctx)
    db = mk_db(own_rows() + BR_PLAN(), [SB()]); ctx, p, errs = open_card(b, db); open_picker(p); tap(p, 24, 26); go_save(p, 'planned')
    o = {s_['id']: s_.get('plan_option') for s_ in db.t['ledger_sessions']}
    ok('a planned partial over the abutments alone is an alternative to the planned bridge', len(o) == 2 and all(o.values()) and len(set(o.values())) == 2, [o, toasts(p)])
    ok('temp (planned): no page errors', not errs, errs); done(ctx)

def sc_full(b):
    FULLU = [11, 12, 13, 14, 15, 16, 17, 21, 22, 23, 24, 25, 26, 27]
    rows = lambda: X(11, 12, 13, 15, 17, 18, 21, 22, 23, 25, 27, 28) + I(14, 16, 24, 26) + BR_PLAN() + [ts(t, 'DENTURE', 'denture-full', 'completed', 'SF') for t in FULLU]
    SF = lambda: sess('SF', 'جهاز متحرك كامل', 'denture-full', None, 'completed', None, 'U')
    WANT = 'أزل الجهاز أولاً ثم أنجز الجسر'
    db = mk_db(rows(), [SF(), sess('SB', 'جسر', 'bridge', '24,25,26', 'planned')]); ctx, p, errs = open_card(b, db)
    p.evaluate("(function(){completeSessionFromProfile('SB');})()"); p.wait_for_timeout(700)
    ok('card: a planned bridge inside a standing complete denture is not completed, and says why', not p.query_selector('.sy-dialog') and brs(db) == BR_WAIT and dent(db) == FULLU and any(WANT in x for x in toasts(p)), [brs(db), toasts(p)])
    ok('full (card): no page errors', not errs, errs); done(ctx)
    db = mk_db(rows(), [SF(), sess('SB', 'جسر', 'bridge', '24,25,26', 'planned', appt='A1')]); t, errs = appt_complete(b, db)
    ok('appointments: the same refusal, nothing written', brs(db) == BR_WAIT and dent(db) == FULLU and db.t['appointments'][0]['status'] != 'completed' and any(WANT in x for x in t), [brs(db), t])
    ok('full (appt): no page errors', not errs, errs)
    db = mk_db([r for r in rows() if r['surface'] != 'DENTURE'], [sess('SB', 'جسر', 'bridge', '24,25,26', 'planned', appt='A1')]); t, errs = appt_complete(b, db)
    ok('appointments: with the denture removed the bridge completes', brs(db) == BR_DONE and db.t['appointments'][0]['status'] == 'completed', [brs(db), t])

def pick_choice(p, i):
    p.wait_for_selector('.sy-dialog-choice'); t = p.inner_text('.sy-dialog'); p.query_selector_all('.sy-dialog-choice')[i].click(); p.wait_for_timeout(800); return t
def addbtn(p): return p.evaluate("(document.querySelector('#toothModal .dsv-add-tbtn')||{}).textContent||''")
def relbtn(p): return p.evaluate("(document.querySelector('#toothModal .dent-release')||{}).textContent||''")

def sc_btn(b):
    SD = lambda: sess('SD', 'جهاز متحرك جزئي (أكريل)', PART, None, 'completed', None, 'U')
    rows = lambda: own_rows() + D('SD', 12, 14, 16, 25) + X(36)
    db = mk_db(rows(), [SD()]); ctx, p, errs = open_card(b, db)
    seen = {}
    for n in (13, 23, 11, 36, 12):
        click_tooth(p, n); seen[n] = [addbtn(p), relbtn(p)]; p.evaluate("closeModal('toothModal')"); p.wait_for_timeout(150)
    ok('the add button is on a bare implant and a missing tooth; not on a standing tooth, a jaw with no denture, or a tooth already on it', seen[13][0] == '➕ إضافة السن 13 للجهاز' and seen[23][0] == '➕ إضافة السن 23 للجهاز'
       and not seen[11][0] and not seen[36][0] and not seen[12][0], seen)
    ok('… and a missing tooth on the denture has the way out', 'إخراج السن 12 من الجهاز' in seen[12][1] and not seen[13][1] and not seen[23][1], seen)
    click_tooth(p, 13); shot(p, 'btn-window'); p.click('#toothModal .dsv-add-tbtn'); p.wait_for_selector('.sy-dialog-choice'); shot(p, 'btn-choice'); t = pick_choice(p, 0)
    d13 = drawn(p, 13)
    ok('«correct the drawing» adds the tooth over the implant with no session', 'بلا جلسة ولا تكلفة' in t and 'جلسة بتكلفتها' in t and dent(db) == [12, 13, 14, 16, 25] and imps(db) == [13, 15, 24, 26] and len(db.t['ledger_sessions']) == 1
       and d13 and d13['has'] and not d13['crownShown'] and any('أُضيف السن 13 لرسم الجهاز — بلا جلسة' in x for x in toasts(p)), [dent(db), toasts(p), d13])
    nw = [r for r in db.t['teeth_status'] if r['surface'] == 'DENTURE' and r['tooth_num'] == '13']
    ok('… as part of the same denture', len(nw) == 1 and nw[0]['unit_id'] == 'SD' and nw[0]['treatment_key'] == PART and nw[0]['status'] == 'completed', nw)
    click_tooth(p, 23); p.click('#toothModal .dsv-add-tbtn'); pick_choice(p, 0); a = dent(db)
    click_tooth(p, 23); p.click('#toothModal .dent-release'); t = dialog(p, True)
    ok('a missing tooth added by mistake is taken out again and stays missing', 23 in a and 23 not in dent(db) and 'السن يبقى مفقوداً' in t and any(r['tooth_num'] == '23' and r['treatment_key'] == 'extracted' for r in db.t['teeth_status']), [a, dent(db), t])
    click_tooth(p, 24); p.click('#toothModal .dsv-add-tbtn'); pick_choice(p, 1); p.wait_for_selector('[data-dsv-tooth]')
    sel = p.evaluate("Array.from(document.querySelectorAll('[data-dsv-tooth].dent-on')).map(function(x){return x.getAttribute('data-dsv-tooth');})")
    p.click('[data-dsv-act="next"]'); p.wait_for_timeout(600); p.evaluate("pickStatus('completed')"); p.evaluate("(function(){saveToothTreatment();})()"); p.wait_for_timeout(1000)
    sx = [x for x in db.t['ledger_sessions'] if x.get('denture_add')]
    ok('the service choice opens «add a tooth» with that tooth selected and records one session', sel == ['24'] and len(sx) == 1 and sx[0]['denture_add'] == '24' and sx[0]['denture_unit'] == 'SD' and 24 in dent(db), [sel, sx, dent(db)])
    click_tooth(p, 15); p.click('#toothModal .dsv-add-tbtn'); p.wait_for_selector('.sy-dialog-choice'); n0 = dent(db); p.keyboard.press('Escape'); p.wait_for_timeout(500)
    ok('closing the question changes nothing', dent(db) == n0 and 15 not in n0, dent(db))
    ok('btn: no page errors', not errs, errs); done(ctx)
    # ضمن جهازٍ بسنٍّ واحد: «إزالة الجهاز» وحدها · زرعةٌ عليها تاجٌ منجز وسنٌّ قلعُه مخطّط بلا زرّ إضافة · والكاملُ بلا إضافة
    db = mk_db(own_rows() + D('SD', 12) + [ts(17, 'WHOLE', 'extracted', 'planned')], [SD(), sess('SC', 'تاج على زرعة', 'implant-crown', None, 'completed', '13', 'U')]); ctx, p, errs = open_card(b, db); seen = {}
    for n in (12, 13, 17):
        click_tooth(p, n); seen[n] = [addbtn(p), relbtn(p)]; p.evaluate("closeModal('toothModal')"); p.wait_for_timeout(150)
    ok('no way out for the only tooth of a denture; no add on a crowned implant or a planned extraction', not seen[12][1] and not seen[13][0] and not seen[17][0], seen); done(ctx)

def sc_fullcr(b):
    allx = [t for t in (11, 12, 13, 14, 15, 16, 17, 18, 21, 22, 23, 24, 25, 26, 27, 28) if t not in (13, 24)]
    for st, tag in (('completed', 'done'), ('planned', 'plan')):
        db = mk_db(X(*allx) + I(13, 24), [sess('SC', 'تاج على زرعة', 'implant-crown', None, st, '13', 'U')]); ctx, p, errs = open_card(b, db)
        p.evaluate("(function(){SyDenture.openPicker('denture-full','جهاز متحرك كامل',{arch:'U'});})()"); p.wait_for_timeout(400); note = p.inner_text('#dentPickNote'); shot(p, 'fullcr-' + tag)
        p.evaluate("(function(){SyDenture.confirmPick();})()"); p.wait_for_timeout(600); step2 = p.evaluate("(function(){var s=document.getElementById('toothStep2'); return !!s && getComputedStyle(s).display!=='none' && document.getElementById('toothModal').classList.contains('open');})()")
        if st == 'completed': ok('a complete denture over an implant with a completed crown is refused, with the reason and the way', 'لا يقبل جهازاً كاملاً' in note and '13 (زرعة عليها تاج' in note and 'سجّله جهازاً جزئياً' in note and '24 (' not in note and not step2 and dent(db) == [], [note, step2, toasts(p)])
        else: ok('a planned crown does not refuse it: both implants stay under the denture', 'جهاز فوق الزرعات — الزرعات 13، 24' in note and step2, [note, step2])
        ok('fullcr: no page errors', not errs, errs); done(ctx)

def said(p): return ' | '.join(toasts(p))
def confirm_text(p):
    if not p.query_selector('.sy-dialog'): return ''
    return p.inner_text('.sy-dialog')

def sc_later(b):
    FULLU = [11, 12, 13, 14, 15, 16, 17, 21, 22, 23, 24, 25, 26, 27]
    SD = lambda st='completed', appt=None: sess('SD', 'جهاز متحرك جزئي (أكريل)', PART, None, st, None, 'U', appt)
    SF = lambda st='completed', appt=None: sess('SF', 'جهاز متحرك كامل', 'denture-full', None, st, None, 'U', appt)
    SC = lambda st, appt=None: dict(sess('SC', 'تاج على زرعة', 'implant-crown', None, st, '13', 'U', appt), description='موقع الزرعة 13')
    stt = lambda db, i: [x['status'] for x in db.t['ledger_sessions'] if x['id'] == i][0]
    full = lambda st='completed': X(*[t for t in FULLU + [18, 28] if t not in (13, 24)]) + I(13, 24) + [ts(t, 'DENTURE', 'denture-full', st, 'SF') for t in FULLU]
    CW = 'زرعة السن 13 ضمن «جهاز متحرك كامل» — أزل الجهاز أولاً ثم أنجز التاج'
    # ١) تاجٌ منجز تحت كاملٍ قائم
    db = mk_db(full(), [SF(), SC('planned')]); ctx, p, errs = open_card(b, db)
    p.evaluate("(function(){completeSessionFromProfile('SC');})()"); p.wait_for_timeout(700)
    ok('card: a planned crown under a standing complete denture is not completed, with the reason', not p.query_selector('.sy-dialog') and stt(db, 'SC') == 'planned' and CW in said(p), [stt(db, 'SC'), said(p)])
    ok('later: no page errors', not errs, errs); done(ctx)
    for st in ('completed', 'planned'):
        db = mk_db(full(), [SF()]); ctx, p, errs = open_card(b, db); click_tooth(p, 13); p.evaluate("pickToothTreatment('implant-crown','تاج على زرعة')"); p.wait_for_timeout(400)
        p.evaluate("pickStatus('%s')" % st); p.evaluate("(function(){saveToothTreatment();})()"); p.wait_for_timeout(1200); n = len(db.t['ledger_sessions'])
        if st == 'completed': ok('card: a completed crown is not recorded there directly either', n == 1 and CW in said(p), [n, said(p)])
        else: ok('… and a planned one is', n == 2, [n, said(p)])
        done(ctx)
    db = mk_db(full(), [SF(), SC('planned', 'A1')]); t, errs = appt_complete(b, db)
    ok('appointments: the same refusal for the crown, nothing written', stt(db, 'SC') == 'planned' and db.t['appointments'][0]['status'] != 'completed' and any(CW in x for x in t), [stt(db, 'SC'), t])
    # ٢) جهازٌ جزئي مخطّط رُكّب على زرعته تاجٌ قبل تسليمه — مرسومٌ، ومعلّقٌ بأسنانه المحفوظة
    plan = lambda: own_rows() + D('SD', 12, 13, 14, 15, 16, st='planned')
    pend = lambda appt=None: dict(SD('planned', appt), unit_teeth='12,13,14,15,16')
    NOTE = 'لا يدخل بالجهاز: السن 13 — عليه تاج أو جسر منجز'
    for tag, rows, sd in (('drawn', plan, lambda a=None: SD('planned', a)), ('pending', own_rows, pend)):
        db = mk_db(rows(), [sd(), SC('completed')]); ctx, p, errs = open_card(b, db)
        p.evaluate("(function(){completeSessionFromProfile('SD');})()"); p.wait_for_selector('.sy-dialog'); q = confirm_text(p); dialog(p, True); p.wait_for_timeout(1000)
        ok('card (%s): completing the denture leaves the crowned implant out and the question names it' % tag, NOTE in q and dent(db) == [12, 14, 15, 16] and stt(db, 'SD') == 'completed' and 13 in imps(db), [q[-160:], dent(db), stt(db, 'SD')])
        ok('later: no page errors', not errs, errs); done(ctx)
        db = mk_db(rows(), [sd('A1'), SC('completed')]); t, errs = appt_complete(b, db)
        ok('appointments (%s): the same four teeth' % tag, dent(db) == [12, 14, 15, 16] and stt(db, 'SD') == 'completed' and 13 in imps(db), [dent(db), stt(db, 'SD'), t]); ok('later: no page errors', not errs, errs)
    db = mk_db(plan(), [SD('planned', 'A1'), SC('planned', 'A1')]); t, errs = appt_complete(b, db)
    ok('appointments: denture and crown completed in one visit — the crown keeps its place', dent(db) == [12, 14, 15, 16] and stt(db, 'SD') == 'completed' and stt(db, 'SC') == 'completed', [dent(db), t])
    db = mk_db(plan(), [SD('planned'), SC('planned')]); ctx, p, errs = open_card(b, db); p.evaluate("(function(){completeSessionFromProfile('SD');})()"); p.wait_for_selector('.sy-dialog'); q = confirm_text(p); dialog(p, True); p.wait_for_timeout(900)
    ok('a crown that is only planned keeps the tooth in the denture', 'لا يدخل' not in q and dent(db) == [12, 13, 14, 15, 16], [q[-120:], dent(db)]); done(ctx)
    # ٣) كاملٌ مخطّط، وعلى زرعته تاجٌ منجز
    FW = 'السن 13: عليه تاج أو جسر منجز — لا يُنجز جهاز كامل فوقه'
    db = mk_db(full('planned'), [SF('planned'), SC('completed')]); ctx, p, errs = open_card(b, db); p.evaluate("(function(){completeSessionFromProfile('SF');})()"); p.wait_for_timeout(700)
    ok('card: a planned complete denture over a crowned implant is not completed', not p.query_selector('.sy-dialog') and stt(db, 'SF') == 'planned' and FW in said(p), [stt(db, 'SF'), said(p)]); done(ctx)
    db = mk_db(full('planned'), [SF('planned', 'A1'), SC('completed')]); t, errs = appt_complete(b, db)
    ok('appointments: the same refusal for the complete denture', stt(db, 'SF') == 'planned' and any(FW in x for x in t), [stt(db, 'SF'), t])
    # ٤) «إضافة سن» مخطّطة فوق زرعة
    addk = [r['id'] for r in db.t['treatments'] if r.get('denture_svc') == 'add'] or [r.get('treatment_key') for r in db.t['treatments'] if 'إضافة سن' in (r.get('name') or '')]
    SA = lambda teeth, appt=None: dict(sess('SA', 'إضافة سن', addk[0], None, 'planned', None, 'U', appt), denture_unit='SD', denture_add=teeth)
    base = lambda: own_rows() + D('SD', 12, 14, 16)
    db = mk_db(base(), [SD(), SA('13,23')]); ctx, p, errs = open_card(b, db); p.evaluate("(function(){completeSessionFromProfile('SA');})()"); p.wait_for_selector('.sy-dialog'); dialog(p, True); p.wait_for_timeout(900); card = dent(db); done(ctx)
    db = mk_db(base(), [SD(), SA('13,23', 'A1')]); t, errs = appt_complete(b, db)
    ok('a planned «add a tooth» over an implant: appointments adds the same teeth as the card', card == [12, 13, 14, 16, 23] and dent(db) == card and stt(db, 'SA') == 'completed', [card, dent(db), t])
    db = mk_db(base(), [SD(), SA('13,23', 'A1'), SC('completed')]); t, errs = appt_complete(b, db)
    ok('appointments: a tooth that cannot be added any more is named', dent(db) == [12, 14, 16, 23] and any('السن 13 لم يُضف لرسم الجهاز' in x for x in t), [dent(db), t]); ok('later: no page errors', not errs, errs)

def sc_fail(b):
    db = mk_db(own_rows(), []); ctx, p, errs = open_card(b, db); click_tooth(p, 25); p.evaluate("pickToothTreatment('bridge','جسر')"); p.wait_for_timeout(300); p.evaluate("pickStatus('completed')")
    ctx.set_offline(True); p.evaluate("(function(){saveToothTreatment();})()"); p.wait_for_timeout(3000); t = said(p)
    ok('a save that failed offline says so and never says «added»', 'تسجيل الجلسة فشل' in t and 'تمت إضافة' not in t and 'سُجّلت الجلسة' not in t and not brs(db) and not db.t['ledger_sessions'], t); ctx.set_offline(False); done(ctx)
    db = mk_db(own_rows(), []); ctx, p, errs = open_card(b, db); click_tooth(p, 25); p.evaluate("pickToothTreatment('bridge','جسر')"); p.wait_for_timeout(300); p.evaluate("pickStatus('completed')"); p.evaluate("(function(){saveToothTreatment();})()"); p.wait_for_timeout(1500); dialog(p, True) if p.query_selector('.sy-dialog') else None; p.wait_for_timeout(900); t = said(p)
    ok('… and a save that went through still says «added»', 'تمت إضافة جسر' in t and len(db.t['ledger_sessions']) == 1, t); ok('fail: no page errors', not errs, errs); done(ctx)

def sc_looks(b):
    db = mk_db(own_rows()); ctx, p, errs = open_card(b, db, 390, 844, 'dark', 'en'); open_picker(p); tap(p, 24, 26)
    v = p.evaluate("""(function(){var g=document.getElementById('dentTeethGrid'), n=document.getElementById('dentPickNote'), box=g.closest('.modal-box').getBoundingClientRect();
      var cells=Array.from(g.querySelectorAll('[data-dent-tooth]')), a=n.querySelector('.dent-note-onimp'), b2=n.querySelector('.dent-note-imp');
      return {a:a?a.textContent:'', b:b2?b2.textContent:'', tip:g.querySelector('[data-dent-tooth="24"]').getAttribute('title'), note:n.textContent,
        inside:cells.every(function(c){var r=c.getBoundingClientRect(); return r.left>=box.left-1&&r.right<=box.right+1;}), over:document.documentElement.scrollWidth<=innerWidth+1};})()""")
    ok('phone/dark/en: both implant lines and the cell tip are in English, cells inside the window', v and 'Implant overdenture — implants 13, 15' in v['a'] and 'Implants 24, 26 — click them' in v['b'] and 'implant — click it' in v['tip'].lower()
       and v['inside'] and v['over'] and not re.search('[\u0621-\u064a]', v['note']), v)
    shot(p, 'looks-phone-dark-en'); ok('looks: no page errors', not errs, errs); done(ctx)
    db = mk_db(own_rows() + D('SD', 12, 14, 16, 25), [sess('SD', 'جهاز متحرك جزئي (أكريل)', PART, None, 'completed', None, 'U')]); ctx, p, errs = open_card(b, db, 390, 844, 'dark', 'en')
    click_tooth(p, 13); p.wait_for_timeout(300); bt = p.evaluate("(function(){var x=document.querySelector('#toothModal .dsv-add-tbtn'), m=x.closest('.modal-box').getBoundingClientRect(), r=x.getBoundingClientRect(); return [x.textContent, x.getAttribute('title'), r.left>=m.left-1&&r.right<=m.right+1];})()")
    p.click('#toothModal .dsv-add-tbtn'); p.wait_for_selector('.sy-dialog-choice'); p.wait_for_timeout(300); dl = p.inner_text('.sy-dialog'); shot(p, 'looks-choice-en')
    ok('phone/dark/en: the add button and its question are in English and inside the window', bt[0] == '➕ Add tooth 13 to the denture' and bt[2] and not re.search('[ء-ي]', bt[1] + re.sub('«[^»]*»', '', dl)) and 'Service «' in dl, [bt, dl]); done(ctx)

SCEN = {'own': sc_own, 'skip': sc_skip, 'crowned': sc_crowned, 'add': sc_add, 'bridge': sc_bridge, 'plan': sc_plan, 'temp': sc_temp, 'full': sc_full, 'btn': sc_btn, 'fullcr': sc_fullcr, 'later': sc_later, 'fail': sc_fail, 'looks': sc_looks}
MUTANTS = [
  ('الزرعةُ المنجزة لا تُعرض على الجزئي', 'own', 'pp-denture.js', "    return { ok: false, block: true, implant: true, carry: !cw, why: cw || 'مزروع' };", "    return { ok: false, block: true, implant: true, why: 'مزروع' };"),
  ('تاجٌ يُنجز تحت كامل (البطاقة)', 'later', 'pp-denture.js', "  return (t && S.kind(t) === 'crown') ? dentCrownWhy(S.site(sess)) : '';", "  return '';"),
  ('تاجٌ يُسجَّل تحت كامل', 'later', 'pp-implant-svc.js', "  if (dnWhy) { showToast(dnWhy); return; }", ""),
  ('التاجُ المخطّط يُمنع تحت كامل', 'later', 'pp-implant-svc.js', "var dnWhy = (p.kind === 'crown' && status === 'completed' && ", "var dnWhy = (p.kind === 'crown' && "),
  ('تاجٌ يُنجز تحت كامل (المواعيد)', 'later', 'appointments.html', "    if (_fd) return '🦷 زرعة السن", "    if (false) return '🦷 زرعة السن"),
  ('الجهازُ يُنجز فوق التاج (مرسوم)', 'later', 'pp-denture.js', "  var fx = dentSessIsFull(sess) ? [] : hit.filter(dentFixedOn);", "  var fx = [];"),
  ('الجهازُ يُنجز فوق التاج (معلّق)', 'later', 'pp-denture.js', "teeth = teeth.filter(function (t) { return !dentFixedOn(t); });   /* ج7 */", ""),
  ('الجهازُ يُنجز فوق التاج (المواعيد · مرسوم)', 'later', 'appointments.html', "    if (_fx.length && _fx.length < _ownT.length) {", "    if (false) {"),
  ('الجهازُ يُنجز فوق التاج (المواعيد · معلّق)', 'later', 'appointments.html', "    teeth = teeth.filter(function(t){ return _fxP.indexOf(t) === -1; });", ""),
  ('التأكيدُ لا يسمّي ما لا يدخل', 'later', 'pp-denture.js', "  if (fx.length) return '\\n\\n🦷 لا يدخل بالجهاز: '", "  if (false) return '\\n\\n🦷 لا يدخل بالجهاز: '"),
  ('الكاملُ يُنجز فوق تاج (البطاقة)', 'later', 'pp-denture.js', "    if (dentSessIsFull(sess)) return '🦷 '", "    if (false) return '🦷 '"),
  ('الكاملُ يُنجز فوق تاج (المواعيد)', 'later', 'appointments.html', "if (_dfx.why) { showToast(_dfx.why); return false; }", ""),
  ('«إضافة سن» بالمواعيد لا ترى الزرعة', 'later', 'appointments.html', "    return parts.indexOf('implant') !== -1 && _fxA", "    return false && _fxA"),
  ('ما لم يُضف يُترك بصمت', 'later', 'appointments.html', "  if (_apptDentSkipped.length) parts.push(", "  if (false) parts.push("),
  ('«تمت إضافة» بعد فشل', 'fail', 'pp-dental.js', "  if (_ledErr || (_rowErr && !newSess)) {", "  if (false) {"),
  ('الزرعاتُ لا تُحدَّد مسبقاً', 'own', 'pp-denture.js', "(!!s.carry && !dentCarryPlannedFixed(t));", "false;"),
  ('زرعةٌ تاجُها مخطّط تُحدَّد مسبقاً', 'crowned', 'pp-denture.js', "  return !!(c && c.st === 'planned');", "  return false;"),
  ('زرعةُ جسرٍ مخطّط تُحدَّد مسبقاً', 'temp', 'pp-denture.js', "  if (typeof isImplantRetainer === 'function' && isImplantRetainer(n)) return true;", ""),
  ('زرُّ الإضافة غائب', 'btn', 'pp-dental.js', "_special = window.SyDentSvc.addBtnHtml(n) + _special;", ";"),
  ('تصحيحُ الرسم لا يكتب', 'btn', 'pp-denture-svc.js', "  var err = await dsvWriteAdd(u, [n], (dentureMap", "  var err = '' && (dentureMap"),
  ('خدمةُ الإضافة تنسى السن', 'btn', 'pp-denture-svc.js', "dsvBegin(u, String(t.id), t.name, 'add', null, n);", "dsvBegin(u, String(t.id), t.name, 'add', null, null);"),
  ('زرُّ الإضافة على قلعٍ مخطّط', 'btn', 'pp-denture-svc.js', "return s.ok && !s.imm; ", "return s.ok; "),
  ('لا إخراجَ للمفقود', 'btn', 'pp-denture.js', "  return dentReleaseMissing(n) ? dentFreeable([n]) : [];", "  return [];"),
  ('آخرُ سنٍّ يخرج فيبقى جهازٌ بلا أسنان', 'btn', 'pp-denture.js', "!!u.id && u.teeth.length > 1 &&", "!!u.id &&"),
  ('الكاملُ فوق زرعةٍ بتاجها', 'fullcr', 'pp-denture.js', "    if (s.block && s.carry) implants.push(t);", "    if (s.block && s.implant) implants.push(t);"),
  ('سؤالُ الإضافة بلا ترجمة', 'looks', 'i18n-en.js', "'عمل جديد على الجهاز — جلسة بتكلفتها':", "'x عمل جديد':"),
  ('نقرُ الزرعة لا يفعل شيئاً', 'skip', 'pp-denture.js', "if (!st.ok && !st.standing && !st.carry) return; }", "if (!st.ok && !st.standing) return; }"),
  ('الزرعاتُ تسقط عند «متابعة»', 'own', 'pp-denture.js', "return s.ok || !!s.standing || !!s.carry; });   /* ج4 */", "return s.ok || !!s.standing; });"),
  ('الحفظُ يرفض الزرعة', 'own', 'pp-denture.js', "if (s.block && !s.carry) return 'السن '", ") return 'السن '"),
  ('سطرُ «فوق الزرعات» غائب', 'own', 'pp-denture.js', "      if (cyOn.length) lines.push(", "      if (false) lines.push("),
  ('الزرعاتُ تُحدَّد مسبقاً', 'skip', 'pp-denture.js', "    return { ok: false, block: true, implant: true, carry: !cw, why: cw || 'مزروع' };", "    return { ok: true, missing: true, implant: true, why: 'مفقود' };"),
  ('زرعةٌ بتاجها تدخل الجزئي', 'crowned', 'pp-denture.js', "  return (c && c.st !== 'planned') ? 'زرعة عليها تاج", "  return (false) ? 'زرعة عليها تاج"),
  ('دعامةُ جسرٍ تدخل الجزئي', 'crowned', 'pp-denture.js', "  if (typeof isImplantRetainer === 'function' && isImplantRetainer(n) && ((teethMap[String(n)] || {}).__status || {}).BRIDGE !== 'planned') return 'زرعة دعامة جسر", "  if (false) return 'زرعة دعامة جسر"),
  ('تاجٌ مخطّط يمنع الجهاز', 'crowned', 'pp-denture.js', "  return (c && c.st !== 'planned') ? 'زرعة عليها تاج", "  return (c) ? 'زرعة عليها تاج"),
  ('«إضافة سن» ترفض الزرعة', 'add', 'pp-denture-svc.js', "  if (s.carry) return { ok: true, onImplant: true,", "  if (false) return { ok: true, onImplant: true,"),
  ('جسرٌ على زرعةٍ تحت جهاز بلا سؤال', 'bridge', 'pp-denture.js', "return dentHas(t) && (isExtracted(t) || (typeof isImplant === 'function' && isImplant(t))); });", "return dentHas(t) && isExtracted(t); });"),
  ('الإنجازُ يترك الزرعات بالجهاز (البطاقة)', 'plan', 'pp-denture.js', "return isBridgeKey(sm.PONTIC) || isBridgeKey(sm.BRIDGE);", "return isBridgeKey(sm.PONTIC);"),
  ('الإنجازُ يترك الزرعات بالجهاز (المواعيد)', 'plan', 'appointments.html', "return h.surface === 'PONTIC' || h.surface === 'BRIDGE'; })", "return h.surface === 'PONTIC'; })"),
  ('زرُّ الإخراج لا يرى الدعامات الأخرى', 'plan', 'pp-denture.js', "return u.PONTIC === uid || u.BRIDGE === uid; }", "return u.PONTIC === uid; }"),
  ('الجسرُ المخطّط يمنع الجهاز المؤقت', 'temp', 'pp-denture.js', " && ((teethMap[String(n)] || {}).__status || {}).BRIDGE !== 'planned') return 'زرعة دعامة جسر", ") return 'زرعة دعامة جسر"),
  ('الجسرُ يُنجز تحت جهازٍ كامل (البطاقة)', 'full', 'patient-profile.html', "if (_dnWhy) { showToast(_dnWhy); return; }", ""),
  ('الجسرُ يُنجز تحت جهازٍ كامل (المواعيد)', 'full', 'appointments.html', "    if (_full) return '🦷 مكان الجسر", "    if (false) return '🦷 مكان الجسر"),
  ('سطرُ الزرعات بلا ترجمة', 'looks', 'i18n-en.js', "): سنّ الجهاز فوقها بلا تاج، وسجلّ الزرعة لا يتغيّر\\\\. ", "): سنّ الجهاز xx\\\\. "),
  ('تلميحُ الخلية بلا ترجمة', 'looks', 'i18n-en.js', "    'زرعة — انقرها ليركب الجهاز فوقها (بلا تاج)': ", "    'x زرعة انقرها': "),
]
def run(name, b): return SCEN[name](b)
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
        print(('✅' if not FAILS else '❌') + ' مثبت الجزئي فوق الزرعات على الصفحات الحقيقية: ' + str(N[0] - len(FAILS)) + '/' + str(N[0]))
        sys.exit(0 if not FAILS else 1)
    if only: MUTANTS = [m for m in MUTANTS if m[1] in only]
    dead = [t for t, sc, f, a, r in MUTANTS if open(os.path.join(ROOT, f), encoding='utf-8').read().count(a) != 1]
    if dead:
        for t in dead: print('  ✗ طفرةٌ بلا مرساةٍ فريدة:', t)
        print('❌ مثبت الجزئي فوق الزرعات: %d طفرة بلا مرساة' % len(dead)); sys.exit(1)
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
    print(('✅' if bit == len(MUTANTS) else '❌') + ' مثبت الجزئي فوق الزرعات على الصفحات الحقيقية: %d/%d طفرات تعضّ' % (bit, len(MUTANTS)))
    sys.exit(0 if bit == len(MUTANTS) else 1)
