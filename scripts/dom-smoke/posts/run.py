#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""v831 (M233) — وتد الجذر (فايبر · برغي) على الصفحات الحقيقية بمتصفحٍ حقيقي فوق القاعدة الوهمية (e2e/backend.py).
يكمّل prove-root-posts.js (منطقٌ ورسمٌ بـjsdom) بما لا يراه إلا متصفح: النقرُ على الجذر، الحوارات، مكانُ الزر داخل النافذة،
الوتدُ داخل سنّه، الدليل، والوضعان والواجهتان واللغتان.
  single — نقرُ جذرٍ ⇒ الوتدُ على الجذر المنقور · الشرائح · الحفظُ على P والقناةُ تبقى · زرُّ الإزالة والحواران ·
           سنٌّ بجذرٍ واحد · «سليم» على جذرٍ لا يحمل إلا وتداً · صفُّ ما قبل الهجرة
  entry  — «جلسة جديدة» برقم السن ⇒ الجذرُ المعتاد · إنجازُ جلسة الوتد وحذفُها يمسّان صفَّه وحده
  exam   — ختمُ الفحص الأولي (نقرة ثانية تزيل · تراجع) · التحديد المتعدد
  looks  — حاسوب/هاتف × فاتح/داكن × عربي/إنجليزي: الرسم · الدليل · الزرُّ داخل النافذة · الترجمة ·
           v833 حجرةُ اللب: علاجٌ يشمل كل الجذور يُرسم بحجرته داخل سنّه، وجزءٌ من الجذور بلا حجرة، والحجرةُ لا تلتقط النقر
  treat  — صفحة العلاجات: الحماية · قفلُ «يطبَّق على» · البلاطتان · «الافتراضي» يضيف البرغي · النسخةُ حرّة · قبل الهجرة
  pulpo  — v837 (M235): «بتر لب» يُرسم حجرةَ اللب على المخطط اللبني (حاسوب فاتح عربي · هاتف داكن إنجليزي) · بلاطتُه وحمايتُه بصفحة العلاجات · قبل الهجرة
--self-test: كلُّ طفرةٍ (ملفٌ يُخدَّم معدَّلاً) يجب أن تُسقط سيناريو."""
import os, sys, json, time
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'e2e'))
try:
    from playwright.sync_api import sync_playwright
except ImportError:
    print('⏭️  playwright غير مثبت — تخطّي مثبت وتد الجذر على الصفحات الحقيقية'); sys.exit(0)
from backend import *
SELF = '--self-test' in sys.argv
PORT = 8846 + (1 if SELF else 0)
serve(PORT)
BASE = 'http://127.0.0.1:%d/' % PORT
FAILS, N, CTXS, MUT = [], [0], [], {}
class Bite(Exception): pass
def ok(tag, c, info=''):
    N[0] += 1
    if not c:
        FAILS.append(tag + (' — ' + str(info)[:300] if info != '' else ''))
        if SELF: raise Bite(tag)
FIB = 'custom_1783255139568'; SCR = 'post-screw'; RCT = 'root-canal'

def mk_db(with_screw=True, tagged=True):
    db = base_db()
    for r in db.t['treatments']:
        r.setdefault('root_post', None); r.setdefault('denture_svc', None); r.setdefault('multi_visit', None); r.setdefault('accepts_units', False); r.setdefault('pulpotomy', None)
        if not tagged: r['root_post'] = None
    if not with_screw: db.t['treatments'] = [r for r in db.t['treatments'] if r['treatment_key'] != SCR]
    ts = lambda tooth, sf, key, st: {'doctor_id': UID, 'patient_id': 'P1', 'tooth_num': str(tooth), 'surface': sf, 'treatment_key': key, 'status': st, 'provider_id': None, 'review_at': None, 'dx_key': None, 'unit_id': None}
    db.t['teeth_status'] = [ts(26, 'R1R2R3', RCT, 'completed'), ts(36, 'R1R2', RCT, 'completed'), ts(11, 'R1', RCT, 'completed'),
                            ts(46, 'R1R2', FIB, 'completed'),            # legacy: a post stored on the root surface (pre-M233)
                            ts(14, 'R1R2', RCT, 'completed'), ts(14, 'CROWN_FULL', 'crown', 'completed')]
    db.t['ledger_sessions'] = []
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

def open_card(b, db, w=1366, h=768, theme='light', lang='ar'):
    ctx = ctx_for(b, db, w, h, theme, lang)
    p = ctx.new_page(); p.set_default_timeout(15000); errs = []
    p.on('pageerror', lambda e: errs.append(str(e)[:300]))
    p.goto(BASE + 'patient-profile.html?id=P1')
    p.wait_for_selector('#upperJaw [data-tooth-cell="26"] svg', timeout=20000)
    p.wait_for_timeout(500)
    p.evaluate("(function(){window.__toasts=[];var o=window.showToast;window.showToast=function(m){window.__toasts.push(String(m));return o&&o.apply(this,arguments);};})()")
    return ctx, p, errs

def click_root(p, tooth, root):
    p.evaluate("(a)=>{var e=document.querySelector('.tooth-shape .root-part[data-tooth=\"'+a[0]+'\"][data-surface=\"'+a[1]+'\"]'); e.scrollIntoView({block:'center',inline:'center'});}", [str(tooth), root])
    p.wait_for_timeout(150)
    p.click('.tooth-shape .root-part[data-tooth="%s"][data-surface="%s"]' % (tooth, root), force=True)
    p.wait_for_selector('#toothModal.open', timeout=8000); p.wait_for_timeout(250)

def dialog_ok(p, which='ok'):
    p.wait_for_selector('.sy-dialog', timeout=8000)
    btns = p.query_selector_all('.sy-dialog button')
    txt = p.inner_text('.sy-dialog')
    # confirm = the primary/danger button (last in DOM order for SyDialog); cancel = first
    (btns[-1] if which == 'ok' else btns[0]).click(); p.wait_for_timeout(350)
    return txt

def rows(db, tooth): return sorted([(r['surface'], r['treatment_key'], r['status']) for r in db.t['teeth_status'] if r['tooth_num'] == str(tooth)])
def posts_drawn(p, tooth): return p.evaluate("(t)=>{var c=document.querySelector('#upperJaw [data-tooth-cell=\"'+t+'\"], #lowerJaw [data-tooth-cell=\"'+t+'\"]'); return {fiber:c.querySelectorAll('path.tx-post-fiber').length, screw:c.querySelectorAll('path.tx-post-screw').length, tip:c.querySelector('.tooth-tip')?c.querySelector('.tooth-tip').innerText:''};}", str(tooth))

def sc_single(b):
    db = mk_db(); ctx, p, errs = open_card(b, db)
    d0 = posts_drawn(p, 46); ok('legacy R-row post is drawn as a post', d0['fiber'] == 2 and d0['screw'] == 0, d0)
    canal46 = p.evaluate("document.querySelector('#lowerJaw [data-tooth-cell=\"46\"]').innerHTML.indexOf('url(#pc') ")
    # ① click the mesiobuccal root of 26 (root canal on all three roots) → pick the fiber post
    click_root(p, 26, 'R1')
    names = p.evaluate("Array.from(document.querySelectorAll('#toothOptsContainer .topt span')).map(x=>x.textContent)")
    ok('both posts offered on a root click', 'وتد فايبر' in names and 'وتد برغي' in names, names)
    p.click('#toothOptsContainer button:has-text("وتد فايبر")'); p.wait_for_timeout(300)
    st = p.evaluate("({cs: currentSurface, parts: currentRootParts.slice(), title: document.getElementById('toothStep2Title').textContent, head: document.getElementById('toothModalTitle').textContent, lbl: document.getElementById('toothSurfaceChipsLabel').textContent, inStep2: !!document.querySelector('#toothStep2AreaSlot #toothSurfaceChips'), chips: Array.from(document.querySelectorAll('#toothSurfaceChipsRow button')).map(x=>x.textContent)})")
    ok('post starts on the CLICKED root (not the stored composite)', st['cs'] == 'R1' and st['parts'] == ['R1'], st)
    ok('root chips shown in step 2 with the post label', st['inStep2'] and 'الجذر الذي يحمل الوتد' in st['lbl'] and len(st['chips']) == 4, st)
    ok('titles name the root', 'الجذر الدهليزي الإنسي' in st['title'] and 'الجذر الدهليزي الإنسي' in st['head'], st)
    p.click('#toothSurfaceChipsRow button:has-text("الحنكي")'); p.wait_for_timeout(150)
    st2 = p.evaluate("({cs: currentSurface, title: document.getElementById('toothStep2Title').textContent})")
    ok('adding a root updates surface + title', st2['cs'] == 'R1R3' and 'الحنكي' in st2['title'], st2)
    p.click('#toothStatusPicker [data-status="planned"]'); p.wait_for_timeout(150)
    p.click('#toothFoot .btn-save-m'); p.wait_for_timeout(900)
    r26 = rows(db, 26)
    ok('post row written on its own P surface; the root-canal row is untouched', r26 == [('P1P3', FIB, 'planned'), ('R1R2R3', RCT, 'completed')], r26)
    ses = [(s.get('surface'), s.get('treatment_key'), s.get('status'), s.get('description')) for s in db.t['ledger_sessions']]
    ok('session carries the post surface and a root description', len(ses) == 1 and ses[0][0] == 'P1P3' and ses[0][1] == FIB and 'الجذر الدهليزي الإنسي + الجذر الحنكي' in (ses[0][3] or ''), ses)
    d = posts_drawn(p, 26)
    ok('two fiber posts drawn, canals still drawn', d['fiber'] == 2 and 'وتد فايبر' in d['tip'] and 'معالجة لبية' in d['tip'], d)
    canals = p.evaluate("(function(){var q=document.querySelector('#upperJaw [data-tooth-cell=\"26\"] svg.tooth-shape path.tx-pulp'); return q ? (q.getAttribute('d').match(/Z/g)||[]).length - 1 : -1;})()")   # v833: الحجرة + قنواتها شكلٌ واحد
    ok('three canals still painted under the posts', canals == 3, canals)
    # ② replacing one of the two roots: single P1 screw over composite P1P3 → both rows live, single wins on its root
    click_root(p, 26, 'R1')
    special = p.evaluate("Array.from(document.querySelectorAll('#toothOptsContainer .tx-post-remove')).map(x=>x.textContent)")
    ok('a remove button per post row, naming treatment + roots', special == ['🔩 إزالة «وتد فايبر» — الجذر الدهليزي الإنسي + الجذر الحنكي'], special)
    inside = p.evaluate("(function(){var b=document.querySelector('#toothOptsContainer .tx-post-remove').getBoundingClientRect(), m=document.querySelector('#toothModal .modal-box').getBoundingClientRect(); return b.left>=m.left-1 && b.right<=m.right+1 && b.width>40;})()")
    ok('remove button sits inside the modal', inside)
    # ③ remove the post → only the P row goes; planned session prompt
    p.click('#toothOptsContainer .tx-post-remove'); txt = dialog_ok(p)
    ok('confirm names post, roots, tooth and says the root canal stays', 'وتد فايبر' in txt and 'للسن 26' in txt and 'المعالجة اللبية' in txt, txt)
    p.wait_for_timeout(500)
    ok('after removal: only the canal row remains', rows(db, 26) == [('R1R2R3', RCT, 'completed')], rows(db, 26))
    t2 = dialog_ok(p)   # «delete its planned session too?» → yes
    p.wait_for_timeout(700)
    ok('planned session deleted on request', len(db.t['ledger_sessions']) == 0 and 'جلسته المخطّطة' in t2, (t2, db.t['ledger_sessions']))
    ok('chart: no post left on 26, canals remain', posts_drawn(p, 26)['fiber'] == 0)
    # ④ single-rooted tooth: no chips; screw; completed
    click_root(p, 11, 'R1')
    p.click('#toothOptsContainer button:has-text("وتد برغي")'); p.wait_for_timeout(300)
    chipsVisible = p.evaluate("getComputedStyle(document.getElementById('toothSurfaceChips')).display")
    ok('single-root tooth shows no root chips', chipsVisible == 'none', chipsVisible)
    p.click('#toothFoot .btn-save-m'); p.wait_for_timeout(900)
    ok('screw on 11 stored on P1 beside the canal', rows(db, 11) == [('P1', SCR, 'completed'), ('R1', RCT, 'completed')], rows(db, 11))
    ok('screw drawn', posts_drawn(p, 11)['screw'] == 1)
    # ⑤ «سليم» on a root whose row is only a post (no canal row) removes that post only — never the crown
    db.t['teeth_status'].append({'doctor_id': UID, 'patient_id': 'P1', 'tooth_num': '14', 'surface': 'P2', 'treatment_key': FIB, 'status': 'existing_other', 'provider_id': None, 'review_at': None, 'dx_key': None, 'unit_id': None})
    db.t['teeth_status'] = [r for r in db.t['teeth_status'] if not (r['tooth_num'] == '14' and r['surface'] == 'R1R2')]
    p.reload(); p.wait_for_selector('#upperJaw [data-tooth-cell="14"] svg'); p.wait_for_timeout(600)
    p.evaluate("openToothModal(14, 'R2')"); p.wait_for_selector('#toothModal.open'); p.wait_for_timeout(300)   # the palatal root sits behind the buccal one — open it directly
    p.click('#toothOptsContainer button:has-text("سليم")'); txt = dialog_ok(p); p.wait_for_timeout(600)
    ok('«سليم» on a root that only carries a post removes the post, keeps the crown', rows(db, 14) == [('CROWN_FULL', 'crown', 'completed')] and 'وتد فايبر' in txt, (rows(db, 14), txt))
    # ⑥ legacy R-row post: its button removes that row
    click_root(p, 46, 'R1')
    sp = p.evaluate("Array.from(document.querySelectorAll('#toothOptsContainer .tx-post-remove')).map(x=>x.textContent)")
    ok('legacy post gets its remove button', sp == ['🔩 إزالة «وتد فايبر» — كل الجذور'], sp)
    p.click('#toothOptsContainer .tx-post-remove'); dialog_ok(p); p.wait_for_timeout(600)
    ok('legacy post row removed', rows(db, 46) == [], rows(db, 46))
    ok('no page errors (single)', not errs, errs)
    ctx.close()

def sc_entry_and_complete(b):
    db = mk_db(); ctx, p, errs = open_card(b, db)
    # «جلسة جديدة» entry: tooth 36 → post → default = distal root (R2), not all roots
    p.evaluate("openNewSessionEntry()"); p.wait_for_timeout(300)
    p.evaluate("nsePick(36)"); p.wait_for_timeout(300)
    p.evaluate("pickToothTreatment('%s','وتد فايبر')" % FIB); p.wait_for_timeout(300)
    st = p.evaluate("({cs: currentSurface, parts: currentRootParts.slice(), title: document.getElementById('toothStep2Title').textContent})")
    ok('entry without a clicked root: lower molar defaults to the distal root', st['cs'] == 'R2' and st['parts'] == ['R2'] and 'الجذر الوحشي' in st['title'], st)
    p.evaluate("pickStatus('planned')"); p.click('#toothFoot .btn-save-m'); p.wait_for_timeout(900)
    ok('planned post on P2', ('P2', FIB, 'planned') in rows(db, 36) and ('R1R2', RCT, 'completed') in rows(db, 36), rows(db, 36))
    # then a root treatment picked right after must NOT inherit the post's single root / chips
    p.evaluate("openNewSessionEntry()"); p.wait_for_timeout(200); p.evaluate("nsePick(16)"); p.wait_for_timeout(200)
    p.evaluate("pickToothTreatment('%s','معالجة لبية')" % RCT); p.wait_for_timeout(300)
    st = p.evaluate("({cs: currentSurface, pp: window.__postPick, lbl: document.getElementById('toothSurfaceChipsLabel').textContent})")
    ok('a root canal after a post: all roots again, plain label', st['cs'] == 'R1R2R3' and st['pp'] is False and 'الجذور المشمولة بالعلاج' in st['lbl'], st)
    p.evaluate("closeModal('toothModal')")
    # complete the planned post session from the sessions list
    sid = db.t['ledger_sessions'][0]['id']
    p.evaluate("(id)=>{ completeSessionFromProfile(id); }", sid)
    dialog_ok(p); p.wait_for_timeout(1200)
    try:
        if p.query_selector('.sy-dialog'): dialog_ok(p); p.wait_for_timeout(600)
    except Exception: pass
    ok('completing the session flips the POST row only', ('P2', FIB, 'completed') in rows(db, 36) and ('R1R2', RCT, 'completed') in rows(db, 36), rows(db, 36))
    ok('session completed', db.t['ledger_sessions'][0]['status'] == 'completed', db.t['ledger_sessions'][0])
    # deleting the session removes the post row, keeps the canal
    p.evaluate("(id)=>{ delSession(id, {skipConfirm:true}); }", sid); p.wait_for_timeout(1200)
    ok('deleting the post session clears the post row only', rows(db, 36) == [('R1R2', RCT, 'completed')], rows(db, 36))
    ok('no page errors (entry)', not errs, errs)
    ctx.close()

def sc_exam_batch(b):
    db = mk_db(); ctx, p, errs = open_card(b, db)
    p.evaluate("toggleExamMode()"); p.wait_for_timeout(300)
    p.evaluate("examSetStatus('existing_other'); examPick('%s')" % SCR); p.wait_for_timeout(200)
    p.evaluate("openToothModal(36, 'O')"); p.wait_for_timeout(700)      # crown click → usual post root
    ok('exam stamp from a crown click lands on the usual post root, own surface', ('P2', SCR, 'existing_other') in rows(db, 36) and ('R1R2', RCT, 'completed') in rows(db, 36), rows(db, 36))
    p.evaluate("openToothModal(26, 'R1')"); p.wait_for_timeout(700)
    ok('exam stamp on a clicked root', ('P1', SCR, 'existing_other') in rows(db, 26), rows(db, 26))
    p.evaluate("openToothModal(26, 'R1')"); p.wait_for_timeout(700)      # second tap = toggle off
    ok('second tap removes the stamp, canal untouched', rows(db, 26) == [('R1R2R3', RCT, 'completed')], rows(db, 26))
    p.evaluate("examUndo()"); p.wait_for_timeout(700)
    ok('undo restores the removed stamp', ('P1', SCR, 'existing_other') in rows(db, 26), rows(db, 26))
    ok('no sessions written by exam stamps', len(db.t['ledger_sessions']) == 0)
    p.evaluate("toggleExamMode()"); p.wait_for_timeout(300)
    # multi-select: fiber on 11 (root click) and 14 (crown click → default root R2)
    p.evaluate("toggleBatchMode()"); p.wait_for_timeout(300)
    p.evaluate("batchPickTx('%s')" % FIB); p.wait_for_timeout(200)
    p.evaluate("openToothModal(11, 'R1')"); p.evaluate("openToothModal(14, 'O')"); p.wait_for_timeout(300)
    sel = p.evaluate("batchSel.map(function(e){return e.n+':'+e.s;})")
    ok('batch positions: clicked root + usual root', sorted(sel) == ['11:R1', '14:R2'], sel)
    p.evaluate("batchApply()"); p.wait_for_timeout(500)
    p.click('#toothFoot .btn-save-m'); p.wait_for_timeout(1500)
    ok('batch rows on post surfaces', ('P1', FIB, 'completed') in rows(db, 11) and ('P2', FIB, 'completed') in rows(db, 14) and ('R1', RCT, 'completed') in rows(db, 11), (rows(db, 11), rows(db, 14)))
    bs = sorted([(s['tooth_num'], s['surface']) for s in db.t['ledger_sessions']])
    ok('batch sessions carry the post surfaces', bs == [('11', 'P1'), ('14', 'P2')], bs)
    ok('no page errors (exam/batch)', not errs, errs)
    ctx.close()

def sc_looks(b, combos=None):
    for (w, h, tag) in [(1366, 768, 'desk'), (390, 844, 'mob')]:
        for theme in ['light', 'dark']:
            for lang in ['ar', 'en']:
                if combos and (tag, theme, lang) not in combos: continue
                db = mk_db()
                P = lambda tooth, sf, key, st: {'doctor_id': UID, 'patient_id': 'P1', 'tooth_num': str(tooth), 'surface': sf, 'treatment_key': key, 'status': st, 'provider_id': None, 'review_at': None, 'dx_key': None, 'unit_id': None}
                db.t['teeth_status'] += [P(26, 'P3', FIB, 'completed'), P(36, 'P2', SCR, 'planned'), P(11, 'P1', SCR, 'existing_other'), P(14, 'P2', FIB, 'referred'),
                                         P(47, 'R1', RCT, 'completed'), P(37, 'R1R2', RCT, 'planned')]   # v833: جذرٌ واحد (بلا حجرة) · كلُّ الجذور مخطّطةً
                ctx, p, errs = open_card(b, db, w, h, theme, lang)
                d26, d36 = posts_drawn(p, 26), posts_drawn(p, 36)
                ok('%s/%s/%s posts drawn' % (tag, theme, lang), d26['fiber'] == 1 and d36['screw'] == 1, (d26, d36))
                # legend shows the two post icons
                leg = p.evaluate("document.querySelectorAll('#chartLegend svg.tx-post-ico').length")
                ok('%s/%s/%s legend icons' % (tag, theme, lang), leg == 2, leg)
                # the post stays inside its tooth cell box
                box = p.evaluate("(function(){var c=document.querySelector('#upperJaw [data-tooth-cell=\"26\"] svg.tooth-shape').getBoundingClientRect(), q=document.querySelector('#upperJaw [data-tooth-cell=\"26\"] path.tx-post-fiber').getBoundingClientRect(); return q.left>=c.left-0.5 && q.right<=c.right+0.5 && q.top>=c.top-0.5 && q.bottom<=c.bottom+0.5 && q.height>10;})()")
                ok('%s/%s/%s post inside its tooth' % (tag, theme, lang), box)
                # v833: حجرةُ اللب — كلُّ الجذور ⇒ شكلٌ واحد داخل السن؛ جذرٌ واحد ⇒ بلا حجرة؛ والنقرُ على الحجرة يصل سطحَ التاج
                pu = p.evaluate("""(function(){
                  function cell(t){ return document.querySelector('#upperJaw [data-tooth-cell="'+t+'"], #lowerJaw [data-tooth-cell="'+t+'"]'); }
                  function inside(t){ var c=cell(t).querySelector('svg.tooth-shape').getBoundingClientRect(), q=cell(t).querySelector('path.tx-pulp'); if(!q) return null; var b=q.getBoundingClientRect();
                    return b.left>=c.left-0.5 && b.right<=c.right+0.5 && b.top>=c.top-0.5 && b.bottom<=c.bottom+0.5 && b.height>12 && b.width>4; }
                  var q37=cell(37).querySelector('path.tx-pulp'), l37=cell(37).querySelector('path.tx-pulp-line');
                  if (!q37 || !cell(26).querySelector('path.tx-pulp')) return {in26: inside(26), in36: inside(36), in11: inside(11), n47: cell(47).querySelectorAll('path.tx-pulp').length, parts26: 0, hatch37: false, line37: false, hit: null};
                  var cr=cell(37).querySelector('.crown-surface').getBoundingClientRect(), d=q37?q37.getAttribute('d'):'';
                  var sv=cell(37).querySelector('svg.tooth-shape'), pt=sv.createSVGPoint(), a=cell(37).querySelector('svg.tooth-shape g').getScreenCTM(), nums=(d.split('Z')[0].match(/-?\\d+(?:\\.\\d+)?/g)||[]).map(Number), xs=[], ys=[];
                  for (var i=0;i<nums.length;i+=2){ xs.push(nums[i]); ys.push(nums[i+1]); }
                  pt.x=(Math.min.apply(null,xs)+Math.max.apply(null,xs))/2; pt.y=(Math.min.apply(null,ys)+Math.max.apply(null,ys))/2+2; var s=pt.matrixTransform(a);
                  cell(37).scrollIntoView({block:'center',inline:'center'}); s=pt.matrixTransform(cell(37).querySelector('svg.tooth-shape g').getScreenCTM());
                  var hit=document.elementFromPoint(s.x, s.y);
                  return {in26: inside(26), in36: inside(36), in11: inside(11), n47: cell(47).querySelectorAll('path.tx-pulp').length, parts26: (cell(26).querySelector('path.tx-pulp').getAttribute('d').match(/Z/g)||[]).length,
                          hatch37: !!q37 && /^url\\(#pu/.test(q37.getAttribute('fill')), line37: !!l37 && /^url\\(#pu/.test(l37.getAttribute('mask')||''), hit: hit ? (hit.getAttribute('class')||hit.tagName) : null};
                })()""")
                ok('%s/%s/%s pulp chamber drawn inside its tooth when every root is treated' % (tag, theme, lang), pu['in26'] is True and pu['in36'] is True and pu['in11'] is True and pu['parts26'] == 4, pu)
                ok('%s/%s/%s one treated root of two: canal only' % (tag, theme, lang), pu['n47'] == 0, pu)
                ok('%s/%s/%s planned: hatched shape with one masked outline' % (tag, theme, lang), pu['hatch37'] and pu['line37'], pu)
                ok('%s/%s/%s the chamber does not catch clicks (crown surface underneath)' % (tag, theme, lang), pu['hit'] is not None and 'crown-surface' in pu['hit'], pu)
                click_root(p, 26, 'R3')
                btn = p.evaluate("(function(){var b=document.querySelector('#toothOptsContainer .tx-post-remove'); if(!b) return null; var r=b.getBoundingClientRect(), m=document.querySelector('#toothModal .modal-box').getBoundingClientRect(); return {t:b.textContent, title:b.getAttribute('title'), inside: r.left>=m.left-1 && r.right<=m.right+1};})()")
                ok('%s/%s/%s remove button inside modal' % (tag, theme, lang), btn and btn['inside'], btn)
                if lang == 'en':
                    ok('en: remove button translated around the clinic name', btn and btn['t'] == '🔩 Remove «وتد فايبر» — Palatal root' and 'Removes the post only' in (btn['title'] or ''), btn)
                    p.click('#toothOptsContainer button:has-text("وتد برغي")'); p.wait_for_timeout(350)
                    lbl = p.inner_text('#toothSurfaceChipsLabel')
                    ok('en: chips label translated', 'Root that carries the post' in lbl and 'tap to add or remove a root' in lbl, lbl)
                    p.evaluate("backToStep1()")
                    p.click('#toothOptsContainer .tx-post-remove'); p.wait_for_selector('.sy-dialog'); p.wait_for_timeout(300)
                    dt = p.inner_text('.sy-dialog')
                    ok('en: confirm translated', 'Remove «وتد فايبر» from palatal root of tooth 26?' in dt and 'Only the post is removed' in dt, dt)
                    p.query_selector_all('.sy-dialog button')[0].click()
                else:
                    p.evaluate("closeModal('toothModal')")
                ok('%s/%s/%s no page errors' % (tag, theme, lang), not errs, errs)
                ctx.close()

def sc_treatments(b):
    db = mk_db(with_screw=False)
    ctx = ctx_for(b, db); p = ctx.new_page(); p.set_default_timeout(15000); errs = []
    p.on('pageerror', lambda e: errs.append(str(e)[:300]))
    p.goto(BASE + 'treatments.html'); p.wait_for_selector('#treatGrid .treat-card, #treatGrid > div', timeout=20000); p.wait_for_timeout(700)
    st = p.evaluate("(function(){var f=treatments.find(function(t){return t.treatment_key==='custom_1783255139568';}); return {prot:isProtectedTreatment(f), ui:uiTargetOf(f), m:window.__m233T, tiles:Array.from(document.querySelectorAll('.target-opt[data-m233]')).map(function(x){return x.style.display;}), rc:isProtectedTreatment(treatments.find(function(t){return t.treatment_key==='root-canal';}))};})()")
    ok('fiber post is protected, shown as its own target; root canal is not', st['prot'] is True and st['ui'] == 'post_fiber' and st['m'] is True and st['tiles'] == ['', ''] and st['rc'] is False, st)
    html = p.evaluate("(function(){var f=treatments.find(function(t){return t.treatment_key==='custom_1783255139568';}); var c=document.querySelector('[onclick*=\"editTreatment(\\''+f.id+'\\')\"]').closest('.treat-card')||document.querySelector('[onclick*=\"editTreatment(\\''+f.id+'\\')\"]').parentNode.parentNode.parentNode; return {del: c.innerHTML.indexOf('deleteTreatment(')>-1, badge: c.innerText};})()")
    ok('fiber card: no delete button, badge names the post target', html['del'] is False and 'وتد جذر (فايبر)' in html['badge'], html)
    # delete attempt by id is refused too
    p.evaluate("(function(){window.__toasts=[];var o=window.showToast;window.showToast=function(m){window.__toasts.push(String(m));return o&&o.apply(this,arguments);};})()")
    n0 = len(db.t['treatments'])
    p.evaluate("(function(){var f=treatments.find(function(t){return t.treatment_key==='custom_1783255139568';}); deleteTreatment(f.id);})()"); p.wait_for_timeout(500)
    ok('delete refused for the protected post', len(db.t['treatments']) == n0 and any('محمي' in t for t in p.evaluate("window.__toasts")), p.evaluate("window.__toasts"))
    # edit: target locked; change colour + price; save keeps the tag
    p.evaluate("(function(){var f=treatments.find(function(t){return t.treatment_key==='custom_1783255139568';}); editTreatment(f.id);})()"); p.wait_for_timeout(700)
    lock = p.evaluate("({pe: document.getElementById('targetPartPicker').style.pointerEvents, hint: getComputedStyle(document.getElementById('targetLockHint')).display, sel: (document.querySelector('.target-opt.selected')||{getAttribute:function(){return null;}}).getAttribute('data-target')})")
    ok('editing the post: «يطبَّق على» locked on the post tile', lock['pe'] == 'none' and lock['hint'] != 'none' and lock['sel'] == 'post_fiber', lock)
    p.fill('#tPrice', '250000'); p.evaluate("pickTarget('crown')")   # tampering with the locked picker
    p.evaluate("saveTreatment()"); p.wait_for_timeout(900)
    fr = next(r for r in db.t['treatments'] if r['treatment_key'] == FIB)
    ok('save keeps target_part=root + root_post=fiber despite a tampered picker', fr['target_part'] == 'root' and fr['root_post'] == 'fiber' and str(fr['price']) in ('250000', '250000.0'), {k: fr.get(k) for k in ('target_part', 'root_post', 'price')})
    # restore defaults adds the screw with its tag
    ok('screw absent before restore', not any(r['treatment_key'] == SCR for r in db.t['treatments']))
    res = p.evaluate("insertMissingDefaults().then(function(r){return r;})"); p.wait_for_timeout(500)
    sr = [r for r in db.t['treatments'] if r['treatment_key'] == SCR]
    ok('«الافتراضي» adds «وتد برغي» tagged screw on the root', res and res.get('added') == 1 and len(sr) == 1 and sr[0]['root_post'] == 'screw' and sr[0]['target_part'] == 'root' and sr[0]['name'] == 'وتد برغي', (res, sr))
    p.evaluate("loadTreatments()"); p.wait_for_timeout(900)
    # duplicate → a free copy that keeps the drawing tag and is deletable
    p.evaluate("(function(){var f=treatments.find(function(t){return t.treatment_key==='post-screw';}); duplicateTreatment(f.id);})()"); p.wait_for_timeout(500)
    sel = p.evaluate("(document.querySelector('.target-opt.selected')||{getAttribute:function(){return null;}}).getAttribute('data-target')")
    ok('duplicate opens on the screw tile, unlocked', sel == 'post_screw' and p.evaluate("document.getElementById('targetPartPicker').style.pointerEvents") == '', sel)
    p.fill('#tName', 'وتد مصبوب'); p.evaluate("saveTreatment()"); p.wait_for_timeout(900)
    cp = [r for r in db.t['treatments'] if r['name'] == 'وتد مصبوب']
    ok('the copy is stored as a screw-type root post under its own key', len(cp) == 1 and cp[0].get('root_post') == 'screw' and cp[0]['target_part'] == 'root' and str(cp[0]['treatment_key']).startswith('custom_'), cp)
    p.wait_for_timeout(400)
    # النسخةُ الحرّة يتغيّر شكلُها بتبديل البلاطة (برغي ⇒ فايبر) — والتعديلُ يحفظ الوسم
    p.evaluate("(function(){var c=treatments.find(function(t){return t.name==='وتد مصبوب';}); editTreatment(c.id);})()"); p.wait_for_timeout(600)
    p.evaluate("pickTarget('post_fiber')"); p.evaluate("saveTreatment()"); p.wait_for_timeout(900)
    cp2 = [r for r in db.t['treatments'] if r['name'] == 'وتد مصبوب']
    ok('editing the free copy to the fibre tile stores root_post=fiber', len(cp2) == 1 and cp2[0].get('root_post') == 'fiber' and cp2[0]['target_part'] == 'root', cp2)
    p.wait_for_timeout(300)
    prot = p.evaluate("(function(){var c=treatments.find(function(t){return t.name==='وتد مصبوب';}), s=treatments.find(function(t){return t.treatment_key==='post-screw';}); return [c?isProtectedTreatment(c):null, s?isProtectedTreatment(s):null];})()")
    ok('copy is free (deletable); the catalogue screw is protected', prot == [False, True], prot)
    # a NEW treatment on a plain tile never carries the tag; picking the crown tile after a post tile clears it
    p.evaluate("window.__toasts=[]; openAddModal()"); p.wait_for_timeout(300); p.fill('#tName', 'اختبار سطح'); p.fill('#tPrice', '0'); p.evaluate("pickTarget('post_fiber'); pickTarget('crown')"); p.evaluate("saveTreatment()"); p.wait_for_timeout(1200)
    nt = [r for r in db.t['treatments'] if r['name'] == 'اختبار سطح']
    ok('a crown treatment is saved with root_post NULL', len(nt) == 1 and nt[0]['target_part'] == 'crown' and nt[0].get('root_post') is None, nt)
    ok('no page errors (treatments)', not errs, errs)
    ctx.close()
    # column absent (deploy-before-migrate): page behaves exactly as before
    db2 = mk_db(tagged=False)
    for r in db2.t['treatments']: r.pop('root_post', None)
    ctx = ctx_for(b, db2); p = ctx.new_page(); p.set_default_timeout(15000)
    p.goto(BASE + 'treatments.html'); p.wait_for_selector('#treatGrid > div', timeout=20000); p.wait_for_timeout(700)
    st = p.evaluate("(function(){var f=treatments.find(function(t){return t.treatment_key==='custom_1783255139568';}); return {prot:isProtectedTreatment(f), ui:uiTargetOf(f), m:window.__m233T, tiles:Array.from(document.querySelectorAll('.target-opt[data-m233]')).map(function(x){return x.style.display;})};})()")
    ok('before the migration: no tag ⇒ old behaviour (plain root treatment, tiles hidden)', st['prot'] is False and st['ui'] == 'root' and st['m'] is False and st['tiles'] == ['none', 'none'], st)
    ctx.close()

def sc_pulpotomy(b):
    PTM, PCT = 'pedo-pulpotomy', 'pedo-pulpectomy'
    for (w, h, theme, lang) in [(1366, 768, 'light', 'ar'), (390, 844, 'dark', 'en')]:
        tag = '%d/%s/%s' % (w, theme, lang)
        db = mk_db()
        P = lambda tooth, sf, key, st: {'doctor_id': UID, 'patient_id': 'P1', 'tooth_num': str(tooth), 'surface': sf, 'treatment_key': key, 'status': st, 'provider_id': None, 'review_at': None, 'dx_key': None, 'unit_id': None}
        db.t['teeth_status'] += [P(75, 'WHOLE', PTM, 'completed'), P(74, 'WHOLE', PTM, 'planned'), P(65, 'WHOLE', PTM, 'completed'), P(65, 'R1R2R3', PCT, 'planned')]
        ctx, p, errs = open_card(b, db, w, h, theme, lang)
        p.evaluate("document.querySelector('#dentSeg button[data-dent=\"primary\"]').click()"); p.wait_for_timeout(700)
        g = p.evaluate("""(function(){
          function cell(t){ return document.querySelector('[data-tooth-cell="'+t+'"]'); }
          function info(t){ var c=cell(t); if(!c) return null; var sv=c.querySelector('svg.tooth-shape'), q=c.querySelector('path.tx-pulpotomy'), l=c.querySelector('path.tx-pulpotomy-line');
            var ring=Array.from(c.querySelectorAll('path')).filter(function(x){return x.getAttribute('fill')==='none' && x.getAttribute('stroke')==='#f472b6' && !x.getAttribute('class');}).length;
            var r=null; if(q){ var a=sv.getBoundingClientRect(), bq=q.getBoundingClientRect(); r = bq.left>=a.left-0.5 && bq.right<=a.right+0.5 && bq.top>=a.top-0.5 && bq.bottom<=a.bottom+0.5 && bq.height>6 && bq.width>6; }
            return {q:!!q, fill:q?q.getAttribute('fill'):null, line:!!l, ring:ring, inside:r, pulp:!!c.querySelector('path.tx-pulp'), tip:(c.querySelector('.tooth-tip')||{}).textContent||''}; }
          var o=document.querySelector('[data-occ-cell="75"]'), occ = o ? Array.from(o.querySelectorAll('path')).filter(function(x){return x.getAttribute('stroke')==='#f472b6';}).length : -1;
          var c75=cell(75), q=c75&&c75.querySelector('path.tx-pulpotomy'), hit=null;
          if (q) { c75.scrollIntoView({block:'center',inline:'center'}); var bq=q.getBoundingClientRect(), e=document.elementFromPoint(bq.left+bq.width/2, bq.top+bq.height*0.6); hit = e ? (e.getAttribute('class')||e.tagName) : null; }
          return {t75:info(75), t74:info(74), t65:info(65), occ:occ, hit:hit};
        })()""")
        t75, t74, t65 = g['t75'], g['t74'], g['t65']
        ok(tag + ': «بتر لب» يُرسم حجرةً داخل سنّه بلا حلقة', t75 and t75['q'] and t75['inside'] is True and t75['ring'] == 0 and t75['fill'] == '#f472b6', g)
        ok(tag + ': المخطّط مهشّرٌ بإطارٍ واحد', t74 and t74['q'] and str(t74['fill']).startswith('url(#ptg74') and t74['line'], t74)
        ok(tag + ': الاستئصالُ على كل الجذور يغلب الرسم', t65 and not t65['q'] and t65['pulp'] and t65['ring'] == 0, t65)
        ok(tag + ': لا شيء إطباقياً', g['occ'] == 0, g['occ'])
        ok(tag + ': الحجرةُ لا تلتقط النقر', g['hit'] is not None and 'crown-surface' in g['hit'], g['hit'])
        lbl = 'Pulp chamber' if lang == 'en' else 'حجرة اللب'
        ok(tag + ': التلميح «%s»' % lbl, t75 and (lbl + ':') in t75['tip'] and lbl in t65['tip'], (t75 or {}).get('tip'))
        ok(tag + ': صفرُ خطأ JS', not errs, errs)
        ctx.close()
    # صفحة العلاجات: البلاطة · الحماية · القفل · النسخةُ حرّة
    db = mk_db(); ctx = ctx_for(b, db); p = ctx.new_page(); p.set_default_timeout(15000); errs = []
    p.on('pageerror', lambda e: errs.append(str(e)[:300]))
    p.goto(BASE + 'treatments.html'); p.wait_for_selector('#treatGrid > div', timeout=20000); p.wait_for_timeout(700)
    st = p.evaluate("(function(){var f=treatments.find(function(t){return t.treatment_key==='pedo-pulpotomy';}); return {prot:isProtectedTreatment(f), ui:uiTargetOf(f), m:window.__m235T, tile:document.querySelector('.target-opt[data-m235]').style.display};})()")
    ok('«بتر لب» محمي ببلاطته الظاهرة', st['prot'] is True and st['ui'] == 'pulpotomy' and st['m'] is True and st['tile'] == '', st)
    p.evaluate("(function(){var f=treatments.find(function(t){return t.treatment_key==='pedo-pulpotomy';}); editTreatment(f.id);})()"); p.wait_for_timeout(700)
    lock = p.evaluate("({pe: document.getElementById('targetPartPicker').style.pointerEvents, sel: (document.querySelector('.target-opt.selected')||{getAttribute:function(){return null;}}).getAttribute('data-target')})")
    ok('تعديله: «يطبَّق على» مقفولٌ على بلاطته', lock['pe'] == 'none' and lock['sel'] == 'pulpotomy', lock)
    p.fill('#tPrice', '90000'); p.evaluate("pickTarget('crown')"); p.evaluate("saveTreatment()"); p.wait_for_timeout(900)
    fr = next(r for r in db.t['treatments'] if r['treatment_key'] == 'pedo-pulpotomy')
    ok('الحفظُ يُبقي الوسم رغم العبث بالبلاطة', fr['target_part'] == 'whole' and fr.get('pulpotomy') is True, {k: fr.get(k) for k in ('target_part', 'pulpotomy')})
    p.evaluate("loadTreatments()"); p.wait_for_timeout(700)
    p.evaluate("(function(){var f=treatments.find(function(t){return t.treatment_key==='pedo-pulpotomy';}); duplicateTreatment(f.id);})()"); p.wait_for_timeout(500)
    p.fill('#tName', 'بتر لب MTA'); p.evaluate("saveTreatment()"); p.wait_for_timeout(900)
    cp = [r for r in db.t['treatments'] if r['name'] == 'بتر لب MTA']
    ok('النسخةُ تُحفظ بوسمها وتبقى حرّة', len(cp) == 1 and cp[0].get('pulpotomy') is True and str(cp[0]['treatment_key']).startswith('custom_')
       and p.evaluate("(function(){var c=treatments.find(function(t){return t.name==='بتر لب MTA';}); return c ? isProtectedTreatment(c) : null;})()") is False, cp)
    ok('صفحة العلاجات: صفرُ خطأ JS', not errs, errs)
    ctx.close()
    # قبل الهجرة: العمودُ غائب ⇒ البلاطةُ مخفية والسلوكُ القديم
    db2 = mk_db()
    for r in db2.t['treatments']: r.pop('pulpotomy', None)
    ctx = ctx_for(b, db2); p = ctx.new_page(); p.set_default_timeout(15000)
    p.goto(BASE + 'treatments.html'); p.wait_for_selector('#treatGrid > div', timeout=20000); p.wait_for_timeout(700)
    st = p.evaluate("(function(){var f=treatments.find(function(t){return t.treatment_key==='pedo-pulpotomy';}); return {prot:isProtectedTreatment(f), ui:uiTargetOf(f), m:window.__m235T, tile:document.querySelector('.target-opt[data-m235]').style.display};})()")
    ok('قبل الهجرة: «بتر لب» علاجُ «السن كاملاً» العادي والبلاطةُ مخفية', st['prot'] is False and st['ui'] == 'whole' and st['m'] is False and st['tile'] == 'none', st)
    ctx.close()

SCEN = {'single': sc_single, 'entry': sc_entry_and_complete, 'exam': sc_exam_batch, 'looks': sc_looks, 'treat': sc_treatments, 'pulpo': sc_pulpotomy}
MUTANTS = [
  ('الوتدُ يُكتب فوق صفّ القناة', 'single', 'pp-dental.js', "function postStoreSurface(key, surface){ return (isPostTreatmentKey(key) && isRootCode(surface)) ? rootToPost(surface) : surface; }", "function postStoreSurface(key, surface){ return surface; }"),
  ('الوتدُ يبدأ على كل الجذور', 'single', 'pp-dental.js', "    currentSurface = _prS; currentRootParts = []; window.__postPick = true;", "    currentRootParts = []; window.__postPick = true;"),
  ('زرُّ الإزالة يختفي', 'single', 'pp-dental.js', "    _special = _pBtns + _special;", "    _special = _special;"),
  ('«سليم» ينظّف السن كله', 'single', 'pp-dental.js', "  if (_clkPost) { await _removePost_inner(currentTooth, _clkPost); return; }", "  if (false) { await _removePost_inner(currentTooth, _clkPost); return; }"),
  ('مدخلُ رقم السن يبدأ بالجذر الأول', 'entry', 'pp-dental.js', "  return c === 3 ? 'R3' : (c === 2 ? 'R2' : 'R1');", "  return 'R1';"),
  ('جلسةُ الوتد على سطح الجذر', 'entry', 'pp-dental.js', "  var dbSurface = _stSf;", "  var dbSurface = currentSurface;"),
  ('ختمُ الفحص يدوس القناة', 'exam', 'pp-modules.js', "    s = rootToPost(_epR);", "    s = _epR;"),
  ('الدفعةُ تكتب على سطح الجذر', 'exam', 'pp-dental.js', "    if (isPostTreatmentKey(pendingToothStatus)) _bSel = _bSel.map(", "    if (false) _bSel = _bSel.map("),
  ('الوتدُ لا يُرسم', 'looks', 'pp-dental.js', "    var _pRow = postRowForRoot(sm, anat.roots[_pi].key);\n    if (!_pRow) continue;", "    var _pRow = null;\n    if (!_pRow) continue;"),
  ('الدليلُ بنقطة', 'looks', 'pp-dental.js', "    html += (t.root_post === 'fiber' || t.root_post === 'screw')   /* v831: الوتدُ بشكله لا بنقطة */", "    html += (false)   /* v831: الوتدُ بشكله لا بنقطة */"),
  ('حجرةُ اللب لا تُرسم', 'looks', 'pp-dental.js', "  if (!_pcd) _pulpOwn = null;", "  _pulpOwn = null;"),
  ('حجرةُ اللب تلتقط النقر', 'looks', 'pp-dental.js', "'\"' + fillAt + ' pointer-events=\"none\"></path>';", "'\"' + fillAt + '></path>';"),
  ('جذرٌ واحد يأخذ حجرة', 'looks', 'pp-dental.js', "  for (i = 0; i < per.length; i++) if (!per[i] || !per[i].key) return null;\n  var same = true;", "  per = per.filter(function(x){ return x && x.key; }); if (!per.length) return null;\n  var same = true;"),
  ('بتر اللب حلقةٌ لا حجرة', 'pulpo', 'pp-dental.js', "  if (hasWhole && !wholePulp) {   /* v837: بتر اللب حجرةٌ لا حلقة */", "  if (hasWhole) {   /* v837: بتر اللب حجرةٌ لا حلقة */"),
  ('بلاطةُ بتر اللب لا تُختار', 'pulpo', 'treatments.html', "  if (tp === 'whole' && t && t.pulpotomy === true) return 'pulpotomy';", ""),
  ('زرُّ الإزالة عربيٌّ بالواجهة الإنجليزية', 'looks-en', 'i18n-en.js', "    [/^🔩 إزالة «(.+)» — (.+)$/, function (m, n, a) { return '🔩 Remove «' + n + '» — ' + roots(a); }],", ""),
  ('وتدُ الكتالوج يُحذف', 'treat', 'treatments.html', "  if (isRootPostDefault(t)) return true;", "  if (false) return true;"),
  ('الحفظُ يُسقط الوسم', 'treat', 'treatments.html', "      if (window.__m233T) updatePayload.root_post = _savedDb.root_post || null;", ""),
  ('النسخةُ تفقد شكلها', 'treat', 'treatments.html', "      if (window.__m233T) insertPayload.root_post = dbTargetOf(pickedTarget).root_post || null;", ""),
]
def run(name, b):
    if name == 'looks-en': return sc_looks(b, [('desk', 'light', 'en')])
    if name == 'looks' and SELF: return sc_looks(b, [('desk', 'light', 'ar')])
    return SCEN[name](b)
def launch(pw):
    try: return pw.chromium.launch()
    except Exception:
        return pw.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])   # آلةٌ بلا متصفح Playwright المنزَّل

with sync_playwright() as pw:
    b = launch(pw)
    only = [a for a in sys.argv[1:] if a in SCEN or a == 'looks-en']
    if not SELF:
        for name in (only or list(SCEN)):
            try: run(name, b)
            except Exception as e: ok(name + ': السيناريو أكمل بلا استثناء', False, repr(e)[:300])
        b.close()
        for f in FAILS: print('FAIL', f)
        print(('✅' if not FAILS else '❌') + ' مثبت وتد الجذر على الصفحات الحقيقية: ' + str(N[0] - len(FAILS)) + '/' + str(N[0]))
        sys.exit(0 if not FAILS else 1)
    if only: MUTANTS = [m for m in MUTANTS if m[1] in only]
    dead = [t for t, sc, f, a, r in MUTANTS if open(os.path.join(ROOT, f), encoding='utf-8').read().count(a) != 1]
    if dead:
        for t in dead: print('  ✗ طفرةٌ بلا مرساةٍ فريدة:', t)
        print('❌ مثبت وتد الجذر على الصفحات الحقيقية: %d طفرة بلا مرساة' % len(dead)); sys.exit(1)
    bit = 0; T0 = time.time()
    for title, scen, fname, a, r in MUTANTS:
        MUT.clear(); MUT[fname] = (a, r); FAILS.clear(); N[0] = 0
        try: run(scen, b)
        except Exception as e: FAILS.append('exception ' + repr(e)[:120])
        while CTXS:
            try: CTXS.pop().close()
            except Exception: pass
        if FAILS: bit += 1
        else: print('  ✗ طفرةٌ لم تعضّ:', title)
        if '--times' in sys.argv: print('   %5.1fs  %s  ← %s' % (time.time() - T0, title, (FAILS or [''])[0][:70]))
        T0 = time.time()
    b.close()
    print(('✅' if bit == len(MUTANTS) else '❌') + ' مثبت وتد الجذر على الصفحات الحقيقية: %d/%d طفرات تعضّ' % (bit, len(MUTANTS)))
    sys.exit(0 if bit == len(MUTANTS) else 1)
