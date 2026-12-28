#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""v1168 (28/12/2026) — طلبُ المخبر يولد «لم تُرسل» والطبيبُ يضغط «تم التسليم للمخبر»، بمتصفحٍ حقيقي فوق القاعدة الوهمية (e2e/backend.py).
  card  — بطاقة المريض: «＋ طلب جديد» ومن علاجٍ منجز ⇒ تاريخُ الإرسال فارغ ⇒ الحفظُ مسودّة بلا date_sent ⇒ زرُّ الصف «تم التسليم للمخبر»
          ⇒ النقرةُ تختم date_sent وتحسب الاستحقاق من مدّة العلاج · استحقاقٌ كتبه الطبيب لا يُمسّ · التاريخُ المعبّأ يدوياً يحفظ «مُرسَلاً» كما كان
  labs  — صفحة المخابر: المسارُ نفسه
  looks — حاسوب/هاتف · فاتح/داكن · عربي/إنجليزي: السطرُ التوضيحي وزرُّ الصف مترجمان، أزرارُ الصف (الحذف خصوصاً) داخل بطاقتها، بلا فيض وبلا أخطاء JS
--self-test: كلُّ طفرةٍ (ملفٌّ يُخدَّم معدَّلاً) يجب أن تُسقط سيناريو."""
import os, sys, json
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'e2e'))
try:
    from playwright.sync_api import sync_playwright
except ImportError:
    print('⏭️  playwright غير مثبت — تخطّي مثبت «الطلب يولد غير مُرسَل»'); sys.exit(0)
from backend import *
SELF = '--self-test' in sys.argv
PORT = 8891 + (1 if SELF else 0)
serve(PORT)
BASE = 'http://127.0.0.1:%d/' % PORT
FAILS, N, MUT = [], [0], {}
SHOTS = os.environ.get('LUS_SHOTS')
class Bite(Exception): pass
def ok(tag, c, info=''):
    N[0] += 1
    if not c:
        FAILS.append(tag + (' — ' + str(info)[:300] if info != '' else ''))
        if SELF: raise Bite(tag)

KEY = 'crown'
def mk_db():
    db = base_db()
    for t in db.t['treatments']:
        if t.get('treatment_key') == KEY: t['lab_days'] = 3; t['needs_lab'] = True
    db.t['clinic_doctors'].append({'id': 'D1', 'owner_id': UID, 'name': 'د. براء', 'is_owner': False, 'is_active': True, 'provider_type': 'doctor', 'share_percent': 30, 'color': '#60a5fa'})
    db.t['ledger_sessions'] = [{'id': 'S15', 'doctor_id': UID, 'patient_id': 'P1', 'tooth_num': '15', 'cost': 600000, 'currency': 'SYP', 'status': 'completed',
                                'date': '2026-12-20', 'created_at': '2026-12-20T10:00:00Z', 'type': 'تاج زركون', 'treatment_key': KEY, 'provider_id': 'D1', 'parent_id': None}]
    db.t['labs'] = [{'id': 'L1', 'doctor_id': UID, 'name': 'مخبر الشام', 'is_active': True}]
    db.t['lab_orders'] = [
        {'id': 'LO_TYPED', 'doctor_id': UID, 'patient_id': 'P1', 'session_id': None, 'tooth_num': 24, 'lab_id': 'L1', 'lab_name': 'مخبر الشام', 'work_type': 'تاج زركون', 'treatment_key': KEY,
         'cost': 100000, 'currency': 'SYP', 'status': 'draft', 'date_sent': None, 'date_due': '2027-02-01', 'provider_id': 'D1', 'created_at': '2026-12-21T10:00:00Z'},
        {'id': 'LO_SENT', 'doctor_id': UID, 'patient_id': 'P1', 'session_id': None, 'tooth_num': 26, 'lab_id': 'L1', 'lab_name': 'مخبر الشام', 'work_type': 'تاج زركون', 'treatment_key': KEY,
         'cost': 120000, 'currency': 'SYP', 'status': 'sent', 'date_sent': '2026-12-22', 'date_due': None, 'provider_id': 'D1', 'created_at': '2026-12-22T10:00:00Z'}]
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
def lab_writes(db, method): return [w for w in db.writes if w[0] == 'lab_orders' and w[1] == method]
def page(b, db, url, ready, w=1366, h=768, theme='light', lang='ar'):
    ctx = ctx_for(b, db, w, h, theme, lang)
    p = ctx.new_page(); p.set_default_timeout(15000); errs = []
    p.on('pageerror', lambda e: errs.append(str(e)[:300]))
    p.goto(BASE + url)
    p.wait_for_function(ready, timeout=20000); p.wait_for_timeout(600)
    return ctx, p, errs
CARD = 'patient-profile.html?id=P1'
CARD_READY = "()=>typeof openLabOrderModal==='function' && Array.isArray(sessions) && sessions.length>0 && Array.isArray(allLabs) && allLabs.length>0 && Array.isArray(labOrders) && labOrders.length>0"
LABS_READY = "()=>typeof openLabOrderModal==='function' && Array.isArray(allLabs) && allLabs.length>0 && Array.isArray(allOrders) && allOrders.length>0"
SENT_VAL = "()=>document.getElementById('labOrderDateSent').value"
def fill(p, tooth='15', sent=None):
    p.evaluate("""([tooth, key, sent])=>{var t=document.getElementById('labOrderTooth');t.value=tooth;t.dispatchEvent(new Event('input',{bubbles:true}));
      var l=document.getElementById('labOrderLabSelect');l.value='L1';l.dispatchEvent(new Event('change',{bubbles:true}));
      var w=document.getElementById('labOrderWorkType');w.value=key;w.dispatchEvent(new Event('change',{bubbles:true}));
      document.getElementById('labOrderCost').value='150000';
      if(sent){var s=document.getElementById('labOrderDateSent');s.value=sent;s.dispatchEvent(new Event('change',{bubbles:true}));}}""", [tooth, KEY, sent])
    p.wait_for_timeout(500)
def save(p):
    p.evaluate("()=>{saveLabOrder()}"); p.wait_for_timeout(1000)
def expect_due(p):
    return p.evaluate("()=>SyLabDue.addWorkDays(toDay(), 3, SyLabDue._state.workDays)")

def flow(b, nm, url, ready, pick_patient):
    # (١) الطلبُ الجديد: تاريخُ الإرسال فارغ ⇒ يُحفظ مسودّةً بلا date_sent
    db = mk_db(); ctx, p, errs = page(b, db, url, ready)
    p.evaluate("()=>{openLabOrderModal()}"); p.wait_for_timeout(500)
    if pick_patient: p.evaluate("()=>{var s=document.getElementById('labOrderPatient');s.value='P1';s.dispatchEvent(new Event('change'));}"); p.wait_for_timeout(600)
    ok(nm + ': a new order opens with an empty send date', p.evaluate(SENT_VAL) == '', p.evaluate(SENT_VAL))
    fill(p)
    ok(nm + ': the work type from the catalogue is selected', p.evaluate("()=>document.getElementById('labOrderWorkType').value") == KEY)
    save(p)
    w = lab_writes(db, 'POST')
    row = w[0][2] if (len(w) == 1 and isinstance(w[0][2], dict)) else {}
    ok(nm + ': saved as «not sent» — status draft, no send date', row.get('status') == 'draft' and row.get('date_sent') is None, w[-1:] if w else db.writes[-3:])
    new = [o for o in db.rows('lab_orders') if o.get('id') not in ('LO_TYPED', 'LO_SENT')]
    ok(nm + ': one new row in the table', len(new) == 1, len(new))
    if not new: ctx.close(); return
    oid = new[0]['id']
    # (٢) زرُّ الصف يقول ما يفعله الطبيب
    btn = p.evaluate("""(id)=>{var bs=[...document.querySelectorAll('button')].filter(x=>(x.getAttribute('onclick')||'').indexOf("advanceLabOrder('"+id+"')")>-1);
      return bs.length ? bs[0].innerText.trim() : null;}""", oid)
    ok(nm + ': the row button reads «تم التسليم للمخبر»', btn is not None and 'تم التسليم للمخبر' in btn, btn)
    # (٣) النقرة تختم الإرسال وتحسب الاستحقاق
    due = expect_due(p)
    p.evaluate("(id)=>{advanceLabOrder(id)}", oid); p.wait_for_timeout(1200)
    w = [x for x in lab_writes(db, 'PATCH') if isinstance(x[2], dict) and x[2].get('status') == 'sent']
    u = w[-1][2] if w else {}
    ok(nm + ': the click hands the order over — status sent + send stamp', bool(w) and bool(u.get('date_sent')), lab_writes(db, 'PATCH')[-2:])
    ok(nm + ': the due date is computed at hand-over from the treatment lab days', u.get('date_due') == due and bool(due), (u.get('date_due'), due))
    # (٤) استحقاقٌ كتبه الطبيب لا يُمسّ
    p.evaluate("()=>{advanceLabOrder('LO_TYPED')}"); p.wait_for_timeout(1200)
    w = [x for x in lab_writes(db, 'PATCH') if isinstance(x[2], dict) and x[2].get('status') == 'sent']
    u = w[-1][2] if len(w) == 2 else {'date_due': '?'}
    ok(nm + ': a typed due date is left alone at hand-over', len(w) == 2 and 'date_due' not in u and bool(u.get('date_sent')), w[-1:])
    # (٥) الخطوةُ التالية لطلبٍ مُرسَل لا تكتب استحقاقاً ولا تاريخ إرسال
    p.evaluate("()=>{advanceLabOrder('LO_SENT')}"); p.wait_for_timeout(1500)
    w = [x for x in lab_writes(db, 'PATCH') if isinstance(x[2], dict) and x[2].get('status') == 'received']
    ok(nm + ': «received» writes neither a due date nor a send date', len(w) == 1 and 'date_due' not in w[0][2] and 'date_sent' not in w[0][2], w[-1:])
    ok(nm + ': no JS error', not errs, errs[:3]); ctx.close()
    # (٦) تسليمٌ سابق: التاريخُ المعبّأ يدوياً يحفظ «مُرسَلاً» كما كان
    db = mk_db(); ctx, p, errs = page(b, db, url, ready)
    p.evaluate("()=>{openLabOrderModal()}"); p.wait_for_timeout(500)
    if pick_patient: p.evaluate("()=>{var s=document.getElementById('labOrderPatient');s.value='P1';s.dispatchEvent(new Event('change'));}"); p.wait_for_timeout(600)
    fill(p, sent='2026-12-24'); save(p)
    w = lab_writes(db, 'POST'); row = w[0][2] if (len(w) == 1 and isinstance(w[0][2], dict)) else {}
    ok(nm + ': a typed send date still saves the order as sent', row.get('status') == 'sent' and str(row.get('date_sent') or '')[:10] == '2026-12-24', w[-1:])
    ok(nm + ': no JS error (typed date)', not errs, errs[:3]); ctx.close()

def card(b):
    flow(b, 'card', CARD, CARD_READY, False)
    # من علاجٍ منجز (البابُ الذي كان يعبّي تاريخ اليوم) ⇒ فارغٌ أيضاً
    db = mk_db(); ctx, p, errs = page(b, db, CARD, CARD_READY)
    p.evaluate("()=>{openLabOrderModal({session_id:'S15', tooth_num:'15', treatment_key:'%s', provider_id:'D1', draft:false})}" % KEY); p.wait_for_timeout(600)
    ok('card: an order opened from a completed treatment is born unsent too', p.evaluate(SENT_VAL) == '', p.evaluate(SENT_VAL))
    p.evaluate("()=>{var l=document.getElementById('labOrderLabSelect');l.value='L1';l.dispatchEvent(new Event('change',{bubbles:true}));document.getElementById('labOrderCost').value='150000';}")
    save(p); w = lab_writes(db, 'POST'); row = w[0][2] if (len(w) == 1 and isinstance(w[0][2], dict)) else {}
    ok('card: … and saves as draft linked to its session', row.get('status') == 'draft' and row.get('date_sent') is None and row.get('session_id') == 'S15', w[-1:])
    ok('card: no JS error (from a session)', not errs, errs[:3]); ctx.close()
def labs(b): flow(b, 'labs', 'labs.html', LABS_READY, True)

def looks(b):
    for (w, h, theme, lang, nm) in ((1366, 768, 'light', 'ar', 'laptop-light-ar'), (390, 844, 'dark', 'en', 'phone-dark-en'), (390, 844, 'light', 'ar', 'phone-light-ar'), (1366, 768, 'dark', 'en', 'laptop-dark-en')):
        for (url, ready, sfx) in ((CARD, CARD_READY, 'card'), ('labs.html', LABS_READY, 'labs')):
            db = mk_db(); ctx, p, errs = page(b, db, url, ready, w, h, theme, lang)
            if sfx == 'card': p.evaluate("()=>{var t=[...document.querySelectorAll('.tab')].find(x=>(x.getAttribute('onclick')||'').indexOf(\"'labs'\")>-1); if(t) t.click();}"); p.wait_for_timeout(500)
            row = p.evaluate("""()=>{var b=[...document.querySelectorAll('button')].find(x=>(x.getAttribute('onclick')||'').indexOf("advanceLabOrder('LO_TYPED')")>-1 && x.offsetParent);
              if(!b) return null; var host=b.closest('tr, .m-card, .lab-card, .sy-acts'); var box=(b.closest('.card, .section, .table-wrap, .m-card')||document.body).getBoundingClientRect();
              var acts=[...(host||document).querySelectorAll('button')].filter(x=>x.offsetParent).map(x=>{var r=x.getBoundingClientRect();return {t:x.innerText.trim(), in: r.left>=box.left-1 && r.right<=box.right+1 && r.width>0};});
              return {label:b.innerText.trim(), acts:acts, page: document.documentElement.scrollWidth<=window.innerWidth+1};}""")
            want = 'Sent to the lab' if lang == 'en' else 'تم التسليم للمخبر'
            ok('%s %s: the unsent row shows its hand-over button, translated' % (nm, sfx), bool(row) and want in row['label'], row)
            ok('%s %s: every row button (delete included) stays inside its card, no page overflow' % (nm, sfx), bool(row) and all(a['in'] for a in row['acts']) and row['page'] and len(row['acts']) >= 2, row)
            p.evaluate("()=>{openLabOrderModal()}"); p.wait_for_timeout(600)
            geo = p.evaluate("""()=>{var s=document.getElementById('labOrderDateSent'),h=s.closest('.form-group').querySelector('.lab-date-hint'),m=s.closest('.modal-box')||s.closest('.modal');
              var rh=h.getBoundingClientRect(),rm=m.getBoundingClientRect();
              return {val:s.value, text:h.innerText, inside: rh.left>=rm.left-1&&rh.right<=rm.right+1&&rh.height>0, page: document.documentElement.scrollWidth<=window.innerWidth+1};}""")
            hint = 'Stamped automatically' if lang == 'en' else 'يُختم تلقائياً'
            ok('%s %s: the send-date hint explains the button, translated, inside the modal' % (nm, sfx), geo['val'] == '' and hint in geo['text'] and geo['inside'] and geo['page'], geo)
            ok('%s %s: no JS error' % (nm, sfx), not errs, errs[:3])
            if SHOTS:
                p.evaluate("()=>document.getElementById('labOrderDateSent').scrollIntoView({block:'center'})"); p.wait_for_timeout(200)
                p.screenshot(path=os.path.join(SHOTS, '%s-%s-modal.png' % (nm, sfx)))
                p.evaluate("()=>{var m=document.querySelector('.modal-overlay.open, .modal-overlay.show'); if(m){m.classList.remove('open');m.classList.remove('show');}}"); p.wait_for_timeout(200)
                p.evaluate("()=>{var b=[...document.querySelectorAll('button')].find(x=>(x.getAttribute('onclick')||'').indexOf(\"advanceLabOrder('LO_TYPED')\")>-1 && x.offsetParent); if(b) b.scrollIntoView({block:'center'});}"); p.wait_for_timeout(200)
                p.screenshot(path=os.path.join(SHOTS, '%s-%s-row.png' % (nm, sfx)))
            ctx.close()

def run_all(b): card(b); labs(b); looks(b)

MUTANTS = [
    ('labs.html', "document.getElementById('labOrderDateSent').value = '';\n  document.getElementById('labOrderDateDue').value = '';", "document.getElementById('labOrderDateSent').value = toDay();\n  document.getElementById('labOrderDateDue').value = '';"),
    ('pp-clinical.js', "document.getElementById('labOrderDateSent').value = '';", "document.getElementById('labOrderDateSent').value = prefill.draft ? '' : toDay();"),
    ('pp-clinical.js', "if (_dueS) update.date_due = _dueS;", ""),
    ('labs.html', "if (_dueS) update.date_due = _dueS;", ""),
    ('pp-core.js', "'draft':    { next: 'sent',      label: '📤 تم التسليم للمخبر' },", "'draft':    { next: 'sent',      label: '📤 إرسال للمخبر' },"),
    ('labs.html', "'draft':    { next: 'sent',      label: '📤 تم التسليم للمخبر' },", "'draft':    { next: 'sent',      label: '📤 إرسال للمخبر' },"),
    ('pp-clinical.js', "    update.date_sent = nowIso;\n", "\n"),
]
with sync_playwright() as pw:
    b = pw.chromium.launch()
    if not SELF:
        run_all(b)
        for f in FAILS: print('FAIL ' + f)
        print(('✅' if not FAILS else '❌') + ' lab-unsent: %d/%d على الصفحات الحقيقية' % (N[0] - len(FAILS), N[0]))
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
    print(('✅' if bit == len(MUTANTS) else '❌') + ' lab-unsent --self-test: %d/%d طفرات تعضّ' % (bit, len(MUTANTS)))
    sys.exit(0 if bit == len(MUTANTS) else 1)
