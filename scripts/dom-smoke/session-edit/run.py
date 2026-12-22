#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""M271 — تعديلُ الجلسة (✏️ جنب 🗑️) على بطاقة المريض الحقيقية بمتصفحٍ حقيقي فوق قاعدةٍ بالذاكرة (عُدّة ../e2e/backend.py).
طلبُ المالك (15/12/2026): «بدي صير اقدر عدل على الجلسة… الدكتور السعر… بدون ما اثر على شي».
  edit   — الزرُّ بكل صف · النافذةُ بقيم الجلسة · تغييرُ الطبيب والسعر ⇒ نداءٌ ذرّي واحد (session_edit) بالقيم المتغيّرة وحدها،
           توزيعُ الدفعة يتبع الطبيب ويُعاد بناؤه بالسعر الجديد (الفرقُ رصيد) · صفُّ المخطّط يتبع الطبيب · الجدولُ والسجل
  rules  — المخطّطةُ المربوطة بموعد تاريخُها مقفل · المتابعةُ بلا سعر · الطبيبُ المعطَّل يبقى بمنتقيه · سعرٌ سالب وتاريخٌ مستقبلي
           يُرفضان بلا نداء · خطأ «توزيعٌ يدوي» من القاعدة برسالته · بلا اتصال لا تُفتح · بلا تغيير لا نداء
  payout — جلسةٌ ضمن فترةٍ صُرفت مستحقاتُها ⇒ تحذيرٌ قبل الحفظ: «إلغاء» لا يكتب، والموافقةُ تكتب
  perm   — الصلاحية «act.edit-session»: السكرتيرةُ بلا زر · الطبيبُ بزر · المنحُ يُظهره · وضعُ القراءة يخفيه
  looks  — هاتف/حاسوب × فاتح/داكن × عربي/إنجليزي: الزرّان داخل البطاقة · النافذةُ داخل الشاشة · لا نصَّ عربياً بالنافذة بالإنجليزية
--self-test: كلُّ طفرةٍ (ملفٌ يُخدَّم معدَّلاً) يجب أن تُسقط سيناريوها."""
import os, sys, json, time, datetime
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, '..', 'e2e'))
try:
    from playwright.sync_api import sync_playwright
except ImportError:
    print('⏭️  playwright غير مثبت — تخطّي مثبت تعديل الجلسة'); sys.exit(0)
from backend import *
SELF = '--self-test' in sys.argv
PORT = 8892 + (1 if SELF else 0)
serve(PORT)
BASE = 'http://127.0.0.1:%d/' % PORT
FAILS, N, CTXS, MUT = [], [0], [], {}
W = 6000 if SELF else 15000
class Bite(Exception): pass
def ok(tag, c, info=''):
    N[0] += 1
    if not c:
        FAILS.append(tag + (' — ' + str(info)[:260] if info != '' else ''))
        if SELF: raise Bite(tag)
def day(n): return (datetime.date.today() + datetime.timedelta(days=n)).isoformat()

def session_edit_rpc(db):
    """مرآةُ migrations/271_session_edit.sql على جداول الذاكرة."""
    def h(a):
        s = next((x for x in db.rows('ledger_sessions') if x['id'] == a.get('p_id')), None)
        if not s: return {'__error__': 'session_not_found'}
        cost = s['cost'] if a.get('p_cost') is None else round(float(a['p_cost']), 2)
        dt = a.get('p_date') or s['date']
        prov = a.get('p_provider') if a.get('p_set_provider') else s.get('provider_id')
        st = s.get('status') or 'completed'
        if cost < 0: return {'__error__': 'session_cost_invalid'}
        if s.get('parent_id') and cost != s['cost']: return {'__error__': 'session_followup_cost'}
        if dt != s['date']:
            if st == 'completed' and dt > day(0): return {'__error__': 'session_date_future'}
            if st == 'planned' and s.get('appointment_id'): return {'__error__': 'session_date_appt'}
        if prov != s.get('provider_id') and prov and not any(d['id'] == prov for d in db.rows('clinic_doctors')): return {'__error__': 'session_provider_invalid'}
        if cost < float(s['cost']):
            man = sum(float(sp['amount']) for sp in db.rows('payment_splits') if sp.get('session_id') == s['id'] and not sp.get('is_unearned')
                      and any(p['id'] == sp['payment_id'] and p.get('manual_allocation') for p in db.rows('ledger_payments')))
            if cost < man - 0.005: return {'__error__': 'session_cost_below_manual:%.2f' % man}
        if cost == float(s['cost']) and dt == s['date'] and prov == s.get('provider_id'): return {'changed': False}
        old = s.get('provider_id'); nts = 0
        s.update({'cost': cost, 'date': dt, 'provider_id': prov})
        if prov != old:
            for sp in db.rows('payment_splits'):
                if sp.get('session_id') == s['id']: sp['provider_id'] = prov
            for lo in db.rows('lab_orders'):
                if lo.get('session_id') == s['id'] and lo.get('provider_id') == old: lo['provider_id'] = prov
            if s.get('tooth_num') and a.get('p_ts_surface') and a.get('p_ts_key'):
                for t in db.rows('teeth_status'):
                    if t['tooth_num'] == s['tooth_num'] and t['surface'] == a['p_ts_surface'] and t['treatment_key'] == a['p_ts_key'] and not t.get('unit_id') and t.get('provider_id') == old:
                        t['provider_id'] = prov; nts += 1
        return {'changed': True, 'teeth': nts}
    return h

def followup_edit_rpc(db):
    """مرآةُ migrations/293_followup_edit.sql (قواعدُها كاملةً على Postgres بـfollowup-edit-db)."""
    def h(a):
        s = next((x for x in db.rows('ledger_sessions') if x['id'] == a.get('p_id')), None)
        if not s or not s.get('parent_id'): return {'__error__': 'followup_edit_invalid'}
        if a.get('p_date'): s['date'] = a['p_date']
        if a.get('p_set_provider'): s['provider_id'] = a.get('p_provider')
        if a.get('p_set_step'): s['description'] = a.get('p_step')
        if a.get('p_set_notes'): s['notes'] = a.get('p_notes')
        return {'sessions': [{k: s.get(k) for k in ('id', 'date', 'provider_id', 'description', 'notes')}]}
    return h

def mk_db(level='full', manual=False, payout=False):
    db = base_db()
    db.t['clinic_doctors'] += [{'id': 'D1', 'owner_id': UID, 'name': 'د. سامر الأحمد', 'is_owner': False, 'is_active': True, 'provider_type': 'doctor', 'color': '#7c3aed'},
                               {'id': 'D2', 'owner_id': UID, 'name': 'د. قديم', 'is_owner': False, 'is_active': False, 'provider_type': 'doctor', 'color': '#64748b'}]
    S = lambda sid, st, d, cost, prov, **kw: dict({'id': sid, 'doctor_id': UID, 'patient_id': 'P1', 'type': 'قلع', 'treatment_key': 'extracted', 'description': 'السن رقم 24 — قلع',
                                                  'cost': cost, 'currency': 'SYP', 'date': d, 'status': st, 'tooth_num': '24', 'surface': 'WHOLE', 'provider_id': prov,
                                                  'created_at': d + 'T09:00:00Z', 'appointment_id': None, 'parent_id': None}, **kw)
    db.t['ledger_sessions'] = [
        S('S1', 'completed', day(-3), 100000, 'D0'),
        S('S2', 'planned', day(4), 60000, 'D0', tooth_num='25', description='السن رقم 25 — قلع', appointment_id='A1'),
        S('S3', 'completed', day(-1), 0, 'D0', parent_id='S1', type='متابعة — قلع', tooth_num=None, surface=None, treatment_key=None, description='فحص الجرح'),
        S('S4', 'completed', day(-10), 50000, 'D2', tooth_num='26', description='السن رقم 26 — قلع'),
    ]
    db.t['appointments'] = [{'id': 'A1', 'doctor_id': UID, 'patient_id': 'P1', 'date': day(4), 'time': '10:00', 'duration': 30, 'type': 'قلع', 'status': 'confirmed', 'provider_id': 'D0', 'created_at': day(-1) + 'T08:00:00Z'}]
    db.t['ledger_payments'] = [{'id': 'PAY1', 'doctor_id': UID, 'patient_id': 'P1', 'amount': 150000, 'currency': 'SYP', 'date': day(-3), 'method': 'cash', 'manual_allocation': manual, 'created_at': day(-3) + 'T10:00:00Z'}]
    db.t['payment_splits'] = [{'id': 'SP1', 'doctor_id': UID, 'payment_id': 'PAY1', 'patient_id': 'P1', 'session_id': 'S1', 'provider_id': 'D0', 'amount': 100000, 'is_unearned': False, 'payment_date': day(-3), 'currency': 'SYP'},
                              {'id': 'SP2', 'doctor_id': UID, 'payment_id': 'PAY1', 'patient_id': 'P1', 'session_id': 'S4', 'provider_id': 'D2', 'amount': 50000, 'is_unearned': False, 'payment_date': day(-3), 'currency': 'SYP'}]
    db.t['teeth_status'] = [{'doctor_id': UID, 'patient_id': 'P1', 'tooth_num': t, 'surface': 'WHOLE', 'treatment_key': 'extracted', 'status': st, 'provider_id': pv, 'review_at': None, 'dx_key': None, 'unit_id': None}
                            for t, st, pv in (('24', 'completed', 'D0'), ('25', 'planned', 'D0'), ('26', 'completed', 'D2'))]
    db.t['provider_payouts'] = [{'id': 'PO1', 'owner_id': UID, 'provider_id': 'D0', 'period_start': day(-30), 'period_end': day(-1), 'amount': 1}] if payout else []
    db.rpc['session_edit'] = session_edit_rpc(db)
    db.rpc['session_followup_edit'] = followup_edit_rpc(db)   # M293: المتابعةُ بدالّتها
    def realloc(args):   # مرآةُ Migration 64: حذفٌ ثم إدراج لتوزيعات المريض (بلا منطق FIFO — العميلُ يحسبه)
        pid = args.get('p_patient_id'); keep = [r for r in db.rows('payment_splits') if r.get('patient_id') != pid]; ins = []
        for k, r in enumerate(args.get('p_splits') or []):
            r = dict(r, patient_id=pid, doctor_id=UID); r.setdefault('id', 'NS%d_%d' % (len(db.rpc_calls), k)); ins.append(r)
        db.t['payment_splits'] = keep + ins
        return ins
    db.rpc['realloc_patient_splits'] = realloc
    db.rpc['my_subscription_state'] = {'level': level, 'plan': 'pro', 'status': 'active'}
    return db

def new_page(b, db, w=1366, h=768, theme='light', lang='ar'):
    ctx = context(b, db, w, h, theme=theme, lang=lang); CTXS.append(ctx)
    def serve_mut(rt):
        name = rt.request.url.split('?')[0].split('/')[-1]
        if name in MUT:
            src = open(os.path.join(ROOT, name), encoding='utf-8').read(); a, r = MUT[name]
            if a not in src: raise RuntimeError('طفرةٌ بلا مرساة: ' + name)
            return rt.fulfill(status=200, content_type='text/html; charset=utf-8' if name.endswith('.html') else ('text/css; charset=utf-8' if name.endswith('.css') else 'application/javascript; charset=utf-8'), body=src.replace(a, r))
        return rt.fallback()
    ctx.route('http://127.0.0.1:%d/**' % PORT, serve_mut)
    p = ctx.new_page(); p.set_default_timeout(15000); errs = []
    p.on('pageerror', lambda e: errs.append(str(e)[:200]))
    return ctx, p, errs
def until(p, fn, ms=W):
    t = time.time() + ms / 1000.0
    while time.time() < t:
        try:
            if fn(): return True
        except Exception: pass
        p.wait_for_timeout(120)
    return False
def open_card(p):
    p.goto(BASE + 'patient-profile.html?id=P1', wait_until='domcontentloaded')
    p.wait_for_function("typeof sessions !== 'undefined' && sessions.length > 0 && !!document.querySelector('#sessionsContent tr[data-test=\"pp-session-row\"]')", timeout=30000)
    p.wait_for_timeout(400)
    p.evaluate("switchTabByName('sessions')"); p.wait_for_timeout(250)
    p.evaluate("if (typeof fuToggle === 'function' && !fuIsExpanded('S1')) fuToggle('S1')"); p.wait_for_timeout(200)   # المتابعاتُ تحت أساسيتها مطويّة افتراضاً
    p.evaluate("(function(){window.__toasts=[];var o=window.showToast;window.showToast=function(m){window.__toasts.push(String(m));return o&&o.apply(this,arguments);};})()")
def edit_btn(p, sid): return p.locator('#sessionsContent [data-test="pp-session-edit"][onclick*="\'%s\'"]' % sid)
def open_edit(p, sid):
    for i in range(4):   # الجدولُ يُعاد رسمه بعد كل حفظ (وتحديثٌ لحظي) — الزرُّ يُطلب من جديد
        try:
            b = edit_btn(p, sid); b.scroll_into_view_if_needed(timeout=3000); b.click(timeout=3000); break
        except Exception:
            if i == 3: raise
            p.wait_for_timeout(300)
    p.wait_for_function("document.getElementById('sessEditModal').classList.contains('open')", timeout=W)
def rpcs(db): return [a for n, a in db.rpc_calls if n == 'session_edit']
def fu(db): return [a for n, a in db.rpc_calls if n == 'session_followup_edit']
def sess(db, sid): return next(x for x in db.rows('ledger_sessions') if x['id'] == sid)
def toasts(p): return p.evaluate("window.__toasts || []")

def s_edit(b, w=1366, h=768):
    db = mk_db(); ctx, p, errs = new_page(b, db, w, h); open_card(p)
    n_rows = p.evaluate("document.querySelectorAll('#sessionsContent tr[data-test=\"pp-session-row\"]').length")
    n_btn = p.evaluate("document.querySelectorAll('#sessionsContent [data-test=\"pp-session-edit\"]').length")
    ok('edit: زرُّ «تعديل» بكل صف', n_rows == 4 and n_btn == 4, (n_rows, n_btn))
    order = p.evaluate("(function(){var r=document.querySelector('#sessionsContent [data-test=\"pp-session-edit\"]').closest('.sy-acts');return [].map.call(r.children,function(x){return x.getAttribute('data-slot')})})()")
    ok('edit: «تعديل» قبل «حذف» بنفس الصف', order[-2:] == ['3', '4'], order)
    open_edit(p, 'S1')
    v = p.evaluate("({prov:document.getElementById('seProvider').value, opts:[].map.call(document.getElementById('seProvider').options,function(o){return o.value}), cost:document.getElementById('seCost').value, date:document.getElementById('seDate').value, max:document.getElementById('seDate').max, dis:document.getElementById('seDate').disabled, costShown:getComputedStyle(document.getElementById('seCostGroup')).display!=='none', hints:document.getElementById('seHints').innerText, head:document.getElementById('seHead').innerText})")
    ok('edit: النافذةُ بقيم الجلسة (الطبيب · السعر · التاريخ)', v['prov'] == 'D0' and v['cost'] == '100000' and v['date'] == day(-3) and v['costShown'] and not v['dis'], v)
    ok('edit: المنتقي بالأطباء الفعّالين وحدهم', v['opts'] == ['D0', 'D1'], v['opts'])
    ok('edit: المنجزةُ لا تقبل تاريخاً مستقبلياً (max = اليوم)', v['max'] == day(0), v['max'])
    ok('edit: تلميحُ المدفوع منها', '💳' in v['hints'] and '100,000' in v['hints'], v['hints'])
    ok('edit: رأسُ النافذة بالعلاج والسن والحالة', 'قلع' in v['head'] and '24' in v['head'] and 'منجز' in v['head'], v['head'])
    p.select_option('#seProvider', 'D1'); p.fill('#seCost', '80000'); p.click('#seSaveBtn')
    ok('edit: نداءٌ ذرّيٌّ واحد', until(p, lambda: len(rpcs(db)) == 1), db.rpc_calls[-3:])
    a = rpcs(db)[0]
    ok('edit: النداءُ يحمل المتغيّرَ وحده (السعر والطبيب لا التاريخ) وصفَّ المخطّط', a.get('p_id') == 'S1' and a.get('p_cost') == 80000 and a.get('p_date') is None and a.get('p_provider') == 'D1'
       and a.get('p_set_provider') is True and a.get('p_ts_surface') == 'WHOLE' and a.get('p_ts_key') == 'extracted', a)
    ok('edit: النافذةُ أُغلقت ورسالةُ نجاح', until(p, lambda: not p.evaluate("document.getElementById('sessEditModal').classList.contains('open')") and any('حُفظ تعديل الجلسة' in t for t in toasts(p))), toasts(p))
    s1 = sess(db, 'S1')
    ok('edit: الجلسةُ بالقاعدة بالطبيب والسعر الجديدين', s1['provider_id'] == 'D1' and s1['cost'] == 80000, s1)
    ok('edit: صفُّ المخطّط يتبع الطبيب', next(t for t in db.rows('teeth_status') if t['tooth_num'] == '24')['provider_id'] == 'D1')
    def splits_ok():
        sp = [x for x in db.rows('payment_splits') if x['payment_id'] == 'PAY1']
        s1sp = [x for x in sp if x.get('session_id') == 'S1']
        return abs(sum(float(x['amount']) for x in sp) - 150000) < 0.01 and len(s1sp) == 1 and abs(float(s1sp[0]['amount']) - 80000) < 0.01 and s1sp[0]['provider_id'] == 'D1'
    ok('edit: التوزيعُ أُعيد بناؤه: الجلسةُ 80,000 بطبيبها الجديد والدفعةُ كاملة (الفرقُ رصيد)', until(p, splits_ok), db.rows('payment_splits'))
    unearned = sum(float(x['amount']) for x in db.rows('payment_splits') if x.get('is_unearned'))
    ok('edit: الفرقُ 20,000 صار رصيداً للمريض', abs(unearned - 20000) < 0.01, db.rows('payment_splits'))
    row = p.evaluate("(function(){var b=document.querySelector('#sessionsContent [data-test=\"pp-session-edit\"][onclick*=\"S1\"]');var tr=b.closest('tr');return tr.innerText})()")
    ok('edit: الجدولُ يعرض السعرَ والطبيبَ الجديدين', '80,000' in row and 'سامر' in row, row)
    aud = [w for w in db.writes if w[0] == 'audit_log']
    ok('edit: سجلُّ النشاطات بالقديم والجديد', any((w[2] or {}).get('action_type') == 'session.edit' and 'السعر: 100,000 ← 80,000' in json.dumps(w[2], ensure_ascii=False) for w in aud), [w[2] for w in aud][-1:] if aud else 'no audit')
    # بلا تغيير ⇒ لا نداء
    open_edit(p, 'S1'); p.click('#seSaveBtn'); p.wait_for_timeout(400)
    ok('edit: حفظٌ بلا تغيير لا ينادي القاعدة', len(rpcs(db)) == 1 and not p.evaluate("document.getElementById('sessEditModal').classList.contains('open')"))
    ok('edit: صفرُ خطأ JS', not errs, errs[:3])
    ctx.close()

def s_rules(b):
    db = mk_db(manual=True); ctx, p, errs = new_page(b, db); open_card(p)
    open_edit(p, 'S2')
    r = p.evaluate("({dis:document.getElementById('seDate').disabled, h:document.getElementById('seHints').innerText})")
    ok('rules: مخطّطةٌ مربوطة بموعد ⇒ التاريخُ مقفلٌ بتلميحه', r['dis'] and 'موعدها' in r['h'], r)
    p.click('#sessEditModal .modal-close')
    open_edit(p, 'S3')
    r = p.evaluate("({cost:getComputedStyle(document.getElementById('seCostGroup')).display, h:document.getElementById('seHints').innerText, prov:getComputedStyle(document.getElementById('seProvGroup')).display})")
    ok('rules: جلسةُ المتابعة بلا حقل سعر وبطبيبها', r['cost'] == 'none' and 'متابعة' in r['h'] and r['prov'] != 'none', r)
    p.fill('#seDate', day(-2)); p.click('#seSaveBtn')
    ok('rules: المتابعة: التاريخُ يُعدَّل بلا سعر', until(p, lambda: len(fu(db)) == 1) and not rpcs(db) and 'p_cost' not in fu(db)[0] and fu(db)[0].get('p_date') == day(-2) and fu(db)[0].get('p_set_step') is False, fu(db))
    until(p, lambda: not p.evaluate("document.getElementById('sessEditModal').classList.contains('open')"))
    open_edit(p, 'S4')
    r = p.evaluate("({v:document.getElementById('seProvider').value, t:document.getElementById('seProvider').selectedOptions[0].text})")
    ok('rules: الطبيبُ المعطَّل يبقى بمنتقيه موسوماً', r['v'] == 'D2' and 'معطل' in r['t'], r)
    p.fill('#seCost', '-5'); p.click('#seSaveBtn'); p.wait_for_timeout(300)
    ok('rules: سعرٌ سالب يُرفض بلا نداء', len(rpcs(db)) == 0 and any('سعراً صحيحاً' in t for t in toasts(p)), toasts(p))
    p.fill('#seCost', '50000'); p.evaluate("document.getElementById('seDate').value = %s" % json.dumps(day(3))); p.click('#seSaveBtn'); p.wait_for_timeout(300)
    ok('rules: المنجزةُ بتاريخٍ مستقبلي تُرفض بلا نداء', len(rpcs(db)) == 0 and any('تاريخ مستقبلي' in t for t in toasts(p)), toasts(p))
    p.click('#sessEditModal .modal-close')
    open_edit(p, 'S1'); p.fill('#seCost', '30000'); p.click('#seSaveBtn')
    ok('rules: «توزيعٌ يدوي» من القاعدة برسالته والجلسةُ لم تتغيّر', until(p, lambda: any('توزيع يدوي' in t for t in toasts(p))) and sess(db, 'S1')['cost'] == 100000
       and p.evaluate("document.getElementById('sessEditModal').classList.contains('open')"), toasts(p))
    p.click('#sessEditModal .modal-close')
    p.evaluate("Object.defineProperty(navigator, 'onLine', { configurable: true, get: function(){ return false; } })")
    edit_btn(p, 'S1').click(); p.wait_for_timeout(300)
    ok('rules: بلا اتصال: لا تُفتح النافذة ورسالةُ السبب', not p.evaluate("document.getElementById('sessEditModal').classList.contains('open')") and any('اتصالاً بالإنترنت' in t for t in toasts(p)), toasts(p))
    ok('rules: صفرُ خطأ JS', not errs, errs[:3])
    ctx.close()

def s_payout(b):
    db = mk_db(payout=True); ctx, p, errs = new_page(b, db); open_card(p)
    open_edit(p, 'S1'); p.fill('#seCost', '90000'); p.click('#seSaveBtn')
    ok('payout: تحذيرُ الفترة المصروفة يظهر قبل الكتابة', until(p, lambda: p.evaluate("!!document.querySelector('.sy-dialog')")) and len(rpcs(db)) == 0)
    msg = p.evaluate("document.querySelector('.sy-dialog').innerText")
    ok('payout: التحذيرُ يسمّي الطبيب', 'د. أيهم' in msg and 'صُرفت' in msg, msg)
    p.click('.sy-dialog [data-sy-act="cancel"]'); p.wait_for_timeout(300)
    ok('payout: «إلغاء» لا يكتب شيئاً', len(rpcs(db)) == 0 and sess(db, 'S1')['cost'] == 100000)
    p.click('#seSaveBtn'); until(p, lambda: p.evaluate("!!document.querySelector('.sy-dialog')"))
    p.click('.sy-dialog [data-sy-act="ok"]')
    ok('payout: الموافقةُ تكتب', until(p, lambda: sess(db, 'S1')['cost'] == 90000), rpcs(db))
    ok('payout: صفرُ خطأ JS', not errs, errs[:3])
    ctx.close()

def s_perm(b):
    db = mk_db(); ctx, p, errs = new_page(b, db); open_card(p)
    cnt = lambda: p.evaluate("document.querySelectorAll('#sessionsContent [data-test=\"pp-session-edit\"]').length")
    p.evaluate("SyDentLock.getRole = function(){ return 'secretary'; }; SyDentLock.can = function(k, d){ return !!d; }; renderSessions();")   # دورٌ بلا تخصيص = افتراضيُّه
    ok('perm: السكرتيرةُ افتراضاً بلا زر تعديل والحذفُ باقٍ', cnt() == 0 and p.evaluate("document.querySelectorAll('#sessionsContent [onclick^=\"delSession(\"]').length") == 4)
    p.evaluate("SyDentLock.getRole = function(){ return 'doctor'; }; renderSessions();")
    ok('perm: الطبيبُ افتراضاً بزر التعديل', cnt() == 4)
    p.evaluate("SyDentLock.getRole = function(){ return 'secretary'; }; SyDentLock.can = function(k, d){ return k === 'act.edit-session' ? true : !!d; }; renderSessions();")
    ok('perm: منحُ «تعديل جلسة» للسكرتيرة يُظهره', cnt() == 4)
    ctx.close()
    db = mk_db(level='read'); ctx, p, errs = new_page(b, db); open_card(p)
    vis = p.evaluate("[].filter.call(document.querySelectorAll('#sessionsContent [data-test=\"pp-session-edit\"]'),function(x){return x.offsetParent}).length")
    ok('perm: اشتراكٌ بوضع القراءة ⇒ الزرُّ مخفي', vis == 0, vis)
    ctx.close()

def s_looks(b, w, h, theme, lang):
    tag = 'looks[%d %s %s]' % (w, theme, lang)
    db = mk_db(); ctx, p, errs = new_page(b, db, w, h, theme, lang); open_card(p)
    inside = p.evaluate("""(function(){var out=[];document.querySelectorAll('#sessionsContent tr[data-test="pp-session-row"]').forEach(function(tr){ if (!tr.offsetParent) return;
        var card=document.getElementById('sessionsContent').getBoundingClientRect();
        var tpl=(tr.querySelector('.sy-acts').style.getPropertyValue('--sy-slots')||'');if(tpl.indexOf('[s3]')<0||tpl.indexOf('[s4]')<0)out.push('tpl '+tpl);
        var e3=tr.querySelector('.sy-acts [data-slot="3"]'),e4=tr.querySelector('.sy-acts [data-slot="4"]');
        if(e3&&e4){var a3=e3.getBoundingClientRect(),a4=e4.getBoundingClientRect();var ix=Math.min(a3.right,a4.right)-Math.max(a3.left,a4.left),iy=Math.min(a3.bottom,a4.bottom)-Math.max(a3.top,a4.top);if(ix>0.5&&iy>0.5)out.push('overlap');}
        ['3','4'].forEach(function(sl){var b=tr.querySelector('.sy-acts [data-slot="'+sl+'"]');if(!b){out.push('missing '+sl);return;}var r=b.getBoundingClientRect();
          if(!(r.width>20&&r.left>=card.left-0.5&&r.right<=card.right+0.5))out.push(sl+':'+Math.round(r.left)+'-'+Math.round(r.right)+' card '+Math.round(card.left)+'-'+Math.round(card.right));});});
        return {bad:out, doc:document.documentElement.scrollWidth, vw:document.documentElement.clientWidth};})()""")
    ok(tag + ': «تعديل» و«حذف» داخل البطاقة بكل صف ولا تمريرَ أفقي للصفحة', not inside['bad'] and inside['doc'] <= inside['vw'] + 1, inside)
    open_edit(p, 'S1'); p.wait_for_timeout(250)
    box = p.evaluate("(function(){var r=document.querySelector('#sessEditModal .modal-box').getBoundingClientRect();var s=document.getElementById('seSaveBtn').getBoundingClientRect();return {l:r.left,r:r.right,vw:innerWidth,save:[s.left>=r.left-0.5,s.right<=r.right+0.5,s.width>40]}})()")
    ok(tag + ': النافذةُ وزرُّ الحفظ داخل الشاشة', box['l'] >= -0.5 and box['r'] <= box['vw'] + 0.5 and all(box['save']), box)
    if lang == 'en':
        txt = p.evaluate("""(function(){var m=document.querySelector('#sessEditModal .modal-box').cloneNode(true);
            m.querySelectorAll('#seHead b, #seProvider').forEach(function(x){x.remove()});   /* اسمُ العلاج وأسماءُ الأطباء بياناتُ العيادة */
            return m.innerText})()""")
        import re
        ok(tag + ': لا نصَّ عربياً بالنافذة (خارج بيانات العيادة)', not re.search(r'[؀-ۿ]', txt), txt)
        ok(tag + ': عنوانُ النافذة وزرُّها بالإنجليزية', 'Edit session' in txt and 'Save changes' in txt, txt)
    ok(tag + ': صفرُ خطأ JS', not errs, errs[:3])
    ctx.close()

SCEN = {'edit': lambda b: s_edit(b), 'rules': s_rules, 'payout': s_payout, 'perm': s_perm,
        'looks': lambda b: [s_looks(b, *a) for a in ((390, 844, 'dark', 'en'), (1280, 800, 'light', 'ar'), (1366, 768, 'dark', 'ar'), (390, 844, 'light', 'ar'))]}
PP = 'patient-profile.html'
MUTANTS = [
    ('الزرُّ غائب', 'edit', PP, "data-test=\"pp-session-edit\" onclick=\"sessEditOpen(", "data-test=\"pp-session-edit-x\" onclick=\"sessEditOpen("),
    ('بلا إعادة توزيع', 'edit', PP, "  await reallocatePatientFunds();   /* مثل الحذف", "  /* M */   /* مثل الحذف"),
    ('السعرُ يُرسل دائماً', 'edit', PP, "p_id: id, p_cost: costCh ? newCost : null, p_date: dateCh ? newDate : null,", "p_id: id, p_cost: newCost, p_date: newDate,"),
    ('التاريخُ غير مقفل للمخطّطة بموعد', 'rules', PP, "var dateLocked = st === 'planned' && !!s.appointment_id;", "var dateLocked = false;"),
    ('المتابعةُ بحقل سعر', 'rules', PP, "document.getElementById('seCostGroup').style.display = isChild ? 'none' : '';", "document.getElementById('seCostGroup').style.display = '';"),
    ('بلا فحص الاتصال', 'rules', PP, "  if (window.navigator && window.navigator.onLine === false) { showToast('📡 تعديل الجلسة يحتاج اتصالاً بالإنترنت'); return; }\n  var s = (sessions", "  var s = (sessions"),
    ('بلا تحذير الفترة المصروفة', 'payout', PP, "  if (hits.length) {", "  if (false) {"),
    ('الصلاحيةُ للجميع', 'perm', PP, "return !!L.can('act.edit-session', r === 'owner' || r === 'doctor');", "return true;"),
    ('النافذةُ أعرض من الهاتف', 'looks', 'patient-profile.css', "#sessEditModal select{width:100%;}", "#sessEditModal select{width:100%;} #sessEditModal .modal-box{min-width:900px !important;}"),
    ('الأزرارُ بلا خانةٍ رابعة (الحذفُ فوق التعديل)', 'looks', PP, ", 4: 'var(--ss4, 80px)' });", " });"),
]

if __name__ == '__main__':
    with sync_playwright() as pw:
        b = pw.chromium.launch()
        if not SELF:
            only = [a for a in sys.argv[1:] if a in SCEN]
            for k in (only or SCEN):
                try: SCEN[k](b)
                except Exception as e: ok(k + ': السيناريو أكمل بلا استثناء', False, repr(e)[:300])
                while CTXS:
                    try: CTXS.pop().close()
                    except Exception: pass
            b.close()
            for f in FAILS: print('FAIL', f)
            print(('✅' if not FAILS else '❌') + ' تعديل الجلسة على الصفحات الحقيقية: ' + str(N[0] - len(FAILS)) + '/' + str(N[0]) + ((' — ' + ' ‖ '.join(str(f)[:160] for f in FAILS[:4])) if FAILS else ''))
            sys.exit(0 if not FAILS else 1)
        bit = 0; alive = []
        dead = [t for t, sc, f, a, r in MUTANTS if a not in open(os.path.join(ROOT, f), encoding='utf-8').read()]
        if dead:
            for t in dead: print('  ✗ طفرةٌ بلا مرساة:', t)
            print('❌ تعديل الجلسة على الصفحات الحقيقية: %d طفرة بلا مرساة' % len(dead)); sys.exit(1)
        for title, scen, fname, a, r in MUTANTS:
            MUT.clear(); MUT[fname] = (a, r); FAILS.clear(); N[0] = 0
            try: SCEN[scen](b)
            except Exception as e: FAILS.append('exception ' + repr(e)[:120])
            while CTXS:
                try: CTXS.pop().close()
                except Exception: pass
            if FAILS: bit += 1
            else: print('  ✗ طفرةٌ لم تعضّ:', title); alive.append(title)
        b.close()
        print(('✅' if bit == len(MUTANTS) else '❌') + ' تعديل الجلسة على الصفحات الحقيقية: %d/%d طفرات تعضّ' % (bit, len(MUTANTS)) + ((' — لم تعضّ: ' + ' ‖ '.join(alive)) if alive else ''))
        sys.exit(0 if bit == len(MUTANTS) else 1)
