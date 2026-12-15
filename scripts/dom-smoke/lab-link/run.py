#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""lab-link.js (15/12/2026) — ربطُ طلب المخبر بجلسة علاج سنّه، بمتصفحٍ حقيقي فوق القاعدة الوهمية (e2e/backend.py).
  card  — بطاقة المريض: «＋ طلب جديد» على سنٍّ له جلسات ⇒ الحقلُ يظهر بأحدث جلسةٍ غير مربوطة ويُكمل الطبيب ⇒ الحفظُ يكتبها ·
          «بلا ربط» ⇒ null · سنٌّ بلا جلسات ⇒ الحقلُ مخفيّ وnull · الطلبُ القادم من جلسة مقفولٌ عليها · تعديلُ جهازٍ بلا سن
          مربوطٍ بجلسته لا يفقد ربطه · تعديلُ طلبٍ مربوط يبقى على جلسته
  labs  — صفحة المخابر: اختيارُ المريض يجلب جلساته ⇒ الاقتراح ⇒ الحفظ · تعديلٌ مربوطٌ يبقى · جهازٌ بلا سن: الحمولةُ بلا session_id
  looks — حاسوب فاتح عربي · هاتف داكن إنجليزي: الحقلُ داخل النافذة بلا فيض · الترجمة · بلا أخطاء JS
--self-test: كلُّ طفرةٍ (ملفٌّ يُخدَّم معدَّلاً) يجب أن تُسقط سيناريو."""
import os, sys, json
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'e2e'))
try:
    from playwright.sync_api import sync_playwright
except ImportError:
    print('⏭️  playwright غير مثبت — تخطّي مثبت ربط طلب المخبر'); sys.exit(0)
from backend import *
SELF = '--self-test' in sys.argv
PORT = 8871 + (1 if SELF else 0)
serve(PORT)
BASE = 'http://127.0.0.1:%d/' % PORT
FAILS, N, MUT = [], [0], {}
SHOTS = os.environ.get('LLK_SHOTS')
class Bite(Exception): pass
def ok(tag, c, info=''):
    N[0] += 1
    if not c:
        FAILS.append(tag + (' — ' + str(info)[:300] if info != '' else ''))
        if SELF: raise Bite(tag)

def S(i, tooth, cost, date, **o):
    r = {'id': i, 'doctor_id': UID, 'patient_id': 'P1', 'tooth_num': tooth, 'cost': cost, 'currency': 'SYP', 'status': 'completed',
         'date': date, 'created_at': date + 'T10:00:00Z', 'type': 'تاج زركون', 'treatment_key': 'crown_zirconia', 'provider_id': 'D1', 'parent_id': None}
    r.update(o); return r

def mk_db():
    db = base_db()
    db.t['clinic_doctors'].append({'id': 'D1', 'owner_id': UID, 'name': 'د. براء', 'is_owner': False, 'is_active': True, 'provider_type': 'doctor', 'share_percent': 30, 'color': '#60a5fa'})
    db.t['ledger_sessions'] = [S('S16', '16', 600000, '2026-11-05'), S('S16old', '16', 400000, '2026-10-01'), S('S26', '26', 500000, '2026-11-02'),
                               S('SDEN', None, 900000, '2026-11-03', type='جهاز كامل علوي', treatment_key='denture_full')]
    db.t['labs'] = [{'id': 'L1', 'doctor_id': UID, 'name': 'مخبر الشام', 'is_active': True}]
    db.t['lab_orders'] = [
        {'id': 'LO_DEN', 'doctor_id': UID, 'patient_id': 'P1', 'session_id': 'SDEN', 'tooth_num': None, 'lab_id': 'L1', 'lab_name': 'مخبر الشام', 'work_type': 'جهاز', 'cost': 200000, 'currency': 'SYP', 'status': 'sent', 'date_sent': '2026-11-04', 'provider_id': 'D1', 'created_at': '2026-11-04T10:00:00Z'},
        {'id': 'LO_OLD', 'doctor_id': UID, 'patient_id': 'P1', 'session_id': 'S16old', 'tooth_num': 16, 'lab_id': 'L1', 'lab_name': 'مخبر الشام', 'work_type': 'تاج', 'cost': 100000, 'currency': 'SYP', 'status': 'sent', 'date_sent': '2026-10-02', 'provider_id': 'D1', 'created_at': '2026-10-02T10:00:00Z'},
        {'id': 'LO_26', 'doctor_id': UID, 'patient_id': 'P1', 'session_id': 'S26', 'tooth_num': 26, 'lab_id': 'L1', 'lab_name': 'مخبر الشام', 'work_type': 'تاج', 'cost': 120000, 'currency': 'SYP', 'status': 'sent', 'date_sent': '2026-11-03', 'provider_id': 'D1', 'created_at': '2026-11-03T10:00:00Z'},
        # ربطٌ محفوظ بجلسةٍ غير محمّلة (جلساتٌ لم تصل · فشلُ جلبها) — يجب ألّا يُمسح بحفظٍ عابر
        {'id': 'LO_GHOST', 'doctor_id': UID, 'patient_id': 'P1', 'session_id': 'SGONE', 'tooth_num': 36, 'lab_id': 'L1', 'lab_name': 'مخبر الشام', 'work_type': 'تاج', 'cost': 90000, 'currency': 'SYP', 'status': 'sent', 'date_sent': '2026-11-06', 'provider_id': 'D1', 'created_at': '2026-11-06T10:00:00Z'}]
    return db

def ctx_for(b, db, w=1366, h=768, theme='light', lang='ar'):
    ctx = context(b, db, w, h, theme, lang)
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

def lab_writes(db, method):
    return [w for w in db.writes if w[0] == 'lab_orders' and w[1] == method]

def page(b, db, url, ready, w=1366, h=768, theme='light', lang='ar'):
    ctx = ctx_for(b, db, w, h, theme, lang)
    p = ctx.new_page(); p.set_default_timeout(15000); errs = []
    p.on('pageerror', lambda e: errs.append(str(e)[:300]))
    p.goto(BASE + url)
    p.wait_for_function(ready, timeout=20000); p.wait_for_timeout(600)
    return ctx, p, errs

CARD_READY = "()=>typeof openLabOrderModal==='function' && Array.isArray(sessions) && sessions.length>0 && Array.isArray(allLabs) && allLabs.length>0"
def type_tooth(p, n):
    p.evaluate("(n)=>{var t=document.getElementById('labOrderTooth');t.value=n;t.dispatchEvent(new Event('input',{bubbles:true}));}", str(n))
    p.wait_for_timeout(150)
def fill_and_save(p):
    p.evaluate("""()=>{var l=document.getElementById('labOrderLabSelect');if(l){l.value='L1';l.dispatchEvent(new Event('change'));}
      var w=document.getElementById('labOrderWorkType');if(w&&!w.value&&w.options.length>1){w.selectedIndex=1;}
      if(w&&w.value==='') {w.value='_other';}
      document.getElementById('labOrderCost').value='150000';}""")
    p.evaluate("()=>saveLabOrder()"); p.wait_for_timeout(900)
def box_state(p):
    return p.evaluate("""()=>{var b=document.getElementById('labLinkBox'),s=b&&b.querySelector('select');
      return {hidden: !b || b.hidden, val: s ? s.value : null, opts: s ? [...s.options].map(o=>o.value) : [], text: b ? b.innerText : '',
              prov: (document.getElementById('labOrderProvider')||{}).value};}""")

def card(b):
    # (١) طلبٌ جديد على السن 16 ⇒ اقتراحُ أحدث جلسةٍ غير مربوطة (S16 — S16old مربوطةٌ بـLO_OLD)
    db = mk_db(); ctx, p, errs = page(b, db, 'patient-profile.html?id=P1', CARD_READY)
    p.evaluate("()=>openLabOrderModal()"); p.wait_for_timeout(500)
    st = box_state(p); ok('card: no tooth yet ⇒ field hidden', st['hidden'], st)
    type_tooth(p, 16); st = box_state(p)
    ok('card: tooth 16 ⇒ field shown, newest unlinked session suggested', (not st['hidden']) and st['val'] == 'S16' and st['opts'] == ['', 'S16', 'S16old'], st)
    ok('card: the suggestion fills the empty treating dentist', st['prov'] == 'D1', st)
    fill_and_save(p)
    w = lab_writes(db, 'POST')
    ok('card: save writes the suggested session', len(w) == 1 and isinstance(w[0][2], dict) and w[0][2].get('session_id') == 'S16', w[-1:] if w else db.writes[-3:])
    ok('card: no JS error', not errs, errs[:3]); ctx.close()
    # (١ب) سنٌّ جلستُه الوحيدة مربوطةٌ بطلبٍ آخر ⇒ تُعرض ولا تُقترح
    db = mk_db(); ctx, p, errs = page(b, db, 'patient-profile.html?id=P1', CARD_READY)
    p.evaluate("()=>openLabOrderModal()"); p.wait_for_timeout(400); type_tooth(p, 26)
    st = box_state(p)
    ok('card: the only session of the tooth is linked to another order ⇒ listed, not suggested', (not st['hidden']) and st['opts'] == ['', 'S26'] and st['val'] == '', st)
    ctx.close()
    # (٢) «بلا ربط»
    db = mk_db(); ctx, p, errs = page(b, db, 'patient-profile.html?id=P1', CARD_READY)
    p.evaluate("()=>openLabOrderModal()"); p.wait_for_timeout(400); type_tooth(p, 16)
    p.select_option('#labLinkSel', ''); fill_and_save(p)
    w = lab_writes(db, 'POST')
    ok('card: «بلا ربط» ⇒ session_id null', len(w) == 1 and w[0][2].get('session_id') is None, w[-1:])
    ctx.close()
    # (٣) سنٌّ بلا جلسات ⇒ مخفيّ وnull
    db = mk_db(); ctx, p, errs = page(b, db, 'patient-profile.html?id=P1', CARD_READY)
    p.evaluate("()=>openLabOrderModal()"); p.wait_for_timeout(400); type_tooth(p, 36)
    st = box_state(p); ok('card: tooth without sessions ⇒ field hidden', st['hidden'], st)
    fill_and_save(p); w = lab_writes(db, 'POST')
    ok('card: hidden field on a new order ⇒ session_id null', len(w) == 1 and w[0][2].get('session_id') is None, w[-1:])
    ctx.close()
    # (٤) طلبٌ قادمٌ من جلسة ⇒ مقفول، الربطُ للجلسة
    db = mk_db(); ctx, p, errs = page(b, db, 'patient-profile.html?id=P1', CARD_READY)
    p.evaluate("()=>openLabOrderModal({session_id:'S26', tooth_num:'26', provider_id:'D1'})"); p.wait_for_timeout(500)
    st = box_state(p); ok('card: an order opened from a session ⇒ field hidden (locked)', st['hidden'], st)
    fill_and_save(p); w = lab_writes(db, 'POST')
    ok('card: locked ⇒ the session link as before', len(w) == 1 and w[0][2].get('session_id') == 'S26', w[-1:])
    ctx.close()
    # (٥) تعديلُ جهازٍ بلا سن مربوطٍ بجلسته ⇒ مخفيّ والربطُ باقٍ
    db = mk_db(); ctx, p, errs = page(b, db, 'patient-profile.html?id=P1', CARD_READY)
    p.evaluate("()=>editLabOrder('LO_DEN')"); p.wait_for_timeout(600)
    st = box_state(p); ok('card: editing a tooth-less appliance ⇒ field hidden', st['hidden'], st)
    p.evaluate("()=>saveLabOrder()"); p.wait_for_timeout(900)
    w = lab_writes(db, 'PATCH')
    ok('card: the appliance keeps its session on save', len(w) == 1 and w[0][2].get('session_id') == 'SDEN', w[-1:])
    ctx.close()
    # (٥ب) ربطٌ محفوظ بجلسةٍ غير محمّلة ⇒ الحقلُ مخفيّ والربطُ لا يُمسح
    db = mk_db(); ctx, p, errs = page(b, db, 'patient-profile.html?id=P1', CARD_READY)
    p.evaluate("()=>editLabOrder('LO_GHOST')"); p.wait_for_timeout(600)
    st = box_state(p); ok('card: stored link to a session not loaded ⇒ field hidden', st['hidden'], st)
    p.evaluate("()=>saveLabOrder()"); p.wait_for_timeout(900)
    w = lab_writes(db, 'PATCH')
    ok('card: a stored link is never wiped by a passing save', len(w) == 1 and w[0][2].get('session_id') == 'SGONE', w[-1:])
    ctx.close()
    # (٦) تعديلُ طلبٍ مربوط ⇒ جلستُه مختارة وتبقى
    db = mk_db(); ctx, p, errs = page(b, db, 'patient-profile.html?id=P1', CARD_READY)
    p.evaluate("()=>editLabOrder('LO_OLD')"); p.wait_for_timeout(600)
    st = box_state(p); ok('card: editing a linked order shows its session selected', (not st['hidden']) and st['val'] == 'S16old', st)
    p.evaluate("()=>saveLabOrder()"); p.wait_for_timeout(900)
    w = lab_writes(db, 'PATCH')
    ok('card: the linked order keeps its session on save', len(w) == 1 and w[0][2].get('session_id') == 'S16old', w[-1:])
    ok('card: no JS error (edit)', not errs, errs[:3]); ctx.close()

LABS_READY = "()=>typeof openLabOrderModal==='function' && Array.isArray(allLabs) && allLabs.length>0 && Array.isArray(allOrders)"
def labs(b):
    db = mk_db(); ctx, p, errs = page(b, db, 'labs.html', LABS_READY)
    p.evaluate("()=>openLabOrderModal()"); p.wait_for_timeout(400)
    p.evaluate("()=>{var s=document.getElementById('labOrderPatient');s.value='P1';s.dispatchEvent(new Event('change'));}")
    p.wait_for_timeout(700); type_tooth(p, 16)
    st = box_state(p)
    ok('labs: patient chosen + tooth 16 ⇒ sessions fetched, newest unlinked suggested', (not st['hidden']) and st['val'] == 'S16', st)
    ok('labs: the session read is scoped to the owner and the patient', any(t == 'ledger_sessions' and q.get('patient_id') == 'eq.P1' and q.get('doctor_id') == 'eq.' + UID for t, q in db.reads), [r for r in db.reads if r[0] == 'ledger_sessions'][-2:])
    fill_and_save(p); w = lab_writes(db, 'POST')
    ok('labs: save writes the suggested session', len(w) == 1 and w[0][2].get('session_id') == 'S16', w[-1:])
    ok('labs: no JS error', not errs, errs[:3]); ctx.close()
    db = mk_db(); ctx, p, errs = page(b, db, 'labs.html', LABS_READY)
    p.evaluate("()=>editLabOrder('LO_OLD')"); p.wait_for_timeout(900)
    st = box_state(p); ok('labs: editing a linked order shows its session', (not st['hidden']) and st['val'] == 'S16old', st)
    p.evaluate("()=>saveLabOrder()"); p.wait_for_timeout(900)
    w = lab_writes(db, 'PATCH')
    ok('labs: the linked order keeps its session', len(w) == 1 and w[0][2].get('session_id') == 'S16old', w[-1:])
    ctx.close()
    db = mk_db(); ctx, p, errs = page(b, db, 'labs.html', LABS_READY)
    p.evaluate("()=>editLabOrder('LO_DEN')"); p.wait_for_timeout(900)
    st = box_state(p); ok('labs: editing a tooth-less appliance ⇒ field hidden', st['hidden'], st)
    p.evaluate("()=>saveLabOrder()"); p.wait_for_timeout(900)
    w = lab_writes(db, 'PATCH')
    ok('labs: the appliance PATCH carries no session_id (link untouched)', len(w) == 1 and 'session_id' not in (w[0][2] or {}), w[-1:])
    ok('labs: no JS error (edit)', not errs, errs[:3]); ctx.close()

def looks(b):
    for (w, h, theme, lang, nm) in ((1366, 768, 'light', 'ar', 'laptop-light-ar'), (390, 844, 'dark', 'en', 'phone-dark-en'), (390, 844, 'light', 'ar', 'phone-light-ar'), (1366, 768, 'dark', 'en', 'laptop-dark-en')):
        db = mk_db(); ctx, p, errs = page(b, db, 'patient-profile.html?id=P1', CARD_READY, w, h, theme, lang)
        p.evaluate("()=>openLabOrderModal()"); p.wait_for_timeout(500); type_tooth(p, 16); p.wait_for_timeout(300)
        geo = p.evaluate("""()=>{var b=document.getElementById('labLinkBox'),m=b.closest('.modal-box')||b.closest('.modal'),s=b.querySelector('select');
          var rb=b.getBoundingClientRect(),rm=m.getBoundingClientRect(),rs=s.getBoundingClientRect();
          return {inside: rb.left>=rm.left-1&&rb.right<=rm.right+1, sel: rs.right<=rm.right+1&&rs.left>=rm.left-1, page: document.documentElement.scrollWidth<=window.innerWidth+1,
                  text: b.innerText, miss: (window.SyI18n&&window.SyI18n.missing||[]).filter(x=>/جلسة العلاج|بلا ربط|يُسدّ هذا المخبر|مخطّطة/.test(x))};}""")
        ok(nm + ': field and its list inside the modal, no page overflow', geo['inside'] and geo['sel'] and geo['page'], geo)
        if lang == 'en':
            ok(nm + ': field reads in English', 'Treatment session' in geo['text'] and 'Not linked' in geo['text'] and not geo['miss'], geo)
        ok(nm + ': no JS error', not errs, errs[:3])
        if SHOTS:
            p.evaluate("()=>document.getElementById('labLinkBox').scrollIntoView({block:'center'})"); p.wait_for_timeout(200)
            p.screenshot(path=os.path.join(SHOTS, nm + '.png'))
        ctx.close()
    db = mk_db(); ctx, p, errs = page(b, db, 'labs.html', LABS_READY, 390, 844, 'dark', 'en')
    p.evaluate("()=>openLabOrderModal()"); p.wait_for_timeout(400)
    p.evaluate("()=>{var s=document.getElementById('labOrderPatient');s.value='P1';s.dispatchEvent(new Event('change'));}"); p.wait_for_timeout(700); type_tooth(p, 16)
    geo = p.evaluate("""()=>{var b=document.getElementById('labLinkBox'),m=b.closest('.modal'),r=b.getBoundingClientRect(),q=m.getBoundingClientRect();
      return {inside: !b.hidden && r.left>=q.left-1&&r.right<=q.right+1, text: b.innerText, page: document.documentElement.scrollWidth<=window.innerWidth+1};}""")
    ok('labs phone-dark-en: field inside the modal, English, no overflow', geo['inside'] and geo['page'] and 'Treatment session' in geo['text'], geo)
    ok('labs phone-dark-en: no JS error', not errs, errs[:3])
    if SHOTS:
        p.evaluate("()=>document.getElementById('labLinkBox').scrollIntoView({block:'center'})"); p.wait_for_timeout(200)
        p.screenshot(path=os.path.join(SHOTS, 'labs-phone-dark-en.png'))
    ctx.close()

def run_all(b):
    card(b); labs(b); looks(b)

MUTANTS = [
    ('lab-link.js', "if (!linkedElsewhere(orders, cands[i].id, orderId)) return cands[i].id;", "return cands[i].id;"),
    ('lab-link.js', "if (!S.sel) return S.current ? undefined : null;", "if (!S.sel) return null;"),
    ('lab-link.js', "    if (S.locked) return undefined;\n", ""),
    ('pp-clinical.js', "return (v !== undefined) ? v : (pendingLabSessionId || null);", "return pendingLabSessionId || null;"),
    ('pp-clinical.js', "labLinkMount(lo, !!(lo.session_id && !lo.tooth_num));", "labLinkMount(lo, false);"),
    ('labs.html', "if (_lsk !== undefined) payload.session_id = _lsk;", "payload.session_id = _lsk || null;"),
    ('labs.html', "  labLinkMount(_lo, pid);\n", "\n"),
]
with sync_playwright() as pw:
    b = pw.chromium.launch()
    if not SELF:
        run_all(b)
        for f in FAILS: print('FAIL ' + f)
        print(('✅' if not FAILS else '❌') + ' lab-link: %d/%d على الصفحات الحقيقية' % (N[0] - len(FAILS), N[0]))
        b.close(); sys.exit(1 if FAILS else 0)
    bit = 0
    for f, a, r in MUTANTS:
        MUT.clear(); MUT[f] = (a, r); FAILS.clear()
        try: card(b); labs(b)
        except Bite: pass
        except Exception as e: print('⚠️ ' + str(e)[:200])
        if FAILS: bit += 1
        else: print('❌ طفرةٌ لم تعضّ: ' + f + ' :: ' + a[:60])
    b.close()
    print(('✅' if bit == len(MUTANTS) else '❌') + ' lab-link --self-test: %d/%d طفرات تعضّ' % (bit, len(MUTANTS)))
    sys.exit(0 if bit == len(MUTANTS) else 1)
