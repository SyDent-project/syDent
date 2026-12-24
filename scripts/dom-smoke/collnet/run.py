# -*- coding: utf-8 -*-
# مثبتُ أساس «التحصيل (بعد المخبر)» بتقارير الأطباء — بالنقر كما ينقر المالك، بمتصفّح Chromium حقيقي.
# الصفحةُ الحيّة (provider-reports.html) فوق خادمٍ محلي، وواجهةُ Supabase مُعترَضة بمحاكي PostgREST صغير
# يطبّق الفلاتر (eq · neq · in · gte · lte · المضمَّن ledger_payments.date) — لأن الرقم هنا هو المُثبَت لا النص.
# القاعدة: «المقبوض يسدّ المخبر أولاً» (قرار المالك 14/12/2026) — طبيبٌ بنسبة 30٪، تشرين الثاني 2026، وتشرين الأول قبله:
#   تاج s0 بـ400,000 مخبره 100,000 · دفعةُ تشرين الأول 200,000 تسدّ مخبرَه كاملاً ⇒ دفعةُ تشرين الثاني 200,000 سليمة
#   تاج s1 بـ600,000 مخبره 150,000 أُرسل 30/10 · دفعةُ تشرين الثاني 300,000 تسدّه ⇒ مخبرُ فترةٍ سابقة يُخصم من دفعة اليوم
#   مسودّةُ مخبرٍ 50,000 على s1 (لم تُرسل) ⇒ خارج الحساب · مخبرٌ بلا جلسة 40,000 بتاريخ إرساله
#   جلسة s5 بـ100,000 مخبرها 40,000 وُزّع عليها يدوياً 160,000 ⇒ أوّلُ 40,000 فقط يُخصم (لا يتجاوز المخبر)
# المتوقّع: التحصيل 580,000 − (150,000 + 40,000) = 390,000 ⇒ المستحق 117,000 · الرصيد السابق صفر
# (مستحق تشرين الأول 42,000 = 30٪ × (280,000 − 100,000 − 40,000) دُفع كاملاً) · الدولار 250 − 100 = 150 ⇒ 45.
# حالة fail: ربطُ المخابر بجلساتها يفشل ⇒ توستٌ معلَن + كلُّ مخبرٍ بتاريخ إرساله (580,000 − 40,000 = 540,000).
# --self-test: طفراتٌ بالمعادلة يجب أن تحمّر. بلا playwright ⇒ يتخطّى نفسه ويخرج بـ0.
import os, sys, json, re, threading, functools, base64
from urllib.parse import urlsplit, parse_qsl
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..', '..'))
SELF = '--self-test' in sys.argv
SHOTS = os.environ.get('COLLNET_SHOTS')   # مجلّدٌ لحفظ لقطات المراجعة (اختياري)

try:
    from playwright.sync_api import sync_playwright
    from _fonts.hermetic import hermetic_fonts
except ImportError:
    print('⏭️  playwright غير مثبت — تخطّي مثبت التحصيل بعد المخبر'); sys.exit(0)

UID = '11111111-1111-1111-1111-111111111111'
SB = 'https://nxkalpjrqvpglphmiuui.supabase.co'
FROM, TO = '2026-11-01', '2026-11-30'

def fixture():
    docs = [dict(id='d1', owner_id=UID, name='د. المالك', is_owner=True, is_active=True, provider_type='doctor', share_percent=None, color='#2ee89e'),
            dict(id='d2', owner_id=UID, name='د. براء', is_owner=False, is_active=True, provider_type='doctor', share_percent=30, color='#60a5fa')]
    pats = [dict(id='p1', doctor_id=UID, name='محمد', created_at='2026-09-01T10:00:00Z')]
    def S(i, cost, date, cur='SYP'):
        return dict(id=i, doctor_id=UID, patient_id='p1', status='completed', currency=cur, cost=cost, date=date, provider_id='d2', type='تاج',
                    treatment_key='crown', tooth_num='16', created_at=date + 'T10:00:00Z')
    sess = [S('s0', 400000, '2026-10-05'), S('s1', 600000, '2026-11-05'), S('s4', 500, '2026-11-07', 'USD'), S('s5', 100000, '2026-10-04')]
    def P(i, amt, date, cur='SYP'): return dict(id=i, doctor_id=UID, patient_id='p1', amount=amt, currency=cur, date=date, method='cash', created_at=date + 'T11:00:00Z')
    pays = [P('y0', 200000, '2026-10-10'), P('y1', 200000, '2026-11-03'), P('y2', 300000, '2026-11-08'), P('y4', 250, '2026-11-09', 'USD'),
            P('y5', 80000, '2026-10-12'), P('y6', 80000, '2026-11-12')]
    def SP(i, pay, s, amt, date, cur='SYP'):
        return dict(id=i, doctor_id=UID, payment_id=pay, session_id=s, provider_id='d2', amount=amt, currency=cur, is_unearned=False, patient_id='p1',
                    ledger_payments=dict(date=date), ledger_sessions=dict(status='completed'))
    splits = [SP('sp0', 'y0', 's0', 200000, '2026-10-10'), SP('sp1', 'y1', 's0', 200000, '2026-11-03'),
              SP('sp2', 'y2', 's1', 300000, '2026-11-08'), SP('sp4', 'y4', 's4', 250, '2026-11-09', 'USD'),
              SP('sp5a', 'y5', 's5', 80000, '2026-10-12'), SP('sp5b', 'y6', 's5', 80000, '2026-11-12')]
    def L(i, cost, sent, sid=None, cur='SYP', st='sent'):
        return dict(id=i, doctor_id=UID, patient_id='p1', provider_id='d2', cost=cost, currency=cur, date_sent=(sent + 'T10:00:00Z') if sent else None, status=st,
                    session_id=sid, tooth_num='16', work_type='تاج')
    labs = [L('l0', 100000, '2026-10-06', 's0'), L('l1', 150000, '2026-10-30', 's1'), L('l2', 40000, '2026-11-09'), L('l4', 100, '2026-11-10', 's4', 'USD'),
            L('l5', 50000, None, 's1', st='draft'), L('l6', 40000, '2026-10-05', 's5')]
    payouts = [dict(id='po0', owner_id=UID, provider_id='d2', amount=42000, currency='SYP', paid_at='2026-10-20T10:00:00Z', payment_method='cash')]
    return dict(clinic_doctors=docs, patients=pats, ledger_sessions=sess, ledger_payments=pays, payment_splits=splits, lab_orders=labs,
                provider_payouts=payouts, appointments=[], treatments=[], inventory_items=[], inventory_movements=[], account_adjustments=[],
                clinic_settings=[dict(owner_id=UID, clinic_name='عيادة', currency='SYP', multi_currency_enabled=True)],
                clinic_employees=[dict(id='e1', owner_id=UID, name='Owner', role='owner', is_active=True)],
                trial_requests=[dict(id='tr1', user_id=UID, status='accepted', plan='pro', created_at='2026-01-01T10:00:00Z')])

# ── محاكي فلاتر PostgREST (ما تستعمله الصفحة فقط) ──
def _get(r, key):
    v = r
    for k in key.split('.'):
        v = v.get(k) if isinstance(v, dict) else None
    return v
def _s(v): return str(v).lower() if isinstance(v, bool) else str(v)
def _cmp(a, b):   # تواريخ/طوابع بصيغ ISO ⇒ مقارنةٌ نصّية؛ أرقام ⇒ رقمية
    try: return (float(a) > float(b)) - (float(a) < float(b))
    except (TypeError, ValueError): return (str(a) > str(b)) - (str(a) < str(b))
def _project(rows, sel):
    if not sel or '*' in sel: return rows
    cols, depth, cur = [], 0, ''
    for ch in sel:
        if ch == '(': depth += 1
        elif ch == ')': depth -= 1
        if ch == ',' and depth == 0: cols.append(cur); cur = ''
        else: cur += ch
    cols.append(cur)
    names = [re.split(r'[!(]', c.strip())[0] for c in cols if c.strip()]
    return [dict((k, r.get(k)) for k in names) for r in rows]
def apply_filters(rows, query):
    sel = dict(parse_qsl(query, keep_blank_values=True)).get('select')
    rows = _filter(rows, query)
    return _project(rows, sel)
def _filter(rows, query):
    for k, v in parse_qsl(query, keep_blank_values=True):
        if k in ('select', 'order', 'limit', 'offset') or '.' not in v: continue
        op, val = v.split('.', 1)
        if op == 'not':
            if val == 'is.null': rows = [r for r in rows if _get(r, k) is not None]
            continue
        if op == 'eq':    rows = [r for r in rows if _s(_get(r, k)) == val]
        elif op == 'neq': rows = [r for r in rows if _s(_get(r, k)) != val]
        elif op == 'in':
            vals = set(x.strip('"') for x in val.strip('()').split(','))
            rows = [r for r in rows if _s(_get(r, k)) in vals]
        elif op == 'gte': rows = [r for r in rows if _get(r, k) is not None and _cmp(_get(r, k), val) >= 0]
        elif op == 'lte': rows = [r for r in rows if _get(r, k) is not None and _cmp(_get(r, k), val) <= 0]
        elif op == 'is' and val == 'null': rows = [r for r in rows if _get(r, k) is None]
    return rows

def b64(o): return base64.urlsafe_b64encode(json.dumps(o).encode()).decode().rstrip('=')
USER = dict(id=UID, aud='authenticated', role='authenticated', email='owner@x.test', user_metadata=dict(full_name='د. المالك'), app_metadata={})
JWT = b64(dict(alg='HS256', typ='JWT')) + '.' + b64(dict(sub=UID, exp=4102444800, role='authenticated', aud='authenticated')) + '.sig'
SESSION = dict(access_token=JWT, refresh_token='r', token_type='bearer', expires_in=3600, expires_at=4102444800, user=USER)

class Quiet(SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Quiet, directory=ROOT))
threading.Thread(target=srv.serve_forever, daemon=True).start()
BASE = 'http://127.0.0.1:%d' % srv.server_address[1]

READ_CARD = """()=>{
  const out = {}; let cur = '';
  const root = document.getElementById('provList');
  root.querySelectorAll(':scope > div, :scope > .prov-card, .prov-card').forEach(()=>{});
  const cards = [...root.querySelectorAll('.prov-card')];
  // الطبقات: رأسُ العملة يسبق بطاقاتها؛ نأخذ بطاقاتِ د. براء بالترتيب (ل.س ثم $)
  const list = cards.filter(c => /براء|Baraa/.test(c.innerText)).map(c => {
    const rows = {};
    c.querySelectorAll('.prov-row').forEach(r => { const k = r.querySelector('.k'), v = r.querySelector('.v');
      if (k && v) rows[(k.childNodes[0] && k.childNodes[0].textContent || '').trim()] = v.innerText.trim(); });
    const box = c.querySelector('.payout-box .amt');
    return { rows, box: box ? box.innerText.trim() : '', text: c.innerText };
  });
  return list;
}"""

def num(s):
    m = re.search(r'-?−?[\d,]+(?:\.\d+)?', s or '')
    if not m: return None
    t = m.group(0).replace(',', '').replace('−', '-')
    return float(t)

def run(variant='base', mut=None, lang='ar', theme='light', width=1280, shot=None):
    T = fixture()
    def api(route, request):
        u = request.url; sp = urlsplit(u); path = sp.path; m = request.method
        H = {'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*', 'access-control-expose-headers': 'content-range'}
        def js(body, status=200, extra=None):
            h = dict(H); h.update(extra or {})
            route.fulfill(status=status, content_type='application/json', headers=h, body=json.dumps(body))
        if m == 'OPTIONS': return route.fulfill(status=200, headers=H)
        if path.startswith('/auth/v1/user'): return js(USER)
        if path.startswith('/auth/v1/'): return js(SESSION)
        if path.startswith('/rest/v1/rpc/'):
            fn = path.rsplit('/', 1)[1]
            R = dict(my_access_level='full', is_platform_admin=False, my_subscription_state=dict(status='active', plan='pro', ends_at='2099-01-01'))
            return js(R.get(fn))
        if path.startswith('/rest/v1/'):
            t = path.split('/')[3]
            if m not in ('GET', 'HEAD'): return js([])
            if variant == 'fail' and t == 'lab_orders' and 'session_id=in.' in (sp.query or ''): return js(dict(code='500', message='boom'), 500)
            # fail_ctx: الربطُ يفشل لسياق «ما قبل الفترة» وحده (طلبُه لا يحمل s4، جلسةَ الدولار بالفترة)
            if variant == 'fail_ctx' and t == 'lab_orders' and 'session_id=in.' in (sp.query or '') and 's4' not in (sp.query or ''): return js(dict(code='500', message='boom'), 500)
            rows = apply_filters(T.get(t, []), sp.query or '')
            rng = '0-%d/%d' % (max(0, len(rows) - 1), len(rows))
            if 'vnd.pgrst.object' in (request.headers.get('accept') or ''):
                return js(rows[0], 200, {'content-range': rng}) if rows else js(dict(code='PGRST116', message='no rows'), 406)
            return js(rows, 200, {'content-range': rng})
        return js({})
    res = {}
    with sync_playwright() as p:
        b = p.chromium.launch()
        ctx = b.new_context(viewport={'width': width, 'height': 900}, is_mobile=width < 600, has_touch=width < 600)
        hermetic_fonts(ctx)
        ctx.route(SB + '/**', api)
        ctx.route(re.compile(r'.*(sentry|realtime|websocket).*'), lambda r, q: r.abort())
        if mut:
            for fname, fn in mut.items():
                src = open(os.path.join(ROOT, fname), encoding='utf-8').read(); new = fn(src)
                assert new != src, 'طفرةٌ بلا مرساة: ' + fname
                ctx.route(re.compile(r'.*/' + re.escape(fname) + r'(\?.*)?$'),
                          lambda r, q, body=new: r.fulfill(status=200, content_type='text/html; charset=utf-8' if fname.endswith('.html') else 'application/javascript; charset=utf-8', body=body))
        ctx.add_init_script("try{localStorage.setItem('sydent.auth',%s);localStorage.setItem('sydent.lang',%s);localStorage.setItem('sydent_theme',%s);if(!sessionStorage.getItem('__cn')){sessionStorage.setItem('__cn','1');localStorage.setItem('sydent_pr_basis','production');}}catch(e){}"
                            % (json.dumps(json.dumps(SESSION)), json.dumps(lang), json.dumps(theme)))
        pg = ctx.new_page(); errs = []; toasts = []
        pg.on('pageerror', lambda e: errs.append(str(e)))
        pg.goto(BASE + '/provider-reports.html?from=%s&to=%s' % (FROM, TO), wait_until='load')
        pg.wait_for_function("()=>document.querySelector('#provList .prov-card, #provList .empty-state')", timeout=20000)
        pg.wait_for_timeout(500)
        res['net_cards'] = pg.evaluate(READ_CARD)
        pg.evaluate("()=>{ window.__toasts=[]; const o=window.showToast; window.showToast=function(m){ window.__toasts.push(String(m)); return o && o.apply(this, arguments); }; }")
        pg.click('.basis-btn[data-basis="collection_net"]')
        pg.wait_for_function("()=>document.querySelector('.basis-btn[data-basis=collection_net]').classList.contains('active')")
        pg.wait_for_timeout(900)
        res['cards'] = pg.evaluate(READ_CARD)
        res['toasts'] = pg.evaluate("()=>window.__toasts.slice()")
        res['help'] = pg.evaluate("()=>document.getElementById('basisHelp').innerText")
        res['saved'] = pg.evaluate("()=>localStorage.getItem('sydent_pr_basis')")
        # كشفُ الحساب (طبقة الليرة): رصيدُه الختامي = البطاقة
        pg.evaluate("()=>openLedger('d2','SYP')"); pg.wait_for_timeout(400)
        res['ledger'] = pg.evaluate("()=>{ const L=_ledgerLast; return L ? { due: L.due, closing: L.closing, opening: L.opening, sum: L.entries.filter(e=>e.kind!=='pay').reduce((a,e)=>a+e.amt,0), kinds: L.entries.map(e=>e.kind), subs: L.entries.map(e=>e.sub) } : null; }")
        pg.evaluate("()=>closeModal('ledgerModal')")
        res['csv'] = pg.evaluate("()=>{ const r=buildCsvRows(), h=r[0], b=h.indexOf('أساس الحساب'), d=h.indexOf('مستحق الفترة'); return r.filter(x=>x[1]==='د. براء').map(x=>[x[0], x[b], x[d]]); }")
        # إعادة التحميل تحفظ الأساس وترسمه مكتملاً
        pg.reload(wait_until='load')
        pg.wait_for_function("()=>document.querySelector('#provList .prov-card')", timeout=20000); pg.wait_for_timeout(900)
        res['reload_active'] = pg.evaluate("()=>document.querySelector('.basis-btn.active').getAttribute('data-basis')")
        res['reload_cards'] = pg.evaluate(READ_CARD)
        # تخطيطُ الأزرار: كلُّها ظاهرةٌ داخل الشريط، بلا فيضٍ أفقي
        res['layout'] = pg.evaluate("""()=>{ const t=document.getElementById('basisToggle').getBoundingClientRect();
          const bs=[...document.querySelectorAll('.basis-btn')].map(b=>{const r=b.getBoundingClientRect(); return {l:r.left,r:r.right,t:r.top,b:r.bottom,w:b.scrollWidth,cw:b.clientWidth};});
          return { inside: bs.every(r=>r.l>=t.left-1&&r.r<=t.right+1&&r.t>=t.top-1&&r.b<=t.bottom+1), noClip: bs.every(r=>r.w<=r.cw+1), docOverflow: document.documentElement.scrollWidth>window.innerWidth+1 }; }""")
        res['missing'] = pg.evaluate("()=>(window.SyI18n && window.SyI18n.missing || []).slice()") if lang == 'en' else []
        if shot:
            pg.evaluate("()=>window.scrollTo(0,0)")
            pg.screenshot(path=shot, full_page=True)
        res['errs'] = errs
        b.close()
    return res

fails = []
def ok(name, cond, detail=''):
    if not cond: fails.append(name)
    if not SELF: print(('PASS ' if cond else 'FAIL ') + name + (('\n      ' + str(detail)) if (detail and not cond) else ''))

def syp(cards): return cards[0] if cards else {'rows': {}, 'box': '', 'text': ''}
def usd(cards): return cards[1] if len(cards) > 1 else {'rows': {}, 'box': '', 'text': ''}
def row(card, *keys):
    for k in keys:
        if k in card['rows']: return num(card['rows'][k])
    return None

def check_base(r, tag):
    c, u = syp(r['cards']), usd(r['cards'])
    ok(tag + 'no JS error', not r['errs'], r['errs'][:3])
    ok(tag + 'SYP: collected 580,000', row(c, 'التحصيل النقدي بالفترة', 'Cash collected in the period') == 580000, c['rows'])
    ok(tag + 'SYP: lab deducted 190,000 (150,000 covered by this payment + 40,000 unlinked; s0/s5 labs covered in October; draft out)', row(c, 'خصم المخبر من المقبوض', 'Lab deducted from what was collected') == 190000, c['rows'])
    ok(tag + 'SYP: basis 390,000', row(c, 'أساس الحساب (التحصيل بعد المخبر)', 'Calculation basis (Collections after lab)') == 390000, c['rows'])
    ok(tag + 'SYP: due 117,000 (30%)', row(c, 'مستحق الفترة', 'Due for the period') == 117000, c['rows'])
    ok(tag + 'SYP: earlier balance settled ⇒ closing 117,000', num(c['box']) == 117000, c['box'])
    ok(tag + 'USD layer apart: 250 − 100 ⇒ basis 150, due 45', row(u, 'أساس الحساب (التحصيل بعد المخبر)', 'Calculation basis (Collections after lab)') == 150 and row(u, 'مستحق الفترة', 'Due for the period') == 45, u['rows'])

if not SELF:
    out = SHOTS
    r = run('base', shot=(out + '/desktop-light-ar.png') if out else None)
    n = syp(r['net_cards'])
    ok('before: the «net» basis untouched (600,000 − 190,000 = 410,000 production basis... production basis default)', row(n, 'الإنتاج') == 600000, n['rows'])
    check_base(r, 'ar: ')
    ok('help text names the new rule', 'يسدّ المخبر' in r['help'], r['help'])
    ok('basis remembered', r['saved'] == 'collection_net', r['saved'])
    L = r['ledger']
    ok('ledger: due = card (117,000) and earnings lines add up to it', L and abs(L['due'] - 117000) < 0.01 and abs(L['sum'] - 117000) < 0.01, L)
    ok('ledger: the lab covered by a payment shows inside its collection line', L and any('مخبر 150,000' in s for s in L['subs']), L and L['subs'])
    ok('ledger: the unlinked lab is its own line', L and L['kinds'].count('lab') == 1, L and L['kinds'])
    ok('ledger: earlier balance 0 (October paid in full)', L and abs(L['opening'] or 0) < 0.01, L)
    ok('CSV: basis and due follow the card', ['SYP', 390000, 117000] in [[x[0], x[1], x[2]] for x in r['csv']], r['csv'])
    ok('reload: the basis stays on «collection after lab» and draws complete numbers', r['reload_active'] == 'collection_net' and row(syp(r['reload_cards']), 'مستحق الفترة') == 117000, (r['reload_active'], syp(r['reload_cards'])['rows']))
    ok('desktop: the four buttons sit inside the bar, unclipped', r['layout']['inside'] and r['layout']['noClip'] and not r['layout']['docOverflow'], r['layout'])
    ok('no failure toast on the happy path', not any('تعذّر' in t for t in r['toasts']), r['toasts'])

    for (lang, theme, w, nm) in (('ar', 'dark', 390, 'mobile-dark-ar'), ('en', 'light', 390, 'mobile-light-en'), ('en', 'dark', 1280, 'desktop-dark-en')):
        rr = run('base', lang=lang, theme=theme, width=w, shot=(out + '/' + nm + '.png') if out else None)
        check_base(rr, nm + ': ')
        ok(nm + ': buttons inside the bar, unclipped, no page overflow', rr['layout']['inside'] and rr['layout']['noClip'] and not rr['layout']['docOverflow'], rr['layout'])
        if lang == 'en':
            AR = re.compile(r'[؀-ۿ]')
            data = {'د. براء', 'د. المالك', 'محمد', 'تاج', 'عيادة'}
            left = [x for x in rr['missing'] if AR.search(re.sub('|'.join(map(re.escape, data)), '', x)) and not re.fullmatch(r'\s*[؀-ۿ]{1,2}\s*', x)]
            ok(nm + ': every new string in English', not left, left[:8])

    f = run('fail', shot=(out + '/fail-ar.png') if out else None)
    c = syp(f['cards'])
    ok('fail: no JS error', not f['errs'], f['errs'][:3])
    ok('fail: announced by a toast', any('تعذّر ربط المخابر' in t for t in f['toasts']), f['toasts'])
    ok('fail: every lab taken off on its sent date (580,000 − 40,000 = 540,000)', row(c, 'أساس الحساب (التحصيل بعد المخبر)') == 540000, c['rows'])
    ok('fail: the card says why', 'تعذّر ربط المخابر بجلساتها' in c['text'], c['text'][:300])
    g = run('fail_ctx')
    c = syp(g['cards'])
    ok('fail_ctx: no JS error', not g['errs'], g['errs'][:3])
    ok('fail_ctx: announced by a toast', any('تعذّر ربط المخابر' in t for t in g['toasts']), g['toasts'])
    ok('fail_ctx: one context failing puts every context on sent-date (540,000 — no lab taken twice)', row(c, 'أساس الحساب (التحصيل بعد المخبر)') == 540000, c['rows'])
    print(('✅' if not fails else '❌') + ' collnet: %d فشل' % len(fails))
    srv.shutdown(); sys.exit(1 if fails else 0)

PR, DS = 'provider-reports.html', 'doctor-share.js'
MUTANTS = [
    ('lab covered by payments ignored', {PR: lambda s: s.replace("if (mine) ded += dd[sp.id] || 0;", "if (mine) ded += 0;", 1)}),
    ('linked labs also taken at sent date (double)', {PR: lambda s: s.replace("if (match && !_cnLabFollowsPay(lo)) ded += Number(lo.cost) || 0;", "if (match) ded += Number(lo.cost) || 0;", 1)}),
    ('basis reads raw collection', {PR: lambda s: s.replace("if (basis === 'collection_net') return stats.collectionNet;", "if (basis === 'collection_net') return stats.collection;", 1)}),
    ('earlier-period link not loaded', {PR: lambda s: s.replace("collNetSess   = ctx.collNetSess;", "collNetSess   = null;", 1)}),
    ('payments take more than the lab', {DS: lambda s: s.replace("var take = Math.min(amt, Math.max(0, left));", "var take = amt;", 1)}),
    ('draft lab orders counted', {DS: lambda s: s.replace(".neq('status', 'rejected').not('date_sent', 'is', null).in('session_id', ids)", ".neq('status', 'rejected').in('session_id', ids)", 1)}),
    ('earlier-period splits lose their id', {PR: lambda s: s.replace("pSplits.push({ id: r.id, payment_id", "pSplits.push({ payment_id", 1)}),
    ('one failing context left mixed with the others', {PR: lambda s: s.replace("if (failed || t.win === null || ctxs.some(function(c){ return c.collNetSess === null; })) {", "if (false) {", 1)}),
    ('lab selects lose session_id', {PR: lambda s: s.replace(".select('id,patient_id,tooth_num,cost,status,date_sent,provider_id,currency,session_id,ledger_sessions(date)')", ".select('id,patient_id,tooth_num,cost,status,date_sent,provider_id,currency')", 1)}),
]
bit = 0
for name, mut in MUTANTS:
    try:
        fails = []
        if name.startswith('one failing context'):
            g = run('fail_ctx', mut)
            red = row(syp(g['cards']), 'أساس الحساب (التحصيل بعد المخبر)') != 540000
        else:
            r = run('base', mut)
            check_base(r, '')
            L = r['ledger']
            if not (L and abs(L['opening'] or 0) < 0.01): fails.append('opening')
            red = bool(fails)
    except AssertionError as e:
        print('❌ ' + str(e)); red = False
    if red: bit += 1
    else: print('❌ طفرةٌ لم تعضّ: ' + name)
srv.shutdown()
print(('✅' if bit == len(MUTANTS) else '❌') + ' collnet --self-test: %d/%d طفرات تعضّ' % (bit, len(MUTANTS)))
sys.exit(0 if bit == len(MUTANTS) else 1)
