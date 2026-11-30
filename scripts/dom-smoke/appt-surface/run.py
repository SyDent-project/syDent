#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""v838 — اسمُ موضع الجلسة لا رمزُه، على الصفحات الحقيقية بمتصفحٍ حقيقي فوق القاعدة الوهمية (e2e/backend.py).
يكمّل prove-appt-surface-names.js (المرآةُ والمواضعُ والترجمة) بما لا يراه إلا متصفح:
  appt  — صفحةُ المواعيد: نافذةُ الموعد (المربوطة · قائمةُ الإنشاء) ونافذةُ الإكمال — حاسوب فاتح عربي · هاتف داكن إنجليزي
  card  — بطاقةُ المريض: قائمةُ علاجات الموعد (المربوطة · الإنشاء) — حاسوب داكن عربي · هاتف فاتح إنجليزي
  dash  — لوحةُ التحكم: سؤالُ «خرج» لموعدٍ عليه علاجٌ مخطّط واحد
بكلٍّ: الاسمُ التشريحي (كل الجذور · إنسي·إطباقي·وحشي · التاج كامل · الجذر الحنكي…) · لا رمزَ خاماً · السن كاملاً بلا قوس ·
اسمُ العلاج كما هو · الموضعُ داخل سطره على الهاتف · الإنجليزيةُ بلا خليط · صفرُ خطأ JS.
--self-test: كلُّ طفرةٍ (ملفٌ يُخدَّم معدَّلاً) يجب أن تُسقط سيناريو."""
import os, sys, re, time
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'e2e'))
try:
    from playwright.sync_api import sync_playwright
except ImportError:
    print('⏭️  playwright غير مثبت — تخطّي مثبت أسماء مواضع الجلسات'); sys.exit(0)
from backend import *
SELF = '--self-test' in sys.argv
PORT = 8852 + (1 if SELF else 0)
serve(PORT)
BASE = 'http://127.0.0.1:%d/' % PORT
FAILS, N, CTXS, MUT = [], [0], [], {}
class Bite(Exception): pass
def ok(tag, c, info=''):
    N[0] += 1
    if not c:
        FAILS.append(tag + (' — ' + str(info)[:300] if info != '' else ''))
        if SELF: raise Bite(tag)

TODAY = time.strftime('%Y-%m-%d')
SES = [  # (id, tooth, surface, type, key)
    ('S1', '36', 'R1R2', 'معالجة لبية', 'root-canal'),
    ('S2', '36', 'MOD', 'حشوة كومبوزت', 'custom_1781292854422'),
    ('S3', '46', 'CROWN_FULL', 'تاج زركون', 'custom_1784821896689'),
    ('S4', '16', 'P3', 'وتد فايبر', 'custom_1783255139568'),
    ('S5', '16', 'R1R3', 'اعادة معالجة', 'custom_1783204794478'),
    ('S6', '11', 'WHOLE', 'أشعة', 'xray'),
]
AR = {'S1': 'السن 36 (كل الجذور)', 'S2': 'السن 36 (إنسي·إطباقي·وحشي)', 'S3': 'السن 46 (التاج كامل)', 'S4': 'السن 16 (الجذر الحنكي)',
      'S5': 'السن 16 (الجذر الدهليزي الإنسي + الجذر الحنكي)', 'S6': 'السن 11'}
EN = {'S1': 'Tooth 36 (All roots)', 'S2': 'Tooth 36 (Mesial·Occlusal·Distal)', 'S3': 'Tooth 46 (Whole crown)', 'S4': 'Tooth 16 (Palatal root)',
      'S5': 'Tooth 16 (Mesiobuccal root + Palatal root)', 'S6': 'Tooth 11'}
RAW = re.compile(r'/(R\d|P\d|MOD|CROWN_FULL|WHOLE)|R1R2|CROWN_FULL|\bP3\b')

def mk_db():
    db = base_db()
    for r in db.t['treatments']:
        for k in ('root_post', 'denture_svc', 'multi_visit', 'pulpotomy'): r.setdefault(k, None)
        r.setdefault('accepts_units', False)
    mk = lambda sid, tooth, sf, typ, key, appt: {'id': sid, 'doctor_id': UID, 'patient_id': 'P1', 'appointment_id': appt, 'type': typ, 'description': typ, 'cost': 50000,
        'currency': 'SYP', 'date': TODAY, 'status': 'planned', 'tooth_num': tooth, 'surface': sf, 'quadrant': None, 'arch': None, 'provider_id': 'D0', 'notes': None,
        'treatment_key': key, 'parent_id': None, 'plan_option': None, 'created_at': TODAY + 'T09:00:00Z'}
    db.t['ledger_sessions'] = [mk(*s, 'A1') for s in SES] + [mk('S9', '36', 'MOD', 'حشوة كومبوزت', 'custom_1781292854422', 'A2')]
    ap = lambda aid, t: {'id': aid, 'doctor_id': UID, 'patient_id': 'P1', 'patient_name': 'سامر خليل', 'date': TODAY, 'time': t, 'duration': 30, 'status': 'confirmed',
        'is_planned': False, 'provider_id': 'D0', 'type': 'علاج', 'notes': None, 'arrived_at': None, 'seated_at': None, 'dismissed_at': None, 'created_at': TODAY + 'T08:00:00Z'}
    db.t['appointments'] = [ap('A1', '10:00'), ap('A2', '11:00')]
    db.t['teeth_status'] = []
    return db

def page(b, db, url, w, h, theme, lang):
    ctx = context(b, db, w, h, theme, lang); CTXS.append(ctx)
    def serve_mut(rt):
        name = rt.request.url.split('?')[0].split('/')[-1]
        if name in MUT:
            s = open(os.path.join(ROOT, name), encoding='utf-8').read(); a, r = MUT[name]
            if a not in s: raise RuntimeError('طفرةٌ بلا مرساة: ' + name)
            ct = 'text/html; charset=utf-8' if name.endswith('.html') else 'application/javascript; charset=utf-8'
            return rt.fulfill(status=200, content_type=ct, body=s.replace(a, r))
        return rt.fallback()
    ctx.route('http://127.0.0.1:%d/**' % PORT, serve_mut)
    p = ctx.new_page(); p.set_default_timeout(20000); errs = []
    p.on('pageerror', lambda e: errs.append(str(e)[:300]))
    p.goto(BASE + url, wait_until='domcontentloaded')
    return ctx, p, errs

ROWS_JS = """(sel)=>{var box=document.querySelector(sel); if(!box) return null; var w=box.getBoundingClientRect();
  return {text: box.innerText, areas: Array.from(box.querySelectorAll('.sess-area')).map(function(e){var r=e.getBoundingClientRect();
    return {t: e.textContent.trim(), inside: r.width>0 && r.left>=w.left-1 && r.right<=w.right+1};})};}"""

def check_list(tag, got, lang, ids):
    want = EN if lang == 'en' else AR
    ok(tag + ': list rendered', bool(got) and len(got['areas']) >= len(ids), got)
    if not got: return
    texts = [a['t'].lstrip('• ').strip() for a in got['areas']]
    ok(tag + ': each session named by its tooth area', all(want[i] in texts for i in ids), texts)
    ok(tag + ': no raw surface code anywhere', not RAW.search(got['text']), got['text'][:300])
    ok(tag + ': whole tooth has no brackets', want['S6'] in texts and not any(t.startswith(want['S6'] + ' (') for t in texts if t == want['S6']), texts)
    ok(tag + ': area stays inside its row', all(a['inside'] for a in got['areas']), got['areas'])
    if lang == 'en': ok(tag + ': area fully English', not any(re.search('[؀-ۿ]', t) for t in texts), texts)
    else: ok(tag + ': treatment names unchanged', 'معالجة لبية' in got['text'] and 'حشوة كومبوزت' in got['text'], got['text'][:200])

def sc_appt(b):
    for w, h, theme, lang in ((1366, 768, 'light', 'ar'), (390, 844, 'dark', 'en')):
        T = 'appt[%d %s %s]' % (w, theme, lang)
        db = mk_db(); ctx, p, errs = page(b, db, 'appointments.html', w, h, theme, lang)
        p.wait_for_function("typeof editAppt === 'function' && typeof sessionsByAppt !== 'undefined' && (sessionsByAppt['A1']||[]).length === 6", timeout=30000)
        p.wait_for_timeout(600)
        p.evaluate("setTimeout(function(){ editAppt('A1'); }, 0)"); p.wait_for_function("document.querySelectorAll('#apptProcList .sess-area').length >= 6 || document.querySelectorAll('#apptProcList > div').length >= 6", timeout=15000)
        p.wait_for_timeout(400)
        check_list(T + ' modal/attached', p.evaluate(ROWS_JS, '#apptProcList'), lang, list(AR))
        p.evaluate("_appProcModeA='create'; _pendingAttachmentsA = sessionsByAppt['A1'].slice(); renderPendingPP_A();"); p.wait_for_timeout(400)
        check_list(T + ' modal/create', p.evaluate(ROWS_JS, '#apptProcList'), lang, list(AR))
        p.evaluate("_appProcModeA='active'; typeof closeModal==='function' && closeModal()"); p.wait_for_timeout(300)
        p.evaluate("openDismissedCompleteModal('A1')"); p.wait_for_function("document.querySelectorAll('#dcmPlannedList .dcm-row').length === 6", timeout=15000); p.wait_for_timeout(400)
        check_list(T + ' complete', p.evaluate(ROWS_JS, '#dcmPlannedList'), lang, list(AR))
        ok(T + ': nothing written', not [x for x in db.writes if x[0] in ('ledger_sessions', 'appointments')], [x[:2] for x in db.writes][:5])
        ok(T + ': zero JS errors', not errs, errs[:2]); ctx.close()

def sc_card(b):
    for w, h, theme, lang in ((1366, 768, 'dark', 'ar'), (390, 844, 'light', 'en')):
        T = 'card[%d %s %s]' % (w, theme, lang)
        db = mk_db(); ctx, p, errs = page(b, db, 'patient-profile.html?id=P1', w, h, theme, lang)
        p.wait_for_function("typeof renderApptProcedureListPP === 'function' && (sessions||[]).filter(function(s){return s.appointment_id==='A1';}).length === 6", timeout=30000)
        p.wait_for_timeout(500)
        p.evaluate("editingApptId='A1'; openModal('apptModal'); setApptProcSectionMode('active'); renderApptProcedureListPP();"); p.wait_for_timeout(400)
        check_list(T + ' attached', p.evaluate(ROWS_JS, '#appProcListPP'), lang, list(AR))
        p.evaluate("setApptProcSectionMode('create'); _pendingAttachmentsPP = sessions.filter(function(s){return s.appointment_id==='A1';}); renderApptProcedureListPP();"); p.wait_for_timeout(400)
        check_list(T + ' create', p.evaluate(ROWS_JS, '#appProcListPP'), lang, list(AR))
        ok(T + ': zero JS errors', not errs, errs[:2]); ctx.close()

def sc_dash(b):
    db = mk_db(); ctx, p, errs = page(b, db, 'index.html', 1366, 768, 'light', 'ar')
    p.wait_for_function("typeof recordDashApptTime === 'function' && typeof _dashUid !== 'undefined' && !!_dashUid", timeout=30000); p.wait_for_timeout(800)
    p.evaluate("setTimeout(function(){ recordDashApptTime('A2', 'dismissed_at', null); }, 0)")   # لا ننتظر الوعد: ينتظر جوابَ الحوار
    p.wait_for_selector('.sy-dialog', timeout=15000); p.wait_for_timeout(300)
    txt = p.inner_text('.sy-dialog')
    ok('dash: the «dismissed» question names the area', '«حشوة كومبوزت — السن 36 (إنسي·إطباقي·وحشي) — ' in txt, txt[:300])
    ok('dash: no raw surface code', not RAW.search(txt), txt[:300])
    ok('dash: zero JS errors', not errs, errs[:2]); ctx.close()

SCEN = {'appt': sc_appt, 'card': sc_card, 'dash': sc_dash}
MUTANTS = [
    ('نافذةُ الموعد ترجع للرمز الخام', 'appt', 'appt-modal.js', "var toothPart = s.tooth_num ? ' • <span class=\"sess-area\">' + escapeHtml((typeof window !== 'undefined' && window.SyTooth) ? window.SyTooth.area(s.tooth_num, s.surface) : 'السن ' + s.tooth_num) + '</span>' : '';",
     "var toothPart = s.tooth_num ? ' • <span class=\"sess-area\">' + escapeHtml((typeof window !== 'undefined' && window.SyTooth) ? window.SyTooth.the(s.tooth_num) : 'السن ' + s.tooth_num) + '/' + s.surface + '</span>' : '';"),
    ('نافذةُ الإكمال ترجع للرمز الخام', 'appt', 'appt-time.js', 'window.SyTooth.area(s.tooth_num, s.surface)', "window.SyTooth.the(s.tooth_num) + '/' + s.surface"),
    ('بطاقةُ المريض ترجع للرمز الخام', 'card', 'pp-appt.js', "toothPart2 = ' • <span class=\"sess-area\">' + escapeHtml(((typeof window !== 'undefined' && window.SyTooth) ? window.SyTooth.area(s.tooth_num, s.surface)", "toothPart2 = ' • <span class=\"sess-area\">' + escapeHtml(((typeof window !== 'undefined' && window.SyTooth) ? window.SyTooth.the(s.tooth_num) + '/' + s.surface"),
    ('سؤالُ «خرج» بلا السطح', 'dash', 'index.html', 'window.SyTooth.area(s.tooth_num, s.surface)', 'window.SyTooth.the(s.tooth_num)'),
    ('«كل الجذور» يضيع', 'appt', 'supabase-init.js', "if (parts.length > 1 && h && parts.length === rootsOf(h)) return 'كل الجذور';", ''),
    ('الموضعُ ملتصقٌ باسم العلاج فلا يُترجم', 'appt', 'appt-time.js', "(area ? '<span class=\"sess-area\">' + escapeHtml(area) + '</span>' : '')", "escapeHtml(area)"),
]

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
            print('dom-smoke/appt-surface ✅ %d توكيداً على الصفحات الحقيقية' % N[0]); return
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
        print('dom-smoke/appt-surface ✅ %d/%d طفرة' % (bit, len(MUTANTS)))

main()
