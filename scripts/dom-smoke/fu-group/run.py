#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""M290 (21/12/2026) — زيارةٌ واحدة لعدّة علاجات من نافذة المتابعة، على بطاقة المريض الحقيقية بمتصفحٍ حقيقي فوق القاعدة الوهمية
(e2e/backend.py). طلبُ المالك: «المفروض يكون في تحديد عالجلسات لاعملن متابعة واحدة» — «لكل العلاجات يلي بتحتاج متابعة».
  group — «＋ متابعة» على أحد ستّة فينيرات ⇒ الخمسةُ الباقية محدّدة (نفسُ العلاج بنفس اليوم) والمعالجةُ اللبية قيد الإنجاز مقترحةٌ غيرُ
          محدّدة · الحفظ ⇒ نداءٌ واحد (session_followup_add_many) بالستّة · متابعةٌ لكلٍّ بالجدول · سؤالٌ واحد للزيارة القادمة
  demo  — البطاقة التجريبية (?id=demo): فينيرٌ على ٢٢·٢٣·٢٤ من المخطط ⇒ «＋ متابعة» يعرض الاثنين الآخرين محدّدَين · الحفظ يسجّل الثلاثة
          بالذاكرة · «الزيارة التالية» لعدّة علاجات · أيُّ علاجٍ مرفوض ⇒ لا يُحفظ شيء (لا يصل القاعدة شيء)
  chart — بند ٢ (21/12/2026: «سن عليه علاج … زر ياخدني على مودل المتابعة» + «التحديد المتعدد لازم يكون ذكي»): نافذةُ السن تعرض «🔁 متابعة»
          لعلاجه المفتوح فقط وتفتح نافذةَ المتابعة برفقته محدّدة · «🔁 متابعة» بشريط التحديد المتعدد يُبرز الأسنانَ المؤهَّلة ويرفض غيرها
          ويفتح نافذةً واحدة بعلاجات الأسنان المحدّدة ← نداءٌ واحد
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

def click_tooth(p, t, sf='B'):
    sel = '.tooth-shape .crown-surface[data-tooth="%s"][data-surface="%s"]' % (t, sf)
    p.evaluate("(s)=>document.querySelector(s).scrollIntoView({block:'center',inline:'center'})", sel); p.wait_for_timeout(120)
    p.click(sel, force=True); p.wait_for_timeout(300)

def sc_chart(b):
    T = 'chart'
    db = mk_db()
    br = dict(db.t['ledger_sessions'][0]); br.update({'id': 'BR', 'type': 'جسر (زركون)', 'treatment_key': 'custom_1784316215415', 'tooth_num': '44,45,46', 'surface': 'WHOLE', 'date': '2026-12-12', 'created_at': '2026-12-12T09:00:00Z', 'cost': 250})
    db.t['ledger_sessions'].append(br)   # مراجعة 22/12: الجسرُ جلسةٌ واحدة على «44,45,46»
    ctx, p, errs = open_card(b, db)
    p.evaluate("(function(){ if (typeof switchTab === 'function') try { switchTabByName('file'); } catch(e){} })()"); p.wait_for_timeout(300)
    p.wait_for_selector('#upperJaw [data-tooth-cell="26"] svg', timeout=20000)
    # (أ) نافذةُ السن
    click_tooth(p, '26', 'O'); p.wait_for_selector('#toothModal.open', timeout=8000); p.wait_for_timeout(200)
    bt = p.evaluate("(function(){var b=document.getElementById('toothFuBanner'), m=document.querySelector('#toothModal .modal-box').getBoundingClientRect(), r=b.getBoundingClientRect(); return {shown: getComputedStyle(b).display !== 'none', info: document.getElementById('toothFuInfo').textContent, top: r.top - m.top};})()")
    ok(T + ': the tooth window shows its root canal needs follow-up, at the top', bt['shown'] and bt['info'] == 'بحاجة متابعة: معالجة لبية امامية' and bt['top'] < 160, bt)
    p.click('#toothModal [data-test="tooth-followup"]'); p.wait_for_timeout(500)
    st = p.evaluate("({fu: document.getElementById('fuModal').classList.contains('open'), tooth: document.getElementById('toothModal').classList.contains('open'), base: _fuBaseId, on: _fuGroupSel.slice()})")
    ok(T + ': it opens the follow-up window for that treatment', st['fu'] and not st['tooth'] and st['base'] == 'R1' and st['on'] == [], st)
    p.evaluate("closeModal('fuModal')"); p.wait_for_timeout(200)
    click_tooth(p, '26', 'O'); p.wait_for_selector('#toothModal.open', timeout=8000); p.wait_for_timeout(200)
    p.evaluate("closeModal('toothModal'); window.__regionalPickerMode = true; openToothModal(null)"); p.wait_for_selector('#toothModal.open', timeout=8000); p.wait_for_timeout(300)
    ok(T + ': the group-treatment window does not keep the bar of the previous tooth', p.evaluate("getComputedStyle(document.getElementById('toothFuBanner')).display") == 'none')
    p.evaluate("closeModal('toothModal'); window.__regionalPickerMode = false;"); p.wait_for_timeout(200)
    click_tooth(p, '45', 'O'); p.wait_for_selector('#toothModal.open', timeout=8000); p.wait_for_timeout(200)
    ok(T + ': a bridge tooth shows the bridge needs follow-up', p.evaluate("document.getElementById('toothFuInfo').textContent") == 'بحاجة متابعة: جسر (زركون)')
    p.evaluate("closeModal('toothModal')"); p.wait_for_timeout(200)
    click_tooth(p, '36', 'O'); p.wait_for_selector('#toothModal.open', timeout=8000); p.wait_for_timeout(200)
    ok(T + ': no bar on a tooth with a one-visit filling', p.evaluate("getComputedStyle(document.getElementById('toothFuBanner')).display") == 'none')
    p.evaluate("closeModal('toothModal')"); p.wait_for_timeout(200)
    click_tooth(p, '24'); p.wait_for_selector('#toothModal.open', timeout=8000); p.wait_for_timeout(200)
    rb = p.evaluate("({shown: getComputedStyle(document.getElementById('toothFuBanner')).display !== 'none', info: document.getElementById('toothFuInfo').textContent, btn: document.getElementById('toothFuBtn').textContent, rec: document.getElementById('toothFuBanner').classList.contains('recement')})")
    ok(T + ': a tooth whose veneer is complete offers «🔁 إعادة إلصاق» (item 3)', rb == {'shown': True, 'info': 'مكتمل: فينير غير مباشر (مخبري)', 'btn': '🔁 إعادة إلصاق', 'rec': True}, rb)
    def add_one(a):   # مرآةُ session_followup_add: متابعةٌ واحدة · الحالةُ من p_close
        rows = db.rows('ledger_sessions'); bb = next(x for x in rows if x['id'] == a['p_parent'])
        c = dict(bb); c.update({'id': 'K' + bb['id'], 'parent_id': bb['id'], 'type': 'متابعة — ' + bb['type'], 'description': a.get('p_step'), 'cost': 0, 'date': a.get('p_date'), 'tooth_num': None, 'surface': None, 'treatment_key': None, 'followup_state': None})
        rows.append(c); bb['followup_state'] = 'closed' if a.get('p_close') else 'open'
        return {'session': c, 'state': bb['followup_state'], 'dropped': 0}
    db.rpc['session_followup_add'] = add_one
    p.click('#toothModal [data-test="tooth-followup"]'); p.wait_for_timeout(500)
    st = p.evaluate("({fu: document.getElementById('fuModal').classList.contains('open'), base: _fuBaseId, step: document.getElementById('fuStep').value, last: document.getElementById('fuLast').checked})")
    ok(T + ': it opens the follow-up for the veneer with «إعادة إلصاق» written and «آخر جلسة» ticked', st == {'fu': True, 'base': 'VC', 'step': 'إعادة إلصاق', 'last': True}, st)
    p.click('#fuSaveBtn'); p.wait_for_timeout(1200)
    one = [a for n, a in db.rpc_calls if n == 'session_followup_add']
    ok(T + ': saved once, the veneer stays complete', len(one) == 1 and one[0]['p_parent'] == 'VC' and one[0]['p_close'] is True and one[0]['p_step'] == 'إعادة إلصاق'
       and next(x for x in db.rows('ledger_sessions') if x['id'] == 'VC')['followup_state'] == 'closed', one)
    p.evaluate("(function(){var d=document.querySelector('.sy-dialog .btn-sy-cancel'); if (d) d.click();})()"); p.wait_for_timeout(300)
    p.evaluate("closeModal('toothModal')"); p.wait_for_timeout(200)
    click_tooth(p, '12'); p.wait_for_selector('#toothModal.open', timeout=8000); p.wait_for_timeout(200)
    p.click('#toothModal [data-test="tooth-followup"]'); p.wait_for_timeout(500)
    s = p.evaluate(STATE_JS)
    ok(T + ': from a veneer: the same veneers of the same day are selected', s and p.evaluate("_fuBaseId") == 'V12' and sorted(c['id'] for c in s['chips'] if c['on']) == sorted('V' + t for t in TEETH if t != '12'), s and s['chips'])
    p.evaluate("closeModal('fuModal')"); p.wait_for_timeout(200)
    # (ب) التحديد المتعدد
    p.click('#batchToggleBtn'); p.wait_for_timeout(400)
    p.click('#batchFuBtn'); p.wait_for_timeout(400)
    cand = p.evaluate("Array.from(document.querySelectorAll('.tooth-cell.batch-fu-cand')).map(function(c){return c.getAttribute('data-tooth-cell');}).sort()")
    ok(T + ': the teeth with an open treatment are highlighted (each tooth of a bridge too)', cand == sorted(list(TEETH) + ['26', '44', '45', '46']), cand)
    ok(T + ': the status row is hidden in follow-up mode', p.evaluate("getComputedStyle(document.getElementById('batchStatusRow')).display") == 'none')
    p.evaluate("(function(){ window.__T = []; var o = window.showToast; window.showToast = function(m){ window.__T.push(String(m)); return o ? o.apply(this, arguments) : undefined; }; })()")
    click_tooth(p, '36', 'O')
    toast = p.evaluate("(window.__T || []).join(' | ')")
    ok(T + ': a tooth with nothing open is refused by name', p.evaluate("batchSel.length") == 0 and 'ما عليه علاج بحاجة متابعة' in toast, toast)
    click_tooth(p, '11'); click_tooth(p, '26', 'O')
    ok(T + ': two teeth picked, two treatments counted', p.evaluate("document.getElementById('batchCountEl').textContent") == '2'
       and p.evaluate("document.querySelectorAll('.tooth-cell.batch-sel').length") == 2, p.evaluate("document.getElementById('batchCountEl').textContent"))
    p.click('#batchBar .exam-btn[onclick="batchApply()"]'); p.wait_for_timeout(600)
    st = p.evaluate("({batch: window.__batchMode === true, fu: document.getElementById('fuModal').classList.contains('open'), base: _fuBaseId, on: _fuGroupSel.slice()})")
    ok(T + ': «تطبيق» opens one follow-up window with both treatments', st == {'batch': False, 'fu': True, 'base': 'V11', 'on': ['R1']}, st)
    p.click('#fuSteps .fu-step[data-step="طبعة"]'); p.wait_for_timeout(150)
    p.click('#fuSaveBtn'); p.wait_for_timeout(1500)
    calls = [a for n, a in db.rpc_calls if n == 'session_followup_add_many']
    ok(T + ': one call for the two', len(calls) == 1 and calls[0]['p_parents'] == ['V11', 'R1'], calls)
    p.evaluate("(function(){var d=document.querySelector('.sy-dialog .btn-sy-cancel'); if (d) d.click();})()"); p.wait_for_timeout(400)
    # (ج) دخولُ الوضع يُعلن إلغاءَ تحديدٍ سابق · اختيارُ علاجٍ يُنهي وضعَ المتابعة
    p.click('#batchToggleBtn'); p.wait_for_timeout(400)
    p.locator('#batchPalette .exam-tx').first.click(); p.wait_for_timeout(300); click_tooth(p, '15')
    n0 = p.evaluate("batchSel.length"); p.evaluate("window.__T = []")
    p.click('#batchFuBtn'); p.wait_for_timeout(300)
    ok(T + ': entering follow-up mode says the previous selection was cleared', n0 == 1 and p.evaluate("batchSel.length") == 0 and 'أُلغي التحديد السابق' in p.evaluate("(window.__T||[]).join(' | ')"), (n0, p.evaluate("(window.__T||[]).join(' | ')")))
    click_tooth(p, '13')
    p.locator('#batchPalette .exam-tx').first.click(); p.wait_for_timeout(300)
    ok(T + ': picking a treatment leaves follow-up mode', p.evaluate("batchFu") is False and p.evaluate("batchSel.length") == 0
       and p.evaluate("document.querySelectorAll('.tooth-cell.batch-fu-cand').length") == 0)
    ok(T + ': no page errors', not errs, errs)
    ctx.close()

def sc_demo(b):
    T = 'demo'
    db = mk_db(); ctx, p, errs = page(b, db, 'patient-profile.html?id=demo', 1366, 900, 'light', 'ar')
    p.wait_for_selector('#upperJaw [data-tooth-cell="22"] svg', timeout=30000); p.wait_for_timeout(1200)
    for t in ('22', '23', '24'):
        sel = '.tooth-shape .crown-surface[data-tooth="%s"][data-surface="B"]' % t
        p.evaluate("(s)=>document.querySelector(s).scrollIntoView({block:'center',inline:'center'})", sel); p.wait_for_timeout(150)
        p.click(sel, force=True); p.wait_for_selector('#toothModal.open', timeout=8000); p.wait_for_timeout(250)
        p.evaluate("pickToothTreatment('veneer','فينير غير مباشر (مخبري)')"); p.wait_for_timeout(250)
        p.click('#toothStatusPicker [data-status="completed"]'); p.wait_for_timeout(150)
        p.click('#toothFoot .btn-save-m'); p.wait_for_timeout(1100)
    vs = p.evaluate("sessions.filter(function(s){return s.treatment_key==='veneer' && !s.parent_id;}).map(function(s){return s.id;})")
    ok(T + ': three veneers in the demo card', len(vs) == 3, vs)
    p.evaluate("(function(){ if (typeof switchTab === 'function') try { switchTab('sessions'); } catch(e){} })()"); p.wait_for_timeout(300)
    btn = p.locator('[data-test="pp-session-followup"][onclick*="%s"]' % vs[1])
    btn.scroll_into_view_if_needed(); btn.click()
    p.wait_for_selector('#fuModal.open', timeout=10000); p.wait_for_timeout(500)
    s = p.evaluate(STATE_JS)
    ok(T + ': the two other veneers selected', s and sorted(c['id'] for c in s['chips'] if c['on']) == sorted([vs[0], vs[2]]), s and s['chips'])
    p.click('#fuSteps .fu-step[data-step="طبعة"]'); p.wait_for_timeout(150)
    p.click('#fuSaveBtn'); p.wait_for_timeout(1500)
    kids = p.evaluate("sessions.filter(function(s){return !!s.parent_id;}).map(function(s){return [s.parent_id, s.description, s.cost, s.status];})")
    ok(T + ': one follow-up per veneer, saved in the card', sorted(k[0] for k in kids) == sorted(vs) and all(k[1] == 'طبعة' and k[2] == 0 and k[3] == 'completed' for k in kids), kids)
    toast = p.evaluate("(document.querySelector('.toast, #toast')||{}).textContent||''")
    ok(T + ': no failure toast', 'تعذّر' not in toast and '⚠️' not in toast, toast)
    p.evaluate("(function(){var d=document.querySelector('.sy-dialog .btn-sy-cancel'); if (d) d.click();})()"); p.wait_for_timeout(400)
    r = p.evaluate("""(ids)=>sb.rpc('session_followup_plan_many', {p_parents: ids, p_date: new Date(Date.now()+7*864e5).toISOString().slice(0,10)}).then(function(x){return {e:x.error&&x.error.message, n:x.data&&x.data.sessions.length};})""", [vs[0], vs[1], vs[0]])
    ok(T + ': next visit for two treatments in one call (duplicate counted once)', r == {'e': None, 'n': 2}, r)
    r2 = p.evaluate("""(ids)=>sb.rpc('session_followup_add_many', {p_parents: ids, p_date: new Date().toISOString().slice(0,10)}).then(function(x){return x.error&&x.error.message;})""", [vs[2], 'demo-s3'])
    n2 = p.evaluate("(id)=>sb.from('ledger_sessions').select('*').then(function(x){return (x.data||[]).filter(function(s){return s.parent_id===id;}).length;})", vs[2])
    ok(T + ': a refused treatment saves nothing', r2 == 'followup_base_invalid' and n2 == 1, (r2, n2))
    ok(T + ': nothing reached the database', not any(t == 'ledger_sessions' for (t, _m, _b, _q) in db.writes) and not any(n.startswith('session_followup') for n, _ in db.rpc_calls), [n for n, _ in db.rpc_calls])
    ok(T + ': no page errors', not errs, errs)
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

SCEN = {'group': sc_group, 'chart': sc_chart, 'demo': sc_demo, 'looks': sc_looks}
MUTANTS = [
  ('الرفقةُ غيرُ محدّدة', 'group', 'pp-followup.js', "groupIds.filter(function (id) { return id && id !== base.id; }) : fuGroupDefault(base, null, mode === 'plan' ? 'plan' : 'done');", "groupIds.filter(function (id) { return id && id !== base.id; }) : [];"),
  ('علاجٌ لا يحتاج متابعة يُقترح', 'group', 'pp-followup.js', "  return st === 'open' || (!st && fuMultiVisit(fuTreatmentOf(s)));", "  return true;"),
  ('حفظٌ فرديّ', 'group', 'pp-followup.js', "  var bases = fuGroupBases(), many = bases.length > 1;   /* M290: زيارةٌ واحدة لعدّة علاجات */", "  var bases = [base], many = false;"),
  ('بلا سؤالٍ جماعي', 'group', 'pp-followup.js', "    if (!last) setTimeout(function () { fuAskNextGroup(bases.map(function (b) { return b.id; })); }, 0);", ""),
  ('نافذةُ السن بلا شريط متابعة', 'chart', 'pp-dental.js', "    _fuBn.style.display = _fuTB.length ? '' : 'none';", "    _fuBn.style.display = 'none';"),
  ('نافذةُ العلاج الجماعي تُبقي شريطَ السابق', 'chart', 'pp-dental.js', "  var _fuB0 = document.getElementById('toothFuBanner'); if (_fuB0) _fuB0.style.display = 'none';", ""),
  ('إلغاءُ التحديد السابق بصمت', 'chart', 'pp-modules.js', "  showToast(hadSel ? '🔁 أُلغي التحديد السابق — انقر", "  showToast(false ? '🔁 أُلغي التحديد السابق — انقر"),
  ('النقرُ بوضع المتابعة يحدّد مواضعَ علاج', 'chart', 'pp-modules.js', "  if (batchFu) { batchFuToggleTooth(n); return; }\n", ""),
  ('«تطبيق» بوضع المتابعة يطبّق علاجاً', 'chart', 'pp-modules.js', "  if (batchFu) { batchFuApply(); return; }\n", ""),
  ('نافذةُ السن بلا «إعادة إلصاق»', 'chart', 'pp-dental.js', "    var _fuRB = (_fuOk && !_fuTB.length && typeof fuToothRecement === 'function') ? fuToothRecement(n) : [];", "    var _fuRB = [];"),
  ('زرُّ «إعادة إلصاق» يفتح المسارَ العادي', 'chart', 'patient-profile.html', "onclick=\"fuFromTooth(this.getAttribute('data-tooth'), this.getAttribute('data-mode'))\"", "onclick=\"fuFromTooth(this.getAttribute('data-tooth'))\""),
  ('أسنانُ الجسر بلا إبراز', 'chart', 'pp-modules.js', "    ((typeof fuTeethOf === 'function') ? fuTeethOf(s) : []).forEach(function (k) {", "    [fuToothNum(s)].forEach(function (k) {"),
  ('سنٌّ بلا علاجٍ مفتوح يُقبل', 'chart', 'pp-modules.js', "  if (typeof fuToothBases !== 'function' || !fuToothBases(n).length) {", "  if (typeof fuToothBases !== 'function') {"),
  ('الأسنانُ المؤهَّلة بلا إبراز', 'chart', 'pp-modules.js', "    if (cell && cell.classList) cell.classList.add('batch-fu-cand');", ""),
  ('اختيارُ علاجٍ يُبقي وضعَ المتابعة', 'chart', 'pp-modules.js', "  if (batchFu) { batchFu = false; batchSel = []; }   /* بند ٢", "  if (false) { batchFu = false; batchSel = []; }   /* بند ٢"),
  ('زرُّ الشريط لا يعمل', 'chart', 'patient-profile.html', 'onclick="batchFuToggle()"', 'onclick=""'),
  ('البطاقةُ التجريبية بلا مرآة', 'demo', 'patient-profile.html', "    if (name === 'session_followup_add_many' || name === 'session_followup_plan_many') return Promise.resolve(demoFollowupManyRpc(name, args || {}));   /* M290 */\n", ""),
  ('التجريبيةُ تحفظ نصفَ المجموعة', 'demo', 'patient-profile.html', "      if (r.error) { DB.ledger_sessions = snap; _idc = idc0; return r; }", "      if (r.error) { return r; }"),
  ('التجريبيةُ تكرّر المكرّر', 'demo', 'patient-profile.html', "if (x != null && ids.indexOf(String(x)) === -1) ids.push(String(x));", "if (x != null) ids.push(String(x));"),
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
