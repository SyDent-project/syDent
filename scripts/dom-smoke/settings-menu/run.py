#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""مثبتُ قائمة الإعدادات الجانبية على الصفحة الحقيقية بمتصفحٍ حقيقي (خادمُ الذاكرة بـe2e/backend.py).
القائمة طبقةُ عرضٍ فوق حاويات الإعدادات الخمس: كلُّ صفحةٍ تُظهر أقسامَها وحدها، وكلُّ قسمٍ موجودٍ يُبلَغ من القائمة
(قسمٌ يضيفه عملٌ لاحق بلا تسجيله بـSTG_PAGES يُسقط هذا المثبت باسمه)، لا تمريرَ أفقياً ولا عنصرَ خارج الشاشة،
الهاتف والتابلت (حتى 1100px) يبدآن بالقائمة ثم الصفحة بزر رجوع، الروابطُ العميقة القديمة والجديدة تفتح صفحتها،
صفحةُ «قوالب الرسائل» تعرض قالباً واحداً في كل مرة والحفظُ منها يحمل القوالبَ كلَّها، والبحثُ يرشّح القائمة،
وبالإنجليزية لا يبقى حرفٌ عربي بالقائمة. --self-test: كلُّ طفرةٍ (الصفحةُ تُخدَّم معدَّلة) يجب أن تُسقطه."""
import os, sys, json, re
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'e2e'))
try:
    from playwright.sync_api import sync_playwright
except ImportError:
    print('⏭️  playwright غير مثبت — تخطّي مثبت قائمة الإعدادات'); sys.exit(0)
from backend import *
SELF = '--self-test' in sys.argv
PORT = 8872 + (1 if SELF else 0)
serve(PORT)
BASE = 'http://127.0.0.1:%d/' % PORT
F = []; N = [0]
MUT = [None]
class Bite(Exception): pass
def ok(tag, c, info=''):
    N[0] += 1
    if not c:
        F.append(tag + (' — ' + str(info)[:300] if info != '' else ''))
        if SELF: raise Bite(tag)
ROOT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', '..'))
VIS = """()=>[...document.querySelectorAll('.stg-view > .section')].filter(e=>e.getBoundingClientRect().height>0).map(e=>e.id)"""
ALLSEC = """()=>({direct:[...document.querySelectorAll('.stg-view > .section')].map(e=>e.id), all:document.querySelectorAll('.stg-view .section').length})"""
OVER = "()=>document.documentElement.scrollWidth - window.innerWidth"
def run(b, w, h, theme, lang):
    tag = '%d %s %s' % (w, theme, lang)
    db = base_db()
    db.t['clinic_settings'][0].update({'whatsapp_template': 'تذكير {patient_name}\nسطر 2\nسطر 3\nسطر 4\nسطر 5\nسطر 6\nسطر 7\nسطر 8\nسطر 9', 'whatsapp_recall_template': 'استدعاء RECALLX', 'whatsapp_birthday_template': 'ميلاد BDAYX',
                                       'whatsapp_installment_template': 'قسط INSTX', 'whatsapp_review_template': 'تقييم REVX', 'whatsapp_intake_template': 'استمارة INTX', 'whatsapp_portal_template': 'بوابة PORTX',
                                       'whatsapp_enabled': True, 'clinic_phone': '0944000000', 'portal_show_balance': False, 'portal_allow_changes': True})
    ctx = context(b, db, w, h, theme, lang)
    if MUT[0]:
        src = open(os.path.join(ROOT, 'settings.html'), encoding='utf-8').read()
        assert src.count(MUT[0][0]) == 1, 'mutant anchor: ' + MUT[0][0][:60]
        mutated = src.replace(MUT[0][0], MUT[0][1])
        ctx.route(re.compile(r'/settings\.html'), lambda r: r.fulfill(body=mutated, content_type='text/html; charset=utf-8'))
    pg = ctx.new_page(); errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.goto(BASE + 'settings.html'); pg.wait_for_selector('#stgShell'); pg.wait_for_timeout(1800)
    phone = w < 1101
    PAGES = {p['id']: p['secs'] for p in pg.evaluate('()=>STG_PAGES')}
    ok(tag + ' sixteen pages in the registry, one menu button each', len(PAGES) == 16 and pg.evaluate("()=>[...document.querySelectorAll('.stg-nav-btn')].map(b=>b.getAttribute('data-pg'))") == list(PAGES.keys()), list(PAGES.keys()))
    secs = pg.evaluate(ALLSEC)
    ok(tag + ' every section is a direct child of its view', len(secs['direct']) == secs['all'], secs)
    ok(tag + ' every section has an id', all(secs['direct']), secs['direct'])
    reg = set(x for v in PAGES.values() for x in v)
    ok(tag + ' every section is registered to a page', all(s in reg for s in secs['direct']), [s for s in secs['direct'] if s not in reg])
    if phone:
        st = pg.evaluate("()=>({nav:document.getElementById('stgSide').getBoundingClientRect().height>0, main:document.getElementById('stgMain').getBoundingClientRect().height>0})")
        ok(tag + ' phone opens on the menu', st['nav'] and not st['main'], st)
    else:
        st = pg.evaluate("()=>{const n=document.getElementById('stgSide').getBoundingClientRect(), m=document.getElementById('stgMain').getBoundingClientRect();return {nw:n.width, mw:m.width, side: Math.abs(n.top-m.top)<40, back:document.querySelector('.stg-back').getBoundingClientRect().height}}")
        ok(tag + ' desktop: menu beside the content, no back button', st['nw'] > 200 and st['mw'] > 500 and st['side'] and st['back'] == 0, st)
        ok(tag + ' desktop opens on profile', pg.evaluate(VIS) == PAGES['profile'], pg.evaluate(VIS))
    seen = set()
    for pid, want in PAGES.items():
        pg.evaluate("()=>{const s=document.getElementById('stgShell'); if(s.classList.contains('m-page')) settingsGo('menu')}") if phone else None
        btn = pg.locator('.stg-nav-btn[data-pg="%s"]' % pid)
        btn.click(); pg.wait_for_timeout(120)
        vis = pg.evaluate(VIS)
        exp = [s for s in want if s in vis] if set(vis) <= set(want) else None
        ok(tag + ' page %s shows only its sections' % pid, exp is not None and len(vis) >= 1, vis)
        seen |= set(vis)
        ok(tag + ' page %s: no sideways overflow' % pid, pg.evaluate(OVER) <= 1, pg.evaluate(OVER))
        ok(tag + ' page %s: hash and active button' % pid, pg.evaluate("()=>location.hash") == '#' + pid and pg.evaluate("(p)=>document.querySelectorAll('.stg-nav-btn.on').length===1 && document.querySelector('.stg-nav-btn.on').getAttribute('data-pg')===p", pid))
        if phone:
            st = pg.evaluate("()=>({nav:document.getElementById('stgSide').getBoundingClientRect().height>0, main:document.getElementById('stgMain').getBoundingClientRect().height>0, back:document.querySelector('.stg-back').getBoundingClientRect().height, crumb:document.getElementById('stgCrumb').textContent})")
            ok(tag + ' phone page %s: content only, back button ≥44px, crumb' % pid, st['main'] and not st['nav'] and st['back'] >= 44 and st['crumb'].strip() != '', st)
            # buttons inside visible sections stay inside the screen
            out = pg.evaluate("()=>[...document.querySelectorAll('.stg-view.on .section:not(.stg-hid) button, .stg-view.on .section:not(.stg-hid) input, .stg-view.on .section:not(.stg-hid) textarea')].filter(e=>{const r=e.getBoundingClientRect();return r.width>0&&(r.right>innerWidth+1||r.left<-1)}).map(e=>e.id||e.textContent.slice(0,20))")
            ok(tag + ' phone page %s: every control inside the screen' % pid, not out, out)
    present = set(s for s in secs['direct'] if pg.evaluate("(id)=>document.getElementById(id).style.display!=='none'", s))
    ok(tag + ' every present section was reachable from the menu', present <= seen, sorted(present - seen))
    # templates page
    if phone: pg.evaluate("()=>settingsGo('menu')")
    pg.locator('.stg-nav-btn[data-pg="templates"]').click(); pg.wait_for_timeout(150)
    TA = ['fTemplate', 'fBkConfirmTemplate', 'fBkReplyTemplate', 'fBkReminderTemplate', 'fRecallTemplate', 'fNoShowTemplate', 'fEarlierSlotTemplate', 'fBdayTemplate', 'fInstTemplate', 'fReviewTemplate', 'fIntakeTemplate', 'fPortalTemplate', 'fPortalContactTemplate', 'fLabReadyTemplate']
    chips = pg.evaluate("()=>[...document.querySelectorAll('#stgSecWa .stg-tpl-btn')].map(c=>c.getAttribute('data-tpl'))")
    ok(tag + ' templates: one chip per template', chips == TA, chips)
    visTA = "()=>[...document.querySelectorAll('#stgSecWa textarea')].filter(e=>e.getBoundingClientRect().height>0).map(e=>e.id)"
    ok(tag + ' templates: first template shown alone', pg.evaluate(visTA) == ['fTemplate'], pg.evaluate(visTA))
    hgt = pg.evaluate("()=>{const t=document.getElementById('fTemplate');return [t.getBoundingClientRect().height, t.scrollHeight, t.clientHeight]}")
    ok(tag + ' templates: shown textarea sized to its text', hgt[1] <= hgt[2] + 2, hgt)
    for t in TA:
        pg.locator('.stg-tpl-btn[data-tpl="%s"]' % t).click(); pg.wait_for_timeout(60)
        ok(tag + ' templates: chip %s shows its template alone' % t, pg.evaluate(visTA) == [t] and pg.evaluate("()=>document.querySelectorAll('#stgSecWa .stg-tpl-btn.on').length") == 1, pg.evaluate(visTA))
    for t in ('fBkConfirmTemplate', 'fPortalTemplate', 'fPortalContactTemplate', 'fLabReadyTemplate'):   # v1108: autoSizeTemplates covers them all — the shown box follows its text after a restore
        pg.locator('.stg-tpl-btn[data-tpl="%s"]' % t).click(); keepv = pg.input_value('#' + t)
        hh = pg.evaluate("(i)=>{const e=document.getElementById(i); e.value='س'; autoSizeTextarea(e); e.value=Array(14).fill('سطر').join('\\n'); autoSizeTemplates(); return [e.scrollHeight, e.clientHeight]}", t)
        ok(tag + ' templates: %s box follows its text' % t, hh[0] <= hh[1] + 2, hh)
        pg.evaluate("([i,v])=>{const e=document.getElementById(i); e.value=v; autoSizeTextarea(e)}", [t, keepv])
    setvis = pg.evaluate("()=>['fClinicPhone','fGReviewUrl','fHoursBefore','fRecallMonths','waSwitch'].filter(i=>document.getElementById(i).getBoundingClientRect().height>0)")
    ok(tag + ' templates: WhatsApp settings fields hidden here', setvis == [], setvis)
    ok(tag + ' templates: save · preview · restore visible', pg.evaluate("()=>[...document.querySelectorAll('#stgSecWa .wa-actions-row button')].filter(b=>b.getBoundingClientRect().height>0).length") == 3)
    ok(tag + ' templates: no sideways overflow', pg.evaluate(OVER) <= 1)
    # portal messages: same page, one message at a time, its own save
    PM = ['ptMsgCancelled', 'ptMsgRequested', 'ptMsgTooLate', 'ptMsgRejected', 'ptMsgMoved', 'ptMsgCancelOk']
    visPM = "()=>[...document.querySelectorAll('#portalSection textarea')].filter(e=>e.getBoundingClientRect().height>0).map(e=>e.id)"
    ok(tag + ' templates: one chip per portal message', pg.evaluate("()=>[...document.querySelectorAll('#portalSection .stg-tpl-btn')].map(c=>c.getAttribute('data-tpl'))") == PM)
    ok(tag + ' templates: first portal message shown alone', pg.evaluate(visPM) == ['ptMsgCancelled'], pg.evaluate(visPM))
    for t in PM:
        pg.locator('#portalSection .stg-tpl-btn[data-tpl="%s"]' % t).click(); pg.wait_for_timeout(60)
        ok(tag + ' templates: portal chip %s shows its message alone' % t, pg.evaluate(visPM) == [t], pg.evaluate(visPM))
    keep = pg.evaluate("()=>{const e=document.getElementById('ptMsgCancelOk'), v=e.value; e.value=''; document.activeElement && document.activeElement.blur(); return v}")
    pg.locator('#portalSection .wa-placeholder-pill').first.click(); pg.wait_for_timeout(60)
    ok(tag + ' templates: a placeholder goes into the message on screen', pg.evaluate("()=>document.getElementById('ptMsgCancelOk').value") == '{patient_first_name}', pg.evaluate("()=>document.getElementById('ptMsgCancelOk').value"))
    pg.evaluate("(v)=>{document.getElementById('ptMsgCancelOk').value=v}", keep)
    hid = pg.evaluate("()=>['ptAllowChanges','ptCancelMode','ptCutoff'].filter(i=>{const e=document.getElementById(i);return e && e.getBoundingClientRect().height>0})")
    ok(tag + ' templates: portal switches and selects are not here', hid == [], hid)
    ok(tag + ' templates: portal save and restore buttons visible', pg.evaluate("()=>document.getElementById('btnSavePortal').getBoundingClientRect().height>0 && document.querySelector('#portalSection [onclick*=restorePortalMsgs]').getBoundingClientRect().height>0"))
    # v1108: restoring the portal messages — asks first, says what it did, and never asks when there is nothing to restore
    RB, TST = pg.locator('#portalSection [onclick*=restorePortalMsgs]'), "()=>(document.getElementById('syToast')||{}).textContent||''"
    DLG = "()=>!!document.querySelector('.sy-dialog .btn-sy-ok')"
    pg.locator('#portalSection .stg-tpl-btn[data-tpl="ptMsgTooLate"]').click(); pg.wait_for_timeout(60)
    dflt = pg.evaluate("()=>{const D={ptMsgCancelled:DEFAULT_PORTAL_MSGS.cancelled,ptMsgRequested:DEFAULT_PORTAL_MSGS.requested,ptMsgTooLate:DEFAULT_PORTAL_MSGS.too_late,ptMsgRejected:DEFAULT_PORTAL_MSGS.rejected,ptMsgMoved:DEFAULT_PORTAL_MOVED_TPL,ptMsgCancelOk:DEFAULT_PORTAL_CANCEL_OK_TPL}; for(const k in D) document.getElementById(k).value=D[k]; return D.ptMsgTooLate}")
    RB.click(); pg.wait_for_timeout(300)
    ok(tag + ' portal restore: already default says so, no question', not pg.evaluate(DLG) and ('already use' if lang == 'en' else 'أصلاً') in pg.evaluate(TST), pg.evaluate(TST))
    pg.fill('#ptMsgTooLate', 'مهلة EDIT'); RB.click(); pg.wait_for_timeout(400)
    asked = pg.evaluate(DLG)
    ok(tag + ' portal restore: asks before dropping an edit', asked and pg.input_value('#ptMsgTooLate') == 'مهلة EDIT', pg.input_value('#ptMsgTooLate'))
    if asked:
        pg.locator('.sy-dialog .btn-sy-cancel').click(); pg.wait_for_timeout(300)
        ok(tag + ' portal restore: cancel keeps the edit', pg.input_value('#ptMsgTooLate') == 'مهلة EDIT')
        RB.click(); pg.wait_for_selector('.sy-dialog .btn-sy-ok'); pg.locator('.sy-dialog .btn-sy-ok').click(); pg.wait_for_timeout(300)
        ok(tag + ' portal restore: the default is back and it says «not saved yet»', pg.input_value('#ptMsgTooLate') == dflt and ('not saved yet' if lang == 'en' else 'لم تُحفظ بعد') in pg.evaluate(TST), pg.evaluate(TST))
    # a placeholder the message never fills: saving asks, «back» opens that template and saves nothing, «as it is» saves
    before = json.dumps(db.t['clinic_settings'][0], ensure_ascii=False); keepc = pg.input_value('#fBkConfirmTemplate')
    pg.evaluate("()=>{document.getElementById('fBkConfirmTemplate').value='تم {time} {booking_link}'}"); pg.locator('#btnSaveWa').click(); pg.wait_for_timeout(500)
    dt = pg.evaluate("()=>{const d=document.querySelector('.sy-dialog');return d?d.innerText:''}")
    ok(tag + ' unsupported placeholder: saving asks and names it', '{booking_link}' in dt and ('does not work in' in dt and 'Save as it is' in dt if lang == 'en' else 'رمز لا يعمل في' in dt and 'حفظ كما هو' in dt), dt)
    if dt:
        pg.locator('.sy-dialog .btn-sy-cancel').click(); pg.wait_for_timeout(400)
        ok(tag + ' unsupported placeholder: «back» saves nothing and opens the template', json.dumps(db.t['clinic_settings'][0], ensure_ascii=False) == before and pg.evaluate(visTA) == ['fBkConfirmTemplate'], pg.evaluate(visTA))
        pg.locator('#btnSaveWa').click(); pg.wait_for_selector('.sy-dialog .btn-sy-ok'); pg.locator('.sy-dialog .btn-sy-ok').click(); pg.wait_for_timeout(900)
        ok(tag + ' unsupported placeholder: «as it is» saves', db.t['clinic_settings'][0].get('whatsapp_booking_confirm_template') == 'تم {time} {booking_link}', db.t['clinic_settings'][0].get('whatsapp_booking_confirm_template'))
    pg.evaluate("(v)=>{document.getElementById('fBkConfirmTemplate').value=v}", keepc)
    pg.locator('#portalSection .stg-tpl-btn[data-tpl="ptMsgRejected"]').click(); pg.fill('#ptMsgRejected', 'رفض NEWREJ')
    pg.locator('#btnSavePortal').click(); pg.wait_for_timeout(900)
    prow = db.t['clinic_settings'][0]
    ok(tag + ' save from the templates page stores the portal message', 'NEWREJ' in json.dumps(prow, ensure_ascii=False), [k for k in prow if 'portal' in k])
    ok(tag + ' templates: no sideways overflow with both sections', pg.evaluate(OVER) <= 1)
    # the portal page keeps its settings and points to the templates page
    if phone: pg.evaluate("()=>settingsGo('menu')")
    pg.locator('.stg-nav-btn[data-pg="portal"]').click(); pg.wait_for_timeout(150)
    ok(tag + ' portal page: no message texts, switches present', pg.evaluate(visPM) == [] and pg.evaluate("()=>document.getElementById('ptAllowChanges').getBoundingClientRect().height>0 && document.getElementById('stgTplPickPortal').getBoundingClientRect().height===0"))
    pg.locator('#ptChangesBox a[href="#templates"]').click(); pg.wait_for_timeout(200)
    ok(tag + ' portal page: the pointer opens the templates page', pg.evaluate("()=>document.querySelector('.stg-nav-btn.on').getAttribute('data-pg')") == 'templates')
    pg.locator('#stgSecWa .stg-tpl-btn[data-tpl="fTemplate"]').scroll_into_view_if_needed()
    # edit a hidden-then-shown template and save: every template value reaches the database
    pg.locator('.stg-tpl-btn[data-tpl="fBdayTemplate"]').click()
    pg.fill('#fBdayTemplate', 'ميلاد NEWBDAY')
    db.writes.clear() if hasattr(db.writes, 'clear') else None
    pg.locator('#btnSaveWa').click(); pg.wait_for_timeout(900)
    row = db.t['clinic_settings'][0]
    ok(tag + ' save from the templates page keeps every template', row.get('whatsapp_birthday_template') == 'ميلاد NEWBDAY' and 'RECALLX' in (row.get('whatsapp_recall_template') or '') and 'PORTX' in (row.get('whatsapp_portal_template') or '') and 'INTX' in (row.get('whatsapp_intake_template') or '') and row.get('clinic_phone') == '0944000000',
       {k: row.get(k) for k in row if 'template' in k or k == 'clinic_phone'})
    # WhatsApp settings page
    if phone: pg.evaluate("()=>settingsGo('menu')")
    pg.locator('.stg-nav-btn[data-pg="wa"]').click(); pg.wait_for_timeout(150)
    ok(tag + ' wa: no template and no template chips', pg.evaluate(visTA) == [] and pg.evaluate("()=>document.getElementById('stgTplPick').getBoundingClientRect().height") == 0)
    setvis = pg.evaluate("()=>['fClinicPhone','fGReviewUrl','fHoursBefore','fRecallMonths','waSwitch'].filter(i=>document.getElementById(i).getBoundingClientRect().height>0)")
    ok(tag + ' wa: its five settings visible', len(setvis) == 5, setvis)
    ok(tag + ' wa: only the save button', pg.evaluate("()=>[...document.querySelectorAll('#stgSecWa .wa-actions-row button')].filter(b=>b.getBoundingClientRect().height>0).map(b=>b.id)") == ['btnSaveWa'])
    # the «تعديل» link under the WhatsApp number goes to the identity page
    pg.locator('#stgSecWa .cid-xref a').click(); pg.wait_for_timeout(250)
    ok(tag + ' «edit clinic name» link opens the identity page', pg.evaluate(VIS) == ['clinicIdentity'], pg.evaluate(VIS))
    # search
    if phone: pg.evaluate("()=>settingsGo('menu')")
    q = 'whatsapp' if lang == 'en' else 'واتساب'
    pg.fill('#stgSearch', q); pg.wait_for_timeout(80)
    vb = pg.evaluate("()=>[...document.querySelectorAll('.stg-nav-btn')].filter(b=>b.getBoundingClientRect().height>0).map(b=>b.getAttribute('data-pg'))")
    ok(tag + ' search narrows the menu', vb == ['wa'], vb)
    pg.fill('#stgSearch', 'zzzzqq'); pg.wait_for_timeout(80)
    ok(tag + ' search: empty note', pg.evaluate("()=>document.getElementById('stgEmpty').getBoundingClientRect().height>0 && [...document.querySelectorAll('.stg-nav-btn')].every(b=>b.getBoundingClientRect().height===0)"))
    pg.fill('#stgSearch', ''); pg.wait_for_timeout(80)
    ok(tag + ' search cleared: all 16 pages back', pg.evaluate("()=>[...document.querySelectorAll('.stg-nav-btn')].filter(b=>b.getBoundingClientRect().height>0).length") == 16)
    if lang == 'en':
        ar = pg.evaluate("()=>[...document.querySelectorAll('#stgSide *, .stg-back-row *, #stgTplPick *')].map(e=>[...e.childNodes].filter(n=>n.nodeType===3).map(n=>n.nodeValue).join('')+' '+(e.getAttribute('placeholder')||'')).filter(t=>/[\\u0600-\\u06FF]/.test(t))")
        ok(tag + ' English: no Arabic left in the menu, back row or template chips', not ar, ar)
    ok(tag + ' no JS errors', not errs, errs)
    # deep links
    links = [('apptTypes', 'appts'), ('productionGoalSection', 'money'), ('patientFlags', 'flags'), ('bridgeSection', 'extras'), ('clinic', 'identity'), ('account', 'profile'), ('advanced', 'maint'), ('danger', 'danger'), ('ai', 'ai'), ('fRecallTemplate', 'templates'), ('fClinicPhone', 'wa'), ('templates', 'templates')]
    for h, want in (links if (theme == 'light' and lang == 'ar') or MUT[0] else links[:2]):
        p2 = ctx.new_page(); p2.goto(BASE + 'settings.html#' + h); p2.wait_for_selector('#stgShell'); p2.wait_for_timeout(900)
        cur = p2.evaluate("()=>{const b=document.querySelector('.stg-nav-btn.on');return [b&&b.getAttribute('data-pg'), document.getElementById('stgShell').className, document.getElementById('stgMain').getBoundingClientRect().height>0]}")
        ok(tag + ' deep link #%s opens %s' % (h, want), cur[0] == want and cur[2], cur)
        if h == 'fRecallTemplate': ok(tag + ' deep link to a template shows it', p2.evaluate(visTA) == ['fRecallTemplate'], p2.evaluate(visTA))
        p2.close()
    ctx.close()


def run_readonly(b):
    """اشتراكٌ للقراءة فقط: حقولُ العيادة مجمَّدة بكل صفحات القائمة، والتنقّلُ والبحثُ والحسابُ تعمل."""
    tag = 'read-only'
    db = base_db(); db.rpc['my_subscription_state'] = {'level': 'read', 'plan': 'pro', 'status': 'expired'}
    ctx = context(b, db, 1366, 768, 'light', 'ar'); pg = ctx.new_page()
    pg.goto(BASE + 'settings.html'); pg.wait_for_selector('#stgShell'); pg.wait_for_timeout(2200)
    frozen = pg.evaluate("()=>['fClinicName','fClinicPhone','fTemplate','fPortalTemplate','fHoursBefore','bkNote'].map(i=>{const e=document.getElementById(i);return e?e.disabled:null})")
    ok(tag + ' clinic fields frozen on every page of the menu', all(v is True for v in frozen), frozen)
    ok(tag + ' menu search stays usable', pg.evaluate("()=>document.getElementById('stgSearch').disabled") is False)
    pg.locator('.stg-nav-btn[data-pg="templates"]').click(); pg.wait_for_timeout(150)
    pg.locator('.stg-tpl-btn[data-tpl="fInstTemplate"]').click(); pg.wait_for_timeout(80)
    ok(tag + ' pages and template chips still switch', pg.evaluate(VIS) == ['stgSecWa', 'portalSection'] and pg.evaluate("()=>[...document.querySelectorAll('#stgSecWa textarea')].filter(e=>e.getBoundingClientRect().height>0).map(e=>e.id)") == ['fInstTemplate'])
    pg.locator('.stg-nav-btn[data-pg="security"]').click(); pg.wait_for_timeout(120)
    ok(tag + ' sign-in page stays editable (password change)', pg.evaluate("()=>{const e=document.querySelector('#stgSecPassword input');return !!e && !e.disabled}"))
    ctx.close()

def main(combos):
    with sync_playwright() as pw:
        b = pw.chromium.launch()
        try:
            for c in combos: run(b, *c)
            if not SELF: run_readonly(b)
        finally:
            b.close()

if not SELF:
    main([(1366, 768, 'light', 'ar'), (1366, 768, 'dark', 'en'), (390, 844, 'light', 'ar'), (390, 844, 'dark', 'en'), (1024, 768, 'dark', 'ar'), (360, 740, 'light', 'en')])
    for f in F: print('FAIL ' + f)
    print(('✅' if not F else '❌') + ' قائمة الإعدادات الجانبية (متصفح حقيقي): %d/%d' % (N[0] - len(F), N[0]))
    sys.exit(1 if F else 0)

MUTANTS = [
    ('الأقسام لا تُخفى خارج صفحتها', '.stg-view > .section.stg-hid{display:none !important;}', '.stg-view > .section.stg-hid{}', (1366, 768, 'light', 'ar')),
    ('قسمٌ سقط من السجل', "secs: ['patientFlags'] }", "secs: [] }", (1366, 768, 'light', 'ar')),
    ('القوالب كلها ظاهرة معاً', '.section[data-stg-mode="tpl"] [data-stg-tpl]:not(.stg-tpl-on),', '', (1366, 768, 'light', 'ar')),
    ('رسائل البوابة تبقى بصفحة البوابة', '.section[data-stg-mode="set"] [data-stg-tpl],', '', (1366, 768, 'light', 'ar')),
    ('شريحة الرمز تُدرج في رسالةٍ مخفية', "      if (sec.id === 'portalSection' && taId) _ptMsgFocus = taId;   // شرائح الرموز تُدرج في الرسالة الظاهرة\n", '', (1366, 768, 'light', 'ar')),
    ('استعادةُ رسائل البوابة بلا سؤال', "if (!await SyDialog.confirm({ title: 'استعادة الافتراضي', message: 'استعادة رسائل البوابة الست", "if (false && !await SyDialog.confirm({ title: 'استعادة الافتراضي', message: 'استعادة رسائل البوابة الست", (1366, 768, 'light', 'ar')),
    ('استعادةُ رسائل البوابة صامتة', "showToast(unsaved ? ", "void (unsaved ? ", (1366, 768, 'light', 'ar')),
    ('مربعُ قالبٍ لا يُقاس بعد الاستعادة', "'fPortalContactTemplate','fLabReadyTemplate'].forEach", "'fPortalContactTemplate'].forEach", (1366, 768, 'light', 'ar')),
    ('حفظُ رمزٍ غير مدعوم بلا سؤال', "  if (!bad.length) return true;\n", "  return true;\n", (1366, 768, 'light', 'ar')),
    ('الهاتف لا يبدأ بالقائمة', '  .stg-shell.m-menu .stg-main{display:none;}', '', (390, 844, 'light', 'ar')),
    ('الهاتف يُبقي القائمة فوق الصفحة', '  .stg-shell.m-page .stg-side{display:none;}', '', (390, 844, 'light', 'ar')),
    ('اسم التبويب القديم لا يفتح صفحته', "stgPage(stgFind(v) ? v : (STG_FIRST[v] || 'profile'), { user: 1 });", "stgPage(stgFind(v) ? v : 'profile', { user: 1 });", (1366, 768, 'light', 'ar')),
    ('الرابط العميق القديم لا يفتح صفحته', "if (h && STG_FIRST[h]){ stgPage(STG_FIRST[h]); return; }", "", (1366, 768, 'light', 'ar')),
    ('البحث لا يرشّح', "btns[b].classList.toggle('stg-x', !hit);", "", (1366, 768, 'light', 'ar')),
]
bit = 0
for name, a, c, combo in MUTANTS:
    MUT[0] = (a, c); F[:] = []
    try:
        main([combo])
    except Bite:
        pass
    if F: bit += 1
    else: print('طفرةٌ لم تعضّ: ' + name)
print(('✅' if bit == len(MUTANTS) else '❌') + ' قائمة الإعدادات الجانبية — الطفرات: %d/%d' % (bit, len(MUTANTS)))
sys.exit(0 if bit == len(MUTANTS) else 1)
