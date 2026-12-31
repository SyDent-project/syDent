#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""M307 (30/12/2026) — قالبا «الغياب عن الموعد» و«الموعد الأبكر» بمتصفحٍ حقيقي فوق القاعدة الوهمية (e2e/backend.py).
  send — «متابعة المرضى» ← «غابوا» ← واتساب: النصُّ الافتراضي لمن غاب ولمن أُلغي موعدُه · بلا رقمٍ وبلا حجز ⇒ السطران يُحذفان ·
         وقائمةُ الانتظار ← واتساب بموعدٍ له تاريخ وبلا تاريخ
  edit — الإعدادات: القالبان يُفتحان على الافتراضي، يُعدَّلان ويُحفظان فيخرج نصُّ العيادة من الصفحتين · المعاينة · كالافتراضي ⇒ NULL ·
         الاستعادة · هاتف/حاسوب · فاتح/داكن · عربي/إنكليزي
--self-test: كلُّ طفرةٍ (ملفٌّ يُخدَّم معدَّلاً) يجب أن تُسقط سيناريو."""
import os, sys, datetime
from urllib.parse import unquote
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'e2e'))
try:
    from playwright.sync_api import sync_playwright
except ImportError:
    print('⏭️  playwright غير مثبت — تخطّي مثبت رسالة الغياب'); sys.exit(0)
from backend import *
SELF = '--self-test' in sys.argv
PORT = 8931 + (1 if SELF else 0)
serve(PORT)
BASE = 'http://127.0.0.1:%d/' % PORT
FAILS, N, MUT = [], [0], {}
SHOTS = os.environ.get('NSM_SHOTS')
class Bite(Exception): pass
def ok(tag, c, info=''):
    N[0] += 1
    if not c:
        FAILS.append(tag + (' — ' + str(info)[:400] if info != '' else ''))
        if SELF: raise Bite(tag)
NOW = datetime.date.today()
def iso(n): return (NOW + datetime.timedelta(days=n)).isoformat()
def num(n): d = NOW + datetime.timedelta(days=n); return '%d/%d/%d' % (d.day, d.month, d.year)

def mk(cs=None):
    db = base_db()
    db.t['clinic_settings'][0].update({'clinic_phone': '0999999999', 'booking_enabled': True}); db.t['clinic_settings'][0].update(cs or {})
    P = lambda i, n: {'id': i, 'doctor_id': UID, 'name': n, 'phone': '093300000' + i[1], 'created_at': '2026-11-01T10:00:00Z'}
    db.t['patients'] = [P('P1', 'سامر خليل'), P('P2', 'لينا حداد'), P('P3', 'رنا عيسى'), P('P4', 'ماهر سعيد')]
    A = lambda i, p, n, d, st, **k: dict({'id': i, 'doctor_id': UID, 'patient_id': p, 'patient_name': n, 'date': iso(d) if d is not None else None, 'time': '10:30:00', 'duration': 30,
                                          'status': st, 'confirmation_status': 'confirmed', 'is_planned': False, 'asap': False, 'created_at': '2026-11-01T10:00:00Z'}, **k)
    db.t['appointments'] = [A('A1', 'P1', 'سامر خليل', -1, 'no_show'), A('A2', 'P2', 'لينا حداد', -2, 'cancelled'),
                            A('A3', 'P3', 'رنا عيسى', 5, 'scheduled', asap=True), A('A4', 'P4', 'ماهر سعيد', None, 'scheduled', asap=True, is_planned=True, time=None)]
    return db
def page(b, db, url, ready, w=1366, h=768, theme='light', lang='ar'):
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
    p = ctx.new_page(); p.set_default_timeout(15000); errs = []
    p.on('pageerror', lambda e: errs.append(str(e)[:300]))
    p.goto(BASE + url); p.wait_for_function(ready, timeout=20000); p.wait_for_timeout(500)
    p.evaluate("()=>{window.__wa=[]; if(window.SyDentWA) window.SyDentWA.open=function(u){window.__wa.push(String(u));};}")   # الرابطُ كما يُسلَّم للفاتح المشترك (تطبيقٌ على الحاسوب · wa.me على الهاتف)
    return ctx, p, errs
PT = "()=>typeof prmNoShowLast!=='undefined' && Object.keys(prmNoShowLast).length===2 && PRM_CLINIC_NAME!=='' && patients.length===4"
AP = "()=>typeof CLINIC_SETTINGS_WA!=='undefined' && !!CLINIC_SETTINGS_WA && typeof appointments!=='undefined' && appointments.some(a=>a.asap) && Object.keys(patientsCache||{}).length>0"
ST = "()=>typeof CLINIC_SETTINGS_WA!=='undefined' && !!CLINIC_SETTINGS_WA && !!document.querySelector('.stg-tpl-btn[data-tpl=\"fNoShowTemplate\"]') && document.getElementById('fNoShowTemplate').value!==''"
def last(p): u = p.evaluate("()=>window.__wa"); return unquote(u[-1]).split('text=', 1)[-1].replace('\u200e', '') if u else ''
def missed(b, db, *look):
    """نصّا «غابوا»: {المريض: النص}"""
    ctx, p, errs = page(b, db, 'patients.html', PT, *look)
    p.evaluate("()=>openPrmModal()"); p.wait_for_timeout(300); p.locator('#prmTabNoShow').click(); p.wait_for_timeout(200)
    out = {}
    for pid in ('P1', 'P2'):
        p.evaluate("()=>{window.__wa=[]}"); p.locator('#prmNoShowView [onclick*="prmDoWaNoShow(\'%s\')"]' % pid).click(); p.wait_for_timeout(500); out[pid] = last(p)
    if SHOTS and look: p.screenshot(path=os.path.join(SHOTS, 'missed-%s-%s.png' % (look[0], look[2])))
    ctx.close(); return out, errs
def waiting(b, db, *look):
    ctx, p, errs = page(b, db, 'appointments.html', AP, *look)
    p.evaluate("()=>openWaitlistModal()"); p.wait_for_timeout(300); out = {}
    for a in ('A3', 'A4'):
        p.evaluate("()=>{window.__wa=[]}"); p.locator('#waitlistBody [onclick*="waitlistWa(\'%s\')"]' % a).click(); p.wait_for_timeout(500); out[a] = last(p)
    ctx.close(); return out, errs

def send(b):
    base = BASE.rstrip('/'); link = base + '/book.html?c=' + UID
    m, e = missed(b, mk()); H = lambda n: 'مرحباً %s،\nمعكم عيادة النور 🦷\n' % n; C = '\nلتحديد موعد جديد راسلونا عبر واتساب: 0999999999\nأو احجزوا من هنا: ' + link
    ok('missed: the default text, clinic first, both contact means', m['P1'] == H('سامر') + 'لم تحضروا إلى موعدكم يوم ' + num(-1) + '.' + C, m['P1'])
    ok('missed: a cancelled appointment is said to be cancelled', m['P2'] == H('لينا') + 'أُلغي موعدكم يوم ' + num(-2) + '.' + C, m['P2'])
    ok('missed: no JS error', not e, e[:3])
    m, e = missed(b, mk({'clinic_phone': None, 'booking_enabled': False}))
    ok('missed: no number and booking off ⇒ asks for a reply', m['P1'] == H('سامر') + 'لم تحضروا إلى موعدكم يوم ' + num(-1) + '.\nلتحديد موعد جديد يرجى الرد على هذه الرسالة.', m['P1'])
    m, e = missed(b, mk({'clinic_phone': None}))
    ok('missed: no number, booking on ⇒ the link line stands alone, no leading «أو»', m['P1'] == H('سامر') + 'لم تحضروا إلى موعدكم يوم ' + num(-1) + '.\nاحجزوا من هنا: ' + link, m['P1'])
    m, e = missed(b, mk({'clinic_phone': None, 'booking_enabled': False, 'whatsapp_noshow_template': 'أهلاً {patient_name}\n{appt_outcome} يوم {last_date}\nللتواصل مع {clinic_name} عبر واتساب: {clinic_phone}'}))
    ok('missed: the clinic text, its number missing ⇒ no cut sentence, asks for a reply', m['P1'] == 'أهلاً سامر خليل\nلم تحضروا إلى موعدكم يوم ' + num(-1) + '\nلتحديد موعد جديد يرجى الرد على هذه الرسالة.' and not e, (m['P1'], e[:3]))
    w, e = waiting(b, mk()); H2 = lambda n: 'مرحباً %s،\nمعكم عيادة النور 🦷\nتحرّر لدينا موعد أبكر — هل يناسبكم تقديم موعدكم؟\n' % n; T = 'يرجى الرد لتأكيد الحجز 🙏\nللتواصل عبر واتساب: 0999999999'
    ok('earlier slot: names the current appointment', w['A3'].startswith(H2('رنا عيسى') + 'موعدكم الحالي: يوم ') and num(5) + ' الساعة 10:30 AM\n' + T in w['A3'], w['A3'])
    ok('earlier slot: no date yet ⇒ the line is left out', w['A4'] == H2('ماهر سعيد') + T, w['A4'])
    ok('earlier slot: no JS error', not e, e[:3])
    db = mk(); next(a for a in db.t['appointments'] if a['id'] == 'A3')['time'] = None; w, e = waiting(b, db)
    ok('earlier slot: a date without a time ⇒ no hanging «الساعة»', 'الساعة' not in w['A3'] and num(5) + '\n' + T in w['A3'] and not e, (w['A3'], e[:3]))

def edit(b):
    combos = ((1366, 768, 'light', 'ar'),) if SELF else ((1366, 768, 'light', 'ar'), (1366, 768, 'dark', 'en'), (390, 844, 'dark', 'ar'), (360, 740, 'light', 'en'))
    for look in combos:
        w, h, theme, lang = look; tag = 'edit %d %s %s' % (w, theme, lang); db = mk(); row = db.t['clinic_settings'][0]
        ctx, p, errs = page(b, db, 'settings.html#templates', ST, *look); D = {}
        for f, n in (('fNoShowTemplate', 7), ('fEarlierSlotTemplate', 8)):
            D[f] = p.input_value('#' + f); p.locator('.stg-tpl-btn[data-tpl="%s"]' % f).click(); p.wait_for_timeout(200)
            g = p.evaluate("""(f)=>{var t=document.getElementById(f), x=t.parentNode, W=innerWidth, L=[...x.querySelectorAll('.wa-placeholder-pill')];
              return {fit:[t].concat(L).every(function(e){var q=e.getBoundingClientRect();return q.width>0&&q.left>=0&&q.right<=W+1}), n:L.length, over:document.documentElement.scrollWidth-W, box:t.scrollHeight<=t.clientHeight+2, text:x.innerText};}""", f)
            ok(tag + ': %s shown with its placeholders, inside the screen' % f, g['fit'] and g['n'] == n and g['over'] <= 1 and g['box'], g)
            if lang == 'en': ok(tag + ': %s reads in English' % f, not any('\u0621' <= c <= '\u064a' for c in g['text']), g['text'])
            if SHOTS: p.screenshot(path=os.path.join(SHOTS, 'set-%s-%d-%s-%s.png' % (f, w, theme, lang)))
        p.evaluate("()=>previewTemplate()"); p.wait_for_timeout(200); pv = p.evaluate("()=>document.getElementById('waPreviewBubble').textContent"); p.evaluate("()=>closeWaPreview()")
        ok(tag + ': the preview shows both cases of each, nothing raw', '{' not in pv and 'أُلغي موعدكم يوم ' in pv and 'لم تحضروا إلى موعدكم يوم ' + num(-1) in pv and pv.count('تحرّر لدينا موعد أبكر') == 2 and pv.count('موعدكم الحالي') == 1, pv[-900:])
        p.locator('#btnSaveWa').click(); p.wait_for_timeout(900)
        ok(tag + ': untouched ⇒ stored as «default»', 'whatsapp_noshow_template' in row and row['whatsapp_noshow_template'] is None and row.get('whatsapp_earlier_slot_template', 0) is None, row)
        p.locator('.stg-tpl-btn[data-tpl="fNoShowTemplate"]').click(); p.fill('#fNoShowTemplate', 'نص العيادة {patient_name} ')
        p.evaluate("()=>{var t=document.getElementById('fNoShowTemplate'); t.setSelectionRange(t.value.length,t.value.length);}"); p.locator('.wa-placeholder-pill[onclick*="fNoShowTemplate"]', has_text='{last_date}').click()
        p.locator('.stg-tpl-btn[data-tpl="fEarlierSlotTemplate"]').click(); p.fill('#fEarlierSlotTemplate', 'عرض {patient_first_name} لدى {clinic_name}')
        p.locator('#btnSaveWa').click(); p.wait_for_timeout(900)
        ok(tag + ': both saved', row.get('whatsapp_noshow_template') == 'نص العيادة {patient_name} {last_date}' and row.get('whatsapp_earlier_slot_template') == 'عرض {patient_first_name} لدى {clinic_name}', row)
        m, e1 = missed(b, db, *look); a, e2 = waiting(b, db, *look)
        ok(tag + ': the clinic text goes out from both pages', m['P1'] == 'نص العيادة سامر خليل ' + num(-1) and a['A3'] == 'عرض رنا لدى عيادة النور', (m, a))
        p.evaluate("()=>{resetTemplate()}"); p.wait_for_selector('.sy-dialog .btn-sy-ok'); p.wait_for_timeout(200); dt = p.inner_text('.sy-dialog'); p.locator('.sy-dialog .btn-sy-ok').click(); p.wait_for_timeout(300)
        ok(tag + ': restore names both and brings them back', all(p.input_value('#' + f) == D[f] for f in D) and (('missed appointment' in dt and 'thirteen' in dt) if lang == 'en' else ('الغياب عن الموعد' in dt and 'الموعد الأبكر' in dt)), dt)
        ok(tag + ': no JS error', not errs and not e1 and not e2, (errs + e1 + e2)[:3]); ctx.close()

MUTANTS = [
    ('patients.html', "      PRM_NOSHOW_TPL   = cs.data.whatsapp_noshow_template || '';\n", "", edit),
    ('patients.html', "last.status === 'cancelled' ? 'أُلغي موعدكم' : ", "", send),
    ('patients.html', "window.SyClinicMsg.missed(PRM_NOSHOW_TPL.trim() || DEFAULT_NOSHOW_TPL, d, DEFAULT_NOSHOW_TPL)", "(PRM_NOSHOW_TPL.trim() || DEFAULT_NOSHOW_TPL)", send),
    ('supabase-init.js', "if (ask && at >= 0 && !out.some(contact)) {", "if (false) {", send),
    ('supabase-init.js', "if (ks.length && !ks.every(function (k) { return alive(s, k); })) {", "if (ks.length && ks.length === toks(s).length) {", send),
    ('appt-wa.js', "if (!a.time) d.time = '';", "", send),
    ('appt-wa.js', "encodeURIComponent(waitlistMsg(a))", "encodeURIComponent('')", send),
    ('appt-wa.js', "window.SyClinicMsg.drop(tpl, d) ||", "tpl ||", send),
    ('settings.html', "    whatsapp_noshow_template: noShowTemplate,\n", "", edit),
    ('settings.html', "    whatsapp_earlier_slot_template: earlierSlotTemplate,\n", "", edit),
    ('settings.html', "if (ns) ns.value = DEFAULT_NOSHOW_TEMPLATE;", "", edit),
    ('settings.html', "{ clinic_phone: document.getElementById('fClinicPhone').value.trim() }, over)", "{}, {})", edit),
]
with sync_playwright() as pw:
    b = pw.chromium.launch()
    if not SELF:
        send(b); edit(b)
        for f in FAILS: print('FAIL ' + f)
        print(('✅' if not FAILS else '❌') + ' noshow-msg: %d/%d على الصفحات الحقيقية' % (N[0] - len(FAILS), N[0]))
        b.close(); sys.exit(1 if FAILS else 0)
    bit = 0
    for f, a, r, fn in MUTANTS:
        MUT.clear(); MUT[f] = (a, r); FAILS.clear()
        try: fn(b)
        except Bite: pass
        except Exception as e: print('⚠️ ' + str(e)[:200]); FAILS.append('exception')
        if FAILS: bit += 1
        else: print('❌ طفرةٌ لم تعضّ: ' + f + ' :: ' + a[:60])
    b.close()
    print(('✅' if bit == len(MUTANTS) else '❌') + ' noshow-msg --self-test: %d/%d طفرات تعضّ' % (bit, len(MUTANTS)))
    sys.exit(0 if bit == len(MUTANTS) else 1)
