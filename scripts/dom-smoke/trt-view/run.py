#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""v1192 (30/12/2026) — زرّا طريقة عرض قائمة العلاجات («قائمة» / «بطاقات») بصفحة العلاجات الحقيقية فوق القاعدة الوهمية.
  cards — بلا اختيار: البطاقات كما كانت (أكثر من عمود على اللابتوب)
  list  — «قائمة»: علاجٌ بكل سطر بعرض الشبكة، الصفُّ أقصر من بطاقته، الأزرارُ الثلاثة بسطرٍ واحد، بلا سحبٍ أفقي
  more  — «⋯ المزيد» بالقائمة لوحةٌ منسدلة مرئيةٌ كاملةً داخل الشاشة، وأزرارُها تعمل (نسخ يفتح نموذجه)
  click — النقرُ على الصفّ يفتح التعديل كما بالبطاقة
  keep  — الاختيارُ يُحفظ ويعود بعد إعادة التحميل · «بطاقات» تمسحه · قيمةٌ غريبة بالتخزين ⇒ البطاقات
  narrow— أضيق من 1200px: الزرّان مخفيان والقائمةُ لا تُطبَّق ولو كانت محفوظة · إنجليزي داكن: التسميتان مترجمتان
--self-test: كلُّ طفرةٍ يجب أن تُسقط سيناريو."""
import os, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'e2e'))
try:
    from playwright.sync_api import sync_playwright
except ImportError:
    print('⏭️  playwright غير مثبت — تخطّي مثبت طريقة عرض العلاجات'); sys.exit(0)
from backend import *
SELF = '--self-test' in sys.argv
PORT = 8961 + (1 if SELF else 0)
serve(PORT)
BASE = 'http://127.0.0.1:%d/' % PORT
FAILS, N, MUT = [], [0], {}
class Bite(Exception): pass
def ok(tag, c, info=''):
    N[0] += 1
    if not c:
        FAILS.append(tag + (' — ' + str(info)[:300] if info != '' else ''))
        if SELF: raise Bite(tag)

def page(b, w=1536, h=864, theme='light', lang='ar', stored=None, inactive=()):
    db = base_db()
    for i in inactive: db.t['treatments'][i]['is_active'] = False
    ctx = context(b, db, w, h, theme, lang)
    if stored is not None: ctx.add_init_script("try{ if(!sessionStorage.getItem('__tv')){ localStorage.setItem('sydent.treatments.view', %r); sessionStorage.setItem('__tv','1'); } }catch(e){}" % stored)
    def serve_mut(rt):
        name = rt.request.url.split('?')[0].split('/')[-1]
        if name in MUT:
            s = open(os.path.join(ROOT, name), encoding='utf-8').read(); a, r = MUT[name]
            if a not in s: raise RuntimeError('طفرةٌ بلا مرساة: ' + name)
            return rt.fulfill(status=200, content_type='text/html; charset=utf-8', body=s.replace(a, r, 1))
        return rt.fallback()
    ctx.route('http://127.0.0.1:%d/**' % PORT, serve_mut)
    p = ctx.new_page(); p.set_default_timeout(20000); errs = []
    p.on('pageerror', lambda e: errs.append(str(e)[:300]))
    load(p); return ctx, p, errs
def load(p):
    p.goto(BASE + 'treatments.html', wait_until='domcontentloaded')
    p.wait_for_function("document.querySelectorAll('#treatGrid .treat-card').length>3", timeout=30000); p.wait_for_timeout(700)
ST = """()=>{var g=document.getElementById('treatGrid'), cs=[...g.querySelectorAll('.treat-card')], c=cs[0], gb=g.getBoundingClientRect(), cb=c.getBoundingClientRect();
 var bt=[...c.querySelectorAll('.treat-actions > .sy-act, .treat-actions > .trt-more > summary')].map(x=>Math.round(x.getBoundingClientRect().top));
 return {cols:getComputedStyle(g).gridTemplateColumns.split(' ').length, full: Math.abs(cb.width-gb.width)<2, h:Math.round(cb.height), maxH:Math.max.apply(null,cs.map(x=>Math.round(x.getBoundingClientRect().height))),
   bar:(function(){var r=c.querySelector('.treat-color-bar').getBoundingClientRect(); return [Math.round(r.width),Math.round(r.height)]})(),
   oneLine: bt.length===3 && Math.max.apply(null,bt)-Math.min.apply(null,bt)<=2, pageOver: document.documentElement.scrollWidth-innerWidth, toggle:!!document.getElementById('trtView').offsetParent, view:TRT_VIEW,
   active:[...document.querySelectorAll('#trtView button.active')].map(x=>x.getAttribute('data-view')), stored:(function(){try{return localStorage.getItem('sydent.treatments.view')}catch(e){return 'ERR'}})()}}"""
def click(p, v): p.click('#trtView button[data-view="%s"]' % v); p.wait_for_timeout(250)

def cards(b):
    ctx, p, errs = page(b); s = p.evaluate(ST)
    ok('cards: no choice ⇒ cards as before, several columns', s['cols'] >= 2 and not s['full'] and s['view'] == 'cards' and s['active'] == ['cards'] and s['stored'] is None, s)
    ok('cards: no JS error', not errs, errs[:3]); ctx.close(); return s

def lst(b):
    ctx, p, errs = page(b); c = p.evaluate(ST); click(p, 'list'); s = p.evaluate(ST)
    ok('list: one treatment per row, full width', s['cols'] == 1 and s['full'], s)
    ok('list: a row is much shorter than its card', s['h'] < c['h'] * 0.6 and s['maxH'] < c['maxH'], (s['h'], c['h'], s['maxH'], c['maxH']))
    ok('list: the three buttons sit on one line', s['oneLine'], s)
    ok('list: the colour bar is a side strip the height of the row', s['bar'][0] <= 6 and abs(s['bar'][1] - s['h']) <= 3, s)
    ok('list: no page overflow', s['pageOver'] <= 1, s)
    ok('list: the button is marked and the choice stored', s['active'] == ['list'] and s['stored'] == 'list', s)
    p.click('#treatGrid .treat-card:nth-child(3) .trt-more > summary'); p.wait_for_timeout(300)
    m = p.evaluate("""()=>{var c=document.querySelector('#treatGrid .treat-card:nth-child(3)'), m=c.querySelector('.trt-more-menu'), r=m.getBoundingClientRect(), cr=c.getBoundingClientRect();
      var mid=document.elementFromPoint(r.left+r.width/2, r.top+18); return {vis:r.width>100&&r.height>30, inside:r.left>=0&&r.right<=innerWidth, below:r.top>=cr.top+20, top: !!(mid&&m.contains(mid)), rowH:Math.round(cr.height)}}""")
    ok('more: the menu drops below its button, fully on screen and above the next rows', m['vis'] and m['inside'] and m['below'] and m['top'], m)
    ok('more: opening it does not stretch the row', m['rowH'] <= s['maxH'], m)
    p.click('#treatGrid .treat-card:nth-child(3) .trt-more-menu button[onclick^="duplicateTreatment"]'); p.wait_for_timeout(500)
    ok('more: its buttons work (copy opens the form)', p.evaluate("(function(){var o=document.querySelector('.modal-overlay.open, .modal.open, #treatModal.open'); return !!o;})()"))
    ok('list: no JS error', not errs, errs[:3]); ctx.close()

def edge(b):
    # v1194: معطّلان متتاليان بفلتر «معطّلة» — لوحةُ الأول كاملةً فوق الثاني ومعتمة؛ لوحةٌ واحدة بالمرّة؛ النقرُ خارجها يغلقها
    ctx, p, errs = page(b, stored='list', inactive=(1, 2, 3))
    p.evaluate("(function(){ activeFlags.inactive = true; render(); })()"); p.wait_for_timeout(400)
    p.click('#treatGrid .treat-card:nth-child(1) .trt-more > summary'); p.wait_for_timeout(300)
    m = p.evaluate("""()=>{var c=document.querySelector('#treatGrid .treat-card'), m=c.querySelector('.trt-more-menu'), r=m.getBoundingClientRect();
      var pts=[[r.left+r.width/2,r.top+14],[r.left+r.width/2,r.bottom-14],[r.left+18,r.top+r.height/2],[r.right-18,r.bottom-14]];
      return {n:document.querySelectorAll('#treatGrid .treat-card').length, inline:c.style.opacity, op:getComputedStyle(c).opacity, top:pts.map(function(q){var e=document.elementFromPoint(q[0],q[1]); return !!(e&&m.contains(e));})}}""")
    ok('edge: a disabled row\'s menu is fully above the next rows and opaque', m['n'] >= 3 and m['inline'] == '0.55' and m['op'] == '1' and all(m['top']), m)
    p.evaluate("document.querySelector('#treatGrid .treat-card:nth-child(2) .trt-more').open = true"); p.wait_for_timeout(300)   # زرُّ الثاني تحت لوحة الأول — يُفتح برمجياً (حدثُ toggle نفسُه)
    o = p.evaluate("[...document.querySelectorAll('#treatGrid .treat-card')].map(c=>c.querySelector('.trt-more').open).slice(0,3)")
    ok('edge: opening another menu closes the first', o == [False, True, False], o)
    p.click("#fltCount"); p.wait_for_timeout(250)
    ok('edge: a click outside closes the menu', p.evaluate("document.querySelectorAll('#treatGrid .trt-more[open]').length") == 0)
    ok('edge: the closed disabled row is dimmed again', p.evaluate("getComputedStyle(document.querySelector('#treatGrid .treat-card')).opacity") == '0.55')
    ok('edge: no JS error', not errs, errs[:3]); ctx.close()
    ctx, p, errs = page(b, 1536, 864, 'light', 'en', stored='list')
    g = p.evaluate("""()=>{var c=document.querySelector('#treatGrid .treat-card'), cr=c.getBoundingClientRect(); function rel(s){var r=c.querySelector(s).getBoundingClientRect(); return [Math.round(r.left-cr.left),Math.round(r.right-cr.left)]}
      return {dir:getComputedStyle(c).direction, handle:rel('.drag-handle'), acts:rel('.treat-actions'), swatch:rel('.treat-swatch')}}""")
    ok('edge en: the drag handle sits at the row start, clear of the buttons and the swatch', g['dir'] == 'ltr' and g['handle'][1] <= g['swatch'][0] and g['handle'][1] < g['acts'][0], g)
    ctx.close()
    ctx, p, errs = page(b)   # البطاقات: فتحُ لوحةٍ ثانية لا يغلق الأولى (كما كان)
    p.click('#treatGrid .treat-card:nth-child(1) .trt-more > summary'); p.click('#treatGrid .treat-card:nth-child(2) .trt-more > summary'); p.wait_for_timeout(250)
    ok('edge cards: menus stay as before (two can be open)', p.evaluate("document.querySelectorAll('#treatGrid .trt-more[open]').length") == 2)
    ctx.close()

def clk(b):
    ctx, p, errs = page(b, stored='list')
    p.click('#treatGrid .treat-card:nth-child(2) .treat-name'); p.wait_for_timeout(500)
    ok('click: a click on the row opens the edit form, as on the card', p.evaluate("(function(){var o=document.querySelector('.modal-overlay.open, .modal.open, #treatModal.open'); return !!o;})()"))
    ok('click: no JS error', not errs, errs[:3]); ctx.close()

def keep(b):
    ctx, p, errs = page(b); click(p, 'list'); load(p); s = p.evaluate(ST)
    ok('keep: the choice returns after a reload', s['view'] == 'list' and s['cols'] == 1 and s['full'] and s['active'] == ['list'], s)
    click(p, 'cards'); s = p.evaluate(ST)
    ok('keep: «cards» returns the cards and clears the store', s['view'] == 'cards' and s['cols'] >= 2 and s['stored'] is None and s['active'] == ['cards'], s)
    ctx.close()
    ctx, p, errs = page(b, stored='<img src=x onerror=1>'); s = p.evaluate(ST)
    ok('keep: a strange stored value ⇒ cards', s['view'] == 'cards' and s['cols'] >= 2 and s['active'] == ['cards'], s)
    ok('keep: no JS error', not errs, errs[:3]); ctx.close()

def narrow(b):
    ctx, p, errs = page(b, 1100, 800, stored='list'); s = p.evaluate(ST)
    ok('narrow 1100: buttons hidden and the list layout not applied', not s['toggle'] and not s['full'] and s['cols'] >= 2 and s['pageOver'] <= 1, s)
    ctx.close()
    ctx, p, errs = page(b, 390, 844, 'dark', 'en', stored='list'); s = p.evaluate(ST)
    ok('phone: buttons hidden, cards in one column, no overflow', not s['toggle'] and s['cols'] == 1 and s['h'] > 120 and s['pageOver'] <= 1, s)
    ctx.close()
    ctx, p, errs = page(b, 1536, 864, 'dark', 'en'); t = p.evaluate("[...document.querySelectorAll('#trtView button')].map(x=>x.textContent.trim())")
    ok('dark-en: the two labels read in English', t == ['☰ List', '▦ Cards'], t)
    ok('dark-en: no JS error', not errs, errs[:3]); ctx.close()

MUTANTS = [
    ('treatments.html', ".treat-grid.v-list{grid-template-columns:minmax(0,1fr);gap:7px;}", ""),
    ('treatments.html', ".treat-grid.v-list .treat-card{display:flex;align-items:stretch;}", ""),
    ('treatments.html', ".treat-grid.v-list .treat-card{overflow:visible;}", ""),
    ('treatments.html', ".treat-grid.v-list .treat-card:has(.trt-more[open]){z-index:6;opacity:1 !important;}", ""),
    ('treatments.html', "right:auto;inset-inline-start:10px;margin-top:-12px;", "right:10px;margin-top:-12px;"),
    ('treatments.html', "d.classList.contains('trt-more') && d.open) _trtCloseMenus(d);", "d.classList.contains('trt-more') && d.open) void 0;"),
    ('treatments.html', "if (e.target && e.target.closest && e.target.closest('.trt-more')) return;\n  _trtCloseMenus(null);", "return;"),
    ('treatments.html', "if (TRT_VIEW === 'list' && d && d.classList", "if (d && d.classList"),
    ('treatments.html', "position:absolute;top:calc(100% + 6px);inset-inline-end:0;z-index:30;width:270px;", ""),
    ('treatments.html', "if (localStorage.getItem('sydent.treatments.view') === 'list') return 'list';", "if (localStorage.getItem('sydent.treatments.view')) return 'list';"),
    ('treatments.html', "if (TRT_VIEW === 'list') localStorage.setItem('sydent.treatments.view', 'list'); else localStorage.removeItem('sydent.treatments.view');", ""),
    ('treatments.html', "@media(min-width:1200px){\n  .treat-grid.v-list{", "@media(min-width:100px){\n  .treat-grid.v-list{"),
    ('treatments.html', "@media(max-width:1199.98px){ .trt-view{display:none;} }", ""),
]
with sync_playwright() as pw:
    b = pw.chromium.launch()
    if not SELF:
        cards(b); lst(b); edge(b); clk(b); keep(b); narrow(b)
        for f in FAILS: print('FAIL ' + f)
        print(('✅' if not FAILS else '❌') + ' trt-view: %d/%d على الصفحات الحقيقية' % (N[0] - len(FAILS), N[0]))
        b.close(); sys.exit(1 if FAILS else 0)
    bit = 0
    for f, a, r in MUTANTS:
        if a not in open(os.path.join(ROOT, f), encoding='utf-8').read(): print('❌ طفرةٌ بلا مرساة: ' + a[:60]); continue
        MUT.clear(); MUT[f] = (a, r); FAILS.clear()
        try: cards(b); lst(b); edge(b); clk(b); keep(b); narrow(b)
        except Bite: pass
        except Exception as e: print('⚠️ ' + str(e)[:200]); FAILS.append('exception')
        if FAILS: bit += 1
        else: print('❌ طفرةٌ لم تعضّ: ' + a[:60])
    b.close()
    print(('✅' if bit == len(MUTANTS) else '❌') + ' trt-view --self-test: %d/%d طفرات تعضّ' % (bit, len(MUTANTS)))
    sys.exit(0 if bit == len(MUTANTS) else 1)
