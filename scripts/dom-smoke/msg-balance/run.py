#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""رصيدُ المريض بالرسائل (بلاغ المالك 24/12/2026: «{amount_due_date}» بتذكير المستحقات) — الصفحتان الحقيقيتان بمتصفحٍ حقيقي:
  card — «رسالة حرة»: المبلغُ وعملتُه من حساب البطاقة · عملتان · لا مبلغَ عليه · رمزٌ مخترَع يوقف الإرسال حتى يُصلَح · القالب.
  page — محرّر «متابعة المرضى»: نفسُ السلوك. لابتوب وموبايل · فاتح وداكن · عربي وإنجليزي.
--self-test: كلُّ طفرةٍ (ملفٌّ يُخدَّم معدَّلاً) يجب أن تُسقطه."""
import os, sys, re, json
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'e2e'))
try:
    from playwright.sync_api import sync_playwright
except ImportError:
    print('⏭️  playwright غير مثبت — تخطّي مثبت رصيد الرسائل'); sys.exit(0)
from backend import *
SELF = '--self-test' in sys.argv; SHOT = os.environ.get('SHOT')
PORT = 8936 + (1 if SELF else 0); serve(PORT); BASE = 'http://127.0.0.1:%d/' % PORT
F = []; N = [0]; MUT = [None]
class Bite(Exception): pass
def ok(tag, c, info=''):
    N[0] += 1
    if not c:
        F.append(tag + (' — ' + str(info)[:400] if info != '' else ''))
        if SELF: raise Bite(tag)
OLD = 'مرحباً {الاسم}\n\nنذكّركم بمستحقات العيادة حتى تاريخ {amount_due_date}.\n\nعيادة النور'
GOOD = 'مرحباً {الاسم}\n\nنذكّركم بالمبلغ المتبقي عليكم: {balance_due}.\n\n{clinic_name}'
PLAIN = 'مرحباً {الاسم}\n\nنذكّركم بمراجعة حسابكم لدى العيادة.'
def data(owed=(('SYP', 500, 150),)):
    db = base_db(); db.t['clinic_settings'][0].update({'ai_features_enabled': True, 'clinic_phone': '0999999999'})
    db.t['patients'][0]['last_visit'] = '2026-01-10'; S = []; P = []; X = []
    for k, (cur, cost, paid) in enumerate(owed):
        S.append({'id': 'S%d' % k, 'doctor_id': UID, 'patient_id': 'P1', 'cost': cost, 'status': 'completed', 'date': '2026-01-10', 'description': 'حشوة', 'currency': cur, 'created_at': '2026-01-10T10:00:00Z'})
        if paid:
            P.append({'id': 'Y%d' % k, 'doctor_id': UID, 'patient_id': 'P1', 'amount': paid, 'date': '2026-01-10', 'currency': cur, 'created_at': '2026-01-10T10:00:00Z'})
            X.append({'id': 'X%d' % k, 'doctor_id': UID, 'patient_id': 'P1', 'payment_id': 'Y%d' % k, 'session_id': 'S%d' % k, 'amount': paid, 'is_unearned': False, 'currency': cur})
    # a planned treatment is an estimate, never a debt
    S.append({'id': 'SP', 'doctor_id': UID, 'patient_id': 'P1', 'cost': 9000, 'status': 'planned', 'date': '2026-01-11', 'description': 'تاج', 'currency': 'SYP', 'created_at': '2026-01-11T10:00:00Z'})
    db.t['ledger_sessions'] = S; db.t['ledger_payments'] = P; db.t['payment_splits'] = X; db.t['account_adjustments'] = []; db.t['wa_message_templates'] = []
    return db
def start(b, db, page, w=1366, h=768, theme='light', lang='ar'):
    ctx = context(b, db, w, h, theme, lang); st = {'text': GOOD, 'sent': [], 'errs': []}
    def ai(r):
        if r.request.method == 'OPTIONS': return r.fulfill(status=200, headers={'access-control-allow-origin': '*', 'access-control-allow-headers': '*'})
        st['sent'].append(json.loads(r.request.post_data))
        if st.get('hold'): st['held'] = r; return
        r.fulfill(status=200, content_type='application/json', headers={'access-control-allow-origin': '*'}, body=json.dumps({'text': st['text']}))
    ctx.route('**/functions/v1/ai-assist', ai)
    if MUT[0]:
        fn, a, c = MUT[0]; src = open(os.path.join(ROOT, fn), encoding='utf-8').read(); assert src.count(a) == 1, 'mutant anchor: ' + a[:60]
        ctx.route(re.compile(r'/' + re.escape(fn)), lambda r: r.fulfill(body=src.replace(a, c), content_type={'html': 'text/html', 'css': 'text/css'}.get(fn.rsplit('.', 1)[1], 'application/javascript') + '; charset=utf-8'))
    p = ctx.new_page(); p.on('pageerror', lambda e: st['errs'].append(str(e)[:200]))
    p.goto(BASE + page, wait_until='domcontentloaded'); return ctx, p, st
CARD = dict(ta='#ppWaComposeMsg', note='#ppWaGuardNote', send='#ppWaComposeSendBtn', intent='#ppWaAiIntent', ai='#ppWaAiBtn', box='#ppWaComposeModal .modal-box')
PAGE = dict(ta='#prmAiText', note='#prmAiGuardNote', send='#prmAiSendBtn', intent='#prmAiIntent', ai='#prmAiIntentBtn', box='#prmAiOverlay .modal-box')
def card(p):
    p.wait_for_function("()=>typeof ppWaHubFree==='function'&&typeof aiAssistAvailable==='function'&&aiAssistAvailable()&&typeof patient!=='undefined'&&patient&&patient.name&&sessions.length&&_splitsLoadedOk", timeout=20000); p.wait_for_timeout(500)
    p.evaluate("()=>{window.__wa=[];window.SyDentWA.open=(u,x,cb)=>{window.__wa.push(decodeURIComponent(u));if(cb)cb()}}"); p.evaluate('ppWaHubFree()'); p.wait_for_selector(CARD['send']); return CARD
def page(p):
    p.wait_for_function("()=>typeof prmComposeRecall==='function'&&PRM_AI_ON&&finMapOk&&finMap.P1", timeout=20000); p.wait_for_timeout(500)
    p.evaluate("()=>{window.__wa=[];window.SyDentWA.open=(u,x,cb)=>{window.__wa.push(decodeURIComponent(u));if(cb)cb()}}"); p.evaluate("prmComposeRecall('P1')"); p.wait_for_selector(PAGE['send']); return PAGE
def draft(p, st, q, intent, text):
    st['text'] = text; n = len(st['sent']); p.fill(q['intent'], intent); p.click(q['ai'])
    for _ in range(80):
        if len(st['sent']) > n and p.locator(q['ai']).is_enabled(): break
        p.wait_for_timeout(50)
    p.wait_for_timeout(150); return st['sent'][-1]['input']['placeholders']

def release(p, st):
    for _ in range(80):
        if st.get('held'): break
        p.wait_for_timeout(50)
    st['held'].fulfill(status=200, content_type='application/json', headers={'access-control-allow-origin': '*'}, body=json.dumps({'text': st['text']})); st['held'] = None; p.wait_for_timeout(400)

def late(b, name, url, opener):
    # مراجعة 25/12/2026: ردٌّ وصل بعد تبديل الرسالة، وفراغاتٌ ومبالغ مخترَعة، وقراءاتٌ ناقصة أو متداخلة
    T = name; money = 'تذكير بمستحقات مالية على المريض'; db = data()
    db.t['patients'].append(dict(db.t['patients'][0], id='P9', name='مريض آخر', phone='0944444444')); ctx, p, st = start(b, db, url); q = opener(p)
    st['text'] = GOOD; st['hold'] = True; p.fill(q['intent'], money); p.click(q['ai'])
    if name == 'card':
        p.evaluate("()=>{closeModal('ppWaComposeModal');ppWaComposeOpen('💊 إرسال روشتة','نص الروشتة',undefined,undefined,undefined,'prescription')}")
        release(p, st); v = p.input_value(q['ta']); ok(T + ' a late reply does not replace another message', v == 'نص الروشتة', v)
        p.evaluate("()=>{closeModal('ppWaComposeModal');ppWaHubFree()}")
    else:
        p.evaluate("()=>{prmAiClose();prmComposeRecall('P9')}"); release(p, st); v = p.input_value(q['ta']); ok(T + " one patient's name and amount never enter another's message", '350' not in v and 'سامر' not in v, v)
        p.evaluate("()=>{prmAiClose();prmComposeRecall('P1')}"); p.click(q['ai']); p.evaluate("()=>{prmAiClose();prmComposeRecall('P9')}"); st['text'] = GOOD; release(p, st); v = p.input_value(q['ta']); ok(T + ' … nor through the default wording', '350' not in v and 'سامر' not in v, v)
        p.evaluate("()=>{prmAiClose();prmComposeRecall('P1')}")
    st['hold'] = False; p.wait_for_function('s=>!document.querySelector(s).disabled', arg=q['ai'])
    draft(p, st, q, money, 'مرحباً {الاسم}، عليكم [المبلغ].'); ok(T + ' a square-bracket blank stops sending', p.locator(q['send']).is_disabled() and '[المبلغ]' in p.inner_text(q['note']), p.inner_text(q['note']))
    p.evaluate("()=>{window.__c='';Object.defineProperty(navigator,'clipboard',{configurable:true,value:{writeText:async t=>{window.__c=t}}});window.__t='';const o=showToast;window.showToast=(m,e)=>{window.__t=m;return o(m,e)}}")
    p.locator(q['box']).get_by_text('نسخ النص').click(); p.wait_for_timeout(150); ok(T + ' copying it says so', 'رمز بلا قيمة' in p.evaluate('__t') and '[المبلغ]' in p.evaluate('__c'), p.evaluate('__t'))
    draft(p, st, q, money, 'مرحباً {الاسم}، عليكم 700 ل.س.'); ok(T + ' a made-up amount is said', 'ليس من كلامك' in p.inner_text(q['note']) and p.locator(q['send']).is_enabled(), p.inner_text(q['note']))
    draft(p, st, q, 'ذكره بمبلغ 700 ليرة', 'مرحباً {الاسم}، عليكم 700 ل.س.'); ok(T + " the doctor's own amount is not", p.locator(q['note']).is_hidden(), p.inner_text(q['note'])); ok(T + ' late: no JS errors', not st['errs'], st['errs']); ctx.close()
    # a failed ledger read is «unknown», never «owes nothing» and never a number
    ctx, p, st = start(b, data(), url); q = opener(p); ctx.route('**/rest/v1/ledger_sessions*', lambda r: r.fulfill(status=500, content_type='application/json', headers={'access-control-allow-origin': '*'}, body='{"message":"x"}'))
    p.evaluate('()=>%s' % ('loadAll()' if name == 'card' else 'loadPatients()')); p.wait_for_timeout(300); ph = draft(p, st, q, money, PLAIN)
    ok(T + ' a failed read is said as unknown', '{balance_due}' not in ph and 'تعذّرت قراءة رصيد' in p.inner_text(q['note']), (ph, p.inner_text(q['note']))); ctx.close()
    if name == 'page':
        ctx, p, st = start(b, data(), url); q = opener(p)
        v = p.evaluate("""async()=>{const w=ms=>new Promise(r=>setTimeout(r,ms)),D=()=>Promise.all([window.sb.from('ledger_sessions').select('*'),window.sb.from('ledger_payments').select('*'),window.sb.from('payment_splits').select('*'),window.sb.from('account_adjustments').select('*')]);
          const a=loadFinancials((async()=>{const x=await D();await w(200);return x})());await w(50);const c=loadFinancials((async()=>{const x=await D();await w(400);return x})());await a;const mid=finMapOk;await c;return [mid,finMap.P1.bags.SYP.completedTotal,finMap.P1.trueBalance]}""")
        ok(T + ' two overlapping loads do not double the balance', v == [False, 500, 350], v); ctx.close()

def flow(b, name, url, opener, w, h, theme, lang):
    T = '%s %d %s %s' % (name, w, theme, lang); db = data(); ctx, p, st = start(b, db, url, w, h, theme, lang); q = opener(p)
    ph = draft(p, st, q, 'تذكير بمستحقات مالية على المريض', GOOD); v = p.input_value(q['ta'])
    ok(T + ' the amount comes with its currency', '350 ل.س.' in v and '{' not in v and 'سامر' in v, v)
    ok(T + ' the model gets the name, not the number', '{balance_due}' in ph and '350' not in json.dumps(st['sent'][-1], ensure_ascii=False), st['sent'][-1])
    ok(T + ' ready to send, no note', p.locator(q['send']).is_enabled() and p.locator(q['note']).is_hidden())
    # the owner's case: an invented placeholder stops the button until it is fixed
    draft(p, st, q, 'تذكير بمستحقات مالية على المريض', OLD); nt = p.inner_text(q['note'])
    ok(T + ' an invented placeholder stops sending and is named', p.locator(q['send']).is_disabled() and '{amount_due_date}' in nt and ('رمز بلا قيمة' in nt if lang == 'ar' else 'Placeholder with no value' in nt and not re.search('[\u0600-\u06FF]', nt)), nt)
    lay = p.evaluate("""q=>{const n=document.querySelector(q.note),b=document.querySelector(q.box).getBoundingClientRect(),r=n.getBoundingClientRect();n.scrollIntoView({block:'center'});
      return {in:r.left>=b.left&&r.right<=b.right&&r.height>20,page:document.documentElement.scrollWidth-innerWidth,over:n.scrollWidth-n.clientWidth}}""", q)
    ok(T + ' the note stays inside the window', lay['in'] and lay['page'] <= 1 and lay['over'] <= 1, lay)
    if SHOT: p.wait_for_timeout(400); p.screenshot(path='%s/%s.png' % (SHOT, T.replace(' ', '-')))
    p.evaluate('()=>{%s}' % ('ppWaComposeSend()' if name == 'card' else 'prmAiSend()')); ok(T + ' even the function refuses', p.evaluate('__wa.length') == 0 and p.locator(q['ta']).is_visible())
    p.fill(q['ta'], v.replace('350', '300')); ok(T + ' fixed by hand ⇒ sending works again', p.locator(q['send']).is_enabled() and p.locator(q['note']).is_hidden())
    p.click(q['send']); p.wait_for_timeout(200); ok(T + ' it goes out as edited', p.evaluate('__wa.length') == 1 and '300 ل.س' in p.evaluate('__wa[0]'))
    ok(T + ' nothing written to the ledgers', not [x for x in db.writes if x[0].startswith('ledger_') or x[0] in ('payment_splits', 'account_adjustments')]); ok(T + ' no JS errors', not st['errs'], st['errs']); ctx.close()

def cases(b, name, url, opener):
    T = name; money = 'تذكير بمستحقات مالية على المريض'
    ctx, p, st = start(b, data((('SYP', 500, 150), ('USD', 20, 0))), url); q = opener(p); draft(p, st, q, money, GOOD); v = p.input_value(q['ta'])
    ok(T + ' two currencies, each on its own', '350 ل.س و 20 $' in v, v); ctx.close()
    db = data((('SYP', 500, 500),)); db.t['wa_message_templates'] = [{'id': 'T0', 'owner_id': UID, 'kind': 'wa_free', 'name': 'مستحقات', 'body': 'مرحباً {الاسم}، المتبقي عليكم {balance_due}.', 'created_at': '2026-12-01T10:00:00Z'}]
    ctx, p, st = start(b, db, url); q = opener(p); ph = draft(p, st, q, money, PLAIN)
    ok(T + ' nothing owed ⇒ not offered, and said', '{balance_due}' not in ph and 'لا يوجد مبلغ مستحق' in p.inner_text(q['note']) and p.locator(q['send']).is_enabled(), ph)
    draft(p, st, q, 'اعتذار عن تأجيل موعد', PLAIN); ok(T + ' not about money ⇒ no note', p.locator(q['note']).is_hidden())
    pick = '#ppWaTplPick' if name == 'card' else '#prmTplPick'; p.wait_for_function('s=>document.querySelector(s).options.length>1', arg=pick); p.select_option(pick, 'T0'); p.wait_for_timeout(150)
    ok(T + ' a balance template on a settled patient does not go out empty', p.locator(q['send']).is_disabled() and '{balance_due}' in p.inner_text(q['note'])); ctx.close()
    db = data(); ctx, p, st = start(b, db, url); q = opener(p); draft(p, st, q, money, GOOD)
    p.evaluate("()=>{SyDialog.prompt=async()=>'قالب المستحقات'}"); p.evaluate('waTplSaveCurrent()' if name == 'card' else 'prmTplSaveCurrent()'); p.wait_for_timeout(500)
    body = [x[2] for x in db.writes if x[0] == 'wa_message_templates']; body = (body[-1][0] if isinstance(body[-1], list) else body[-1])['body'] if body else ''
    ok(T + ' the template keeps the placeholder, not this patient\'s amount', '{balance_due}' in body and '350' not in body and '{الاسم}' in body, body); ctx.close()

def everything(b, quick=False):
    S = [(390, 844, 'light', 'ar')] if quick else [(1366, 768, 'light', 'ar'), (1366, 768, 'dark', 'en'), (390, 844, 'dark', 'ar'), (360, 740, 'light', 'en')]
    for n, u, o in (('card', 'patient-profile.html?id=P1', card), ('page', 'patients.html', page)):
        for a in S: flow(b, n, u, o, *a)
        cases(b, n, u, o); late(b, n, u, o)
MUTANTS = [
    ('the card does not know the balance', 'pp-wa.js', 'if (due && due.text) d.balance_due = due.text;', ''),
    ('the page does not know the balance', 'patients.html', 'if (due && due.text) d.balance_due = due.text;', ''),
    ('the button is not stopped', 'supabase-init.js', 'btn.disabled = L.length > 0;', 'btn.disabled = false;'),
    ('the card sends by function anyway', 'pp-wa.js', 'if (!ppWaGuard()) return;', ''),
    ('typing does not re-check (card)', 'pp-wa.js', "if (taId === 'ppWaComposeMsg') ppWaGuard();", "if (taId === 'ppWaComposeMsg' && !window.__g) { window.__g = 1; ppWaGuard(); }"),
    ('typing does not re-check (page)', 'patients.html', "' حرف';\n  prmAiGuard();", "' حرف';"),
    ('the template bakes the amount (card)', 'pp-wa.js', 'body = window.SyClinicMsg.unDue(body, _ppWaVars.balance_due);', '{}'),
    ('the template bakes the amount (page)', 'patients.html', 'body = window.SyClinicMsg.unDue(body, (prmAiDue(_prmAiCur.patient) || {}).text);', ''),
    ('silent when nothing is owed', 'supabase-init.js', '(!d.text ? NOTE.none', "(!d.text ? ''"),
    ('a late reply enters another message (card)', 'pp-wa.js', 'if (seq !== _ppWaSeq || !ppWaIsOpen()) return;', ''),
    ("one patient's amount enters another's message", 'patients.html', 'if (_prmAiCur !== cur) return;   /* أُغلقت', '/* أُغلقت'),
    ('… through the default wording', 'patients.html', 'if (_prmAiCur !== cur) return;   /* مرآةُ prmAiRun */', ''),
    ('overlapping loads double the balance', 'patients.html', 'if (seq !== loadFinancials.seq) return;', ''),
    ('a failed read says nothing is owed', 'patient-profile.html', '_sessLoadedOk = !sdErr;', '_sessLoadedOk = true;'),
    ('copying hides the blank', 'pp-wa.js', "_raw ? '⚠️ نُسخ النص", "false ? '⚠️ نُسخ النص"),
    ('the note is not in the window', 'patient-profile.html', '<div id="ppWaGuardNote" class="wa-note" role="status" style="display:none;"></div>', ''),
]
with sync_playwright() as pw:
    b = pw.chromium.launch()
    if not SELF:
        everything(b)
        for f in F: print('FAIL ' + f)
        print(('✅' if not F else '❌') + ' رصيدُ المريض بالرسائل بمتصفحٍ حقيقي: %d/%d' % (N[0] - len(F), N[0])); sys.exit(1 if F else 0)
    red = 0
    for name, fn, a, c in MUTANTS:
        MUT[0] = (fn, a, c); bit = None
        try: everything(b, True)
        except Bite as e: bit = str(e)
        except AssertionError as e: print('⛔ ' + str(e)); sys.exit(1)
        except Exception as e: bit = 'timeout: ' + str(e).split('\n')[0][:80]
        if bit: red += 1
        else: print('MUTANT SURVIVED: ' + name)
        if os.environ.get('MB_VERBOSE'): print('  %s ⇐ %s' % (name, bit))
    print(('✅' if red == len(MUTANTS) else '❌') + ' رصيدُ المريض بالرسائل: %d/%d طفرة تعضّ' % (red, len(MUTANTS))); sys.exit(0 if red == len(MUTANTS) else 1)
