#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""v1189 (30/12/2026) — زرّا طريقة عرض طلبات المخابر («قائمة» / «بطاقات») بصفحة المخابر الحقيقية فوق القاعدة الوهمية.
  auto  — بلا اختيار: السلوكُ كما كان (جدولٌ على قسمٍ عريض، بطاقاتٌ بعمودين على اللابتوب، بعمودٍ على الهاتف)
  list  — «قائمة»: لابتوب 1536 ⇒ الجدولُ بلا سحبٍ أفقي والاسمُ بسطرٍ واحد · 1366 ⇒ بطاقاتٌ بعمودٍ واحد (فوق بعض)
  cards — «بطاقات»: بعمودين حتى على الشاشة العريضة
  keep  — الاختيارُ يُحفظ ويعود بعد إعادة التحميل · الضغطُ على المفعَّل يعيد التلقائي · قيمةٌ غريبة بالتخزين ⇒ التلقائي
  empty — «قائمة» بلا طلبات: لا جدولَ فارغ
  phone — الزرّان مخفيان على الهاتف · إنجليزي داكن: التسميتان مترجمتان
--self-test: كلُّ طفرةٍ يجب أن تُسقط سيناريو."""
import os, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'e2e'))
try:
    from playwright.sync_api import sync_playwright
except ImportError:
    print('⏭️  playwright غير مثبت — تخطّي مثبت طريقة عرض المخابر'); sys.exit(0)
from backend import *
SELF = '--self-test' in sys.argv
PORT = 8941 + (1 if SELF else 0)
serve(PORT)
BASE = 'http://127.0.0.1:%d/' % PORT
FAILS, N, MUT = [], [0], {}
class Bite(Exception): pass
def ok(tag, c, info=''):
    N[0] += 1
    if not c:
        FAILS.append(tag + (' — ' + str(info)[:300] if info != '' else ''))
        if SELF: raise Bite(tag)

def mk_db(orders=True):
    db = base_db()
    db.t['patients'] = [{'id': 'P1', 'doctor_id': UID, 'name': 'سلمى عبد المنعم', 'phone': '0933000001', 'gender': 'أنثى', 'created_at': '2026-11-01T10:00:00Z'},
                        {'id': 'P2', 'doctor_id': UID, 'name': 'رمال بالحاج', 'phone': '0933000002', 'gender': 'أنثى', 'created_at': '2026-11-01T10:00:00Z'}]
    db.t['labs'] = [{'id': 'L1', 'doctor_id': UID, 'name': 'عيادة البوشي', 'is_active': True}]
    lo = lambda i, pid, st, ds: {'id': i, 'doctor_id': UID, 'patient_id': pid, 'session_id': None, 'appointment_id': None, 'lab_id': 'L1', 'lab_name': 'عيادة البوشي', 'work_type': 'تاج خزف على معدن',
        'status': st, 'stages': None, 'stage_idx': None, 'tooth_num': '15', 'shade': 'A3', 'cost': 950, 'currency': 'SYP', 'date_sent': ds, 'date_due': None, 'date_received': None, 'created_at': ds + 'T10:00:00Z'}
    db.t['lab_orders'] = [lo('O1', 'P1', 'sent', '2026-12-28'), lo('O2', 'P2', 'checked', '2026-12-20')] if orders else []
    return db

def page(b, db, w=1536, h=864, theme='light', lang='ar', stored=None):
    ctx = context(b, db, w, h, theme, lang)
    if stored is not None: ctx.add_init_script("try{ if(!sessionStorage.getItem('__lv')){ localStorage.setItem('sydent.labs.view', %r); sessionStorage.setItem('__lv','1'); } }catch(e){}" % stored)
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
    load(p, db); return ctx, p, errs
def load(p, db):
    p.goto(BASE + 'labs.html', wait_until='domcontentloaded')
    if db.rows('lab_orders'): p.wait_for_function("document.querySelectorAll('#ordersBody tr td').length>5", timeout=30000)
    else: p.wait_for_function("(function(){var e=document.getElementById('emptyState'); return !!e && e.style.display==='block';})()", timeout=30000)
    p.wait_for_timeout(700)
ST = """()=>{var sec=document.querySelector('.lab-orders'), ts=sec.querySelector('.table-scroll'), cl=sec.querySelector('.cards-list'), t=sec.querySelector('table'), a=t.querySelector('tbody td a');
 return {table:!!ts.offsetParent, cards:!!cl.offsetParent, cols: cl.offsetParent?getComputedStyle(cl).gridTemplateColumns.split(' ').length:0, over: ts.scrollWidth-ts.clientWidth,
   nameH: (a&&a.offsetParent)?Math.round(a.getBoundingClientRect().height):0, toggle:!!document.getElementById('labView').offsetParent, view: LAB_VIEW,
   active:[...document.querySelectorAll('#labView button.active')].map(x=>x.getAttribute('data-view')), stored:(function(){try{return localStorage.getItem('sydent.labs.view')}catch(e){return 'ERR'}})(),
   pageOver: document.documentElement.scrollWidth-window.innerWidth}}"""
def click(p, v): p.click('#labView button[data-view="%s"]' % v); p.wait_for_timeout(250)

def auto(b):
    for w, h, want in ((1920, 1080, ('T', 0)), (1536, 864, ('C', 2)), (390, 844, ('C', 1))):
        ctx, p, errs = page(b, mk_db(), w, h); s = p.evaluate(ST)
        got = ('T', 0) if s['table'] else ('C', s['cols'])
        ok('auto %d: no choice ⇒ as before' % w, got == want and s['view'] == '' and not s['active'], s)
        ok('auto %d: no JS error' % w, not errs, errs[:3]); ctx.close()

def lst(b):
    ctx, p, errs = page(b, mk_db(), 1536, 864); click(p, 'list'); s = p.evaluate(ST)
    ok('list 1536: the table shows, cards hidden', s['table'] and not s['cards'], s)
    ok('list 1536: no horizontal scroll, in the table or the page', s['over'] <= 1 and s['pageOver'] <= 1, s)
    ok('list 1536: the patient name stays on one line', 0 < s['nameH'] <= 30, s)
    ok('list 1536: the button is marked and the choice stored', s['active'] == ['list'] and s['stored'] == 'list', s)
    p.set_viewport_size({'width': 1366, 'height': 768}); p.wait_for_timeout(400); s = p.evaluate(ST)
    ok('list 1366: stacked cards, one column', s['cards'] and s['cols'] == 1 and not s['table'], s)
    p.set_viewport_size({'width': 1920, 'height': 1080}); p.wait_for_timeout(400); s = p.evaluate(ST)
    ok('list 1920: the table', s['table'] and not s['cards'] and s['over'] <= 1, s)
    ok('list: no JS error', not errs, errs[:3]); ctx.close()

def cards(b):
    ctx, p, errs = page(b, mk_db(), 1920, 1080); click(p, 'cards'); s = p.evaluate(ST)
    ok('cards 1920: two columns of cards even on a wide screen', s['cards'] and s['cols'] == 2 and not s['table'], s)
    ok('cards: no JS error', not errs, errs[:3]); ctx.close()

def keep(b):
    db = mk_db(); ctx, p, errs = page(b, db, 1536, 864); click(p, 'list'); load(p, db); s = p.evaluate(ST)
    ok('keep: the choice returns after a reload', s['view'] == 'list' and s['table'] and s['active'] == ['list'], s)
    click(p, 'list'); s = p.evaluate(ST)
    ok('keep: pressing the active button returns to automatic and clears the store', s['view'] == '' and s['stored'] is None and s['cards'] and s['cols'] == 2 and not s['active'], s)
    click(p, 'cards'); click(p, 'list'); s = p.evaluate(ST)
    ok('keep: switching from cards to list', s['view'] == 'list' and s['active'] == ['list'] and s['table'], s)
    ctx.close()
    ctx, p, errs = page(b, mk_db(), 1536, 864, stored='<img src=x onerror=1>'); s = p.evaluate(ST)
    ok('keep: a strange stored value ⇒ automatic', s['view'] == '' and s['cards'] and s['cols'] == 2 and not s['active'], s)
    ok('keep: no JS error', not errs, errs[:3]); ctx.close()

def empty(b):
    ctx, p, errs = page(b, mk_db(False), 1536, 864, stored='list'); s = p.evaluate(ST)
    ok('empty: «list» with no orders shows no empty table', s['view'] == 'list' and not s['table'] and p.evaluate("document.getElementById('emptyState').offsetParent!==null"), s)
    ok('empty: no JS error', not errs, errs[:3]); ctx.close()

def phone(b):
    ctx, p, errs = page(b, mk_db(), 390, 844, 'dark', 'en', stored='list'); s = p.evaluate(ST)
    ok('phone: the two buttons are hidden, one column of cards, no page overflow', not s['toggle'] and s['cards'] and s['cols'] == 1 and s['pageOver'] <= 1, s)
    ctx.close()
    ctx, p, errs = page(b, mk_db(), 1536, 864, 'dark', 'en'); t = p.evaluate("[...document.querySelectorAll('#labView button')].map(x=>x.textContent.trim())")
    ok('dark-en: the two labels read in English', t == ['☰ List', '▦ Cards'], t)
    ok('dark-en: no JS error', not errs, errs[:3]); ctx.close()

MUTANTS = [
    ('labs.html', ".lab-orders.v-list:not(.is-empty) .table-scroll { display: block !important; }", ""),
    ('labs.html', ".lab-orders.v-list #ordersTable th, .lab-orders.v-list #ordersTable td { padding-left: 7px; padding-right: 7px; }", ""),
    ('labs.html', "  .lab-orders.v-list .cards-list { grid-template-columns: minmax(0, 1fr); }", ""),
    ('labs.html', ".lab-orders.v-cards .table-scroll { display: none !important; }", ""),
    ('labs.html', "if (v === 'list' || v === 'cards') return v; } catch (_) {} return '';", "if (v) return v; } catch (_) {} return '';"),
    ('labs.html', "LAB_VIEW = (v === LAB_VIEW || (v !== 'list' && v !== 'cards')) ? '' : v;", "LAB_VIEW = v;"),
    ('labs.html', "if (LAB_VIEW) localStorage.setItem('sydent.labs.view', LAB_VIEW); else localStorage.removeItem('sydent.labs.view');", ""),
    ('labs.html', "_labOrdersSec && _labOrdersSec.classList.add('is-empty');", ""),
    ('labs.html', "  .lab-view { display: none; }", ""),
]
with sync_playwright() as pw:
    b = pw.chromium.launch()
    if not SELF:
        auto(b); lst(b); cards(b); keep(b); empty(b); phone(b)
        for f in FAILS: print('FAIL ' + f)
        print(('✅' if not FAILS else '❌') + ' labs-view: %d/%d على الصفحات الحقيقية' % (N[0] - len(FAILS), N[0]))
        b.close(); sys.exit(1 if FAILS else 0)
    bit = 0
    for f, a, r in MUTANTS:
        if a not in open(os.path.join(ROOT, f), encoding='utf-8').read(): print('❌ طفرةٌ بلا مرساة: ' + a[:60]); continue
        MUT.clear(); MUT[f] = (a, r); FAILS.clear()
        try: lst(b); cards(b); keep(b); empty(b); phone(b)
        except Bite: pass
        except Exception as e: print('⚠️ ' + str(e)[:200]); FAILS.append('exception')
        if FAILS: bit += 1
        else: print('❌ طفرةٌ لم تعضّ: ' + a[:60])
    b.close()
    print(('✅' if bit == len(MUTANTS) else '❌') + ' labs-view --self-test: %d/%d طفرات تعضّ' % (bit, len(MUTANTS)))
    sys.exit(0 if bit == len(MUTANTS) else 1)
