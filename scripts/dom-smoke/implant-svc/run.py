#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""M281 — «خدمات موقع الزرع» على الصفحات الحقيقية بمتصفحٍ حقيقي فوق القاعدة الوهمية (e2e/backend.py).
الخدمةُ (طعم عظمي · غشاء · رفع جيب · طعم لثوي · تاج على زرعة) جلسةُ فكٍّ مربوطةٌ بسنٍّ مزروع أو مفقود — صفرُ كتابةٍ على المخطط.
  flow  — الزرُّ وقائمةُ العلاجات على السن المزروع والمفقود وحدهما (لا على سنٍّ قائم ولا وهميِّ جسر) · «تاج على زرعة» على
          المزروع وحده، ومنجزاً على زرعةٍ منجزة وحدها · حقلُ «النوع» للطعم والغشاء · الحفظُ من الزر ومن القائمة (منجز · مخطّط) ·
          لا صفَّ مخطط يُكتب · الزرعةُ تبقى مرسومة · العدُّ والتلميح والشارة وموضعُ المخبر · الإنجازُ والحذف لا يمسّان صفَّ الزرعة ·
          منتقي الفك لا يعرضها
  looks — حاسوب فاتح عربي · هاتف داكن إنجليزي: الزرُّ وحقلُ النوع داخل النافذة · الترجمة · بلا أخطاء
  treat — صفحة العلاجات: البلاطة · بطاقاتُ الكتالوج · اقتراحُ الاسم والنوع · الحفظُ بالوسم · قبل الترحيل البلاطةُ مخفية
  appt  — صفحة المواعيد: إكمالُ موعدٍ فيه تاجٌ مخطّط على زرعةٍ مخطّطة يُرفض (ويُقبل حين تُنجز الزرعة أو تكون ضمن الدفعة)
  draw  — M282: الزرعةُ بلا تاج حتى تُسجَّل «تاج على زرعة» (مخطّط ⇒ مهشَّر · منجز ⇒ بلون علاجه · حذفُه ⇒ بلا تاج) بالمنظرين ·
          «موجودة مسبقاً» بلا جلسة تاج بتاجها القديم · «طعم عظمي (حفاظ سنخ)» يحمل نوعَ الطعم على جلسة السن
  guard — M282: الخدماتُ الست و«حفاظ السنخ» محميةٌ من الحذف بصفحة العلاجات (نسخةُ العيادة تُحذف)
  portal — M282: بوابةُ المريض تعرض «موقع الزرعة NN» لا الفك
  window — نافذةُ السن المزروع تفتح على تبويب خدمات الموقع والتاجُ أولاً (مهما كان «الشائع») · زيارةُ متابعة «تركيب التاج»
           على زرعةٍ بلا تاج تقترح تسجيلَه (وتاجٌ مخطّط ⇒ إنجازَه) · لا اقتراحَ والتاجُ منجز
  removal — مراجعة ج1: إزالةُ الزرعة تسأل عن تاجها المخطّط · التاجُ المخطّط لا يُنجز على موقعٍ بلا زرعة (بطاقة ومواعيد) ·
            زرعةٌ جديدة على الموقع لا ترث تاجَ القديمة · الخدمةُ نفسها مخطّطةٌ ⇒ إنجازُها بدل تكرارها
  labels — مراجعة ج1: القوائمُ الثانوية (المواعيد · المتابعة · اللوحة · التقارير) تسمّي جلسةَ الموقع بموقعها · خطوةُ التكلفة «منجز/مخطّط» وحدهما
  file  — ج2: تبويبُ «الزرع» (pp-implant-file.js) — بطاقةٌ لكل زرعة بمرحلتها ومحطّاتها وبياناتها وخطّها الزمني · مواقعُ قيد التحضير ·
          الأزرارُ تفتح النوافذَ القائمة والملفُّ يتبع ما يُحفظ · هاتف داكن إنجليزي
  j4b   — ج4-ب: بطاقةُ الزرعة للمريض (طباعة · نسخ) — تظهر مع زرعةٍ موضوعة · حقولُ الزرعة والدعامة والمواد بلا بيانات سريرية · مهرَّبة · هاتف إنجليزي
  j4c   — ج4-ج: Lot الزرعة من المخزون — الخصمُ يملأ لوتَ الزرعة (سجلٌّ جديد · مفتوحٌ بلا لوت) وخدمة الموقع الفارغة · لا يمسّ المكتوب ·
          الفاشلُ لا يملأ · منتقيا «📦 من المخزون» يملآن ولا يكتبان · المواعيد · هاتف داكن إنجليزي
  j4d   — ج4-د: تبويبُ «🔩 الزرعات» بالتقارير — الأرقام والنسبة · النظام والطبيب · الأسباب · القائمة · بحثُ Lot · Excel · هاتف إنجليزي
  fuask — 21/12: سؤالُ الزيارة القادمة يسمّي الزرعةَ وخطوتَها · لا يُسأل مع زيارةٍ مخطّطة على الموقع ولو تحت الطعم
  j4a   — ج4-أ (M285): سجلُّ الزرعة الموسّع (العزم · ISQ عند الوضع وعند الكشف · نوع العظم · التوقيت · المراحل) — خارج المدى لا يُكتب ·
          «تعديل» يحدّث السجلَّ نفسَه (المعرّف + المالك + المريض) · «إلغاء التعديل» · السطرُ بنافذة السجل وبطاقة «الزرعات» وملف الزرع ·
          «Lot #» لمادة خدمة الموقع (لا للتاج) ولـ«حفاظ السنخ» بشريحته وبالخط الزمني · هاتف داكن إنجليزي
  j3    — ج3 (M283): «دعامة على زرعة» خدمةُ موقعٍ بنوعها (خمسة أنواع) ورسمِها فوق الزرعة حتى يغطّيها تاجٌ منجز · إزالةُ الزرعة تسأل
          — لزرعةٍ وُضعت — عن السبب ثم التاريخ وتختم سجلَّ الزرعة (الإلغاءُ لا يغيّر شيئاً · «تصحيح تسجيل» المسارُ القديم) · ملفُّ الزرع
          يعرض «زرعات أُزيلت» بفشلٍ مبكر/متأخر · زرعةٌ لاحقة لا ترث تاجَ المُزالة · طعمُ السنخ بتلميح السن المزروع · هاتف داكن إنجليزي
--self-test: كلُّ طفرةٍ (ملفٌ يُخدَّم معدَّلاً) يجب أن تُسقط سيناريو."""
import os, sys, json, time
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'e2e'))
try:
    from playwright.sync_api import sync_playwright
except ImportError:
    print('⏭️  playwright غير مثبت — تخطّي مثبت خدمات موقع الزرع'); sys.exit(0)
from backend import *
SELF = '--self-test' in sys.argv
PORT = 8862 + (1 if SELF else 0)
serve(PORT)
BASE = 'http://127.0.0.1:%d/' % PORT
FAILS, N, CTXS, MUT = [], [0], [], {}
SHOTS = os.environ.get('ISV_SHOTS')
class Bite(Exception): pass
def ok(tag, c, info=''):
    N[0] += 1
    if not c:
        FAILS.append(tag + (' — ' + str(info)[:300] if info != '' else ''))
        if SELF: raise Bite(tag)
SVC = [('implant-crown', 'تاج على زرعة', True, 'crown'), ('implant-bone-graft', 'طعم عظمي (موقع زرعة)', False, 'graft'),
       ('implant-membrane', 'غشاء (موقع زرعة)', False, 'membrane'), ('sinus-lift-open', 'رفع جيب مفتوح', False, 'sinus'),
       ('sinus-lift-closed', 'رفع جيب مغلق', False, 'sinus'), ('implant-soft-graft', 'طعم لثوي (موقع زرعة)', False, 'soft'),
       ('implant-abutment', 'دعامة على زرعة', False, 'abutment')]   # ج3 (M283)

def mk_db(migrated=True):
    db = base_db()
    for r in db.t['treatments']:
        for k in ('root_post', 'denture_svc', 'multi_visit', 'pulpotomy', 'material', 'bridge_svc'): r.setdefault(k, None)
        r.setdefault('accepts_units', False)
        if migrated: r.setdefault('implant_svc', None)
        else: r.pop('implant_svc', None)
    # الكتالوجُ المرجعي (CLINIC_CATALOG) يحمل الخدماتِ الست بوسمها؛ قبل الترحيل تسقط الوسوم (تصير علاجاتِ فكٍّ عادية)
    def ts(tooth, sf, key, st, unit=None):
        return {'doctor_id': UID, 'patient_id': 'P1', 'tooth_num': str(tooth), 'surface': sf, 'treatment_key': key, 'status': st,
                'provider_id': None, 'review_at': None, 'unit_id': unit}
    # 36 زرعةٌ منجزة · 26 زرعةٌ مخطّطة · 46 مفقود · 14–16 جسرٌ قائم (15 وهمي) · 11 قائم
    db.t['teeth_status'] = [ts(36, 'WHOLE', 'implant', 'completed'), ts(26, 'WHOLE', 'implant', 'planned'), ts(46, 'WHOLE', 'extracted', 'completed'),
                            ts(14, 'WHOLE', 'bridge', 'completed', 'U1'), ts(15, 'WHOLE', 'extracted', 'completed'), ts(15, 'PONTIC', 'bridge', 'completed', 'U1'),
                            ts(16, 'WHOLE', 'bridge', 'completed', 'U1')]
    db.t['ledger_sessions'] = []
    return db

def ctx_for(b, db, w=1366, h=768, theme='light', lang='ar'):
    ctx = context(b, db, w, h, theme, lang); CTXS.append(ctx)
    def serve_mut(rt):
        name = rt.request.url.split('?')[0].split('/')[-1]
        if name in MUT:
            s = open(os.path.join(ROOT, name), encoding='utf-8').read(); a, r = MUT[name]
            if a not in s: raise RuntimeError('طفرةٌ بلا مرساة: ' + name)
            ct = 'text/html; charset=utf-8' if name.endswith('.html') else ('text/css; charset=utf-8' if name.endswith('.css') else 'application/javascript; charset=utf-8')
            return rt.fulfill(status=200, content_type=ct, body=s.replace(a, r, 1))
        return rt.fallback()
    ctx.route('http://127.0.0.1:%d/**' % PORT, serve_mut)
    return ctx

def open_card(b, db, w=1366, h=768, theme='light', lang='ar'):
    ctx = ctx_for(b, db, w, h, theme, lang)
    p = ctx.new_page(); p.set_default_timeout(15000); errs = []
    p.on('pageerror', lambda e: errs.append(str(e)[:300]))
    p.goto(BASE + 'patient-profile.html?id=P1')
    p.wait_for_selector('#lowerJaw [data-tooth-cell="36"] svg', timeout=20000)
    p.wait_for_timeout(500)
    p.evaluate("(function(){window.__toasts=[];var o=window.showToast;window.showToast=function(m){window.__toasts.push(String(m));return o&&o.apply(this,arguments);};})()")
    return ctx, p, errs

def open_tooth(p, n, click=False):
    if click:
        p.evaluate("(n)=>document.querySelector('#upperJaw [data-tooth-cell=\"'+n+'\"], #lowerJaw [data-tooth-cell=\"'+n+'\"]').scrollIntoView({block:'center'})", str(n))
        p.click('[data-tooth-cell="%s"] svg' % n, force=True)
    else:
        p.evaluate("(n)=>openToothModal(n,'WHOLE')", n)
    p.wait_for_selector('#toothModal.open', timeout=8000); p.wait_for_timeout(250)
def close_tooth(p):
    p.evaluate("closeModal('toothModal')"); p.wait_for_timeout(150)
def dialog(p, which='ok', pick=None):
    p.wait_for_selector('.sy-dialog', timeout=8000)
    txt = p.inner_text('.sy-dialog')
    if pick is not None: p.click('.sy-dialog .sy-dialog-choice:has-text("%s")' % pick)
    else:
        btns = p.query_selector_all('.sy-dialog .modal-foot button')
        (btns[-1] if which == 'ok' else btns[0]).click()
    p.wait_for_timeout(400)
    return txt
def tx_names(p):
    p.evaluate("(function(){var t=document.querySelector('#txTabs .tx-tab[data-txtab=implantology]'); if(t) switchTxTab('implantology');})()"); p.wait_for_timeout(100)
    return p.evaluate("Array.from(document.querySelectorAll('#toothOptsContainer .topt span')).map(x=>x.textContent.trim())")
def isv_btn(p): return p.evaluate("(function(){var b=document.querySelector('#toothModal .isv-open'); if(!b) return null; var box=document.querySelector('#toothModal .modal-box').getBoundingClientRect(), r=b.getBoundingClientRect(); return {txt:b.textContent.trim(), inRow:!!b.closest('.tx-special-row'), inside: r.left>=box.left-1 && r.right<=box.right+1 && r.width>0};})()")
def chart_rows(db): return sorted([(r['tooth_num'], r['surface'], r['treatment_key'], r['status']) for r in db.t['teeth_status']])
def ts_writes(db): return [w for w in db.writes if w[0] == 'teeth_status' and w[1] in ('POST', 'PATCH', 'DELETE')]
def posts(db): 
    out = []
    for w in db.writes:
        if w[0] == 'ledger_sessions' and w[1] == 'POST':
            b = w[2]; out.append(b[0] if isinstance(b, list) else b)
    return out
def save(p): p.click('#toothFoot button[onclick="saveToothTreatment()"]'); p.wait_for_timeout(900)
def toasts(p): return p.evaluate('window.__toasts')

def sc_flow(b):
    db = mk_db(); ctx, p, errs = open_card(b, db)
    rows0 = chart_rows(db)
    # ① السنُّ المزروع: الزرُّ والخدماتُ كلها (والتاج) — كان مقفلاً بلا أي علاج
    open_tooth(p, 36, click=True)
    # 21/12 (المالك): الزرُّ بالنافذة كان يكرّر بطاقاتِ تبويب «زراعة» ⇒ أُزيل؛ الخدمةُ من البطاقة
    ok('implant: no «🦴 خدمة على موقع الزرعة» button in the tooth window (the tab cards do it)', isv_btn(p) is None and 'خدمة على موقع الزرعة' not in p.inner_text('#toothModal'), isv_btn(p))
    nm = tx_names(p)
    ok('implant: every site service is offered, the crown included', all(n in nm for _, n, _, _ in SVC), nm)
    ok('implant: the implantology tab offers the site services and nothing else', [x for x in nm if x and x not in [n for _, n, _, _ in SVC]] == [], nm)
    close_tooth(p)
    # ② المفقود: الخدماتُ بلا التاج، تحت فاصلها · الوهمي والقائم: لا شيء
    open_tooth(p, 46)
    nm = tx_names(p); sp = p.evaluate("Array.from(document.querySelectorAll('#toothOptsContainer .tx-sep')).map(x=>x.textContent.trim())")
    ok('missing tooth: no button; graft/membrane/sinus offered under «خدمات موقع الزرع», the crown is not', isv_btn(p) is None and 'طعم عظمي (موقع زرعة)' in nm and 'رفع جيب مفتوح' in nm
       and 'تاج على زرعة' not in nm and 'دعامة على زرعة' not in nm and 'خدمات موقع الزرع' in sp and 'زراعة' in nm, [nm, sp])
    close_tooth(p)
    for n in (15, 14, 11):
        open_tooth(p, n)
        allnm = p.evaluate("(function(){var o=[];Array.from(document.querySelectorAll('#txTabs .tx-tab')).forEach(function(t){switchTxTab(t.getAttribute('data-txtab'));Array.from(document.querySelectorAll('#toothOptsContainer .topt span')).forEach(function(x){o.push(x.textContent.trim());});});return o;})()")
        ok('tooth %d (pontic / abutment / standing): no button, no site service' % n, isv_btn(p) is None and not any(nn in allnm for _, nn, _, _ in SVC), [isv_btn(p), allnm[-4:]])
        close_tooth(p)
    # ③ من بطاقة التبويب: طعمٌ عظمي منجز بنوعه — صفرُ كتابةٍ على المخطط والزرعةُ مرسومة
    open_tooth(p, 36)
    ok('the «زراعة» tab card starts the site service', pick_tx(p, 'طعم عظمي (موقع زرعة)') is True); p.wait_for_timeout(350)
    st = p.evaluate("({t: document.getElementById('toothStep2Title').textContent, step2: getComputedStyle(document.getElementById('toothStep2')).display, mat: (function(){var s=document.getElementById('isvMat'); return s ? Array.from(s.options).map(function(o){return o.value;}) : null;})(), lbl: (document.querySelector('#isvMatBox label')||{}).textContent})")
    ok('step 2 opens titled with the site and offers the graft type', st['step2'] == 'block' and 'موقع الزرعة 36' in st['t'] and st['mat'] == ['', 'autograft', 'allograft', 'xenograft', 'alloplast'] and 'نوع الطعم' in (st['lbl'] or ''), st)
    ok('graft: «يحتاج جلسات متابعة» is shown and off by default (a finished session)', p.evaluate("(function(){var b=document.getElementById('fuNeedBox'), c=document.getElementById('fuNeed'); return !!b && b.style.display !== 'none' && c.checked === false;})()"))
    p.select_option('#isvMat', 'xenograft'); p.fill('#toothCost', '150'); save(p)
    body = (posts(db) or [{}])[-1]
    ok('one session: jaw session tied to the site with its graft type', body.get('implant_site') == '36' and body.get('implant_mat') == 'xenograft' and body.get('tooth_num') is None
       and body.get('arch') == 'L' and body.get('treatment_key') == 'implant-bone-graft' and body.get('status') == 'completed' and float(body.get('cost') or 0) == 150
       and body.get('description') == 'موقع الزرعة 36', body)
    ok('zero chart writes and the rows are unchanged', not ts_writes(db) and chart_rows(db) == rows0, ts_writes(db))
    ok('the implant is still drawn', p.evaluate("isImplant(36) && !!document.querySelector('.implant-cell[data-tooth-cell=\"36\"]')"))
    chip = p.evaluate("Array.from(document.querySelectorAll('.sess-chip')).map(function(x){return x.textContent.trim();})")
    ok('the session row shows the site and the graft type, not the whole jaw', any(c.startswith('🦴 موقع الزرعة 36') for c in chip) and any('Xenograft' in c for c in chip) and not any('الفك السفلي' in c for c in chip), chip)
    wh = p.evaluate("(function(){var s=sessions.find(function(x){return x.implant_site;}); return {d: SyDenture.sessWhere(s), lab: window.SyLabSlip ? SyLabSlip.area({arch:'L', description:'موقع الزرعة 36'}) : null, bad: window.SyLabSlip ? SyLabSlip.area({arch:'U', description:'موقع الزرعة 36'}) : null};})()")
    ok('every other list (appointments · plan · timeline) and the lab order show the site', wh['d'] == 'موقع الزرعة 36' and wh['lab'] and wh['lab']['teeth'] == [36] and not (wh['bad'] and wh['bad'].get('teeth') == [36]), wh)
    ok('toast names the site', any('✅ تم تسجيل طعم عظمي (موقع زرعة)' in t and 'موقع الزرعة 36' in t for t in toasts(p)), toasts(p))
    # ④ السجلّ: التلميحُ على السن المزروع (العدُّ كان على الزرّ المُزال — السجلُّ بتبويب «الزرع»)
    tip = p.evaluate("(function(){var t=document.querySelector('[data-tooth-cell=\"36\"] .tooth-tip'); return t ? t.textContent : '';})()")
    ok('tooltip of the implant shows the last service with its type', 'خدمات موقع الزرع' in tip and 'طعم عظمي (موقع زرعة)' in tip and 'Xenograft' in tip and 'زراعة' in tip, tip[-160:])
    ok('an implant without services keeps its plain cell', p.evaluate("!document.querySelector('[data-tooth-cell=\"26\"] .tooth-tip') && !!document.querySelector('[data-tooth-cell=\"26\"][title]')"))
    # ⑤ الغشاء من القائمة مخطّطاً — نوعُ الغشاء لا الطعم
    open_tooth(p, 36); tx_names(p)
    p.click('#toothOptsContainer button:has-text("غشاء (موقع زرعة)")'); p.wait_for_timeout(350)
    mats = p.evaluate("(function(){var s=document.getElementById('isvMat'); return s ? Array.from(s.options).map(function(o){return o.value;}) : null;})()")
    ok('membrane: its own type list', mats == ['', 'resorbable', 'nonresorbable'], mats)
    fu0 = p.evaluate("document.getElementById('fuNeed').checked")
    p.select_option('#isvMat', 'nonresorbable'); p.wait_for_timeout(100)
    fu1 = p.evaluate("document.getElementById('fuNeed').checked")
    p.select_option('#isvMat', 'resorbable'); p.wait_for_timeout(100)
    fu2 = p.evaluate("document.getElementById('fuNeed').checked")
    ok('membrane: follow-up off by default · a non-resorbable membrane turns it on (its removal visit) · resorbable turns it back off', fu0 is False and fu1 is True and fu2 is False, [fu0, fu1, fu2])
    p.select_option('#isvMat', 'nonresorbable'); p.evaluate("pickStatus('planned')"); save(p)
    pl = [s for s in db.t['ledger_sessions'] if s.get('status') == 'planned']
    ok('list path: planned membrane saved with the site and its type', len(pl) == 1 and pl[0].get('implant_site') == '36' and pl[0].get('implant_mat') == 'nonresorbable' and pl[0].get('tooth_num') is None, pl)
    ok('still zero chart writes', not ts_writes(db), ts_writes(db))
    # ⑥ التاج: مخطّطاً على زرعةٍ مخطّطة يُقبل، منجزاً يُرفض؛ ولا حقلَ نوع
    open_tooth(p, 26); tx_names(p)
    p.click('#toothOptsContainer button:has-text("تاج على زرعة")'); p.wait_for_timeout(350)
    ok('crown: no type field', p.evaluate("!document.getElementById('isvMatBox')"))
    p.evaluate("pickStatus('completed')"); p.wait_for_timeout(100)
    ok('crown: «يحتاج جلسات متابعة» is on by default (impression · try-in · fit)', p.evaluate("document.getElementById('fuNeed').checked === true"))
    n0 = len(db.t['ledger_sessions'])
    p.evaluate("pickStatus('completed')"); p.fill('#toothCost', '200'); save(p)
    ok('crown completed on a planned implant is refused', len(db.t['ledger_sessions']) == n0 and any('الزرعة مخطّطة ولم توضع بعد' in t for t in toasts(p)), toasts(p)[-2:])
    p.evaluate("pickStatus('planned')"); save(p)
    cr = [s for s in db.t['ledger_sessions'] if s.get('treatment_key') == 'implant-crown']
    ok('crown planned on a planned implant is saved (upper jaw site)', len(cr) == 1 and cr[0].get('implant_site') == '26' and cr[0].get('arch') == 'U' and cr[0].get('status') == 'planned' and not cr[0].get('implant_mat'), cr)
    # ⑥أ إنجازُ التاج المخطّط وزرعتُه مخطّطة يُرفض — ويُقبل بعد إنجاز الزرعة (يُختبر بالمواعيد أيضاً)
    close_tooth(p); t0 = len(toasts(p))
    p.evaluate("(i)=>{completeSessionFromProfile(i)}", cr[0]['id'] if cr else None); p.wait_for_timeout(600)
    still = [s for s in db.t['ledger_sessions'] if s.get('treatment_key') == 'implant-crown']
    ok('completing a planned crown while its implant is still planned is refused, naming the tooth',
       len(still) == 1 and still[0].get('status') == 'planned' and not p.query_selector('.sy-dialog') and any('زرعة السن 26 مخطّطة ولم توضع بعد' in t for t in toasts(p)[t0:]), toasts(p)[t0:])
    # ⑥ب التاجُ المخبري على الزرعة المنجزة: «حفظ + إرسال لمخبر» يحفظ الجلسة ويفتح طلبَ المخبر برقم السن ونوع العمل والموقع
    open_tooth(p, 36); tx_names(p)
    p.click('#toothOptsContainer button:has-text("تاج على زرعة")'); p.wait_for_timeout(350)
    p.evaluate("pickStatus('completed')"); p.fill('#toothCost', '250')
    p.click('#toothFoot button[onclick="saveRegionalAndOpenLab()"]'); p.wait_for_timeout(1500)
    lab = p.evaluate("(function(){var m=document.getElementById('labOrderModal'); if(!m || !m.classList.contains('open')) return null; var w=document.getElementById('labOrderWorkType'); return {tooth: document.getElementById('labOrderTooth').value, notes: (document.getElementById('labOrderNotes')||{}).value || '', work: w ? (w.options[w.selectedIndex]||{}).textContent : ''};})()")
    crc = [s for s in db.t['ledger_sessions'] if s.get('treatment_key') == 'implant-crown' and s.get('status') == 'completed']
    ok('crown on a placed implant with the lab: session saved and the lab order opens with tooth 36, the site and the work type',
       len(crc) == 1 and crc[0].get('implant_site') == '36' and lab and lab['tooth'] == '36' and 'موقع الزرعة 36' in lab['notes'] and 'تاج على زرعة' in (lab['work'] or ''), [crc, lab])
    ok('the lab path writes no chart row', not ts_writes(db), ts_writes(db))
    p.evaluate("closeModal('labOrderModal')"); p.wait_for_timeout(200)
    # ⑦ حقلُ النوع لا يتسرّب لعلاجٍ آخر
    open_tooth(p, 46); tx_names(p)
    p.click('#toothOptsContainer button:has-text("رفع جيب مفتوح")'); p.wait_for_timeout(300)
    had = p.evaluate("!!document.getElementById('isvMatBox')")
    close_tooth(p); open_tooth(p, 11)
    ok('the type field belongs to its service only (gone on the next tooth window)', had and p.evaluate("!document.getElementById('isvMatBox')"))
    close_tooth(p)
    # ⑧ إنجازُ المخطّط ثم حذفُ الكل — صفُّ الزرعة لا يتحرك
    sid = pl[0]['id'] if pl else None
    p.evaluate("(i)=>{completeSessionFromProfile(i)}", sid); p.wait_for_timeout(400)
    if p.query_selector('.sy-dialog'): dialog(p, 'ok')
    p.wait_for_timeout(800)
    ok('completing a planned service writes no chart row', not ts_writes(db) and chart_rows(db) == rows0, ts_writes(db))
    for i in [s['id'] for s in db.t['ledger_sessions']]:
        p.evaluate("(i)=>{delSession(i,{skipConfirm:true})}", i); p.wait_for_timeout(400)
        if p.query_selector('.sy-dialog'): dialog(p, 'ok')
        p.wait_for_timeout(700)
    ok('deleting them writes no chart row', not ts_writes(db) and chart_rows(db) == rows0 and not db.t['ledger_sessions'], [ts_writes(db), len(db.t['ledger_sessions'])])
    ok('implant still drawn after delete', p.evaluate("isImplant(36) && isImplant(26)"))
    # ⑨ منتقي الفك/الفم لا يعرضها
    p.evaluate("openRegionalTreatmentPicker()"); p.wait_for_timeout(500)
    reg = p.evaluate("Array.from(document.querySelectorAll('#toothOptsContainer .topt span')).map(x=>x.textContent.trim())")
    ok('the jaw/mouth picker does not offer them (and does list jaw treatments)', not any(n in reg for _, n, _, _ in SVC) and 'تبييض' in reg, reg[-5:])
    close_tooth(p)
    ok('no page errors', not errs, errs)

def sc_looks(b, combos=(('desk', 'light', 'ar'), ('phone', 'dark', 'en'), ('phone', 'light', 'ar'), ('desk', 'dark', 'en'))):
    for dev, theme, lang in combos:
        w, h = (1366, 768) if dev == 'desk' else (390, 844)
        db = mk_db(); ctx, p, errs = open_card(b, db, w, h, theme, lang)
        tag = '%s/%s/%s' % (dev, theme, lang)
        open_tooth(p, 36)
        ok(tag + ': no site-service button in the tooth window', isv_btn(p) is None)
        if SHOTS: p.screenshot(path=os.path.join(SHOTS, 'isv-%s-%s-%s-tooth.png' % (dev, theme, lang)))
        ok(tag + ': the tab card starts the service', pick_tx(p, 'طعم عظمي (موقع زرعة)') is True); p.wait_for_timeout(500)
        st = p.evaluate("(function(){var t=document.getElementById('toothStep2Title').textContent, s=document.getElementById('isvMat'), box=document.querySelector('#toothModal .modal-box').getBoundingClientRect(), r=s?s.getBoundingClientRect():null; return {t:t, opts: s?Array.from(s.options).map(function(o){return o.textContent.trim();}):null, lbl:(document.querySelector('#isvMatBox label')||{}).textContent, inside: !!r && r.left>=box.left-1 && r.right<=box.right+1 && r.width>60, over: document.documentElement.scrollWidth-innerWidth};})()")
        ok(tag + ': the type field sits inside the window, no horizontal scroll', st['inside'] and st['over'] <= 1, st)
        if lang == 'en': ok(tag + ': step title and type list translated', 'implant site 36' in st['t'] and 'Graft type' in (st['lbl'] or '') and st['opts'] and 'Xenograft' in st['opts'] and 'Autograft' in st['opts'], st)
        if SHOTS: p.screenshot(path=os.path.join(SHOTS, 'isv-%s-%s-%s-step2.png' % (dev, theme, lang)))
        ok(tag + ': no page errors', not errs, errs)
        ctx.close(); CTXS.remove(ctx)

def open_tx(b, db, w=1366, h=768, theme='light', lang='ar'):
    ctx = ctx_for(b, db, w, h, theme, lang)
    p = ctx.new_page(); p.set_default_timeout(15000); errs = []
    p.on('pageerror', lambda e: errs.append(str(e)[:300]))
    p.goto(BASE + 'treatments.html'); p.wait_for_selector('.tx-card, .treat-card, [data-tx-id]', timeout=20000); p.wait_for_timeout(600)
    return ctx, p, errs

def sc_treat(b):
    db = mk_db(); ctx, p, errs = open_tx(b, db)
    st = p.evaluate("""({m: window.__m281T, tile: getComputedStyle(document.querySelector('.target-opt[data-target="implant_service"]')).display,
        ui: uiTargetOf(treatments.find(function(t){return t.treatment_key==='implant-crown'})),
        s1: suggestTargetFromName('تاج على زرعة'), s2: suggestTargetFromName('طعم عظمي مع الزرعة'), s3: suggestTargetFromName('رفع جيب مغلق'), s4: suggestTargetFromName('غشاء كولاجين'),
        imp: suggestTargetFromName('زراعة'), cr: suggestTargetFromName('تاج زركون'), sock: suggestTargetFromName('طعم عظمي (حفاظ سنخ)'),
        k: ['تاج على زرعة','غشاء (موقع زرعة)','رفع جيب مفتوح','طعم لثوي (موقع زرعة)','طعم عظمي (موقع زرعة)','تنظيف حول الزرعة'].map(suggestImplantKindFromName)})""")
    ok('migrated: tile shown · catalogue card maps to it · names suggest it (implant, crown and socket graft keep theirs)',
       st['m'] and st['tile'] != 'none' and st['ui'] == 'implant_service' and st['s1'] == st['s2'] == st['s3'] == st['s4'] == 'implant_service'
       and st['imp'] == 'implant' and st['cr'] == 'crown_full' and st['sock'] == 'whole', st)
    ok('the name suggests the kind', st['k'] == ['crown', 'membrane', 'sinus', 'soft', 'graft', 'other'], st['k'])
    # ج3 (M283): «دعامة على زرعة» — بطاقتُها ببلاطة خدمة الموقع، واسمُها يقترح البلاطةَ والنوع، وتعديلُها يحفظ الوسم
    ab = p.evaluate("""(function(){var t=treatments.find(function(x){return x.treatment_key==='implant-abutment';});
        return {ui: t ? uiTargetOf(t) : null, s: suggestTargetFromName('دعامة على زرعة'), s2: suggestTargetFromName('دعامة زركون فوق الزرعة'), k: suggestImplantKindFromName('دعامة على زرعة'), id: t ? t.id : null,
                opt: !!document.querySelector('#tImplantKind option[value="abutment"]')};})()""")
    ok('the abutment card maps to the site-service tile; its name suggests the tile and the kind', ab['ui'] == 'implant_service' and ab['s'] == 'implant_service' and ab['s2'] == 'implant_service' and ab['k'] == 'abutment' and ab['opt'], ab)
    p.evaluate("(i)=>{editTreatment(i)}", ab["id"]); p.wait_for_timeout(500)
    ek = p.evaluate("({t: pickedTarget, k: document.getElementById('tImplantKind').value})")
    p.evaluate("saveTreatment()"); p.wait_for_timeout(900)
    upd = [w for w in db.writes if w[0] == 'treatments' and w[1] == 'PATCH']
    ub = upd[-1][2] if upd else {}
    ok('editing the abutment opens on its tile and kind, and saving keeps the tag', ek['t'] == 'implant_service' and ek['k'] == 'abutment' and ub.get('implant_svc') == 'abutment' and ub.get('target_part') == 'arch', [ek, ub])
    dbt = p.evaluate("dbTargetOf('implant_service')")
    ok('tile → arch, no denture tag', dbt.get('target_part') == 'arch' and not dbt.get('denture_svc') and not dbt.get('bridge_svc'), dbt)
    p.evaluate("openAddModal ? openAddModal() : openModal('treatmentModal')"); p.wait_for_timeout(400)
    p.fill('#tName', 'غشاء تيتانيوم'); p.dispatch_event('#tName', 'input'); p.wait_for_timeout(300)
    stt = p.evaluate("({t: pickedTarget, k: document.getElementById('tImplantKind').value, shown: getComputedStyle(document.getElementById('tImplantKindWrap')).display})")
    ok('typing the name selects the tile, shows the kind field and picks «غشاء»', stt['t'] == 'implant_service' and stt['k'] == 'membrane' and stt['shown'] != 'none', stt)
    p.fill('#tPrice', '0'); p.evaluate("saveTreatment()"); p.wait_for_timeout(900)
    ins = [w for w in db.writes if w[0] == 'treatments' and w[1] == 'POST']
    body = ins[-1][2] if ins else {}
    if isinstance(body, list): body = body[0]
    ok('saved with arch + implant_svc = membrane', body.get('target_part') == 'arch' and body.get('implant_svc') == 'membrane' and not body.get('bridge_svc'), body)
    # an ordinary treatment never carries the tag
    p.evaluate("openAddModal ? openAddModal() : openModal('treatmentModal')"); p.wait_for_timeout(400)
    p.fill('#tName', 'حشوة ضوئية'); p.dispatch_event('#tName', 'input'); p.wait_for_timeout(300)
    hid = p.evaluate("getComputedStyle(document.getElementById('tImplantKindWrap')).display")
    p.fill('#tPrice', '0'); p.evaluate("saveTreatment()"); p.wait_for_timeout(900)
    ins = [w for w in db.writes if w[0] == 'treatments' and w[1] == 'POST']
    body = ins[-1][2] if ins else {}
    if isinstance(body, list): body = body[0]
    ok('an ordinary treatment: kind field hidden and implant_svc saved NULL', hid == 'none' and body.get('name') == 'حشوة ضوئية' and body.get('implant_svc') is None, [hid, body.get('implant_svc')])
    ok('no page errors (migrated)', not errs, errs)
    ctx.close(); CTXS.remove(ctx)
    db = mk_db(migrated=False); ctx, p, errs = open_tx(b, db)
    st = p.evaluate("({m: window.__m281T, tile: getComputedStyle(document.querySelector('.target-opt[data-target=\"implant_service\"]')).display, sug: suggestTargetFromName('تاج على زرعة'), ok: effTileOk('implant_service')})")
    ok('pre-migration: tile hidden and not selectable', not st['m'] and st['tile'] == 'none' and not st['ok'], st)
    ok('no page errors (pre-migration)', not errs, errs)

def sc_appt(b):
    TODAY = time.strftime('%Y-%m-%d')
    def appt_db(implant_status, with_implant_session=False):
        db = mk_db()
        db.t['teeth_status'] = [{'doctor_id': UID, 'patient_id': 'P1', 'tooth_num': '26', 'surface': 'WHOLE', 'treatment_key': 'implant', 'status': implant_status,
                                 'provider_id': None, 'review_at': None, 'unit_id': None}]
        mk = lambda sid, typ, key, tooth, arch, desc, site: {'id': sid, 'doctor_id': UID, 'patient_id': 'P1', 'appointment_id': 'A1', 'type': typ, 'description': desc, 'cost': 100,
            'currency': 'USD', 'date': TODAY, 'status': 'planned', 'tooth_num': tooth, 'surface': ('WHOLE' if tooth else None), 'quadrant': None, 'arch': arch, 'provider_id': None,
            'notes': None, 'treatment_key': key, 'parent_id': None, 'plan_option': None, 'implant_site': site, 'implant_mat': None, 'created_at': TODAY + 'T09:00:00Z'}
        db.t['ledger_sessions'] = [mk('SC', 'تاج على زرعة', 'implant-crown', None, 'U', 'موقع الزرعة 26', '26')]
        if with_implant_session: db.t['ledger_sessions'].append(mk('SI', 'زراعة', 'implant', '26', None, 'زراعة', None))
        db.t['appointments'] = [{'id': 'A1', 'doctor_id': UID, 'patient_id': 'P1', 'patient_name': 'سامر خليل', 'date': TODAY, 'time': '10:00', 'duration': 30, 'status': 'confirmed',
            'is_planned': False, 'provider_id': None, 'type': 'علاج', 'notes': None, 'arrived_at': None, 'seated_at': None, 'dismissed_at': None, 'created_at': TODAY + 'T08:00:00Z'}]
        return db
    def go(db):
        ctx = ctx_for(b, db); p = ctx.new_page(); p.set_default_timeout(15000); errs = []
        p.on('pageerror', lambda e: errs.append(str(e)[:300]))
        p.goto(BASE + 'appointments.html'); p.wait_for_timeout(2500)
        p.evaluate("(function(){window.__toasts=[];var o=window.showToast;window.showToast=function(m){window.__toasts.push(String(m));return o&&o.apply(this,arguments);};})()")
        return ctx, p, errs
    # ① زرعةٌ مخطّطة ⇒ الإكمالُ يُرفض قبل أي كتابة
    db = appt_db('planned'); ctx, p, errs = go(db)
    ok('appointments: the planned crown is attached to the appointment', p.evaluate("(sessionsByAppt['A1']||[]).length") == 1, p.evaluate("Object.keys(sessionsByAppt)"))
    # سباقٌ بمهلة: بلا الحارس تفتح الدالةُ نافذةً تنتظر المستخدم فلا تعود — الطفرةُ تعضّ بدل أن تعلّق المثبت
    r = p.evaluate("Promise.race([completeApptWithProcedures('A1'), new Promise(function(r){setTimeout(function(){r('TIMEOUT');}, 5000);})])"); p.wait_for_timeout(500)
    ok('appointments: completing it while the implant is planned is refused with the tooth named, nothing written',
       r is False and any('زرعة السن 26 مخطّطة ولم توضع بعد' in t for t in toasts(p)) and db.t['ledger_sessions'][0]['status'] == 'planned'
       and not [w for w in db.writes if w[0] in ('ledger_sessions', 'appointments') and w[1] == 'PATCH'], [r, toasts(p)])
    ok('appointments: no page errors', not errs, errs)
    ctx.close(); CTXS.remove(ctx)
    # ①ب الموقعُ بلا زرعة (أُزيلت والتاجُ المخطّط بقي) ⇒ يُرفض كذلك
    db = appt_db('planned'); db.t['teeth_status'] = [{'doctor_id': UID, 'patient_id': 'P1', 'tooth_num': '26', 'surface': 'WHOLE', 'treatment_key': 'extracted', 'status': 'completed', 'provider_id': None, 'review_at': None, 'unit_id': None}]
    ctx, p, errs = go(db)
    msg = p.evaluate("apptImplantCrownBlock(sessionsByAppt['A1'])")
    ok('appointments: a planned crown on a site with no implant is refused, naming the tooth', 'السن 26 ليس مزروعاً' in msg, msg)
    ctx.close(); CTXS.remove(ctx)
    # ①ج ج3 (M283): الدعامةُ المخطّطة كالتاج — على زرعةٍ مخطّطة وعلى موقعٍ بلا زرعة
    db = appt_db('planned'); db.t['ledger_sessions'][0].update({'type': 'دعامة على زرعة', 'treatment_key': 'implant-abutment'}); ctx, p, errs = go(db)
    m1 = p.evaluate("apptImplantCrownBlock(sessionsByAppt['A1'])")
    ok('appointments: a planned abutment on a planned implant is refused, worded for the abutment', 'زرعة السن 26 مخطّطة ولم توضع بعد' in m1 and 'ثم الدعامة' in m1, m1)
    ctx.close(); CTXS.remove(ctx)
    db = appt_db('planned'); db.t['ledger_sessions'][0].update({'type': 'دعامة على زرعة', 'treatment_key': 'implant-abutment'})
    db.t['teeth_status'] = [{'doctor_id': UID, 'patient_id': 'P1', 'tooth_num': '26', 'surface': 'WHOLE', 'treatment_key': 'extracted', 'status': 'completed', 'provider_id': None, 'review_at': None, 'unit_id': None}]
    ctx, p, errs = go(db)
    m2 = p.evaluate("apptImplantCrownBlock(sessionsByAppt['A1'])")
    ok('appointments: a planned abutment on a site with no implant is refused', 'السن 26 ليس مزروعاً — الدعامة تُنجز على سنٍّ مزروع' in m2, m2)
    ctx.close(); CTXS.remove(ctx)
    # ② الحارسُ نفسه: زرعةٌ منجزة أو جلسةُ الزرعة ضمن الدفعة ⇒ لا رفض
    db = appt_db('completed'); ctx, p, errs = go(db)
    ok('appointments: a placed implant does not block', p.evaluate("apptImplantCrownBlock(sessionsByAppt['A1'])") == '')
    ctx.close(); CTXS.remove(ctx)
    db = appt_db('planned', with_implant_session=True); ctx, p, errs = go(db)
    res = p.evaluate("(async function(){var L=sessionsByAppt['A1']; return [await apptImplantCrownBlock(L), await apptImplantCrownBlock(L.filter(function(s){return s.id==='SC';}))];})()")
    ok('appointments: the implant completed in the same batch does not block; the crown alone still does', res[0] == '' and 'زرعة السن 26' in res[1], res)

def crown_view(p, n):
    return p.evaluate("""(n)=>{var c=document.querySelector('.tooth-cell[data-tooth-cell="'+n+'"]'), o=document.querySelector('.occ-cell[data-occ-cell="'+n+'"]');
      if(!c) return null; var a=c.querySelector('.implant-crown'), g=c.querySelector('linearGradient[id^="cg"] stop'), oa=o?o.querySelector('.occ-implant-crown'):null;
      return {cell:c.classList.contains('implant-cell'), none:!!c.querySelector('.implant-crown-none'), crown:a?a.getAttribute('data-crown'):null,
              hatch:!!c.querySelector('pattern[id^="pc"]'), old:!!c.querySelector('path[clip-path^="url(#cclip"]:not(.implant-crown):not(.implant-crown-none)'),
              pend:!!c.querySelector('.implant-fixture-pending'), grad:g?g.getAttribute('stop-color'):null,
              occNone:!!(o&&o.querySelector('.occ-nocrown')), occ:oa?oa.getAttribute('data-crown'):null, occCircle:!!(o&&o.querySelector('circle'))};}""", str(n))
def pick_tx(p, name):
    """يفتح تبويبَ العلاج المسمّى بنافذة السن ويضغطه (true إن وُجد)"""
    return p.evaluate("""(name)=>{var tabs=Array.from(document.querySelectorAll('#txTabs .tx-tab'));
      for(var i=0;i<tabs.length;i++){ switchTxTab(tabs[i].getAttribute('data-txtab'));
        var sp=Array.from(document.querySelectorAll('#toothOptsContainer .topt span')).find(function(x){return x.textContent.trim()===name;});
        if(sp){ (sp.closest('button')||sp.closest('.topt')).click(); return true; } } return false;}""", name)

def sc_draw(b):
    db = mk_db()
    db.t['teeth_status'].append({'doctor_id': UID, 'patient_id': 'P1', 'tooth_num': '24', 'surface': 'WHOLE', 'treatment_key': 'implant', 'status': 'existing_other', 'provider_id': None, 'review_at': None, 'unit_id': None})
    ctx, p, errs = open_card(b, db)
    rows0 = chart_rows(db)
    v36, v26, v24 = crown_view(p, 36), crown_view(p, 26), crown_view(p, 24)
    ok('a placed implant with no crown session is drawn without a crown (both views), fixture solid', v36 and v36['cell'] and v36['none'] and not v36['crown'] and not v36['old'] and not v36['pend'] and v36['occNone'] and not v36['occ'] and v36['occCircle'], v36)
    ok('a planned implant with no crown: no crown, fixture faded', v26 and v26['none'] and not v26['crown'] and v26['pend'] and v26['occNone'], v26)
    ok('an implant recorded as already present (no crown session) keeps the old crown', v24 and v24['old'] and not v24['none'] and not v24['crown'] and not v24['occNone'], v24)
    # خدمةُ موقعٍ ليست تاجاً (طعم) لا ترسم تاجاً
    open_tooth(p, 36); pick_tx(p, 'طعم عظمي (موقع زرعة)'); p.wait_for_timeout(350); p.evaluate("pickStatus('completed')"); p.fill('#toothCost', '50'); save(p)
    v = crown_view(p, 36)
    ok('a graft on the site is not a crown: the implant stays without one', len(db.t['ledger_sessions']) == 1 and v['none'] and not v['crown'], v)
    # تاجٌ مخطّط على الزرعة المنجزة ⇒ تاجٌ مهشَّر
    open_tooth(p, 36); ok('the crown service is offered on the implant', pick_tx(p, 'تاج على زرعة')); p.wait_for_timeout(350)
    p.evaluate("pickStatus('planned')"); p.fill('#toothCost', '200'); save(p)
    cr = [x for x in db.t['ledger_sessions'] if x.get('treatment_key') == 'implant-crown']
    v = crown_view(p, 36)
    ok('a planned crown on the site draws a hatched crown (both views), still no chart write', len(cr) == 1 and v['crown'] == 'planned' and v['hatch'] and not v['none'] and v['occ'] == 'planned' and not v['occNone'] and not ts_writes(db) and chart_rows(db) == rows0, [v, ts_writes(db)])
    ok('the other implants are untouched by it', crown_view(p, 26)['none'] and crown_view(p, 24)['old'])
    # إنجازُه ⇒ تاجٌ بلون علاج التاج
    p.evaluate("(i)=>{completeSessionFromProfile(i)}", cr[0]['id']); p.wait_for_timeout(500)
    for _ in range(3):
        if p.query_selector('.sy-dialog'): dialog(p, 'ok'); p.wait_for_timeout(500)
    p.wait_for_timeout(600)
    v = crown_view(p, 36); col = p.evaluate("T_FILL['implant-crown']")
    ok('completing it draws the crown in the crown treatment colour (both views)', db.t['ledger_sessions'] and [x for x in db.t['ledger_sessions'] if x.get('treatment_key') == 'implant-crown'][0].get('status') == 'completed'
       and v['crown'] == 'completed' and not v['hatch'] and not v['none'] and v['grad'] == col and col and v['occ'] == 'completed' and not ts_writes(db), [v, col])
    # حذفُ جلسة التاج ⇒ تعود بلا تاج
    for i in [x['id'] for x in db.t['ledger_sessions'] if x.get('treatment_key') == 'implant-crown']:
        p.evaluate("(i)=>{delSession(i,{skipConfirm:true})}", i); p.wait_for_timeout(400)
        if p.query_selector('.sy-dialog'): dialog(p, 'ok')
        p.wait_for_timeout(700)
    v = crown_view(p, 36)
    ok('deleting the crown session returns the implant to «no crown», chart rows untouched', v['none'] and not v['crown'] and v['occNone'] and chart_rows(db) == rows0 and not ts_writes(db), [v, ts_writes(db)])
    # «طعم عظمي (حفاظ سنخ)» على السن المفقود: حقلُ نوع الطعم والنوعُ على جلسة السن
    open_tooth(p, 46); ok('the socket graft is offered on the missing tooth', pick_tx(p, 'طعم عظمي (حفاظ سنخ)')); p.wait_for_timeout(350)
    st = p.evaluate("(function(){var s=document.getElementById('isvMat'); return {step2: getComputedStyle(document.getElementById('toothStep2')).display, mat: s ? Array.from(s.options).map(function(o){return o.value;}) : null, lbl: (document.querySelector('#isvMatBox label')||{}).textContent || ''};})()")
    ok('socket graft: the cost step offers the four graft types', st['step2'] == 'block' and st['mat'] == ['', 'autograft', 'allograft', 'xenograft', 'alloplast'] and 'نوع الطعم' in st['lbl'], st)
    p.select_option('#isvMat', 'allograft'); p.evaluate("pickStatus('completed')"); p.fill('#toothCost', '80'); save(p)
    for _ in range(2):
        if p.query_selector('.sy-dialog'): dialog(p, 'ok'); p.wait_for_timeout(400)
    sg = [x for x in db.t['ledger_sessions'] if x.get('treatment_key') == 'socket-graft']
    ok('socket graft: a tooth session carrying the graft type (no site)', len(sg) == 1 and sg[0].get('tooth_num') == '46' and sg[0].get('implant_mat') == 'allograft' and not sg[0].get('implant_site'), sg)
    chip = p.evaluate("Array.from(document.querySelectorAll('.sess-chip')).map(function(x){return x.textContent.trim();})")
    ok('socket graft: the session row shows the graft type', any('Allograft' in c for c in chip), chip)
    # الحقلُ لهذا العلاج وحده: علاجٌ آخر على السن نفسه بلا حقل، والحفظُ بلا نوع
    open_tooth(p, 11); pk = pick_tx(p, 'حشوة كومبوزت') or pick_tx(p, 'أشعة'); p.wait_for_timeout(300)
    ok('another treatment has no type field', pk and p.evaluate("!document.getElementById('isvMatBox')"))
    close_tooth(p)
    open_tooth(p, 46); pick_tx(p, 'طعم عظمي (حفاظ سنخ)'); p.wait_for_timeout(300)
    p.evaluate("pickStatus('planned')"); save(p)
    for _ in range(2):
        if p.query_selector('.sy-dialog'): dialog(p, 'ok'); p.wait_for_timeout(400)
    sg2 = [x for x in db.t['ledger_sessions'] if x.get('treatment_key') == 'socket-graft' and x.get('status') == 'planned']
    ok('socket graft with no type chosen saves without one', len(sg2) == 1 and not sg2[0].get('implant_mat'), sg2)
    ok('no page errors', not errs, errs)

def sc_guard(b):
    db = mk_db()
    cp = dict(next(r for r in db.t['treatments'] if r['treatment_key'] == 'implant-bone-graft')); cp.update({'id': 'TCOPY', 'treatment_key': 'custom_1790000000001', 'name': 'طعم عظمي — نسخة'})
    db.t['treatments'].append(cp)
    ctx, p, errs = open_tx(b, db)
    keys = [k for k, _, _, _ in SVC] + ['socket-graft']
    st = p.evaluate("""(keys)=>{var o={}; keys.concat(['custom_1790000000001','whitening']).forEach(function(k){var t=treatments.find(function(x){return x.treatment_key===k;});
      o[k]=t?{prot:isProtectedTreatment(t), id:t.id}:null;}); return o;}""", keys)
    ok('the site services (the abutment included) and the socket graft are protected; a clinic copy and an ordinary jaw treatment are not',
       all(st[k] and st[k]['prot'] for k in keys) and st['custom_1790000000001'] and not st['custom_1790000000001']['prot'] and st['whitening'] and not st['whitening']['prot'], st)
    dom = p.evaluate("""(ids)=>{var h=document.getElementById('treatGrid').innerHTML; var o={}; Object.keys(ids).forEach(function(k){ o[k]=h.indexOf("deleteTreatment('"+ids[k]+"')")>-1; }); return o;}""",
                     {k: v['id'] for k, v in st.items() if v})
    ok('their cards carry no delete button; the copy keeps it', not any(dom[k] for k in keys) and dom['custom_1790000000001'], dom)
    p.evaluate("(function(){window.__toasts=[];var o=window.showToast;window.showToast=function(m){window.__toasts.push(String(m));return o&&o.apply(this,arguments);};})()")
    n0 = len(db.t['treatments'])
    p.evaluate("(i)=>{deleteTreatment(i)}", st['socket-graft']['id']); p.wait_for_timeout(700)
    p.evaluate("(i)=>{deleteTreatment(i)}", st['implant-crown']['id']); p.wait_for_timeout(700)
    ok('a direct delete is refused with the protected message and nothing is removed', len(db.t['treatments']) == n0 and not p.query_selector('.sy-dialog')
       and len([t for t in toasts(p) if 'محمي من الحذف' in t]) == 2 and not [w for w in db.writes if w[0] == 'treatments' and w[1] == 'DELETE'], toasts(p))
    ok('no page errors', not errs, errs)

def sc_portal(b):
    for ww in (1366, 390):
        db = mk_db(); portal_rpcs(db, UID); db.rpc['portal_consents'] = {'ok': True, 'items': []}
        tok = 'c' * 64; db.t['patient_portals'] = [{'id': 'PP1', 'token': tok, 'owner_id': UID, 'patient_id': 'P1', 'revoked_at': None}]
        base = db.rpc['portal_info']
        def info(a, base=base):
            r = base(a)
            if not r: return r
            r = dict(r); r['show'] = {'plan': True, 'history': True}
            r['history'] = {'items': [{'date': '2026-12-10', 'type': 'طعم عظمي (موقع زرعة)', 'arch': 'L', 'site': '36'},
                                      {'date': '2026-12-09', 'type': 'تبييض', 'arch': 'U'}], 'more': False}
            r['plan'] = {'pending_options': False, 'items': [{'type': 'تاج على زرعة', 'tooth': None, 'arch': 'U', 'teeth': None, 'bridge': None, 'site': '26', 'phase': None, 'units': 1, 'cost': 0, 'currency': 'SYP'}],
                         'totals': [{'currency': 'SYP', 'total': 0}], 'groups': []}
            return r
        db.rpc['portal_info'] = info
        ctx = ctx_for(b, db, ww, 800); p = ctx.new_page(); errs = []
        p.on('pageerror', lambda e: errs.append(str(e)[:300]))
        p.goto(BASE + 'portal.html?t=' + tok, wait_until='domcontentloaded')
        p.wait_for_selector('.pl-row', timeout=15000); p.wait_for_timeout(400)
        txt = p.evaluate("document.body.innerText")
        ok('portal %d: a past implant-site service shows its site' % ww, 'موقع الزرعة 36' in txt, txt[:400])
        ok('portal %d: a planned crown on an implant shows its site' % ww, 'موقع الزرعة 26' in txt, txt[:400])
        ok('portal %d: an ordinary jaw treatment still reads the jaw, the site rows do not' % ww, txt.count('الفك العلوي') == 1 and 'الفك السفلي' not in txt, txt[:400])
        ok('portal %d: no horizontal scroll, no error' % ww, p.evaluate("document.documentElement.scrollWidth-innerWidth") <= 1 and not errs, errs[:2])
        if SHOTS: p.screenshot(path=os.path.join(SHOTS, 'isv-portal-%d.png' % ww), full_page=True)
        ctx.close(); CTXS.remove(ctx)

def sc_window(b):
    TODAY = time.strftime('%Y-%m-%d')
    def fu_db():
        db = mk_db()
        for r in db.t['teeth_status']:
            if r['tooth_num'] == '26': r['status'] = 'completed'
        base = lambda sid, tooth: {'id': sid, 'doctor_id': UID, 'patient_id': 'P1', 'appointment_id': None, 'type': 'زراعة', 'description': 'زراعة', 'cost': 500, 'currency': 'USD',
            'date': TODAY, 'status': 'completed', 'tooth_num': tooth, 'surface': 'WHOLE', 'quadrant': None, 'arch': None, 'provider_id': None, 'notes': None, 'treatment_key': 'implant',
            'parent_id': None, 'plan_option': None, 'implant_site': None, 'implant_mat': None, 'followup_state': 'open', 'followup_reason': None,
            'created_at': '2026-06-01T09:00:00+00:00'}   # ماضٍ ثابت: تاجٌ يُسجَّل «الآن» يجب أن يلي جلسةَ زرعته أياً كانت ساعةُ التشغيل (حدُّ isvImplantSince)
        db.t['ledger_sessions'] = [base('B36', '36'), base('B26', '26')]
        db.t['ledger_sessions'][1]['date'] = '2026-06-01'   # M290: زرعتان بيومين — زيارةُ إحداهما فرديةٌ هنا (رفقةُ اليوم الواحد تُحدَّد تلقائياً)
        for r in db.t['treatments']:
            if r['treatment_key'] == 'implant-crown': r['sort_order'] = 99   # ترتيبُ العيادة يؤخّر التاج — النافذةُ تقدّمه
        def add(a):
            kid = {'id': 'K%d' % (len(db.t['ledger_sessions']) + 1), 'doctor_id': UID, 'patient_id': 'P1', 'type': 'زراعة', 'description': a.get('p_step'), 'cost': 0, 'currency': 'USD',
                   'date': a.get('p_date'), 'status': 'completed', 'tooth_num': next(x['tooth_num'] for x in db.t['ledger_sessions'] if x['id'] == a['p_parent']), 'surface': 'WHOLE',
                   'parent_id': a['p_parent'], 'treatment_key': 'implant', 'notes': a.get('p_notes'), 'provider_id': None, 'implant_site': None, 'created_at': TODAY + 'T10:00:00Z'}
            db.t['ledger_sessions'].append(kid)
            return {'session': kid, 'state': 'closed' if a.get('p_close') else 'open'}
        db.rpc['session_followup_add'] = add
        return db
    def visit(p, base_id, step, last=False):
        p.evaluate("(i)=>{fuOpen(i)}", base_id); p.wait_for_selector('#fuModal.open', timeout=8000); p.wait_for_timeout(250)
        p.fill('#fuStep', step)
        if last: p.evaluate("document.getElementById('fuLast').checked = true")
        p.evaluate("fuSave()"); p.wait_for_timeout(900)
    def dlg(p):
        return p.evaluate("(function(){var d=document.querySelector('.sy-dialog'); return d ? d.innerText : '';})()")
    # ① التبويبُ الافتراضي والتاجُ أولاً — و«الشائع» يرشّح الطعم
    db = fu_db(); ctx, p, errs = open_card(b, db)
    p.evaluate("(function(){var u={}; TREATMENTS.forEach(function(t){ if(t.treatment_key==='implant-bone-graft') u[t.id]=9; if(t.treatment_key==='composite'||t.treatment_key==='filling') u[t.id]=5; }); localStorage.setItem('sydent_tx_usage', JSON.stringify(u));})()")
    open_tooth(p, 36)
    st = p.evaluate("""(function(){var a=document.querySelector('#txTabs .tx-tab-active'); var names=Array.from(document.querySelectorAll('#toothOptsContainer .topt span')).map(function(x){return x.textContent.trim();});
      var svc=TREATMENTS.filter(function(t){return t.implant_svc;}).map(function(t){return t.name;});
      return {tab:a?a.getAttribute('data-txtab'):null, fav:!!document.querySelector('#txTabs .tx-tab[data-txtab="fav"]'), first:names.filter(function(n){return svc.indexOf(n)>-1;})[0], n:names.filter(function(n){return svc.indexOf(n)>-1;}).length};})()""")
    ok('an implanted tooth opens on the site-services tab with the crown first, whatever the usage ranking says', st['tab'] == 'implantology' and st['fav'] and st['first'] == 'تاج على زرعة' and st['n'] == 7, st)
    close_tooth(p); open_tooth(p, 11)
    t11 = p.evaluate("(document.querySelector('#txTabs .tx-tab-active')||{getAttribute:function(){return null;}}).getAttribute('data-txtab')")
    ok('another tooth still opens on its usual tab', t11 in ('fav', 'starred'), t11)
    close_tooth(p); open_tooth(p, 46)
    t46 = p.evaluate("(document.querySelector('#txTabs .tx-tab-active')||{getAttribute:function(){return null;}}).getAttribute('data-txtab')")
    ok('a missing tooth is not switched to the site-services tab', t46 != 'implantology' or not p.evaluate("!!document.querySelector('#txTabs .tx-tab[data-txtab=\"fav\"]')"), t46)
    close_tooth(p)
    # ② زيارةُ «تركيب التاج» على زرعةٍ بلا تاج ⇒ اقتراحُ تسجيله؛ القبولُ يفتح خطوةَ تكلفة التاج على الموقع
    visit(p, 'B36', 'تركيب التاج', last=True)
    d = dlg(p)
    ok('a «تركيب التاج» visit on an implant with no crown offers to record the crown, naming the tooth', 'تاج الزرعة 36' in d and 'بلا تاج' in d and 'تاج على زرعة' in d, d)
    dialog(p, 'ok'); p.wait_for_timeout(900)
    st = p.evaluate("(function(){var m=document.getElementById('toothModal'); return {open: !!(m && m.classList.contains('open')), step2: getComputedStyle(document.getElementById('toothStep2')).display, title: (document.getElementById('toothModalTitle')||{}).textContent || '', area: (document.getElementById('toothStep2')||{}).innerText || ''};})()")
    ok('accepting opens the crown cost step on that implant site', st['open'] and st['step2'] == 'block' and 'تاج على زرعة' in st['title'] and 'موقع الزرعة 36' in st['area'], {k: st[k][:120] if isinstance(st[k], str) else st[k] for k in st})
    p.evaluate("pickStatus('completed')"); save(p)
    for _ in range(2):
        if p.query_selector('.sy-dialog'): dialog(p, 'ok'); p.wait_for_timeout(400)
    cr = [x for x in db.t['ledger_sessions'] if x.get('treatment_key') == 'implant-crown']
    ok('saving it records the crown on site 36 and the chart draws it', len(cr) == 1 and cr[0].get('implant_site') == '36' and crown_view(p, 36)['crown'] == 'completed', cr)
    # ③ والتاجُ منجز: زيارةٌ أخرى بلا اقتراح
    db.t['ledger_sessions'][0]['followup_state'] = 'open'; p.evaluate("(function(){var s=sessions.filter(function(x){return x.id==='B36';})[0]; s.followup_state='open';})()")
    visit(p, 'B36', 'تركيب التاج', last=True)
    ok('no offer once the crown is recorded', 'تاج الزرعة' not in dlg(p), dlg(p))
    if p.query_selector('.sy-dialog'): dialog(p, 'cancel')
    # ④ خطوةٌ أخرى بلا اقتراح (يبقى سؤالُ الزيارة التالية) · والرفضُ يعيد ذلك السؤال
    visit(p, 'B26', 'طبعة')
    d = dlg(p)
    ok('another step asks about the next visit, not about the crown', 'تاج الزرعة' not in d and 'الزيارة القادمة' in d, d)
    # 21/12 (المالك): السؤالُ يقول إن زيارة اليوم حُفظت ويسمّي الزرعة وخطوتَها التالية من ملف الزرع — لا «لهذا العلاج» الملتبسة
    ok('… it says today\'s visit is saved, names the implant and its next step from the implant file',
       'حُفظت زيارة اليوم' in d and 'علاج «زراعة — سن 26» لم يكتمل بعد.' in d and 'الخطوة التالية: ' in d and 'لهذا العلاج' not in d, d)
    dialog(p, 'cancel'); p.wait_for_timeout(300)
    visit(p, 'B26', 'تركيب التاج')
    d1 = dlg(p); dialog(p, 'cancel'); p.wait_for_timeout(500); d2 = dlg(p)
    ok('declining the crown offer falls back to the next-visit question (treatment still open); nothing is recorded', 'تاج الزرعة 26' in d1 and 'الزيارة القادمة' in d2
       and not [x for x in db.t['ledger_sessions'] if x.get('implant_site') == '26'], [d1, d2])
    dialog(p, 'cancel'); p.wait_for_timeout(300)
    ok('no page errors', not errs, errs)
    ctx.close(); CTXS.remove(ctx)
    # ⑤ تاجٌ مخطّط على الموقع ⇒ الاقتراحُ إنجازُه
    db = fu_db()
    db.t['ledger_sessions'].append({'id': 'PC', 'doctor_id': UID, 'patient_id': 'P1', 'appointment_id': None, 'type': 'تاج على زرعة', 'description': 'موقع الزرعة 36', 'cost': 100, 'currency': 'USD', 'date': TODAY,
        'status': 'planned', 'tooth_num': None, 'surface': None, 'quadrant': None, 'arch': 'L', 'provider_id': None, 'notes': None, 'treatment_key': 'implant-crown', 'parent_id': None, 'plan_option': None,
        'implant_site': '36', 'implant_mat': None, 'created_at': TODAY + 'T09:30:00Z'})
    ctx, p, errs = open_card(b, db)
    visit(p, 'B36', 'تركيب التاج', last=True)
    d = dlg(p)
    ok('with a planned crown on the site the offer is to complete it', 'تاجٌ مخطّط' in d and 'أنجز التاج' in d, d)
    dialog(p, 'ok'); p.wait_for_timeout(600)
    for _ in range(3):
        if p.query_selector('.sy-dialog'): dialog(p, 'ok'); p.wait_for_timeout(500)
    p.wait_for_timeout(500)
    pc = [x for x in db.t['ledger_sessions'] if x['id'] == 'PC'][0]
    ok('accepting completes the planned crown (no second crown is created)', pc.get('status') == 'completed' and len([x for x in db.t['ledger_sessions'] if x.get('treatment_key') == 'implant-crown']) == 1, pc.get('status'))
    ok('no page errors (planned)', not errs, errs)

def sc_removal(b):
    OLD = '2026-06-01'
    def sess(sid, st, site=None, tooth=None, key='implant-crown', typ='تاج على زرعة', created=OLD + 'T10:00:00+00:00'):
        return {'id': sid, 'doctor_id': UID, 'patient_id': 'P1', 'appointment_id': None, 'type': typ, 'description': ('موقع الزرعة %s' % site) if site else typ, 'cost': 100, 'currency': 'USD',
                'date': OLD, 'status': st, 'tooth_num': tooth, 'surface': ('WHOLE' if tooth else None), 'quadrant': None, 'arch': (('U' if site[0] in '12' else 'L') if site else None),
                'provider_id': None, 'notes': None, 'treatment_key': key, 'parent_id': None, 'plan_option': None, 'implant_site': site, 'implant_mat': None, 'created_at': created}
    def rdb():
        db = mk_db()
        for r in db.t['teeth_status']:
            if r['tooth_num'] == '26': r['status'] = 'completed'
        # 36: زرعةٌ بجلستها (الأقدم) + تاجٌ منجز بعدها · 26: زرعةٌ منجزة + تاجٌ مخطّط
        db.t['ledger_sessions'] = [sess('I36', 'completed', tooth='36', key='implant', typ='زراعة', created=OLD + 'T09:00:00+00:00'), sess('C36', 'completed', site='36'), sess('C26', 'planned', site='26')]
        return db
    def dlg(p): return p.evaluate("(function(){var d=document.querySelector('.sy-dialog'); return d ? d.innerText : '';})()")
    def remove(p, n, keep_planned):
        p.evaluate("(n)=>{removeImplant(n)}", n); p.wait_for_timeout(500); first = dlg(p); dialog(p, 'ok'); p.wait_for_timeout(900)
        # ج3: زرعةٌ وُضعت ⇒ نافذةُ السبب أولاً — «تصحيح تسجيل» يُكمل المسارَ القديم الذي تفحصه هذه السيناريوهات
        if p.query_selector('.sy-dialog[data-sy-kind="choose"]'): dialog(p, pick='تصحيح تسجيل'); p.wait_for_timeout(900)
        asked = dlg(p)
        if p.query_selector('.sy-dialog'): dialog(p, 'cancel' if keep_planned else 'ok'); p.wait_for_timeout(900)
        k = 0
        while p.query_selector('.sy-dialog') and k < 3: dialog(p, 'cancel'); p.wait_for_timeout(500); k += 1
        return first, asked
    # ① إزالةُ الزرعة تسأل عن تاجها المخطّط؛ «أبقِها» ⇒ يبقى ولا يُنجز بعدها
    db = rdb(); ctx, p, errs = open_card(b, db)
    ok('before: the crown recorded after the implant session draws', crown_view(p, 36)['crown'] == 'completed' and crown_view(p, 26)['crown'] == 'planned')
    first, asked = remove(p, 26, keep_planned=True)
    ok('removing an implant announces and then asks about its planned crown', 'العلاجات المخطّطة' in first and 'تاج على زرعة' in asked and 'موقع الزرعة 26' in asked, [first[-120:], asked[:200]])
    ok('kept: the planned crown stays in the record', [x['status'] for x in db.t['ledger_sessions'] if x['id'] == 'C26'] == ['planned'])
    t0 = len(toasts(p)); p.evaluate("(i)=>{completeSessionFromProfile(i)}", 'C26'); p.wait_for_timeout(700)
    ok('completing a planned crown on a site with no implant is refused, naming the tooth', not p.query_selector('.sy-dialog') and any('السن 26 ليس مزروعاً' in t for t in toasts(p)[t0:])
       and [x['status'] for x in db.t['ledger_sessions'] if x['id'] == 'C26'] == ['planned'], toasts(p)[t0:])
    # ② زرعةٌ جديدة على موقعٍ أُزيلت زرعتُه: لا ترث التاجَ القديم، والقديمُ يبقى بالسجل
    remove(p, 36, keep_planned=True)
    open_tooth(p, 36); ok('re-implant: the implant treatment is offered on the site', pick_tx(p, 'زراعة')); p.wait_for_timeout(400)
    p.evaluate("pickStatus('completed')"); save(p)
    k = 0
    while p.query_selector('.sy-dialog') and k < 4: dialog(p, 'ok'); p.wait_for_timeout(600); k += 1
    p.wait_for_timeout(500)
    v = crown_view(p, 36)
    ok('a new implant on the site does not inherit the old implant\'s crown; the old crown session stays in the record', v and v['cell'] and v['none'] and not v['crown']
       and [x['status'] for x in db.t['ledger_sessions'] if x['id'] == 'C36'] == ['completed'], v)
    open_tooth(p, 36); pick_tx(p, 'تاج على زرعة'); p.wait_for_timeout(350); p.evaluate("pickStatus('completed')"); save(p)
    k = 0
    while p.query_selector('.sy-dialog') and k < 3: dialog(p, 'ok'); p.wait_for_timeout(500); k += 1
    ok('its own crown, recorded now, draws', crown_view(p, 36)['crown'] == 'completed' and len([x for x in db.t['ledger_sessions'] if x.get('implant_site') == '36' and x.get('status') == 'completed']) == 2)
    ok('no page errors', not errs, errs)
    ctx.close(); CTXS.remove(ctx)
    # ③ «احذفها» ⇒ يُحذف التاجُ المخطّط مع الإزالة
    db = rdb(); ctx, p, errs = open_card(b, db)
    remove(p, 26, keep_planned=False)
    ok('choosing to delete removes the planned crown with the implant', not [x for x in db.t['ledger_sessions'] if x['id'] == 'C26'], [x['id'] for x in db.t['ledger_sessions']])
    # ④ الخدمةُ نفسها مخطّطةٌ على الموقع: «أنجز المخطّطة» لا يكرّر · «سجّل جلسة جديدة» يسجّل
    db.t['ledger_sessions'].append(sess('PC36', 'planned', site='36', created=time.strftime('%Y-%m-%dT%H:%M:%S+00:00', time.gmtime())))
    p.reload(); p.wait_for_function("typeof TREATMENTS !== 'undefined' && document.querySelector('.tooth-cell')", timeout=20000); p.wait_for_timeout(1200)
    p.evaluate("(function(){window.__toasts=[];var o=window.showToast;window.showToast=function(m){window.__toasts.push(String(m));return o&&o.apply(this,arguments);};})()")
    open_tooth(p, 36); pick_tx(p, 'تاج على زرعة'); p.wait_for_timeout(350); p.evaluate("pickStatus('completed')"); p.click('#toothFoot button[onclick="saveToothTreatment()"]'); p.wait_for_timeout(800)
    d = dlg(p)
    ok('recording a service that is already planned on the site asks first', 'مخطّطة بالخطة' in d and 'أنجز المخطّطة' in d and 'سجّل جلسة جديدة' in d, d[:200])
    p.evaluate("document.querySelectorAll('.sy-dialog .sy-dialog-choice')[0].click()"); p.wait_for_timeout(700)
    k = 0
    while p.query_selector('.sy-dialog') and k < 3: dialog(p, 'ok'); p.wait_for_timeout(600); k += 1
    p.wait_for_timeout(500)
    cs = [(x['id'], x['status']) for x in db.t['ledger_sessions'] if x.get('implant_site') == '36' and x.get('treatment_key') == 'implant-crown' and x['id'] != 'C36']
    ok('«أنجز المخطّطة» completes the planned one and creates no second session', cs == [('PC36', 'completed')], cs)
    db.t['ledger_sessions'].append(sess('PG36', 'planned', site='36', key='implant-bone-graft', typ='طعم عظمي (موقع زرعة)', created=time.strftime('%Y-%m-%dT%H:%M:%S+00:00', time.gmtime())))
    p.reload(); p.wait_for_function("typeof TREATMENTS !== 'undefined' && document.querySelector('.tooth-cell')", timeout=20000); p.wait_for_timeout(1200)
    open_tooth(p, 36); pick_tx(p, 'طعم عظمي (موقع زرعة)'); p.wait_for_timeout(350); p.evaluate("pickStatus('planned')"); save(p)
    n_pl = len([x for x in db.t['ledger_sessions'] if x.get('treatment_key') == 'implant-bone-graft'])
    ok('a planned entry is never asked about (only a completed one is)', n_pl == 2 and not p.query_selector('.sy-dialog'), n_pl)
    open_tooth(p, 36); pick_tx(p, 'طعم عظمي (موقع زرعة)'); p.wait_for_timeout(350); p.evaluate("pickStatus('completed')"); p.click('#toothFoot button[onclick="saveToothTreatment()"]'); p.wait_for_timeout(800)
    p.evaluate("document.querySelectorAll('.sy-dialog .sy-dialog-choice')[1].click()"); p.wait_for_timeout(900)
    k = 0
    while p.query_selector('.sy-dialog') and k < 3: dialog(p, 'ok'); p.wait_for_timeout(500); k += 1
    g = [x['status'] for x in db.t['ledger_sessions'] if x.get('treatment_key') == 'implant-bone-graft']
    ok('«سجّل جلسة جديدة» records a new session and leaves the planned ones', sorted(g) == ['completed', 'planned', 'planned'], g)
    ok('no page errors (dupes)', not errs, errs)

def sc_labels(b):
    """مراجعة ج1 (ملاحظتا الاتساق): القوائمُ الثانوية تسمّي جلسةَ الخدمة بموقعها لا بفكّها · خطوةُ التكلفة تعرض «منجز/مخطّط» وحدهما"""
    TODAY = time.strftime('%Y-%m-%d')
    def ldb():
        db = mk_db()
        mk = lambda sid, typ, key, arch, desc, site, st='planned', appt='A1', parent=None, fu=None: {'id': sid, 'doctor_id': UID, 'patient_id': 'P1', 'appointment_id': appt, 'type': typ,
            'description': desc, 'cost': 100, 'currency': 'USD', 'date': TODAY, 'status': st, 'tooth_num': None, 'surface': None, 'quadrant': None, 'arch': arch, 'provider_id': None,
            'notes': None, 'treatment_key': key, 'parent_id': parent, 'plan_option': None, 'plan_also': None, 'implant_site': site, 'implant_mat': None, 'followup_state': fu,
            'unit_teeth': None, 'denture_unit': None, 'denture_add': None, 'created_at': TODAY + 'T09:00:00Z'}
        db.t['ledger_sessions'] = [
            mk('SC', 'تاج على زرعة', 'implant-crown', 'L', 'موقع الزرعة 36', '36'),                       # مرفقٌ مخطّط
            mk('SJ', 'تنظيف فك', 'scaling', 'U', 'الفك العلوي', None),                                     # جلسةُ فكٍّ عادية — تبقى «الفك العلوي»
            mk('BM', 'غشاء (موقع زرعة)', 'implant-membrane', 'L', 'موقع الزرعة 46', '46', st='completed', appt=None, fu='open'),
            mk('FV', 'غشاء (موقع زرعة)', 'implant-membrane', None, 'إزالة الغشاء', None, parent='BM'),      # زيارةُ متابعةٍ مرفقة
            mk('SP', 'طعم عظمي (موقع زرعة)', 'implant-bone-graft', 'L', 'موقع الزرعة 46', '46', appt=None)]  # مخطّطٌ غير مرفق ⇒ القائمة المنسدلة
        db.t['appointments'] = [{'id': 'A1', 'doctor_id': UID, 'patient_id': 'P1', 'patient_name': 'سامر خليل', 'date': TODAY, 'time': '10:00', 'duration': 30, 'status': 'confirmed',
            'is_planned': False, 'provider_id': None, 'type': 'علاج', 'notes': None, 'arrived_at': None, 'seated_at': None, 'dismissed_at': None, 'created_at': TODAY + 'T08:00:00Z'}]
        return db
    # ① صفحة المواعيد: نافذةُ التعديل (المرفقات + القائمة المنسدلة) · نافذةُ «خرج + إكمال» · حوارُ المتابعة
    import re, urllib.parse
    db = ldb(); ctx = ctx_for(b, db); p = ctx.new_page(); p.set_default_timeout(15000); errs = []; reqs = []
    p.on('pageerror', lambda e: errs.append(str(e)[:300]))
    p.on('request', lambda r: reqs.append(urllib.parse.unquote(r.url)) if '/ledger_sessions' in r.url else None)
    p.goto(BASE + 'appointments.html'); p.wait_for_timeout(2500)
    bases = [u for u in reqs if 'select=id,type,tooth_num,surface,quadrant,arch' in u.replace(' ', '')]
    ok('appointments: the follow-up bases read asks for the site column', len(bases) >= 1 and all('implant_site' in u for u in bases), bases[:2])
    # القوائمُ التي تختار أعمدتها: كلُّ قراءةِ جلساتٍ تحمل الفكَّ تحمل موقعَ الزرعة معه (PostgREST يُرجع المطلوب وحده)
    for fn in ('appt-followup.js', 'fu-unbooked.js'):
        src = open(os.path.join(ROOT, fn), encoding='utf-8').read() if fn not in MUT else open(os.path.join(ROOT, fn), encoding='utf-8').read().replace(MUT[fn][0], MUT[fn][1], 1)
        sels = [m for m in re.findall(r"from\('ledger_sessions'\)\.select\('([^']*)'\)", src) if re.search(r'\barch\b', m)]
        ok(fn + ': every sessions read that carries the jaw carries the site', len(sels) >= 1 and all('implant_site' in m for m in sels), [m for m in sels if 'implant_site' not in m])
    hp = p.evaluate("[SyTooth.site({tooth_num:'36', arch:null, implant_site:'46'}), SyTooth.site({arch:'L', implant_site:46}), SyTooth.siteNum({arch:'L', description:'موقع الزرعة 46'}), SyTooth.site(null), SyTooth.site({arch:'L', implant_site:'', description:'موقع الزرعة 19'}), SyTooth.site({arch:'L', implant_site:'55'})]")
    ok('the shared helper: a tooth session has no site; column or closed description; bad numbers refused', hp == ['', 'موقع الزرعة 46', '46', '', '', ''], hp)
    ok('labels: the appointment carries its three attached rows', p.evaluate("(sessionsByAppt['A1']||[]).length") == 3, p.evaluate("(sessionsByAppt['A1']||[]).map(function(s){return s.id;})"))
    p.evaluate("editAppt('A1')"); p.wait_for_timeout(1500)
    lst = p.inner_text('#apptProcList')
    ok('appointments: an attached site service is named by its site, not its jaw', 'موقع الزرعة 36' in lst and 'الفك السفلي' not in lst, lst[:300])
    ok('appointments: a follow-up visit of a site service is named by its treatment\'s site', 'موقع الزرعة 46' in lst, lst[:300])
    ok('appointments: an ordinary jaw session still reads its jaw', 'الفك العلوي' in lst, lst[:300])
    opts = p.evaluate("Array.from(document.querySelectorAll('#addPlannedSelect option')).map(function(o){return o.textContent;})")
    ok('appointments: the «add planned» list names the site', any('طعم عظمي' in o and '(موقع الزرعة 46)' in o for o in opts) and not any('الفك السفلي' in o for o in opts), opts)
    # موعدٌ جديد (وضعُ الإنشاء): المنتقي ثم قائمةُ ما أُضيف
    cr = p.evaluate("""(function(){ setApptProcSectionModeA('create'); _pendingAttachmentsA.length = 0; document.getElementById('fPatient').value = 'سامر خليل';
      populateAddPlannedSelectA(); var sel = document.getElementById('addPlannedSelect'), o = Array.from(sel.options).map(function(x){return x.textContent;});
      sel.value = 'SP'; addToPendingA(); return [o, document.getElementById('apptProcList').innerText]; })()""")
    ok('new appointment: the planned list and the added item name the site', any('(موقع الزرعة 46)' in o for o in cr[0]) and not any('الفك السفلي' in o for o in cr[0])
       and 'موقع الزرعة 46' in cr[1] and 'الفك السفلي' not in cr[1], cr)
    p.evaluate("(function(){ _pendingAttachmentsA.length = 0; setApptProcSectionModeA('active'); if (typeof closeModal==='function') closeModal('apptModal'); })()"); p.wait_for_timeout(300)
    p.evaluate("openDismissedCompleteModal('A1', null)"); p.wait_for_timeout(600)
    dcm = p.inner_text('#dcmPlannedList')
    ok('appointments: «dismissed + complete» names the sites and keeps the plain jaw', 'موقع الزرعة 36' in dcm and 'موقع الزرعة 46' in dcm and 'الفك السفلي' not in dcm and 'الفك العلوي' in dcm, dcm[:300])
    fl = p.evaluate("[SyApptFu._label({type:'غشاء', arch:'L', implant_site:'46'}), SyApptFu._label({type:'غشاء', arch:'L', description:'موقع الزرعة 46'}), SyApptFu._label({type:'جهاز', arch:'L'}), SyApptFu._label({type:'حشوة', tooth_num:'36', arch:null, implant_site:'46'}), SyApptFu._label({type:'غشاء', arch:'L', description:'موقع الزرعة 46 وملاحظة'}), SyApptFu._label({type:'غشاء', arch:'L', implant_site:'99'})]")
    ok('follow-up questions name the site (column or closed description); a tooth, a free description and a bad number do not',
       fl == ['غشاء — موقع الزرعة 46', 'غشاء — موقع الزرعة 46', 'جهاز — الفك السفلي', 'حشوة — سن 36', 'غشاء — الفك السفلي', 'غشاء — الفك السفلي'], fl)
    ok('appointments: no page errors', not errs, errs)
    ctx.close(); CTXS.remove(ctx)
    # ①ب الإنجليزية: الموضعُ يُترجم داخل السطر المركّب وبأسئلة المتابعة (لا سطرَ نصفُه عربي)
    db = ldb(); ctx = ctx_for(b, db, 390, 844, 'dark', 'en'); p = ctx.new_page(); p.set_default_timeout(15000); errs = []
    p.on('pageerror', lambda e: errs.append(str(e)[:300]))
    p.goto(BASE + 'appointments.html'); p.wait_for_timeout(2500)
    p.evaluate("openDismissedCompleteModal('A1', null)"); p.wait_for_timeout(1200)
    den = p.inner_text('#dcmPlannedList')
    et = p.evaluate("[SyI18n.t('للمريض علاجٌ قيد الإنجاز: «غشاء — موقع الزرعة 46».'), SyI18n.t('غشاء — موقع الزرعة 46 · آخر زيارة أمس')]")
    ok('English: the site reads «Implant site NN» inside the appointment lines and the follow-up questions',
       'Crown on an implant • Implant site 36' in den and 'موقع الزرعة' not in den.replace('(موقع زرعة)', '')
       and et == ['The patient has a treatment in progress: «Membrane — implant site 46».', 'Membrane — implant site 46 · last visit yesterday'], [den[:200], et])
    ok('English appointments: no page errors', not errs, errs)
    ctx.close(); CTXS.remove(ctx)
    # ② لوحة التحكم (تنبيه «علاج قيد الإنجاز بلا موعد») · تقارير الأطباء
    db = ldb(); ctx = ctx_for(b, db); p = ctx.new_page(); p.set_default_timeout(15000); errs = []
    p.on('pageerror', lambda e: errs.append(str(e)[:300]))
    reqs2 = []; p.on('request', lambda r: reqs2.append(urllib.parse.unquote(r.url)) if '/ledger_sessions' in r.url else None)
    p.goto(BASE + 'index.html'); p.wait_for_function("window.SyFuUnbooked && window.SyTooth", timeout=20000); p.wait_for_timeout(1500)
    ul = p.evaluate("[SyFuUnbooked.label({type:'غشاء', arch:'L', implant_site:'46'}), SyFuUnbooked.label({type:'جهاز', arch:'L'})]")
    ok('dashboard alert: the treatment in progress is named by its site', ul == ['غشاء — موقع الزرعة 46', 'جهاز — الفك السفلي'], ul)
    m = p.evaluate("SyFuUnbooked.load('%s', { day: '%s', strict: false }).then(function(m){ return m && m.P1 ? m.P1.map(function(x){ return SyFuUnbooked.label(x); }) : null; })" % (UID, '2099-01-01'))
    ok('dashboard alert: the loaded row carries the site', m == ['غشاء (موقع زرعة) — موقع الزرعة 46'], m)
    fq = [u for u in reqs2 if 'followup_state=eq.open' in u]
    ok('dashboard alert: its read asks for the site column', len(fq) >= 1 and all('implant_site' in u.split('select=')[1].split('&')[0] for u in fq), fq[:1])
    ok('dashboard: no page errors', not errs, errs)
    ctx.close(); CTXS.remove(ctx)
    db = ldb(); ctx = ctx_for(b, db); p = ctx.new_page(); p.set_default_timeout(15000); errs = []
    p.on('pageerror', lambda e: errs.append(str(e)[:300]))
    p.goto(BASE + 'provider-reports.html'); p.wait_for_function("typeof formatSessionToothCell === 'function' && window.SyTooth", timeout=20000); p.wait_for_timeout(800)
    rc = p.evaluate("[formatSessionToothCell({arch:'L', implant_site:'36'}), formatSessionToothCell({arch:'L'}), formatSessionToothCell({tooth_num:'36'}), formatSessionToothCell({arch:'L', description:'<b>موقع الزرعة 36</b>'})]")
    ok('provider reports: the tooth cell names the site; jaw and tooth rows are unchanged; free text never reaches the cell',
       'موقع الزرعة 36' in rc[0] and 'الفك' not in rc[0] and 'الفك السفلي' in rc[1] and rc[2] == '36' and 'موقع' not in rc[3] and '<b>' not in rc[3], rc)
    ok('provider reports: no page errors', not errs, errs)
    ctx.close(); CTXS.remove(ctx)
    # ③ بطاقة المريض: خطوةُ التكلفة لخدمة الموقع تعرض «منجز» و«مخطّط» وحدهما، ولا يتسرّب الحصرُ ولا حقلُ «النوع» إلى غيرها
    vis = "Array.from(document.querySelectorAll('#toothStatusPicker .status-opt')).filter(function(x){return getComputedStyle(x).display!=='none';}).map(function(x){return x.getAttribute('data-status');})"
    db = mk_db(); ctx, p, errs = open_card(b, db)
    open_tooth(p, 46); pick_tx(p, 'طعم عظمي (موقع زرعة)'); p.wait_for_timeout(350)
    v1 = p.evaluate(vis)
    ok('site service: the cost step offers «منجز» and «مخطّط» only', v1 == ['completed', 'planned'] and p.evaluate("!!document.getElementById('isvMatBox')"), v1)
    close_tooth(p)                                                       # سياقٌ متروك بإغلاق النافذة
    open_tooth(p, 11); nm = p.evaluate("(function(){var s=document.querySelector('#toothOptsContainer .topt span'); if(!s) return ''; (s.closest('button')||s.closest('.topt')).click(); return s.textContent.trim();})()"); p.wait_for_timeout(350)
    v2 = p.evaluate(vis)
    ok('an ordinary treatment after it shows every status again', len(v2) == 6 and not p.evaluate("!!document.getElementById('isvMatBox')"), [nm, v2])
    close_tooth(p)
    open_tooth(p, 46); pick_tx(p, 'طعم عظمي (موقع زرعة)'); p.wait_for_timeout(350); close_tooth(p)   # سياقٌ متروك ثم تحديدٌ متعدد
    p.evaluate("toggleBatchMode()"); p.wait_for_timeout(300)
    bt = p.evaluate("(function(){var t=(typeof TREATMENTS!=='undefined'?TREATMENTS:[]).filter(function(x){return (x.target_part||'crown')==='crown' && x.is_active!==false && !x.implant_svc;})[0]; if(!t) return ''; batchPickTx(t.id); return t.id;})()"); p.wait_for_timeout(200)
    p.evaluate("openToothModal(11, 'O')"); p.evaluate("openToothModal(12, 'O')"); p.wait_for_timeout(300)
    p.evaluate("batchApply()"); p.wait_for_timeout(600)
    v3 = p.evaluate(vis)
    ok('multi-select after an abandoned site service: its own four statuses, and no leftover «type» field',
       v3 == ['completed', 'planned', 'existing_current', 'existing_other'] and not p.evaluate("!!document.getElementById('isvMatBox')"), [bt, v3, p.evaluate("!!document.getElementById('isvMatBox')")])
    ok('patient card: no page errors', not errs, errs)

def sc_file(b):
    """ج2: تبويبُ «الزرع» — بطاقةٌ لكل زرعة بمرحلتها ومحطّاتها وبياناتها وخطّها الزمني، ومواقعُ قيد التحضير؛ يتبع الجلسات والمخطط وسجلَّ الزرعة"""
    import datetime
    D = lambda days: (datetime.date.today() - datetime.timedelta(days=days)).isoformat()
    def fdb(empty=False):
        db = mk_db()
        ts = lambda tooth, key, st: {'doctor_id': UID, 'patient_id': 'P1', 'tooth_num': str(tooth), 'surface': 'WHOLE', 'treatment_key': key, 'status': st, 'provider_id': None, 'review_at': None, 'unit_id': None}
        db.t['ledger_sessions'] = []; db.t['implant_log'] = []; db.t['lab_orders'] = []
        db.t['clinic_doctors'].append({'id': 'D2', 'owner_id': UID, 'name': 'د. سلمى', 'is_owner': False, 'is_active': True, 'provider_type': 'doctor', 'share_percent': 40, 'color': '#a855f7'})
        if empty:
            db.t['teeth_status'] = [ts(46, 'extracted', 'completed')]; return db
        db.t['teeth_status'] = [ts(36, 'implant', 'completed'), ts(26, 'implant', 'planned'), ts(46, 'implant', 'completed'), ts(14, 'implant', 'existing_other'), ts(16, 'extracted', 'completed'), ts(24, 'implant', 'completed')]
        n = [0]
        def S(typ, key, days, st='completed', tooth=None, site=None, arch=None, parent=None, desc=None, mat=None, fu=None, prov='D0'):
            n[0] += 1; sid = 'S%d' % n[0]
            db.t['ledger_sessions'].append({'id': sid, 'doctor_id': UID, 'patient_id': 'P1', 'appointment_id': None, 'type': typ, 'description': desc or (('موقع الزرعة %s' % site) if site else typ),
                'cost': 0 if parent else 100, 'currency': 'USD', 'date': D(days), 'status': st, 'tooth_num': (str(tooth) if tooth else None), 'surface': ('WHOLE' if tooth else None), 'quadrant': None,
                'arch': arch, 'provider_id': prov, 'notes': None, 'treatment_key': key, 'parent_id': parent, 'plan_option': None, 'plan_also': None, 'implant_site': (str(site) if site else None),
                'implant_mat': mat, 'followup_state': fu, 'followup_reason': None, 'unit_teeth': None, 'denture_unit': None, 'denture_add': None, 'created_at': D(days) + 'T09:%02d:00+00:00' % n[0]})
            return sid
        S('قلع', 'extracted', 200, tooth=36); S('طعم عظمي (حفاظ سنخ)', 'socket-graft', 200, tooth=36, mat='xenograft')
        i36 = S('زراعة', 'implant', 120, tooth=36, fu='open'); S('زراعة', 'implant', 110, parent=i36, desc='فك القطب'); S('زراعة', 'implant', 30, parent=i36, desc='مشكّل لثة', prov='D2')
        S('تاج على زرعة', 'implant-crown', 10, site=36, arch='L')
        S('غشاء (موقع زرعة)', 'implant-membrane', 63, site=46, arch='L', mat='nonresorbable'); i46 = S('زراعة', 'implant', 63, tooth=46, fu='open')
        S('زراعة', 'implant', -7, st='planned', parent=i46, desc='كشف الزرعة')
        i24 = S('زراعة', 'implant', 100, tooth=24, fu='open', prov='D2'); S('زراعة', 'implant', 20, parent=i24, desc='كشف الزرعة'); c24 = S('تاج على زرعة', 'implant-crown', 5, st='planned', site=24, arch='U')
        S('زراعة', 'implant', 3, st='planned', tooth=26); S('رفع جيب مفتوح', 'sinus-lift-open', 3, st='planned', site=26, arch='U')
        S('طعم عظمي (موقع زرعة)', 'implant-bone-graft', 15, site=16, arch='U', mat='allograft')
        S('حشوة', 'composite', 300, tooth=36)                                             # علاجٌ قديم على السن لا يدخل ملفَّ الزرع
        db.t['implant_log'] = [{'id': 'L1', 'owner_id': UID, 'patient_id': 'P1', 'tooth_num': '36', 'brand': 'Straumann BLT', 'ref_no': '021.5310', 'lot_no': 'KX123', 'diameter': 4.1, 'length': 10,
                                'placed_at': D(120), 'loaded_at': D(10), 'notes': None, 'created_at': D(120) + 'T10:00:00Z'},
                               {'id': 'L2', 'owner_id': UID, 'patient_id': 'P1', 'tooth_num': '14', 'brand': 'Nobel Active', 'ref_no': None, 'lot_no': None, 'diameter': 3.5, 'length': 11.5,
                                'placed_at': '2022-05-01', 'loaded_at': None, 'notes': None, 'created_at': D(1) + 'T10:00:00Z'}]
        db.t['lab_orders'] = [{'id': 'LO1', 'doctor_id': UID, 'patient_id': 'P1', 'session_id': c24, 'lab_id': None, 'work_type': 'تاج زيركون على زرعة', 'status': 'sent', 'tooth_num': '24', 'cost': 50,
                               'created_at': D(5) + 'T11:00:00Z'}]
        def add(a):
            base = next(x for x in db.t['ledger_sessions'] if x['id'] == a['p_parent'])
            kid = {'id': 'K%d' % (len(db.t['ledger_sessions']) + 1), 'doctor_id': UID, 'patient_id': 'P1', 'type': base['type'], 'description': a.get('p_step'), 'cost': 0, 'currency': 'USD',
                   'date': a.get('p_date'), 'status': 'completed', 'tooth_num': None, 'surface': None, 'parent_id': a['p_parent'], 'treatment_key': base['treatment_key'], 'notes': a.get('p_notes'),
                   'provider_id': None, 'implant_site': None, 'arch': None, 'quadrant': None, 'created_at': time.strftime('%Y-%m-%dT%H:%M:%S+00:00', time.gmtime())}
            db.t['ledger_sessions'].append(kid)
            return {'session': kid, 'state': 'closed' if a.get('p_close') else 'open'}
        db.rpc['session_followup_add'] = add
        return db
    card = lambda p, n: p.evaluate("""(n)=>{var c=document.querySelector('#imfBody .imf-card[data-imf-tooth="'+n+'"]'); if(!c) return null;
      return {stage:c.getAttribute('data-imf-stage'), prep:c.getAttribute('data-imf-prep'), chip:(c.querySelector('.imf-card-head .imf-chip')||{}).textContent||'',
        ago:(c.querySelector('.imf-ago')||{}).textContent||'', prov:(c.querySelector('.imf-prov')||{}).textContent||'',
        miles:Array.from(c.querySelectorAll('.imf-mile')).map(function(m){return m.getAttribute('data-imf-mile')+':'+(m.classList.contains('on')?1:0);}).join(','),
        mileText:Array.from(c.querySelectorAll('.imf-mile-name')).map(function(m){return m.textContent;}).join('|'),
        spec:(c.querySelector('.imf-spec')||{}).textContent||'', next:(c.querySelector('.imf-next')||{}).textContent||'',
        ev:Array.from(c.querySelectorAll('.imf-ev')).map(function(e){return (e.querySelector('.imf-ev-title').textContent||'').replace(/^\S+\s/,'').trim()+(e.classList.contains('planned')?'*':'');}),
        evText:(c.querySelector('.imf-events')||{}).innerText||'', acts:Array.from(c.querySelectorAll('.imf-acts [data-imf-act]')).map(function(x){return x.getAttribute('data-imf-act');}).join(',')};}""", str(n))
    tab_shown = "getComputedStyle(document.getElementById('tabBtnImplant')).display !== 'none'"
    # ① مريضٌ بلا زرعة: لا تبويب ولا رابط
    db = fdb(empty=True); ctx, p, errs = open_card(b, db)
    ok('no implant on the chart: the tab and the link from the old card are hidden', not p.evaluate(tab_shown) and p.evaluate("getComputedStyle(document.getElementById('implantsCardOpen')).display === 'none' || getComputedStyle(document.getElementById('implantsCard')).display === 'none'"))
    # … وخدمةٌ على موقعٍ مفقود تُظهره بقسم «قيد التحضير» فور حفظها
    open_tooth(p, 46); pick_tx(p, 'طعم عظمي (موقع زرعة)'); p.wait_for_timeout(350); save(p)
    k = 0
    while p.query_selector('.sy-dialog') and k < 3: dialog(p, 'ok'); p.wait_for_timeout(400); k += 1
    ok('a service on a missing site shows the tab at once', p.evaluate(tab_shown), toasts(p))
    p.click('#tabBtnImplant'); p.wait_for_timeout(500)
    c = card(p, 46)
    ok('the site is listed «in preparation» with its service and no implant-only parts', c and c['prep'] == '1' and c['stage'] is None and 'قيد التحضير' in c['chip'] and c['ev'] == ['طعم عظمي (موقع زرعة)']
       and c['miles'] == '' and c['spec'] == '' and c['acts'] == 'fu,svc,tooth' and p.evaluate("document.querySelector('[data-imf-sec=sites]') && !document.querySelector('[data-imf-sec=implants]')"), c)
    ok('empty patient: no page errors', not errs, errs)
    ctx.close(); CTXS.remove(ctx)
    # ② الملفُّ الكامل
    db = fdb(); ctx, p, errs = open_card(b, db)
    ok('implants on the chart: the tab shows', p.evaluate(tab_shown))
    ok('the old card links to the tab', p.evaluate("getComputedStyle(document.getElementById('implantsCardOpen')).display !== 'none'"))
    p.evaluate("document.querySelector('#implantsCardOpen button').click()"); p.wait_for_timeout(600)
    ok('the link opens the tab', p.evaluate("document.getElementById('tab-implfile').classList.contains('active') && document.getElementById('tabBtnImplant').classList.contains('active')"))
    order = p.evaluate("Array.from(document.querySelectorAll('#imfBody .imf-card')).map(function(c){return c.getAttribute('data-imf-tooth');}).join(',')")
    ok('five implants by tooth number, then the site in preparation', order == '14,24,26,36,46,16', order)
    c36, c46, c24, c26, c14, c16 = [card(p, n) for n in (36, 46, 24, 26, 14, 16)]
    ok('36: restored — every milestone reached, the full timeline in order, the old filling left out',
       c36['stage'] == 'restored' and c36['miles'] == 'extraction:1,graft:1,placed:1,uncover:1,abut:0,crown:1' and c36['ago'] == ''
       and c36['ev'] == ['قلع', 'طعم عظمي (حفاظ سنخ)', 'زراعة', 'فك القطب', 'مشكّل لثة', 'تاج على زرعة'] and 'مراجعة دورية' in c36['next'], c36)
    ok('36: the implant data come from its record; the graft type and the second doctor are named', 'Straumann BLT' in c36['spec'] and 'KX123' in c36['spec'] and 'Xenograft' in c36['evText'] and 'د. سلمى' in c36['evText'], c36)
    ok('46: osseointegration — weeks since placement, the planned uncovering is next with its date, the membrane type shown',
       c46['stage'] == 'healing' and c46['ago'] == 'منذ 9 أسابيع' and c46['miles'] == 'extraction:0,graft:0,placed:1,uncover:0,abut:0,crown:0' and 'التالي بالخطة' in c46['next'] and 'كشف الزرعة' in c46['next']
       and c46['ev'][-1] == 'كشف الزرعة*' and 'غير ممتص' in c46['evText'] and 'غير مسجّلة بعد' in c46['spec'] and c46['acts'] == 'fu,svc,log', c46)
    ok('24: healing abutment — the planned crown is next, with its lab order under it',
       c24['stage'] == 'uncovered' and c24['miles'] == 'extraction:0,graft:0,placed:1,uncover:1,abut:0,crown:0' and 'تاج (مخطّط)' in c24['mileText'] and 'تاج على زرعة' in c24['next']
       and 'طلب مخبر' in c24['evText'] and 'تاج زيركون على زرعة' in c24['evText'] and c24['prov'] == 'د. سلمى', c24)
    ok('26: planned — no duration, no follow-up button, the implant is next', c26['stage'] == 'planned' and c26['ago'] == '' and c26['acts'] == 'svc,log' and 'زراعة' in c26['next'] and c26['ev'] == ['زراعة*', 'رفع جيب مفتوح*'], c26)
    ok('14: pre-existing — the placement date from its record, no sessions, no duration', c14['stage'] == 'existing' and c14['miles'] == 'extraction:0,graft:0,placed:1,uncover:0,abut:0,crown:0' and 'Nobel Active' in c14['spec']
       and c14['ago'] == '' and c14['next'] == '' and 'لا جلسات مسجّلة' in c14['evText'], c14)
    ok('16: a site in preparation with its graft type', c16['prep'] == '1' and 'Allograft' in c16['evText'], c16)
    ov = p.evaluate("[document.documentElement.scrollWidth, window.innerWidth]")
    ok('desktop: no sideways overflow, two columns', ov[0] <= ov[1] + 1 and p.evaluate("(function(){var a=document.querySelectorAll('#imfBody .imf-card'); return a[0].getBoundingClientRect().left !== a[a.length-2].getBoundingClientRect().left;})()"), ov)
    if SHOTS: p.screenshot(path=os.path.join(SHOTS, 'file_desk.png'), full_page=True)
    # ③ الأزرار تفتح النوافذَ القائمة، والملفُّ يتبع ما يُحفظ
    w0 = len(db.writes)
    p.click('#imfBody .imf-card[data-imf-tooth="46"] [data-imf-act="fu"]'); p.wait_for_selector('#fuModal.open', timeout=8000); p.wait_for_timeout(300)
    ok('«زيارة متابعة» opens the follow-up window on the implant session', 'زراعة' in p.inner_text('#fuBase'), p.inner_text('#fuBase')[:120])
    p.fill('#fuStep', 'مشكّل لثة'); p.evaluate("fuSave()"); p.wait_for_timeout(1200)
    k = 0
    while p.query_selector('.sy-dialog') and k < 3: dialog(p, 'cancel'); p.wait_for_timeout(400); k += 1
    c46 = card(p, 46)
    ok('a «مشكّل لثة» visit moves the open tab to «healing abutment» at once', c46['stage'] == 'uncovered' and c46['miles'].endswith('uncover:1,abut:0,crown:0') and 'مشكّل لثة' in c46['ev'], c46)
    p.click('#imfBody .imf-card[data-imf-tooth="46"] [data-imf-act="svc"]'); p.wait_for_selector('.sy-dialog', timeout=8000)
    d = p.inner_text('.sy-dialog')
    ok('«خدمة على الموقع» opens the site-service chooser for that tooth', 'موقع الزرعة 46' in d and 'تاج على زرعة' in d, d[:160])
    dialog(p, pick='طعم لثوي (موقع زرعة)'); p.wait_for_selector('#toothModal.open', timeout=8000); p.wait_for_timeout(300); save(p)
    k = 0
    while p.query_selector('.sy-dialog') and k < 3: dialog(p, 'ok'); p.wait_for_timeout(400); k += 1
    ok('the recorded service joins the timeline without leaving the tab', 'طعم لثوي (موقع زرعة)' in card(p, 46)['ev'] and p.evaluate("document.getElementById('tab-implfile').classList.contains('active')"), card(p, 46)['ev'])
    p.click('#imfBody .imf-card[data-imf-tooth="46"] [data-imf-act="log"]'); p.wait_for_selector('#implantModal.open', timeout=8000); p.wait_for_timeout(300)
    ok('«سجل الزرعة» opens the implant record of that tooth with the placement date suggested', '46' in p.inner_text('#implantModalTitle') and p.evaluate("document.getElementById('ilPlaced').value") == D(63))
    p.fill('#ilBrand', 'Osstem TS'); p.fill('#ilLot', 'LOT-77'); p.evaluate("saveImplantLog()"); p.wait_for_timeout(1200)
    ok('the saved record shows on the card', 'Osstem TS' in card(p, 46)['spec'] and 'LOT-77' in card(p, 46)['spec'], card(p, 46)['spec'])
    ws = [(w[0], w[1]) for w in db.writes[w0:]]
    ok('the writes are those of the existing windows only (visit · service session · implant record) and the chart is untouched',
       sorted(set(ws)) == [('audit_log', 'POST'), ('implant_log', 'POST'), ('ledger_sessions', 'POST'), ('patients', 'PATCH')] and ws.count(('ledger_sessions', 'POST')) == 1 and ws.count(('implant_log', 'POST')) == 1, ws)
    # آخرُ ما يخصّ الزرع يزول والتبويبُ مفتوح ⇒ يعود إلى «الملف» ويختفي التبويب
    p.evaluate("(function(){ if (typeof closeModal==='function') { closeModal('implantModal'); } sessions = []; Object.keys(teethMap).forEach(function(k){ delete teethMap[k]; }); imfRefresh(); })()"); p.wait_for_timeout(500)
    ok('when the last implant goes the open tab falls back to «الملف» and hides', not p.evaluate(tab_shown) and p.evaluate("document.getElementById('tab-file').classList.contains('active')"))
    ok('full file: no page errors', not errs, errs)
    ctx.close(); CTXS.remove(ctx)
    # ④ هاتف داكن إنجليزي: عمودٌ واحد داخل الشاشة، والتسمياتُ إنجليزية
    db = fdb(); ctx, p, errs = open_card(b, db, 390, 844, 'dark', 'en')
    p.click('#tabBtnImplant'); p.wait_for_timeout(1200)
    txt = p.inner_text('#imfBody')
    ok('English: section, stages, milestones, duration, data line, next step and buttons', all(x in txt for x in ('Implants', 'Sites in preparation', 'Osseointegration', 'Healing abutment', 'Restored', 'Pre-existing',
       'In preparation', 'Extraction', 'Graft', 'Placed', 'Uncovered', 'Crown (planned)', '9 weeks ago', 'Implant data:', 'not recorded yet', 'Next in the plan:', 'Next step:', 'Periodic review',
       'Follow-up visit', 'Service on the site', 'Implant record', 'Tooth 36', 'Site 16', 'Lab order')), txt[:400])
    left = [x for x in ('الزرعات', 'مخطّطة', 'اندماج', 'مكتملة', 'موجودة', 'قيد التحضير', 'قلع', 'كشف', 'منذ', 'بيانات', 'التالي', 'الخطوة', 'زيارة', 'خدمة على', 'سجل الزرعة', 'السن ', 'الموقع ', 'طلب مخبر', 'متابعة') if x in txt]
    ok('English: no Arabic label left on the tab', not left, left)
    ok('English: the tab button and the panel title', p.inner_text('#tabBtnImplant').strip() == 'Implants' and 'Implant file' in p.inner_text('#tab-implfile .card-head'))
    geo = p.evaluate("""(function(){var b=document.getElementById('imfBody').getBoundingClientRect(), bad=[]; document.querySelectorAll('#imfBody *').forEach(function(e){var x=e.getBoundingClientRect(); if(x.width&&(x.right>b.right+1||x.left<b.left-1)) bad.push(e.className);});
      var a=document.querySelectorAll('#imfBody .imf-card'); return [document.documentElement.scrollWidth<=window.innerWidth+1, bad.slice(0,4), Math.round(a[0].getBoundingClientRect().left)===Math.round(a[1].getBoundingClientRect().left),
        Array.from(document.querySelectorAll('#imfBody .sy-act')).every(function(x){return x.getBoundingClientRect().height>=38;})];})()""")
    ok('phone: one column inside the screen, nothing overflows, buttons are finger-sized', geo[0] and not geo[1] and geo[2] and geo[3], geo)
    if SHOTS: p.screenshot(path=os.path.join(SHOTS, 'file_phone_en.png'), full_page=True)
    ok('phone English: no page errors', not errs, errs)

def sc_j3(b):
    """ج3 (M283): «دعامة على زرعة» خدمةُ موقعٍ بنوعها ورسمها · إزالةُ الزرعة بسببها وتاريخها (سجلُّ الزرعة · ملفُّ الزرع) · طعمُ السنخ بتلميح السن المزروع"""
    import datetime
    D = lambda days: (datetime.date.today() - datetime.timedelta(days=days)).isoformat()
    ts = lambda tooth, key, st: {'doctor_id': UID, 'patient_id': 'P1', 'tooth_num': str(tooth), 'surface': 'WHOLE', 'treatment_key': key, 'status': st, 'provider_id': None, 'review_at': None, 'unit_id': None}
    def S(db, sid, typ, key, days, st='completed', tooth=None, site=None, mat=None):
        db.t['ledger_sessions'].append({'id': sid, 'doctor_id': UID, 'patient_id': 'P1', 'appointment_id': None, 'type': typ, 'description': ('موقع الزرعة %s' % site) if site else typ,
            'cost': 100, 'currency': 'USD', 'date': D(days), 'status': st, 'tooth_num': (str(tooth) if tooth else None), 'surface': ('WHOLE' if tooth else None), 'quadrant': None,
            'arch': ((('U' if str(site)[0] in '12' else 'L')) if site else None), 'provider_id': 'D0', 'notes': None, 'treatment_key': key, 'parent_id': None, 'plan_option': None, 'plan_also': None,
            'implant_site': (str(site) if site else None), 'implant_mat': mat, 'followup_state': None, 'followup_reason': None, 'unit_teeth': None, 'denture_unit': None, 'denture_add': None,
            'created_at': D(days) + 'T09:00:00+00:00'})
    LOG = lambda lid, tooth, **o: dict({'id': lid, 'owner_id': UID, 'patient_id': 'P1', 'tooth_num': str(tooth), 'brand': 'Straumann BLT', 'ref_no': None, 'lot_no': 'KX9', 'diameter': 4.1, 'length': 10,
        'placed_at': D(200), 'loaded_at': None, 'notes': None, 'removed_at': None, 'removal_reason': None, 'removal_note': None, 'created_at': D(200) + 'T10:00:00Z'}, **o)
    abut = lambda p, n: p.evaluate("""(n)=>{var a=document.querySelector('.tooth-cell[data-tooth-cell="'+n+'"] .implant-abutment'); return a ? a.getAttribute('data-abut') : null;}""", str(n))
    card = lambda p, n: p.evaluate("""(n)=>{var c=document.querySelector('#imfBody .imf-card[data-imf-tooth="'+n+'"]'); if(!c) return null; var r=c.querySelector('.imf-removed');
      return {stage:c.getAttribute('data-imf-stage'), gone:c.getAttribute('data-imf-gone'), prep:c.getAttribute('data-imf-prep'), chip:(c.querySelector('.imf-card-head .imf-chip')||{}).textContent||'',
        sec:(function(){var g=c.parentNode, t=g?g.previousElementSibling:null; while(t && !t.getAttribute('data-imf-sec')) t=t.previousElementSibling; return t?t.getAttribute('data-imf-sec'):null;})(),
        miles:Array.from(c.querySelectorAll('.imf-mile')).map(function(m){return m.getAttribute('data-imf-mile')+':'+(m.classList.contains('on')?1:0);}).join(','),
        next:(c.querySelector('.imf-next')||{}).textContent||'', rm:r?{why:r.getAttribute('data-imf-removed'), loaded:r.getAttribute('data-imf-loaded'), text:r.innerText, b:!!r.querySelector('b')}:null,
        spec:(c.querySelector('.imf-spec')||{}).textContent||'', ev:(c.querySelector('.imf-events')||{}).innerText||'', acts:Array.from(c.querySelectorAll('.imf-acts [data-imf-act]')).map(function(x){return x.getAttribute('data-imf-act');}).join(',')};}""", str(n))
    dlg = lambda p: p.evaluate("(function(){var d=document.querySelector('.sy-dialog'); return d ? d.innerText : '';})()")
    kind = lambda p: p.evaluate("(function(){var d=document.querySelector('.sy-dialog'); return d ? d.getAttribute('data-sy-kind') : null;})()")
    def drain(p, which='cancel'):
        k = 0
        while p.query_selector('.sy-dialog') and k < 4: dialog(p, which); p.wait_for_timeout(450); k += 1
    logw = lambda db: [w for w in db.writes if w[0] == 'implant_log' and w[1] in ('POST', 'PATCH', 'DELETE')]
    # صفُّ «مقلوع» الذي تعيده الإزالةُ يُكتب بلا عمود الحالة (افتراضُ القاعدة «منجز»)
    chart_rows = lambda db: sorted([(r['tooth_num'], r['surface'], r['treatment_key'], r.get('status') or 'completed') for r in db.t['teeth_status']])

    # ═══ أ) الدعامة ═══
    db = mk_db(); db.t['implant_log'] = []; S(db, 'I36', 'زراعة', 'implant', 200, tooth=36)
    ctx, p, errs = open_card(b, db); rows0 = chart_rows(db)
    open_tooth(p, 36)
    names = p.evaluate("""(function(){var svc=TREATMENTS.filter(function(t){return t.implant_svc;}).map(function(t){return t.name;});
      return Array.from(document.querySelectorAll('#toothOptsContainer .topt span')).map(function(x){return x.textContent.trim();}).filter(function(n){return svc.indexOf(n)>-1;});})()""")
    ok('the implanted tooth window lists the crown first and the abutment second', names[:2] == ['تاج على زرعة', 'دعامة على زرعة'], names)
    ok('the abutment service is offered on the implant', pick_tx(p, 'دعامة على زرعة')); p.wait_for_timeout(350)
    st = p.evaluate("(function(){var s=document.getElementById('isvMat'); return {mat: s ? Array.from(s.options).map(function(o){return o.value;}) : null, lbl: (document.querySelector('#isvMatBox label')||{}).textContent || ''};})()")
    ok('its cost step offers the five abutment types under «نوع الدعامة»', st['mat'] == ['', 'abut_stock', 'abut_custom', 'abut_tibase', 'abut_multiunit', 'abut_temp'] and 'نوع الدعامة' in st['lbl'], st)
    p.select_option('#isvMat', 'abut_custom'); p.evaluate("pickStatus('planned')"); p.fill('#toothCost', '150'); save(p); drain(p, 'ok')
    ab = [x for x in db.t['ledger_sessions'] if x.get('treatment_key') == 'implant-abutment']
    ok('a planned abutment is a site session with its type — no chart write', len(ab) == 1 and ab[0].get('implant_site') == '36' and ab[0].get('implant_mat') == 'abut_custom' and ab[0].get('status') == 'planned'
       and not ab[0].get('tooth_num') and ab[0].get('description') == 'موقع الزرعة 36' and not ts_writes(db) and chart_rows(db) == rows0, [ab, ts_writes(db)])
    ok('it is drawn faded over the fixture, and the implant still has no crown', abut(p, 36) == 'planned' and crown_view(p, 36)['none'] and abut(p, 26) is None, [abut(p, 36), crown_view(p, 36)])
    chips = p.evaluate("Array.from(document.querySelectorAll('.sess-chip')).map(function(x){return x.textContent.trim();})")
    ok('the session row names the abutment type', any('دعامة مخصّصة' in c for c in chips), chips)
    p.evaluate("(i)=>{completeSessionFromProfile(i)}", ab[0]['id']); p.wait_for_timeout(500); drain(p, 'ok'); p.wait_for_timeout(600)
    ok('completing it draws the abutment solid', ab[0].get('status') == 'completed' and abut(p, 36) == 'completed' and not ts_writes(db), [ab[0].get('status'), abut(p, 36)])
    p.click('#tabBtnImplant'); p.wait_for_timeout(500); c = card(p, 36)
    ok('the implant file: stage «abutment placed», the abutment milestone reached, the crown is next', c and c['stage'] == 'abutment' and 'الدعامة مركّبة' in c['chip'] and 'abut:1,crown:0' in c['miles'] and 'تاج على زرعة' in c['next'], c)
    # تاجٌ منجز يغطّي الدعامة
    open_tooth(p, 36); pick_tx(p, 'تاج على زرعة'); p.wait_for_timeout(350); p.evaluate("pickStatus('planned')"); p.fill('#toothCost', '300'); save(p); drain(p, 'ok')
    cr = [x for x in db.t['ledger_sessions'] if x.get('treatment_key') == 'implant-crown']
    ok('with a planned crown the abutment still shows', len(cr) == 1 and abut(p, 36) == 'completed' and crown_view(p, 36)['crown'] == 'planned', [abut(p, 36), crown_view(p, 36)])
    p.evaluate("(i)=>{completeSessionFromProfile(i)}", cr[0]['id']); p.wait_for_timeout(500); drain(p, 'ok'); p.wait_for_timeout(700)
    c = card(p, 36)
    ok('a completed crown covers the abutment on the chart; the file is «restored» and keeps the milestone', abut(p, 36) is None and crown_view(p, 36)['crown'] == 'completed' and c['stage'] == 'restored' and 'abut:1,crown:1' in c['miles'], [abut(p, 36), c])
    # منجزةٌ على زرعةٍ مخطّطة تُرفض
    n0 = len(db.t['ledger_sessions'])
    open_tooth(p, 26); pick_tx(p, 'دعامة على زرعة'); p.wait_for_timeout(350); p.evaluate("pickStatus('completed')"); p.fill('#toothCost', '150'); save(p)
    ok('a completed abutment on a planned implant is refused', len(db.t['ledger_sessions']) == n0 and any('سجّل الدعامة «مخطّط»' in t for t in toasts(p)), toasts(p)[-3:])
    close_tooth(p)
    ok('abutment: no page errors', not errs, errs)
    ctx.close(); CTXS.remove(ctx)

    # ═══ ب) طعمُ السنخ يبقى ظاهراً بتلميح السن المزروع ═══
    db = mk_db(); db.t['implant_log'] = []
    S(db, 'G36', 'طعم عظمي (حفاظ سنخ)', 'socket-graft', 260, tooth=36, mat='xenograft'); S(db, 'I36', 'زراعة', 'implant', 200, tooth=36); S(db, 'G46', 'طعم عظمي (حفاظ سنخ)', 'socket-graft', 100, tooth=46)
    ctx, p, errs = open_card(b, db)
    tip = p.evaluate("""(function(){var o={}; ['36','26','46'].forEach(function(n){var r=document.querySelector('.tooth-cell[data-tooth-cell="'+n+'"] [data-isv-tip="socket"]'); o[n]=r?r.textContent:null;}); return o;})()""")
    ok('the socket graft recorded before the implant stays in the implanted tooth tooltip, with its type', tip['36'] and 'طعم السنخ' in tip['36'] and 'طعم حيواني' in tip['36'] and tip['26'] is None and tip['46'] is None, tip)
    ok('tooltip: no page errors', not errs, errs)
    ctx.close(); CTXS.remove(ctx)

    # ═══ ج) إزالةُ الزرعة بسببها ═══
    def rdb():
        db = mk_db(); db.t['teeth_status'].append(ts(24, 'implant', 'existing_other'))
        S(db, 'I36', 'زراعة', 'implant', 200, tooth=36); S(db, 'C36', 'تاج على زرعة', 'implant-crown', 30, site=36); S(db, 'A36', 'دعامة على زرعة', 'implant-abutment', 3, st='planned', site=36)
        db.t['implant_log'] = [LOG('L36', 36)]
        return db
    db = rdb(); ctx, p, errs = open_card(b, db); rows0 = chart_rows(db); w0 = len(db.writes)
    today = p.evaluate("toDay()")
    # ① نافذةُ السبب، والإلغاءُ لا يغيّر شيئاً
    p.evaluate("void removeImplant(36)"); p.wait_for_timeout(500); first = dlg(p); dialog(p, 'ok'); p.wait_for_timeout(600)
    ch = p.evaluate("Array.from(document.querySelectorAll('.sy-dialog .sy-dialog-choice-l')).map(function(x){return x.textContent;})")
    ok('a placed implant: after the confirmation, the reason window — the correction first, then the seven reasons', 'إزالة الزراعة من السن 36' in first and kind(p) == 'choose' and 'سبب إزالة الزرعة — السن 36' in dlg(p)
       and ch == ['تصحيح تسجيل', 'لم تندمج بالعظم', 'التهاب حول الزرعة', 'كسر الزرعة أو أحد مكوّناتها', 'وضعية لا تصلح للتعويض', 'ألم أو خدر مستمر', 'طلب المريض', 'سبب آخر'], [kind(p), ch])
    dialog(p, 'cancel'); p.wait_for_timeout(600)
    ok('cancelling at the reason changes nothing', not p.query_selector('.sy-dialog') and chart_rows(db) == rows0 and len(db.writes) == w0 and crown_view(p, 36)['cell'], [chart_rows(db) == rows0, db.writes[w0:]])
    # ② التاريخ: الافتراضي اليوم وحدُّه الأدنى تاريخُ الزرع — والمستقبلُ وما قبل الزرع يُرفضان بلا تغيير
    def to_date(val):
        p.evaluate("void removeImplant(36)"); p.wait_for_timeout(500); dialog(p, 'ok'); p.wait_for_timeout(500); dialog(p, pick='التهاب حول الزرعة'); p.wait_for_timeout(500)
        info = p.evaluate("(function(){var i=document.querySelector('.sy-dialog .sy-dialog-input'); return i ? {type:i.type, df:i.classList.contains('sy-df-in'), value:i.value, min:i.getAttribute('min')} : null;})()")
        if val is not None: p.evaluate("(v)=>{document.querySelector('.sy-dialog .sy-dialog-input').value=v;}", val)
        dialog(p, 'ok'); p.wait_for_timeout(900)
        return info
    info = to_date(D(-1))
    ok('the date step defaults to today and starts at the placement date', info and (info['type'] == 'date' or info['df']) and info['value'] == today and info['min'] == D(200), info)
    ok('a future removal date is refused, nothing changed', any('تاريخ الإزالة غير صالح' in t for t in toasts(p)) and chart_rows(db) == rows0 and len(db.writes) == w0 and not p.query_selector('.sy-dialog'), toasts(p)[-2:])
    p.evaluate("window.__toasts=[]"); to_date(D(300))
    ok('a date before the placement is refused, nothing changed', any('تاريخ الإزالة غير صالح' in t for t in toasts(p)) and chart_rows(db) == rows0 and len(db.writes) == w0, toasts(p)[-2:])
    # ③ إزالةٌ بسببها: المخطط · سجلُّ الزرعة · الجلساتُ المنجزة تبقى بلا سؤال · المخطّطةُ يُسأل عنها
    p.evaluate("window.__toasts=[]"); to_date(D(5))
    asked = dlg(p)
    ok('after the removal only the planned item is asked about', 'جلستها المخطّطة' in asked, asked[:200])
    dialog(p, 'cancel'); p.wait_for_timeout(900)
    lg = db.t['implant_log'][0]; lw = logw(db)
    ok('no question about the completed sessions: a recorded removal keeps them', not p.query_selector('.sy-dialog') and len(db.t['ledger_sessions']) == 3, dlg(p)[:200])
    ok('the chart: the tooth is back to extracted', ('36', 'WHOLE', 'extracted', 'completed') in chart_rows(db) and not [r for r in db.t['teeth_status'] if r['tooth_num'] == '36' and r['treatment_key'] == 'implant'], chart_rows(db))
    ok('the implant record is stamped: date, reason, this patient\'s row only', lg.get('removed_at') == D(5) and lg.get('removal_reason') == 'periimplantitis' and lg.get('removal_note') is None and lg.get('brand') == 'Straumann BLT'
       and len(lw) == 1 and lw[0][1] == 'PATCH' and lw[0][3].get('patient_id') == 'eq.P1' and 'L36' in lw[0][3].get('id', ''), [lg, lw])
    ok('the toast says the reason was saved', any('تمت إزالة الزراعة' in t and 'حُفظ السبب: التهاب حول الزرعة' in t for t in toasts(p)), toasts(p)[-2:])
    ok('the tab stays for a patient whose implants are otherwise all gone? — it shows', p.evaluate("getComputedStyle(document.getElementById('tabBtnImplant')).display !== 'none'"))
    p.click('#tabBtnImplant'); p.wait_for_timeout(500); c = card(p, 36)
    ok('the file lists the site under «removed»: the reason, late failure (its crown was completed before), the removal on the timeline, no follow-up button',
       c and c['gone'] == '1' and c['sec'] == 'removed' and 'أُزيلت' in c['chip'] and c['rm'] and c['rm']['why'] == 'periimplantitis' and c['rm']['loaded'] == '1' and 'التهاب حول الزرعة' in c['rm']['text']
       and 'فشل متأخر' in c['rm']['text'] and 'Straumann BLT' in c['rm']['text'] and 'إزالة الزرعة' in c['ev'] and c['acts'] == 'svc,tooth' and c['miles'] == '' and c['spec'] == '', c)
    line = p.evaluate("(function(){var l=document.querySelector('#implantsCardList .implant-removed-line'); return l ? l.textContent : '';})()")
    ok('the «الزرعات» card marks the record as removed with its reason', 'أُزيلت' in line and 'التهاب حول الزرعة' in line, line)
    p.evaluate("void openImplantLog('36')"); p.wait_for_timeout(500)
    ok('the record window marks it too', p.evaluate("(function(){var l=document.querySelector('#implantLogList .implant-removed-line'); return l ? l.getAttribute('data-il-removed') : '';})()") == 'periimplantitis')
    p.evaluate("closeModal('implantModal')"); p.wait_for_timeout(200)
    # الدعامةُ المخطّطة الباقية لا تُنجز على موقعٍ بلا زرعة
    p.evaluate("window.__toasts=[]"); p.evaluate("void completeSessionFromProfile('A36')"); p.wait_for_timeout(700)
    ok('the planned abutment left in the plan cannot be completed on a site with no implant', any('ليس مزروعاً — الدعامة تُنجز على سنٍّ مزروع' in t for t in toasts(p)) and [x for x in db.t['ledger_sessions'] if x['id'] == 'A36'][0]['status'] == 'planned', toasts(p)[-2:])
    drain(p)
    # ④ «سبب آخر» بملاحظته على زرعةٍ بلا سجل ولا جلسة ⇒ صفٌّ جديد؛ النصُّ الحرّ يُهرَّب
    p.evaluate("window.__toasts=[]"); p.evaluate("void removeImplant(24)"); p.wait_for_timeout(500); dialog(p, 'ok'); p.wait_for_timeout(500); dialog(p, pick='سبب آخر'); p.wait_for_timeout(500)
    ok('«another reason»: the date step first', kind(p) == 'prompt' and p.evaluate("(function(){var i=document.querySelector('.sy-dialog .sy-dialog-input'); return i.type === 'date' || i.classList.contains('sy-df-in');})()"))
    dialog(p, 'ok'); p.wait_for_timeout(500)
    ok('… then a short note', kind(p) == 'prompt' and 'اكتب السبب باختصار' in dlg(p) and p.evaluate("document.querySelector('.sy-dialog .sy-dialog-input').getAttribute('maxlength')") == '200', dlg(p)[:120])
    p.evaluate("document.querySelector('.sy-dialog .sy-dialog-input').value='<b>حركة</b>  زائدة'"); dialog(p, 'ok'); p.wait_for_timeout(900); drain(p)
    r24 = [r for r in db.t['implant_log'] if r['tooth_num'] == '24']
    ok('a site with no record gets a new one: reason «other», the note (spaces folded), today, no placement date', len(r24) == 1 and r24[0].get('removal_reason') == 'other' and r24[0].get('removal_note') == '<b>حركة</b> زائدة'
       and r24[0].get('removed_at') == today and r24[0].get('placed_at') is None and r24[0].get('patient_id') == 'P1' and r24[0].get('owner_id') == UID, r24)
    p.wait_for_timeout(300); c = card(p, 24)
    ok('the file shows it as an early failure with the note as text, not markup', c and c['gone'] == '1' and c['rm'] and c['rm']['why'] == 'other' and c['rm']['loaded'] == '0' and 'فشل مبكر' in c['rm']['text']
       and '<b>حركة</b>' in c['rm']['text'] and not c['rm']['b'], c)
    ok('removal: no page errors', not errs, errs)
    ctx.close(); CTXS.remove(ctx)

    # ⑤ «تصحيح تسجيل»: المسارُ القديم — لا شيءَ بسجل الزرعة، والموقعُ «قيد التحضير» بخدماته لا «أُزيلت»
    db = rdb(); ctx, p, errs = open_card(b, db)
    p.evaluate("void removeImplant(36)"); p.wait_for_timeout(500); dialog(p, 'ok'); p.wait_for_timeout(500); dialog(p, pick='تصحيح تسجيل'); p.wait_for_timeout(900)
    seen = []
    k = 0
    while p.query_selector('.sy-dialog') and k < 4: seen.append(dlg(p)); dialog(p, 'cancel'); p.wait_for_timeout(500); k += 1
    ok('a correction records nothing in the implant record and keeps the old questions', not logw(db) and db.t['implant_log'][0].get('removed_at') is None and ('36', 'WHOLE', 'extracted', 'completed') in chart_rows(db)
       and any('جلستها المخطّطة' in x for x in seen) and len(seen) >= 2, [logw(db), [x[:60] for x in seen]])
    p.click('#tabBtnImplant'); p.wait_for_timeout(500); c = card(p, 36)
    ok('… and the site is «in preparation», not «removed»', c and c['prep'] == '1' and c['gone'] is None and c['rm'] is None and c['sec'] == 'sites', c)
    # ⑥ زرعةٌ مخطّطة: لا سؤالَ عن سبب
    p.evaluate("void removeImplant(26)"); p.wait_for_timeout(500); dialog(p, 'ok'); p.wait_for_timeout(900)
    ok('a planned implant is removed with no reason window and no record', kind(p) != 'choose' and not logw(db) and not [r for r in db.t['teeth_status'] if r['tooth_num'] == '26' and r['treatment_key'] == 'implant'], [kind(p), dlg(p)[:80]])
    drain(p)
    ok('correction: no page errors', not errs, errs)
    ctx.close(); CTXS.remove(ctx)

    # ⑦ زرعةٌ سُجّلت من جديد «موجودة مسبقاً» بعد إزالةٍ مسجَّلة: لا ترث تاجَ المُزالة ولا جلستَها — هاتف داكن إنجليزي
    def again():
        db = mk_db(); db.t['teeth_status'] = [ts(36, 'implant', 'existing_other'), ts(46, 'extracted', 'completed')]
        S(db, 'I36', 'زراعة', 'implant', 200, tooth=36); S(db, 'C36', 'تاج على زرعة', 'implant-crown', 30, site=36)
        db.t['implant_log'] = [LOG('L36', 36, removed_at=D(5), removal_reason='periimplantitis', loaded_at=D(30))]
        return db
    db = again(); ctx, p, errs = open_card(b, db); p.wait_for_timeout(600)
    v = crown_view(p, 36)
    ok('the removed implant\'s crown is not drawn as the new implant\'s crown', v and v['old'] and not v['crown'], v)
    p.click('#tabBtnImplant'); p.wait_for_timeout(500); c = card(p, 36)
    ok('the file: the new implant is «pre-existing» with no data of the old one, which is listed inside its card as removed', c and c['stage'] == 'existing' and c['sec'] == 'implants' and 'غير مسجّلة بعد' in c['spec']
       and c['rm'] and c['rm']['why'] == 'periimplantitis' and c['rm']['loaded'] == '1' and 'crown:0' in c['miles'], c)
    ctx.close(); CTXS.remove(ctx)
    db = again(); ctx, p, errs = open_card(b, db, 390, 844, 'dark', 'en'); p.wait_for_timeout(600)
    p.evaluate("document.getElementById('tabBtnImplant').click()"); p.wait_for_timeout(600)
    txt = p.evaluate("(function(){var r=document.querySelector('#imfBody .imf-removed'); return r ? r.innerText : '';})()")
    fit = p.evaluate("(function(){var c=document.querySelector('#imfBody .imf-card'); var r=c.getBoundingClientRect(); return {w:document.documentElement.scrollWidth, vw:innerWidth, inside:r.left>=0 && r.right<=innerWidth+1, miles:Array.from(c.querySelectorAll('.imf-mile-name')).map(function(x){return x.innerText.trim();}).join('|')};})()")
    ok('phone, dark, English: the removal line reads in English and the card fits the screen', 'Implant removed' in txt and 'Peri-implantitis' in txt and 'Late failure (after loading)' in txt and 'Placed' in txt
       and not any('\u0600' <= ch <= '\u06ff' for ch in txt) and fit['w'] <= fit['vw'] + 1 and fit['inside'] and fit['miles'] == 'Extraction|Graft|Placed|Uncovered|Abutment|Crown', [txt, fit])
    if SHOTS: p.screenshot(path=os.path.join(SHOTS, 'j3_file_phone_en.png'), full_page=True)
    p.evaluate("void removeImplant(36)"); p.wait_for_timeout(500); dialog(p, 'ok'); p.wait_for_timeout(600)
    ch = p.evaluate("Array.from(document.querySelectorAll('.sy-dialog .sy-dialog-choice')).map(function(x){return x.innerText.replace(/\\n/g,' / ');})")
    ok('the reason window in English', ch and ch[0].startswith('Recording correction') and 'Peri-implantitis' in ch and 'Did not integrate with the bone' in ch and not any('\u0600' <= c2 <= '\u06ff' for c2 in ' '.join(ch))
       and 'Why the implant is removed — tooth 36' in dlg(p), [dlg(p)[:160], ch[-1:]])
    if SHOTS: p.screenshot(path=os.path.join(SHOTS, 'j3_reason_phone_en.png'))
    dialog(p, 'cancel'); p.wait_for_timeout(300)
    ok('english: no page errors', not errs, errs)

def sc_j4a(b):
    """ج4-أ (M285): سجلُّ الزرعة الموسّع (العزم · ISQ · العظم · التوقيت · المراحل) بتعديل السجل · لوتُ مادة خدمة الموقع"""
    import datetime
    D = lambda days: (datetime.date.today() - datetime.timedelta(days=days)).isoformat()
    def S(db, sid, typ, key, days, tooth=None, site=None):
        db.t['ledger_sessions'].append({'id': sid, 'doctor_id': UID, 'patient_id': 'P1', 'appointment_id': None, 'type': typ, 'description': ('موقع الزرعة %s' % site) if site else typ,
            'cost': 100, 'currency': 'USD', 'date': D(days), 'status': 'completed', 'tooth_num': (str(tooth) if tooth else None), 'surface': ('WHOLE' if tooth else None), 'quadrant': None,
            'arch': ((('U' if str(site)[0] in '12' else 'L')) if site else None), 'provider_id': 'D0', 'notes': None, 'treatment_key': key, 'parent_id': None, 'plan_option': None, 'plan_also': None,
            'implant_site': (str(site) if site else None), 'implant_mat': None, 'implant_lot': None, 'followup_state': None, 'followup_reason': None, 'created_at': D(days) + 'T09:00:00+00:00'})
    def jdb():
        db = mk_db(); S(db, 'I36', 'زراعة', 'implant', 120, tooth=36)
        db.t['implant_log'] = [{'id': 'L46', 'owner_id': UID, 'patient_id': 'P2', 'tooth_num': '36', 'brand': 'OTHER PATIENT', 'ref_no': None, 'lot_no': None, 'diameter': None, 'length': None,
                                'placed_at': None, 'loaded_at': None, 'notes': None, 'removed_at': None, 'removal_reason': None, 'removal_note': None, 'created_at': D(300) + 'T10:00:00Z'}]
        return db
    logw = lambda db: [w for w in db.writes if w[0] == 'implant_log' and w[1] in ('POST', 'PATCH', 'DELETE')]
    mine = lambda db: [r for r in db.t['implant_log'] if r.get('patient_id') == 'P1']
    form = lambda p: p.evaluate("""(function(){var o={}; ['ilBrand','ilLot','ilPlaced','ilTorque','ilIsqPlace','ilIsqUncover','ilBone','ilTiming','ilStage','ilNotes'].forEach(function(i){o[i]=document.getElementById(i).value;});
      o.title=document.getElementById('ilFormTitle').textContent; o.btn=document.getElementById('ilSaveBtn').textContent; o.cancel=!document.getElementById('ilCancelEdit').hidden;
      o.rows=Array.from(document.querySelectorAll('#implantLogList [data-il-row]')).map(function(r){return {id:r.getAttribute('data-il-row'), ed:r.classList.contains('editing'), surg:(r.querySelector('.implant-surg-line')||{}).textContent||''};}); return o;})()""")
    def fill(p, **kv):
        for k, v in kv.items():
            if k in ('ilBone', 'ilTiming', 'ilStage'): p.select_option('#' + k, v)
            else: p.fill('#' + k, v)
    save = lambda p: (p.evaluate("void saveImplantLog()"), p.wait_for_timeout(900))

    # ═══ أ) السجلُّ الموسّع ═══
    db = jdb(); ctx, p, errs = open_card(b, db)
    p.evaluate("void openImplantLog('36')"); p.wait_for_selector('#implantModal.open', timeout=8000); p.wait_for_timeout(400)
    f0 = form(p)
    ok('the record window opens in «add» mode with the surgery fields empty and the placement date suggested from the implant session',
       f0['title'] == 'إضافة سجل جديد' and f0['btn'] == 'حفظ السجل' and not f0['cancel'] and f0['ilPlaced'] == D(120) and f0['ilTorque'] == '' and f0['ilBone'] == '' and f0['rows'] == [], f0)
    opts = p.evaluate("['ilBone','ilTiming','ilStage'].map(function(i){return Array.from(document.getElementById(i).options).map(function(o){return o.value;}).join(',');})")
    ok('the three lists are the closed lists of the database', opts == [',D1,D2,D3,D4', ',immediate,early,delayed', ',one,two'], opts)
    # خارج المدى ⇒ لا كتابة
    fill(p, ilBrand='Straumann BLT', ilTorque='200'); save(p)
    ok('a torque above 150 is refused with its message, nothing written', not logw(db) and any('العزم بين 1 و150' in t for t in toasts(p)), toasts(p)[-2:])
    fill(p, ilTorque='35', ilIsqPlace='72.5'); save(p)
    ok('a fractional ISQ is refused, nothing written', not logw(db) and any('ISQ رقم صحيح بين 1 و100' in t for t in toasts(p)), toasts(p)[-2:])
    fill(p, ilIsqPlace='0'); save(p)
    ok('an ISQ of zero is refused, nothing written', not logw(db))
    # حفظٌ كامل
    fill(p, ilIsqPlace='72', ilBone='D2', ilTiming='immediate', ilStage='two', ilLot='KX9'); save(p)
    rows = mine(db); r = rows[0] if rows else {}
    ok('the record saves with its surgery details', len(rows) == 1 and r.get('brand') == 'Straumann BLT' and r.get('torque_ncm') == 35 and r.get('isq_place') == 72 and r.get('isq_uncover') is None
       and r.get('bone_type') == 'D2' and r.get('timing') == 'immediate' and r.get('stage_mode') == 'two' and r.get('tooth_num') == '36' and r.get('lot_no') == 'KX9' and logw(db)[-1][1] == 'POST', [r, logw(db)[-1:]])
    f1 = form(p)
    ok('after saving the form is empty again and the record lists its surgery line', f1['ilTorque'] == '' and f1['ilBone'] == '' and f1['ilBrand'] == '' and len(f1['rows']) == 1
       and 'العزم 35 Ncm' in f1['rows'][0]['surg'] and 'ISQ عند الوضع 72' in f1['rows'][0]['surg'] and 'عظم D2' in f1['rows'][0]['surg'] and 'زرع فوري' in f1['rows'][0]['surg'] and 'مرحلتان' in f1['rows'][0]['surg']
       and 'عند الكشف' not in f1['rows'][0]['surg'], f1)
    ok('the other patient\'s record is not listed', all(x['id'] != 'L46' for x in f1['rows']))
    rid = r.get('id')
    # تعديل: ISQ عند الكشف لاحقاً
    p.evaluate("(i)=>{editImplantLog(i)}", rid); p.wait_for_timeout(400); f2 = form(p)
    ok('«edit» loads the record into the form and marks its row', f2['title'] == 'تعديل السجل' and f2['btn'] == 'حفظ التعديل' and f2['cancel'] and f2['ilBrand'] == 'Straumann BLT' and f2['ilTorque'] == '35'
       and f2['ilIsqPlace'] == '72' and f2['ilBone'] == 'D2' and f2['ilTiming'] == 'immediate' and f2['ilStage'] == 'two' and f2['ilLot'] == 'KX9' and f2['rows'][0]['ed'], f2)
    n0 = len(logw(db)); fill(p, ilIsqUncover='78', ilStage=''); save(p)
    lw = logw(db)[n0:]; r = mine(db)[0]
    ok('saving an edit updates that row only — scoped to its id, the owner and the patient — and adds none', len(mine(db)) == 1 and len(lw) == 1 and lw[0][1] == 'PATCH' and lw[0][3].get('id') == 'eq.' + rid
       and lw[0][3].get('patient_id') == 'eq.P1' and lw[0][3].get('owner_id') == 'eq.' + UID and r.get('isq_uncover') == 78 and r.get('isq_place') == 72 and r.get('stage_mode') is None and r.get('brand') == 'Straumann BLT'
       and r.get('tooth_num') == '36' and [x for x in db.t['implant_log'] if x['id'] == 'L46'][0].get('isq_uncover') is None, [lw, r])
    f3 = form(p)
    ok('the window returns to «add» mode and the line shows both ISQ values (the cleared stage is gone)', f3['title'] == 'إضافة سجل جديد' and not f3['cancel'] and f3['ilBrand'] == ''
       and 'ISQ عند الكشف 78' in f3['rows'][0]['surg'] and 'مرحلتان' not in f3['rows'][0]['surg'] and any('حُفظ التعديل' in t for t in toasts(p)), f3)
    # إلغاءُ التعديل
    p.evaluate("(i)=>{editImplantLog(i)}", rid); p.wait_for_timeout(300); fill(p, ilTorque='99'); n0 = len(logw(db))
    p.click('#ilCancelEdit'); p.wait_for_timeout(300); f4 = form(p)
    ok('«cancel editing» discards the change and empties the form', len(logw(db)) == n0 and f4['title'] == 'إضافة سجل جديد' and f4['ilTorque'] == '' and f4['ilBrand'] == '' and not f4['rows'][0]['ed'] and f4['ilPlaced'] == D(120), f4)
    # سجلٌّ ببيانات الجراحة وحدها يُحفظ
    fill(p, ilPlaced='', ilBone='D4'); n0 = len(mine(db)); save(p)
    ok('a record holding only a surgery detail saves', len(mine(db)) == n0 + 1 and any(x.get('bone_type') == 'D4' and x.get('brand') is None for x in mine(db)), mine(db))
    # حذفُ السجل وهو قيد التعديل يعيد وضعَ الإضافة
    d4 = [x for x in mine(db) if x.get('bone_type') == 'D4'][0]['id']
    p.evaluate("(i)=>{editImplantLog(i)}", d4); p.wait_for_timeout(300)
    p.evaluate("(i)=>{deleteImplantLog(i)}", d4); p.wait_for_timeout(400); dialog(p, 'ok'); p.wait_for_timeout(900)
    f5 = form(p)
    ok('deleting the record being edited returns the form to «add» mode', len(mine(db)) == 1 and f5['title'] == 'إضافة سجل جديد' and f5['ilBone'] == '', f5)
    # نافذةٌ أُغلقت بوضع التعديل تُفتح من جديد بوضع الإضافة
    p.evaluate("(i)=>{editImplantLog(i)}", rid); p.wait_for_timeout(300); p.evaluate("closeModal('implantModal')"); p.wait_for_timeout(200)
    p.evaluate("void openImplantLog('36')"); p.wait_for_selector('#implantModal.open'); p.wait_for_timeout(400); f6 = form(p)
    ok('a window closed in edit mode reopens in «add» mode with an empty form', f6['title'] == 'إضافة سجل جديد' and not f6['cancel'] and f6['ilTorque'] == '' and f6['ilBrand'] == '' and not f6['rows'][0]['ed'], f6)
    p.evaluate("closeModal('implantModal')"); p.wait_for_timeout(200)
    card_line = p.evaluate("(function(){var l=document.querySelector('#implantsCardList .implant-surg-line'); return l ? l.textContent : '';})()")
    ok('the «الزرعات» card shows the surgery line', 'العزم 35 Ncm' in card_line and 'ISQ عند الكشف 78' in card_line, card_line)
    p.click('#tabBtnImplant'); p.wait_for_timeout(500)
    spec = p.evaluate("""(function(){var c=document.querySelector('#imfBody .imf-card[data-imf-tooth="36"] .imf-spec'); return c ? c.innerText : '';})()""")
    ok('the implant file shows the implant data with its surgery line', 'Straumann BLT' in spec and 'العزم 35 Ncm' in spec and 'عظم D2' in spec and 'زرع فوري' in spec, spec)
    # التعديلُ من نافذة السجل ينعكس على ملف الزرع المفتوح
    p.evaluate("void openImplantLog('36')"); p.wait_for_selector('#implantModal.open'); p.wait_for_timeout(300)
    p.evaluate("(i)=>{editImplantLog(i)}", rid); p.wait_for_timeout(300); fill(p, ilTorque='45'); save(p); p.evaluate("closeModal('implantModal')"); p.wait_for_timeout(300)
    spec = p.evaluate("""(function(){var c=document.querySelector('#imfBody .imf-card[data-imf-tooth="36"] .imf-spec'); return c ? c.innerText : '';})()""")
    ok('an edit shows in the open implant file at once', 'العزم 45 Ncm' in spec, spec)
    ok('record: no page errors', not errs, errs)

    # ═══ ب) لوتُ مادة الخدمة ═══
    open_tooth(p, 36); pick_tx(p, 'طعم عظمي (موقع زرعة)'); p.wait_for_timeout(350)
    lb = p.evaluate("(function(){var i=document.getElementById('isvLot'), m=document.getElementById('isvMatBox'), l=document.getElementById('isvLotBox'); return i ? {max:i.getAttribute('maxlength'), after: !!(m && l && m.nextElementSibling === l)} : null;})()")
    ok('a graft on the site offers «Lot #» right under its type', lb and lb['max'] == '60' and lb['after'], lb)
    p.select_option('#isvMat', 'xenograft'); p.fill('#isvLot', '  BG   2291  '); p.evaluate("pickStatus('completed')"); p.fill('#toothCost', '50'); p.click('#toothFoot button[onclick="saveToothTreatment()"]'); p.wait_for_timeout(900)
    k = 0
    while p.query_selector('.sy-dialog') and k < 3: dialog(p, 'ok'); p.wait_for_timeout(400); k += 1
    g = [x for x in db.t['ledger_sessions'] if x.get('treatment_key') == 'implant-bone-graft']
    ok('the lot is saved on the site session, spaces folded', len(g) == 1 and g[0].get('implant_lot') == 'BG 2291' and g[0].get('implant_mat') == 'xenograft' and g[0].get('implant_site') == '36', g)
    chips = p.evaluate("Array.from(document.querySelectorAll('.sess-chip')).map(function(x){return x.textContent.trim();})")
    ok('the session row shows the lot', 'Lot: BG 2291' in chips, chips)
    ev = p.evaluate("""(function(){var c=document.querySelector('#imfBody .imf-card[data-imf-tooth="36"] .imf-events'); return c ? c.innerText : '';})()""")
    ok('the implant file timeline shows the lot beside the graft type', 'Lot: BG 2291' in ev and 'طعم حيواني' in ev, ev)
    open_tooth(p, 36); pick_tx(p, 'تاج على زرعة'); p.wait_for_timeout(350)
    ok('the crown (lab work) has no lot field', p.evaluate("!document.getElementById('isvLot')"))
    p.evaluate("pickStatus('planned')"); p.fill('#toothCost', '300'); p.click('#toothFoot button[onclick="saveToothTreatment()"]'); p.wait_for_timeout(900)
    k = 0
    while p.query_selector('.sy-dialog') and k < 3: dialog(p, 'ok'); p.wait_for_timeout(400); k += 1
    cr = [x for x in db.t['ledger_sessions'] if x.get('treatment_key') == 'implant-crown']
    ok('… and saves with none', len(cr) == 1 and not cr[0].get('implant_lot'), cr)
    open_tooth(p, 36); pick_tx(p, 'طعم لثوي (موقع زرعة)'); p.wait_for_timeout(350)
    ok('a service with no type list (soft-tissue graft) still offers the lot, and no type field', p.evaluate("!!document.getElementById('isvLot') && !document.getElementById('isvMat')"))
    p.evaluate("pickStatus('completed')"); p.fill('#toothCost', '80'); p.click('#toothFoot button[onclick="saveToothTreatment()"]'); p.wait_for_timeout(900)
    k = 0
    while p.query_selector('.sy-dialog') and k < 3: dialog(p, 'ok'); p.wait_for_timeout(400); k += 1
    sn = [x for x in db.t['ledger_sessions'] if x.get('treatment_key') == 'implant-soft-graft']
    ok('a service saved with the lot left empty carries none', len(sn) == 1 and 'implant_lot' not in [w for w in db.writes if w[0] == 'ledger_sessions' and w[1] == 'POST'][-1][2], sn)
    # «حفاظ السنخ» على سنٍّ مفقود: اللوت على جلسة السن
    open_tooth(p, 46); pick_tx(p, 'طعم عظمي (حفاظ سنخ)'); p.wait_for_timeout(350)
    ok('the socket graft offers the lot too', p.evaluate("!!document.getElementById('isvLot') && !!document.getElementById('isvMat')"))
    p.fill('#isvLot', 'SG-7'); p.evaluate("pickStatus('completed')"); p.fill('#toothCost', '60'); p.click('#toothFoot button[onclick="saveToothTreatment()"]'); p.wait_for_timeout(900)
    k = 0
    while p.query_selector('.sy-dialog') and k < 3: dialog(p, 'ok'); p.wait_for_timeout(400); k += 1
    sg = [x for x in db.t['ledger_sessions'] if x.get('treatment_key') == 'socket-graft']
    ok('… saved on the tooth session', len(sg) == 1 and sg[0].get('implant_lot') == 'SG-7' and sg[0].get('tooth_num') == '46' and not sg[0].get('implant_site'), sg)
    open_tooth(p, 11); pk = pick_tx(p, 'حشوة كومبوزت') or pick_tx(p, 'أشعة'); p.wait_for_timeout(300)
    ok('another treatment has no lot field', pk and p.evaluate("!document.getElementById('isvLotBox')"))
    close_tooth(p)
    ok('lot: no page errors', not errs, errs)
    ctx.close(); CTXS.remove(ctx)

    # ═══ ج) هاتف داكن إنجليزي ═══
    db = jdb(); db.t['implant_log'].append({'id': 'L36', 'owner_id': UID, 'patient_id': 'P1', 'tooth_num': '36', 'brand': 'Straumann BLT', 'ref_no': None, 'lot_no': 'KX9', 'diameter': 4.1, 'length': 10,
        'placed_at': D(120), 'loaded_at': None, 'notes': None, 'removed_at': None, 'removal_reason': None, 'removal_note': None, 'torque_ncm': 35, 'isq_place': 72, 'isq_uncover': 78, 'bone_type': 'D2',
        'timing': 'early', 'stage_mode': 'one', 'created_at': D(120) + 'T10:00:00Z'})
    ctx, p, errs = open_card(b, db, 390, 844, 'dark', 'en')
    p.evaluate("void openImplantLog('36')"); p.wait_for_selector('#implantModal.open', timeout=8000); p.wait_for_timeout(600)
    en = p.evaluate("""(function(){var box=document.querySelector('#implantModal .modal-box'), s=document.getElementById('ilSurg'), r=s.getBoundingClientRect(), bx=box.getBoundingClientRect();
      var ins=Array.from(s.querySelectorAll('input,select')).every(function(e){var q=e.getBoundingClientRect(); return q.left>=bx.left-1 && q.right<=bx.right+1 && q.width>=60;});
      return {text:s.innerText, line:(document.querySelector('#implantLogList .implant-surg-line')||{}).innerText||'', btns:Array.from(document.querySelectorAll('#implantLogList .sy-act')).map(function(b){return b.innerText.trim();}),
        fit:r.left>=bx.left-1 && r.right<=bx.right+1, ins:ins, w:document.documentElement.scrollWidth, vw:innerWidth};})()""")
    ar = lambda t: any('\u0600' <= ch <= '\u06ff' for ch in t)
    ok('phone, dark, English: the surgery section reads in English and its fields fit the window', 'Surgery details' in en['text'] and 'Torque (Ncm)' in en['text'] and 'ISQ at placement' in en['text'] and 'Bone type' in en['text']
       and 'Placement timing' in en['text'] and not ar(en['text']) and en['fit'] and en['ins'] and en['w'] <= en['vw'] + 1, en)
    ok('the record line and its buttons in English', 'Torque 35 Ncm' in en['line'] and 'ISQ at placement 72' in en['line'] and 'ISQ at uncovering 78' in en['line'] and 'Bone D2' in en['line'] and 'Early placement' in en['line']
       and 'One-stage' in en['line'] and not ar(en['line']) and len(en['btns']) == 2 and not ar(' '.join(en['btns'])), en)
    if SHOTS: p.screenshot(path=os.path.join(SHOTS, 'j4a_record_phone_en.png'))
    p.evaluate("editImplantLog('L36')"); p.wait_for_timeout(400)
    hd = p.evaluate("({t:document.getElementById('ilFormTitle').innerText, b:document.getElementById('ilSaveBtn').innerText, c:document.getElementById('ilCancelEdit').innerText})")
    ok('edit mode in English', hd['t'] == 'Edit the record' and hd['b'] == 'Save changes' and hd['c'] == 'Cancel editing', hd)
    ok('english: no page errors', not errs, errs)

def sc_j4b(b):
    """ج4-ب: بطاقةُ الزرعة للمريض — الزرّان يظهران مع زرعةٍ موضوعة · المطبوعُ (printRoot) بحقوله ومواده بلا بيانات سريرية · النسخ · هاتف إنجليزي"""
    import datetime
    D = lambda days: (datetime.date.today() - datetime.timedelta(days=days)).isoformat()
    def S(db, sid, typ, key, days, tooth=None, site=None, st='completed', mat=None, lot=None):
        db.t['ledger_sessions'].append({'id': sid, 'doctor_id': UID, 'patient_id': 'P1', 'appointment_id': None, 'type': typ, 'description': ('موقع الزرعة %s' % site) if site else typ,
            'cost': 100, 'currency': 'USD', 'date': D(days), 'status': st, 'tooth_num': (str(tooth) if tooth else None), 'surface': ('WHOLE' if tooth else None), 'quadrant': None,
            'arch': ((('U' if str(site)[0] in '12' else 'L')) if site else None), 'provider_id': 'D0', 'notes': None, 'treatment_key': key, 'parent_id': None, 'plan_option': None, 'plan_also': None,
            'implant_site': (str(site) if site else None), 'implant_mat': mat, 'implant_lot': lot, 'followup_state': None, 'followup_reason': None, 'created_at': D(days) + 'T09:00:00+00:00'})
    def pdb(placed=True):
        db = mk_db()
        if not placed:
            # زرعةٌ مخطّطة وحدها (المثالُ الأساسي يحمل 36 منجزة)
            db.t['teeth_status'] = [r for r in db.t['teeth_status'] if not (r['tooth_num'] == '36' and r['treatment_key'] == 'implant')]
            db.t['implant_log'] = []; return db
        S(db, 'I36', 'زراعة', 'implant', 200, tooth=36); S(db, 'G36', 'طعم عظمي (موقع زرعة)', 'implant-bone-graft', 200, site=36, mat='xenograft', lot='BG-<b>1</b>')
        S(db, 'A36', 'دعامة على زرعة', 'implant-abutment', 40, site=36, mat='abut_custom', lot='AB-7'); S(db, 'C36', 'تاج على زرعة', 'implant-crown', 20, site=36)
        S(db, 'M36', 'غشاء (موقع زرعة)', 'implant-membrane', 5, site=36, st='planned')
        db.t['implant_log'] = [{'id': 'L36', 'owner_id': UID, 'patient_id': 'P1', 'tooth_num': '36', 'brand': 'Straumann <i>BLT</i>', 'ref_no': '021.5310', 'lot_no': 'KX9', 'diameter': 4.1, 'length': 10,
            'placed_at': D(200), 'loaded_at': None, 'notes': None, 'removed_at': None, 'removal_reason': None, 'removal_note': None, 'torque_ncm': 35, 'isq_place': 72, 'isq_uncover': 78, 'bone_type': 'D2',
            'timing': 'early', 'stage_mode': 'one', 'created_at': D(200) + 'T10:00:00Z'}]
        return db
    shown = lambda p: p.evaluate("(function(){var a=document.getElementById('imfCardActs'); return !!a && !a.hidden && getComputedStyle(a).display !== 'none';})()")
    # ① زرعةٌ مخطّطة وحدها: لا زرّ
    db = pdb(placed=False); ctx, p, errs = open_card(b, db); p.click('#tabBtnImplant'); p.wait_for_timeout(400)
    ok('only a planned implant: the card buttons stay hidden', not shown(p))
    ok('… and calling the print reports it, prints nothing', (p.evaluate("(function(){window.__printed=0; window.print=function(){window.__printed++;}; imfPrintCard(); return window.__printed;})()") == 0) and any('لا زرعة موضوعة' in t for t in toasts(p)), toasts(p)[-2:])
    ctx.close(); CTXS.remove(ctx)
    # ② زرعةٌ موضوعة
    db = pdb(); ctx, p, errs = open_card(b, db); p.click('#tabBtnImplant'); p.wait_for_timeout(500)
    ok('a placed implant: the two card buttons show in the implant tab header', shown(p) and p.evaluate("document.querySelectorAll('#imfCardActs .sy-act').length") == 2)
    w0 = len(db.writes)
    card = p.evaluate("""(function(){window.__printed=0; window.print=function(){window.__printed++;}; imfPrintCard();
      var r=document.getElementById('printRoot'), c=r.querySelector('[data-imf-pass-tooth="36"]');
      return {printed:window.__printed, printing:document.body.classList.contains('printing'), cards:r.querySelectorAll('[data-imf-pass-tooth]').length, text:r.innerText, html:r.innerHTML,
        abut:c?((c.querySelector('[data-imf-pass-abut]')||{}).innerText||''):'', mats:c?Array.from(c.querySelectorAll('[data-imf-pass-mat]')).map(function(x){return x.innerText;}):[],
        bold:!!r.querySelector('.imfp b i, .imfp-v i, .imfp-line b b')};})()""")
    ok('printing builds the card in the print area and prints once', card['printed'] == 1 and card['printing'] and card['cards'] == 1, card['printed'])
    ok('the card: clinic, patient, tooth with side, system, size, Ref, Lot, placement and crown dates, dentist',
       'عيادة النور' in card['text'] and 'سامر خليل' in card['text'] and 'السن 36' in card['text'] and 'سفلي يسار' in card['text'] and 'Straumann <i>BLT</i>' in card['text']
       and '⌀4.1×10 mm' in card['text'] and '021.5310' in card['text'] and 'KX9' in card['text'] and 'د. أيهم' in card['text'], card['text'][:500])
    ok('the abutment with its type and lot, the graft with its type and lot (escaped) — the planned membrane is not on it',
       'دعامة مخصّصة' in card['abut'] and 'AB-7' in card['abut'] and len(card['mats']) == 1 and 'طعم حيواني' in card['mats'][0] and 'BG-<b>1</b>' in card['mats'][0] and 'غشاء' not in ' '.join(card['mats']), [card['abut'], card['mats']])
    ok('free text is printed as text, not markup', '<i>BLT</i>' not in card['html'] and '&lt;i&gt;BLT&lt;/i&gt;' in card['html'] and '&lt;b&gt;1&lt;/b&gt;' in card['html'], card['html'][:200])
    ok('no clinical surgery data on the patient card', not any(k in card['text'] for k in ('ISQ', 'Ncm', 'D2', 'العزم', 'عظم D', 'زرع مبكر', 'مرحلة واحدة')), card['text'])
    ok('printing writes nothing', len(db.writes) == w0, db.writes[w0:])
    p.evaluate("document.body.classList.remove('printing')")
    txt = p.evaluate("""(async function(){var got=''; navigator.clipboard.writeText=function(t){got=t; return Promise.resolve();}; await imfCopyCard(); return got;})()""")
    ok('«copy the text»: the same facts as plain text', 'بطاقة الزرعات — عيادة النور' in txt and 'السن 36 (سفلي يسار)' in txt and 'النظام: Straumann <i>BLT</i>' in txt and 'Lot: KX9' in txt and 'Ref: 021.5310' in txt
       and 'الدعامة: دعامة مخصّصة (مخبرية) — Lot: AB-7' in txt and 'ISQ' not in txt and 'Ncm' not in txt and any('تم نسخ بطاقة الزرعات' in t for t in toasts(p)), txt)
    if SHOTS:
        p.evaluate("document.getElementById('printRoot').style.display='block'"); p.screenshot(path=os.path.join(SHOTS, 'j4b_card.png'), full_page=True)
    ok('card: no page errors', not errs, errs)
    ctx.close(); CTXS.remove(ctx)
    # ③ هاتف داكن إنجليزي
    db = pdb(); ctx, p, errs = open_card(b, db, 390, 844, 'dark', 'en'); p.evaluate("document.getElementById('tabBtnImplant').click()"); p.wait_for_timeout(600)
    btn = p.evaluate("Array.from(document.querySelectorAll('#imfCardActs .sy-act')).map(function(x){return x.innerText.trim();})")
    ok('phone, English: the buttons read in English', btn == ['🪪 Patient card', '📋 Copy the text'], btn)
    en = p.evaluate("""(function(){window.print=function(){}; imfPrintCard(); return new Promise(function(r){setTimeout(function(){r(document.getElementById('printRoot').innerText);}, 400);});})()""")
    ar = [w for w in en.split() if any('\u0600' <= ch <= '\u06ff' for ch in w)]
    ok('… and the printed card in English, apart from names the clinic wrote', 'Implant card' in en and 'Tooth 36' in en and 'Lower left' in en and 'System' in en and 'Placed on' in en and 'Abutment:' in en
       and 'Keep this card' in en and not any('\u0600' <= ch <= '\u06ff' for ch in en.replace('عيادة النور', '').replace('سامر خليل', '').replace('د. أيهم', '')), [en[:400], ar])
    ok('english: no page errors', not errs, errs)

def sc_j4c(b):
    """ج4-ج: Lot الزرعة من المخزون — الخصمُ الناجح يملأ لوتَ الزرعة (سجلٌّ جديد · سجلٌّ مفتوح بلا لوت) وخدمة الموقع الفارغة، ولا يمسّ لوتاً مكتوباً ·
    الخصمُ الفاشل لا يملأ · منتقيا «📦 من المخزون» يملآن الخانة ولا يكتبان · مسارُ المواعيد · هاتف داكن إنجليزي"""
    import datetime
    D = lambda days: (datetime.date.today() - datetime.timedelta(days=days)).isoformat()
    def S(db, sid, typ, key, days, tooth=None, site=None, lot=None):
        db.t['ledger_sessions'].append({'id': sid, 'doctor_id': UID, 'patient_id': 'P1', 'appointment_id': None, 'type': typ, 'description': ('موقع الزرعة %s' % site) if site else typ,
            'cost': 100, 'currency': 'USD', 'date': D(days), 'status': 'completed', 'tooth_num': (str(tooth) if tooth else None), 'surface': ('WHOLE' if tooth else None), 'quadrant': None,
            'arch': ((('U' if str(site)[0] in '12' else 'L')) if site else None), 'provider_id': 'D0', 'notes': None, 'treatment_key': key, 'parent_id': None, 'plan_option': None, 'plan_also': None,
            'implant_site': (str(site) if site else None), 'implant_mat': ('xenograft' if site else None), 'implant_lot': lot, 'followup_state': None, 'followup_reason': None, 'created_at': D(days) + 'T09:00:00+00:00'})
    def cdb(fail=False):
        db = mk_db()
        S(db, 'I46', 'زراعة', 'implant', 3, tooth=46); S(db, 'I36', 'زراعة', 'implant', 90, tooth=36)
        S(db, 'G46', 'طعم عظمي (موقع زرعة)', 'implant-bone-graft', 3, site=46); S(db, 'G36', 'طعم عظمي (موقع زرعة)', 'implant-bone-graft', 90, site=36, lot='MINE')
        db.t['teeth_status'].append({'doctor_id': UID, 'patient_id': 'P1', 'tooth_num': '46', 'surface': 'WHOLE', 'treatment_key': 'implant', 'status': 'completed', 'provider_id': None, 'review_at': None, 'unit_id': None})
        db.t['implant_log'] = [{'id': 'L36', 'owner_id': UID, 'patient_id': 'P1', 'tooth_num': '36', 'brand': 'Nobel Active', 'ref_no': None, 'lot_no': None, 'diameter': None, 'length': None,
            'placed_at': D(90), 'loaded_at': None, 'notes': None, 'removed_at': None, 'removal_reason': None, 'removal_note': None, 'created_at': D(90) + 'T10:00:00Z'}]
        tid = {r['treatment_key']: r['id'] for r in db.t['treatments']}
        db.t['treatment_materials'] = [{'id': 'TM1', 'owner_id': UID, 'treatment_id': tid['implant'], 'item_id': 'I1', 'qty_per_use': 1},
                                       {'id': 'TM2', 'owner_id': UID, 'treatment_id': tid['implant-bone-graft'], 'item_id': 'I2', 'qty_per_use': 1}]
        db.t['inventory_items'] = [{'id': 'I1', 'owner_id': UID, 'name': 'Straumann BLT 4.1×10', 'unit': 'قطعة', 'quantity': 7, 'is_active': True},
                                   {'id': 'I2', 'owner_id': UID, 'name': 'Bio-Oss <b>0.5g</b>', 'unit': 'عبوة', 'quantity': 5, 'is_active': True},
                                   {'id': 'I3', 'owner_id': UID, 'name': 'Old implant', 'unit': 'قطعة', 'quantity': 1, 'is_active': False}]
        db.t['inventory_batches'] = [{'id': 'B1', 'owner_id': UID, 'item_id': 'I1', 'lot': 'KX9', 'expiry_date': '2028-01-01', 'quantity': 5, 'is_finished': False},
                                     {'id': 'B2', 'owner_id': UID, 'item_id': 'I2', 'lot': 'BG-1', 'expiry_date': '2027-06-01', 'quantity': 3, 'is_finished': False},
                                     {'id': 'B3', 'owner_id': UID, 'item_id': 'I2', 'lot': 'BG-2', 'expiry_date': '2029-06-01', 'quantity': 2, 'is_finished': False},
                                     {'id': 'B4', 'owner_id': UID, 'item_id': 'I1', 'lot': None, 'expiry_date': None, 'quantity': 2, 'is_finished': False},
                                     {'id': 'B5', 'owner_id': UID, 'item_id': 'I1', 'lot': 'EMPTY0', 'expiry_date': None, 'quantity': 0, 'is_finished': False},
                                     {'id': 'B6', 'owner_id': UID, 'item_id': 'I3', 'lot': 'INACT', 'expiry_date': None, 'quantity': 1, 'is_finished': False}]
        db.t['inventory_movements'] = []
        def consume(a):
            if fail: return {'__error__': 'insufficient_stock'}
            out = []
            for l in a.get('p_lines') or []:
                bid = l.get('batch_id') or next(x['id'] for x in sorted(db.t['inventory_batches'], key=lambda x: str(x.get('expiry_date') or '9')) if x['item_id'] == l['item_id'] and x.get('lot'))
                db.t['inventory_movements'].append({'id': 'MV%d' % len(db.t['inventory_movements']), 'owner_id': UID, 'reason': 'consume', 'session_id': l.get('session_id'),
                                                    'item_id': l['item_id'], 'batch_id': bid, 'patient_id': 'P1', 'qty': l.get('qty')})
                out.append({'item_id': l['item_id'], 'requested': l.get('qty'), 'deducted': l.get('qty')})
            return {'lines': out}
        db.rpc['inventory_consume'] = consume
        return db
    logw = lambda db, n0=0: [w for w in db.writes[n0:] if w[0] == 'implant_log']
    sesw = lambda db, n0=0: [w for w in db.writes[n0:] if w[0] == 'ledger_sessions']
    def deduct(p, key, label, ids):
        p.evaluate("(a)=>{void maybePromptMaterialDeduction(a[0], a[1], a[2].length, a[2]);}", [key, label, ids])
        p.wait_for_selector('#matDeductModal.open', timeout=8000); p.wait_for_timeout(500)
        p.click('#matDeductBtn'); p.wait_for_timeout(1300)
    # ① الزرعةُ بلا سجل ⇒ سجلٌّ جديد
    db = cdb(); ctx, p, errs = open_card(b, db)
    n0 = len(db.writes); deduct(p, 'implant', 'زراعة', ['I46'])
    new = [r for r in db.t['implant_log'] if r.get('tooth_num') == '46']
    ok('an implant with no record: the deduction creates its record with the batch lot, the item as brand and the session date',
       len(new) == 1 and new[0]['lot_no'] == 'KX9' and new[0]['brand'] == 'Straumann BLT 4.1×10' and new[0]['placed_at'] == D(3) and new[0]['owner_id'] == UID and new[0]['patient_id'] == 'P1', new)
    ok('… the toast names the tooth and the lot', any('📦 Lot من المخزون: السن 46 (KX9)' in t for t in toasts(p)), toasts(p)[-2:])
    ok('… and the card has the new record at once', p.evaluate("(implantLogCache||[]).some(function(r){return String(r.tooth_num)==='46' && r.lot_no==='KX9';})"))
    # ② سجلٌّ مفتوح بلا لوت ⇒ يأخذه وتبقى ماركتُه
    n0 = len(db.writes); deduct(p, 'implant', 'زراعة', ['I36'])
    L = next(r for r in db.t['implant_log'] if r['id'] == 'L36'); pw = [w for w in logw(db, n0) if w[1] == 'PATCH']
    ok('an open record with no lot takes it; its brand stays; one write scoped to the record, owner and patient',
       L['lot_no'] == 'KX9' and L['brand'] == 'Nobel Active' and len(pw) == 1 and pw[0][2] == {'lot_no': 'KX9'} and pw[0][3].get('id') == 'eq.L36' and pw[0][3].get('owner_id') == 'eq.' + UID and pw[0][3].get('patient_id') == 'eq.P1'
       and not [w for w in logw(db, n0) if w[1] == 'POST'], [L, pw])
    # ③ طعمان: الفارغُ يأخذ لوتَ دفعته، والمكتوبُ لا يُمسّ
    n0 = len(db.writes); deduct(p, 'implant-bone-graft', 'طعم عظمي (موقع زرعة)', ['G46', 'G36'])
    g = {r['id']: r.get('implant_lot') for r in db.t['ledger_sessions'] if r['id'] in ('G46', 'G36')}
    sw = [w for w in sesw(db, n0) if w[1] == 'PATCH']
    ok('the site service with no lot takes its batch lot; the one with a typed lot is not touched',
       g == {'G46': 'BG-1', 'G36': 'MINE'} and len(sw) == 1 and sw[0][3].get('id') == 'eq.G46' and sw[0][3].get('implant_lot') == 'is.null' and sw[0][3].get('doctor_id') == 'eq.' + UID, [g, sw])
    ok('… and the sessions table shows it at once', p.evaluate("(sessions||[]).filter(function(s){return s.id==='G46';})[0].implant_lot") == 'BG-1'
       and 'BG-1' in p.evaluate("(document.getElementById('sessionsTable')||document.body).innerText"))
    # ④ المنتقي بنافذة السجل
    n0 = len(db.writes); p.evaluate("void openImplantLog('47')"); p.wait_for_selector('#implantModal.open', timeout=8000); p.wait_for_timeout(700)
    sel = p.evaluate("""(function(){var s=document.getElementById('ilLotStock'); return s ? {hidden:s.hidden || getComputedStyle(s).display==='none', vals:Array.from(s.options).map(function(o){return o.value;}),
      txt:Array.from(s.options).map(function(o){return o.textContent;}), html:s.innerHTML} : null;})()""")
    ok('the record window offers «📦 From stock»: open batches with a lot and stock left, of active items — escaped',
       sel and not sel['hidden'] and sel['txt'][0] == '📦 من المخزون…' and sel['vals'] == ['', '0', '1', '2'] and [t.split(' · ')[0] for t in sel['txt'][1:]] == ['Bio-Oss <b>0.5g</b> — Lot BG-1', 'Bio-Oss <b>0.5g</b> — Lot BG-2', 'Straumann BLT 4.1×10 — Lot KX9'] and '<b>' not in sel['html'] and '&lt;b&gt;' in sel['html'], sel)
    p.select_option('#ilLotStock', '1'); p.wait_for_timeout(200)
    ok('picking a batch fills the lot and the empty brand — and writes nothing',
       p.evaluate("[document.getElementById('ilLot').value, document.getElementById('ilBrand').value]") == ['BG-2', 'Bio-Oss <b>0.5g</b>'] and len(db.writes) == n0, p.evaluate("[document.getElementById('ilLot').value, document.getElementById('ilBrand').value]"))
    p.fill('#ilBrand', 'Osstem TS'); p.select_option('#ilLotStock', '2'); p.wait_for_timeout(200)
    ok('… a brand already typed stays', p.evaluate("[document.getElementById('ilLot').value, document.getElementById('ilBrand').value]") == ['KX9', 'Osstem TS'])
    p.evaluate("closeModal('implantModal')"); p.wait_for_timeout(200)
    # ⑤ المنتقي بخدمة الموقع
    open_tooth(p, 36); pick_tx(p, 'طعم عظمي (موقع زرعة)'); p.wait_for_timeout(700)
    ok('the site service Lot has the stock picker too', p.evaluate("(function(){var s=document.getElementById('isvLotStock'); return !!s && !s.hidden && s.options.length === 4;})()"))
    n0 = len(db.writes); p.select_option('#isvLotStock', '0'); p.wait_for_timeout(200)
    ok('… picking fills «Lot #» and writes nothing', p.evaluate("document.getElementById('isvLot').value") == 'BG-1' and len(db.writes) == n0)
    close_tooth(p)
    ok('card: no page errors', not errs, errs)
    ctx.close(); CTXS.remove(ctx)
    # ⑥ خصمٌ فاشل ⇒ لا تعبئة
    db = cdb(fail=True)
    # حركةُ استهلاكٍ سابقة للجلسة نفسها موجودة — فالتعبئةُ لو جرت لوجدت لوتاً: الفشلُ وحده يمنعها
    db.t['inventory_movements'] = [{'id': 'MV0', 'owner_id': UID, 'reason': 'consume', 'session_id': 'I46', 'item_id': 'I1', 'batch_id': 'B1', 'patient_id': 'P1', 'qty': 1}]
    ctx, p, errs = open_card(b, db); n0 = len(db.writes)
    deduct(p, 'implant', 'زراعة', ['I46'])
    ok('a failed deduction fills nothing', not logw(db, n0) and not [r for r in db.t['implant_log'] if r.get('tooth_num') == '46'] and not any('📦' in t for t in toasts(p)), toasts(p)[-2:])
    ctx.close(); CTXS.remove(ctx)
    # ⑦ المواعيد
    db = cdb(); ctx = ctx_for(b, db); p = ctx.new_page(); p.set_default_timeout(15000); errs = []
    p.on('pageerror', lambda e: errs.append(str(e)[:300]))
    p.goto(BASE + 'appointments.html'); p.wait_for_timeout(2500)
    p.evaluate("(function(){window.__toasts=[];var o=window.showToast;window.showToast=function(m){window.__toasts.push(String(m));return o&&o.apply(this,arguments);};})()")
    p.evaluate("void apptPromptMaterialDeductionBulk([{id:'I46', type:'زراعة', patient_id:'P1'}, {id:'G46', type:'طعم عظمي (موقع زرعة)', patient_id:'P1'}])")
    p.wait_for_selector('#apptMatDeductModal.open', timeout=8000); p.wait_for_timeout(500); p.click('#apptMatDeductBtn'); p.wait_for_timeout(1500)
    new = [r for r in db.t['implant_log'] if r.get('tooth_num') == '46']
    ok('appointments: completing fills the implant record and the site service lot',
       len(new) == 1 and new[0]['lot_no'] == 'KX9' and next(r for r in db.t['ledger_sessions'] if r['id'] == 'G46')['implant_lot'] == 'BG-1'
       and any('📦 Lot من المخزون: السن 46 (KX9)' in t for t in toasts(p)), [new, toasts(p)[-2:]])
    ok('appointments: no page errors', not errs, errs)
    ctx.close(); CTXS.remove(ctx)
    # ⑧ هاتف داكن إنجليزي
    db = cdb(); ctx, p, errs = open_card(b, db, 390, 844, 'dark', 'en')
    p.evaluate("void openImplantLog('47')"); p.wait_for_selector('#implantModal.open', timeout=8000); p.wait_for_timeout(900)
    tx = p.evaluate("Array.from(document.getElementById('ilLotStock').options).map(function(o){return o.textContent;})")
    ok('english: the picker and its batches read in English', tx[0] == '📦 From stock…' and 'Straumann BLT 4.1×10 — Lot KX9 · Remaining 5 · 01/01/2028' in tx
       and not any('\u0600' <= ch <= '\u06ff' for ch in ''.join(tx)), tx)
    fit = p.evaluate("(function(){var s=document.getElementById('ilLotStock').getBoundingClientRect(), m=document.querySelector('#implantModal .modal-box').getBoundingClientRect(); return s.left>=m.left-1 && s.right<=m.right+1 && s.width>0;})()")
    ok('phone: the picker fits inside the window', fit)
    p.evaluate("closeModal('implantModal')"); p.wait_for_timeout(200)
    deduct(p, 'implant', 'زراعة', ['I46'])
    t = p.evaluate("(document.getElementById('syToast')||{}).textContent||''")
    ok('english: the whole toast reads in English', '📦 Lot from stock: tooth 46 (KX9)' in t and not any('\u0600' <= ch <= '\u06ff' for ch in t), t)
    ok('english: no page errors', not errs, errs)

def sc_j4d(b):
    """ج4-د: تبويبُ «🔩 الزرعات» بالتقارير — الأرقام (وُضعت · أُزيلت مبكراً/متأخراً · النسبة من 5) · حسب النظام والطبيب · الأسباب ·
    القائمة · السجلُّ بلا تاريخ · بحثُ Lot (السجلّ وجلسات المواقع، كل الزمن) · مهرَّب · صفرُ كتابة · Excel · هاتف داكن إنجليزي"""
    import datetime
    D = lambda days: (datetime.date.today() - datetime.timedelta(days=days)).isoformat()
    def S(db, sid, typ, key, days, tooth=None, site=None, lot=None, pid='P1', prov='D0', st='completed', parent=None):
        db.t['ledger_sessions'].append({'id': sid, 'doctor_id': UID, 'patient_id': pid, 'appointment_id': None, 'type': typ, 'description': typ, 'cost': 100, 'currency': 'USD',
            'date': D(days), 'status': st, 'tooth_num': (str(tooth) if tooth else None), 'surface': ('WHOLE' if tooth else None), 'quadrant': None,
            'arch': ((('U' if str(site)[0] in '12' else 'L')) if site else None), 'provider_id': prov, 'notes': None, 'treatment_key': key, 'parent_id': parent, 'plan_option': None,
            'plan_also': None, 'implant_site': (str(site) if site else None), 'implant_mat': None, 'implant_lot': lot, 'followup_state': None, 'followup_reason': None, 'created_at': D(days) + 'T09:00:00+00:00'})
    def L(db, lid, pid, tooth, placed, brand=None, lot=None, dia=None, ln=None, loaded=None, removed=None, reason=None):
        db.t['implant_log'].append({'id': lid, 'owner_id': UID, 'patient_id': pid, 'tooth_num': str(tooth), 'brand': brand, 'ref_no': None, 'lot_no': lot, 'diameter': dia, 'length': ln,
            'placed_at': (D(placed) if placed is not None else None), 'loaded_at': (D(loaded) if loaded is not None else None), 'removed_at': (D(removed) if removed is not None else None),
            'removal_reason': reason, 'removal_note': None, 'notes': None, 'created_at': D(300) + 'T10:00:00Z'})
    def rdb():
        db = mk_db(); db.t['implant_log'] = []
        db.t['clinic_doctors'].append({'id': 'D2', 'owner_id': UID, 'name': 'د. رنا', 'is_owner': False, 'is_active': True, 'provider_type': 'doctor', 'share_percent': 30, 'color': '#60a5fa'})
        db.t['patients'].append({'id': 'P2', 'doctor_id': UID, 'name': 'ليلى <b>ع</b>', 'created_at': D(400) + 'T10:00:00Z'})
        # بالفترة (آخر 30 يوماً): 36 · 46 (أُزيلت قبل التحميل) · 47 (أُزيلت بعد تاجٍ منجز) · 14 عند D2 · 24 بلا نظام · سجلٌّ بلا تاريخ · زرعةٌ قديمة أُزيلت بالفترة
        # علاجُ زرعٍ خاص بالعيادة (هدفُه implant) يحدّد طبيبَ 14 أيضاً
        db.t['treatments'].append({'id': 'tIMX', 'doctor_id': UID, 'treatment_key': 'imp-immediate', 'name': 'زرعة فورية', 'label': 'زرعة فورية', 'category': 'surgery', 'target_part': 'implant', 'implant_svc': None, 'sort_order': 999})
        for sid, tooth, days, pid, prov in (('I36', 36, 10, 'P1', 'D0'), ('I46', 46, 20, 'P1', 'D0'), ('I47', 47, 25, 'P1', 'D0'), ('I14', 14, 5, 'P2', 'D2'), ('I24', 24, 6, 'P2', 'D2'), ('I11', 11, 400, 'P2', 'D0')):
            S(db, sid, 'زراعة', ('imp-immediate' if sid == 'I14' else 'implant'), days, tooth=tooth, pid=pid, prov=prov)
        S(db, 'C47', 'تاج على زرعة', 'implant-crown', 15, site=47)
        S(db, 'G36', 'طعم عظمي (موقع زرعة)', 'implant-bone-graft', 10, site=36, lot='BG-KX1')
        S(db, 'P36', 'زراعة', 'implant', 2, tooth=36, st='planned')
        L(db, 'L36', 'P1', 36, 10, 'Straumann BLT', 'KX9', 4.1, 10)
        L(db, 'L46', 'P1', 46, 20, 'straumann  blt', 'KX9', removed=8, reason='no_osseo')
        L(db, 'L47', 'P1', 47, 25, 'Nobel <i>Active</i>', 'NB-2', 3.5, 11.5, removed=3, reason='periimplantitis')
        L(db, 'L14', 'P2', 14, 5, 'Osstem TS', 'OS-1')
        L(db, 'L24', 'P2', 24, 6)
        L(db, 'L26', 'P2', 26, None, 'Osstem TS')
        L(db, 'L11', 'P2', 11, 400, 'Nobel <i>Active</i>', 'OLD-KX', loaded=300, removed=4, reason='fracture')
        return db
    def go(db, w=1366, h=900, theme='light', lang='ar'):
        ctx = ctx_for(b, db, w, h, theme, lang); p = ctx.new_page(); p.set_default_timeout(15000); errs = []
        p.on('pageerror', lambda e: errs.append(str(e)[:300]))
        p.goto(BASE + 'provider-reports.html?from=%s&to=%s' % (D(30), D(0)))
        p.wait_for_selector('.rpt-tab[data-rpt-tab=imp]', timeout=20000); p.wait_for_timeout(600); p.click('.rpt-tab[data-rpt-tab=imp]')
        p.wait_for_function("document.querySelector('#impHost .summary-row, #impHost .empty-state .ttl') && !/جارٍ التحميل|Loading/.test(document.getElementById('impHost').innerText)", timeout=20000)
        p.wait_for_timeout(400)
        p.evaluate("(function(){window.__toasts=[];var o=window.showToast;window.showToast=function(m){window.__toasts.push(String(m));return o&&o.apply(this,arguments);};})()")
        return ctx, p, errs
    db = rdb(); ctx, p, errs = go(db); w0 = len(db.writes)
    k = p.evaluate("Array.from(document.querySelectorAll('#impHost .summary-row .stat-card')).map(function(c){return [c.querySelector('.val').innerText.trim(), (c.querySelector('.sub')||{}).innerText||''];})")
    ok('the tab is there and opens', p.evaluate("document.querySelector('.rpt-tab[data-rpt-tab=imp]').classList.contains('on') && !document.getElementById('impHost').hidden"))
    ok('the numbers: 5 placed in the period · 3 removed in it (1 early; 2 late — after a crown, after a loading date) · 2 of the 5 lost = 40%',
       len(k) == 3 and k[0][0] == '5' and k[1][0] == '3' and 'مبكر 1' in k[1][1] and 'متأخر 2' in k[1][1] and k[2][0] == '40%' and '2 من 5' in k[2][1], k)
    ok('a record with no placement date is named, not counted', '1 سجلّ زرعة بلا تاريخ زرع' in p.evaluate("document.getElementById('impHost').innerText"))
    tb = p.evaluate("""Array.from(document.querySelectorAll('#impHost .rt-grid2 .rt-card')).map(function(c){return Array.from(c.querySelectorAll('tbody tr')).map(function(r){return Array.from(r.cells).map(function(x){return x.innerText.trim();});});})""")
    ok('by system: the same brand in other case and spacing is one system; no system has its own row', tb and tb[0][0] == ['Straumann BLT', '2', '1'] and ['Nobel <i>Active</i>', '1', '1'] in tb[0] and ['بلا نظام مسجّل', '1', '—'] in tb[0], tb)
    ok('by dentist: from the implant session nearest the placement date', tb and sorted(tb[1]) == sorted([['د. أيهم', '3', '2'], ['د. رنا', '2', '—']]), tb)
    rs = p.evaluate("Array.from(document.querySelectorAll('#impHost [data-imp-reason]')).map(function(c){return c.getAttribute('data-imp-reason')+':'+c.querySelector('small').innerText;})")
    ok('reasons for the removals in the period', sorted(rs) == ['fracture:1', 'no_osseo:1', 'periimplantitis:1'], rs)
    rows = p.evaluate("Array.from(document.querySelectorAll('#impHost tr[data-imp-row]')).map(function(r){return [r.getAttribute('data-imp-row'), r.innerText.replace(/\\s+/g,' ')];})")
    ids = [r[0] for r in rows]
    ok('the list: the period\'s implants newest first, then an older implant removed in the period — not the undated record',
       ids == ['L14', 'L24', 'L36', 'L46', 'L47', 'L11'], ids)
    r47 = dict(rows)['L47']
    ok('a row: patient link, tooth, system, size, lot, date, dentist, status with failure type and reason',
       'سامر خليل' in r47 and '47' in r47 and 'Nobel <i>Active</i>' in r47 and '⌀3.5×11.5' in r47 and 'NB-2' in r47 and 'أُزيلت' in r47 and 'متأخر' in r47 and 'التهاب حول الزرعة' in r47
       and 'مبكر' in dict(rows)['L46'] and 'قائمة' in dict(rows)['L36'] and p.evaluate("document.querySelector('#impHost tr[data-imp-row=L47] a').getAttribute('href')") == 'patient-profile.html?id=P1', r47)
    html = p.evaluate("document.getElementById('impHost').innerHTML")
    ok('free text is escaped', '<i>Active</i>' not in html and '&lt;i&gt;Active&lt;/i&gt;' in html and '&lt;b&gt;ع&lt;/b&gt;' in html)
    p.fill('#impLotQ', 'kx'); p.wait_for_timeout(300)
    lr = p.evaluate("Array.from(document.querySelectorAll('#impLotRes tbody tr')).map(function(r){return r.innerText.replace(/\\s+/g,' ');})")
    ok('Lot search: part of the text, any case, all time — implant records and site material sessions (not the period)',
       len(lr) == 4 and sum('KX9' in x for x in lr) == 2 and any('BG-KX1' in x and 'طعم عظمي' in x for x in lr) and any('OLD-KX' in x and 'أُزيلت' in x for x in lr), lr)
    p.fill('#impLotQ', 'x'); p.wait_for_timeout(200)
    ok('… one character searches nothing', p.evaluate("document.getElementById('impLotRes').innerText.trim()") == '')
    p.fill('#impLotQ', 'zz9'); p.wait_for_timeout(200)
    ok('… no match says so', 'لا زرعة ولا مادة بهذا الـ Lot' in p.evaluate("document.getElementById('impLotRes').innerText"))
    p.fill('#impLotQ', 'NB-2'); p.wait_for_timeout(200)
    p.evaluate("loadAll && loadAll()"); p.wait_for_timeout(1500)
    ok('the search survives a reload of the page data', p.evaluate("document.getElementById('impLotQ').value") == 'NB-2' and 'NB-2' in p.evaluate("document.getElementById('impLotRes').innerText"))
    got = p.evaluate("""(function(){var g=null; window.SyDentXlsx.save=function(o){g=o; return Promise.resolve('xlsx');}; return exportExcel().then(function(){return g;});})()""")
    ok('Excel: every implant row with failure type and reason', got and got['filename'].startswith('الزرعات-') and len(got['rows']) == 6 and got['headers'][0] == 'المريض'
       and ['سامر خليل', '47', 'Nobel <i>Active</i>', '⌀3.5×11.5', 'NB-2', '', D(25), 'د. أيهم', 'أُزيلت', D(3), 'متأخر (بعد التحميل)', 'التهاب حول الزرعة'] in got['rows'], (got or {}).get('rows'))
    ok('the report writes nothing', len(db.writes) == w0, db.writes[w0:])
    ok('report: no page errors', not errs, errs)
    ctx.close(); CTXS.remove(ctx)
    # أقلّ من 5 زرعات ⇒ لا نسبة · فترةٌ بلا زرعات ⇒ رسالة
    db = rdb(); db.t['implant_log'] = [r for r in db.t['implant_log'] if r['id'] in ('L36', 'L46')]; ctx, p, errs = go(db)
    k = p.evaluate("Array.from(document.querySelectorAll('#impHost .summary-row .stat-card')).map(function(c){return [c.querySelector('.val').innerText.trim(), (c.querySelector('.sub')||{}).innerText||''];})")
    ok('under 5 implants: the count lost, not a rate', k[2][0] == '1' and 'من 5 زرعات' in k[2][1], k)
    ctx.close(); CTXS.remove(ctx)
    db = rdb(); db.t['implant_log'] = []; ctx, p, errs = go(db)
    ok('no implant in the period: an empty state — and the Lot search is still there', 'لا زرعة وُضعت أو أُزيلت بهذه الفترة' in p.evaluate("document.getElementById('impHost').innerText") and p.evaluate("!!document.getElementById('impLotQ')"))
    ctx.close(); CTXS.remove(ctx)
    # هاتف داكن إنجليزي
    db = rdb(); ctx, p, errs = go(db, 390, 844, 'dark', 'en'); p.wait_for_timeout(500)
    t = p.evaluate("document.getElementById('impHost').innerText")
    rest = t
    for nm in ('سامر خليل', 'ليلى <b>ع</b>', 'د. أيهم', 'د. رنا'): rest = rest.replace(nm, '')
    ok('phone, English: the tab reads in English apart from names', 'Implants placed' in t and 'By system' in t and 'Peri-implantitis' in t and 'early 1' in t and 'Search by Lot number' in t
       and not any('\u0600' <= ch <= '\u06ff' for ch in rest), [w for w in rest.split() if any('\u0600' <= ch <= '\u06ff' for ch in w)][:12])
    over = p.evaluate("document.documentElement.scrollWidth - innerWidth")
    ok('phone: no sideways page scroll (the list scrolls in its box)', over <= 1, over)
    ok('english: no page errors', not errs, errs)

def sc_fuask(b):
    """21/12: سؤالُ الزيارة القادمة بعد «زيارة تمّت» — يسمّي الزرعةَ وخطوتَها التالية؛ ولا يُسأل إن كانت زيارةٌ قادمة مخطّطة على الموقع
    ولو تحت خدمةٍ أخرى (الطعم) — مراجعةُ المالك"""
    import datetime
    D = lambda d: (datetime.date.today() - datetime.timedelta(days=d)).isoformat()
    def S(db, sid, key, days, tooth=None, site=None, parent=None, st='completed', fu=None, desc=None):
        db.t['ledger_sessions'].append({'id': sid, 'doctor_id': UID, 'patient_id': 'P1', 'appointment_id': None, 'type': 'زراعة' if key == 'implant' else 'طعم عظمي (موقع زرعة)',
            'description': desc or '', 'cost': 0 if parent else 500, 'currency': 'USD', 'date': D(days), 'status': st, 'tooth_num': (str(tooth) if tooth else None),
            'surface': ('WHOLE' if tooth else None), 'quadrant': None, 'arch': ('L' if site else None), 'provider_id': 'D0', 'notes': desc, 'treatment_key': key, 'parent_id': parent,
            'plan_option': None, 'plan_also': None, 'implant_site': (str(site) if site else None), 'implant_mat': ('xenograft' if site else None), 'implant_lot': None,
            'followup_state': fu, 'followup_reason': None, 'created_at': D(days) + 'T09:00:00+00:00'})
    def cdb(plan_under=None):
        db = mk_db()
        S(db, 'IMP36', 'implant', 90, tooth=36, fu='open'); S(db, 'K1', 'implant', 1, parent='IMP36', desc='كشف الزرعة')
        S(db, 'G36', 'implant-bone-graft', 90, site=36, fu='open')
        if plan_under: S(db, 'PV', 'implant' if plan_under == 'IMP36' else 'implant-bone-graft', -7, parent=plan_under, st='planned', desc='الطبعة')
        return db
    def ask(db, base='IMP36'):
        ctx, p, errs = open_card(b, db)
        p.evaluate("(b)=>{void fuAskNext(b);}", base); p.wait_for_timeout(1200)
        t = p.evaluate("(function(){var d=document.querySelector('.sy-dialog'); return d ? d.innerText : '';})()")
        ctx.close(); CTXS.remove(ctx)
        return t, errs
    t, errs = ask(cdb())
    ok('no visit planned: the question names the implant and its next step', 'حُفظت زيارة اليوم' in t and 'علاج «زراعة — سن 36» لم يكتمل بعد.' in t and 'الخطوة التالية: الطبعة ثم «تاج على زرعة».' in t, t)
    t, e2 = ask(cdb('G36'))
    ok('a visit planned under the graft on the same site: no question (no duplicate booking)', t == '', t)
    t, e3 = ask(cdb('IMP36'))
    ok('a visit planned under the implant itself: no question', t == '', t)
    t, e4 = ask(cdb('IMP36'), 'G36')
    ok('… and the other way: a done visit under the graft with a visit planned under the implant — no question', t == '', t)
    t, e5 = ask(cdb(), 'G36')
    ok('the graft with nothing planned on the site: asked, with the site\'s next step', 'علاج «طعم عظمي (موقع زرعة)' in t and 'الخطوة التالية: الطبعة ثم «تاج على زرعة».' in t, t)
    errs = errs + e4 + e5
    ok('no page errors', not (errs or e2 or e3), errs + e2 + e3)

SCEN = {'flow': sc_flow, 'looks': sc_looks, 'treat': sc_treat, 'appt': sc_appt, 'draw': sc_draw, 'guard': sc_guard, 'portal': sc_portal, 'window': sc_window, 'removal': sc_removal, 'j3': sc_j3, 'j4a': sc_j4a, 'j4b': sc_j4b, 'j4c': sc_j4c, 'j4d': sc_j4d, 'fuask': sc_fuask, 'labels': sc_labels, 'file': sc_file}
MUTANTS = [
  # ── ج4-ب ──
  ('زرّا البطاقة ظاهران بلا زرعة موضوعة', 'j4b', 'pp-implant-file.js', "acts.hidden = !!window.__historyMode || !imfPassport(model).length;", "acts.hidden = false;"),
  ('الطباعةُ بلا زرعةٍ موضوعة تطبع', 'j4b', 'pp-implant-file.js', "  if (!rows.length || !root) { if (typeof showToast === 'function') showToast('🦴 لا زرعة موضوعة تُطبع لها بطاقة'); return; }", "  if (!root) return;"),
  ('البطاقةُ بلا الدعامة', 'j4b', 'pp-implant-file.js', "    if (x.abut) h += '<div class=\"imfp-line\" data-imf-pass-abut=\"1\"", "    if (false) h += '<div class=\"imfp-line\" data-imf-pass-abut=\"1\""),
  ('المخطّطةُ على البطاقة', 'j4b', 'pp-implant-file.js', "var mine = function (e) { return !e.kid && e.status === 'completed' &&", "var mine = function (e) { return !e.kid &&"),
  ('النظامُ يُطبع HTML', 'j4b', 'pp-implant-file.js', "(val ? imfEsc(val) : '—')", "(val ? val : '—')"),
  ('اللوتُ يُطبع HTML', 'j4b', 'pp-implant-file.js', "<span dir=\"ltr\">Lot: ' + imfEsc(m.lot) + '</span>'", "<span dir=\"ltr\">Lot: ' + m.lot + '</span>'"),
  ('البطاقةُ تحمل العزم', 'j4b', 'pp-implant-file.js', "+ imfPassField('Ref #', 'Ref #', x.ref, true)", "+ imfPassField('العزم', 'Torque', String(x.torque || ''), true) + imfPassField('Ref #', 'Ref #', x.ref, true)"),
  ('النسخُ بلا اللوت', 'j4b', 'pp-implant-file.js', "    if (x.lot) L.push('Lot: ' + x.lot);\n", ""),
  ('الجهةُ بإنجليزيةٍ خاطئة', 'j4b', 'pp-implant-file.js', "3: ['سفلي يسار', 'Lower left'],", "3: ['سفلي يسار', 'Lower right'],"),   # (عربيٌّ داخل data-en يُدخل محرّكَ الإنجليزية بحلقةٍ لا تنتهي — طفرةٌ تُعلّق المثبت لا تعضّ)
  ('زرُّ البطاقة بلا إنجليزية', 'j4b', 'i18n-en.js', "    '🪪 بطاقة المريض': '🪪 Patient card', ", "    "),
  # ── سؤالُ الزيارة القادمة (21/12) ──
  ('يُسأل مع زيارةٍ مخطّطة تحت الطعم', 'fuask', 'pp-followup.js', "  if (typeof imfPlannedVisitFor === 'function' && imfPlannedVisitFor(baseId)) return;\n", ""),
  ('الطعمُ لا يُنسب لملف الموقع', 'fuask', 'pp-implant-file.js', "\n      || (f.events || []).some(function (e) { return e && !e.kid && e.id === baseId; })", ""),
  ('السؤالُ بلا خطوة الزرعة', 'fuask', 'pp-followup.js', "    + (nxt ? '\\nالخطوة التالية: ' + nxt + '.' : '')\n", ""),
  # ── ج4-د ──
  ('تبويبُ الزرعات لا يُرسم', 'j4d', 'provider-reports.html', "  renderMat();\n  renderImp();\n  if (!noSync) syncUrl();", "  renderMat();\n  if (!noSync) syncUrl();"),
  ('الفشلُ المتأخر يتجاهل التاج', 'j4d', 'rpt-implants.js', "if (removed) loaded = (!!loadedAt && loadedAt <= removed) || (crowns[k] || [])", "if (removed) loaded = (!!loadedAt && loadedAt <= removed) || []"),
  ('التاجُ لا يُقرأ من الجلسات', 'j4d', 'provider-reports.html', "      if (t.implant_svc === 'crown') d.crownKeys[t.treatment_key] = true;\n", ""),
  ('علاجُ زرعٍ للعيادة لا يُعدّ', 'j4d', 'provider-reports.html', "      if (t.target_part === 'implant') d.implantKeys[t.treatment_key] = true;\n", ""),
  ('النظامُ يفرّق حالة الأحرف', 'j4d', 'rpt-implants.js', "function brandKey(b) { return str(b).toLowerCase(); }", "function brandKey(b) { return String(b || ''); }"),
  ('أسماءُ المرضى لا تُجلب', 'j4d', 'provider-reports.html', "      (pr.data || []).forEach(function(p){ d.patients[p.id] = p.name || ''; });", ""),
  ('النظامُ HTML', 'j4d', 'rpt-implants.js', "'</td><td>' + (x.brand ? esc(x.brand) : '—')", "'</td><td>' + (x.brand ? x.brand : '—')"),
  ('بحثُ Lot بلا جلسات المواقع', 'j4d', 'rpt-implants.js', "      if (s && s.status === 'completed' && str(s.implant_lot).toLowerCase().indexOf(needle) >= 0)", "      if (false)"),
  ('البحثُ يضيع مع إعادة التحميل', 'j4d', 'provider-reports.html', "  if (q && _impLotQ) { q.value = _impLotQ; impLotSearch(_impLotQ); }", ""),
  ('Excel يصدّر تبويب الأطباء', 'j4d', 'provider-reports.html', "  if (rptTab === 'imp') return exportImpExcel();       // ج4-د\n", ""),
  ('القائمةُ تمرّر الصفحة أفقياً', 'j4d', 'provider-reports.html', ".imp-scroll{overflow-x:auto;}", ".imp-scroll{}"),
  ('عنوانُ البحث بلا إنجليزية', 'j4d', 'i18n-en.js', "    '🔎 بحث برقم التشغيلة (Lot)': '🔎 Search by Lot number',\n", ""),
  # ── ج4-ج ──
  ('البطاقةُ لا تملأ اللوت بعد الخصم', 'j4c', 'patient-profile.html', "    var _lotRes = await window.SyImplantLot.fillFromStock(window.sb, currentUser.id, _lotIds);", "    var _lotRes = { filled: [], ambiguous: 0 };"),
  ('البطاقةُ تملأ بعد خصمٍ فاشل', 'j4c', 'patient-profile.html', "  if (res.ok && window.SyImplantLot) {\n    var _lotIds = [];\n    rows.forEach(function (r) { (r.contribs || []).forEach(function (c) { if (c && c.session_id) _lotIds.push(c.session_id); }); });\n    var _lotRes", "  if (window.SyImplantLot) {\n    var _lotIds = [];\n    rows.forEach(function (r) { (r.contribs || []).forEach(function (c) { if (c && c.session_id) _lotIds.push(c.session_id); }); });\n    var _lotRes"),
  ('السجلُّ الجديد لا يظهر بالبطاقة', 'j4c', 'patient-profile.html', "implantLogCache = null; try { await _fetchImplantLog(); } catch (e) {} renderImplantCard();", "renderImplantCard();"),
  ('جدولُ الجلسات لا يتبع', 'j4c', 'patient-profile.html', "if (s.id === f.session_id && !s.implant_lot) s.implant_lot = f.lot;", "if (false) s.implant_lot = f.lot;"),
  ('التوستُ بلا سطر اللوت', 'j4c', 'patient-profile.html', "showToast(window.SyDentInvConsume.message(res, names) + (_lotNote ? ' · ' + _lotNote : ''));\n}\n\n/* M173", "showToast(window.SyDentInvConsume.message(res, names));\n}\n\n/* M173"),
  ('المواعيدُ لا تملأ', 'j4c', 'appointments.html', "_lotNote = window.SyImplantLot.note(await window.SyImplantLot.fillFromStock(window.sb, currentUser.id, _lotIds));", "_lotNote = '';"),
  ('لوتٌ مكتوبٌ يُستبدل', 'j4c', 'implant-lot.js', "if (!str(s.implant_lot)) out.push({ op: 'session'", "out.push({ op: 'session'"),
  ('الماركةُ تُستبدل بالسجل', 'j4c', 'implant-lot.js', "brand: str(open[0].brand) ? null : (item || null)", "brand: item || null"),
  ('سجلٌّ جديدٌ بدل المفتوح', 'j4c', 'implant-lot.js', "      if (open.length === 1) {", "      if (false) {"),
  ('المنتقي يعرض دفعةً فارغة', 'j4c', 'implant-lot.js', "return str(x.lot) && num(x.quantity) > 0;", "return str(x.lot);"),
  ('المنتقي يعرض صنفاً محذوفاً', 'j4c', 'implant-lot.js', "if (x.is_active !== false) nm[x.id] = str(x.name);", "nm[x.id] = str(x.name);"),
  ('اسمُ الصنف HTML بالمنتقي', 'j4c', 'implant-lot.js', "esc(x.item) + ' — Lot ' + esc(x.lot)", "x.item + ' — Lot ' + esc(x.lot)"),
  ('المنتقي يكتب فوق الماركة', 'j4c', 'pp-dental.js', "if (br && !String(br.value || '').trim()) br.value = x.item;", "if (br) br.value = x.item;"),
  ('نافذةُ السجل بلا منتقٍ', 'j4c', 'pp-dental.js', "  implantLotStockLoad();   /* ج4-ج", "  /* ج4-ج"),
  ('خدمةُ الموقع بلا منتقٍ', 'j4c', 'pp-implant-svc.js', "  isvLotStockLoad(box);\n", ""),
  ('المنتقي بلا إنجليزية', 'j4c', 'i18n-en.js', "  Object.assign(window.SyI18nDict, {\n    '📦 من المخزون…': '📦 From stock…',", "  Object.assign(window.SyI18nDict, {"),
  ('توستُ الخصم بلا إنجليزية', 'j4c', 'i18n-en.js', "if (pre && window.SyI18n && window.SyI18n.t) pre = window.SyI18n.t(pre); ", ""),
  # ── ج4-أ (M285) ──
  ('بياناتُ الجراحة لا تُحفظ', 'j4a', 'pp-dental.js', "      if (withDet) IMPLANT_DETAIL_COLS.forEach(function (c) { body[c] = det.vals[c]; });\n", ""),
  ('عزمٌ خارج المدى يُحفظ', 'j4a', 'pp-dental.js', "  if (!det.ok) { showToast(det.msg); return; }\n", ""),
  ('ISQ كسريّ يُقبل', 'j4a', 'pp-dental.js', "Math.floor(v) === v && v >= 1 && v <= 100", "v >= 1 && v <= 100"),
  ('ISQ صفر يُقبل', 'j4a', 'pp-dental.js', "Math.floor(v) === v && v >= 1 && v <= 100", "Math.floor(v) === v && v >= 0 && v <= 100"),
  ('التعديلُ يُنشئ سجلاً جديداً', 'j4a', 'pp-dental.js', "      if (editId) return window.sb.from('implant_log').update(body)", "      if (false) return window.sb.from('implant_log').update(body)"),
  ('التعديلُ بلا قيد المريض', 'j4a', 'pp-dental.js', ".update(body).eq('id', editId).eq('owner_id', currentUser.id).eq('patient_id', patientId)", ".update(body).eq('id', editId).eq('owner_id', currentUser.id)"),
  ('التعديلُ يحدّث كلَّ سجلّات المريض', 'j4a', 'pp-dental.js', ".update(body).eq('id', editId).eq('owner_id', currentUser.id).eq('patient_id', patientId)", ".update(body).eq('owner_id', currentUser.id).eq('patient_id', patientId)"),
  ('«تعديل» لا يملأ بياناتِ الجراحة', 'j4a', 'pp-dental.js', "  set('ilTorque', r.torque_ncm); set('ilIsqPlace', r.isq_place); set('ilIsqUncover', r.isq_uncover);\n", ""),
  ('«تعديل» لا يدخل وضعَ التعديل', 'j4a', 'pp-dental.js', "  implantLogFormMode(id);\n  renderImplantLog();\n  var ft =", "  renderImplantLog();\n  var ft ="),
  ('بعد حفظ التعديل يبقى وضعُ التعديل', 'j4a', 'pp-dental.js', "      implantLogClearForm(); implantLogFormMode(null);\n      renderImplantLog(); renderImplantCard();", "      renderImplantLog(); renderImplantCard();"),
  ('«إلغاء التعديل» يحفظ', 'j4a', 'patient-profile.html', 'id="ilCancelEdit" onclick="implantLogCancelEdit()"', 'id="ilCancelEdit" onclick="saveImplantLog()"'),
  ('«إلغاء التعديل» يُبقي النموذج', 'j4a', 'pp-dental.js', "function implantLogCancelEdit() {\n  implantLogClearForm();", "function implantLogCancelEdit() {"),
  ('فتحُ النافذة يُبقي وضعَ تعديلٍ سابق', 'j4a', 'pp-dental.js', "  implantLogClearForm();\n  implantLogFormMode(null);\n  implantLotStockLoad();", "  implantLogClearForm();\n  implantLotStockLoad();"),
  ('حذفُ السجل قيد التعديل يُبقي وضعَه', 'j4a', 'pp-dental.js', "    if (implantLogEditId === id) { implantLogClearForm(); implantLogFormMode(null); }", ""),
  ('سجلٌّ ببيانات الجراحة وحدها يُرفض', 'j4a', 'pp-dental.js', " && !(lenRaw > 0) && !implantLogHasDetails(det.vals)) {", " && !(lenRaw > 0)) {"),
  ('سطرُ الجراحة لا يظهر بنافذة السجل', 'j4a', 'pp-dental.js', "          + _implantSurgLine(r)\n          + (r.notes ? '<div style=\"font-size:12px;color:var(--text2);margin-top:3px;\">' + escapeHtml(r.notes) + '</div>' : '')\n          + _implantRemovedLine(r)\n          + '</div>';\n  });\n  box.innerHTML", "          + (r.notes ? '<div style=\"font-size:12px;color:var(--text2);margin-top:3px;\">' + escapeHtml(r.notes) + '</div>' : '')\n          + _implantRemovedLine(r)\n          + '</div>';\n  });\n  box.innerHTML"),
  ('سطرُ الجراحة لا يظهر ببطاقة «الزرعات»', 'j4a', 'pp-dental.js', "          + _implantSurgLine(r)\n          + (r.notes ? '<div style=\"font-size:12px;color:var(--text2);margin-top:3px;\">' + escapeHtml(r.notes) + '</div>' : '')\n          + _implantRemovedLine(r)\n          + '</div>';\n  });\n  list.innerHTML", "          + (r.notes ? '<div style=\"font-size:12px;color:var(--text2);margin-top:3px;\">' + escapeHtml(r.notes) + '</div>' : '')\n          + _implantRemovedLine(r)\n          + '</div>';\n  });\n  list.innerHTML"),
  ('سطرُ الجراحة لا يظهر بملف الزرع', 'j4a', 'pp-implant-file.js', "? _implantSurgLine(r) : '') + '</div>';", "? '' : '') + '</div>';"),
  ('ملفُّ الزرع لا يتبع تعديلَ السجل', 'j4a', 'pp-implant-file.js', "f.log[0].torque_ncm, ", ""),
  ('لا حقلَ لوت', 'j4a', 'pp-implant-svc.js', "  box.querySelector('select').addEventListener('change', isvMatChanged);\n  isvLotBoxRender(kind);", "  box.querySelector('select').addEventListener('change', isvMatChanged);"),
  ('اللوتُ لا يُحفظ على جلسة الموقع', 'j4a', 'pp-implant-svc.js', "  if (lot) payload.implant_lot = lot;", ""),
  ('اللوتُ يُحفظ بفراغاته', 'j4a', 'pp-implant-svc.js', "String(el.value || '').replace(/\\s+/g, ' ').trim().slice(0, ISV_LOT_MAX)", "String(el.value || '').slice(0, ISV_LOT_MAX)"),
  ('التاجُ يطلب لوتاً', 'j4a', 'pp-implant-svc.js', "return ISV_KINDS.indexOf(kind) >= 0 && kind !== 'crown'; }", "return ISV_KINDS.indexOf(kind) >= 0; }"),
  ('خدمةٌ بلا قائمة نوعٍ بلا لوت', 'j4a', 'pp-implant-svc.js', "  if (!list) { isvLotBoxRender(kind); return; }", "  if (!list) return;"),
  ('لوتُ «حفاظ السنخ» لا يُحفظ', 'j4a', 'pp-dental.js', "    if (_sgLot) _toothPayload.implant_lot = _sgLot;", ""),
  ('حقلُ اللوت يبقى لعلاجٍ آخر', 'j4a', 'pp-implant-svc.js', "  ['isvMatBox', 'isvLotBox'].forEach(function (id) {", "  ['isvMatBox'].forEach(function (id) {"),
  ('شريحةُ اللوت لا تظهر بجدول الجلسات', 'j4a', 'patient-profile.html', "      if (_il) whereBadge +=", "      if (false) whereBadge +="),
  ('اللوتُ لا يظهر بالخط الزمني', 'j4a', 'pp-implant-file.js', "    if (e.lot) sub +=", "    if (false) sub +="),
  ('عنوانُ قسم الجراحة بلا إنجليزية', 'j4a', 'i18n-en.js', "    'بيانات الجراحة': 'Surgery details', ", "    "),
  ('قطعةٌ من سطر الجراحة بلا إنجليزية', 'j4a', 'pp-dental.js', "<span data-en=\"' + tm[2] + '\">", "<span>"),
  ('«تعديل السجل» بلا إنجليزية', 'j4a', 'i18n-en.js', "    'تعديل السجل': 'Edit the record', ", "    "),
  # ── ج3 (M283) ──
  ('بطاقةُ الدعامة علاجُ فكٍّ عادي بصفحة العلاجات', 'treat', 'treatments.html', "ik === 'crown' || ik === 'abutment' || ik === 'other')) return 'implant_service';", "ik === 'crown' || ik === 'other')) return 'implant_service';"),
  ('اسمُ الدعامة لا يقترح نوعَها', 'treat', 'treatments.html', "  if (/دعامه|abutment/.test(n)) return 'abutment';", ""),
  ('الدعامةُ لا تُرسم', 'j3', 'pp-dental.js', "    + _iCrown + _iAbut + _iScrewOpen", "    + _iCrown + _iScrewOpen"),
  ('الدعامةُ تُرسم تحت تاجٍ منجز', 'j3', 'pp-dental.js', "var _iAb = (!_iOld && !(_icr && _icr.st === 'completed') && window.SyImplantSvc", "var _iAb = (!_iOld && window.SyImplantSvc"),
  ('الدعامةُ ليست ثانيةَ القائمة', 'j3', 'pp-dental.js', ".concat(_isr.filter(function (t) { return t.implant_svc === 'abutment'; }), _isr.filter(function (t) { return t.implant_svc !== 'crown' && t.implant_svc !== 'abutment'; }));", ".concat(_isr.filter(function (t) { return t.implant_svc !== 'crown'; }));"),
  ('حقلُ النوع يسمّي الطعم للدعامة', 'j3', 'pp-implant-svc.js', "(kind === 'abutment' ? 'نوع الدعامة' : 'نوع الطعم')", "'نوع الطعم'"),
  ('دعامةٌ منجزة على زرعةٍ مخطّطة تُقبل', 'j3', 'pp-implant-svc.js', "function isvOnImplantOnly(kind) { return kind === 'crown' || kind === 'abutment'; }", "function isvOnImplantOnly(kind) { return kind === 'crown'; }"),
  ('الدعامةُ تُعرض على السن المفقود', 'flow', 'pp-implant-svc.js', "  if (kind === 'abutment') return imp ? '' : 'الدعامةُ على زرعة تُسجَّل على سنٍّ مزروع';\n", ""),
  ('طعمُ السنخ يختفي من تلميح السن المزروع', 'j3', 'pp-implant-svc.js', "  if (sock.length) h +=", "  if (false) h +="),
  ('لا سؤالَ عن سبب الإزالة', 'j3', 'pp-dental.js', "  if (!implantRowsAllPlanned(num)) {\n    _rm = await implantRemovalAsk(num);", "  if (false) {\n    _rm = await implantRemovalAsk(num);"),
  ('زرعةٌ مخطّطة تُسأل عن سبب', 'j3', 'pp-dental.js', "  if (!implantRowsAllPlanned(num)) {\n    _rm = await implantRemovalAsk(num);", "  if (true) {\n    _rm = await implantRemovalAsk(num);"),
  ('الإلغاءُ عند السبب يُكمل الإزالة', 'j3', 'pp-dental.js', "    if (_rm === null) return;\n", ""),
  ('تاريخُ إزالةٍ بالمستقبل يُقبل', 'j3', 'pp-dental.js', "d > today || (placed && d < placed)", "(placed && d < placed)"),
  ('تاريخُ إزالةٍ قبل الزرع يُقبل', 'j3', 'pp-dental.js', "d > today || (placed && d < placed)", "d > today"),
  ('السببُ لا يُحفظ بسجل الزرعة', 'j3', 'pp-dental.js', "  var _rmOk = _rm ? await implantRemovalSave(num, _rm) : true;", "  var _rmOk = true;"),
  ('إزالةٌ بسببها تسأل عن حذف الجلسات المنجزة', 'j3', 'pp-dental.js', "followUpRemovedSessions(_imPl, _rm ? [] : _imDone,", "followUpRemovedSessions(_imPl, _imDone,"),
  ('«تصحيح تسجيل» يُسجَّل إزالةً', 'j3', 'pp-dental.js', "  if (i === 0) return false;\n", "  if (i === 0) return { reason: 'other', date: toDay(), note: '', placed: '' };\n"),
  ('«سبب آخر» بلا ملاحظة', 'j3', 'pp-dental.js', "  if (reason === 'other') {", "  if (false) {"),
  ('الملاحظةُ تُحفظ بفراغاتها', 'j3', 'pp-dental.js', "    note = String(t).replace(/\\s+/g, ' ').trim().slice(0, 200);", "    note = String(t);"),
  ('الإزالةُ تُنشئ سجلاً جديداً بدل ختم القائم', 'j3', 'pp-dental.js', "    if (open.length) {\n      res = await window.sb.from('implant_log').update(patch)", "    if (false) {\n      res = await window.sb.from('implant_log').update(patch)"),
  ('ختمُ السجل بلا قيد المريض', 'j3', 'pp-dental.js', ".update(patch).eq('owner_id', currentUser.id).eq('patient_id', patientId)", ".update(patch).eq('owner_id', currentUser.id)"),
  ('التوستُ لا يذكر حفظَ السبب', 'j3', 'pp-dental.js', "  else if (_rm) _fu.parts.unshift('حُفظ السبب: ' + implantRemovalReasonLabel(_rm.reason));\n", ""),
  ('بطاقةُ «الزرعات» ونافذةُ السجل لا تعلّمان الإزالة', 'j3', 'pp-dental.js', "  if (!r || !r.removed_at) return '';\n  var why = implantRemovalReasonLabel", "  return '';\n  var why = implantRemovalReasonLabel"),
  ('ملاحظةُ الإزالة تُحقن HTML', 'j3', 'pp-implant-file.js', "imfEsc(x.note)", "x.note"),
  ('موقعٌ أُزيلت زرعتُه يبقى «قيد التحضير»', 'j3', 'pp-implant-file.js', "      if (!later) state = 'removed';\n", ""),
  ('ملفُّ الزرع لا يعرض الزرعةَ المُزالة', 'j3', 'pp-implant-file.js', "  h += imfRemovedHtml(f);\n", ""),
  ('لا مرحلةَ «الدعامة مركّبة»', 'j3', 'pp-implant-file.js', "    else if (abut) stage = 'abutment';\n", ""),
  ('الفشلُ دائماً مبكر', 'j3', 'pp-implant-file.js', "var loaded = (!!rl && rl <= rr) || bases.some(", "var loaded = false && bases.some("),
  ('زرعةٌ جديدة ترث تاجَ المُزالة على المخطط', 'j3', 'pp-implant-svc.js', "    if (!r || String(r.tooth_num) !== tn || !r.removed_at) return;", "    return;"),
  ('زرعةٌ جديدة ترث جلسةَ المُزالة بالملف', 'j3', 'pp-implant-file.js', "    if (cur && cur.status === 'completed' && cur.date && cur.date < lastGone) { cur = null; placed = ''; }\n", ""),
  ('سببٌ بلا إنجليزية', 'j3', 'i18n-en.js', "'التهاب حول الزرعة': 'Peri-implantitis', ", ""),
  ('عنوانُ نافذة السبب بلا إنجليزية', 'j3', 'i18n-en.js', "    'سبب إزالة الزرعة': 'Why the implant is removed',", ""),
  ('المواعيد لا تحرس الدعامة', 'appt', 'appointments.html', "(t.implant_svc !== 'crown' && t.implant_svc !== 'abutment')", "t.implant_svc !== 'crown'"),
  ('التبويبُ ظاهرٌ دائماً', 'file', 'pp-implant-file.js', "  btn.style.display = has ? '' : 'none';", "  btn.style.display = '';"),
  ('التبويبُ لا يتبع الجلسات', 'file', 'patient-profile.html', "  if (typeof imfRefresh === 'function') imfRefresh();   /* ج2: ملفُّ الزرع يتبع الجلسات (ظهورُ التبويب", "  /* ج2: ملفُّ الزرع يتبع الجلسات (ظهورُ التبويب"),
  ('التبويبُ لا يتبع سجلَّ الزرعة', 'file', 'pp-dental.js', "  if (typeof imfRefresh === 'function') imfRefresh();   /* ج2: ملفُّ الزرع يقرأ سجلَّ الزرعة", "  /* ج2: ملفُّ الزرع يقرأ سجلَّ الزرعة"),
  ('لا قسمَ لمواقع التحضير', 'file', 'pp-implant-file.js', "    if (n && !seen[n] && !s.parent_id && imfSeen(s, hist)) prep[n] = 1;", ""),
  ('الرابطُ من البطاقة القديمة لا يفتح', 'file', 'patient-profile.html', "onclick=\"switchTab('implfile'); imfOpenTab();\" title=\"المرحلة", "onclick=\"void 0\" title=\"المرحلة"),
  ('الترتيبُ ليس برقم السن', 'file', 'pp-implant-file.js', "  return { implants: implants.sort(byN), sites: sites.sort(byN), removed: gone.sort(byN) };", "  return { implants: implants.reverse(), sites: sites, removed: gone };"),
  ('كلُّ علاجٍ على السن يدخل الملف', 'file', 'pp-implant-file.js', "  if (window.SyImplantSvc && k && k === window.SyImplantSvc.SOCKET_KEY) return 'socket';\n  return '';", "  if (window.SyImplantSvc && k && k === window.SyImplantSvc.SOCKET_KEY) return 'socket';\n  return 'extraction';"),
  ('المحطّاتُ كلُّها مضاءة', 'file', 'pp-implant-file.js', "    var key = d[0], date = m[key], on = !!date, note = '';", "    var key = d[0], date = m[key], on = true, note = '';"),
  ('بياناتُ الزرعة لا تُعرض', 'file', 'pp-implant-file.js', "  var r = f.log[0], spec = (r && typeof _implantSpecLine === 'function') ? _implantSpecLine(r) : '';", "  var r = f.log[0], spec = '';"),
  ('نوعُ الطعم لا يُعرض', 'file', 'pp-implant-file.js', "    var ml = (e.mat && window.SyImplantSvc) ? window.SyImplantSvc.matLabel(e.mat) : '';", "    var ml = '';"),
  ('الطبيبُ لا يُسمّى بالسطر', 'file', 'pp-implant-file.js', "  var prov = imfManyDoctors() ? imfProvName(e.provider_id) : '', labs", "  var prov = '', labs"),
  ('المدّةُ لا تُعرض', 'file', 'pp-implant-file.js', "  var ago = (f.days != null && (f.stage === 'healing' || f.stage === 'uncovered')) ? imfAgo(f.days) : '';", "  var ago = '';"),
  ('المدّةُ للمكتملة أيضاً', 'file', 'pp-implant-file.js', "  var ago = (f.days != null && (f.stage === 'healing' || f.stage === 'uncovered')) ? imfAgo(f.days) : '';", "  var ago = (f.days != null) ? imfAgo(f.days) : '';"),
  ('التالي لا يُعرض', 'file', 'pp-implant-file.js', "  h += imfNextHtml(f);", ""),
  ('طلبُ المخبر لا يُعرض', 'file', 'pp-implant-file.js', "  var labsBy = {};\n  (env.labs || []).forEach(", "  var labsBy = {};\n  ([]).forEach("),
  ('زرُّ المتابعة للمخطّطة', 'file', 'pp-implant-file.js', "(cur && cur.status === 'completed' && chart) ? cur.id :", "(cur && chart) ? cur.id :"),
  ('زرُّ السجل لموقعٍ بلا زرعة', 'file', 'pp-implant-file.js', "  if (f.chart) h += '<button type=\"button\" class=\"sy-act\" data-imf-act=\"log\"", "  if (true) h += '<button type=\"button\" class=\"sy-act\" data-imf-act=\"log\""),
  ('الملفُّ المفتوح لا يُعاد رسمُه', 'file', 'pp-implant-file.js', "    imfRender(false);\n  }\n}", "  }\n}"),
  ('التبويبُ لا يغادر حين يفرغ', 'file', 'pp-implant-file.js', "    if (!has && typeof switchTabByName === 'function') { switchTabByName('file'); return; }", ""),
  ('عمودان بالهاتف', 'file', 'patient-profile.css', "  .imf-grid{columns:1;}", ""),
  ('عمودٌ واحد بالحاسوب', 'file', 'patient-profile.css', ".imf-grid{columns:2;column-gap:14px;}", ".imf-grid{columns:1;column-gap:14px;}"),
  ('الإنجليزية: مرحلةٌ بلا نصّها', 'file', 'pp-implant-file.js', "    + (st ? imfChip(st.label, st.tone, st.en) : (f.state === 'removed'", "    + (st ? imfChip(st.label, st.tone) : (f.state === 'removed'"),
  ('الإنجليزية: المدّةُ عربية', 'file', 'pp-implant-file.js', " data-en=\"' + imfEsc(imfAgoEn(f.days)) + '\">' + imfEsc(ago)", ">' + imfEsc(ago)"),
  ('الإنجليزية: مفاتيحُ الملف غائبة', 'file', 'i18n-en.js', "    'بيانات الزرعة:': 'Implant data:', 'غير مسجّلة بعد': 'not recorded yet',\n", ""),
  ('الإنجليزية: الموضعُ يبقى عربياً بالسطر المركّب', 'labels', 'i18n-en.js', "    'موقع الزرعة': 'Implant site',\n", ""),
  ('الإنجليزية: الموضعُ يبقى عربياً بسؤال المتابعة', 'labels', 'i18n-en.js', ".replace(/موقع الزرعة (\\d\\d)/g, 'implant site $1')", ""),
  ('أسئلةُ المتابعة لا تجلب الموقع (أ)', 'labels', 'appt-followup.js', "arch, implant_site, date, provider_id, status, parent_id, followup_state')\n      .eq('doctor_id', a.doctor_id).eq('patient_id', a.patient_id)", "arch, date, provider_id, status, parent_id, followup_state')\n      .eq('doctor_id', a.doctor_id).eq('patient_id', a.patient_id)"),
  ('أسئلةُ المتابعة لا تجلب الموقع (ب)', 'labels', 'appt-followup.js', "select('id, type, treatment_key, tooth_num, quadrant, arch, implant_site, patient_id", "select('id, type, treatment_key, tooth_num, quadrant, arch, patient_id"),
  ('زيارةُ المتابعة لا تجلب موقعَ أساسيتها', 'labels', 'appointments.html', "select('id, type, tooth_num, surface, quadrant, arch, implant_site')", "select('id, type, tooth_num, surface, quadrant, arch')"),
  ('القوائمُ بلا اسم الموقع', 'labels', 'supabase-init.js', "    site: function (x) { var n = this.siteNum(x); return n ? 'موقع الزرعة ' + n : ''; },", "    site: function (x) { return ''; },"),
  ('الموقعُ من نصٍّ حر', 'labels', 'supabase-init.js', "((/^موقع الزرعة ([1-4][1-8])$/.exec(", "((/موقع الزرعة ([1-4][1-8])/.exec("),
  ('الموقعُ لجلسة سن', 'labels', 'supabase-init.js', "      if (!x || x.tooth_num) return '';\n      var n = (x.implant_site", "      if (!x) return '';\n      var n = (x.implant_site"),
  ('رقمُ موقعٍ بلا فحص', 'labels', 'supabase-init.js', "      return /^[1-4][1-8]$/.test(n) ? n : '';\n    },\n    /* «موقع الزرعة 36» أو", "      return n;\n    },\n    /* «موقع الزرعة 36» أو"),
  ('مرفقاتُ الموعد بالفك', 'labels', 'appt-modal.js', "        if (_site) toothPart = ' • ' + escapeHtml(_site);\n        else if (s.quadrant", "        if (s.quadrant"),
  ('منتقي الموعد بالفك', 'labels', 'appt-modal.js', "((typeof window !== 'undefined' && window.SyTooth && window.SyTooth.site) ? window.SyTooth.site(s) : '') || ALBL2[s.arch] || s.arch) + ')';   /* M281 */", "ALBL2[s.arch] || s.arch) + ')';"),
  ('منتقي الموعد الجديد بالفك', 'labels', 'appt-modal.js', "((typeof window !== 'undefined' && window.SyTooth && window.SyTooth.site) ? window.SyTooth.site(s) : '') || ALBL2[s.arch] || s.arch) + ')';   /* M281 — منتقي الموعد الجديد */", "ALBL2[s.arch] || s.arch) + ')';"),
  ('قائمةُ الموعد الجديد بالفك', 'labels', 'appt-modal.js', "(escapeHtml(((typeof window !== 'undefined' && window.SyTooth && window.SyTooth.site) ? window.SyTooth.site(s) : '')) || ALBL[s.arch] || escapeHtml(s.arch));   /* M281 */", "(ALBL[s.arch] || escapeHtml(s.arch));"),
  ('«خرج + إكمال» بالفك', 'labels', 'appt-time.js', "(((typeof window !== 'undefined' && window.SyTooth && window.SyTooth.site) ? window.SyTooth.site(s) : '') || ALBL[s.arch]);", "(ALBL[s.arch]);"),
  ('زيارةُ المتابعة بلا موقع أساسيتها', 'labels', 'appointments.html', ", implant_site: b.implant_site == null ? null : b.implant_site }) : s;", " }) : s;"),
  ('أسئلةُ المتابعة بالفك', 'labels', 'appt-followup.js', "    if (st) return st;\n", ""),
  ('تنبيهُ اللوحة بالفك', 'labels', 'fu-unbooked.js', "    if (st) return st;\n", ""),
  ('تنبيهُ اللوحة لا يجلب الموقع', 'labels', 'fu-unbooked.js', "tooth_num, quadrant, arch, implant_site, date, parent_id", "tooth_num, quadrant, arch, date, parent_id"),
  ('التقاريرُ بالفك', 'labels', 'provider-reports.html', "  if (_site) return '<span style=\"font-size:11px;color:var(--text-muted,#8da0bd);\">' + escapeHtml(_site) + '</span>';\n", ""),
  ('خطوةُ التكلفة تعرض كل الحالات', 'labels', 'pp-implant-svc.js', "  isvStatusOnly(true);\n", ""),
  ('الحصرُ يتسرّب بعد الإغلاق', 'labels', 'pp-implant-svc.js', "function isvClearPending() { pendingImplantSvc = null; isvMatBoxRemove(); isvStatusOnly(false); }", "function isvClearPending() { pendingImplantSvc = null; isvMatBoxRemove(); }"),
  ('التحديدُ المتعدد يرث سياقَ الخدمة', 'labels', 'pp-modules.js', "  if (window.SyImplantSvc) window.SyImplantSvc.clearPending();   /* M281: سياقُ خدمةِ موقع زرعٍ تُرك بإغلاق النافذة", "  if (false) window.SyImplantSvc.clearPending();   /* M281: سياقُ خدمةِ موقع زرعٍ تُرك بإغلاق النافذة"),
  ('قاعدةُ الإخفاء غائبة', 'labels', 'patient-profile.css', "#toothStatusPicker[data-isv] .status-opt:not([data-status=\"completed\"]):not([data-status=\"planned\"]){display:none;}", ""),
  ('السنُّ المزروع يبقى مقفلاً', 'flow', 'pp-dental.js', "    if (window.SyImplantSvc && window.SyImplantSvc.isTreatment(t)) return !isSupTooth(n) && window.SyImplantSvc.allowedOnTooth(t, n);", ""),
  ('الخدمةُ على كل سن', 'flow', 'pp-dental.js', "    if (window.SyImplantSvc && window.SyImplantSvc.isTreatment(t)) return !isSupTooth(n) && window.SyImplantSvc.allowedOnTooth(t, n);", "    if (window.SyImplantSvc && window.SyImplantSvc.isTreatment(t)) return true;"),
  ('التاجُ على المفقود', 'flow', 'pp-implant-svc.js', "  if (kind === 'crown') return imp ? '' : 'التاجُ على زرعة يُسجَّل على سنٍّ مزروع';", ""),
  ('الوهميُّ يقبلها', 'flow', 'pp-implant-svc.js', "  if (typeof isPonticTooth === 'function' && isPonticTooth(n)) return 'فوق الموقع جسر — خدمةُ موقع الزرع لموقعٍ مكشوف';", ""),
  ('الحفظُ بلا الموقع', 'flow', 'pp-implant-svc.js', "    implant_site: String(p.tooth)                        /* M281 */", "    implant_site: null"),
  ('الحفظُ بلا النوع', 'flow', 'pp-implant-svc.js', "  if (mat) payload.implant_mat = mat;                    /* M281 */", ""),
  ('الحفظُ بمسار المنطقة', 'flow', 'pp-dental.js', "  if (window.SyImplantSvc && window.SyImplantSvc.saveReady()) { await window.SyImplantSvc.save(cost, units, date, notes); return; }", ""),
  ('القائمةُ تذهب لمنتقي الفك', 'flow', 'pp-dental.js', "    window.SyImplantSvc.start(status, label, { tooth: _isTooth });\n    return;", "    window.__x = 1;"),
  ('تاجٌ منجز على زرعةٍ مخطّطة', 'flow', 'pp-implant-svc.js', "  if (isvOnImplantOnly(p.kind) && status === 'completed' && isvImplantPlanned(p.tooth)) {", "  if (false) {"),
  ('حقلُ النوع يتسرّب', 'flow', 'pp-dental.js', "  if (window.SyImplantSvc) window.SyImplantSvc.clearPending();   /* M281: سياقُ خدمةِ موقع زرعٍ متروك (وحقلُ «النوع») يُمحى مع كل فتحة */", ""),
  ('نوعُ الغشاء قائمةُ الطعم', 'flow', 'pp-implant-svc.js', "  membrane: [['resorbable', 'غشاء ممتص'], ['nonresorbable', 'غشاء غير ممتص']]", "  membrane: [['autograft', 'طعم ذاتي'], ['allograft', 'طعم بشري (Allograft)']]"),
  ('التلميحُ بلا سطر الخدمة', 'flow', 'pp-implant-svc.js', "  if (list.length) h += '<div class=\"tip-row\" data-isv-tip=\"services\">", "  if (false) h += '<div class=\"tip-row\" data-isv-tip=\"services\">"),
  ('شارةُ الجلسة تعود «الفك»', 'flow', 'patient-profile.html', "    } else if (window.SyImplantSvc && window.SyImplantSvc.isSession(s)) {   /* M281: خدمةُ موقع زرعة — سنُّها لا «الفك» */", "    } else if (false) {"),
  ('القوائمُ الأخرى تعرض «الفك»', 'flow', 'pp-denture.js', "  if (s && window.SyImplantSvc && window.SyImplantSvc.isSession(s)) return window.SyImplantSvc.where(s);", ""),
  ('طلبُ المخبر بلا موضع', 'flow', 'lab-slip.js', "    if (_is && ((sess.arch === 'U') === (_is[1].charAt(0) === '1' || _is[1].charAt(0) === '2'))) return", "    if (false) return"),
  ('منتقي الفك يعرضها', 'flow', 'pp-dental.js', "return !_svcR(t) && !_bsvR(t) && !_isvR(t); })", "return !_svcR(t) && !_bsvR(t); })"),
  ('طلبُ المخبر بلا رقم السن', 'flow', 'pp-implant-svc.js', "      tooth_num: String(p.tooth),", ""),
  ('حفظُ المخبر لا يفتح الطلب', 'flow', 'pp-implant-svc.js', "  var openLab = (typeof _regOpenLabAfterSave !== 'undefined') && _regOpenLabAfterSave === true;", "  var openLab = false;"),
  ('الطعمُ متعددُ الزيارات افتراضاً', 'flow', 'pp-followup.js', "  if (t && t.implant_svc) return t.implant_svc === 'crown';", ""),
  ('التاجُ جلسةٌ منتهية افتراضاً', 'flow', 'pp-followup.js', "  if (t && t.implant_svc) return t.implant_svc === 'crown';", "  if (t && t.implant_svc) return false;"),
  ('الغشاءُ غيرُ الممتص لا يفعّل المتابعة', 'flow', 'pp-implant-svc.js', "  cb.checked = sel.value === 'nonresorbable' || ", "  cb.checked = "),
  ('إنجازُ التاج لا يتحقق من الزرعة (البطاقة)', 'flow', 'patient-profile.html', "  if (_icWhy) { showToast(_icWhy); return; }", ""),
  ('إنجازُ التاج لا يتحقق من الزرعة (المواعيد)', 'appt', 'appointments.html', "  if (_icWhy) { showToast(_icWhy); return false; }", ""),
  ('زرعةٌ منجزة ترفض التاج', 'appt', 'appointments.html', "    if (imp.every(function (r) { return r.status === 'planned'; })) {", "    if (true) {"),
  ('الزرعةُ بالدفعة لا تُحتسب', 'appt', 'appointments.html', "    if (list.some(function (x) { return String(x.tooth_num || '') === site && apptIsImplantKey(x.treatment_key); })) continue;", ""),
  ('الزرعةُ بتاجها دائماً', 'draw', 'pp-dental.js', "  return { old: false, crown: c || null };", "  return { old: true, crown: null };"),
  ('الموجودةُ مسبقاً تفقد تاجها', 'draw', 'pp-dental.js', "  if (!c && st !== 'completed' && st !== 'planned' && st !== 'referred') return { old: true, crown: null };\n", ""),
  ('المخطّطُ يُرسم منجزاً', 'draw', 'pp-implant-svc.js', "    var o = { st: st === 'completed' ? 'completed' : 'planned', key: s.treatment_key, id: s.id };", "    var o = { st: 'completed', key: s.treatment_key, id: s.id };"),
  ('كلُّ خدمةِ موقعٍ تاج', 'draw', 'pp-implant-svc.js', "    if (s.parent_id || isvKind(t) !== kind) continue;", "    if (s.parent_id) continue;"),
  ('التاجُ بلون الزرعة', 'draw', 'pp-dental.js', "    crownColor = (T_FILL && T_FILL[_icr.key]) || implantColor;", "    crownColor = implantColor;"),
  ('الإطباقي لا يبهت', 'draw', 'pp-dental.js', "  var _occNoCrown = !!(_oicv && !_oicv.old && !_oicv.crown);", "  var _occNoCrown = false;"),
  ('الإطباقي بلا تاج', 'draw', 'pp-dental.js', "    if (_oicv && !_oicv.old && _oicv.crown) { var _ocC", "    if (false) { var _ocC"),
  ('حقلُ نوع الطعم لا يظهر', 'draw', 'pp-dental.js', "  if (window.SyImplantSvc && window.SyImplantSvc.socketBox) window.SyImplantSvc.socketBox(status);", ""),
  ('نوعُ الطعم لا يُحفظ', 'draw', 'pp-dental.js', "    if (_sgMat) _toothPayload.implant_mat = _sgMat;", ""),
  ('حقلُ النوع لكل علاج', 'draw', 'pp-implant-svc.js', "  if (key === ISV_SOCKET_KEY && window.__batchMode !== true && !window.__historyMode) isvMatBoxRender('graft');", "  if (window.__batchMode !== true && !window.__historyMode) isvMatBoxRender('graft');"),
  ('شريحةُ نوع الطعم غائبة', 'draw', 'patient-profile.html', """      if (_sgm) whereBadge += ' <span class="sess-chip tone tone-cyan" title="' + _sgm + '">' + _sgm + '</span>';""", ""),
  ('الخدماتُ الست تُحذف', 'guard', 'treatments.html', "  if (key === 'socket-graft' || (!!t.implant_svc && tp === 'arch')) return true;", "  if (key === 'socket-graft') return true;"),
  ('حفاظُ السنخ يُحذف', 'guard', 'treatments.html', "  if (key === 'socket-graft' || (!!t.implant_svc && tp === 'arch')) return true;", "  if (!!t.implant_svc && tp === 'arch') return true;"),
  ('البوابةُ تعرض الفك', 'portal', 'portal.html', "  if (it.site && /^[1-4][1-8]$/.test(String(it.site))) return 'موقع الزرعة ' + String(it.site);", ""),
  ('التاجُ بترتيب العيادة لا أولاً', 'window', 'pp-dental.js', "  if (_isr.length > 1) _isr = _isr.filter(function (t) { return t.implant_svc === 'crown'; }).concat(", "  if (false) _isr = _isr.filter(function (t) { return t.implant_svc === 'crown'; }).concat("),
  ('الزرعةُ تفتح على الشائع', 'window', 'pp-dental.js', "      if (_isT) _txTab = _isT.category || 'other';", ""),
  ('كلُّ سنٍّ يفتح على خدمات الموقع', 'window', 'pp-dental.js', "    if (isAlreadyImplant && window.SyImplantSvc && window.SyImplantSvc.isTreatment) {", "    if (window.SyImplantSvc && window.SyImplantSvc.isTreatment) {"),
  ('لا اقتراحَ بعد «تركيب التاج»', 'window', 'pp-followup.js', "  if (_icOffer) { setTimeout(function () { window.SyImplantSvc.offerCrown(_icOffer, last ? null : base.id); }, 0); return; }", ""),
  ('الاقتراحُ لكل خطوة', 'window', 'pp-implant-svc.js', " || !ISV_CROWN_STEP.test(window.SyFuSteps ? window.SyFuSteps.canon(step) : String(step || ''))) return null;", ") return null;"),
  ('الاقتراحُ والتاجُ منجز', 'window', 'pp-implant-svc.js', "  if (c && c.st === 'completed') return null;\n  if (c && c.st === 'planned') return { tooth: n, plannedId: c.id };", "  if (c && c.st === 'planned') return { tooth: n, plannedId: c.id };"),
  ('تاجٌ مخطّط يُسجَّل فوقه تاجٌ ثانٍ', 'window', 'pp-implant-svc.js', "  if (c && c.st === 'planned') return { tooth: n, plannedId: c.id };", ""),
  ('الرفضُ يُسقط سؤالَ الزيارة التالية', 'window', 'pp-implant-svc.js', "  if (!yes) { if (nextBaseId && typeof fuAskNext === 'function') fuAskNext(nextBaseId); return false; }", "  if (!yes) return false;"),
  ('القبولُ لا يفتح خطوةَ التاج', 'window', 'pp-implant-svc.js', "  isvStart(offer.tr.id, offer.tr.name, { tooth: offer.tooth });\n  return true;", "  return true;"),
  ('التاجُ يُنجز بلا زرعة (البطاقة)', 'removal', 'pp-implant-svc.js', "  if (!isvIsImplantSite(n)) return kd === 'crown'", "  if (false) return kd === 'crown'"),
  ('التاجُ يُنجز بلا زرعة (المواعيد)', 'appt', 'appointments.html', "    if (!imp.length) return _ab ? '🦴 السن '", "    if (false) return _ab ? '🦴 السن '"),
  ('الزرعةُ الجديدة ترث التاجَ القديم', 'removal', 'pp-implant-svc.js', "    if (since) { var born = Date.parse(s.created_at || '') || 0; if (born && born < since) continue; }", ""),
  ('تاجُ الزرعة نفسها يُهمل', 'removal', 'pp-implant-svc.js', "if (born && born < since) continue; }", "if (born && born <= since + 86400000) continue; }"),
  ('الإزالةُ لا تسأل عن التاج المخطّط', 'removal', 'pp-dental.js', "  if (window.SyImplantSvc && window.SyImplantSvc.plannedCrowns) _imPl = _imPl.concat(window.SyImplantSvc.plannedCrowns(num));", ""),
  ('المخطّطةُ تتكرّر بلا سؤال', 'removal', 'pp-implant-svc.js', "    if (dupe) {", "    if (false) {"),
  ('«أنجز المخطّطة» يسجّل جديدة', 'removal', 'pp-implant-svc.js', "      if (pick === 0) {", "      if (pick === 9) {"),
  ('السؤالُ للمخطّط أيضاً', 'removal', 'pp-implant-svc.js', "  if (status === 'completed') {\n    var dupe", "  if (true) {\n    var dupe"),
  ('الزرُّ المكرّر يعود لنافذة السن', 'flow', 'pp-dental.js', "  /* M279: «📏 أطوال الأقنية»", "  if (!isSupTooth(n) && isImplant(n)) _special = '<button class=\"topt isv-open\" onclick=\"isvFromTooth(' + n + ')\">🦴 خدمة على موقع الزرعة</button>' + _special;\n  /* M279: «📏 أطوال الأقنية»"),
  ('قائمةُ النوع بلا ترجمة', 'looks', 'i18n-en.js', "'طعم حيواني (Xenograft)': 'Xenograft', ", ""),
  ('البلاطةُ لا تُطابَق', 'treat', 'treatments.html', "  if (tp === 'arch' && !sv && (ik === 'graft' || ik === 'membrane' || ik === 'sinus' || ik === 'soft' || ik === 'crown' || ik === 'abutment' || ik === 'other')) return 'implant_service';", ""),
  ('الحفظُ يُسقط الوسم', 'treat', 'treatments.html', "      if (window.__m281T) insertPayload.implant_svc = implantKindForSave(pickedTarget);  // M281-gated", ""),
  ('الوسمُ على كل علاج', 'treat', 'treatments.html', "  if (ui !== 'implant_service') return null;\n", ""),
  ('الاسمُ يقترح زرعةً أو تاجاً', 'treat', 'treatments.html', "  [/(?:طعم|غشاء|تاج|تلبيس|دعام).*زرع", "  [/(?:xx).*زرع"),
  ('النوعُ لا يتبع الاسم', 'treat', 'treatments.html', "  if (/غشاء|membran/.test(n)) return 'membrane';", ""),
  ('البلاطةُ ظاهرةٌ قبل الترحيل', 'treat', 'treatments.html', "  for (var i = 0; i < ts.length; i++) ts[i].style.display = window.__m281T ? '' : 'none';", ""),
]
def run(name, b):
    if name == 'looks' and SELF: return sc_looks(b, [('phone', 'dark', 'en')])
    return SCEN[name](b)
def launch(pw):
    try: return pw.chromium.launch()
    except Exception:
        return pw.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])

with sync_playwright() as pw:
    b = launch(pw)
    only = [a for a in sys.argv[1:] if a in SCEN]
    if not SELF:
        for name in (only or list(SCEN)):
            try: run(name, b)
            except Exception as e: ok(name + ': السيناريو أكمل بلا استثناء', False, repr(e)[:300])
        b.close()
        for f in FAILS: print('FAIL', f)
        print(('✅' if not FAILS else '❌') + ' مثبت خدمات موقع الزرع على الصفحات الحقيقية: ' + str(N[0] - len(FAILS)) + '/' + str(N[0]))
        sys.exit(0 if not FAILS else 1)
    if only: MUTANTS = [m for m in MUTANTS if m[1] in only]
    dead = [t for t, sc, f, a, r in MUTANTS if open(os.path.join(ROOT, f), encoding='utf-8').read().count(a) != 1]
    if dead:
        for t in dead: print('  ✗ طفرةٌ بلا مرساةٍ فريدة:', t)
        print('❌ مثبت خدمات موقع الزرع: %d طفرة بلا مرساة' % len(dead)); sys.exit(1)
    bit = 0
    for title, scen, fname, a, r in MUTANTS:
        MUT.clear(); MUT[fname] = (a, r); FAILS.clear(); N[0] = 0
        try: run(scen, b)
        except Exception as e: FAILS.append('exception ' + repr(e)[:120])
        while CTXS:
            try: CTXS.pop().close()
            except Exception: pass
        if FAILS: bit += 1
        else: print('  ✗ طفرةٌ لم تعضّ:', title)
    b.close()
    print(('✅' if bit == len(MUTANTS) else '❌') + ' مثبت خدمات موقع الزرع على الصفحات الحقيقية: %d/%d طفرات تعضّ' % (bit, len(MUTANTS)))
    sys.exit(0 if bit == len(MUTANTS) else 1)
