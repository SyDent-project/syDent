#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""v1169 (28/12/2026) — رسالةُ رابط البوابة تشرح ما فيها، بمتصفحٍ حقيقي فوق القاعدة الوهمية (e2e/backend.py).
  card   — بطاقة المريض: «إعادة الإرسال» ⇒ نصُّ النافذة يعرّف بالعيادة ويعدّد الأقسام المفعّلة وحدها (الافتراضي · الرصيد والتغيير مفعّلان ·
           كلُّ الأقسام مطفأة ⇒ بلا قائمة) · قالبُ العيادة المحفوظ كما هو · «نسخ الرابط» يسأل: الرسالة كاملة / الرابط وحده / إلغاء
  portal — صفحة المريض: بطاقةُ «ماذا تجد في هذه الصفحة؟» بأقسام العيادة، «فهمت» يخفيها وتبقى مخفيّةً بعد إعادة التحميل، ولا يُخزَّن غير «1»
  looks  — هاتف/حاسوب · فاتح/داكن: البطاقةُ وزرُّها داخل الصفحة بلا فيض، وحوارُ النسخ بالإنجليزية، بلا أخطاء JS
--self-test: كلُّ طفرةٍ (ملفٌّ يُخدَّم معدَّلاً) يجب أن تُسقط سيناريو."""
import os, sys, json
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'e2e'))
try:
    from playwright.sync_api import sync_playwright
except ImportError:
    print('⏭️  playwright غير مثبت — تخطّي مثبت رسالة رابط البوابة'); sys.exit(0)
from backend import *
SELF = '--self-test' in sys.argv
PORT = 8895 + (1 if SELF else 0)
serve(PORT)
BASE = 'http://127.0.0.1:%d/' % PORT
FAILS, N, MUT = [], [0], {}
SHOTS = os.environ.get('PIV_SHOTS')
TOK = 'ab' * 32
class Bite(Exception): pass
def ok(tag, c, info=''):
    N[0] += 1
    if not c:
        FAILS.append(tag + (' — ' + str(info)[:300] if info != '' else ''))
        if SELF: raise Bite(tag)

def mk_db(cs=None, show=None, phone='0999999999'):
    db = base_db()
    row = next((r for r in db.t.get('clinic_settings', []) if r.get('owner_id') == UID), None)
    if row is None:
        row = {'owner_id': UID}; db.t.setdefault('clinic_settings', []).append(row)
    row.update({'clinic_name': 'عيادة النور', 'clinic_phone': phone})
    row.update(cs or {})
    db.t['patient_portals'] = [{'id': 'PP1', 'owner_id': UID, 'patient_id': 'P1', 'token': TOK, 'revoked_at': None, 'expires_at': '2099-01-01T10:00:00Z', 'created_at': '2026-12-01T10:00:00Z'}]
    db.rpc['consent_sync'] = make_consent_sync(db, UID); portal_rpcs(db, UID)
    base_info = db.rpc['portal_info']
    def info(a):
        r = base_info(a)
        if r:
            r['show'] = show if show is not None else {'appts': True, 'plan': True, 'history': True, 'notes': True, 'balance': False}
            r['clinic_phone'] = phone
            r.setdefault('appts', {'upcoming': [{'id': '11111111-1111-4111-8111-111111111111', 'date': '2099-01-05', 'time': '10:30', 'status': 'scheduled', 'confirmation': 'confirmed', 'type': 'تاج'}], 'past': []})
            r.setdefault('plan', {'pending_options': False, 'items': [], 'totals': []}); r.setdefault('history', []); r.setdefault('notes', {'postop': [], 'rx': []}); r.setdefault('balance', [])
        return r
    db.rpc['portal_info'] = info
    return db

def ctx_for(b, db, w=1366, h=768, theme='light', lang='ar'):
    ctx = context(b, db, w, h, theme, lang)
    try: ctx.grant_permissions(['clipboard-read', 'clipboard-write'], origin=BASE.rstrip('/'))
    except Exception: pass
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
def page(b, db, url, ready, w=1366, h=768, theme='light', lang='ar'):
    ctx = ctx_for(b, db, w, h, theme, lang)
    p = ctx.new_page(); p.set_default_timeout(15000); errs = []
    p.on('pageerror', lambda e: errs.append(str(e)[:300]))
    p.goto(BASE + url)
    p.wait_for_function(ready, timeout=20000); p.wait_for_timeout(600)
    return ctx, p, errs
CARD_READY = "()=>typeof ppPortalSend==='function' && typeof CLINIC_SETTINGS_WA!=='undefined' && !!CLINIC_SETTINGS_WA && Array.isArray(PP_PORTAL_ROWS) && PP_PORTAL_ROWS.length>0"
PORTAL_READY = "()=>{var a=document.getElementById('app'); return !!a && /card/.test(a.innerHTML) && typeof INFO!=='undefined' && !!INFO && INFO.status==='ok';}"
def composed(p):
    p.evaluate("()=>{ppPortalSend()}"); p.wait_for_timeout(900)
    return p.evaluate("()=>{var m=document.getElementById('ppWaComposeMsg'); return (m && m.offsetParent) ? m.value : null;}")
def clip(p):
    try: return p.evaluate("()=>navigator.clipboard.readText()")
    except Exception as e: return 'ERR ' + str(e)[:80]

def card(b):
    db = mk_db(); ctx, p, errs = page(b, db, 'patient-profile.html?id=P1', CARD_READY)
    t = composed(p) or ''
    ok('card: the message names the clinic right after the greeting', 'معكم عيادة النور 🦷' in t and t.strip().startswith('مرحباً'), t)
    ok('card: it lists what the portal holds — the default sections only', 'تجد فيها:\n📅 مواعيدك القادمة\n🗓️ طلب موعد جديد\n🦷 خطة علاجك\n🗂️ علاجاتك السابقة\n📋 تعليمات ما بعد العلاج والوصفات' in t and 'رصيد' not in t and 'إلغاء' not in t, t)
    ok('card: the link is in it and no placeholder is left', ('portal.html?t=' + TOK) in t and '{' not in t, t)
    ok('card: no JS error', not errs, errs[:3]); ctx.close()
    db = mk_db({'portal_show_balance': True, 'portal_allow_changes': True, 'portal_show_history': False}); ctx, p, errs = page(b, db, 'patient-profile.html?id=P1', CARD_READY)
    t = composed(p) or ''
    ok('card: balance and change lines appear when the clinic switched them on; a closed section is not promised', '💰 رصيد حسابك' in t and '🔁 إلغاء موعدك أو طلب تغييره' in t and 'علاجاتك السابقة' not in t, t); ctx.close()
    db = mk_db({'portal_show_appts': False, 'portal_show_plan': False, 'portal_show_history': False, 'portal_show_notes': False}); ctx, p, errs = page(b, db, 'patient-profile.html?id=P1', CARD_READY)
    t = composed(p) or ''
    ok('card: every section off ⇒ no list and no lead-in, the rest intact', 'تجد فيها' not in t and '{' not in t and ('portal.html?t=' + TOK) in t and '\n\n\n' not in t, t); ctx.close()
    db = mk_db({'whatsapp_portal_template': 'رابطك يا {patient_first_name}: {portal_link}'}); ctx, p, errs = page(b, db, 'patient-profile.html?id=P1', CARD_READY)
    t = composed(p) or ''
    ok('card: a template the clinic saved is sent as it wrote it', t.startswith('رابطك يا ') and 'تجد فيها' not in t and ('portal.html?t=' + TOK) in t, t); ctx.close()
    # نسخ الرابط: الرسالة كاملة · الرابط وحده · إلغاء
    for pick, nm in ((0, 'full'), (1, 'link'), (None, 'cancel')):
        db = mk_db(); ctx, p, errs = page(b, db, 'patient-profile.html?id=P1', CARD_READY)
        p.evaluate("()=>navigator.clipboard.writeText('BEFORE')")
        p.evaluate("()=>{ppPortalCopyLink()}"); p.wait_for_selector('.sy-dialog .sy-dialog-choice')
        labels = p.evaluate("()=>[...document.querySelectorAll('.sy-dialog .sy-dialog-choice-l')].map(x=>x.innerText.trim())")
        if pick is None: p.keyboard.press('Escape')
        else: p.locator('.sy-dialog .sy-dialog-choice').nth(pick).click()
        p.wait_for_timeout(700); c = clip(p)
        if nm == 'full':
            ok('copy: asks what to copy — two choices', labels == ['الرسالة كاملة', 'الرابط وحده'], labels)
            ok('copy: «الرسالة كاملة» copies the same message the send button composes', 'معكم عيادة النور' in c and 'تجد فيها:' in c and ('portal.html?t=' + TOK) in c, c)
        elif nm == 'link':
            ok('copy: «الرابط وحده» copies the bare link', c == BASE + 'portal.html?t=' + TOK, c)
        else:
            ok('copy: closing the question copies nothing', c == 'BEFORE' and not p.query_selector('.sy-dialog'), c)
            p.evaluate("()=>{ppPortalCopyLink()}"); p.wait_for_selector('.sy-dialog .sy-dialog-choice'); ok('copy: the button works again after a cancel', True)
        ok('copy %s: no JS error' % nm, not errs, errs[:3]); ctx.close()

def portal(b):
    db = mk_db(); ctx, p, errs = page(b, db, 'portal.html?t=' + TOK, PORTAL_READY, 390, 844)
    st = p.evaluate("""()=>{var c=document.getElementById('introCard'); if(!c) return null; var cards=[...document.querySelectorAll('#app .card')];
      return {text:c.innerText, idx:cards.indexOf(c), n:cards.length, lines:[...c.querySelectorAll('li')].map(x=>x.innerText.trim())};}""")
    ok('portal: the intro card is the first thing under the header', bool(st) and st['idx'] == 1 and 'ماذا تجد في هذه الصفحة؟' in st['text'], st)
    ok('portal: one line per section the clinic switched on', bool(st) and len(st['lines']) == 6 and st['lines'][0].startswith('📅') and any(x.startswith('🗂️') for x in st['lines']) and not any('رصيد' in x for x in st['lines']), st)
    p.click('#introCard button'); p.wait_for_timeout(300)
    ok('portal: «فهمت» removes it at once, the sections stay', p.evaluate("()=>!document.getElementById('introCard') && /مواعيدك/.test(document.getElementById('app').innerText)"))
    ls = p.evaluate("()=>{var o={}; for(var i=0;i<localStorage.length;i++){var k=localStorage.key(i); o[k]=localStorage.getItem(k);} return o;}")
    ok('portal: the only thing kept is the constant flag — nothing about the patient or the link', ls.get('sy-portal-intro') == '1' and not any(TOK in str(v) or TOK in k for k, v in ls.items()) and set(ls.keys()) <= {'sy-portal-intro', 'sydent_theme', 'sydent.auth', 'sydent.lang'}, sorted(ls.keys()))   # sydent.auth و sydent.lang يزرعهما المثبتُ نفسه (backend.context)، لا الصفحة
    p.reload(); p.wait_for_function(PORTAL_READY, timeout=20000); p.wait_for_timeout(500)
    ok('portal: it stays hidden after a reload', p.evaluate("()=>!document.getElementById('introCard')"))
    ok('portal: no JS error', not errs, errs[:3]); ctx.close()
    db = mk_db(show={'appts': False, 'plan': True, 'history': False, 'notes': False, 'balance': True}, phone=None); ctx, p, errs = page(b, db, 'portal.html?t=' + TOK, PORTAL_READY, 390, 844)
    lines = p.evaluate("()=>[...document.querySelectorAll('#introCard li')].map(x=>x.innerText.trim())")
    ok('portal: closed sections and a missing clinic number are not promised', len(lines) == 2 and lines[0].startswith('🦷') and lines[1].startswith('💰'), lines); ctx.close()

def looks(b):
    for (w, h, theme, nm) in ((390, 844, 'light', 'phone-light'), (360, 740, 'dark', 'phone-dark'), (1366, 768, 'light', 'laptop-light'), (1366, 768, 'dark', 'laptop-dark')):
        db = mk_db({}, {'appts': True, 'plan': True, 'history': True, 'notes': True, 'balance': True}); ctx, p, errs = page(b, db, 'portal.html?t=' + TOK, PORTAL_READY, w, h, theme)
        geo = p.evaluate("""()=>{var c=document.getElementById('introCard'), bt=c.querySelector('button'), r=c.getBoundingClientRect(), q=bt.getBoundingClientRect();
          var fg=getComputedStyle(c.querySelector('li')).color, bg=getComputedStyle(c).backgroundColor;
          return {in: r.left>=0 && r.right<=window.innerWidth+1 && q.left>=r.left && q.right<=r.right && q.height>=44, page: document.documentElement.scrollWidth<=window.innerWidth+1, fg:fg, bg:bg, theme:document.documentElement.getAttribute('data-theme')};}""")
        ok(nm + ': the intro card and its 44px button sit inside the page, no overflow', geo['in'] and geo['page'], geo)
        ok(nm + ': text is not the card colour', geo['fg'] != geo['bg'], geo)
        ok(nm + ': no JS error', not errs, errs[:3])
        if SHOTS: p.screenshot(path=os.path.join(SHOTS, 'portal-' + nm + '.png'))
        ctx.close()
    for (w, h, theme, lang, nm) in ((390, 844, 'dark', 'en', 'phone-dark-en'), (1366, 768, 'light', 'ar', 'laptop-light-ar')):
        db = mk_db(); ctx, p, errs = page(b, db, 'patient-profile.html?id=P1', CARD_READY, w, h, theme, lang)
        p.evaluate("()=>{ppPortalCopyLink()}"); p.wait_for_selector('.sy-dialog .sy-dialog-choice'); p.wait_for_timeout(300)
        d = p.evaluate("""()=>{var g=document.querySelector('.sy-dialog'), r=g.getBoundingClientRect(); return {text:g.innerText, in: r.left>=0 && r.right<=window.innerWidth+1 && r.bottom<=window.innerHeight+1};}""")
        ok(nm + ': the copy question fits the screen', d['in'], d)
        if lang == 'en': ok(nm + ': the copy question reads in English', 'The full message' in d['text'] and 'The link only' in d['text'] and 'What do you want to copy?' in d['text'], d)
        if SHOTS: p.screenshot(path=os.path.join(SHOTS, 'copy-' + nm + '.png'))
        p.keyboard.press('Escape'); p.wait_for_timeout(300)
        t = composed(p)
        if SHOTS: p.screenshot(path=os.path.join(SHOTS, 'send-' + nm + '.png'))
        ok(nm + ': the send window carries the explained message', bool(t) and 'تجد فيها:' in t, t)
        ok(nm + ': no JS error', not errs, errs[:3]); ctx.close()

def run_all(b): card(b); portal(b); looks(b)

MUTANTS = [
    ('supabase-init.js', "if (cs.portal_show_history !== false) L.push('🗂️ علاجاتك السابقة');", "L.push('🗂️ علاجاتك السابقة');"),
    ('supabase-init.js', "if (cs.portal_show_balance === true) L.push('💰 رصيد حسابك');", "L.push('💰 رصيد حسابك');"),
    ('supabase-init.js', "if (out.length && /[:：]\\s*$/.test(out[out.length - 1])) out.pop();", ""),
    ('pp-portal.js', "portal_link: link, portal_features: feats });", "portal_link: link });"),
    ('pp-portal.js', "var text = pick === 0 ? ppPortalMsgText(link) : link;", "var text = link;"),
    ('pp-portal.js', "if (pick !== 0 && pick !== 1) { _ppPortalBusy = false; return; }", "if (pick !== 0 && pick !== 1) { pick = 1; }"),
    ('pp-portal.js', "if (pick !== 0 && pick !== 1) { _ppPortalBusy = false; return; }", "if (pick !== 0 && pick !== 1) { return; }"),
    ('portal.html', "  h += sectionIntro(show);  /* v1169: ما يجده المريض هنا — أول مرة */\n", "\n"),
    ('portal.html', "if (show.balance) L.push('💰 تعرف رصيد حسابك');", "L.push('💰 تعرف رصيد حسابك');"),
    ('portal.html', "try { localStorage.setItem(INTRO_KEY, '1'); } catch (e) {}", "try { localStorage.setItem(INTRO_KEY, TOKEN); } catch (e) {}"),
    ('portal.html', "try { localStorage.setItem(INTRO_KEY, '1'); } catch (e) {}", ""),
]
with sync_playwright() as pw:
    b = pw.chromium.launch()
    if not SELF:
        run_all(b)
        for f in FAILS: print('FAIL ' + f)
        print(('✅' if not FAILS else '❌') + ' portal-invite: %d/%d على الصفحات الحقيقية' % (N[0] - len(FAILS), N[0]))
        b.close(); sys.exit(1 if FAILS else 0)
    bit = 0
    for f, a, r in MUTANTS:
        MUT.clear(); MUT[f] = (a, r); FAILS.clear()
        try: card(b); portal(b)
        except Bite: pass
        except Exception as e: print('⚠️ ' + str(e)[:200]); FAILS.append('exception')
        if FAILS: bit += 1
        else: print('❌ طفرةٌ لم تعضّ: ' + f + ' :: ' + a[:60])
    b.close()
    print(('✅' if bit == len(MUTANTS) else '❌') + ' portal-invite --self-test: %d/%d طفرات تعضّ' % (bit, len(MUTANTS)))
    sys.exit(0 if bit == len(MUTANTS) else 1)
