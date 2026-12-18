#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""M279 — «أطوال الأقنية» على بطاقة المريض الحقيقية بمتصفحٍ حقيقي فوق القاعدة الوهمية (e2e/backend.py).
  flow   — السطرُ تحت جلسة المعالجة اللبية وحدها (لا الحشوة ولا الوتد) · النافذةُ بأقنية السن المعالَجة · الطولُ بأرقامٍ عربية ·
           الاقتراحُ بكبسة (MM) · «＋ قناة إضافية» بجذرها وجهتها (DL ⇒ D صارت DB) · الحفظُ بالدالّة الذرّية (الحمولة) · الملخّصُ
           بالسطر والتلميح وزرّ نافذة السن · التعديلُ بفحص «لم يتغيّر» · الطولُ الخاطئ والكبير · الإغلاقُ بلا حفظ · بطاقةٌ تغيّرت
           من جهازٍ آخر · حذفُ البطاقة · حذفُ آخر جلسةٍ لبية يقول إن البطاقة تُحذف معها
  upper  — رحى علوية: MB · DB · P (حنكية لا لسانية) · اقتراحُ MB2
  modes  — وضعُ القراءة: النافذةُ تُعرض والحفظُ مخفي · الجدولُ غائب ⇒ لا سطرَ ولا زرّ · بلا اتصال ⇒ لا كتابة
  looks  — حاسوب فاتح عربي · هاتف داكن إنجليزي: النافذةُ والصفوفُ داخل الشاشة · لا نصَّ عربياً متبقٍّ بالإنجليزية · بلا أخطاء
--self-test: كلُّ طفرةٍ (ملفٌ يُخدَّم معدَّلاً) يجب أن تُسقط سيناريو."""
import os, sys, json, time, uuid
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'e2e'))
try:
    from playwright.sync_api import sync_playwright
except ImportError:
    print('⏭️  playwright غير مثبت — تخطّي مثبت أطوال الأقنية'); sys.exit(0)
from backend import *
SELF = '--self-test' in sys.argv
PORT = 8874 + (1 if SELF else 0)
serve(PORT)
BASE = 'http://127.0.0.1:%d/' % PORT
FAILS, N, CTXS, MUT = [], [0], [], {}
SHOTS = os.environ.get('CN_SHOTS')
class Bite(Exception): pass
def ok(tag, c, info=''):
    N[0] += 1
    if not c:
        FAILS.append(tag + (' — ' + str(info)[:300] if info != '' else ''))
        if SELF: raise Bite(tag)

def now_ts(): return time.strftime('%Y-%m-%dT%H:%M:%S', time.gmtime()) + '.%06d+00:00' % (int(time.time() * 1e6) % 1000000)

def mk_db(missing=False):
    db = base_db()
    for r in db.t['treatments']:
        for k in ('root_post', 'denture_svc', 'multi_visit', 'pulpotomy', 'material', 'bridge_svc'): r.setdefault(k, None)
        r.setdefault('accepts_units', False)
    def ts(tooth, sf, key, st='completed'):
        return {'doctor_id': UID, 'patient_id': 'P1', 'tooth_num': str(tooth), 'surface': sf, 'treatment_key': key, 'status': st, 'provider_id': 'D0', 'review_at': None, 'unit_id': None}
    db.t['teeth_status'] = [ts(36, 'R1R2', 'custom_1797065783502'), ts(36, 'P1', 'custom_1783255139568'), ts(16, 'R1R2R3', 'custom_1797065783502'), ts(11, 'MOD', 'composite' if any(t['treatment_key'] == 'composite' for t in db.t['treatments']) else db.t['treatments'][0]['treatment_key'])]
    def ls(sid, tooth, sf, key, typ, date):
        return {'id': sid, 'doctor_id': UID, 'patient_id': 'P1', 'type': typ, 'treatment_key': key, 'description': 'السن رقم %s — %s' % (tooth, typ), 'cost': 100000, 'date': date,
                'notes': None, 'tooth_num': str(tooth), 'surface': sf, 'status': 'completed', 'provider_id': 'D0', 'currency': 'SYP', 'created_at': date + 'T09:00:00Z', 'parent_id': None, 'followup_state': None}
    db.t['ledger_sessions'] = [ls('S36', 36, 'R1R2', 'custom_1797065783502', 'معالجة لبية ارحاء', '2026-12-10'),
                               ls('S36P', 36, 'P1', 'custom_1783255139568', 'وتد فايبر', '2026-12-11'),
                               ls('S16', 16, 'R1R2R3', 'custom_1797065783502', 'معالجة لبية ارحاء', '2026-12-09'),
                               ls('S46', 46, 'R1', 'custom_1797065783502', 'معالجة لبية ارحاء', '2026-12-07'),
                               ls('S11', 11, 'MOD', db.t['teeth_status'][3]['treatment_key'], 'حشوة', '2026-12-08')]
    if missing:
        db.t['__missing'] = True
    else:
        db.t['tooth_canals'] = []
    def save(a):
        rows = db.t['tooth_canals']
        cur = next((r for r in rows if r['tooth_num'] == a['p_tooth'] and r['state'] == 'active'), None)
        if cur:
            if a.get('p_id') is None: return {'__error__': 'canals_exists'}
            if cur['id'] != a.get('p_id') or cur['updated_at'] != a.get('p_expect'): return {'__error__': 'canals_stale'}
        elif a.get('p_id') is not None: return {'__error__': 'canals_stale'}
        archived = None
        if cur and not a.get('p_new'):
            cur.update({'canals': a['p_canals'], 'method': a['p_method'], 'c_shaped': bool(a['p_c_shaped']), 'session_id': a['p_session'], 'provider_id': a['p_provider'],
                        'measured_on': a['p_on'], 'note': (a.get('p_note') or '').strip() or None, 'updated_at': now_ts()})
            row = cur
        else:
            if cur: cur.update({'state': 'previous', 'archived_at': now_ts()}); archived = cur['id']
            row = {'id': str(uuid.uuid4()), 'doctor_id': UID, 'patient_id': a['p_patient'], 'tooth_num': a['p_tooth'], 'state': 'active', 'canals': a['p_canals'], 'method': a['p_method'],
                   'c_shaped': bool(a['p_c_shaped']), 'session_id': a['p_session'], 'provider_id': a['p_provider'], 'measured_on': a['p_on'], 'note': (a.get('p_note') or '').strip() or None,
                   'archived_at': None, 'created_at': now_ts(), 'updated_at': now_ts()}
            rows.append(row)
        out = dict(row); out['archived'] = archived
        return out
    db.rpc['tooth_canals_save'] = save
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
    if db.t.get('__missing'):
        ctx.route('**/rest/v1/tooth_canals*', lambda rt: rt.fulfill(status=404, content_type='application/json', body=json.dumps({'code': 'PGRST205', 'message': "Could not find the table 'public.tooth_canals' in the schema cache"})))
    return ctx

def open_card(b, db, w=1366, h=768, theme='light', lang='ar', readonly=False):
    if readonly: db.rpc['my_subscription_state'] = {'level': 'read', 'plan': 'pro', 'status': 'expired'}
    ctx = ctx_for(b, db, w, h, theme, lang)
    p = ctx.new_page(); p.set_default_timeout(15000); errs = []
    p.on('pageerror', lambda e: errs.append(str(e)[:300]))
    p.goto(BASE + 'patient-profile.html?id=P1')
    p.wait_for_selector('#upperJaw [data-tooth-cell="16"] svg', timeout=20000)
    p.wait_for_timeout(600)
    p.evaluate("(function(){window.__toasts=[];var o=window.showToast;window.showToast=function(m){window.__toasts.push(String(m));return o&&o.apply(this,arguments);};})()")
    p.evaluate("switchTab && switchTab('sessions')")
    p.wait_for_timeout(250)
    return ctx, p, errs

def lines(p):
    return p.evaluate("""Array.from(document.querySelectorAll('#sessionsContent tr[data-test="pp-session-row"]')).map(function(tr){
        var l=tr.querySelector('.cn-line'); return {type:(tr.querySelector('.sess-type')||{}).textContent, line:l?l.textContent.trim():null, has:!!(l&&l.classList.contains('cn-has'))};})""")
def line_of(p, typ, nth=0):
    m = [x for x in lines(p) if (x['type'] or '').startswith(typ)]
    return m[nth] if len(m) > nth else None
def open_from_row(p, sid):
    p.evaluate("(s)=>{cnOpen(sessions.find(function(x){return x.id===s}).tooth_num, s)}", sid)
    p.wait_for_selector('#canalModal.open', timeout=8000); p.wait_for_timeout(250)
def rows(p):
    return p.evaluate("""Array.from(document.querySelectorAll('#canalModal .cn-row')).map(function(r){return {k:r.getAttribute('data-k'), ab:r.querySelector('.cn-name b').textContent.trim(),
        nm:r.querySelector('.cn-name > span').textContent.trim(), wl:r.querySelector('.cn-len').value, ref:r.querySelector('.cn-refsel').value};})""")
def chips(p): return p.evaluate("Array.from(document.querySelectorAll('#canalModal .cn-chip')).map(function(c){return c.textContent.trim();})")
def set_len(p, idx, v):
    p.fill('#canalModal .cn-len[data-idx="%d"]' % idx, v)
def dialog(p, which='ok'):
    p.wait_for_selector('.sy-dialog', timeout=8000)
    txt = p.inner_text('.sy-dialog')
    btns = p.query_selector_all('.sy-dialog .modal-foot button')
    (btns[-1] if which == 'ok' else btns[0]).click()
    p.wait_for_timeout(450)
    return txt
def rpc_calls(db): return [a for n, a in db.rpc_calls if n == 'tooth_canals_save']
def toasts(p): return p.evaluate('window.__toasts')

def sc_flow(b):
    db = mk_db(); ctx, p, errs = open_card(b, db)
    # ① the line: root-canal sessions only
    l36, l16, lp, l11 = line_of(p, 'معالجة لبية ارحاء', 0), line_of(p, 'معالجة لبية ارحاء', 1), line_of(p, 'وتد فايبر'), line_of(p, 'حشوة')
    ok('«📏 أطوال الأقنية» under both root-canal sessions', l36 and l16 and l36['line'] == '📏 أطوال الأقنية' and l16['line'] == '📏 أطوال الأقنية', lines(p))
    ok('no line under the fiber post or the filling', lp and lp['line'] is None and l11 and l11['line'] is None, lines(p))
    # ② the window: 36 → MB · ML · D (both roots), suggestions DL · MM
    open_from_row(p, 'S36')
    r = rows(p)
    ok('36 opens with MB · ML · D and the default references', [x['ab'] for x in r] == ['MB', 'ML', 'D'] and [x['ref'] for x in r] == ['MBC', 'MLC', 'DBC'], r)
    ok('names read the jaw: الإنسية اللسانية (lower) · root names', 'الإنسية اللسانية' in r[1]['nm'] and 'الجذر الإنسي' in r[0]['nm'] and 'الجذر الوحشي' in r[2]['nm'], [x['nm'] for x in r])
    ch = chips(p)
    ok('suggestions: ＋ DL · ＋ MM · ＋ قناة إضافية', ch == ['＋ DL', '＋ MM', '＋ قناة إضافية'], ch)
    title = p.inner_text('#cnTitle')
    ok('title names the tooth', title == 'أطوال الأقنية — السن 36', title)
    # ③ lengths (Arabic digits), MM by chip, DL by the picker on the distal root
    set_len(p, 0, '٢١٫٥'); set_len(p, 1, '21'); set_len(p, 2, '20')
    p.click('#canalModal .cn-chip:has-text("MM")'); p.wait_for_timeout(200)
    r = rows(p)
    ok('MM added between ML and D — typed lengths kept across the redraw', [x['ab'] for x in r] == ['MB', 'ML', 'MM', 'D'] and [x['wl'] for x in r] == ['21.5', '21', '', '20'], r)
    p.click('#canalModal .cn-chip-any'); p.wait_for_selector('#cnPkSide')
    p.select_option('#cnPkSide', 'DL'); p.wait_for_timeout(100)
    rt = p.eval_on_selector('#cnPkRoot', 'e=>e.value')
    ok('the picker puts DL on the distal root by itself', rt == 'R2', rt)
    p.click('#canalModal .cn-pk-add'); p.wait_for_timeout(200)
    r = rows(p)
    ok('DL added: the distal canal becomes DB', [x['ab'] for x in r] == ['MB', 'ML', 'MM', 'DB', 'DL'] and r[3]['wl'] == '20', r)
    set_len(p, 4, '19.5')
    p.fill('#cnNote', ' انحناء بالإنسية ')
    p.select_option('#cnMethod', 'both')
    p.click('#cnSaveBtn'); p.wait_for_timeout(900)
    calls = rpc_calls(db); a = calls[-1] if calls else {}
    ok('saved through tooth_canals_save once', len(calls) == 1, calls)
    ok('payload: tooth · session · first card · lengths · references · method',
       a.get('p_tooth') == '36' and a.get('p_session') == 'S36' and a.get('p_id') is None and a.get('p_expect') is None and a.get('p_method') == 'both' and a.get('p_new') is False
       and [(c['s'], c['i'], c.get('wl'), c.get('ref')) for c in a.get('p_canals', [])] == [('MB', 1, 21.5, 'MBC'), ('ML', 1, 21, 'MLC'), ('MM', 1, None, 'MBC'), ('DB', 1, 20, 'DBC'), ('DL', 1, 19.5, 'DLC')]
       and a.get('p_provider') == 'D0' and a.get('p_on') == '2026-12-10', a)
    ok('window closed, toast', not p.evaluate("document.getElementById('canalModal').classList.contains('open')") and '✅ تم حفظ أطوال أقنية السن 36' in toasts(p), toasts(p))
    l36 = line_of(p, 'معالجة لبية ارحاء', 0)
    ok('the line now shows the lengths', l36 and l36['has'] and l36['line'] == '📏MB 21.5 · ML 21 · DB 20 · DL 19.5 مم', l36)
    tip = p.evaluate("document.querySelector('[data-tooth-cell=\"36\"] .tooth-tip').textContent")
    ok('tooth tooltip shows the lengths', 'أطوال الأقنية:' in tip and 'MB 21.5 · ML 21 · DB 20 · DL 19.5 مم' in tip, tip[-160:])
    p.evaluate("openToothModal('36','R1')"); p.wait_for_selector('#toothModal.open'); p.wait_for_timeout(250)
    bt = p.evaluate("(function(){var b=document.querySelector('#toothModal .cn-open'); if(!b) return null; var box=document.querySelector('#toothModal .modal-box').getBoundingClientRect(), r=b.getBoundingClientRect(); return {t:b.textContent.trim(), inside:r.left>=box.left-1&&r.right<=box.right+1&&r.width>0};})()")
    ok('tooth window: «📏 أطوال الأقنية» with the summary, inside the window', bt and bt['inside'] and bt['t'].startswith('📏 أطوال الأقنية') and 'MB 21.5' in bt['t'], bt)
    p.click('#toothModal .cn-open'); p.wait_for_selector('#canalModal.open'); p.wait_for_timeout(250)
    ok('opening from the tooth window closes it and shows the saved card', not p.evaluate("document.getElementById('toothModal').classList.contains('open')") and [x['wl'] for x in rows(p)] == ['21.5', '21', '', '20', '19.5']
       and p.input_value('#cnNote') == 'انحناء بالإنسية', rows(p))
    # ④ a bad length · a long length · close without saving
    set_len(p, 2, '45'); p.click('#cnSaveBtn'); p.wait_for_timeout(400)
    ok('a length out of range is refused before any write', len(rpc_calls(db)) == 1 and any('⚠️ طول القناة MM غير صحيح' in t for t in toasts(p)), toasts(p)[-1:])
    set_len(p, 2, '31'); p.click('#cnSaveBtn')
    txt = dialog(p, 'cancel')
    ok('over 30 mm asks first (cancel = no write)', 'الطول أكبر من 30 مم على: MM 31' in txt and len(rpc_calls(db)) == 1, txt)
    p.click('#canalModal .modal-head .modal-close'); txt = dialog(p, 'cancel')
    ok('✕ with unsaved changes asks · «متابعة التعديل» keeps the window', 'لم تُحفظ التعديلات' in txt and p.evaluate("document.getElementById('canalModal').classList.contains('open')"), txt)
    set_len(p, 2, '20.5'); p.click('#cnSaveBtn'); p.wait_for_timeout(900)
    a = rpc_calls(db)[-1]
    card = db.t['tooth_canals'][0]
    ok('edit: same card id with its updated_at (optimistic check)', len(rpc_calls(db)) == 2 and a.get('p_id') == card['id'] and a.get('p_expect') is not None and [c.get('wl') for c in card['canals']] == [21.5, 21, 20.5, 20, 19.5], a)
    # ⑤ changed on another device
    card['updated_at'] = now_ts()
    open_from_row(p, 'S36'); set_len(p, 0, '22'); p.click('#cnSaveBtn'); p.wait_for_timeout(900)
    ok('a card changed elsewhere is not overwritten: clear message, window stays', any('تغيّرت بطاقة هذا السن من جهاز آخر' in t for t in toasts(p)) and p.evaluate("document.getElementById('canalModal').classList.contains('open')") and card['canals'][0]['wl'] == 21.5, toasts(p)[-1:])
    p.click('#canalModal .modal-head .modal-close'); dialog(p, 'ok')
    ok('«إغلاق دون حفظ» closes', not p.evaluate("document.getElementById('canalModal').classList.contains('open')"))
    # ⑥ delete the card
    open_from_row(p, 'S36'); p.click('#cnDelBtn'); txt = dialog(p, 'ok'); p.wait_for_timeout(600)
    dels = [w for w in db.writes if w[0] == 'tooth_canals' and w[1] == 'DELETE']
    ok('delete card: asked, one DELETE by id, line back to «📏 أطوال الأقنية»', 'حذف أطوال أقنية السن 36 كلها؟' in txt and len(dels) == 1 and not db.t['tooth_canals']
       and line_of(p, 'معالجة لبية ارحاء', 0)['line'] == '📏 أطوال الأقنية', [txt, dels])
    aud = [w for w in db.writes if w[0] == 'audit_log' and w[1] == 'POST']
    kinds = [(x[2] if isinstance(x[2], dict) else x[2][0]).get('action_type') for x in aud]
    ok('activity log: «patient.canals» for each save and the delete', kinds.count('patient.canals') == 3, kinds)
    # ⑦ deleting the last root-canal session names the card
    open_from_row(p, 'S36'); set_len(p, 0, '21'); p.click('#cnSaveBtn'); p.wait_for_timeout(900)
    p.evaluate("()=>{delSession('S36')}"); txt = dialog(p, 'cancel')
    ok('deleting the last root-canal session of 36 says the card goes with it', 'بطاقة أطوال أقنية السن تُحذف معها.' in txt, txt)
    p.evaluate("()=>{delSession('S36P')}"); txt = dialog(p, 'cancel')
    ok('deleting the post session does not mention it', 'بطاقة أطوال' not in txt, txt)
    p.evaluate("()=>{delSession('S36')}"); dialog(p, 'ok'); p.wait_for_timeout(900)
    ok('after the delete the card is gone from the page (tooltip and tooth window)', p.evaluate("!SyCanals.cardOf('36') && !/أطوال الأقنية/.test(document.querySelector('[data-tooth-cell=\"36\"] .tooth-tip').textContent)"))
    ok('no page errors', not errs, errs)

def sc_upper(b):
    db = mk_db(); ctx, p, errs = open_card(b, db)
    open_from_row(p, 'S16')
    r = rows(p)
    ok('16: MB · DB · P (palatal), references MBC · DBC · MLC', [x['ab'] for x in r] == ['MB', 'DB', 'P'] and [x['ref'] for x in r] == ['MBC', 'DBC', 'MLC'] and 'الحنكية' in r[2]['nm'], r)
    ok('16: MB2 suggested', chips(p)[:1] == ['＋ MB2'], chips(p))
    p.click('#canalModal .cn-chip:has-text("MB2")'); p.wait_for_timeout(200)
    ok('MB2 added under MB with its name', [x['ab'] for x in rows(p)] == ['MB', 'MB2', 'DB', 'P'] and 'الإنسية الدهليزية الثانية' in rows(p)[1]['nm'], rows(p))
    ok('no C-shaped switch on an upper molar', p.query_selector('#cnCShape') is None)
    p.click('#canalModal .cn-more >> nth=0'); p.wait_for_timeout(150)
    p.select_option('#canalModal .cn-f[data-idx="0"]', '25'); p.select_option('#canalModal .cn-tp[data-idx="0"]', '0.06'); p.select_option('#canalModal .cn-stsel[data-idx="1"]', 'calc')
    set_len(p, 0, '20'); p.click('#cnSaveBtn'); p.wait_for_timeout(900)
    a = rpc_calls(db)[-1]
    c0 = a['p_canals'][0]; c1 = a['p_canals'][1]
    ok('details saved: file #25 · taper .06 · MB2 calcified without a length', c0.get('f') == 25 and c0.get('tp') == 0.06 and c1.get('st') == 'calc' and 'wl' not in c1, a['p_canals'])
    open_from_row(p, 'S46')
    ok('46 treated on its mesial root only: the card starts with MB · ML, and D is offered back', [x['ab'] for x in rows(p)] == ['MB', 'ML'] and '＋ D' in chips(p), [rows(p), chips(p)])
    ok('no page errors', not errs, errs)

def sc_modes(b):
    db = mk_db(); db.t['tooth_canals'] = [{'id': 'C1', 'doctor_id': UID, 'patient_id': 'P1', 'tooth_num': '36', 'state': 'active', 'canals': [{'r': 'R1', 's': 'MB', 'i': 1, 'wl': 21}], 'method': None, 'c_shaped': False,
                                          'session_id': 'S36', 'provider_id': None, 'measured_on': '2026-12-10', 'note': None, 'archived_at': None, 'created_at': '2026-12-10T10:00:00Z', 'updated_at': '2026-12-10T10:00:00.123456+00:00'}]
    ctx, p, errs = open_card(b, db, readonly=True)
    ok('read-only: the line with lengths still shows; the empty «add» line hides', (line_of(p, 'معالجة لبية ارحاء', 0) or {}).get('has') and p.evaluate("getComputedStyle(Array.from(document.querySelectorAll('.cn-line')).filter(function(x){return !x.classList.contains('cn-has')})[0]).display") == 'none', lines(p))
    open_from_row(p, 'S36')
    vis = p.evaluate("({save:getComputedStyle(document.getElementById('cnSaveBtn')).display, del:getComputedStyle(document.getElementById('cnDelBtn')).display, len:document.querySelector('#canalModal .cn-len').disabled, chips:document.querySelectorAll('#canalModal .cn-chip').length})")
    ok('read-only: the card opens to read — no save, no delete, inputs disabled, no chips', vis['save'] == 'none' and vis['del'] == 'none' and vis['len'] and vis['chips'] == 0, vis)
    p.evaluate("()=>{cnSave()}"); p.wait_for_timeout(400)
    ok('read-only: cnSave writes nothing', not rpc_calls(db))
    ctx.close(); CTXS.remove(ctx)
    db = mk_db(missing=True); ctx, p, errs = open_card(b, db)
    ok('table missing: no line, no tooth button, page fine', all(x['line'] is None for x in lines(p)) and p.evaluate("(openToothModal('36','R1'), !document.querySelector('#toothModal .cn-open'))") and not errs, [lines(p), errs])
    ctx.close(); CTXS.remove(ctx)
    db = mk_db(); ctx, p, errs = open_card(b, db)
    open_from_row(p, 'S36'); set_len(p, 0, '21')
    p.context.set_offline(True); p.click('#cnSaveBtn'); p.wait_for_timeout(500); p.context.set_offline(False)
    ok('offline: clear message, no write', not rpc_calls(db) and any('يحتاج اتصالاً بالإنترنت' in t for t in toasts(p)), toasts(p)[-1:])
    ok('no page errors', not errs, errs)

def sc_looks(b, combos=(('desk', 'light', 'ar'), ('phone', 'dark', 'en'), ('phone', 'light', 'ar'), ('desk', 'dark', 'en'))):
    for dev, theme, lang in combos:
        w, h = (1366, 768) if dev == 'desk' else (390, 844)
        db = mk_db(); ctx, p, errs = open_card(b, db, w, h, theme, lang)
        open_from_row(p, 'S36')
        p.click('#canalModal .cn-chip-any'); p.wait_for_selector('#cnPkSide'); p.click('#canalModal .cn-more >> nth=0'); p.wait_for_timeout(500)
        geo = p.evaluate("""(function(){var box=document.querySelector('#canalModal .modal-box').getBoundingClientRect(), bad=[];
            document.querySelectorAll('#canalModal .cn-row, #canalModal .cn-row select, #canalModal .cn-row input, #canalModal .cn-row button, #canalModal .cn-picker select, #canalModal .modal-foot button').forEach(function(e){
              var r=e.getBoundingClientRect(), row=e.closest('.cn-row, .cn-picker'), rb=row?row.getBoundingClientRect():box; if(r.width>0 && (r.left<box.left-1||r.right>box.right+1||r.left<rb.left-1||r.right>rb.right+1)) bad.push(e.className||e.tagName);});
            return {bad:bad, boxW:box.width, vw:innerWidth, hs:document.querySelector('#canalModal .modal-body').scrollWidth-document.querySelector('#canalModal .modal-body').clientWidth};})()""")
        ok('%s/%s/%s: every row, field and button inside the window, no sideways scroll' % (dev, theme, lang), not geo['bad'] and geo['hs'] <= 1 and geo['boxW'] <= geo['vw'], geo)
        if lang == 'en':
            ar = p.evaluate("""(function(){var AR=/[\\u0600-\\u06FF]/, out=[]; var w=document.createTreeWalker(document.getElementById('canalModal'),4); var n;
               while((n=w.nextNode())){ if(AR.test(n.nodeValue)&&!n.parentNode.closest('[data-i18n-skip],option,textarea')) out.push(n.nodeValue.trim()); }
               document.querySelectorAll('#canalModal option').forEach(function(o){ if(AR.test(o.textContent) && !o.closest('#cnProv')) out.push('opt:'+o.textContent.trim()); });   /* أسماءُ الأطباء بيانات */
               document.querySelectorAll('#canalModal [title],#canalModal [placeholder],#canalModal [aria-label]').forEach(function(e){['title','placeholder','aria-label'].forEach(function(a){var v=e.getAttribute(a); if(v&&AR.test(v)) out.push(a+':'+v);});});
               return out;})()""")
            sess_opts = [x for x in ar if 'معالجة لبية ارحاء' in x]
            ok('%s/%s/%s: no Arabic left in the window (a treatment name from the catalogue aside)' % (dev, theme, lang), len(ar) == len(sess_opts), [x for x in ar if x not in sess_opts][:6])
            t = p.inner_text('#cnTitle')
            ok('%s/%s/%s: title in English' % (dev, theme, lang), t == 'Canal lengths — tooth 36', t)
        if SHOTS: p.screenshot(path=os.path.join(SHOTS, 'cn-%s-%s-%s.png' % (dev, theme, lang)))
        set_len(p, 0, '21'); set_len(p, 1, '20.5'); p.click('#canalModal .cn-picker .btn-cancel-m'); p.click('#cnSaveBtn'); p.wait_for_timeout(900)
        ln = p.evaluate("(function(){var l=document.querySelector('.cn-line.cn-has'); if(!l) return null; var td=l.closest('td').getBoundingClientRect(), r=l.getBoundingClientRect(); return {t:l.textContent.trim(), inside:r.left>=td.left-1&&r.right<=td.right+1};})()")
        ok('%s/%s/%s: saved line inside its cell' % (dev, theme, lang), ln and ln['inside'] and (('mm' in ln['t']) if lang == 'en' else ('مم' in ln['t'])), ln)
        dl = p.evaluate("(function(){var row=document.querySelector('.cn-line.cn-has').closest('tr'), d=row.querySelector('.sy-act-danger'); if(!d) return null; var r=d.getBoundingClientRect(), c=row.getBoundingClientRect(); return r.width>0 && r.left>=c.left-1 && r.right<=c.right+1;})()")
        ok('%s/%s/%s: the row\'s delete button stays inside its row' % (dev, theme, lang), dl, dl)
        if SHOTS: p.screenshot(path=os.path.join(SHOTS, 'cn-%s-%s-%s-row.png' % (dev, theme, lang)))
        open_from_row(p, 'S36')
        ft = p.evaluate("(function(){var box=document.querySelector('#canalModal .modal-box').getBoundingClientRect(); return Array.from(document.querySelectorAll('#canalModal .modal-foot button')).map(function(b){var r=b.getBoundingClientRect(); return {t:b.textContent.trim(), vis:r.width>0, in:r.left>=box.left-1&&r.right<=box.right+1&&r.bottom<=innerHeight+1};});})()")
        ok('%s/%s/%s: saved card — delete · cancel · save all visible inside the window' % (dev, theme, lang), len(ft) == 3 and all(x['vis'] and x['in'] for x in ft), ft)
        if SHOTS: p.screenshot(path=os.path.join(SHOTS, 'cn-%s-%s-%s-saved.png' % (dev, theme, lang)))
        ok('%s/%s/%s: no page errors' % (dev, theme, lang), not errs, errs)
        ctx.close(); CTXS.remove(ctx)

SCEN = {'flow': sc_flow, 'upper': sc_upper, 'modes': sc_modes, 'looks': sc_looks}
MUTANTS = [
  ('السطرُ تحت الوتد أيضاً', 'flow', 'pp-canals.js', "  if (tx && tx.root_post) return false;\n", ""),
  ('السطرُ لا يظهر', 'flow', 'patient-profile.html', "    if (window.SyCanals) detHtml += window.SyCanals.sessLine(s);", ""),
  ('الأقنيةُ الافتراضية كلُّ الجذور دوماً', 'upper', 'pp-canals.js', "  if (!roots || !roots.length || roots.length >= m.roots) return t;", "  return t;"),
  ('الطولُ العربي لا يُقرأ', 'flow', 'pp-canals.js', ".replace(/[٠-٩]/g,", ".replace(/[x]/g,"),
  ('الإضافةُ تمسح الأطوال المكتوبة', 'flow', 'pp-canals.js', "function cnAddPick(r, s, extra) {\n  cnSync();", "function cnAddPick(r, s, extra) {"),
  ('القناةُ الوحشية لا تنقسم', 'flow', 'pp-canals.js', "    onRoot[0].s = s.charAt(0) + CN_OPP[s.charAt(1)];", ""),
  ('المنتقي لا يقترح الجذر', 'flow', 'pp-canals.js', "  if (sel && rs) rs.value = cnRootForSide(_cnEdit.tooth, sel.value);", ""),
  ('الحفظُ بلا فحص التغيّر', 'flow', 'pp-canals.js', "p_expect: E.card ? E.card.updated_at : null,", "p_expect: null,"),
  ('الطولُ الكبير بلا سؤال', 'flow', 'pp-canals.js', "  if (big.length) {", "  if (false) {"),
  ('الإغلاقُ بلا سؤال', 'flow', 'pp-canals.js', "  if (_cnEdit && _cnEdit.dirty && !cnLockedView()) {", "  if (false) {"),
  ('الملخّصُ لا يظهر بالتلميح', 'flow', 'pp-dental.js', "  if (window.SyCanals) tipRows += window.SyCanals.tipRow(num);   /* M279: أطوالُ الأقنية */", ""),
  ('زرُّ نافذة السن غائب', 'flow', 'pp-dental.js', "  if (window.SyCanals) _special = window.SyCanals.toothBtn(n) + _special;", ""),
  ('تنبيهُ الحذف غائب', 'flow', 'patient-profile.html', "    _fuTail += '\\n\\nبطاقة أطوال أقنية السن تُحذف معها.';", ""),
  ('الذاكرةُ لا تتبع حذف الجلسة', 'flow', 'patient-profile.html', "  if (sess && window.SyCanals) window.SyCanals.afterSessionDelete(sess);   /* M279: البطاقةُ تتبع القاعدة */", ""),
  ('سجلُّ النشاط لا يُكتب', 'flow', 'pp-canals.js', "    window.logAudit('patient.canals', {\n      entityType: 'patient', entityId: patientId, patientId: patientId, patientName: (typeof patient !== 'undefined' && patient && patient.name) || '',\n      description: (E.card", "    (function(){})('patient.canals', {\n      entityType: 'patient', entityId: patientId, patientId: patientId, patientName: (typeof patient !== 'undefined' && patient && patient.name) || '',\n      description: (E.card"),
  ('العلويُّ «لسانية»', 'upper', 'pp-canals.js', "var a = up ? s.replace('L', 'P') : s;", "var a = s;"),
  ('MB2 لا يُقترح', 'upper', 'pp-canals.js', "push('R1', 'MB');             // MB2", ""),
  ('المبردُ لا يُحفظ', 'upper', 'pp-canals.js', "    var f = q('cn-f'); if (f) c.f = f.value ? parseInt(f.value, 10) : null;", ""),
  ('القراءةُ تحفظ', 'modes', 'pp-canals.js', "  var E = _cnEdit; if (!E) return;\n  if (window.SyDentSub && window.SyDentSub.blockReadOnly()) return;", "  var E = _cnEdit; if (!E) return;"),
  ('الاقتراحاتُ ظاهرةٌ بالقراءة', 'modes', 'pp-canals.js', "  if (!ro && E.canals.length < CN_MAX) {", "  if (E.canals.length < CN_MAX) {"),
  ('الجدولُ الغائب يكسر', 'modes', 'pp-canals.js', "    else if (r && r.error && cnIsMissingTable(r.error)) { _cnCards = []; _cnMissing = true; _cnFailed = false; }", ""),
  ('بلا اتصال يكتب', 'modes', 'pp-canals.js', "  if (window.navigator && window.navigator.onLine === false) { showToast('📡 حفظ أطوال الأقنية يحتاج اتصالاً بالإنترنت'); return; }", ""),
  ('الصفُّ يخرج من النافذة', 'looks', 'patient-profile.css', ".cn-row{display:grid;grid-template-columns:minmax(0,1.2fr) 104px minmax(0,1.15fr) 120px auto;", ".cn-row{display:grid;grid-template-columns:400px 300px 300px 300px auto;"),
  ('عنوانٌ بلا ترجمة', 'looks', 'i18n-en.js', "    'أطوال الأقنية': 'Canal lengths',\n", ""),
  ('«متكلسة» بلا ترجمة', 'looks', 'i18n-en.js', "    'متكلسة': 'Calcified',\n", ""),
]
def run(name, b):
    if name == 'looks' and SELF: return sc_looks(b, [('phone', 'dark', 'en'), ('desk', 'dark', 'en')])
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
            while CTXS:
                try: CTXS.pop().close()
                except Exception: pass
        b.close()
        for f in FAILS: print('FAIL', f)
        print(('✅' if not FAILS else '❌') + ' مثبت أطوال الأقنية على الصفحات الحقيقية: ' + str(N[0] - len(FAILS)) + '/' + str(N[0]))
        sys.exit(0 if not FAILS else 1)
    if only: MUTANTS = [m for m in MUTANTS if m[1] in only]
    dead = [t for t, sc, f, a, r in MUTANTS if open(os.path.join(ROOT, f), encoding='utf-8').read().count(a) != 1]
    if dead:
        for t in dead: print('  ✗ طفرةٌ بلا مرساةٍ فريدة:', t)
        print('❌ مثبت أطوال الأقنية: %d طفرة بلا مرساة' % len(dead)); sys.exit(1)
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
    print(('✅' if bit == len(MUTANTS) else '❌') + ' مثبت أطوال الأقنية على الصفحات الحقيقية: %d/%d طفرات تعضّ' % (bit, len(MUTANTS)))
    sys.exit(0 if bit == len(MUTANTS) else 1)
