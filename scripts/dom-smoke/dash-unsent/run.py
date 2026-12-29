#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""v1176 (29/12/2026) — طلباتُ المخبر غير المُرسَلة ببطاقة المخابر بلوحة التحكم، بمتصفحٍ حقيقي فوق القاعدة الوهمية (e2e/backend.py).
  dash  — المجموعةُ فوق النشطة: الأقدمُ أولاً (3) والعددُ الكامل · لا تزاحم الخمسة النشطة ولا تدخل «متأخر» · بلا مسودّات ⇒ لا مجموعة ·
          مسودّاتٌ وحدها ⇒ لا «لا توجد طلبات» · نصٌّ خبيث يُعرض نصّاً · فشلُ قراءتها لا يُسقط البطاقة
  link  — «عرضها» والصفُّ ⇒ صفحةُ المخابر على «مسودّات» وزرُّ «تم التسليم للمخبر» ظاهر · filter مجهول ⇒ «الكل»
  looks — هاتف/حاسوب · فاتح/داكن · عربي/إنجليزي: بلا فيض وبلا أخطاء JS
--self-test: كلُّ طفرةٍ (ملفٌّ يُخدَّم معدَّلاً) يجب أن تُسقط سيناريو."""
import os, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'e2e'))
try:
    from playwright.sync_api import sync_playwright
except ImportError:
    print('⏭️  playwright غير مثبت — تخطّي مثبت المخابر غير المُرسَلة بلوحة التحكم'); sys.exit(0)
from backend import *
SELF = '--self-test' in sys.argv
PORT = 8901 + (1 if SELF else 0)
serve(PORT)
BASE = 'http://127.0.0.1:%d/' % PORT
FAILS, N, MUT = [], [0], {}
SHOTS = os.environ.get('DUS_SHOTS')
class Bite(Exception): pass
def ok(tag, c, info=''):
    N[0] += 1
    if not c:
        FAILS.append(tag + (' — ' + str(info)[:300] if info != '' else ''))
        if SELF: raise Bite(tag)

def lo(i, status, created, due=None, name='تاج زركون'):
    return {'id': i, 'doctor_id': UID, 'patient_id': 'P1', 'session_id': None, 'tooth_num': 24, 'lab_id': 'L1', 'lab_name': 'مخبر الشام', 'work_type': name, 'treatment_key': 'crown',
            'cost': 100000, 'currency': 'SYP', 'status': status, 'date_sent': None if status == 'draft' else created[:10], 'date_due': due, 'created_at': created}
def mk_db(drafts=5, active=6, evil=False):
    db = base_db()
    db.t['labs'] = [{'id': 'L1', 'doctor_id': UID, 'name': 'مخبر الشام', 'is_active': True}]
    rows = [lo('A%d' % k, 'sent', '2026-11-1%dT10:00:00Z' % k, '2099-01-0%d' % (k + 1), 'نشط%d' % k) for k in range(active)]
    # تُزرع معكوسةً كي يثبت الترتيبُ لا الإدراج؛ أقدمُها باستحقاقٍ فات (لا يُعدّ «متأخر»)
    for k in reversed(range(drafts)):
        rows.append(lo('D%d' % k, 'draft', '2026-12-2%dT10:00:00Z' % k, '2026-12-01' if k == 0 else None, ('<img src=x onerror="window.__xss=1">' if evil and k == 0 else 'مسودة%d' % k)))
    db.t['lab_orders'] = rows
    return db

def ctx_for(b, db, w=1366, h=768, theme='light', lang='ar', fail_drafts=False):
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
    if fail_drafts:
        ctx.route(lambda u: '/rest/v1/lab_orders' in u and 'status=eq.draft' in u, lambda rt: rt.fulfill(status=500, content_type='application/json', body='{"message":"boom"}'))
    return ctx
def page(b, db, url, ready, w=1366, h=768, theme='light', lang='ar', **k):
    ctx = ctx_for(b, db, w, h, theme, lang, **k)
    p = ctx.new_page(); p.set_default_timeout(15000); errs = []
    p.on('pageerror', lambda e: errs.append(str(e)[:300]))
    p.goto(BASE + url); p.wait_for_function(ready, timeout=25000); p.wait_for_timeout(700)
    return ctx, p, errs
DASH_READY = "()=>{var e=document.getElementById('dashLabsList'); return !!e && e.innerHTML.length>20;}"
LABS_READY = "()=>typeof allOrders!=='undefined' && Array.isArray(allOrders) && allOrders.length>0 && document.querySelectorAll('#ordersTable tr, tbody tr').length>0"
STATE = """()=>{var l=document.getElementById('dashLabsList'), u=l.querySelector('.lab-unsent'), n=document.getElementById('dashLabsUnsentN'), b=document.getElementById('labsOverdueBadge');
  var nm=function(a){return a.innerText.replace(/\\s+/g,' ');};
  return {n:n?n.textContent:null, head:(l.querySelector('.lab-unsent-head')||{}).innerText||'', unsent:u?[...u.querySelectorAll('.lab-item')].map(nm):[], hrefs:u?[...u.querySelectorAll('.lab-item')].map(a=>a.getAttribute('href')):[],
    active:[...l.children].filter(x=>x.classList.contains('lab-item')).map(nm), first:l.firstElementChild?l.firstElementChild.className:'', text:l.innerText, late:b.style.display!=='none', headHref:((l.querySelector('.lab-unsent-head a')||{getAttribute(){}}).getAttribute('href'))};}"""

def dash(b):
    ctx, p, errs = page(b, mk_db(), 'index.html', DASH_READY); s = p.evaluate(STATE)
    ok('dash: the group is first in the card with the full count (5, not the 3 shown)', s['first'] == 'lab-unsent-head' and s['n'] == '5' and 'لم تُسلَّم للمخبر بعد' in s['head'], s)
    ok('dash: three rows, the oldest first', len(s['unsent']) == 3 and [('مسودة%d' % k) in s['unsent'][k] for k in range(3)] == [True] * 3, s['unsent'])
    ok('dash: each row says «not sent» and when it was registered', all('مسودة — لم تُرسل' in x and 'سُجّل:' in x for x in s['unsent']) and '2026-12-20' in s['unsent'][0], s['unsent'])
    ok('dash: the five active orders keep their places', len(s['active']) == 5 and all('نشط' in x and 'سُجّل' not in x for x in s['active']), s['active'])
    ok('dash: an unsent order is never «late», even past its due date', s['late'] is False and '⚠️' not in s['unsent'][0], s)
    ok('dash: rows and «عرضها» lead to the labs page on «مسودّات»', set(s['hrefs']) == {'labs.html?filter=draft'} and s['headHref'] == 'labs.html?filter=draft', s)
    ok('dash: every date is isolated left-to-right (2026-12-01, not flipped)', p.evaluate("()=>{var d=[...document.querySelectorAll('#dashLabsList span')].filter(x=>!x.children.length && /^\\d{4}-\\d\\d-\\d\\d$/.test(x.textContent)); return d.length>=9 && d.every(x=>x.dir==='ltr');}"))
    ok('dash: no JS error', not errs, errs[:3]); ctx.close()
    ctx, p, errs = page(b, mk_db(0), 'index.html', DASH_READY); s = p.evaluate(STATE)
    ok('dash: nothing unsent ⇒ no group, the card as it was', s['n'] is None and not s['unsent'] and len(s['active']) == 5, s); ctx.close()
    ctx, p, errs = page(b, mk_db(2, 0), 'index.html', DASH_READY); s = p.evaluate(STATE)
    ok('dash: only unsent orders ⇒ they show, without «no orders»', s['n'] == '2' and len(s['unsent']) == 2 and 'لا توجد' not in s['text'], s); ctx.close()
    ctx, p, errs = page(b, mk_db(0, 0), 'index.html', DASH_READY); s = p.evaluate(STATE)
    ok('dash: no orders at all ⇒ the same empty line', 'لا توجد طلبات مخابر نشطة' in s['text'], s); ctx.close()
    ctx, p, errs = page(b, mk_db(1, 1, evil=True), 'index.html', DASH_READY)
    ok('dash: free text is shown as text, never run', p.evaluate("()=>!window.__xss && !document.querySelector('#dashLabsList img') && document.getElementById('dashLabsList').innerText.indexOf('<img')>-1")); ctx.close()
    ctx, p, errs = page(b, mk_db(), 'index.html', DASH_READY, fail_drafts=True); s = p.evaluate(STATE)
    ok('dash: a failed read of the unsent orders leaves the rest of the card', s['n'] is None and len(s['active']) == 5 and not errs, (s, errs[:2])); ctx.close()

def link(b):
    ctx, p, errs = page(b, mk_db(), 'index.html', DASH_READY)
    p.click('#dashLabsList .lab-unsent .lab-item'); p.wait_for_function(LABS_READY, timeout=25000); p.wait_for_timeout(700)
    q = """()=>({url:location.pathname+location.search, on:[...document.querySelectorAll('.filter-btn.active')].map(x=>x.dataset.filter), f:currentFilter,
      ids:[...new Set([...document.querySelectorAll('button')].map(x=>((x.getAttribute('onclick')||'').match(/advanceLabOrder\\('([^']+)'\\)/)||[])[1]).filter(Boolean))].sort(),
      lbl:[...document.querySelectorAll('button')].filter(x=>/advanceLabOrder/.test(x.getAttribute('onclick')||'') && x.offsetParent).map(x=>x.innerText.trim())})"""
    s = p.evaluate(q)
    ok('link: the labs page opens on «مسودّات», one filter lit', s['url'].endswith('labs.html?filter=draft') and s['on'] == ['draft'] and s['f'] == 'draft', s)
    ok('link: only the unsent orders, each with «تم التسليم للمخبر» on its row', s['ids'] == ['D%d' % k for k in range(5)] and len(s['lbl']) >= 5 and all('تم التسليم للمخبر' in x for x in s['lbl']), s)
    p.click('.filter-btn[data-filter="all"]'); p.wait_for_timeout(300); s = p.evaluate(q)
    ok('link: the other filters still work from there', s['on'] == ['all'] and len(s['ids']) > 5, s)
    ok('link: no JS error', not errs, errs[:3]); ctx.close()
    for bad in ('nope', '%22%5D%3Cimg%3E', ''):
        ctx, p, errs = page(b, mk_db(), 'labs.html?filter=' + bad, LABS_READY); s = p.evaluate(q)
        ok('link: an unknown filter «%s» ⇒ «الكل»' % bad, s['on'] == ['all'] and s['f'] == 'all' and not errs, (s, errs[:2])); ctx.close()

def looks(b):
    for (w, h, theme, lang, nm) in ((390, 844, 'light', 'ar', 'phone-light-ar'), (360, 740, 'dark', 'en', 'phone-dark-en'), (1366, 768, 'dark', 'ar', 'laptop-dark-ar'), (1366, 768, 'light', 'en', 'laptop-light-en')):
        ctx, p, errs = page(b, mk_db(), 'index.html', DASH_READY, w, h, theme, lang)
        g = p.evaluate("""()=>{var c=document.getElementById('dashLabsCard'), r=c.getBoundingClientRect(); c.scrollIntoView({block:'start'});
          return {in:[...c.querySelectorAll('.lab-unsent-head, .lab-unsent-head a, .lab-item, .lab-status')].every(x=>{var q=x.getBoundingClientRect(); return q.left>=r.left-1 && q.right<=r.right+1 && q.width>0;}),
            page: document.documentElement.scrollWidth<=window.innerWidth+1, text: c.innerText};}""")
        ok(nm + ': the group stays inside the card, no page overflow', g['in'] and g['page'], g)
        if lang == 'en': ok(nm + ': the group reads in English', all(x in g['text'] for x in ('Not handed to the lab yet', 'View', 'Registered:', 'Draft — not sent')), g['text'])
        ok(nm + ': no JS error', not errs, errs[:3])
        if SHOTS: p.wait_for_timeout(300); p.locator('#dashLabsCard').screenshot(path=os.path.join(SHOTS, nm + '.png'))
        ctx.close()

MUTANTS = [
    ('index.html', "{ count: 'exact' })\n      .eq('doctor_id', uid)\n      .eq('status', 'draft')", "{})\n      .eq('doctor_id', uid)\n      .eq('status', 'draft')"),
    ('index.html', ".order('created_at', { ascending: true })\n      .limit(3));", ".order('created_at', { ascending: false })\n      .limit(3));"),
    ('index.html', "if (!orders.length && !drafts.length) {", "if (!orders.length) {"),
    ('index.html', "(isDraft ? 'labs.html?filter=draft' : 'patient-profile.html?id=' + lo.patient_id)", "('patient-profile.html?id=' + lo.patient_id)"),
    ('index.html', "const overdue = lo.date_due && lo.date_due < todayIso && (lo.status === 'sent'", "const overdue = lo.date_due && lo.date_due < todayIso && (isDraft || lo.status === 'sent'"),
    ('index.html', "labEsc(lo.work_type || '—')", "(lo.work_type || '—')"),
    ('labs.html', "  currentFilter = f;\n  bs.forEach", "  bs.forEach"),
    ('labs.html', "b.classList.toggle('active', b === hit);", "if (b === hit) b.classList.add('active');"),
    ('labs.html', "  if (!hit) return;\n  currentFilter = f;", "  currentFilter = f;"),
]
with sync_playwright() as pw:
    b = pw.chromium.launch()
    if not SELF:
        dash(b); link(b); looks(b)
        for f in FAILS: print('FAIL ' + f)
        print(('✅' if not FAILS else '❌') + ' dash-unsent: %d/%d على الصفحات الحقيقية' % (N[0] - len(FAILS), N[0]))
        b.close(); sys.exit(1 if FAILS else 0)
    bit = 0
    for f, a, r in MUTANTS:
        if a not in open(os.path.join(ROOT, f), encoding='utf-8').read(): print('❌ طفرةٌ بلا مرساة: ' + f + ' :: ' + a[:60]); continue
        MUT.clear(); MUT[f] = (a, r); FAILS.clear()
        try: dash(b); link(b)
        except Bite: pass
        except Exception as e: print('⚠️ ' + str(e)[:200]); FAILS.append('exception')
        if FAILS: bit += 1
        else: print('❌ طفرةٌ لم تعضّ: ' + f + ' :: ' + a[:60])
    b.close()
    print(('✅' if bit == len(MUTANTS) else '❌') + ' dash-unsent --self-test: %d/%d طفرات تعضّ' % (bit, len(MUTANTS)))
    sys.exit(0 if bit == len(MUTANTS) else 1)
