#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""M292 (22/12/2026) — محرّرُ قائمة خطوات المتابعة على بطاقة المريض الحقيقية بمتصفحٍ حقيقي فوق القاعدة الوهمية (e2e/backend.py).
طلبُ المالك: «الجلسات المسجلة لكل العلاجات … يجب ان يستطيع الطبيب يضيف او يعدل او يحذف».
  edit  — تغييرُ اسم · حذف · إضافة · «نهائية» · ترتيب ⇒ نداءٌ واحد (followup_steps_save) لهذا العلاج · الشرائحُ تتبع · الحفظُ والمحرّرُ مفتوح
          يُرفض · «أضف للقائمة» لخطوةٍ كُتبت باليد · التصنيفُ كلّه · استعادةُ الافتراضي · السكرتيرةُ بلا زرّ تعديل
  demo  — البطاقة التجريبية: التعديلُ بالذاكرة ولا يصل القاعدة شيء
  looks — حاسوب/هاتف × فاتح/داكن × عربي/إنجليزي: الصفوفُ وأزرارُها داخل النافذة والشاشة، وصفرُ نصٍّ عربي بالإنجليزية (عدا بيانات العيادة)
--self-test: كلُّ طفرةٍ (ملفٌ يُخدَّم معدَّلاً) يجب أن تُسقط سيناريوها."""
import os, sys, re, time, json
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'e2e'))
try:
    from playwright.sync_api import sync_playwright
except ImportError:
    print('⏭️  playwright غير مثبت — تخطّي مثبت قائمة الخطوات'); sys.exit(0)
from backend import *
SELF = '--self-test' in sys.argv
PORT = 8964 + (1 if SELF else 0)
serve(PORT)
BASE = 'http://127.0.0.1:%d/' % PORT
FAILS, N, CTXS, MUT = [], [0], [], {}
SHOTS = os.environ.get('FUS_SHOTS')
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
    def steps_save(a):   # مرآةُ M292
        cs = db.rows('clinic_settings')[0]; d = json.loads(json.dumps(cs.get('followup_steps') or {})); s = {'treatment': 't', 'category': 'c'}[a['p_scope']]
        for k in 'tca': d.setdefault(k, {})
        if a.get('p_list') is None: d[s].pop(a['p_key'], None)
        else: d[s][a['p_key']] = a['p_list']
        if s == 'c' and a.get('p_treatment'): d['t'].pop(a['p_treatment'], None)
        d['a'].update(a.get('p_aliases') or {}); cs['followup_steps'] = d
        return d
    db.rpc['followup_steps_save'] = steps_save
    db.t['clinic_settings'][0].setdefault('followup_steps', None)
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


ED_JS = """()=>{var m=document.querySelector('#fuModal .modal-box').getBoundingClientRect(), ed=document.getElementById('fuStepEditor'), vw=innerWidth;
  var bad=[]; ed.querySelectorAll('button,input,select,.fse-row').forEach(function(e){var r=e.getBoundingClientRect(); if(!r.width) return; if(r.left<m.left-1||r.right>m.right+1||r.left<-1||r.right>vw+1) bad.push(e.className);
    if(e.tagName!=='DIV'&&r.height<30) bad.push('small '+e.className);});
  return {open:ed.style.display!=='none', names:Array.from(ed.querySelectorAll('.fse-name')).map(function(e){return e.value;}), fin:Array.from(ed.querySelectorAll('.fse-fin')).map(function(e){return e.classList.contains('on');}),
    on:(ed.querySelector('.fse-sc.on')||{}).innerText||'', bad:bad, text:ed.innerText, minName:Math.min.apply(null,Array.from(ed.querySelectorAll('.fse-name')).map(function(e){return e.getBoundingClientRect().width;})), sw:document.documentElement.scrollWidth<=vw+1};}"""
CHIPS = "Array.from(document.querySelectorAll('#fuSteps .fu-step')).map(function(b){return b.getAttribute('data-step');})"
def saves(db): return [a for n, a in db.rpc_calls if n == 'followup_steps_save']
def toast(p): return p.evaluate("(document.getElementById('syToast')||document.querySelector('.toast, #toast')||{}).textContent||''")
P = ['طبعة', 'تجربة', 'تعديل الإطباق', 'إلصاق نهائي', 'إعادة إلصاق']

def sc_edit(b):
    db = mk_db(); ctx, p, errs = open_card(b, db); open_fu(p)
    ok('edit: the edit button shows for the owner', p.is_visible('#fuStepEdit'))
    p.click('#fuStepEdit'); p.wait_for_timeout(200); s = p.evaluate(ED_JS)
    ok('edit: the editor lists the ready steps with their final marks', s['open'] and s['names'] == P and s['fin'] == [False, False, False, True, True], s)
    ok('edit: this treatment only, by default', 'لهذا العلاج فقط' in s['on'] and 'فينير غير مباشر' in s['on'], s['on'])
    ok('edit: the chips and the text box give way to the editor', not p.is_visible('#fuSteps') and not p.is_visible('#fuStep'))
    p.click('#fuSaveBtn'); p.wait_for_timeout(300)
    ok('edit: the visit is not saved while the list is being edited', not [n for n, _ in db.rpc_calls if n.startswith('session_followup')] and 'احفظ قائمة الخطوات' in toast(p), toast(p))
    p.fill('.fse-name[data-i="3"]', 'لصق نهائي'); p.click('.fse-row:nth-child(3) .fse-del'); p.wait_for_timeout(100)
    p.click('.fse-add'); p.wait_for_timeout(100)
    ok('edit: a new row takes the focus', p.evaluate("document.activeElement.getAttribute('data-i')") == '4')
    p.keyboard.type('تنظيف وتلميع'); p.click('.fse-row:nth-child(5) .fse-fin'); p.wait_for_timeout(100)
    p.click('.fse-row:nth-child(5) .fse-mv >> nth=0'); p.wait_for_timeout(100)
    s = p.evaluate(ED_JS)
    ok('edit: what was typed survives delete, add, final and move', s['names'] == ['طبعة', 'تجربة', 'لصق نهائي', 'تنظيف وتلميع', 'إعادة إلصاق'] and s['fin'] == [False, False, True, True, True], s)
    p.click('#fseSaveBtn'); p.wait_for_timeout(700); c = saves(db)
    ok('edit: one call for this treatment', len(c) == 1 and c[0]['p_scope'] == 'treatment' and c[0]['p_key'] == 'veneer' and c[0]['p_aliases'] == {'لصق نهائي': 'إلصاق نهائي'}
       and c[0]['p_list'] == [{'n': 'طبعة', 'f': False}, {'n': 'تجربة', 'f': False}, {'n': 'لصق نهائي', 'f': True, 'k': 'إلصاق نهائي'}, {'n': 'تنظيف وتلميع', 'f': True}, {'n': 'إعادة إلصاق', 'f': True}], c)
    ok('edit: the chips follow', p.evaluate(CHIPS) == ['طبعة', 'تجربة', 'لصق نهائي', 'تنظيف وتلميع', 'إعادة إلصاق'] and p.is_visible('#fuStep'), p.evaluate(CHIPS))
    ok('edit: no «add» offer without a new step', not p.is_visible('#fuStepAdd'))
    p.click('#fuSteps .fu-step[data-step="تجربة"]'); p.focus('#fuStep'); p.keyboard.press('End'); p.keyboard.type(' · قياس اللون'); p.wait_for_timeout(150)
    ok('edit: a step typed by hand is offered for the list', p.is_visible('#fuStepAdd') and 'قياس اللون' in p.inner_text('#fuStepAdd') and 'تجربة' not in p.inner_text('#fuStepAdd'))
    p.click('#fuStepAdd'); p.wait_for_timeout(600); c = saves(db)
    ok('edit: … and added at the end, the text kept', len(c) == 2 and c[1]['p_scope'] == 'treatment' and c[1]['p_list'][-1] == {'n': 'قياس اللون', 'f': False} and len(c[1]['p_list']) == 6
       and p.evaluate(CHIPS)[-1] == 'قياس اللون' and not p.is_visible('#fuStepAdd') and p.input_value('#fuStep') == 'تجربة · قياس اللون', c[1:])
    p.click('#fuSaveBtn'); p.wait_for_timeout(1200)
    v = [a for n, a in db.rpc_calls if n == 'session_followup_add_many']
    ok('edit: the visit is saved with it', len(v) == 1 and v[0]['p_step'] == 'تجربة · قياس اللون', v)
    p.evaluate("(function(){var d=document.querySelector('.sy-dialog .btn-sy-cancel'); if (d) d.click();})()"); p.wait_for_timeout(300)
    # المعالجةُ اللبية بقيت على قائمتها · ثم التصنيفُ كلّه
    p.evaluate("fuOpen('R1','done',[])"); p.wait_for_timeout(500)
    ok('edit: another treatment keeps its own list', p.evaluate(CHIPS) == ['غسل أقنية', 'ضماد دوائي', 'تحضير أقنية', 'حشو أقنية', 'ترميم نهائي'], p.evaluate(CHIPS))
    p.click('#fuStepEdit'); p.wait_for_timeout(150); p.click('.fse-sc >> nth=1'); p.wait_for_timeout(100)
    p.click('.fse-row:nth-child(1) .fse-del'); p.click('#fseSaveBtn'); p.wait_for_timeout(600); c = saves(db)[-1]
    ok('edit: the whole category', c['p_scope'] == 'category' and c['p_key'] == 'endodontics' and c['p_treatment'] == 'root-canal' and len(c['p_list']) == 4 and p.evaluate(CHIPS)[0] == 'ضماد دوائي', c)
    p.click('#fuStepEdit'); p.wait_for_timeout(150)
    ok('edit: no restore for the treatment while the category list is the edited one', p.locator('.fse-restore').count() == 0)
    p.click('.fse-sc >> nth=1'); p.wait_for_timeout(100); p.click('.fse-restore'); p.wait_for_timeout(300)
    p.click('.sy-dialog .btn-sy-ok, .sy-dialog button:has-text("استعادة")'); p.wait_for_timeout(700); c = saves(db)[-1]
    ok('edit: restore brings the ready list back', c['p_scope'] == 'category' and c['p_list'] is None and len(p.evaluate(CHIPS)) == 5, c)
    ok('edit: no page errors', not errs, errs)
    p.evaluate("window.SyDentLock = Object.assign({}, window.SyDentLock, {getRole:function(){return 'secretary';}}); fuOpen('V12','done')"); p.wait_for_timeout(400)
    p.fill('#fuStep', 'خطوة أخرى'); p.wait_for_timeout(100)
    ok('edit: the secretary picks from the list but cannot edit it', not p.is_visible('#fuStepEdit') and not p.is_visible('#fuStepAdd') and len(p.evaluate(CHIPS)) == 6, p.evaluate(CHIPS))
    ctx.close()

def sc_demo(b):
    db = mk_db(); ctx, p, errs = page(b, db, 'patient-profile.html?id=demo', 1366, 900, 'light', 'ar')
    p.wait_for_function("typeof fuOpen === 'function' && typeof sessions !== 'undefined' && sessions.some(function(s){return s.status==='completed';}) && typeof TREATMENTS !== 'undefined' && TREATMENTS.length > 5", timeout=30000); p.wait_for_timeout(500)
    p.evaluate("fuOpen(sessions.filter(function(s){return fuCanFollow(s);})[0].id)"); p.wait_for_timeout(400)
    n = len(p.evaluate(CHIPS)); p.click('#fuStepEdit'); p.wait_for_timeout(150); p.click('.fse-row:nth-child(1) .fse-del'); p.click('#fseSaveBtn'); p.wait_for_timeout(500)
    ok('demo: the list is edited in the card', len(p.evaluate(CHIPS)) == n - 1, (n, p.evaluate(CHIPS), toast(p)))
    p.evaluate("closeModal('fuModal'); fuOpen(sessions.filter(function(s){return fuCanFollow(s);})[0].id)"); p.wait_for_timeout(500)
    ok('demo: … and stays edited on reopening', len(p.evaluate(CHIPS)) == n - 1, p.evaluate(CHIPS))
    ok('demo: nothing reached the database', not saves(db) and not any(t == 'clinic_settings' for (t, _m, _b, _q) in db.writes))
    ok('demo: no page errors', not errs, errs); ctx.close()

def sc_looks(b):
    for w, h, theme, lang in ((1366, 900, 'light', 'ar'), (390, 844, 'light', 'ar'), (390, 844, 'dark', 'ar'), (1366, 900, 'dark', 'en'), (390, 844, 'light', 'en'), (360, 740, 'dark', 'en')):
        T = 'looks[%d %s %s]' % (w, theme, lang)
        db = mk_db(); ctx, p, errs = open_card(b, db, w, h, theme, lang); open_fu(p)
        p.click('#fuGroup .fu-gchip[data-id="R1"]'); p.wait_for_timeout(200)
        if SHOTS: p.locator('#fuStepGroup').scroll_into_view_if_needed(); p.screenshot(path=os.path.join(SHOTS, 'fus-chips-%d-%s-%s.png' % (w, theme, lang)))
        p.click('#fuStepEdit'); p.wait_for_timeout(250); s = p.evaluate(ED_JS)
        ok(T + ': every control inside the window and tappable', not s['bad'] and s['sw'], s['bad'][:5])
        ok(T + ': room to read a step name', s['minName'] >= 100, s['minName'])
        ok(T + ': a visit of two treatments lets the doctor choose whose list', p.locator('.fse-target option').count() == 2)
        if lang == 'en':
            left = p.evaluate("(function(){var c=document.getElementById('fuStepEditor').cloneNode(true); c.querySelectorAll('[data-i18n-skip]').forEach(function(e){e.remove();}); return c.textContent + ' ' + Array.from(c.querySelectorAll('[title],[aria-label],[placeholder]')).map(function(e){return (e.title||'')+' '+(e.getAttribute('aria-label')||'')+' '+(e.placeholder||'');}).join(' ');})()")
            ok(T + ': no Arabic left in the editor (clinic data aside)', not AR_RE.search(left), re.findall('[؀-ۿ][؀-ۿ ]*', left)[:5])
        if SHOTS: p.screenshot(path=os.path.join(SHOTS, 'fus-edit-%d-%s-%s.png' % (w, theme, lang)))
        p.locator('#fseSaveBtn').scroll_into_view_if_needed(); p.wait_for_timeout(150)
        if SHOTS: p.screenshot(path=os.path.join(SHOTS, 'fus-foot-%d-%s-%s.png' % (w, theme, lang)))
        p.select_option('.fse-target', 'R1'); p.wait_for_timeout(200)
        ok(T + ': choosing the other treatment shows its list', p.evaluate(ED_JS)['names'][0] == 'غسل أقنية')
        ok(T + ': no page errors', not errs, errs); ctx.close()

SCEN = {'edit': sc_edit, 'demo': sc_demo, 'looks': sc_looks}
MUTANTS = [
  ('الحذفُ لا يحذف', 'edit', 'pp-followup.js', "_fsEd.rows.splice(i, 1);", ""),
  ('المكتوبُ يضيع عند إعادة الرسم', 'edit', 'pp-followup.js', "if (r) r.n = e.value; });", "});"),
  ('التعديلُ للتصنيف افتراضاً', 'edit', 'pp-followup.js', "scope: fuStepScope(base).key ? 't' : 'c'", "scope: 'c'"),
  ('الاسمُ المعدَّل يفقد أصلَه', 'edit', 'pp-followup.js', "if (k) { it.k = k; al[n] = k; }", ""),
  ('الزيارةُ تُحفظ والمحرّرُ مفتوح', 'edit', 'pp-followup.js', "  if (_fsEd) { showToast('⚠️ احفظ قائمة الخطوات", "  if (false) { showToast('⚠️ احفظ قائمة الخطوات"),
  ('السكرتيرةُ تعدّل القائمة', 'edit', 'pp-followup.js', "return r === 'owner' || r === 'doctor';", "return true;"),
  ('الشرائحُ الجاهزة دائماً', 'edit', 'pp-followup.js', "  if (own) return own;", ""),
  ('التجريبيةُ بلا مرآة', 'demo', 'patient-profile.html', "    if (name === 'followup_steps_save') return Promise.resolve(demoFollowupStepsRpc(args || {}));   /* M292 */\n", ""),
  ('التجريبيةُ تنسى التعديل', 'demo', 'pp-followup.js', "load(currentUser.id, !fsDemo())", "load(currentUser.id, true)"),
  ('الصفُّ يخرج من النافذة', 'looks', 'patient-profile.css', "input.fse-name{flex:1 1 0;width:auto;min-width:0;", "input.fse-name{flex:0 0 420px;width:420px;min-width:420px;"),
  ('المحرّرُ عربيٌّ بالإنجليزية', 'looks', 'i18n-en.js', "  'لكل التصنيف': 'The whole category',\n", ""),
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
            print('dom-smoke/fu-steps ✅ %d توكيداً على الصفحات الحقيقية' % N[0]); return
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
        print('dom-smoke/fu-steps ✅ %d/%d طفرة' % (bit, len(MUTANTS)))

main()
