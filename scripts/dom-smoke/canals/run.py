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
import os, sys, json, time, uuid, re
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'e2e'))
try:
    from playwright.sync_api import sync_playwright
except ImportError:
    print('⏭️  playwright غير مثبت — تخطّي مثبت أطوال الأقنية'); sys.exit(0)
from backend import *
SELF = '--self-test' in sys.argv
PORT = int(os.environ.get('CN_PORT', '8874')) + (1 if SELF else 0)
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

def mk_db(missing=False, j2=False):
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
    if j2:   # ج2: زيارةُ متابعة للمعالجة · جلسةُ «اعادة معالجة» أحدث · بطاقتان قائمتان (36 · 46)
        kid = ls('S36K', 36, None, None, 'معالجة لبية ارحاء', '2026-12-12'); kid.update({'tooth_num': None, 'surface': None, 'treatment_key': None, 'cost': 0, 'parent_id': 'S36', 'description': 'غسل أقنية'})
        db.t['ledger_sessions'][0]['followup_state'] = 'open'
        db.t['ledger_sessions'] += [kid, ls('S36R', 36, 'R1R2', 'custom_1783204794478', 'اعادة معالجة', '2026-12-16')]
        def card(cid, tooth, sid, canals, on):
            return {'id': cid, 'doctor_id': UID, 'patient_id': 'P1', 'tooth_num': tooth, 'state': 'active', 'canals': canals, 'method': 'eal', 'c_shaped': False, 'session_id': sid, 'provider_id': 'D0',
                    'measured_on': on, 'note': 'انحناء', 'archived_at': None, 'created_at': on + 'T10:00:00Z', 'updated_at': on + 'T10:00:00.123456+00:00'}
        db.t['tooth_canals'] = [card('C1', '36', 'S36', [{'r': 'R1', 's': 'MB', 'i': 1, 'wl': 21, 'ref': 'MBC', 'f': 25, 'tp': 0.06}, {'r': 'R1', 's': 'ML', 'i': 1, 'wl': 21}, {'r': 'R2', 's': 'D', 'i': 1, 'wl': 20, 'rx': True}], '2026-12-10'),
                                card('C46', '46', 'S46', [{'r': 'R1', 's': 'MB', 'i': 1, 'wl': 22.5}, {'r': 'R1', 's': 'ML', 'i': 1, 'wl': 22}], '2026-12-07')]
    if missing:
        db.t['__missing'] = True
    elif not j2:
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

def sc_looks(b, combos=(('desk', 'light', 'ar'), ('phone', 'dark', 'en'))):   # فاتح/داكن × عربي/إنجليزي × حاسوب/هاتف بتوليفتين تغطيان الأبعاد كلها (مدّة البوابة)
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

def sc_j2(b):
    db = mk_db(j2=True); ctx, p, errs = open_card(b, db)
    ctx.grant_permissions(['clipboard-read', 'clipboard-write'], origin=BASE.rstrip('/'))
    ai = {'body': None, 'text': 'تمت المعالجة اللبية للسن 46 وتحديد الأطوال.'}
    def ai_route(rt):
        try: ai['body'] = json.loads(rt.request.post_data or '{}')
        except Exception: ai['body'] = {}
        return rt.fulfill(status=200, content_type='application/json', body=json.dumps({'text': ai['text']}))
    ctx.route('**/functions/v1/ai-assist*', ai_route)
    # ① the card shows under the retreatment session and under the follow-up visit
    rowsx = p.evaluate("""Array.from(document.querySelectorAll('#sessionsContent tr[data-test="pp-session-row"]')).map(function(tr){var l=tr.querySelector('.cn-line'); return {fu:!!tr.querySelector('.fu-tag'), line:l?l.textContent.trim():null};})""")
    kid = [x for x in rowsx if x['fu']]
    ok('the follow-up visit row shows the base tooth\'s card', kid and kid[0]['line'] == '📏MB 21 · ML 21 · D 20 مم', rowsx)
    # ② retreatment: offered, anatomy carried, measurements empty, old card listed
    open_from_row(p, 'S36R')
    st = p.evaluate("({offer:!!document.querySelector('#canalModal .cn-retreat:not(.cn-retreat-on) .cn-chip'), manual:!!document.querySelector('#canalModal .cn-new'), del:getComputedStyle(document.getElementById('cnDelBtn')).display, copy:!!document.querySelector('#canalModal .cn-copy')})")
    ok('a newer «اعادة معالجة» session offers a new card (no second manual button) · delete and copy shown for the current card', st['offer'] and not st['manual'] and st['del'] != 'none' and st['copy'], st)
    p.click('#canalModal .cn-retreat .cn-chip'); p.wait_for_timeout(250)
    r = rows(p)
    st = p.evaluate("({on:!!document.querySelector('#canalModal .cn-retreat-on'), del:getComputedStyle(document.getElementById('cnDelBtn')).display, prev:(document.querySelector('#canalModal .cn-prev .cn-link')||{}).textContent, note:document.getElementById('cnNote').value, meth:document.getElementById('cnMethod').value, copy:!!document.querySelector('#canalModal .cn-copy')})")
    ok('new card: same canals (and the extra root), every length empty', [x['ab'] for x in r] == ['MB', 'ML', 'D'] and all(x['wl'] == '' for x in r) and 'جذر إضافي' in r[2]['nm'], r)
    ok('new card: banner with «تراجع», no delete, no copy, the current card listed under previous treatments, method and note cleared', st['on'] and st['del'] == 'none' and not st['copy'] and '(1)' in (st['prev'] or '') and st['note'] == '' and st['meth'] == '', st)
    p.click('#canalModal .cn-retreat-on .cn-link'); p.wait_for_timeout(200)
    ok('«تراجع» brings the current card back untouched', [x['wl'] for x in rows(p)] == ['21', '21', '20'] and p.input_value('#cnNote') == 'انحناء', rows(p))
    p.click('#canalModal .cn-retreat .cn-chip'); p.wait_for_timeout(200)
    set_len(p, 0, '21.5'); set_len(p, 1, '21'); set_len(p, 2, '20.5')
    p.click('#cnSaveBtn'); p.wait_for_timeout(900)
    a = rpc_calls(db)[-1] if rpc_calls(db) else {}
    ok('saved with p_new on the current card and the retreatment session', a.get('p_new') is True and a.get('p_id') == 'C1' and a.get('p_expect') == '2026-12-10T10:00:00.123456+00:00' and a.get('p_session') == 'S36R' and a.get('p_on') == '2026-12-16'
       and [c.get('wl') for c in a.get('p_canals', [])] == [21.5, 21, 20.5] and a['p_canals'][2].get('rx') is True and 'f' not in a['p_canals'][0], a)
    c36 = [c for c in db.t['tooth_canals'] if c['tooth_num'] == '36']
    ok('the old card is kept as previous, the new one is current', sorted(c['state'] for c in c36) == ['active', 'previous'], [(c['id'], c['state']) for c in c36])
    ok('toast says the previous card is kept', any('بطاقة جديدة لأقنية السن 36 — السابقة محفوظة' in t for t in toasts(p)), toasts(p)[-1:])
    ok('the lines show the new lengths', (line_of(p, 'اعادة معالجة') or {}).get('line') == '📏MB 21.5 · ML 21 · D 20.5 مم', line_of(p, 'اعادة معالجة'))
    # ③ reopen from the first session: no offer, manual button, previous list expands
    open_from_row(p, 'S36')
    st = p.evaluate("({offer:!!document.querySelector('#canalModal .cn-retreat'), manual:!!document.querySelector('#canalModal .cn-new')})")
    ok('older session: no offer, the manual «🔁 بطاقة جديدة» is there', not st['offer'] and st['manual'], st)
    p.click('#canalModal .cn-prev .cn-link'); p.wait_for_timeout(200)
    pv = p.evaluate("Array.from(document.querySelectorAll('#canalModal .cn-prev-row')).map(function(r){return r.textContent.replace(/\\s+/g,' ').trim();})")
    ok('previous treatments: the archived card with its date, method and lengths', len(pv) == 1 and '10/12/2026' in pv[0] and 'محدد الذروة' in pv[0] and 'MB 21 · ML 21 · D 20 مم' in pv[0], pv)
    # ④ copy
    p.click('#canalModal .cn-copy'); p.wait_for_timeout(300)
    clip = p.evaluate("navigator.clipboard.readText()")
    ok('📋 copy: the current card as text', clip.startswith('السن 36 — أطوال الأقنية') and '• MB: 21.5 مم — الحدبة الإنسية الدهليزية' in clip and '• D: 20.5 مم — الحدبة الوحشية الدهليزية — جذر إضافي' in clip, clip)
    p.click('#canalModal .cn-prev-row .cn-link'); p.wait_for_timeout(300)
    clip = p.evaluate("navigator.clipboard.readText()")
    ok('📋 copy of the previous card: its own lengths, file and taper, note', '• MB: 21 مم — الحدبة الإنسية الدهليزية — مبرد #25 0.06' in clip and clip.endswith('ملاحظة: انحناء'), clip)
    p.click('#canalModal .modal-foot .btn-cancel-m:not(.cn-del-card)'); p.wait_for_timeout(200)
    # ⑤ follow-up window: the line under the base, opens the card on top
    p.evaluate("()=>{fuOpen('S36')}"); p.wait_for_selector('#fuModal.open'); p.wait_for_timeout(250)
    fl = p.evaluate("(function(){var l=document.querySelector('#fuBase .cn-line'); return l?l.textContent.trim():null;})()")
    ok('follow-up window: the tooth\'s lengths under the base treatment', fl == '📏MB 21.5 · ML 21 · D 20.5 مم', fl)
    p.click('#fuBase .cn-line'); p.wait_for_selector('#canalModal.open'); p.wait_for_timeout(300)
    top = p.evaluate("(function(){var r=document.querySelector('#canalModal .modal-box').getBoundingClientRect(); var e=document.elementFromPoint(r.left+r.width/2, r.top+20); return {fu:document.getElementById('fuModal').classList.contains('open'), onTop:!!(e&&e.closest('#canalModal'))};})()")
    ok('the card opens on top of the follow-up window, which stays open', top['fu'] and top['onTop'], top)
    p.click('#canalModal .modal-foot .btn-cancel-m:not(.cn-del-card)'); p.wait_for_timeout(150); p.evaluate("closeModal('fuModal')")
    # ⑥ AI note on the tooth window: lengths in, lengths out verbatim
    p.evaluate("(function(){openToothModal('46','R1');})()"); p.wait_for_selector('#toothModal.open'); p.wait_for_timeout(250)
    p.evaluate("()=>{pickToothTreatment('custom_1797065783502','معالجة لبية ارحاء')}"); p.wait_for_timeout(500)
    if p.query_selector('.sy-dialog'): dialog(p, 'ok')
    p.fill('#toothNotes', 'غسل وتحضير'); p.evaluate("()=>{aiSuggestToothNote()}"); p.wait_for_timeout(900)
    notes = (ai['body'] or {}).get('input', {}).get('notes', '')
    val = p.input_value('#toothNotes')
    ok('AI: the doctor\'s words + the canal lengths go in', notes == 'غسل وتحضير\nأطوال الأقنية: MB 22.5 · ML 22 مم', notes)
    ok('AI: an answer without the lengths gets them added verbatim', val == 'تمت المعالجة اللبية للسن 46 وتحديد الأطوال.\nأطوال الأقنية: MB 22.5 · ML 22 مم', val)
    ai['text'] = 'غسل وتحضير الأقنية للسن 46 بطول 22.5 مم للإنسية الدهليزية و22 مم للإنسية اللسانية.'
    p.fill('#toothNotes', 'غسل وتحضير'); p.evaluate("()=>{aiSuggestToothNote()}"); p.wait_for_timeout(900)
    ok('AI: an answer that has every length exactly is kept as written', p.input_value('#toothNotes') == ai['text'], p.input_value('#toothNotes'))
    ok('no page errors', not errs, errs)

def sc_j2looks(b, combos=(('phone', 'dark', 'en'), ('desk', 'light', 'ar'))):
    for dev, theme, lang in combos:
        w, h = (1366, 768) if dev == 'desk' else (390, 844)
        db = mk_db(j2=True); ctx, p, errs = open_card(b, db, w, h, theme, lang)
        open_from_row(p, 'S36R')
        def geo():
            return p.evaluate("""(function(){var box=document.querySelector('#canalModal .modal-box').getBoundingClientRect(), bad=[];
              document.querySelectorAll('#canalModal .cn-retreat, #canalModal .cn-retreat button, #canalModal .cn-prev-row, #canalModal .cn-prev-row button, #canalModal .cn-tools button, #canalModal .cn-chip').forEach(function(e){
                var r=e.getBoundingClientRect(); if(r.width>0 && (r.left<box.left-1||r.right>box.right+1)) bad.push(e.className||e.tagName);});
              return {bad:bad, hs:document.querySelector('#canalModal .modal-body').scrollWidth-document.querySelector('#canalModal .modal-body').clientWidth};})()""")
        g = geo()
        ok('%s/%s/%s: offer banner, copy and chips inside the window' % (dev, theme, lang), not g['bad'] and g['hs'] <= 1, g)
        if SHOTS: p.screenshot(path=os.path.join(SHOTS, 'cn2-%s-%s-%s-offer.png' % (dev, theme, lang)))
        if lang == 'en':
            off = p.evaluate("(document.querySelector('#canalModal .cn-retreat')||{}).textContent||''")
            ok('%s/%s/%s: the retreatment offer in English' % (dev, theme, lang), not re.search('[\u0600-\u06FF]', off) and 'retreatment' in off, off)
        p.click('#canalModal .cn-retreat .cn-chip'); p.wait_for_timeout(200); p.click('#canalModal .cn-prev .cn-link'); p.wait_for_timeout(250)
        g = geo()
        ok('%s/%s/%s: new-card banner and previous treatments inside the window' % (dev, theme, lang), not g['bad'] and g['hs'] <= 1, g)
        if lang == 'en':
            ar = p.evaluate("""(function(){var AR=/[\\u0600-\\u06FF]/, out=[]; var w=document.createTreeWalker(document.getElementById('canalModal'),4); var n;
               while((n=w.nextNode())){ if(AR.test(n.nodeValue)&&!n.parentNode.closest('[data-i18n-skip],option,textarea')) out.push(n.nodeValue.trim()); }
               document.querySelectorAll('#canalModal [title]').forEach(function(e){var v=e.getAttribute('title'); if(v&&AR.test(v)) out.push('title:'+v);});
               return out;})()""")
            data = [x for x in ar if 'اعادة معالجة' in x or 'معالجة لبية ارحاء' in x]
            ok('%s/%s/%s: retreatment banner and previous list in English' % (dev, theme, lang), len(ar) == len(data), [x for x in ar if x not in data][:6])
        if SHOTS: p.screenshot(path=os.path.join(SHOTS, 'cn2-%s-%s-%s-new.png' % (dev, theme, lang)))
        ok('%s/%s/%s: no page errors' % (dev, theme, lang), not errs, errs)
        ctx.close(); CTXS.remove(ctx)

IMGJS = """(function(){var c=document.createElement('canvas');c.width=800;c.height=600;var g=c.getContext('2d');g.fillStyle='#222';g.fillRect(0,0,800,600);
  g.fillStyle='#ccc';g.fillRect(380,80,40,440);window.__xrImg=c.toDataURL('image/png');window.SyDentFiles.signedUrl=async function(){return window.__xrImg;};})()"""
def xdoc(did, calib, taken, teeth=('36',), xtype='periapical'):
    return {'id': did, 'owner_id': UID, 'patient_id': 'P1', 'storage_path': UID + '/P1/' + did + '.png', 'file_name': did.lower() + '.png', 'mime_type': 'image/png',
            'size_bytes': 1000, 'category': 'xray', 'xray_type': xtype, 'teeth': list(teeth), 'taken_at': taken, 'calib_mm_per_px': calib, 'annotations': [],
            'created_at': taken + 'T09:00:00Z', 'note': None, 'tooth_num': None, 'session_id': None, 'appointment_id': None, 'portal_shared': False}
def viewer(p):
    return p.evaluate("""(function(){var r=document.getElementById('xrViewer'); if(!r) return {open:false};
      return {open:!r.hidden, meas:!r.querySelector('.xrv-meas').hidden, mtxt:r.querySelector('.xrv-meas-t').textContent, tool:r.querySelector('.xrv-stage').getAttribute('data-tool'),
              name:r.querySelector('.xrv-name').textContent, status:r.querySelector('.xrv-status').textContent, bad:r.querySelector('.xrv-status').classList.contains('bad')};})()""")
def draw(p, frac):
    """خطٌّ عمودي على منتصف الصورة بطول frac من ارتفاعها المعروض ⇒ طولُه بالبكسل الأصلي"""
    g = p.evaluate("(function(){var i=document.querySelector('#xrViewer .xrv-img').getBoundingClientRect(); var im=document.querySelector('#xrViewer .xrv-img'); return {x:i.left+i.width/2, y:i.top+i.height*0.15, h:i.height, s:i.height/im.naturalHeight};})()")
    x, y1 = g['x'], g['y']; y2 = y1 + g['h'] * frac
    p.mouse.move(x, y1); p.mouse.down(); p.mouse.move(x, (y1 + y2) / 2, steps=4); p.mouse.move(x, y2, steps=4); p.mouse.up(); p.wait_for_timeout(500)
    return (y2 - y1) / g['s']
def sc_j3(b):
    db = mk_db(); db.t['patient_documents'] = [xdoc('XU', None, '2026-12-14'), xdoc('XC', 0.05, '2026-12-11'), xdoc('XO', 0.05, '2026-12-12', teeth=('11',))]
    ctx, p, errs = open_card(b, db)
    p.evaluate(IMGJS)
    open_from_row(p, 'S36')
    set_len(p, 1, '21')
    btn = p.evaluate("Array.from(document.querySelectorAll('#canalModal .cn-meas')).length")
    ok('«📐 من الأشعة» on every canal row', btn == 3, btn)
    p.click('#canalModal .cn-meas >> nth=0'); p.wait_for_timeout(900)
    v = viewer(p)
    ok('the card hides, the viewer opens on the tooth\'s newest periapical in measure mode (ruler, its bar names MB)', v['open'] and v['meas'] and v['tool'] == 'ruler' and 'MB' in v['mtxt'] and v['name'] == 'xu.png'
       and not p.evaluate("document.getElementById('canalModal').classList.contains('open')"), v)
    draw(p, 0.5)
    v = viewer(p)
    ok('an uncalibrated image refuses the measurement and says how to calibrate (viewer stays open)', v['open'] and v['bad'] and 'غير معايَرة' in v['status'], v)
    p.click('#xrViewer .xrv-top button[title="الصورة التالية"]'); p.wait_for_timeout(900)
    ok('next image is the calibrated one of the same tooth (the other tooth\'s image comes last)', viewer(p)['name'] == 'xc.png', viewer(p))
    draw(p, 0.012)
    v = viewer(p)
    ok('a measurement outside 5–40 mm is refused with the value', v['open'] and v['bad'] and 'خارج 5–40 مم' in v['status'], v)
    px = draw(p, 0.6)
    mm = round(px * 0.05 * 10) / 10
    v = viewer(p)
    r = rows(p)
    ok('the measurement returns to the card: viewer closed, card open, MB = the measured mm, flagged estimate', not v['open'] and p.evaluate("document.getElementById('canalModal').classList.contains('open')")
       and abs(float(r[0]['wl'] or 0) - mm) <= 0.11 and 'تقدير من الأشعة' in r[0]['nm'], [mm, r[0]])
    ok('the other typed length is kept and the method becomes «الأشعة»', r[1]['wl'] == '21' and p.eval_on_selector('#cnMethod', 'e=>e.value') == 'xray', [r[1], p.eval_on_selector('#cnMethod', 'e=>e.value')])
    ok('toast names the canal and says estimate', any('📐 MB:' in t and 'تقدير من الأشعة' in t for t in toasts(p)), toasts(p)[-1:])
    ok('no annotation written on the image', not [w for w in db.writes if w[0] == 'patient_documents' and w[1] == 'PATCH'], [w for w in db.writes if w[0] == 'patient_documents'])
    p.click('#cnSaveBtn'); p.wait_for_timeout(900)
    a = rpc_calls(db)[-1] if rpc_calls(db) else {}
    c0 = (a.get('p_canals') or [{}])[0]
    ok('saved: the length with e = true and method xray · the summary marks it ~', c0.get('e') is True and abs(c0.get('wl', 0) - mm) <= 0.11 and a.get('p_method') == 'xray'
       and '~' in (line_of(p, 'معالجة لبية ارحاء', 0) or {}).get('line', ''), [a.get('p_method'), c0, line_of(p, 'معالجة لبية ارحاء', 0)])
    # typing over an estimate drops the flag
    open_from_row(p, 'S36'); set_len(p, 0, '22'); p.click('#cnSaveBtn'); p.wait_for_timeout(900)
    c0 = rpc_calls(db)[-1]['p_canals'][0]
    ok('typing a new length over an estimate makes it a measured length again (no e)', c0.get('wl') == 22 and 'e' not in c0, c0)
    # cancel from the viewer bar: back to the card, nothing changed; the next ordinary open is not in measure mode
    open_from_row(p, 'S36'); p.click('#canalModal .cn-meas >> nth=1'); p.wait_for_timeout(800)
    p.click('#xrViewer .xrv-meas-x'); p.wait_for_timeout(500)
    ok('«إلغاء القياس»: back to the card, lengths unchanged', not viewer(p)['open'] and p.evaluate("document.getElementById('canalModal').classList.contains('open')") and [x['wl'] for x in rows(p)][:2] == ['22', '21'], rows(p))
    p.click('#canalModal .modal-foot .btn-cancel-m:not(.cn-del-card)'); p.wait_for_timeout(200)
    p.evaluate("()=>{window.SyXrayViewer.open({docs:[%s], index:0, urlFor:pfUrlFor})}" % json.dumps(xdoc('XC', 0.05, '2026-12-11'))); p.wait_for_timeout(700)
    v = viewer(p)
    ok('an ordinary open afterwards: no measure bar, the usual tool', v['open'] and not v['meas'] and v['tool'] == 'pan', v)
    p.keyboard.press('Escape'); p.wait_for_timeout(300)
    # from the follow-up window: hidden while measuring, back afterwards
    open_from_row(p, 'S36'); p.evaluate("closeModal('canalModal')")
    p.evaluate("()=>{fuOpen('S36')}"); p.wait_for_selector('#fuModal.open'); p.wait_for_timeout(200)
    p.click('#fuBase .cn-line'); p.wait_for_selector('#canalModal.open'); p.wait_for_timeout(200)
    p.click('#canalModal .cn-meas >> nth=0'); p.wait_for_timeout(800)
    hid = p.evaluate("!document.getElementById('fuModal').classList.contains('open')")
    top = p.evaluate("(function(){var e=document.elementFromPoint(innerWidth/2, innerHeight/2); return !!(e&&e.closest('#xrViewer'));})()")
    ok('from the follow-up window: it steps aside so the viewer is on top', hid and top, [hid, top])
    p.click('#xrViewer .xrv-meas-x'); p.wait_for_timeout(500)
    ok('…and both windows come back after measuring', p.evaluate("document.getElementById('fuModal').classList.contains('open') && document.getElementById('canalModal').classList.contains('open')"))
    ok('no page errors', not errs, errs)
    ctx.close(); CTXS.remove(ctx)
    # no X-ray at all
    db = mk_db(); db.t['patient_documents'] = []; ctx, p, errs = open_card(b, db)
    open_from_row(p, 'S36'); p.click('#canalModal .cn-meas >> nth=0'); p.wait_for_timeout(500)
    ok('no X-ray: a clear message, the card stays', any('لا صورة أشعة لهذا المريض' in t for t in toasts(p)) and p.evaluate("document.getElementById('canalModal').classList.contains('open')"), toasts(p)[-1:])
    ok('no page errors (no X-ray)', not errs, errs)

def sc_j3looks(b, combos=(('phone', 'dark', 'en'), ('desk', 'light', 'ar'))):
    for dev, theme, lang in combos:
        w, h = (1366, 768) if dev == 'desk' else (390, 844)
        db = mk_db(); db.t['patient_documents'] = [xdoc('XC', 0.05, '2026-12-11'), xdoc('XB', None, '2026-12-01', xtype='bitewing')]   # صورتان ⇒ زرّا السابقة/التالية ظاهران
        ctx, p, errs = open_card(b, db, w, h, theme, lang); p.evaluate(IMGJS)
        open_from_row(p, 'S36')
        g = p.evaluate("(function(){var row=document.querySelector('#canalModal .cn-row'), m=row.querySelector('.cn-meas'), d=row.querySelector('.cn-del'); var r=row.getBoundingClientRect(), a=m.getBoundingClientRect(), z=d.getBoundingClientRect(); return {m:a.left>=r.left-1&&a.right<=r.right+1&&a.width>0, d:z.left>=r.left-1&&z.right<=r.right+1&&z.width>0, t:m.textContent.trim()};})()")
        ok('%s/%s/%s: «📐» and 🗑️ inside the canal row' % (dev, theme, lang), g['m'] and g['d'], g)
        if lang == 'en': ok('%s/%s/%s: «📐 From the X-ray» translated' % (dev, theme, lang), g['t'] == '📐 From the X-ray', g)
        if SHOTS: p.screenshot(path=os.path.join(SHOTS, 'cn3-%s-%s-%s-card.png' % (dev, theme, lang)))
        p.click('#canalModal .cn-meas >> nth=0'); p.wait_for_timeout(900)
        bar = p.evaluate("(function(){var m=document.querySelector('#xrViewer .xrv-meas'), r=m.getBoundingClientRect(), x=m.querySelector('.xrv-meas-x').getBoundingClientRect(); return {t:m.textContent, inside:r.right<=innerWidth+1&&r.left>=-1&&x.right<=innerWidth+1&&x.left>=-1&&x.width>0};})()")
        ok('%s/%s/%s: the measure bar and its cancel button fit the screen' % (dev, theme, lang), bar['inside'], bar)
        if lang == 'en': ok('%s/%s/%s: the measure bar in English' % (dev, theme, lang), not re.search('[\u0600-\u06FF]', bar['t']) and 'Measuring the length of canal MB' in bar['t'], bar['t'])
        if lang == 'en':   # 19/12/2026: العارضُ كلُّه بالإنجليزية (نوعُ الصورة · أداةُ «نص») و«السابقة» تشير يساراً
            xr = p.evaluate("""(function(){var r=document.getElementById('xrViewer'), out=[]; var w=document.createTreeWalker(r, NodeFilter.SHOW_TEXT), n;
              while((n=w.nextNode())){ if(n.parentElement && n.parentElement.offsetParent!==null && /[\u0600-\u06FF]/.test(n.textContent)) out.push(n.textContent.trim()); }
              r.querySelectorAll('[title],[aria-label]').forEach(function(e){ ['title','aria-label'].forEach(function(a){ var v=e.getAttribute(a); if(v && /[\u0600-\u06FF]/.test(v)) out.push(a+': '+v); }); });
              var pv=r.querySelector('.xrv-prev'); return {ar:out, flip:pv ? getComputedStyle(pv).transform : 'none'};})()""")
            ok('%s/%s/%s: the viewer has no Arabic left in English' % (dev, theme, lang), not xr['ar'], xr['ar'][:6])
            ok('%s/%s/%s: «previous» points left in English' % (dev, theme, lang), xr['flip'].startswith('matrix(-1'), xr['flip'])
        if SHOTS: p.screenshot(path=os.path.join(SHOTS, 'cn3-%s-%s-%s-viewer.png' % (dev, theme, lang)))
        draw(p, 0.6); p.wait_for_timeout(300)
        t = [x for x in toasts(p) if '📐' in x]
        ok('%s/%s/%s: no page errors' % (dev, theme, lang), not errs, errs)
        ctx.close(); CTXS.remove(ctx)

SCEN = {'flow': sc_flow, 'upper': sc_upper, 'modes': sc_modes, 'looks': sc_looks, 'j2': sc_j2, 'j2looks': sc_j2looks, 'j3': sc_j3, 'j3looks': sc_j3looks}
MUTANTS = [
  ('ج3: صورُ السن ليست أولاً', 'j3', 'pp-canals.js', "    if (ta !== tb) return ta - tb;\n", ""),
  ('ج3: غيرُ المعايَرة تُقبل', 'j3', 'xray-viewer.js', "      if (!cal) { render(); status(", "      if (false) { render(); status("),
  ('ج3: القياسُ لا يعود', 'j3', 'pp-canals.js', "    measure: { label: label, onMeasure: function (mm) { if (cnApplyMeasure(E, idx, mm)) got = mm; } },", "    measure: { label: label, onMeasure: function (mm) {} },"),
  ('ج3: النافذةُ لا تعود', 'j3', 'pp-canals.js', "      cnRender(); openModal('canalModal');\n      if (got != null)", "      if (got != null)"),
  ('ج3: شريطُ القياس بلا ترجمة', 'j3looks', 'i18n-en.js', "    [/^📐 قياس طول القناة (.*): ارسم خطاً", "    [/^xx(.*): ارسم خطاً"),
  ('ج3: شريطُ القياس لا يظهر', 'j3', 'xray-viewer.js', "    E.meas.hidden = !S.meas;\n", "    E.meas.hidden = true;\n"),
  ('ج3: الأداةُ لا تعود', 'j3', 'xray-viewer.js', "    if (S.toolBefore) { S.tool = S.toolBefore; S.toolBefore = null; }", ""),
  ('ج3: نافذةُ المتابعة فوق العارض', 'j3', 'pp-canals.js', "  under.forEach(function (el) { el.classList.remove('open'); });", ""),
  ('العارض: نوعُ الصورة بلا ترجمة', 'j3looks', 'i18n-en.js', "    'ذروية': 'Periapical',\n", ""),
  ('العارض: أداةُ «نص» بلا ترجمة', 'j3looks', 'i18n-en.js', "    'نص': 'Text',\n", ""),
  ('العارض: «السابقة» لا تنقلب', 'j3looks', 'theme.css', "html.lang-en .xrv-prev{transform:scaleX(-1);}", ""),
  ('ج3: الكتابةُ فوق التقدير تبقيه تقديراً', 'j3', 'pp-canals.js', "      else { if (v !== c.wl) delete c.e; c.wl = v; }", "      else { c.wl = v; }"),
  ('ج2: المتابعةُ بلا بطاقة', 'j2', 'pp-canals.js', "  if (s && s.parent_id) return cnFuChildLine(s);", "  if (s && s.parent_id) return '';"),
  ('ج2: لا عرضَ لإعادة المعالجة', 'j2', 'pp-canals.js', "cnIsRetreatName(sess.type || (cnTxOf(sess) || {}).name)", "false"),
  ('ج2: البطاقةُ الجديدة تحمل الأطوال', 'j2', 'pp-canals.js', "    E.canals = cnCarryAnatomy(E.card.canals);", "    E.canals = E.card.canals.slice();"),
  ('ج2: الحفظُ بلا أرشفة', 'j2', 'pp-canals.js', "p_new: !!E.newCard", "p_new: false"),
  ('ج2: «تراجع» لا يعيد', 'j2', 'pp-canals.js', "    E.canals = E._keep.canals; E.method", "    E.method"),
  ('ج2: النسخُ بلا مرجع', 'j2', 'pp-canals.js', "    if (c.wl != null && ref) bits.push(cnRefLabel(ref, num));", ""),
  ('ج2: عرضُ إعادة المعالجة بلا ترجمة', 'j2looks', 'i18n-en.js', "    [/^هذه الجلسة إعادة معالجة، وبطاقة السن الحالية من (\\S+)\\.$/,", "    [/^xx$/,"),
  ('ج2: البانرُ يخرج من النافذة', 'j2looks', 'patient-profile.css', ".cn-retreat span{flex:1 1 220px;}", ".cn-retreat span{flex:0 0 900px;}"),
  ('السطرُ تحت الوتد أيضاً', 'flow', 'pp-canals.js', "  if (tx && tx.root_post) return false;\n", ""),
  ('الأقنيةُ الافتراضية كلُّ الجذور دوماً', 'upper', 'pp-canals.js', "  if (!roots || !roots.length || roots.length >= m.roots) return t;", "  return t;"),
  ('الإضافةُ تمسح الأطوال المكتوبة', 'flow', 'pp-canals.js', "function cnAddPick(r, s, extra) {\n  cnSync();", "function cnAddPick(r, s, extra) {"),
  ('القناةُ الوحشية لا تنقسم', 'flow', 'pp-canals.js', "    onRoot[0].s = s.charAt(0) + CN_OPP[s.charAt(1)];", ""),
  ('الحفظُ بلا فحص التغيّر', 'flow', 'pp-canals.js', "p_expect: E.card ? E.card.updated_at : null,", "p_expect: null,"),
  ('الطولُ الكبير بلا سؤال', 'flow', 'pp-canals.js', "  if (big.length) {", "  if (false) {"),
  ('الإغلاقُ بلا سؤال', 'flow', 'pp-canals.js', "  if (_cnEdit && _cnEdit.dirty && !cnLockedView()) {", "  if (false) {"),
  ('تنبيهُ الحذف غائب', 'flow', 'patient-profile.html', "    _fuTail += '\\n\\nبطاقة أطوال أقنية السن تُحذف معها.';", ""),
  ('العلويُّ «لسانية»', 'upper', 'pp-canals.js', "var a = up ? s.replace('L', 'P') : s;", "var a = s;"),
  ('القراءةُ تحفظ', 'modes', 'pp-canals.js', "  var E = _cnEdit; if (!E) return;\n  if (window.SyDentSub && window.SyDentSub.blockReadOnly()) return;", "  var E = _cnEdit; if (!E) return;"),
  ('الجدولُ الغائب يكسر', 'modes', 'pp-canals.js', "    else if (r && r.error && cnIsMissingTable(r.error)) { _cnCards = []; _cnMissing = true; _cnFailed = false; }", ""),
  ('بلا اتصال يكتب', 'modes', 'pp-canals.js', "  if (window.navigator && window.navigator.onLine === false) { showToast('📡 حفظ أطوال الأقنية يحتاج اتصالاً بالإنترنت'); return; }", ""),
  ('الصفُّ يخرج من النافذة', 'looks', 'patient-profile.css', ".cn-row{display:grid;grid-template-columns:minmax(0,1.2fr) 104px minmax(0,1.15fr) 120px auto;", ".cn-row{display:grid;grid-template-columns:400px 300px 300px 300px auto;"),
  ('عنوانٌ بلا ترجمة', 'looks', 'i18n-en.js', "    'أطوال الأقنية': 'Canal lengths',\n", ""),
]
def run(name, b):
    if name == 'looks' and SELF: return sc_looks(b, [('desk', 'dark', 'en')])
    if name == 'j2looks' and SELF: return sc_j2looks(b, [('phone', 'dark', 'en')])
    if name == 'j3looks' and SELF: return sc_j3looks(b, [('phone', 'dark', 'en')])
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
