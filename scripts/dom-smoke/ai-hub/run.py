#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""مركزُ «🤖 المساعد الذكي» على اللوحة الحقيقية بمتصفحٍ حقيقي (عُدّة ../e2e/backend.py) — ينقر كما ينقر الطبيب.
بلاغُ المالك (27/12/2026): «توليد المنشور» لا يفعل شيئاً — متغيّرُ القفل بلا تعريف فترمي الدالةُ قبل أي طلب وبلا رسالة.
  post   — موضوعٌ حرّ ⇒ طلبٌ واحد بحمولته الأربعة · الناتجُ بمربعه · الزرُّ يعود · نقرتان متتاليتان = طلبٌ واحد ·
           بلا موضوع ⇒ تنبيهٌ بلا طلب · فشلُ الخادم ⇒ رسالةٌ ظاهرة والزرُّ يعمل ثانيةً
  tabs   — «ملخّص اليوم» و«اسأل بياناتك» يرسلان ويعرضان جواباً
  looks  — هاتف/حاسوب × فاتح/داكن × عربي/إنجليزي: التوليدُ يعمل · الأزرارُ داخل البطاقة · لا تمريرَ أفقي
--self-test: كلُّ طفرةٍ (الصفحةُ تُخدَّم معدَّلةً) يجب أن تُسقط سيناريوها."""
import os, sys, json, time
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, '..', 'e2e')); sys.path.insert(0, os.path.join(HERE, '..'))
try:
    from playwright.sync_api import sync_playwright
except ImportError:
    print('⏭️  playwright غير مثبت — تخطّي مثبت المساعد الذكي'); sys.exit(0)
from backend import *
SELF = '--self-test' in sys.argv
SHOTS = os.environ.get('SY_SHOTS')
PORT = 8990 + (1 if SELF else 0)
serve(PORT)
BASE = 'http://127.0.0.1:%d/' % PORT
FAILS, N, CTXS, MUT = [], [0], [], {}
W = 5000 if SELF else 15000
TOPIC, POST = 'صعوبات المعالجات اللبية', 'علاج العصب خطوةٌ تحفظ السن الطبيعي.\nراجع طبيبك عند أي ألم مستمر.\n#صحة_الفم #dentalcare'
class Bite(Exception): pass
def ok(tag, c, info=''):
    N[0] += 1
    if not c:
        FAILS.append(tag + (' — ' + str(info)[:240] if info != '' else ''))
        if SELF: raise Bite(tag)
def until(p, fn, ms=W):
    t = time.time() + ms / 1000.0
    while time.time() < t:
        try:
            if fn(): return True
        except Exception: pass
        p.wait_for_timeout(80)
    return False
CORS = {'access-control-allow-origin': '*', 'access-control-allow-headers': '*'}
def dash(b, w=1366, h=768, theme='light', lang='ar', mode=None):
    """mode: قاموسٌ يغيّره السيناريو — status للخادم · delay بالثواني."""
    db = base_db(); db.t['clinic_settings'][0]['ai_features_enabled'] = True
    ctx = context(b, db, w, h, theme=theme, lang=lang); CTXS.append(ctx)
    calls = []; mode = mode if mode is not None else {}
    def page_mut(rt):
        if MUT and rt.request.url.split('?')[0].endswith('/index.html'):
            src = open(os.path.join(ROOT, 'index.html'), encoding='utf-8').read()
            if MUT['a'] not in src: raise RuntimeError('طفرةٌ بلا مرساة')
            return rt.fulfill(status=200, content_type='text/html; charset=utf-8', body=src.replace(MUT['a'], MUT['r'], 1))
        return rt.fallback()
    ctx.route('http://127.0.0.1:%d/**' % PORT, page_mut)
    def ai(rt):
        if rt.request.method == 'OPTIONS': return rt.fulfill(status=200, headers=CORS, body='ok')
        q = json.loads(rt.request.post_data or '{}'); calls.append(q)
        if mode.get('delay'): time.sleep(mode['delay'])
        if mode.get('status'): return rt.fulfill(status=mode['status'], headers=CORS, content_type='application/json', body='{"error":"ai_upstream_error"}')
        txt = {'health_content': POST, 'daily_digest': 'يومٌ هادئ بلا مواعيد.', 'nl_analytics': 'new_patients'}.get(q.get('feature'), '')
        return rt.fulfill(status=200, headers=CORS, content_type='application/json', body=json.dumps({'text': txt}))
    ctx.route('**/functions/v1/ai-assist', ai)
    p = ctx.new_page(); p.set_default_timeout(W); errs = []
    p.on('pageerror', lambda e: errs.append(str(e)[:200]))
    p.goto(BASE + 'index.html', wait_until='domcontentloaded')
    p.wait_for_selector('#aiHubCard', state='visible'); p.wait_for_function('typeof window.showToast === "function"')
    p.evaluate("(function(){window.__t=[];var o=window.showToast;window.showToast=function(m){window.__t.push(String(m));return o.apply(this,arguments);};})()")
    return p, calls, errs, mode
def open_post(p):
    p.click('#aiHubCard .aih-tab[data-tab="post"]'); p.wait_for_selector('#hcGenBtn', state='visible')
def val(p): return p.eval_on_selector('#hcResult', 'e=>e.value')
def toasts(p): return p.evaluate('window.__t.join(" | ")')

def s_post(b):
    p, calls, errs, mode = dash(b); open_post(p)
    p.select_option('#hcTopic', '_other'); p.select_option('#hcPlatform', 'فيسبوك'); p.select_option('#hcTone', 'مهنية')
    p.click('#hcGenBtn'); p.wait_for_timeout(300)
    ok('بلا موضوع: تنبيهٌ بلا طلب', 'اكتب موضوع المنشور' in toasts(p) and not calls, (toasts(p), calls, errs))
    p.fill('#hcTopicOther', TOPIC); label = p.inner_text('#hcGenBtn'); mode['delay'] = 0.4
    p.evaluate("(function(){var b=document.getElementById('hcGenBtn');b.click();hcGenerate();})()")
    ok('الناتجُ وصل المربع', until(p, lambda: val(p) == POST), (val(p), errs))
    ok('طلبٌ واحد لنقرتين', len(calls) == 1, calls)
    ok('الحمولةُ أربعةُ حقولٍ عامة', calls and calls[0] == {'feature': 'health_content', 'input': {'topic': TOPIC, 'platform': 'فيسبوك', 'tone': 'مهنية', 'clinic_name': 'عيادة النور'}}, calls)
    ok('تنبيهُ الجاهزية', 'جهز المنشور' in toasts(p), toasts(p))
    ok('الزرُّ عاد', until(p, lambda: p.is_enabled('#hcGenBtn') and p.inner_text('#hcGenBtn') == label, 3000), p.inner_text('#hcGenBtn'))
    mode.clear(); mode['status'] = 502; p.fill('#hcResult', ''); p.click('#hcGenBtn')
    ok('فشلُ الخادم يُقال', until(p, lambda: 'تعذّر التوليد' in toasts(p)), toasts(p))
    ok('والزرُّ يعود بعد الفشل', until(p, lambda: p.is_enabled('#hcGenBtn'), 3000))
    mode.clear(); p.click('#hcGenBtn'); ok('والمحاولةُ التالية تنجح', until(p, lambda: val(p) == POST), (val(p), errs))
    ok('صفرُ خطأ JS', not errs, errs)
def s_tabs(b):
    p, calls, errs, _ = dash(b)
    p.click('#aiHubCard .aih-tab[data-tab="digest"]'); p.click('#aiDailyBtn')
    ok('ملخّصُ اليوم', until(p, lambda: 'يومٌ هادئ' in p.inner_text('#aiDailyOut')), (calls, errs))
    p.click('#aiHubTabNl'); p.wait_for_selector('#nlQ', state='visible')
    p.fill('#nlQ', 'كم مريضاً جديداً سجّلنا هذا الشهر؟'); p.press('#nlQ', 'Enter')
    ok('اسأل بياناتك: السؤالُ أُرسل', until(p, lambda: any(c['feature'] == 'nl_analytics' for c in calls)), (calls, errs))
    ok('اسأل بياناتك: جوابٌ ظاهر', until(p, lambda: p.is_visible('#nlOut') and 'المرضى الجدد' in p.inner_text('#nlOut')), (p.inner_text('#nlOut'), errs))
    ok('صفرُ خطأ JS بالتبويبين', not errs, errs)
def s_looks(b):
    for w, h in ((390, 844), (1366, 768)):
        for theme in ('light', 'dark'):
            for lang in ('ar', 'en'):
                t = '%d-%s-%s' % (w, theme, lang)
                p, calls, errs, _ = dash(b, w, h, theme, lang); open_post(p)
                p.select_option('#hcTopic', '_other'); p.fill('#hcTopicOther', TOPIC); p.click('#hcGenBtn')
                ok(t + ': يعمل', until(p, lambda: val(p) == POST), (calls, errs))
                p.wait_for_timeout(500)
                out = p.evaluate("""(function(){var c=document.getElementById('aiHubCard').getBoundingClientRect(),o=[];
                  document.querySelectorAll('#aiHubPanelPost button,#aiHubPanelPost select,#aiHubPanelPost textarea,#aiHubPanelPost input').forEach(function(e){var r=e.getBoundingClientRect();if(r.width&&(r.left<c.left-1||r.right>c.right+1))o.push(e.id||e.innerText);});
                  if(document.documentElement.scrollWidth>innerWidth+1)o.push('scroll-x');return o;})()""")
                ok(t + ': داخل البطاقة', not out, out)
                ok(t + ': صفرُ خطأ', not errs, errs)
                if SHOTS: p.eval_on_selector('#aiHubCard', 'e=>e.scrollIntoView({block:"start"})'); p.wait_for_timeout(300); p.screenshot(path=os.path.join(SHOTS, t + '.png'))
                CTXS.pop().close()
SCEN = {'post': s_post, 'tabs': s_tabs, 'looks': s_looks}
GUARD = 'if (_hcBusy) return;'
MUTS = [('القفلُ بلا تعريف (البلاغ)', 'var _hcBusy = false;', '', 'post'),
        ('لا قفلَ على النقرة الثانية', GUARD, '', 'post'),
        ('القفلُ لا يُفكّ', '_hcBusy = false;\n    btn.disabled = false;', 'btn.disabled = false;', 'post'),
        ('الفشلُ صامت', "showToast('⚠️ تعذّر التوليد — حاول مجدداً');", '', 'post')]
with sync_playwright() as pw:
    b = pw.chromium.launch()
    def run(name):
        try: SCEN[name](b)
        except Bite: raise
        except Exception as e:
            if SELF: raise Bite(str(e)[:160])
            FAILS.append(name + ' — ' + str(e)[:240])
        finally:
            while CTXS:
                try: CTXS.pop().close()
                except Exception: pass
    if SELF:
        alive = []
        for title, a, r, scen in MUTS:
            MUT.clear(); MUT.update(a=a, r=r)
            try: run(scen); alive.append(title)
            except Bite: pass
        b.close()
        for t in alive: print('❌ طفرةٌ نجت: ' + t)
        print(('⛔ %d طفرة نجت' % len(alive)) if alive else '✅ مثبت المساعد الذكي: %d طفرات كلُّها عضّت' % len(MUTS)); sys.exit(1 if alive else 0)
    for n in SCEN: run(n)
    b.close()
for f in FAILS: print('FAIL ' + f)
print('⛔ %d فشل من %d' % (len(FAILS), N[0]) if FAILS else '✅ المساعد الذكي بمتصفحٍ حقيقي: %d توكيداً' % N[0]); sys.exit(1 if FAILS else 0)
