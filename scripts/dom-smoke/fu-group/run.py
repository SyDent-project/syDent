#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""M290 (21/12/2026) — زيارةٌ واحدة لعدّة علاجات من نافذة المتابعة، على بطاقة المريض الحقيقية بمتصفحٍ حقيقي فوق القاعدة الوهمية
(e2e/backend.py). طلبُ المالك: «المفروض يكون في تحديد عالجلسات لاعملن متابعة واحدة» — «لكل العلاجات يلي بتحتاج متابعة».
  group — «＋ متابعة» على أحد ستّة فينيرات ⇒ الخمسةُ الباقية محدّدة (نفسُ العلاج بنفس اليوم) والمعالجةُ اللبية قيد الإنجاز مقترحةٌ غيرُ
          محدّدة · الحفظ ⇒ نداءٌ واحد (session_followup_add_many) بالستّة · متابعةٌ لكلٍّ بالجدول · سؤالٌ واحد للزيارة القادمة
  looks — حاسوب/هاتف × فاتح/داكن × عربي/إنجليزي: الشرائحُ داخل النافذة والشاشة، قابلةٌ للنقر، وصفرُ نصٍّ عربي بالإنجليزية (عدا بيانات العيادة)
--self-test: كلُّ طفرةٍ (ملفٌ يُخدَّم معدَّلاً) يجب أن تُسقط سيناريوها."""
import os, sys, re, time
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'e2e'))
try:
    from playwright.sync_api import sync_playwright
except ImportError:
    print('⏭️  playwright غير مثبت — تخطّي مثبت المتابعة الجماعية'); sys.exit(0)
from backend import *
SELF = '--self-test' in sys.argv
PORT = 8958 + (1 if SELF else 0)
serve(PORT)
BASE = 'http://127.0.0.1:%d/' % PORT
FAILS, N, CTXS, MUT = [], [0], [], {}
SHOTS = os.environ.get('FUG_SHOTS')
class Bite(Exception): pass
def ok(tag, c, info=''):
    N[0] += 1
    if not c:
        FAILS.append(tag + (' — ' + str(info)[:300] if info != '' else ''))
        if SELF: raise Bite(tag)

TODAY = time.strftime('%Y-%m-%d')
AR_RE = re.compile('[؀-ۿ]')
CLINIC_DATA = ('فينير غير مباشر (مخبري)', 'معالجة لبية امامية', 'حشوة كومبوزت', 'سامر خليل', 'د. أيهم')
TEETH = ('11', '12', '13', '21', '22', '23')

def mk_db():
    db = base_db()
    for r in db.t['treatments']:
        for k in ('root_post', 'denture_svc', 'multi_visit', 'pulpotomy', 'resto_kind', 'material'): r.setdefault(k, None)
        r.setdefault('accepts_units', False)
    S = lambda sid, **kw: dict({'id': sid, 'doctor_id': UID, 'patient_id': 'P1', 'appointment_id': None, 'type': 'فينير غير مباشر (مخبري)', 'description': None, 'cost': 0, 'currency': 'SYP',
        'date': '2026-12-15', 'status': 'completed', 'tooth_num': None, 'surface': 'VENEER', 'quadrant': None, 'arch': None, 'provider_id': 'D0', 'notes': None, 'treatment_key': 'veneer',
        'parent_id': None, 'plan_option': None, 'followup_state': 'open', 'created_at': '2026-12-15T09:00:00Z'}, **kw)
    db.t['ledger_sessions'] = [S('V' + t, tooth_num=t, cost=100) for t in TEETH] + [
        S('R1', type='معالجة لبية امامية', treatment_key='root-canal', surface='R1', tooth_num='26', date='2026-12-10', created_at='2026-12-10T09:00:00Z', cost=50),
        S('F1', type='حشوة كومبوزت', treatment_key='custom_1781292854422', surface='O', tooth_num='36', followup_state=None, cost=20),   # حشوةٌ عادية: لا تُقترح
        S('VC', tooth_num='24', followup_state='closed', cost=100)]   # فينيرٌ مكتمل: لا يُقترح
    db.t['teeth_status'] = []
    db.t['appointments'] = []
    def add_many(a):   # مرآةُ M290: متابعةٌ لكلٍّ بالقواعد نفسها، كلُّها أو لا شيء
        ids = []
        for x in a.get('p_parents') or []:
            if x and x not in ids: ids.append(x)
        rows = db.rows('ledger_sessions'); out = []; st = {}
        if not ids or len(ids) > 32: return {'__error__': 'followup_group_invalid'}
        for i in ids:
            b = next((x for x in rows if x['id'] == i), None)
            if not b or b.get('parent_id') or b.get('status') != 'completed': return {'__error__': 'followup_base_invalid'}
        for i in ids:
            b = next(x for x in rows if x['id'] == i)
            c = dict(b); c.update({'id': 'K' + i, 'parent_id': i, 'type': 'متابعة — ' + b['type'], 'description': a.get('p_step'), 'notes': a.get('p_notes'), 'cost': 0, 'date': a.get('p_date'),
                                   'tooth_num': None, 'surface': None, 'treatment_key': None, 'followup_state': None, 'provider_id': a.get('p_provider') or b.get('provider_id')})
            rows.append(c); out.append(c); b['followup_state'] = 'closed' if a.get('p_close') else 'open'; st[i] = b['followup_state']
        return {'sessions': out, 'states': st, 'dropped': 0}
    db.rpc['session_followup_add_many'] = add_many
    db.rpc['realloc_patient_splits'] = []
    return db

def open_card(b, db, w=1366, h=900, theme='light', lang='ar'):
    ctx, p, errs = page(b, db, 'patient-profile.html?id=P1', w, h, theme, lang)
    p.wait_for_function("typeof fuOpen === 'function' && typeof sessions !== 'undefined' && sessions.length >= 9 && !!document.querySelector('[data-test=\"pp-session-followup\"]')", timeout=30000)
    p.wait_for_timeout(500)
    return ctx, p, errs

def open_fu(p):
    p.evaluate("(function(){ if (typeof switchTab === 'function') try { switchTab('sessions'); } catch(e){} })()")
    p.wait_for_timeout(300)
    btn = p.locator('[data-test="pp-session-followup"][onclick*="V12"]')
    btn.scroll_into_view_if_needed(); btn.click()
    p.wait_for_selector('#fuModal.open #fuGroup .fu-gchip', timeout=10000); p.wait_for_timeout(500)

STATE_JS = """()=>{var m=document.querySelector('#fuModal .modal-box'), g=document.getElementById('fuGroup'); if(!m||!g) return null;
  var mr=m.getBoundingClientRect(), vw=innerWidth;
  var chips=Array.from(g.querySelectorAll('.fu-gchip')).map(function(b){var x=b.getBoundingClientRect();return {id:b.getAttribute('data-id'),on:b.classList.contains('on'),t:b.textContent.trim(),
    inside:x.left>=mr.left-1&&x.right<=mr.right+1&&x.left>=-1&&x.right<=vw+1, h:x.height};});
  return {chips:chips, head:(g.querySelector('.fu-group-head')||{}).textContent||'', modal:m.innerText, modalInside:mr.left>=-1&&mr.right<=vw+1,
    steps:Array.from(document.querySelectorAll('#fuSteps .fu-step')).map(function(b){return b.getAttribute('data-step');}), sw:document.documentElement.scrollWidth<=vw+1};}"""

def sc_group(b):
    db = mk_db(); ctx, p, errs = open_card(b, db)
    open_fu(p); s = p.evaluate(STATE_JS)
    on = [c['id'] for c in s['chips'] if c['on']]; off = [c['id'] for c in s['chips'] if not c['on']]
    ok('group: the five other veneers are selected', sorted(on) == sorted(['V' + t for t in TEETH if t != '12']), s['chips'])
    ok('group: the root canal in progress is offered, unselected', off == ['R1'], s['chips'])
    ok('group: the head counts six treatments', 'المتابعة لـ 6 علاجات' in s['head'], s['head'])
    ok('group: the veneer steps', s['steps'][:4] == ['طبعة', 'تجربة', 'تعديل الإطباق', 'إلصاق نهائي'], s['steps'])
    p.click('#fuSteps .fu-step[data-step="تجربة"]'); p.wait_for_timeout(150)
    p.click('#fuSaveBtn'); p.wait_for_timeout(1500)
    calls = [a for n, a in db.rpc_calls if n.startswith('session_followup_add')]
    ok('group: one call for the six', len(calls) == 1 and [n for n, _ in db.rpc_calls if n.startswith('session_followup_add')] == ['session_followup_add_many']
       and calls[0]['p_parents'][0] == 'V12' and sorted(calls[0]['p_parents']) == sorted('V' + t for t in TEETH) and calls[0]['p_step'] == 'تجربة', calls)
    kids = [r for r in db.rows('ledger_sessions') if r.get('parent_id')]
    ok('group: six free follow-ups, one per veneer', len(kids) == 6 and all(k['cost'] == 0 for k in kids), len(kids))
    dlg = p.evaluate("(function(){var d=document.querySelector('.sy-dialog'); return d ? d.innerText : '';})()")
    ok('group: ONE question to book their next visit together', 'لم يكتمل بعد 6 من العلاجات' in dlg, dlg[:200])
    p.evaluate("(function(){var d=document.querySelector('.sy-dialog .btn-sy-cancel'); if (d) d.click();})()"); p.wait_for_timeout(400)
    shown = p.evaluate("Array.from(document.querySelectorAll('#sessionsContent tr.fu-row')).filter(function(r){return !r.classList.contains('fu-hidden');}).length")
    ok('group: the six follow-ups show under their treatments', shown == 6, shown)
    ok('group: no page errors', not errs, errs)
    ctx.close()

def sc_looks(b):
    for w, h, theme, lang in ((1366, 900, 'light', 'ar'), (390, 844, 'dark', 'ar'), (1366, 900, 'dark', 'en'), (390, 844, 'light', 'en'), (1366, 900, 'light', 'en'), (390, 844, 'dark', 'en')):
        T = 'looks[%d %s %s]' % (w, theme, lang)
        db = mk_db(); ctx, p, errs = open_card(b, db, w, h, theme, lang)
        open_fu(p); s = p.evaluate(STATE_JS)
        ok(T + ': chips inside the window and the screen, tappable', s and all(c['inside'] and c['h'] >= 30 for c in s['chips']) and s['modalInside'], s and s['chips'][:2])
        ok(T + ': nothing wider than the screen', s and s['sw'], s and s['sw'])
        if lang == 'en':
            left = s['modal']
            for d in CLINIC_DATA: left = left.replace(d, '')
            ok(T + ': no Arabic left in the window (clinic data aside)', not AR_RE.search(left), [l for l in left.split('\n') if AR_RE.search(l)][:4])
            ok(T + ': the group head in English', 'The same visit for other treatments' in s['head'] and 'Follow-up for 6 treatments' in s['head'], s['head'])
        p.click('#fuGroup .fu-gchip[data-id="R1"]'); p.wait_for_timeout(200); s2 = p.evaluate(STATE_JS)
        ok(T + ': tapping a chip selects it and adds its steps', any(c['id'] == 'R1' and c['on'] for c in s2['chips']) and 'غسل أقنية' in s2['steps'], s2['steps'])
        if SHOTS: p.screenshot(path=os.path.join(SHOTS, 'fug-%d-%s-%s.png' % (w, theme, lang)))
        ok(T + ': no page errors', not errs, errs)
        ctx.close()

SCEN = {'group': sc_group, 'looks': sc_looks}
MUTANTS = [
  ('الرفقةُ غيرُ محدّدة', 'group', 'pp-followup.js', "groupIds.filter(function (id) { return id && id !== base.id; }) : fuGroupDefault(base, null, mode === 'plan' ? 'plan' : 'done');", "groupIds.filter(function (id) { return id && id !== base.id; }) : [];"),
  ('علاجٌ لا يحتاج متابعة يُقترح', 'group', 'pp-followup.js', "  return st === 'open' || (!st && fuMultiVisit(fuTreatmentOf(s)));", "  return true;"),
  ('حفظٌ فرديّ', 'group', 'pp-followup.js', "  var bases = fuGroupBases(), many = bases.length > 1;   /* M290: زيارةٌ واحدة لعدّة علاجات */", "  var bases = [base], many = false;"),
  ('بلا سؤالٍ جماعي', 'group', 'pp-followup.js', "    if (!last) setTimeout(function () { fuAskNextGroup(bases.map(function (b) { return b.id; })); }, 0);", ""),
  ('الشرائحُ تخرج من النافذة', 'looks', 'patient-profile.css', ".fu-gchips{display:flex;flex-wrap:wrap;", ".fu-gchips{display:flex;flex-wrap:wrap;width:640px;"),
  ('العنوانُ عربيٌّ بالإنجليزية', 'looks', 'i18n-en.js', "    '🔗 نفس الزيارة لعلاجات أخرى': '🔗 The same visit for other treatments',\n", ""),
  ('النقرُ لا يحدّد', 'looks', 'pp-followup.js', "  else _fuGroupSel.push(id);", ""),
]

def page(b, db, url, w, h, theme, lang):
    ctx = context(b, db, w, h, theme, lang); CTXS.append(ctx)
    def serve_mut(rt):
        name = rt.request.url.split('?')[0].split('/')[-1]
        if name in MUT:
            s = open(os.path.join(ROOT, name), encoding='utf-8').read(); a, r = MUT[name]
            if a not in s: raise RuntimeError('طفرةٌ بلا مرساة: ' + name)
            ct = 'text/html; charset=utf-8' if name.endswith('.html') else ('text/css; charset=utf-8' if name.endswith('.css') else 'application/javascript; charset=utf-8')
            return rt.fulfill(status=200, content_type=ct, body=s.replace(a, r))
        return rt.fallback()
    ctx.route('http://127.0.0.1:%d/**' % PORT, serve_mut)
    p = ctx.new_page(); p.set_default_timeout(20000); errs = []
    p.on('pageerror', lambda e: errs.append(str(e)[:300]))
    p.goto(BASE + url, wait_until='domcontentloaded')
    return ctx, p, errs


def main():
    with sync_playwright() as pw:
        b = pw.chromium.launch()
        if not SELF:
            only = [a for a in sys.argv[1:] if a in SCEN]
            for k, fn in SCEN.items():
                if only and k not in only: continue
                try: fn(b)
                except Exception as e: FAILS.append(k + ': ' + str(e)[:300])
            b.close()
            if FAILS:
                for f in FAILS: print('❌ ' + f)
                sys.exit(1)
            print('dom-smoke/fu-group ✅ %d توكيداً على الصفحات الحقيقية' % N[0]); return
        bit = 0
        for why, scen, f, a, r in MUTANTS:
            MUT.clear(); MUT[f] = (a, r); FAILS.clear()
            try: SCEN[scen](b)
            except Bite: bit += 1; continue
            except Exception as e:
                if 'بلا مرساة' in str(e): print('❌ طفرةٌ بلا مرساة: ' + why); sys.exit(1)
                bit += 1; continue
            finally:
                for c in CTXS:
                    try: c.close()
                    except Exception: pass
                CTXS.clear()
            print('❌ الطفرة لم تُكشف: ' + why)
        b.close()
        if bit != len(MUTANTS): sys.exit(1)
        print('dom-smoke/fu-group ✅ %d/%d طفرة' % (bit, len(MUTANTS)))

main()
