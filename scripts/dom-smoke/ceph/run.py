#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""M251 — تحليلُ السيفالومتريك على الصفحة الحقيقية بمتصفحٍ حقيقي فوق القاعدة الوهمية (e2e/backend.py).
يكمّل prove-ceph.js (الدوالُّ النقيّة والتوصيل) بما لا يراه إلا متصفح: زرُّ «تحليل» بعارض الأشعة، وضعُ النقاط بالنقر،
سحبُها، التراجع، الإزالة، المعايرة، الحفظُ التلقائي، الاعتمادُ وسحبُه، الحذف، والوضعان والواجهتان واللغتان.
  flow    — الزرُّ على السيفالومترية وحدها · ستاينر وحده (14 نقطة بالترتيب) · الحفظُ التلقائي بالملف المفتوح · السحب · التراجع ·
            الإزالة · المعايرة على الصورة نفسها · الاعتماد · التحريكُ يعيده مسودة · الحذف · Esc يغلق والعارضُ يبقى ·
            صفرُ كتابةٍ بأي جدولٍ مالي
  reload  — تحليلٌ محفوظ يُعرض بنقاطه وحالته · صورةٌ بمقاسٍ آخر للعرض فقط
  guard   — وضعُ القراءة (لا نقطةَ ولا زرَّ كتابة) · العرضُ التاريخي · جدولٌ غائب · قراءةٌ فاشلة لا تكتب
  looks   — حاسوب/هاتف × فاتح/داكن × عربي/إنجليزي: لا تمريرَ أفقياً · الأزرارُ داخل الشاشة · الإنجليزيةُ كاملة
--self-test: كلُّ طفرةٍ (ملفٌ يُخدَّم معدَّلاً) يجب أن تُسقط سيناريو."""
import os, sys, json, time
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'e2e'))
try:
    from playwright.sync_api import sync_playwright
except ImportError:
    print('⏭️  playwright غير مثبت — تخطّي مثبت تحليل السيفالومتريك على الصفحات الحقيقية'); sys.exit(0)
from backend import *
SELF = '--self-test' in sys.argv
PORT = 8870 + (1 if SELF else 0)
serve(PORT)
BASE = 'http://127.0.0.1:%d/' % PORT
FAILS, N, CTXS, MUT = [], [0], [], {}
class Bite(Exception): pass
def ok(tag, c, info=''):
    N[0] += 1
    if not c:
        FAILS.append(tag + (' — ' + str(info)[:300] if info != '' else ''))
        if SELF: raise Bite(tag)

IW, IH = 1200, 1000
def doc(did='X1', xtype='cephalometric', calib=None):
    return {'id': did, 'owner_id': UID, 'patient_id': 'P1', 'storage_path': UID + '/P1/' + did + '.png', 'file_name': did.lower() + '.png', 'mime_type': 'image/png',
            'size_bytes': 1000, 'category': 'xray', 'xray_type': xtype, 'teeth': [], 'taken_at': '2026-12-01', 'calib_mm_per_px': calib, 'annotations': [],
            'created_at': '2026-12-01T09:00:00Z', 'note': None, 'tooth_num': None, 'session_id': None, 'appointment_id': None, 'portal_shared': False}
def case_row(cid='C1', status='active'):
    return {'id': cid, 'doctor_id': UID, 'patient_id': 'P1', 'status': status, 'started_on': '2026-03-10', 'retention_on': None, 'ended_on': None, 'arches': 'both',
            'created_at': '2026-03-10T09:00:00Z', 'updated_at': '2026-03-10T09:00:00Z'}
STEINER = ['S', 'N', 'A', 'U1A', 'U1', 'U1F', 'L1', 'L1A', 'L1F', 'B', 'Pog', 'Gn', 'Go', 'Mo']
SPOTS = {'S': (300, 300), 'N': (900, 260), 'A': (930, 560), 'U1A': (900, 560), 'U1': (960, 700), 'U1F': (975, 650), 'L1': (950, 690), 'L1A': (880, 800),
         'L1F': (955, 740), 'B': (920, 800), 'Pog': (930, 880), 'Gn': (910, 920), 'Go': (450, 820), 'Mo': (700, 690)}
def mk_db(docs=None, cases=None, analyses=None):
    db = base_db()
    db.t['patient_documents'] = docs if docs is not None else [doc()]
    db.t['ortho_cases'] = cases if cases is not None else [case_row()]
    db.t['ceph_analyses'] = analyses or []
    return db

def ctx_for(b, db, w=1366, h=768, theme='light', lang='ar'):
    ctx = context(b, db, w, h, theme, lang); CTXS.append(ctx)
    def serve_mut(rt):
        name = rt.request.url.split('?')[0].split('/')[-1]
        if name in MUT:
            s = open(os.path.join(ROOT, name), encoding='utf-8').read(); a, r = MUT[name]
            if a not in s: raise RuntimeError('طفرةٌ بلا مرساة: ' + name)
            return rt.fulfill(status=200, content_type='text/html; charset=utf-8' if name.endswith('.html') else ('text/css; charset=utf-8' if name.endswith('.css') else 'application/javascript; charset=utf-8'), body=s.replace(a, r, 1))
        return rt.fallback()
    ctx.route('http://127.0.0.1:%d/**' % PORT, serve_mut)
    return ctx

# صورةٌ مصطنعة بالمقاس المعروف (data URL) — رابطُ «التخزين» الذي يعطيه urlFor
IMG = """(function(a){var c=document.createElement('canvas');c.width=a[0];c.height=a[1];var g=c.getContext('2d');
  var gr=g.createLinearGradient(0,0,a[0],a[1]);gr.addColorStop(0,'#111');gr.addColorStop(1,'#999');g.fillStyle=gr;g.fillRect(0,0,a[0],a[1]);
  g.fillStyle='#ddd';g.beginPath();g.arc(a[0]*0.6,a[1]*0.5,a[1]*0.35,0,6.28);g.fill();window.__cephImg=c.toDataURL('image/png');})"""
def open_card(b, db, w=1366, h=768, theme='light', lang='ar', ctx=None, iw=IW, ih=IH):
    ctx = ctx or ctx_for(b, db, w, h, theme, lang)
    p = ctx.new_page(); p.set_default_timeout(15000); errs = []
    p.on('pageerror', lambda e: errs.append(str(e)[:300]))
    p.goto(BASE + 'patient-profile.html?id=P1')
    p.wait_for_selector('#upperJaw [data-tooth-cell="26"] svg', timeout=20000)
    p.wait_for_timeout(400)
    p.evaluate("(function(){window.__toasts=[];var o=window.showToast;window.showToast=function(m){window.__toasts.push(String(m));return o&&o.apply(this,arguments);};})()")
    p.evaluate(IMG, [iw, ih])
    return ctx, p, errs

def open_viewer(p, did='X1'):
    p.evaluate("""(function(id){ var rows=(window.__cephDocs||[]); })""", did)
    p.evaluate("""(async function(id){ var r=await window.sb.from('patient_documents').select('*').eq('patient_id','P1'); var docs=(r.data||[]).filter(function(d){return d.category==='xray';});
      window.__cephDocs=docs; SyXrayViewer.open({docs:docs,index:Math.max(0,docs.findIndex(function(d){return d.id===id;})),urlFor:async function(){return window.__cephImg;},onSaved:function(){}}); })""", did)
    p.wait_for_selector('#xrViewer:not([hidden])'); p.wait_for_function("document.querySelector('#xrViewer .xrv-img').naturalWidth>0")
def open_ws(p, did='X1'):
    open_viewer(p, did)
    p.click('#xrViewer .xrv-ceph'); p.wait_for_selector('#cephWorkspace:not([hidden])')
    p.wait_for_function("SyCeph._state().iw>0 && (SyCeph._state().loaded || SyCeph._state().loadErr)")
    p.wait_for_timeout(150)
def scr(p, x, y):
    return p.evaluate("(function(a){var C=SyCeph._state(),r=document.querySelector('#cephWorkspace .cph-stage').getBoundingClientRect();return [r.left+a[0]*C.v.s+C.v.tx, r.top+a[1]*C.v.s+C.v.ty];})", [x, y])
def click_img(p, x, y):
    sx, sy = scr(p, x, y); p.mouse.click(sx, sy); p.wait_for_timeout(40)
def drag_img(p, x1, y1, x2, y2):
    a = scr(p, x1, y1); bb = scr(p, x2, y2)
    p.mouse.move(a[0], a[1]); p.mouse.down(); p.mouse.move((a[0] + bb[0]) / 2, (a[1] + bb[1]) / 2, steps=4); p.mouse.move(bb[0], bb[1], steps=4); p.mouse.up(); p.wait_for_timeout(60)
def st(p): return p.evaluate("(function(){var C=SyCeph._state();return {cur:C.cur,P:C.P,sel:C.sel,row:C.row,dirty:C.dirty,ro:C.ro,size:C.sizeBad,missing:C.missing,err:C.loadErr};})()")
def settle(p): p.wait_for_function("!SyCeph._state().dirty && !SyCeph._state().saving", timeout=8000)
def writes_of(db, tbl): return [(m, bdy, q) for (t, m, bdy, q) in db.writes if t == tbl]
def cw(db): return writes_of(db, 'ceph_analyses') + writes_of(db, 'patient_documents')
def toasts(p): return p.evaluate("window.__toasts.splice(0)")
def wtext(p): return p.evaluate("document.getElementById('cephWorkspace').innerText.replace(/\\s+/g,' ').trim()")
FIN = ('ledger_sessions', 'ledger_payments', 'payment_splits', 'payment_plans', 'account_adjustments', 'teeth_status', 'patients', 'appointments', 'ortho_cases', 'ortho_visits')

def sc_flow(b):
    db = mk_db(docs=[doc(), doc('X2', 'panoramic')])
    ctx, p, errs = open_card(b, db)
    open_viewer(p, 'X2')
    ok('flow: لا زرَّ تحليل على صورة بانوراما', p.locator('#xrViewer .xrv-ceph').is_hidden())
    p.evaluate("SyXrayViewer.close()"); p.wait_for_timeout(150)
    open_ws(p)
    ok('flow: الزرُّ يفتح المساحةَ فوق العارض بحالة «جديد» و21 نقطة', p.locator('.cph-state').inner_text().strip() == 'جديد' and p.locator('.cph-prog-n').inner_text().strip() == '0/21' and st(p)['cur'] == 'S')
    p.click('.cph-chip[data-an="downs"]'); p.click('.cph-chip[data-an="mcnamara"]'); p.wait_for_timeout(80)
    ok('flow: ستاينر وحده ⇒ 14 نقطة بالترتيب، ولا كتابةَ قبل أول نقطة', p.locator('.cph-pt').count() == 14 and p.locator('.cph-prog-n').inner_text().strip() == '0/14' and not writes_of(db, 'ceph_analyses'))
    p.click('.cph-chip[data-an="steiner"]'); p.wait_for_timeout(60)
    ok('flow: لا يُطفأ آخر تحليل', st(p)['sel'] == ['steiner'] and any('تحليلاً واحداً' in t for t in toasts(p)))
    sx0, sy0 = scr(p, *SPOTS['S']); p.mouse.dblclick(sx0, sy0); p.wait_for_timeout(120)
    ok('flow: نقرةٌ مزدوجة بالموضع نفسه تضع نقطةً واحدة (لا N فوق S)', sorted(st(p)['P'].keys()) == ['S'] and st(p)['cur'] == 'N', st(p)['P'])
    p.wait_for_timeout(500)
    order = ['S']
    for k in STEINER[1:]:
        order.append(st(p)['cur']); click_img(p, *SPOTS[k])
    settle(p)
    rows = db.t['ceph_analyses']
    ok('flow: النقرُ يضع النقطةَ الحالية وينتقل إلى التالية بالترتيب', order == STEINER, order)
    ok('flow: الحفظُ التلقائي — صفٌّ واحد للصورة بالمالك والمريض وملف التقويم المفتوح ومقاسها والتحليل', len(rows) == 1 and rows[0]['document_id'] == 'X1' and rows[0]['doctor_id'] == UID
       and rows[0]['patient_id'] == 'P1' and rows[0]['case_id'] == 'C1' and rows[0]['img_w'] == IW and rows[0]['img_h'] == IH and rows[0]['analyses'] == ['steiner'] and len(rows[0]['points']) == 14, rows)
    ok('flow: الإحداثياتُ بكسلاتُ الصورة (خطأ ≤ 1 بكسل)', all(abs(rows[0]['points'][k]['x'] - SPOTS[k][0]) <= 1.5 and abs(rows[0]['points'][k]['y'] - SPOTS[k][1]) <= 1.5 for k in STEINER),
       {k: rows[0]['points'][k] for k in ('S', 'N')})
    ok('flow: 14/14 والاعتمادُ متاح', p.locator('.cph-prog-n').inner_text().strip() == '14/14' and p.locator('.cph-top .cph-ok').is_enabled())
    n_ins = len([w for w in writes_of(db, 'ceph_analyses') if w[0] == 'POST'])
    ok('flow: إدراجٌ واحد ثم تحديثات', n_ins == 1, n_ins)
    # سحبُ نقطة (والعدسة تظهر أثناءه)
    a = scr(p, *SPOTS['A']); p.mouse.move(a[0], a[1]); p.mouse.down(); p.mouse.move(a[0] + 10, a[1] + 10, steps=3)
    lp = p.evaluate("!document.querySelector('.cph-loupe').hidden")
    p.mouse.move(a[0] + 30, a[1] + 20, steps=3); p.mouse.up(); p.wait_for_timeout(60); settle(p)
    pa = db.t['ceph_analyses'][0]['points']['A']
    ok('flow: سحبُ النقطة يصحّحها ويحفظها، والعدسةُ أثناءه وتختفي بعده', lp and pa['x'] > SPOTS['A'][0] + 5 and p.evaluate("document.querySelector('.cph-loupe').hidden"), pa)
    p.keyboard.press('Control+z'); p.wait_for_timeout(60); settle(p)
    pa = db.t['ceph_analyses'][0]['points']['A']
    ok('flow: Ctrl+Z يعيد النقطة', abs(pa['x'] - SPOTS['A'][0]) <= 1.5, pa)
    p.click('.cph-pt[data-k="S"]'); click_img(p, 500, 500); p.wait_for_timeout(250)
    ok('flow: نقرةٌ والنقطةُ الحالية موضوعة لا تنقلها', db.t['ceph_analyses'][0]['points']['S'] == {'x': 300, 'y': 300} and not st(p)['dirty'], db.t['ceph_analyses'][0]['points']['S'])
    p.click('.cph-pt[data-k="Mo"]'); p.click('.cph-rm'); p.wait_for_timeout(60); settle(p)
    ok('flow: «إزالة النقطة» تُزيلها والاعتمادُ يتعطّل', 'Mo' not in db.t['ceph_analyses'][0]['points'] and p.locator('.cph-prog-n').inner_text().strip() == '13/14' and p.locator('.cph-top .cph-ok').is_disabled())
    click_img(p, *SPOTS['Mo']); settle(p)
    # المعايرة: خطٌّ 200 بكسل = 20 مم
    p.click('.cph-cal .cph-b'); drag_img(p, 100, 100, 300, 100)
    p.wait_for_selector('.sy-dialog-input'); p.fill('.sy-dialog-input', '20'); p.click('.btn-sy-ok'); p.wait_for_timeout(400)
    pd = [w for w in writes_of(db, 'patient_documents') if w[0] == 'PATCH']
    ok('flow: المعايرةُ تُكتب على الصورة نفسها (0.1 مم/بكسل) وتظهر يدوية', pd and abs(pd[-1][1]['calib_mm_per_px'] - 0.1) < 0.002 and 'معايرة يدوية' in wtext(p), pd[-1:] or wtext(p)[:200])
    ok('flow: سحبُ خط المعايرة لم يحرّك نقطةً ولم يضع أخرى', len(db.t['ceph_analyses'][0]['points']) == 14)
    p.click('.cph-top .cph-ok'); p.wait_for_timeout(300)
    r = db.t['ceph_analyses'][0]
    ok('flow: الاعتماد ⇒ «معتمد» بكتابةٍ منفصلة', r['status'] == 'approved' and p.locator('.cph-state').inner_text().strip() == 'معتمد' and p.locator('.cph-top .cph-ok').is_hidden(), r.get('status'))
    drag_img(p, *SPOTS['B'], SPOTS['B'][0] + 15, SPOTS['B'][1]); settle(p)
    r = db.t['ceph_analyses'][0]
    ok('flow: تحريكُ نقطةٍ بعد الاعتماد يعيده مسودة (بالصفحة والحفظ)', r['status'] == 'draft' and p.locator('.cph-state').inner_text().strip() == 'مسودة', r.get('status'))
    p.click('.cph-top .cph-del'); p.wait_for_selector('.btn-sy-ok'); p.click('.btn-sy-ok'); p.wait_for_timeout(300)
    ok('flow: الحذفُ بعد السؤال يمحو الصف ويعيد المساحةَ فارغة', db.t['ceph_analyses'] == [] and p.locator('.cph-state').inner_text().strip() == 'جديد' and p.locator('.cph-prog-n').inner_text().strip() == '0/21')
    p.keyboard.press('Escape'); p.wait_for_timeout(200)
    ok('flow: Esc يغلق المساحة والعارضُ باقٍ', p.locator('#cephWorkspace').is_hidden() and p.locator('#xrViewer').is_visible())
    ok('flow: صفرُ كتابةٍ بأي جدولٍ مالي أو بملف التقويم', not [w for w in db.writes if w[0] in FIN], [w[0] for w in db.writes])
    ok('flow: بلا أخطاء صفحة', errs == [], errs)
    ctx.close()

def sc_reload(b):
    pts = {k: {'x': SPOTS[k][0], 'y': SPOTS[k][1]} for k in STEINER}
    db = mk_db(analyses=[{'id': 'A1', 'doctor_id': UID, 'patient_id': 'P1', 'document_id': 'X1', 'case_id': None, 'stage': None, 'points': pts, 'img_w': IW, 'img_h': IH,
                          'analyses': ['steiner'], 'status': 'approved', 'approved_at': '2026-12-02T10:00:00Z', 'approved_by': None, 'note': None, 'created_at': '2026-12-02T09:00:00Z'}])
    ctx, p, errs = open_card(b, db)
    open_ws(p)
    ok('reload: التحليلُ المحفوظ بنقاطه وحالته وتحليله', p.locator('.cph-state').inner_text().strip() == 'معتمد' and p.locator('.cph-prog-n').inner_text().strip() == '14/14'
       and p.locator('#cephWorkspace .cph-svg g.cph-p').count() == 14 and st(p)['sel'] == ['steiner'])
    ok('reload: فتحٌ بلا كتابة', not cw(db), cw(db))
    ctx.close()
    db = mk_db(analyses=[{'id': 'A1', 'doctor_id': UID, 'patient_id': 'P1', 'document_id': 'X1', 'points': pts, 'img_w': 600, 'img_h': 500, 'analyses': ['steiner'], 'status': 'draft'}])
    ctx, p, errs = open_card(b, db)
    open_ws(p)
    click_img(p, 100, 100); p.wait_for_timeout(200)
    ok('reload: صورةٌ بمقاسٍ آخر ⇒ تنبيهٌ وعرضٌ فقط بلا كتابة', st(p)['size'] and 'بمقاسٍ آخر' in wtext(p) and not cw(db))
    p.click('.cph-top .cph-del'); p.wait_for_selector('.btn-sy-ok'); p.click('.btn-sy-ok'); p.wait_for_timeout(300)
    click_img(p, *SPOTS['S']); p.wait_for_timeout(900)
    ok('reload: … والحذفُ متاحٌ فيُعاد الرسمُ على الصورة الحالية', db.t['ceph_analyses'] and db.t['ceph_analyses'][0]['img_w'] == IW and list(db.t['ceph_analyses'][0]['points']) == ['S'], db.t['ceph_analyses'])
    ok('reload: بلا أخطاء صفحة', errs == [], errs)
    ctx.close()

def sc_guard(b):
    db = mk_db(); db.rpc['my_subscription_state'] = {'level': 'read', 'plan': 'pro', 'status': 'expired'}
    ctx, p, errs = open_card(b, db)
    open_ws(p)
    click_img(p, *SPOTS['S']); p.wait_for_timeout(300)
    ok('guard: وضعُ القراءة — النقرُ لا يضع نقطة ولا يكتب، وأزرارُ الكتابة مخفيّة', st(p)['P'] == {} and not cw(db) and p.locator('.cph-cal .cph-b').is_hidden() and p.locator('.cph-chip').first.is_disabled())
    ctx.close()
    db = mk_db()
    ctx, p, errs = open_card(b, db)
    p.evaluate("window.__historyMode = true")
    open_ws(p)
    click_img(p, *SPOTS['S']); p.wait_for_timeout(300)
    ok('guard: العرضُ التاريخي لا يكتب', st(p)['P'] == {} and not cw(db))
    ctx.close()
    db = mk_db()
    ctx = ctx_for(b, db)
    ctx.route('**/rest/v1/ceph_analyses**', lambda rt: rt.fulfill(status=404, content_type='application/json', body=json.dumps({'code': 'PGRST205', 'message': "Could not find the table 'public.ceph_analyses' in the schema cache"})))
    ctx, p, errs = open_card(b, db, ctx=ctx)
    open_ws(p)
    click_img(p, *SPOTS['S']); p.wait_for_timeout(300)
    ok('guard: جدولٌ غائب ⇒ رسالةُ التحديث والعرضُ فقط', st(p)['missing'] and 'تحديث قاعدة البيانات' in wtext(p) and st(p)['P'] == {} and errs == [], errs or wtext(p)[:200])
    ctx.close()
    db = mk_db()
    ctx = ctx_for(b, db)
    ctx.route('**/rest/v1/ceph_analyses**', lambda rt: rt.fulfill(status=500, content_type='application/json', body=json.dumps({'code': 'XX000', 'message': 'upstream timeout'})))
    ctx, p, errs = open_card(b, db, ctx=ctx)
    open_ws(p)
    click_img(p, *SPOTS['S']); p.wait_for_timeout(300)
    ok('guard: قراءةٌ فاشلة ⇒ لا إدراجَ فوق تحليلٍ قد يكون موجوداً، و«إعادة المحاولة» ظاهرة', st(p)['err'] and st(p)['P'] == {} and not writes_of(db, 'ceph_analyses') and p.locator('.cph-retry').is_visible())
    ctx.close()

FULL = {'S': (300, 300), 'N': (900, 260), 'Po': (180, 420), 'Or': (780, 430), 'Ba': (250, 640), 'Ptm': (520, 520), 'Co': (260, 520), 'ANS': (960, 560), 'A': (930, 610),
        'U1A': (880, 600), 'U1': (960, 760), 'U1F': (985, 700), 'L1': (945, 750), 'L1A': (860, 900), 'L1F': (960, 800), 'B': (910, 880), 'Pog': (925, 960), 'Gn': (905, 980),
        'Me': (870, 990), 'Go': (430, 880), 'Mo': (700, 760)}
def full_row(**kw):
    r = {'id': 'A1', 'doctor_id': UID, 'patient_id': 'P1', 'document_id': 'X1', 'points': {k: {'x': v[0], 'y': v[1]} for k, v in FULL.items()}, 'img_w': IW, 'img_h': IH,
         'analyses': ['steiner', 'downs', 'mcnamara'], 'status': 'draft'}
    r.update(kw); return r
def sc_meas(b):
    db = mk_db(docs=[doc(calib=0.1)], analyses=[full_row()])
    ctx, p, errs = open_card(b, db)
    open_ws(p)
    ok('meas: لا خطوطَ بتبويب النقاط', p.locator('#cephWorkspace .cph-svg line').count() == 0)
    p.click('.cph-tab >> nth=1'); p.wait_for_timeout(150)
    rows = p.locator('.cph-m').count()
    exp = p.evaluate("SyCephCore.compute('steiner', SyCeph._state().P, 0.1).map(function(r){return [r.k, r.value, r.st];})")
    got = p.evaluate("Array.prototype.map.call(document.querySelectorAll('.cph-m'), function(e){var b=e.querySelector('.cph-m-v b');return [e.getAttribute('data-m'), b?Number(b.textContent.replace('−','-')):null, (e.className.match(/ (ok|mild|marked)$/)||[])[1]||null];})")
    ok('meas: جدولُ ستاينر — 11 قياساً بقيمها وحالاتها كما يحسبها المحرّك', rows == 11 and got == exp, [got, exp])
    ok('meas: الصنفُ الهيكلي من ANB ظاهر', p.locator('.cph-sum').is_visible() and p.locator('.cph-sum-v').inner_text().strip() in ('I', 'II', 'III'))
    ok('meas: خطوطُ ستاينر السبعة فوق الصورة', p.locator('#cephWorkspace .cph-svg line.cph-ln').count() == 7, p.locator('#cephWorkspace .cph-svg line.cph-ln').count())
    p.click('#cephWorkspace .cph-wrap:not([hidden]) .cph-chip >> text=ماكنمارا'); p.wait_for_timeout(120)
    ok('meas: ماكنمارا — 10 قياسات و10 خطوط وعمودُ الناسيون', p.locator('.cph-m').count() == 10 and p.locator('#cephWorkspace .cph-svg line.cph-ln').count() == 10
       and p.locator('#cephWorkspace .cph-svg line.cph-ln.ref').count() == 3)
    click_img(p, 600, 150); p.wait_for_timeout(250)
    ok('meas: النقرُ بتبويب القياسات لا يضع ولا يكتب', not cw(db) and len(st(p)['P']) == 21)
    drag_img(p, *FULL['A'], FULL['A'][0] + 30, FULL['A'][1]); settle(p)
    ok('meas: سحبُ نقطةٍ يحدّث الجدول ويحفظ', db.t['ceph_analyses'][0]['points']['A']['x'] > FULL['A'][0] + 10 and
       p.evaluate("Number(document.querySelector('.cph-m[data-m=\"ANp\"] .cph-m-v b').textContent.replace('−','-'))") == p.evaluate("SyCephCore.compute('mcnamara', SyCeph._state().P, 0.1).filter(function(r){return r.k==='ANp';})[0].value"))
    ctx.close()
    nomo = full_row(); del nomo['points']['Mo']
    db = mk_db(analyses=[nomo])
    ctx, p, errs2 = open_card(b, db)
    open_ws(p); p.click('.cph-tab >> nth=1'); p.wait_for_timeout(120)
    click_img(p, 600, 150); p.wait_for_timeout(300)
    ok('meas: والنقطةُ الحالية ناقصة — النقرُ بتبويب القياسات لا يضعها', st(p)['cur'] == 'Mo' and len(st(p)['P']) == 20 and not cw(db))
    ok('meas: بلا معايرة — القياساتُ بالمليمتر «يحتاج معايرة» والزوايا محسوبة', 'يحتاج معايرة' in p.locator('.cph-m[data-m="U1NAm"]').inner_text()
       and p.locator('.cph-m[data-m="SNA"] .cph-m-v b').count() == 1)
    ok('meas: بلا أخطاء صفحة', errs == [] and errs2 == [], errs + errs2)
    ctx.close()

def sc_link(b):
    # ج3: ملفُّ التقويم والمرحلة — الجديدُ يرتبط بالملف المفتوح، والتغييرُ يُكتب ولا يمسّ الاعتماد
    db = mk_db(cases=[case_row('C1', 'active'), case_row('C0', 'finished')])
    db.t['ortho_cases'][1]['ended_on'] = '2025-01-01'
    ctx, p, errs = open_card(b, db)
    open_ws(p)
    ok('link: تحليلٌ جديد يقترح الملفَّ المفتوح وبلا مرحلة', p.locator('.cph-link select >> nth=0').input_value() == 'C1' and p.locator('.cph-link select >> nth=1').input_value() == '')
    p.select_option('.cph-link select >> nth=1', 'pre'); p.wait_for_timeout(100)
    ok('link: قبل أول نقطة لا كتابة', not writes_of(db, 'ceph_analyses'))
    click_img(p, *SPOTS['S']); p.wait_for_timeout(900)
    r = db.t['ceph_analyses'][0]
    ok('link: أولُ حفظٍ يحمل الملفَّ والمرحلة', r['case_id'] == 'C1' and r['stage'] == 'pre', r)
    r['status'] = 'approved'; r['approved_at'] = '2026-12-09T10:00:00Z'
    p.evaluate("SyCeph._state().row.status='approved'")
    p.select_option('.cph-link select >> nth=0', 'C0'); p.wait_for_timeout(400)
    pw = [w for w in writes_of(db, 'ceph_analyses') if w[0] == 'PATCH'][-1]
    ok('link: تغييرُ الملف كتابةٌ صغيرة لا تمسّ النقاط ولا الاعتماد', pw[1] == {'case_id': 'C0'} and db.t['ceph_analyses'][0]['status'] == 'approved' and p.locator('.cph-state').inner_text().strip() == 'معتمد', pw)
    p.select_option('.cph-link select >> nth=0', ''); p.wait_for_timeout(400)
    ok('link: «بلا ربط» يمحو الربط', db.t['ceph_analyses'][0]['case_id'] is None)
    ok('link: بلا أخطاء صفحة', errs == [], errs)
    ctx.close()

def sc_print(b):
    db = mk_db(docs=[doc(calib=0.1)], analyses=[full_row(status='approved', approved_at='2026-12-08T10:00:00Z', approved_by='د. أيهم', stage='pre')])
    ctx, p, errs = open_card(b, db)
    p.evaluate("(function(){window.__printed=0; window.print=function(){window.__printed++; window.__printHtml=document.getElementById('printRoot').innerText; window.__printing=document.body.classList.contains('printing');};})()")
    open_ws(p)
    p.click('.cph-top button[title="طباعة تقرير التحليل"]'); p.wait_for_timeout(200)
    txt = p.evaluate("window.__printHtml") or ''
    ok('print: الطباعةُ من نقرةٍ واحدة بآلية البطاقة', p.evaluate("window.__printed") == 1 and p.evaluate("window.__printing"))
    ok('print: التقرير — العنوان والمريض والمرحلة والاعتماد والمعايرة والتحاليل الثلاثة وتوقيع الطبيب', all(x in txt for x in ['تقرير تحليل السيفالومتريك', 'قبل العلاج', 'اعتُمد بتاريخ', 'د. أيهم', 'يدوية', 'ستاينر', 'داونز', 'ماكنمارا', 'SNA', 'Co–Gn', 'توقيع الطبيب']) and 'غير معتمد' not in txt, txt[:300])
    ok('print: صورةُ التحليل بنقاطها (21) وخطوطه', p.locator('#printRoot .cph-pr-fig img').count() == 1 and p.locator('#printRoot .cph-pr-svg circle').count() == 21 and p.locator('#printRoot .cph-pr-svg line').count() == 7)
    ok('print: جدولُ كل تحليل بعدد قياساته (11 · 10 · 10)', p.evaluate("Array.prototype.map.call(document.querySelectorAll('#printRoot .cph-pr-t'),function(t){return t.rows.length-1;}).join()") == '11,10,10')
    p.evaluate("window.dispatchEvent(new Event('afterprint'))"); p.wait_for_timeout(50)
    ok('print: تُنظَّف بعد الطباعة', not p.evaluate("document.body.classList.contains('printing')"))
    p.evaluate("SyCeph._state().row.status='draft'")
    p.click('.cph-top button[title="طباعة تقرير التحليل"]'); p.wait_for_timeout(150)
    ok('print: المسودةُ مطبوعةٌ بختم «مسودة — غير معتمد»', 'غير معتمد' in (p.evaluate("window.__printHtml") or ''))
    ok('print: بلا أخطاء صفحة', errs == [], errs)
    ctx.close()
    db = mk_db(analyses=[full_row()]); db.rpc['my_subscription_state'] = {'level': 'read', 'plan': 'pro', 'status': 'expired'}
    ctx, p, errs = open_card(b, db, lang='en')
    p.evaluate("(function(){window.__printed=0; window.print=function(){window.__printed++;};})()")
    open_ws(p); p.click('.cph-top button[title="Print the analysis report"]'); p.wait_for_timeout(400)
    left = p.evaluate(AR_LEFT, '#printRoot')
    ok('print: بوضع القراءة تبقى الطباعة، والتقريرُ إنجليزيٌّ كلُّه', p.evaluate("window.__printed") == 1 and left == [], left)
    ctx.close()

def sc_slot(b):
    db = mk_db(docs=[doc(), doc('X2', 'cephalometric'), doc('X3', 'panoramic')], cases=[case_row('C1', 'active')],
               analyses=[full_row(case_id='C1', stage='pre', status='approved', approved_at='2026-12-08T10:00:00Z')])
    db.t['patient_documents'][1]['taken_at'] = '2026-12-05'
    ctx, p, errs = open_card(b, db)
    p.evaluate("(function(){window.SyDentFiles.signedUrl=async function(){return window.__cephImg;};})()")
    p.click('#tabBtnOrtho'); p.wait_for_timeout(300); p.click('.orth-subtab[data-sub="ceph"]'); p.wait_for_timeout(600)
    cards = p.locator('#orthCephSlot .cph-slot-c')
    t = p.evaluate("document.getElementById('orthCephSlot').innerText.replace(/\\s+/g,' ')")
    ok('slot: صورتا السيفالومتريك وحدهما (لا البانوراما)، الأحدثُ أولاً', cards.count() == 2 and cards.nth(0).get_attribute('data-doc') == 'X2', t[:200])
    ok('slot: الحالةُ والمرحلةُ والربطُ وSNA/SNB/ANB والصنف', all(x in t for x in ['معتمد', 'قبل العلاج', 'مرتبط بهذا الملف', 'SNA', 'ANB', 'الصنف الهيكلي', 'بلا تحليل']), t[:300])
    cards.nth(0).locator('button').click(); p.wait_for_selector('#cephWorkspace:not([hidden])'); p.wait_for_function("SyCeph._state().iw>0"); p.wait_for_timeout(150)
    click_img(p, *SPOTS['S']); settle(p)
    ok('slot: «بدء التحليل» يفتح المساحةَ للصورة نفسها مربوطةً بالملف', st(p)['row'] and st(p)['row']['document_id'] == 'X2' and st(p)['row']['case_id'] == 'C1')
    p.keyboard.press('Escape'); p.wait_for_timeout(700)
    ok('slot: الإغلاقُ يعيد رسمَ المكان بالتحليل الجديد', 'بلا تحليل' not in p.evaluate("document.getElementById('orthCephSlot').innerText") and p.locator('#cephWorkspace').is_hidden())
    ok('slot: بلا أخطاء صفحة', errs == [], errs)
    ctx.close()

def sc_files(b):
    db = mk_db(docs=[doc(), doc('X3', 'panoramic')])
    ctx, p, errs = open_card(b, db)
    p.evaluate("(function(){window.pfUrlFor=async function(){return window.__cephImg;};})()")
    p.click('.tab:has-text("الملفات")'); p.wait_for_timeout(700)
    btns = p.locator('button[onclick^="pfOpenCeph("]')
    ok('files: زرُّ «📐 تحليل» على بطاقة السيفالومترية وحدها', btns.count() == 1 and 'X1' in (btns.first.get_attribute('onclick') or ''))
    btns.first.click(); p.wait_for_selector('#cephWorkspace:not([hidden])'); p.wait_for_function("SyCeph._state().iw>0"); p.wait_for_timeout(150)
    ok('files: يفتح المساحةَ مباشرةً (بلا العارض تحتها)', p.locator('#xrViewer').count() == 0 or p.locator('#xrViewer').is_hidden())
    p.click('.cph-cal .cph-b'); drag_img(p, 100, 100, 300, 100)
    p.wait_for_selector('.sy-dialog-input'); p.fill('.sy-dialog-input', '20'); p.click('.btn-sy-ok'); p.wait_for_timeout(400)
    ok('files: المعايرةُ تعود إلى قائمة الملفات', abs((p.evaluate("(_pfFiles.find(function(f){return f.id==='X1';})||{}).calib_mm_per_px") or 0) - 0.1) < 0.002)
    ok('files: بلا أخطاء صفحة', errs == [], errs)
    ctx.close()

def sc_live(b):
    pts = {k: {'x': SPOTS[k][0], 'y': SPOTS[k][1]} for k in STEINER}
    db = mk_db(analyses=[{'id': 'A1', 'doctor_id': UID, 'patient_id': 'P1', 'document_id': 'X1', 'points': pts, 'img_w': IW, 'img_h': IH, 'analyses': ['steiner'], 'status': 'draft', 'updated_at': '2026-12-09T10:00:00Z'}])
    ctx, p, errs = open_card(b, db)
    open_ws(p)
    r = db.t['ceph_analyses'][0]; r['points'] = dict(pts, S={'x': 350, 'y': 310}); r['status'] = 'approved'; r['approved_at'] = '2026-12-09T11:00:00Z'; r['updated_at'] = '2026-12-09T11:00:00Z'
    p.evaluate("SyCeph.live()"); p.wait_for_timeout(400)
    ok('live: تعديلٌ من جهازٍ آخر يظهر (النقطة والحالة)', st(p)['P']['S']['x'] == 350 and p.locator('.cph-state').inner_text().strip() == 'معتمد')
    drag_img(p, *SPOTS['N'], SPOTS['N'][0] + 20, SPOTS['N'][1]); p.evaluate("SyCeph._state().dirty=true")
    r['points'] = dict(pts); r['updated_at'] = '2026-12-09T12:00:00Z'
    p.evaluate("SyCeph.live()"); p.wait_for_timeout(300)
    ok('live: لا يدوس تعديلاً محلياً معلّقاً', st(p)['P']['S']['x'] == 350)
    p.evaluate("SyCeph._state().dirty=false"); db.t['ceph_analyses'] = []
    p.evaluate("SyCeph.live()"); p.wait_for_timeout(300)
    ok('live: حذفٌ من جهازٍ آخر يفرّغ المساحة', st(p)['row'] is None and st(p)['P'] == {})
    ok('live: بلا أخطاء صفحة', errs == [], errs)
    ctx.close()

AR_LEFT = """(function(sel){
  var out=[], AR=/[\\u0600-\\u06FF]/, roots=document.querySelectorAll(sel);
  roots.forEach(function(root){
    var w=document.createTreeWalker(root, NodeFilter.SHOW_TEXT), n;
    while((n=w.nextNode())){ var pe=n.parentElement; if(!pe||pe.closest('[data-i18n-skip],textarea,script,style')) continue; if(AR.test(n.nodeValue)) out.push(n.nodeValue.trim().slice(0,60)); }
    root.querySelectorAll('[placeholder],[title],[aria-label]').forEach(function(e){ ['placeholder','title','aria-label'].forEach(function(a){ var v=e.getAttribute(a); if(v&&AR.test(v)) out.push(a+': '+v.slice(0,60)); }); });
  });
  return out; })"""
INSIDE = """(function(a){ var W=window.innerWidth, H=window.innerHeight, bad=[];
  document.querySelectorAll(a).forEach(function(e){ var r=e.getBoundingClientRect(); if(r.width===0||r.height===0) return; if(r.left<-1||r.right>W+1||r.top<-1||r.bottom>H+1) bad.push((e.className||e.tagName)+':'+Math.round(r.left)+','+Math.round(r.right)); });
  return bad; })"""
def sc_looks(b, combos=None):
    combos = combos or [(d, t, l) for d in ('desk', 'phone') for t in ('light', 'dark') for l in ('ar', 'en')]
    pts = {k: {'x': SPOTS[k][0], 'y': SPOTS[k][1]} for k in STEINER}
    for dev, theme, lang in combos:
        w, h = (1366, 768) if dev == 'desk' else (390, 844)
        tag = 'looks[%s·%s·%s]: ' % (dev, theme, lang)
        db = mk_db(analyses=[{'id': 'A1', 'doctor_id': UID, 'patient_id': 'P1', 'document_id': 'X1', 'points': pts, 'img_w': IW, 'img_h': IH, 'analyses': ['steiner', 'downs', 'mcnamara'], 'status': 'draft'}])
        ctx, p, errs = open_card(b, db, w, h, theme, lang)
        open_ws(p)
        over = p.evaluate("(function(){var r=document.getElementById('cephWorkspace');return r.scrollWidth-r.clientWidth;})()")
        ok(tag + 'لا تمريرَ أفقياً بالمساحة', over <= 1, over)
        ok(tag + 'أزرارُ الشريط العلوي والقائمة داخل الشاشة', p.evaluate(INSIDE, '#cephWorkspace .cph-top .cph-b, #cephWorkspace .cph-chip, #cephWorkspace .cph-cal .cph-b') == [],
           p.evaluate(INSIDE, '#cephWorkspace .cph-top .cph-b, #cephWorkspace .cph-chip, #cephWorkspace .cph-cal .cph-b'))
        sr = p.evaluate("(function(){var r=document.querySelector('#cephWorkspace .cph-stage').getBoundingClientRect();return [r.width,r.height];})()")
        ok(tag + 'المسرحُ يأخذ مساحةً تكفي الرسم', sr[0] >= 300 and sr[1] >= 280, sr)
        top = p.evaluate("(function(){var r=document.querySelector('#cephWorkspace .cph-stage').getBoundingClientRect();var e=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2);return !!(e&&e.closest('#cephWorkspace'));})()")
        ok(tag + 'المساحةُ فوق العارض (لا يغطّيها)', top)
        ok(tag + 'الحذفُ ظاهرٌ داخل الشاشة', p.locator('.cph-top .cph-del').is_visible())
        bg = p.evaluate("getComputedStyle(document.querySelector('#cephWorkspace .cph-stage')).backgroundColor")
        ok(tag + 'المسرحُ داكنٌ بالثيمين (عُرفُ الأشعة)', bg in ('rgb(5, 7, 10)',), bg)
        gd = p.evaluate("(function(){var g=document.querySelector('#cephWorkspace .cph-guide'),C=SyCeph._state();if(!g)return null;var r=g.getBoundingClientRect(),c=g.querySelector('.g-cur'),q=C.cur&&SyCephCore.GUIDE.pts[C.cur];return {vis:r.width>40&&getComputedStyle(g).display!=='none',inView:r.left>=0&&r.right<=innerWidth+1,cur:!!q&&+c.getAttribute('cx')===q[0]&&+c.getAttribute('cy')===q[1],h:r.height};})()")
        ok(tag + 'دليلُ النقاط ظاهرٌ داخل الشاشة وحلقتُه على النقطة المطلوبة', gd and gd['vis'] and gd['inView'] and gd['cur'] and gd['h'] <= 90, gd)
        p.click('.cph-tab >> nth=1'); p.wait_for_timeout(200)
        ok(tag + 'دليلُ النقاط يختفي في القياسات', p.evaluate("getComputedStyle(document.querySelector('#cephWorkspace .cph-guide')).display") == 'none')
        hb = p.evaluate("(function(){var side=document.querySelector('#cephWorkspace .cph-side'),sb=side.getBoundingClientRect(),bad=[];document.querySelectorAll('#cephWorkspace .cph-m, #cephWorkspace .cph-m-v, #cephWorkspace .cph-m-c').forEach(function(e){var r=e.getBoundingClientRect();if(r.left<sb.left-1||r.right>sb.right+1)bad.push(e.className);});return [side.scrollWidth-side.clientWidth,bad];})()")
        ok(tag + 'القياسات: البطاقاتُ وقيمُها داخل اللوحة وبلا تمرير أفقي', hb[0] <= 1 and hb[1] == [], hb)
        if lang == 'en':
            p.wait_for_timeout(250)
            leftm = []
            for i in range(3):
                p.click('#cephWorkspace .cph-wrap:not([hidden]) .cph-chip >> nth=%d' % i); p.wait_for_timeout(200)
                leftm += p.evaluate(AR_LEFT, '#cephWorkspace')
            ok(tag + 'القياساتُ إنجليزيةٌ كلُّها (التحاليلُ الثلاثة)', leftm == [] and 'Measurements' in wtext(p), leftm)
        p.click('.cph-tab >> nth=0'); p.wait_for_timeout(150)
        # م2: الاقتراحُ معروضاً (بنفسجي) — داخل الشاشة ومترجَم
        p.evaluate(AI_STUB, AI_RAW); ai_on(p, True); repaint(p)
        p.click('.cph-ai-b'); p.wait_for_function("Object.keys(SyCeph._state().ai).length>0 && !SyCeph._state().aiBusy")
        p.wait_for_timeout(200)
        if os.environ.get('CEPH_SHOTS'): p.screenshot(path=os.path.join(os.environ['CEPH_SHOTS'], 'ai-%s-%s-%s.png' % (dev, theme, lang)))
        ok(tag + 'الاقتراحُ: أسماءُ النقاط والمقترحات لا تتراكب', label_overlaps(p)[0] == 0, label_overlaps(p))
        ok(tag + 'الاقتراحُ: «تثبيت الكل» و«تجاهل» والعدّادُ داخل الشاشة', p.evaluate(INSIDE, '#cephWorkspace .cph-ai .cph-b') == [] and p.locator('.cph-ai-ok').first.is_visible(),
           p.evaluate(INSIDE, '#cephWorkspace .cph-ai .cph-b'))
        if lang == 'en':
            p.wait_for_timeout(250)
            left = p.evaluate(AR_LEFT, '#cephWorkspace')
            ok(tag + 'المساحةُ إنجليزيةٌ كلُّها (والاقتراح)', left == [] and 'Cephalometric analysis' in wtext(p) and 'Sella' in wtext(p) and 'suggested points' in wtext(p) and 'Confirm all' in wtext(p), left)
        else:
            ok(tag + 'المساحةُ عربيةٌ بتسمياتها', 'تحليل السيفالومتريك' in wtext(p) and 'السرج' in wtext(p))
        ok(tag + 'بلا أخطاء صفحة', errs == [], errs)
        ctx.close()

# م2: اقتراحُ النقاط — النموذجُ مستبدَلٌ بدالةٍ ثابتة (سلوكُ الصفحة هو المختبَر؛ النموذجُ نفسُه يثبته «ai-real» و prove-ceph-ai)
AI_RAW = {'S': (310, 290), 'N': (905, 270), 'Or': (780, 430), 'Po': (180, 420), 'A': (925, 565), 'B': (915, 805), 'Pog': (930, 885), 'Me': (870, 990),
          'Gn': (905, 925), 'Go': (455, 815), 'L1': (948, 695), 'U1': (962, 705), 'ANS': (960, 560)}
AI_STUB = """(function(raw){ window.__aiCalls=[]; var real=window.SyCephAI;
  window.SyCephAI=Object.assign({}, real, { suggest: function(src, opts){ window.__aiCalls.push({kind:typeof src==='string'?'url':(src&&src.tagName), url:typeof src==='string'?src:'', invert:!!opts.invert, placed:Object.keys(opts.placed||{})});
    if (window.__aiFail) return Promise.reject(new Error('net'));
    if (opts.onStage) { opts.onStage('load'); opts.onStage('run'); }
    var r={}; Object.keys(raw).forEach(function(k){ r[k]={x:raw[k][0],y:raw[k][1],c:0.9}; }); r.Me.c=0.01;
    return new Promise(function(res){ setTimeout(function(){ res({points: real.pickSuggestions(r, opts.placed, 1200, 1000), raw:r, ms:5, w:1200, h:1000}); }, 120); }); } }); })"""
def ai_on(p, on=True):
    p.evaluate("(function(v){ PP_AI_PLAN_OK = true; CLINIC_SETTINGS_WA = Object.assign({}, CLINIC_SETTINGS_WA || {}, { ai_features_enabled: v }); })", on)
def repaint(p): p.click('.cph-tab >> nth=0'); p.wait_for_timeout(60)
def ai_keys(p): return sorted(p.evaluate("Object.keys(SyCeph._state().ai)"))
def sc_ai(b):
    db = mk_db()
    ctx, p, errs = open_card(b, db)
    p.evaluate(AI_STUB, AI_RAW)
    ai_on(p, False)
    open_ws(p)
    ok('ai: المساعدُ معطّل ⇒ لا زرَّ اقتراح', p.locator('.cph-ai').is_hidden() and p.locator('.cph-ai-b').is_hidden())
    ai_on(p, True); repaint(p)
    ok('ai: المساعدُ مفعّل ⇒ «✨ اقتراح النقاط» ظاهر', p.locator('.cph-ai-b').is_visible())
    bc = p.evaluate("(function(){var a=getComputedStyle(document.querySelector('.cph-ai-b')).color;var t=document.createElement('i');t.style.color='var(--purple-fg)';document.body.appendChild(t);var b=getComputedStyle(t).color;t.remove();return [a,b];})()")
    ok('ai: لونُ الزرّ لونُ الذكاء الاصطناعي (البنفسجي)', bc[0] == bc[1], bc)
    click_img(p, *SPOTS['S']); settle(p)   # نقطةٌ يدوية قبل الاقتراح
    p.evaluate("(function(){var o=window.SyDentFiles.signedUrl; window.__fresh=0; window.SyDentFiles.signedUrl=async function(path,ttl){window.__fresh++; var u=await o(path,ttl); return u+'#fresh'+window.__fresh;};})()")
    n0 = len(db.writes)
    p.click('.cph-ai-b'); p.wait_for_function("Object.keys(SyCeph._state().ai).length>0 && !SyCeph._state().aiBusy")
    calls = p.evaluate("window.__aiCalls")
    need = ['A', 'B', 'Pog', 'Gn', 'Go', 'L1', 'U1', 'N']   # ستاينر · داونز · ماكنمارا كلُّها مختارة ⇒ الـ13 كلُّها لازمة؛ S يدوية
    ok('ai: النموذجُ يأخذ رابطاً موقَّعاً طازجاً (لا الرابطَ المعروض — صلاحيتُه ساعة)', calls and calls[-1]['kind'] == 'url' and '#fresh' in calls[-1]['url'], calls[-1:] if calls else calls)
    ok('ai: النموذجُ يأخذ النقاطَ الموضوعة ولا يقترح فوقها', calls and 'S' in calls[-1]['placed'] and 'S' not in ai_keys(p), [calls, ai_keys(p)])
    ok('ai: ما دون الثقة لا يُقترح (Me)', 'Me' not in ai_keys(p), ai_keys(p))
    ok('ai: 11 اقتراحاً بنفسجياً على الصورة وبالقائمة', len(ai_keys(p)) == 11 and p.locator('#cephWorkspace svg g.ai').count() == 11 and p.locator('.cph-pt.ai').count() == 11, [ai_keys(p), p.locator('.cph-pt.ai').count()])
    ok('ai: الاقتراحُ لا يُحفظ ولا يدخل التقدّم', len(db.writes) == n0 and not st(p)['dirty'] and p.locator('.cph-prog-n').inner_text().strip() == '1/21' and len(db.t['ceph_analyses'][0]['points']) == 1)
    p.click('.cph-tab >> nth=1'); p.wait_for_timeout(80)
    sna = p.evaluate("(function(){var r=document.querySelector('.cph-m[data-m=\"SNA\"] .cph-m-v');return r?r.innerText.trim():null;})()")
    ok('ai: القياساتُ لا ترى الاقتراح (SNA فارغ)', sna == '—', sna)
    p.click('.cph-tab >> nth=0'); p.wait_for_timeout(60)
    ok('ai: الملاحظةُ «راجع كل نقطة» ظاهرة', 'راجع كل نقطة' in wtext(p))
    # سحبُ اقتراحٍ يصحّحه ويثبّته
    drag_img(p, AI_RAW['A'][0], AI_RAW['A'][1], AI_RAW['A'][0] + 20, AI_RAW['A'][1] + 10); settle(p)
    pa = db.t['ceph_analyses'][0]['points'].get('A')
    ok('ai: سحبُ اقتراحٍ يثبّته في موضعه الجديد ويحفظه', pa and abs(pa['x'] - 945) <= 1.5 and abs(pa['y'] - 575) <= 1.5 and 'A' not in ai_keys(p), pa)
    # اختيارُ اقتراحٍ ثم «✓ تثبيت»
    p.click('.cph-pt[data-k="N"]'); p.wait_for_timeout(60)
    ok('ai: اختيارُ نقطةٍ مقترحة يعرض «✓ تثبيت» والتلميحَ البنفسجي', p.locator('.cph-hint .cph-ai-ok').is_visible() and 'موضعٌ مقترح' in wtext(p))
    p.click('.cph-hint .cph-ai-ok'); settle(p)
    pn = db.t['ceph_analyses'][0]['points'].get('N')
    ok('ai: «✓ تثبيت» يثبّت الموضعَ المقترح كما هو', pn == {'x': 905, 'y': 270}, pn)
    # نقرٌ يدوي والنقطةُ الحالية مقترحة ⇒ اليدوي يغلب
    p.click('.cph-pt[data-k="B"]'); click_img(p, 880, 850); settle(p)
    pb = db.t['ceph_analyses'][0]['points'].get('B')
    ok('ai: النقرُ اليدوي يغلب الاقتراح ويمحوه', pb and abs(pb['x'] - 880) <= 1.5 and 'B' not in ai_keys(p), pb)
    p.keyboard.press('Control+z'); p.wait_for_timeout(80); settle(p)
    ok('ai: التراجعُ يعمل بعد التثبيت', 'B' not in db.t['ceph_analyses'][0]['points'])
    left = ai_keys(p)
    p.click('.cph-ai-ok >> nth=0'); settle(p)
    pts = db.t['ceph_analyses'][0]['points']
    ok('ai: «✓ تثبيت الكل» يثبّت الباقي ويُسجَّل بالسجل', all(k in pts for k in left) and ai_keys(p) == [] and any(w[0] == 'POST' and 'آلياً' in json.dumps(w[1], ensure_ascii=False) for w in writes_of(db, 'audit_log')), [left, list(pts)])
    ok('ai: Me (لم يُقترح لضعف الثقة) وB (أزاله التراجع) باقيان ⇒ الزرُّ باقٍ', p.locator('.cph-ai-b').is_visible())
    p.click('#cephWorkspace button[title="ملاءمة الشاشة"]'); p.wait_for_timeout(60)   # Me أسفلَ الصورة — يُرى كاملاً قبل النقر
    p.click('.cph-pt[data-k="Me"]'); click_img(p, 860, 985); settle(p)
    p.click('.cph-pt[data-k="B"]'); click_img(p, 915, 805); settle(p)   # B أزاله التراجعُ أعلاه
    ok('ai: لم يبقَ للنموذج ما يقترحه ⇒ لا زرّ (لا «لم يجد نقاطاً» مضلِّلة)', p.locator('.cph-ai-b').is_hidden())
    pts = db.t['ceph_analyses'][0]['points']
    ok('ai: لا تعديلَ لما ثبّته الطبيب قبل الاقتراح (S)', pts['S'] == {'x': 300, 'y': 300}, pts.get('S'))
    # «✕ تجاهل» · تعطيلُ المساعد يمحو المعروض · الخطأ
    p.evaluate("(function(){var C=SyCeph._state(); delete C.P.Go; delete C.P.Pog;})()"); repaint(p)
    p.click('.cph-ai-b'); p.wait_for_function("Object.keys(SyCeph._state().ai).length>0 && !SyCeph._state().aiBusy")
    p.click('.cph-ai-x'); p.wait_for_timeout(60)
    ok('ai: «✕ تجاهل» يمحو الاقتراحات بلا كتابة', ai_keys(p) == [] and p.locator('#cephWorkspace svg g.ai').count() == 0)
    p.click('.cph-ai-b'); p.wait_for_function("Object.keys(SyCeph._state().ai).length>0 && !SyCeph._state().aiBusy")
    ai_on(p, False); repaint(p)
    ok('ai: تعطيلُ المساعد يُخفي الزرّ ويمحو المعروض', ai_keys(p) == [] and p.locator('.cph-ai').is_hidden() and p.locator('#cephWorkspace svg g.ai').count() == 0)
    ai_on(p, True); repaint(p)
    # صورةُ DICOM المحوّلة (رابط blob:): يُعطى عنصرُ الصورة نفسُه — fetch لـblob: ممنوعٌ بالـCSP
    p.evaluate("(async function(){var C=SyCeph._state(); var b=await (await fetch(C.src)).blob(); var u=URL.createObjectURL(b); C.blobUrl=u; C.src=u;})()")
    p.click('.cph-ai-b'); p.wait_for_function("Object.keys(SyCeph._state().ai).length>0 && !SyCeph._state().aiBusy")
    ok('ai: صورةُ DICOM ⇒ عنصرُ الصورة المحمّل لا رابطُ blob:', p.evaluate("window.__aiCalls[window.__aiCalls.length-1].kind") == 'IMG')
    p.click('.cph-ai-x'); p.wait_for_timeout(60)
    p.evaluate("window.__aiFail = true"); p.click('.cph-ai-b'); p.wait_for_timeout(400)
    ok('ai: فشلُ التشغيل ⇒ رسالةٌ والزرُّ يعود', 'تعذّر تشغيل الاقتراح' in wtext(p) and p.locator('.cph-ai-b').is_enabled() and ai_keys(p) == [])
    ok('ai: بلا أخطاء صفحة', errs == [], errs)
    ctx.close()
    # وضعُ القراءة: لا زرّ
    db = mk_db(); db.rpc['my_subscription_state'] = {'level': 'read', 'plan': 'pro', 'status': 'expired'}
    ctx, p, errs = open_card(b, db); p.evaluate(AI_STUB, AI_RAW); ai_on(p, True)
    open_ws(p)
    ok('ai: وضعُ القراءة ⇒ لا زرَّ اقتراح', p.locator('.cph-ai-b').is_hidden())
    ctx.close()

def sc_ai_real(b):
    """النموذجُ الحقيقي داخل المتصفح (onnxruntime-web · WASM) على صورةٍ مصطنعة: يُحمَّل ويعمل ويعيد نقاطاً داخل الصورة."""
    if not os.path.exists(os.path.join(ROOT, 'models', 'ceph-v1', 'ceph1.onnx')):
        ok('ai-real: ملفاتُ النموذج موجودة', False, 'models/ceph-v1'); return
    db = mk_db()
    ctx, p, errs = open_card(b, db)
    r = p.evaluate("(async function(){ var d={}; var res=await SyCephAI.suggest(window.__cephImg,{minConf:0,debug:d}); return {n:Object.keys(res.raw).length, w:res.w, h:res.h, ms:res.ms, ok:Object.keys(res.raw).every(function(k){var q=res.raw[k];return isFinite(q.x)&&isFinite(q.y)&&isFinite(q.c);}), len:d.x1.length}; })()")
    ok('ai-real: النموذجُ يعمل بالمتصفح ويعيد 13 نقطة بأرقامٍ صالحة', r['n'] == 13 and r['ok'] and r['w'] == IW and r['h'] == IH and r['len'] == 320 * 256, r)
    r2 = p.evaluate("(async function(){ var b=await (await fetch(window.__cephImg)).blob(); var im=new Image(); im.src=URL.createObjectURL(b); await im.decode(); var res=await SyCephAI.suggest(im,{minConf:0}); return Object.keys(res.raw).length; })()")
    ok('ai-real: يعمل من عنصر صورة (صورةُ DICOM المحوّلة)', r2 == 13, r2)
    ok('ai-real: بلا أخطاء صفحة', errs == [], errs)
    ctx.close()

def label_overlaps(p):
    return p.evaluate("""(function(){var t=Array.prototype.map.call(document.querySelectorAll('#cephWorkspace .cph-svg g.cph-p text'),function(e){var r=e.getBoundingClientRect();return {left:r.left,right:r.right,top:r.top,bottom:r.bottom,k:e.textContent,w:r.width};}),n=0;window.__ov=[];
      for(var i=0;i<t.length;i++)for(var j=i+1;j<t.length;j++){var a=t[i],b=t[j];if(Math.min(a.right,b.right)-Math.max(a.left,b.left)>1&&Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top)>1){n++;window.__ov=(window.__ov||[]).concat([[t[i].k,t[j].k]]);}}return [n,t.length,window.__ov||[]];})()""")
def sc_calib(b):
    """مراجعة 11/12: معايرةٌ غير معقولة (10 مم على خطٍّ طولُه 50 مم) تُنبَّه ولا تُحسب، ويُرفض حفظُ مثلها؛ وأسماءُ النقاط لا تتراكب."""
    S, N = FULL['S'], FULL['N']
    sn = ((N[0] - S[0]) ** 2 + (N[1] - S[1]) ** 2) ** 0.5
    bad = round(12.0 / sn, 6)   # S-N ≈ 12 مم
    db = mk_db(docs=[doc(calib=bad)], analyses=[full_row()])
    ctx, p, errs = open_card(b, db)
    open_ws(p)
    ok('calib: معايرةٌ محفوظة غير معقولة ⇒ تنبيهٌ أحمر يسمّي طول S-N', 'المعايرة غير معقولة' in wtext(p) and 'S-N = 12 مم' in wtext(p) and p.locator('.cph-cal-t.bad').is_visible(), wtext(p)[:300])
    p.click('.cph-tab >> nth=1'); p.wait_for_timeout(150)
    p.click('#cephWorkspace .cph-wrap:not([hidden]) .cph-chip >> text=ستاينر'); p.wait_for_timeout(120)
    v = p.evaluate("(function(){var e=document.querySelector('.cph-m[data-m=\"U1NAm\"] .cph-m-v b');return e?e.textContent:null;})()")
    ok('calib: القياسُ بالمليمتر لا يُحسب بمعايرةٍ غير معقولة (U1-NA مم فارغ)', v is None, v)
    p.click('.cph-tab >> nth=0'); p.wait_for_timeout(100)
    n0 = len([w for w in writes_of(db, 'patient_documents') if w[0] == 'PATCH'])
    p.click('.cph-cal .cph-b'); drag_img(p, 100, 100, 600, 100)   # 500 بكسل
    p.wait_for_selector('.sy-dialog-input')
    ok('calib: النافذةُ تطلب «المسافة بالمليمتر» على مسطرة حامل الأنف ولا تقترح رقماً', p.get_attribute('.sy-dialog-input', 'placeholder') == 'المسافة بالمليمتر' and 'مسطرة حامل الأنف' in p.locator('.sy-dialog').inner_text())
    p.fill('.sy-dialog-input', '10'); p.click('.btn-sy-ok'); p.wait_for_timeout(400)
    n1 = len([w for w in writes_of(db, 'patient_documents') if w[0] == 'PATCH'])
    ok('calib: 10 مم على خطٍّ 500 بكسل ⇒ مرفوضة بلا حفظ، والسببُ مكتوب', n1 == n0 and 'لم تُحفظ' in wtext(p) and 'S-N' in wtext(p), wtext(p)[:300])
    p.click('.cph-cal .cph-b'); drag_img(p, 100, 100, 600, 100)
    p.wait_for_selector('.sy-dialog-input'); p.fill('.sy-dialog-input', '50'); p.click('.btn-sy-ok'); p.wait_for_timeout(400)
    pd = [w for w in writes_of(db, 'patient_documents') if w[0] == 'PATCH']
    ok('calib: 50 مم ⇒ تُحفظ (0.1 مم/بكسل) ويختفي التنبيه', pd and abs(pd[-1][1]['calib_mm_per_px'] - 0.1) < 0.002 and 'غير معقولة' not in wtext(p) and 'معايرة يدوية' in wtext(p))
    for z in (1, 3):
        if z > 1:
            for _ in range(5): p.click('#cephWorkspace .cph-grp button[title="تكبير"]')
            p.wait_for_timeout(150)
        ov = label_overlaps(p)
        ok('calib: أسماءُ النقاط الـ21 لا تتراكب (تكبير %s)' % z, ov[0] == 0 and ov[1] == 21, ov)
    ok('calib: بلا أخطاء صفحة', errs == [], errs)
    ctx.close()

SCEN = {'flow': sc_flow, 'reload': sc_reload, 'guard': sc_guard, 'meas': sc_meas, 'link': sc_link, 'print': sc_print, 'slot': sc_slot, 'files': sc_files, 'live': sc_live, 'calib': sc_calib, 'ai': sc_ai, 'ai-real': sc_ai_real, 'looks': sc_looks}
MUTANTS = [
  ('النقرةُ المزدوجة تضع نقطتين', 'flow', 'ceph.js', "if (lp && now - lp.t < DBL_MS && Math.hypot(sp.x - lp.x, sp.y - lp.y) < DBL_PX) return;", ""),
  ('زرٌّ بلا ما يقترحه', 'ai', 'ceph.js', "E.ai.hidden = (!aiOk || !aiLeft) && !nAi;", "E.ai.hidden = !aiOk && !nAi;"),
  ('الدليلُ لا يُخفى في القياسات', 'looks', 'ceph.js', "paintGuide(l && C.tab === 'pts' && C.tool !== 'calib' ? l.k : null);", "paintGuide(l ? l.k : null);"),
  ('الزرُّ على كل صورة', 'flow', 'xray-viewer.js', "E.ceph.hidden = !(d.xray_type === 'cephalometric' && window.SyCeph);", "E.ceph.hidden = !window.SyCeph;"),
  ('النقرُ لا ينتقل للتالية', 'flow', 'ceph.js', "    C.cur = K.nextPoint(C.sel, C.P, k);\n", "\n"),
  ('الإحداثياتُ بكسلات الشاشة', 'flow', 'ceph.js', "  function toImage(sx, sy) { return { x: (sx - C.v.tx) / C.v.s, y: (sy - C.v.ty) / C.v.s }; }", "  function toImage(sx, sy) { return { x: sx, y: sy }; }"),
  ('السحبُ لا يُحفظ', 'flow', 'ceph.js', "if (dr.moved && K.pointsKey(C.P) !== dr.before) { C.undo.push(dr.before); while (C.undo.length > 50) C.undo.shift(); changed(); }", "if (dr.moved) { render(); }"),
  ('التراجعُ معطّل', 'flow', 'ceph.js', "    C.P = prev;\n    changed();", "    changed();"),
  ('المعايرةُ تضع نقطة', 'flow', 'ceph.js', "    if (C.tool === 'calib' && canEdit()) {", "    if (false) {"),
  ('الاعتمادُ يبقى بعد التحريك', 'flow', 'ceph.js', "analyses: C.sel.slice(), status: 'draft' }; }", "analyses: C.sel.slice() }; }"),
  ('الحذفُ لا يفرّغ المساحة', 'flow', 'ceph.js', "    C.row = null; C.P = {}; C.undo = []; C.dirty = false;", "    C.row = null; C.undo = []; C.dirty = false;"),
  ('Esc يغلق العارضَ معها', 'flow', 'xray-viewer.js', "    if (window.SyCeph && window.SyCeph.isOpen()) return;   // M251", "    // M251"),
  ('تحليلٌ محفوظ لا يُقرأ', 'reload', 'ceph.js', "      if (res && res.data) setRow(res.data);", "      if (false) setRow(res.data);"),
  ('المقاسُ الآخر قابلٌ للكتابة', 'reload', 'ceph.js', "      C.sizeBad = true;\n", "\n"),
  ('القراءةُ تكتب', 'guard', 'ceph.js', "    C.ro = readOnlyNow(); C.tool = 'pts';", "    C.ro = false; C.tool = 'pts';"),
  ('القراءةُ الفاشلة تكتب', 'guard', 'ceph.js', "      else { C.loadErr = true; }", "      else { C.loaded = true; }"),
  ('المساحةُ تحت العارض', 'looks', 'patient-profile.css', ".cph{position:fixed;inset:0;z-index:996;", ".cph{position:fixed;inset:0;z-index:990;"),
  ('الهاتفُ بلوحةٍ جانبية', 'looks-phone', 'patient-profile.css', "  .cph-body{flex-direction:column-reverse;}\n", "\n"),
  ('نصٌّ بلا ترجمة', 'looks-en', 'i18n-en.js', "    'السرج': 'Sella',\n", ""),
  ('الاقتراحُ بلا ترجمة', 'looks-en', 'i18n-en.js', "    '✓ تثبيت الكل': '✓ Confirm all',\n", ""),
  ('قياسٌ بلا ترجمة', 'looks-en', 'i18n-en.js', "    'الزاوية الوجهية': 'Facial angle',\n", ""),
  ('الجدولُ لا يُرسم', 'meas', 'ceph.js', "    renderList(); renderMeas(); renderHint(); render();", "    renderList(); renderHint(); render();"),
  ('الخطوطُ لا تُرسم', 'meas', 'ceph.js', "    if (C.tab === 'meas') {   // ج2", "    if (false) {   // ج2"),
  ('القياساتُ تضع نقاطاً', 'meas', 'ceph.js', "if (C.tab !== 'pts' || !C.cur ||", "if (!C.cur ||"),
  ('الربطُ يمسّ الاعتماد', 'link', 'ceph.js', "var patch = what === 'case' ? { case_id: v } : { stage: v };", "var patch = what === 'case' ? { case_id: v, status: 'draft' } : { stage: v, status: 'draft' };"),
  ('الجديدُ بلا الملف المفتوح', 'link', 'ceph.js', "      else { C.caseId = openCaseId(); }", "      else { C.caseId = null; }"),
  ('المرحلةُ لا تُحفظ مع الإدراج', 'link', 'ceph.js', "case_id: C.caseId, stage: C.stage, created_by:", "case_id: C.caseId, created_by:"),
  ('التقريرُ بلا ختم المسودة', 'print', 'ceph.js', "    if (!appr) w.appendChild(el('div', 'cph-pr-draft', 'مسودة — غير معتمد'));\n", "\n"),
  ('التقريرُ يطبع التحليل الأول وحده', 'print', 'ceph.js', "    C.sel.forEach(function (key) {\n      w.appendChild(el('h2', '', K.ANALYSES[key].n));", "    C.sel.slice(0, 1).forEach(function (key) {\n      w.appendChild(el('h2', '', K.ANALYSES[key].n));"),
  ('الطباعةُ بلا تنظيف', 'print', 'ceph.js', "    var cleanup = function () { document.body.classList.remove('printing');", "    var cleanup = function () {"),
  ('المكانُ يعرض كل الأشعة', 'slot', 'ceph.js', ".eq('category', 'xray').eq('xray_type', 'cephalometric')", ".eq('category', 'xray')"),
  ('المكانُ لا يُعاد رسمُه', 'slot', 'ceph.js', "openFor(d, function () { if (_slot && _slot.box === box) renderSlot(box, caseRow); });", "openFor(d, function () {});"),
  ('ملفُّ التقويم لا يسلّم المكان', 'slot', 'pp-ortho.js', "    if (window.SyCeph && window.SyCeph.renderSlot) window.SyCeph.renderSlot(", "    if (false) window.SyCeph.renderSlot("),
  ('زرُّ التبويب على كل صورة', 'files', 'pp-extras.js', "(xr && f.xray_type === 'cephalometric' && window.SyCeph ?", "(xr && window.SyCeph ?"),
  ('المعايرةُ لا تعود للقائمة', 'files', 'pp-extras.js', "window.SyCeph.open({ doc: f, urlFor: pfUrlFor, onDocSaved: pfOnViewerSaved });", "window.SyCeph.open({ doc: f, urlFor: pfUrlFor });"),
  ('اللحظيُّ يدوس المحلي', 'live', 'ceph.js', "|| C.missing || C.dirty || !!C.saving || !!C.drag; }", "|| C.missing; }"),
  ('اللحظيُّ لا يرى الحذف', 'live', 'ceph.js', "    if (!r.data) { if (C.row) {", "    if (!r.data) { if (false) {"),
  ('الاقتراحُ والمساعدُ معطّل', 'ai', 'ceph.js', "aiOk = aiOn() && editable && !!window.SyCephAI;", "aiOk = editable && !!window.SyCephAI;"),
  ('الاقتراحُ يُثبَّت وحده', 'ai', 'ceph.js', "    C.ai = got; status('');", "    C.ai = got; status(''); Object.keys(got).forEach(function (k) { C.P[k] = { x: got[k].x, y: got[k].y }; });"),
  ('السحبُ لا يثبّت', 'ai', 'ceph.js', "      if (dr.moved) acceptAi([dr.ai]);", "      if (dr.moved) render();"),
  ('النقطةُ الموضوعة يبقى اقتراحُها', 'ai', 'ceph.js', "if (C.P[k] || K.neededPoints(C.sel).indexOf(k) < 0) delete C.ai[k];", "if (K.neededPoints(C.sel).indexOf(k) < 0) delete C.ai[k];"),
  ('التعطيلُ لا يمحو المعروض', 'ai', 'ceph.js', "    if (!aiOn() || !canEdit()) { C.ai = {}; return; }", "    if (!canEdit()) { C.ai = {}; return; }"),
  ('يُقترح فوق نقطة الطبيب', 'ai', 'ceph.js', "invert: C.srcInvert, placed: C.P,", "invert: C.srcInvert, placed: {},"),
  ('رابطٌ قديم للنموذج', 'ai', 'ceph.js', "try { var u = C.doc && C.doc.storage_path ? await urlForDoc(C.doc) : null; if (u) return u; } catch (e) {}", ""),
  ('fetch لـblob:', 'ai', 'ceph.js', "    if (C.blobUrl && C.src === C.blobUrl) return E.img;\n", ""),
  ('تثبيتُ الكل بلا سجل', 'ai', 'ceph.js', "    if (!codes) audit(", "    if (false) audit("),
  ('الزرُّ بلونٍ آخر', 'ai', 'patient-profile.css', ".cph-ai-b{flex:1 1 100%;min-height:38px;border:1px solid var(--purple-bd);background:var(--purple-soft);color:var(--purple-fg);", ".cph-ai-b{flex:1 1 100%;min-height:38px;border:1px solid var(--purple-bd);background:var(--purple-soft);color:var(--green);"),
  ('الجدولُ بلا معايرة', 'meas', 'ceph.js', "var cal = calibNow(), rows = K.compute(C.view, C.P, calibUse(cal));", "var cal = calibNow(), rows = K.compute(C.view, C.P, null);"),
  ('معايرةٌ غير معقولة تُحسب', 'calib', 'ceph.js', "function calibUse(cal) { return cal && !cal.bad ? cal.v : null; }", "function calibUse(cal) { return cal ? cal.v : null; }"),
  ('معايرةٌ غير معقولة تُحفظ', 'calib', 'ceph.js', "if (chk && !chk.ok) { status('⚠️ لم تُحفظ: '", "if (false) { status('⚠️ لم تُحفظ: '"),
  ('الأسماءُ فوق بعض', 'calib', 'ceph-core.js', "if (!best || sc < best.sc - 1e-9)", "if (!best)")
]
def run(name, b):
    if name == 'looks-en': return sc_looks(b, [('desk', 'light', 'en')])
    if name == 'looks-phone': return sc_looks(b, [('phone', 'light', 'ar')])
    if name == 'looks' and SELF: return sc_looks(b, [('desk', 'light', 'ar')])
    return SCEN[name](b)
def launch(pw):
    try: return pw.chromium.launch()
    except Exception:
        return pw.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])

with sync_playwright() as pw:
    b = launch(pw)
    only = [a for a in sys.argv[1:] if a in SCEN or a in ('looks-en', 'looks-phone')]
    if not SELF:
        for name in (only or list(SCEN)):
            try: run(name, b)
            except Exception as e: ok(name + ': السيناريو أكمل بلا استثناء', False, repr(e)[:300])
        b.close()
        for f in FAILS: print('FAIL', f)
        print(('✅' if not FAILS else '❌') + ' مثبت تحليل السيفالومتريك على الصفحات الحقيقية: ' + str(N[0] - len(FAILS)) + '/' + str(N[0]))
        sys.exit(0 if not FAILS else 1)
    if only: MUTANTS = [m for m in MUTANTS if m[1] in only]
    dead = [t for t, sc, f, a, r in MUTANTS if open(os.path.join(ROOT, f), encoding='utf-8').read().count(a) != 1]
    if dead:
        for t in dead: print('  ✗ طفرةٌ بلا مرساةٍ فريدة:', t)
        print('❌ مثبت تحليل السيفالومتريك على الصفحات الحقيقية: %d طفرة بلا مرساة' % len(dead)); sys.exit(1)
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
    print(('✅' if bit == len(MUTANTS) else '❌') + ' مثبت تحليل السيفالومتريك على الصفحات الحقيقية: %d/%d طفرات تعضّ' % (bit, len(MUTANTS)))
    sys.exit(0 if bit == len(MUTANTS) else 1)
