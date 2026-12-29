#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""ج2 (27/12/2026) — «الزرعة دعامة جسر» على الصفحات الحقيقية بمتصفحٍ حقيقي فوق القاعدة الوهمية (e2e/backend.py).
الطلب (المالك): «في موضوع الزرع تحت الجسر لازم تدرسو». النموذج: صفُّ الزرعة (WHOLE) لا يُمسّ؛ مثبِّتُ الجسر صفٌّ بسطح BRIDGE بمعرّف الوحدة.
  two     — جسرٌ على زرعتين: بلا سؤال · صفّا الزرعتين كما هما · الرسمُ والتلميح · زرُّ إزالة الجسر وحده · إزالةُ الزرعة وحذفُ جلستها
            والتاجُ المفرد مرفوضة · ملفُّ الزرع يرى الجسر تعويضاً · إزالةُ الجسر تعيد الزرعتين كما كانتا
  mixed   — زرعةٌ مع سنٍّ طبيعي: تنبيهٌ بالنافذة وسؤالٌ عند الحفظ (الإلغاءُ لا يكتب)
  planned — زرعةٌ مخطّطة: الجسرُ «مخطّط» وحده، ولا يُنجز قبلها، ويُنجز بعدها
  crowned — زرعةٌ عليها تاجٌ مفرد لا تحمل جسراً (يُقال بالنافذة ويُرفض بالحفظ)
  batch   — جسران بالتحديد المتعدد: سؤالٌ واحد للجمع
  appt    — صفحةُ المواعيد لا تُنجز الجسر قبل زرعته، وتُنجزهما معاً بالدفعة نفسها
  full    — ج3: جسرٌ كامل على ستّ زرعات بنقرة «كل الزرعات» + كابولي بكل طرف · يُعاد فتحُه بمداه · السنُّ الكابولي يقول من أين يُعدَّل
  status  — ج5: زرعةٌ مخطّطة تدخل الوحدة بالتمديد ⇒ «مخطّط» فوراً
  cant    — ج3: كابولي على أسنانٍ طبيعية (عربي) وبالإنجليزية على الهاتف الداكن
  looks   — حاسوب/هاتف · فاتح/داكن · عربي/إنجليزي: الأزرارُ داخل النافذة وبلغة الصفحة
--self-test: كلُّ طفرةٍ يجب أن تُسقط سيناريو."""
import os, sys, time, re
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'e2e'))
try:
    from playwright.sync_api import sync_playwright
except ImportError:
    print('⏭️  playwright غير مثبت — تخطّي مثبت الزرعة دعامة جسر'); sys.exit(0)
from backend import *
SELF = '--self-test' in sys.argv
PORT = 8896 + (1 if SELF else 0)
serve(PORT)
BASE = 'http://127.0.0.1:%d/' % PORT
FAILS, N, CTXS, MUT = [], [0], [], {}
SHOTS = os.environ.get('IBR_SHOTS')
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
IMP36 = '36/WHOLE=implant:completed'

def sc_two(b):
    db = mk_db(I(34, 36) + X(35), [sess('SI', 'زراعة', 'implant', '36')]); ctx, p, errs = open_card(b, db)
    click_tooth(p, 35); pick(p, 'prosthodontics', 'جسر'); p.evaluate("pickStatus('completed')"); c = chips(p)
    ok('gap between two implants: both are the abutments, marked as implants, no mixing warning', c and c['unit'] in ('34,35,36', '36,35,34') and sorted(c['imp'].split(',')) == ['34', '36'] and c['legend'] and not c['mixed'] and not c['no'], c)
    shot(p, 'two-chips'); save(p)
    ok('bridge on two implants saves with no question', not p.query_selector('.sy-dialog'), toasts(p))
    r = R(db)
    ok('the retainers are rows of their own; both implant rows stay as they were', '34/BRIDGE=bridge:completed' in r and '36/BRIDGE=bridge:completed' in r and '35/PONTIC=bridge:completed' in r
       and '34/WHOLE=implant:completed' in r and IMP36 in r and '35/WHOLE=extracted:completed' in r and len(db.t['teeth_status']) == 6, r)
    ok('one unit, one session over the three teeth', unit(db, 34, 'BRIDGE') and unit(db, 34, 'BRIDGE') == unit(db, 36, 'BRIDGE') == unit(db, 35, 'PONTIC')
       and [sorted(s['tooth_num'].split(',')) for s in db.t['ledger_sessions'] if ',' in (s['tooth_num'] or '')] == [['34', '35', '36']], [s['tooth_num'] for s in db.t['ledger_sessions']])
    v = p.evaluate("""(function(){function q(n,s){return !!document.querySelector('.tooth-cell[data-tooth-cell="'+n+'"] '+s);}
      var tip=document.querySelector('.tooth-cell[data-tooth-cell="36"] .tip-implant-retainer');
      return {c36:q(36,'path.implant-crown.implant-retainer[data-crown="completed"]'), c34:q(34,'path.implant-retainer'), screw:q(36,'svg[data-implant="1"]'), none:q(36,'.implant-crown-none'), tip:tip?tip.textContent:''};})()""")
    ok('the chart draws each implant with the bridge retainer on it, and says so in the tooltip', v['c36'] and v['c34'] and v['screw'] and not v['none'] and 'دعامة جسر' in v['tip'], v)
    shot(p, 'two-chart')
    click_tooth(p, 36); sp = special(p); note = p.evaluate("(document.querySelector('#toothModal .implant-retainer-note')||{}).textContent||''")
    opts = p.evaluate("Array.from(document.querySelectorAll('#toothOptsContainer .topt')).map(x=>x.textContent.trim())")
    ok('the implant window offers removing the bridge only, and says why', sp == ['🔗 إزالة الجسر'] and 'أزل الجسر أولاً' in note, [sp, note])
    ok('a single implant crown is not offered on a bridge abutment', not [x for x in opts if x.startswith('تاج على زرعة')], opts)
    shot(p, 'two-window'); close(p)
    before = R(db)
    p.evaluate("(function(){removeImplant(36);})()"); p.wait_for_timeout(500)
    ok('removing the implant is refused while the bridge is on it', R(db) == before and not p.query_selector('.sy-dialog') and any('زرعة السن 36 دعامة جسر — أزل الجسر أولاً ثم الزرعة' in x for x in toasts(p)), toasts(p))
    p.evaluate("(function(){delSession('SI');})()"); p.wait_for_timeout(500)
    ok('deleting the implant session is refused too', R(db) == before and len(db.t['ledger_sessions']) == 2 and not p.query_selector('.sy-dialog') and any('ثم احذف الزرعة' in x for x in toasts(p)), toasts(p))
    f = p.evaluate("(function(){var m=imfModel(); var f=(m.implants||[]).filter(function(x){return x.n===36;})[0]; return f?{crown:f.miles.crown, stage:f.stage}:null;})()")
    ok('the implant file counts the bridge as the restoration on the implant', f and re.match(r'^\d{4}-\d\d-\d\d$', f['crown'] or ''), f)
    click_tooth(p, 36); p.evaluate("Array.from(document.querySelectorAll('#toothModal button.topt')).find(x=>x.textContent.indexOf('إزالة الجسر')>=0).click()")
    dialog(p, True)
    for _ in range(3):
        if not p.query_selector('.sy-dialog'): break
        dialog(p, False)
    ok('removing the bridge leaves both implants and the gap exactly as before', R(db) == '34/WHOLE=implant:completed 35/WHOLE=extracted:completed ' + IMP36, R(db))
    ok('two: no page errors', not errs, errs); done(ctx)

def sc_mixed(b):
    db = mk_db(I(36) + X(35)); ctx, p, errs = open_card(b, db)
    click_tooth(p, 35); pick(p, 'prosthodontics', 'جسر'); p.evaluate("pickStatus('completed')"); c = chips(p)
    ok('implant with a natural tooth: the window warns before the cost is typed', c and 'يجمع الزرعة 36 مع السن الطبيعي 34' in c['mixed'] and c['imp'] == '36', c)
    shot(p, 'mixed-chips'); save(p)
    if not p.query_selector('.sy-dialog'): ok('saving asks about joining an implant and a tooth', False, toasts(p)); return
    t = dialog(p, False)
    ok('the question names both; cancel writes nothing', 'يجمع الزرعة 36 مع السن الطبيعي 34' in t and 'تسجّل الجسر كما هو؟' in t and R(db) == '35/WHOLE=extracted:completed ' + IMP36 and not db.t['ledger_sessions'], [t, R(db)])
    save(p); dialog(p, True); p.wait_for_timeout(500); r = R(db)
    ok('accepted: the tooth is a normal abutment, the implant keeps its row beside the retainer', '34/WHOLE=bridge:completed' in r and '35/PONTIC=bridge:completed' in r and '36/BRIDGE=bridge:completed' in r and IMP36 in r
       and unit(db, 34, 'WHOLE') == unit(db, 36, 'BRIDGE') and len(db.t['ledger_sessions']) == 1, r)
    sid = db.t['ledger_sessions'][0]['id']
    p.evaluate("(id)=>{delSession(id);}", sid); p.wait_for_timeout(600)
    for _ in range(5):
        if not p.query_selector('.sy-dialog'): break
        dialog(p, True)
    p.wait_for_timeout(700)
    ok('deleting the bridge session and its drawing takes the retainer off the implant and leaves the implant', R(db) == '35/WHOLE=extracted:completed ' + IMP36 and not db.t['ledger_sessions'], [R(db), toasts(p)])
    ok('mixed: no page errors', not errs, errs); done(ctx)

def sc_planned(b):
    db = mk_db(I(36, st='planned') + X(35), [sess('SI', 'زراعة', 'implant', '36', 'planned')]); ctx, p, errs = open_card(b, db)
    click_tooth(p, 35); pick(p, 'prosthodontics', 'جسر'); p.wait_for_timeout(200)
    st = p.evaluate("({cur: pendingTreatStatus, shown: Array.from(document.querySelectorAll('#toothStatusPicker .status-opt')).filter(x=>x.style.display!=='none').map(x=>x.getAttribute('data-status'))})")
    ok('bridge on a planned implant can only be planned', st['cur'] == 'planned' and 'completed' not in st['shown'] and any('زرعة السن 36 مخطّطة ولم توضع بعد — الجسر يُضاف «مخطّط» حتى توضع الزرعة' in x for x in toasts(p)), [st, toasts(p)])
    p.evaluate("pendingTreatStatus = 'completed'"); save(p)
    ok('… and a forced «completed» is refused with nothing written', not p.query_selector('.sy-dialog') and 'bridge' not in R(db) and any('أنجز الزرعة أولاً، أو أضف الجسر كعلاج «مخطّط»' in x for x in toasts(p)), [R(db), toasts(p)])
    p.evaluate("pickStatus('planned')"); save(p); dialog(p, True); p.wait_for_timeout(500)
    ok('planned bridge saved over the planned implant', '36/BRIDGE=bridge:planned' in R(db) and '36/WHOLE=implant:planned' in R(db) and '34/WHOLE=bridge:planned' in R(db), R(db))
    sid = [s for s in db.t['ledger_sessions'] if ',' in (s['tooth_num'] or '')][0]['id']
    p.evaluate("(id)=>{completeSessionFromProfile(id);}", sid); p.wait_for_timeout(700)
    ok('the bridge is not completed before its implant', not p.query_selector('.sy-dialog') and 'bridge:completed' not in R(db) and any('زرعة السن 36 مخطّطة ولم توضع بعد — أنجز الزرعة أولاً ثم الجسر' in x for x in toasts(p)), [R(db), toasts(p)])
    p.evaluate("(function(){completeSessionFromProfile('SI');})()"); p.wait_for_timeout(600)
    for _ in range(4):
        if not p.query_selector('.sy-dialog'): break
        dialog(p, True)
    p.wait_for_timeout(600)
    ok('completing the implant leaves the planned bridge on it', IMP36 in R(db) and '36/BRIDGE=bridge:planned' in R(db), R(db))
    p.evaluate("(id)=>{completeSessionFromProfile(id);}", sid); p.wait_for_timeout(600)
    for _ in range(4):
        if not p.query_selector('.sy-dialog'): break
        dialog(p, True)
    p.wait_for_timeout(900); r = R(db)
    ok('then the bridge completes on all three teeth and the implant row is untouched', '36/BRIDGE=bridge:completed' in r and '34/WHOLE=bridge:completed' in r and '35/PONTIC=bridge:completed' in r and IMP36 in r, r)
    ok('planned: no page errors', not errs, errs); done(ctx)

def sc_crowned(b):
    db = mk_db(I(36) + X(35), [sess('SC', 'تاج على زرعة', 'implant-crown', None, 'completed', '36', 'L')]); ctx, p, errs = open_card(b, db)
    click_tooth(p, 35); pick(p, 'prosthodontics', 'جسر'); p.evaluate("pickStatus('completed')"); c = chips(p)
    ok('an implant that carries a single crown: the window says it cannot carry the bridge', c and 'على زرعة السن 36 «تاج على زرعة» مسجَّل' in c['no'] and not c['unit'], c)
    shot(p, 'crowned'); save(p)
    ok('… and the save is refused with nothing written', R(db) == '35/WHOLE=extracted:completed ' + IMP36 and len(db.t['ledger_sessions']) == 1 and any('لا الاثنين' in x for x in toasts(p)), [R(db), toasts(p)])
    ok('crowned: no page errors', not errs, errs); done(ctx)

def cchips(p): return p.evaluate("""(function(){var r=document.getElementById('bridgeUnitRow'); if(!r||r.style.display==='none') return null;
  function bt(re){return Array.from(r.querySelectorAll('button')).filter(function(x){return re.test(x.getAttribute('onclick')||'');}).map(function(x){return x.textContent.trim();});}
  return {unit:Array.from(r.querySelectorAll('span')).map(x=>x.textContent.trim()).filter(x=>/^\\d\\d$/.test(x)).sort().join(), cant:Array.from(r.querySelectorAll('.bridge-chip-cant')).map(x=>x.textContent.trim()).sort().join(),
    plus:bt(/bridgeCantAdj\\('\\w+',1\\)/), minus:bt(/bridgeCantAdj\\('\\w+',-1\\)/), all:!!r.querySelector('.bridge-all-implants'), note:(r.querySelector('.bridge-cant-note')||{}).textContent||'', own:(r.querySelector('.bridge-cant-own')||{}).textContent||''};})()""")
def cant_click(p, tooth):
    p.evaluate("(t)=>Array.from(document.querySelectorAll('#bridgeUnitRow button')).find(function(x){return /bridgeCantAdj\\('\\w+',1\\)/.test(x.getAttribute('onclick')||'') && x.textContent.trim().slice(-2)===String(t);}).click()", tooth); p.wait_for_timeout(200)

def sc_full(b):
    IMPS = (16, 14, 12, 22, 24, 26); GONE = (18, 17, 15, 13, 11, 21, 23, 25, 27, 28)
    db = mk_db(I(*IMPS) + X(*GONE), [sess('SI%d' % n, 'زراعة', 'implant', str(n)) for n in IMPS]); ctx, p, errs = open_card(b, db)
    click_tooth(p, 15); pick(p, 'prosthodontics', 'جسر'); p.evaluate("pickStatus('completed')"); c = cchips(p)
    ok('edentulous arch on six implants: the base unit and the one-tap button', c and c['unit'] == '14,15,16' and c['all'] and c['plus'] == ['+ كابولي 17'], c)
    p.click('#bridgeUnitRow .bridge-all-implants'); p.wait_for_timeout(250); c = cchips(p)
    ok('one tap takes every implant of the arch', c and c['unit'] == '11,12,13,14,15,16,21,22,23,24,25,26' and not c['all'] and sorted(c['plus']) == ['+ كابولي 17', '+ كابولي 27'], c)
    cant_click(p, 17); cant_click(p, 27); c = cchips(p)
    ok('a cantilever at each end, said before the cost is typed', c and c['cant'] == '17,27' and 'الأسنان' in c['note'] and 'حملٌ زائد' not in c['note'] and sorted(c['plus']) == ['+ كابولي 18', '+ كابولي 28'] and len(c['minus']) == 2, c)
    shot(p, 'full-chips'); save(p)
    ok('a bridge on implants only saves with no question', not p.query_selector('.sy-dialog'), toasts(p))
    r = R(db); br = [x for x in db.t['teeth_status'] if x['treatment_key'] == 'bridge']
    ok('six retainers beside six untouched implant rows, eight pontics (two of them cantilevers), one unit, one session', len(br) == 14 and len(set(x['unit_id'] for x in br)) == 1 and all(x['unit_id'] for x in br)
       and sorted(x['tooth_num'] for x in br if x['surface'] == 'BRIDGE') == sorted(str(n) for n in IMPS) and sorted(x['tooth_num'] for x in br if x['surface'] == 'PONTIC') == ['11', '13', '15', '17', '21', '23', '25', '27']
       and r.count('WHOLE=implant:completed') == 6 and [len(s_['tooth_num'].split(',')) for s_ in db.t['ledger_sessions'] if ',' in (s_['tooth_num'] or '')] == [14], r)
    v = p.evaluate("({p17:isPonticTooth(17)&&isBridgeTooth(17), p27:isPonticTooth(27), e18:isBridgeTooth(18), draw:!!document.querySelector('.tooth-cell[data-tooth-cell=\"16\"] path.implant-retainer'), over:document.documentElement.scrollWidth<=innerWidth+1})")
    ok('the chart shows the cantilevers as pontics of the bridge', v['p17'] and v['p27'] and not v['e18'] and v['draw'] and v['over'], v)
    shot(p, 'full-chart')
    f = p.evaluate("(function(){var m=imfModel(); return (m.implants||[]).filter(function(x){return !!x.miles.crown;}).length;})()")
    ok('every implant file counts the bridge as its restoration', f == 6, f)
    # نافذةُ سنٍّ من جسرٍ مسجَّل لا تعرض «جسر» بقائمتها (تعرض خدماته وإزالته)؛ المسارُ نفسه يُستدعى مباشرةً — دفاعٌ لا يقصّ الجسر ولا يعيد حفظه من طرفه
    click_tooth(p, 15); p.evaluate("pickToothTreatment('bridge','جسر')"); p.wait_for_timeout(250); c = cchips(p)
    ok('reopening the bridge starts from its recorded extent, cantilevers included', c and c['unit'] == '11,12,13,14,15,16,17,21,22,23,24,25,26,27' and c['cant'] == '17,27', c); close(p)
    click_tooth(p, 17); sp = special(p); offered = p.evaluate("(function(){switchTxTab('prosthodontics'); return Array.from(document.querySelectorAll('#toothOptsContainer .topt')).some(function(x){return x.textContent.trim()==='جسر';});})()")
    ok('the window of a cantilever tooth offers the bridge services and removal, not a second bridge', not offered and '🔗 إزالة الجسر' in sp, [offered, sp])
    p.evaluate("pickToothTreatment('bridge','جسر')"); p.wait_for_timeout(250); c = cchips(p); before = R(db)
    ok('a cantilever tooth says where the bridge is edited, and offers removing it', c and 'السن 17 كابولي من جسر مسجَّل' in c['own'] and sp == ['🔗 إزالة الجسر'], [c, sp])
    p.evaluate("pickStatus('completed')"); save(p)
    ok('… and saving from it writes nothing', R(db) == before and any('السن 17 كابولي من جسر مسجَّل' in x for x in toasts(p)), toasts(p))
    p.evaluate("Array.from(document.querySelectorAll('#toothModal button.topt')).find(x=>x.textContent.indexOf('إزالة الجسر')>=0).click()"); dialog(p, True)
    for _ in range(3):
        if not p.query_selector('.sy-dialog'): break
        dialog(p, False)
    r = R(db)
    ok('removing the bridge takes all of it, cantilevers too, and leaves the six implants', 'bridge' not in r and r.count('WHOLE=implant:completed') == 6 and r.count('WHOLE=extracted:completed') == 10, r)
    ok('full: no page errors', not errs, errs); done(ctx)

def sc_status(b):
    # ج5 (29/12/2026): زرعةٌ مخطّطة دخلت الوحدة بالتمديد ⇒ الحالةُ «مخطّط» فوراً بسببها، وخروجُها يعيد عرض الباقي
    shown = lambda p: p.evaluate("({cur: pendingTreatStatus, shown: Array.from(document.querySelectorAll('#toothStatusPicker .status-opt')).filter(x=>x.style.display!=='none').map(x=>x.getAttribute('data-status'))})")
    WHY = 'زرعة السن 12 مخطّطة ولم توضع بعد — الجسر يُضاف «مخطّط» حتى توضع الزرعة'
    for how in ('all', 'step'):
        db = mk_db(X(15, 13, 11, 21) + I(16, 14) + I(12, st='planned')); ctx, p, errs = open_card(b, db)
        click_tooth(p, 15); pick(p, 'prosthodontics', 'جسر'); p.evaluate("pickStatus('completed')"); a = shown(p)
        if how == 'all': p.click('#bridgeUnitRow .bridge-all-implants')
        else: p.evaluate("Array.from(document.querySelectorAll('#bridgeUnitRow button')).find(function(x){return /bridgeExtraAdj\\('\\w+',1\\)/.test(x.getAttribute('onclick')||'') && /12/.test(x.textContent);}).click()")
        p.wait_for_timeout(250); s = shown(p)
        ok(how + ': a planned implant that joins the unit turns the status to planned at once, and says why', a['cur'] == 'completed' and s['cur'] == 'planned' and 'completed' not in s['shown'] and any(WHY in x for x in toasts(p)), [a, s, toasts(p)])
        p.evaluate("Array.from(document.querySelectorAll('#bridgeUnitRow button')).find(function(x){return /bridgeExtraAdj\\('\\w+',-1\\)/.test(x.getAttribute('onclick')||'');}).click()"); p.wait_for_timeout(250); s = shown(p)
        ok(how + ': when it leaves the unit the other statuses are offered again', 'completed' in s['shown'], s)
        ok('status: no page errors', not errs, errs); done(ctx)

def sc_cant(b):
    db = mk_db(X(24, 26, 27, 28)); ctx, p, errs = open_card(b, db)
    click_tooth(p, 24); pick(p, 'prosthodontics', 'جسر'); p.evaluate("pickStatus('completed')"); c = cchips(p)
    ok('natural abutments: a cantilever is offered only where a missing tooth follows the last abutment', c and c['unit'] == '23,24,25' and c['plus'] == ['+ كابولي 26'] and not c['all'] and not c['note'], c)
    cant_click(p, 26); c = cchips(p)
    look = p.evaluate("Array.from(document.querySelectorAll('#bridgeUnitRow span')).filter(function(x){return /^\\d\\d$/.test(x.textContent.trim());}).map(function(x){var g=getComputedStyle(x); return x.textContent.trim()+':'+g.borderTopStyle+':'+(parseFloat(g.borderTopWidth)>0);}).sort().join(' ')")
    ok('every tooth of the unit is a bordered chip: abutments solid, the gap and the cantilever dashed', look == '23:solid:true 24:dashed:true 25:solid:true 26:dashed:true', look)
    ok('the hanging tooth is marked and explained', c and c['cant'] == '26' and 'السن 26 كابولي — معلّق بلا دعامة بعده، وحمله على الدعامة الأخيرة' in c['note'] and c['plus'] == ['+ كابولي 27'], c)
    cant_click(p, 27); c = cchips(p)
    ok('two is the limit, and it is called an excessive load', c and c['cant'] == '26,27' and not c['plus'] and 'حملٌ زائد' in c['note'], c)
    shot(p, 'cant-chips')
    p.evaluate("Array.from(document.querySelectorAll('#bridgeUnitRow button')).find(function(x){return /bridgeCantAdj\\('\\w+',-1\\)/.test(x.getAttribute('onclick')||'');}).click()"); p.wait_for_timeout(200)
    save(p); r = R(db)
    ok('saved: two abutments, the gap and one cantilever in one unit; the tooth beyond is untouched', not p.query_selector('.sy-dialog') and '23/WHOLE=bridge:completed' in r and '25/WHOLE=bridge:completed' in r and '24/PONTIC=bridge:completed' in r
       and '26/PONTIC=bridge:completed' in r and '27/PONTIC' not in r and unit(db, 26, 'PONTIC') == unit(db, 23, 'WHOLE') and len(db.t['ledger_sessions']) == 1, r)
    ok('cant: no page errors', not errs, errs); done(ctx)
    db = mk_db(X(24, 26, 27, 28)); ctx, p, errs = open_card(b, db, 390, 844, 'dark', 'en')
    click_tooth(p, 24); pick(p, 'prosthodontics', 'Bridge'); p.evaluate("pickStatus('completed')"); cant_click(p, 26); c1 = cchips(p); cant_click(p, 27)
    ok('phone/dark/en: the add-cantilever button is in English', c1 and c1['plus'] == ['+ Cantilever 27'] and c1['minus'] == ['− Cantilever'], c1)
    v = p.evaluate("""(function(){var r=document.getElementById('bridgeUnitRow'), n=r.querySelector('.bridge-cant-note'); n.scrollIntoView({block:'center'});
      var box=document.querySelector('#toothModal .modal-box').getBoundingClientRect(), q=n.getBoundingClientRect(), bs=Array.from(r.querySelectorAll('button'));
      return {note:n.textContent.trim(), btn:bs.map(function(x){return x.textContent.trim();}), row:r.textContent, inside:q.left>=box.left-1&&q.right<=box.right+1&&bs.every(function(x){var g=x.getBoundingClientRect(); return g.left>=box.left-1&&g.right<=box.right+1;}), over:document.documentElement.scrollWidth<=innerWidth+1};})()""")
    ok('phone/dark/en: cantilever buttons and note inside the window, no Arabic', v and '− Cantilever' in v['btn'] and 'Teeth 26, 27 are cantilevers — they hang' in v['note'] and 'excessive load' in v['note'] and v['inside'] and v['over'] and not re.search('[\u0621-\u064a]', v['row']), v)
    shot(p, 'cant-phone-dark-en'); ok('cant (en): no page errors', not errs, errs); done(ctx)

def sc_batch(b):
    db = mk_db(I(34, 36, 46) + X(35, 45)); ctx, p, errs = open_card(b, db)
    p.evaluate("toggleBatchMode()"); p.wait_for_timeout(400); p.evaluate("batchPickTx('bridge')"); p.wait_for_timeout(300)
    for n in (35, 45):
        p.evaluate("(n)=>batchBridgeClick(n, getTreatment('bridge'))", n); p.wait_for_timeout(150)
    sel = p.evaluate("batchSel.map(function(e){return e.unit.slice().sort().join();}).sort()")
    ok('multi-select takes implants as abutments', sel == ['34,35,36', '44,45,46'], [sel, toasts(p)])
    p.evaluate("(function(){batchApply();})()"); p.wait_for_timeout(500); p.evaluate("pickStatus('completed')"); save(p)
    n = 0; t = ''
    while p.query_selector('.sy-dialog') and n < 4: t = dialog(p, True); n += 1; p.wait_for_timeout(700)
    r = R(db)
    ok('batch: one question, about the bridge that joins an implant and a tooth only', n == 1 and 'يجمع الزرعة 46 مع السن الطبيعي 44' in t and '36' not in t and 'تسجّل الجسر كما هو؟' in t, [n, t])
    ok('batch: both bridges saved, every implant row kept', len(db.t['ledger_sessions']) == 2 and '46/BRIDGE=bridge:completed' in r and '34/BRIDGE=bridge:completed' in r and '44/WHOLE=bridge:completed' in r
       and r.count('WHOLE=implant:completed') == 3, r)
    ok('batch: no page errors', not errs, errs); done(ctx)

def sc_appt(b):
    def run(with_implant):
        rows = X(35) + I(36, st='planned') + [ts(34, 'WHOLE', 'bridge', 'planned', 'B1'), ts(35, 'PONTIC', 'bridge', 'planned', 'B1'), ts(36, 'BRIDGE', 'bridge', 'planned', 'B1')]
        ss = [sess('SB', 'جسر', 'bridge', '34,35,36', 'planned', appt='A1')] + ([sess('SI', 'زراعة', 'implant', '36', 'planned', appt='A1')] if with_implant else [sess('SI', 'زراعة', 'implant', '36', 'planned')])
        db = mk_db(rows, ss)
        db.t['appointments'] = [{'id': 'A1', 'doctor_id': UID, 'patient_id': 'P1', 'patient_name': 'سامر خليل', 'date': TODAY, 'time': '10:00', 'duration': 30, 'status': 'confirmed',
            'is_planned': False, 'provider_id': None, 'type': 'علاج', 'notes': None, 'arrived_at': None, 'seated_at': None, 'dismissed_at': None, 'created_at': TODAY + 'T08:00:00Z'}]
        ctx = ctx_for(b, db); p = ctx.new_page(); p.set_default_timeout(15000); errs = []
        p.on('pageerror', lambda e: errs.append(str(e)[:300]))
        p.goto(BASE + 'appointments.html'); p.wait_for_timeout(2500); p.evaluate(WATCH)
        p.evaluate("(function(){completeApptWithProcedures('A1');})()"); p.wait_for_timeout(900)
        for _ in range(4):
            if db.t['appointments'][0]['status'] == 'completed' or not p.query_selector('.sy-dialog'): break
            dialog(p, True)
        p.wait_for_timeout(1500)
        return db, toasts(p), errs, ctx
    db, tt, errs, ctx = run(False)
    ok('appointments: the bridge is not completed while its implant is still a plan', 'bridge:completed' not in R(db) and db.t['appointments'][0]['status'] != 'completed'
       and any('زرعة السن 36 مخطّطة ولم توضع بعد — أنجز الزرعة أولاً ثم الجسر' in x for x in tt), [R(db), tt])
    ok('appt (blocked): no page errors', not errs, errs); done(ctx)
    db, tt, errs, ctx = run(True); r = R(db)
    ok('appointments: implant and bridge completed in the same visit', '36/BRIDGE=bridge:completed' in r and '34/WHOLE=bridge:completed' in r and IMP36 in r and all(s['status'] == 'completed' for s in db.t['ledger_sessions']), [r, tt])
    ok('appt (together): no page errors', not errs, errs); done(ctx)

def sc_looks(b, modes=(('desk', 'light', 'ar'), ('phone', 'dark', 'en'), ('phone', 'light', 'ar'), ('desk', 'dark', 'en'))):
    for dev, theme, lang in modes:
        rows = I(36, 46) + X(35, 45) + [ts(34, 'WHOLE', 'bridge', 'completed', 'B1'), ts(35, 'PONTIC', 'bridge', 'completed', 'B1'), ts(36, 'BRIDGE', 'bridge', 'completed', 'B1')]
        db = mk_db(rows); w, h = (1366, 768) if dev == 'desk' else (390, 844)
        ctx, p, errs = open_card(b, db, w, h, theme, lang); tag = '%s/%s/%s: ' % (dev, theme, lang)
        drawn = p.evaluate("!!document.querySelector('.tooth-cell[data-tooth-cell=\"36\"] path.implant-retainer') && document.documentElement.scrollWidth<=innerWidth+1")
        ok(tag + 'a recorded implant retainer is drawn and the page does not overflow', drawn)
        shot(p, 'looks-chart-%s-%s-%s' % (dev, theme, lang))
        click_tooth(p, 36)
        v = p.evaluate("""(function(){var bs=Array.from(document.querySelectorAll('#toothModal button.topt')).filter(function(x){return /إزالة الجسر|Remove the bridge|Remove bridge/.test(x.textContent);}), b=bs[0]; if(!b) return null;
          b.scrollIntoView({block:'center'}); var box=document.querySelector('#toothModal .modal-box').getBoundingClientRect(), r=b.getBoundingClientRect(), n=document.querySelector('#toothModal .implant-retainer-note'), nr=n.getBoundingClientRect();
          return {t:b.textContent.trim(), note:n.textContent.trim(), inside:r.left>=box.left-1&&r.right<=box.right+1&&r.width>40&&nr.left>=box.left-1&&nr.right<=box.right+1, over:document.documentElement.scrollWidth<=innerWidth+1,
            imp:Array.from(document.querySelectorAll('#toothModal button.topt')).some(function(x){return /إزالة الزراعة|Remove implant/.test(x.textContent);})};})()""")
        want = 'الزرعة دعامة جسر — لإزالة الزرعة أزل الجسر أولاً' if lang == 'ar' else 'The implant is a bridge abutment — to remove the implant, remove the bridge first'
        ok(tag + 'remove-bridge button and its note sit inside the window, in the page language, with no remove-implant button', v and v['note'] == want and v['inside'] and v['over'] and not v['imp'], v)
        shot(p, 'looks-window-%s-%s-%s' % (dev, theme, lang)); close(p)
        click_tooth(p, 45); pick(p, 'prosthodontics', 'جسر' if lang == 'ar' else 'Bridge'); p.evaluate("pickStatus('completed')"); p.wait_for_timeout(250)
        c = p.evaluate("""(function(){var r=document.getElementById('bridgeUnitRow'), m=r.querySelector('.bridge-mixed'), l=r.querySelector('.bridge-implant-legend'); if(!m||!l) return null; m.scrollIntoView({block:'center'});
          var box=document.querySelector('#toothModal .modal-box').getBoundingClientRect(), q=m.getBoundingClientRect(); return {m:m.textContent.trim(), l:l.textContent.trim(), inside:q.left>=box.left-1&&q.right<=box.right+1&&q.width>60};})()""")
        wm = 'يجمع الزرعة 46 مع السن الطبيعي 44' if lang == 'ar' else 'The bridge joins implant 46 with natural tooth 44'
        ok(tag + 'the mixing warning and the implant legend show inside the window in the page language', c and wm in c['m'] and c['inside'] and (lang == 'ar' or not re.search('[\u0621-\u064a]', c['m'] + c['l'])), c)
        shot(p, 'looks-warn-%s-%s-%s' % (dev, theme, lang)); save(p)
        if not p.query_selector('.sy-dialog'): ok(tag + 'the save asks', False, toasts(p)); done(ctx); continue
        shot(p, 'looks-ask-%s-%s-%s' % (dev, theme, lang)); t = dialog(p, True); p.wait_for_timeout(400)
        ok(tag + 'the question is in the page language and the bridge is saved', (wm in t) and (lang == 'ar' or not re.search('[\u0621-\u064a]', t)) and '46/BRIDGE=bridge:completed' in R(db), [t, R(db)])
        if lang == 'en':
            p.evaluate("(function(){removeImplant(46);})()"); p.wait_for_timeout(500); tx = p.inner_text('#syToast')
            ok(tag + 'the refusal toast carries no Arabic', 'bridge abutment' in tx and not re.search('[\u0621-\u064a]', tx), tx)
        ok(tag + 'no page errors', not errs, errs); done(ctx)

SCEN = {'two': sc_two, 'mixed': sc_mixed, 'planned': sc_planned, 'crowned': sc_crowned, 'batch': sc_batch, 'appt': sc_appt, 'full': sc_full, 'cant': sc_cant, 'status': sc_status, 'looks': sc_looks}
MUTANTS = [
  ('الزرعةُ تحجب الجسر', 'two', 'pp-dental.js', "if (withImplants && !implantRetainerWhy(arch[i])) leftAbut = arch[i]; ", ""),
  ('صفُّ الزرعة يُدهس', 'two', 'pp-dental.js', "      if (isAbut && isImplant(unit[u])) {", "      if (false) {"),
  ('الزرعةُ تُزال والجسرُ عليها', 'two', 'pp-dental.js', "  if (isImplantRetainer(num)) { showToast('🔗 زرعة السن '", "  if (false) { showToast('🔗 زرعة السن '"),
  ('جلسةُ الزرعة تُحذف والجسرُ عليها', 'two', 'patient-profile.html', "&& isImplantKey(sessionTreatmentKey(sess)) && isImplantRetainer(sess.tooth_num)", "&& false"),
  ('التاجُ المفرد يُعرض على دعامة جسر', 'two', 'pp-implant-svc.js', "  if (kind === 'crown' && imp && typeof isImplantRetainer === 'function' && isImplantRetainer(n)) return", "  if (false) return"),
  ('الزرعةُ لا تُرسم بمثبِّت الجسر', 'two', 'pp-dental.js', "  if (isBridgeKey(_sm[IMPLANT_RETAINER_SURFACE])) {\n    var _bs", "  if (false) {\n    var _bs"),
  ('التلميحُ لا يذكر الجسر', 'two', 'pp-dental.js', "  if (_icr && _icr.bridge) {\n    var _rbT", "  if (false) {\n    var _rbT"),
  ('زرُّ إزالة الجسر غائب', 'two', 'pp-dental.js', "  if (isAlreadyImplant && isImplantRetainer(n)) _special = ", "  if (false) _special = "),
  ('ملفُّ الزرع لا يرى الجسر', 'two', 'pp-implant-file.js', "    retainer: imfRetainerSession,\n", ""),
  ('الحفظُ بلا تنبيه الجمع', 'mixed', 'pp-dental.js', "    var _mixN = (window.__batchMode === true || window.__examMode === true) ? '' : bridgeMixedNote(unit);", "    var _mixN = '';"),
  ('التنبيهُ غائب عن النافذة', 'mixed', 'pp-dental.js', "      + (_mixT ? '<div class=\"bridge-mixed\"", "      + (false ? '<div class=\"bridge-mixed\""),
  ('جسرٌ منجز فوق زرعةٍ مخطّطة', 'planned', 'pp-dental.js', "  var _pi = (k === 'الجسر') ? plannedImplantsIn(_tt) : [];", "  var _pi = [];"),
  ('الجسرُ يُنجز قبل زرعته', 'planned', 'pp-dental.js', "  var _pi = (k === 'الجسر' && _st.length > 1) ? plannedImplantsIn(", "  var _pi = false ? plannedImplantsIn("),
  ('سببُ «مخطّط» قلعٌ لا زرعة', 'planned', 'pp-dental.js', "    showToast(_piT.length ? '🦴 ' + plannedImplantsPhrase(_piT)", "    showToast(false ? '🦴 ' + plannedImplantsPhrase(_piT)"),
  ('تاجٌ وجسر على زرعةٍ واحدة', 'crowned', 'pp-dental.js', "  if (c) return 'على زرعة السن '", "  if (false) return 'على زرعة السن '"),
  ('سببُ الرفض غائب عن النافذة', 'crowned', 'pp-dental.js', "    if (_ibw) {\n      row.innerHTML", "    if (false) {\n      row.innerHTML"),
  ('الدفعةُ ترفض الزرعة', 'batch', 'pp-modules.js', "    else if (!_imp && !isEligibleAbutment(n)) return", "    else if (!isEligibleAbutment(n)) return"),
  ('الدفعةُ بلا تنبيه', 'batch', 'pp-dental.js', "      var _bMix = _bSel.map(", "      var _bMix = []; _bSel.map("),
  ('الموعدُ يُنجز الجسر قبل زرعته', 'appt', 'appointments.html', "  var _biWhy = await apptBridgeImplantBlock(plannedOnes); if (_biWhy) { showToast(_biWhy); return false; }", ""),
  ('الموعدُ يرفض وزرعتُه بالدفعة', 'appt', 'appointments.html', "      return !list.some(function (x) { return String(x.tooth_num || '') === tn && apptIsImplantKey(x.treatment_key); });\n    });\n    if (late.length)", "      return true;\n    });\n    if (late.length)"),
  ('«كل الزرعات» غائب', 'full', 'pp-dental.js', "function nextIsImp(nx) { return !!nx && isImplant(nx[nx.length - 1]); }", "function nextIsImp(nx) { return false; }"),
  ('«كل الزرعات» يقف عند أول زرعة', 'full', 'pp-dental.js', "  for (var guard = 0; guard < 32; guard++) {\n    var r = resolveBridgeUnit(currentTooth); if (!r) break;", "  for (var guard = 0; guard < 1; guard++) {\n    var r = resolveBridgeUnit(currentTooth); if (!r) break;"),
  ('الكابولي المسجَّل يُقصّ عند الفتح', 'full', 'pp-dental.js', "  pendingBridgeCant = bridgeCantOf(n, pendingBridgeExtra);", "  pendingBridgeCant = { mesial: 0, distal: 0 };"),
  ('السنُّ الكابولي لا يقول شيئاً', 'full', 'pp-dental.js', "    if (isPonticTooth(currentTooth) && isBridgeTooth(currentTooth)) {\n      row.innerHTML = '<div class=\"bridge-cant-own\"", "    if (false) {\n      row.innerHTML = '<div class=\"bridge-cant-own\""),
  ('الحالةُ لا تتبع الوحدة', 'status', 'pp-dental.js', "function bridgeUnitChanged() { renderBridgeUnitChips(); plannedExtStatusUi(); }", "function bridgeUnitChanged() { renderBridgeUnitChips(); }"),
  ('الكابولي لا يدخل الوحدة', 'cant', 'pp-dental.js', "var CL = cant(L.end, -1, pendingBridgeCant.mesial), CH = cant(H.end, +1, pendingBridgeCant.distal);", "var CL = cant(L.end, -1, 0), CH = cant(H.end, +1, 0);"),
  ('تنبيهُ الكابولي غائب', 'cant', 'pp-dental.js', "var _cantNote = _cantT ? ", "var _cantNote = false ? "),
  ('الكابولي بلا حدّ', 'cant', 'pp-dental.js', "next: (got.length < BRIDGE_CANT_MAX && free(i + dir)) ? arch[i + dir] : null", "next: free(i + dir) ? arch[i + dir] : null"),
  ('تنبيهُ الكابولي بلا ترجمة', 'cant', 'i18n-en.js', "معلّقة بلا دعامة بعدها، وحملها على الدعامة الأخيرة)(\\. سنّان", "معلّقة بلا دعامة xx)(\\. سنّان"),
  ('الشرائحُ بلا شكل', 'cant', 'pp-dental.js', "' style=\"display:inline-block;padding:3px 9px;", "' style=\"\"display:inline-block;padding:3px 9px;"),
  ('ملاحظةُ النافذة بلا ترجمة', 'looks', 'i18n-en.js', "    'الزرعة دعامة جسر — لإزالة الزرعة أزل الجسر أولاً': ", "    'x الزرعة دعامة جسر': "),
  ('تنبيهُ الجمع بلا ترجمة', 'looks', 'i18n-en.js', "    [new RegExp(PRE + MIX + '(\\\\.)?$'), function (m, e, a, b, dot) { return (e || '') + mix(a, b) + (dot || ''); }],", ""),
  ('السؤالُ بلا ترجمة', 'looks', 'i18n-en.js', "    'تسجّل الجسر كما هو؟': ", "    'x تسجّل الجسر': "),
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
        print(('✅' if not FAILS else '❌') + ' مثبت الزرعة دعامة جسر على الصفحات الحقيقية: ' + str(N[0] - len(FAILS)) + '/' + str(N[0]))
        sys.exit(0 if not FAILS else 1)
    if only: MUTANTS = [m for m in MUTANTS if m[1] in only]
    dead = [t for t, sc, f, a, r in MUTANTS if open(os.path.join(ROOT, f), encoding='utf-8').read().count(a) != 1]
    if dead:
        for t in dead: print('  ✗ طفرةٌ بلا مرساةٍ فريدة:', t)
        print('❌ مثبت الزرعة دعامة جسر: %d طفرة بلا مرساة' % len(dead)); sys.exit(1)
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
    print(('✅' if bit == len(MUTANTS) else '❌') + ' مثبت الزرعة دعامة جسر على الصفحات الحقيقية: %d/%d طفرات تعضّ' % (bit, len(MUTANTS)))
    sys.exit(0 if bit == len(MUTANTS) else 1)
