#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""M257 — بطاقةُ «دوام العيادة» بالإعدادات على الصفحة الحقيقية بمتصفحٍ حقيقي (خادمُ الذاكرة من e2e/backend.py).
حاسوب وهاتف: النموذجُ القديم يملأ الأيام · فترةٌ ثانية · يومٌ أقصر · رفضُ النهاية قبل البداية وتداخل الفترتين باسم اليوم ·
الحفظُ يكتب الخريطة وحدها · «تطبيق ساعات أول يوم» · بطاقةُ الحجز بلا أيامٍ ولا ساعات ونافذةُ حجز المريض ·
إعادةُ التحميل من الخريطة بالداكن والإنجليزية بلا حرفٍ عربي · خطةٌ بلا حجز: البطاقةُ تعمل وبطاقةُ الحجز مقفلة.
--self-test: طفراتٌ على الملف المخدوم يجب أن تُسقط توكيداً."""
import sys, os, json
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, '..', 'e2e')); sys.path.insert(0, os.path.join(HERE, '..'))
try:
    from playwright.sync_api import sync_playwright
except ImportError:
    print('⏭️  playwright غير مثبت — تخطّي مثبت بطاقة دوام العيادة'); sys.exit(0)
from backend import *
SELF = '--self-test' in sys.argv
PORT = 8874 + (1 if SELF else 0); serve(PORT); BASE = 'http://127.0.0.1:%d/' % PORT
MUT = {}
res = []
def ok(t, c, info=''): res.append((bool(c), t, str(info)[:300]))
def mkdb(extra=None):
    db = base_db(); db.t['clinic_settings'][0].update({'work_hours': None, 'booking_from': None, 'booking_to': None, 'booking_enabled': True, 'booking_max_days_ahead': 30})
    if extra: db.t['clinic_settings'][0].update(extra)
    return db
def openp(b, db, w, h, theme='light', lang='ar'):
    ctx = context(b, db, w, h, theme, lang)
    def serve_mut(rt):
        name = rt.request.url.split('?')[0].split('/')[-1]
        if name in MUT:
            s = open(os.path.join(ROOT, name), encoding='utf-8').read(); a, r = MUT[name]
            if a not in s: raise RuntimeError('طفرةٌ بلا مرساة: ' + name)
            return rt.fulfill(status=200, content_type='text/html; charset=utf-8' if name.endswith('.html') else 'application/javascript; charset=utf-8', body=s.replace(a, r))
        return rt.fallback()
    ctx.route('http://127.0.0.1:%d/**' % PORT, serve_mut)
    p = ctx.new_page(); p.set_default_timeout(15000); errs = []
    p.on('pageerror', lambda e: errs.append(str(e)[:200]));     p.goto(BASE + 'settings.html#clinicHoursSection', wait_until='domcontentloaded')
    p.wait_for_function("document.getElementById('chOn6') && document.getElementById('chOn6').checked", timeout=30000)
    p.evaluate("(function(){window.__toasts=[];var o=window.showToast;window.showToast=function(m){window.__toasts.push(String(m));return o&&o.apply(this,arguments);};})()")
    return ctx, p, errs
def scenario(b):
    for (w, h) in [(1366, 768), (390, 844)]:
        T = '[%d]' % w
        db = mkdb(); ctx, p, errs = openp(b, db, w, h)
        st = p.evaluate("({sec: getComputedStyle(document.getElementById('clinicHoursSection')).display, view: !!document.getElementById('clinicHoursSection').closest('.stg-view.on'), fri: document.getElementById('chOn5').checked, s: document.getElementById('chS6a').value, e: document.getElementById('chE6a').value, offFri: !document.getElementById('chOff5').hidden, opts: document.getElementById('chS6a').options.length, rtl: document.getElementById('chS6a').getBoundingClientRect().left > document.getElementById('chE6a').getBoundingClientRect().left, addSat: !document.getElementById('chAdd6').hidden, ovf: document.documentElement.scrollWidth > innerWidth + 1})")
        ok(T + ' legacy hours fill every working day; Friday shows «عطلة»; deep link opens the clinic tab', st['view'] and not st['fri'] and st['s'] == '09:00' and st['e'] == '17:00' and st['opts'] == 97 and st['rtl'] and st['offFri'] and st['addSat'] and not st['ovf'], st)
        inside = p.evaluate("[].every.call(document.querySelectorAll('#clinicHoursSection input[type=time], #clinicHoursSection button, #clinicHoursSection .ch-day'), function(x){ if(!x.offsetParent) return true; var r=x.getBoundingClientRect(), c=document.getElementById('clinicHoursSection').getBoundingClientRect(); return r.left>=c.left-1 && r.right<=c.right+1; })")
        ok(T + ' every control stays inside the card', inside)
        p.locator('#clinicHoursSection').scroll_into_view_if_needed()
        # Saturday: two periods
        p.locator('#chAdd6').click(); p.select_option('#chE6a', '13:00'); p.select_option('#chS6b', '16:00'); p.select_option('#chE6b', '20:00')
        # Thursday short, Friday on with bad range first
        p.select_option('#chE4a', '14:00')
        p.locator('label.ch-day:has(#chOn5)').click()
        ok(T + ' turning a day on gives it default hours', p.evaluate("document.getElementById('chS5a').value + '-' + document.getElementById('chE5a').value + '|' + document.getElementById('chOff5').hidden") == '10:00-18:00|true')
        p.select_option('#chS5a', '18:00'); p.select_option('#chE5a', '10:00'); p.locator('#btnSaveHours').click(); p.wait_for_timeout(300)
        ok(T + ' end before start is refused with the day named, nothing written', any('الجمعة' in t for t in p.evaluate('window.__toasts')) and db.rows('clinic_settings')[0].get('work_hours') is None, p.evaluate('window.__toasts'))
        p.locator('label.ch-day:has(#chOn5)').click()
        p.select_option('#chS6b', '12:00'); p.locator('#btnSaveHours').click(); p.wait_for_timeout(300)
        ok(T + ' overlapping second period refused', any('الفترة الثانية يجب أن تبدأ' in t for t in p.evaluate('window.__toasts')) and db.rows('clinic_settings')[0].get('work_hours') is None)
        p.select_option('#chS6b', '16:00'); p.locator('#btnSaveHours').click()
        p.wait_for_function("window.__toasts.some(function(t){return t.indexOf('حُفظ دوام العيادة')>-1})", timeout=8000)
        wh = db.rows('clinic_settings')[0].get('work_hours')
        ok(T + ' save writes the map: Saturday two periods, Thursday short, Friday absent', wh and wh.get('6') == [['09:00', '13:00'], ['16:00', '20:00']] and wh.get('4') == [['09:00', '14:00']] and '5' not in wh and len(wh) == 6, wh)
        ok(T + ' local settings copy carries the envelope', p.evaluate("CLINIC_SETTINGS_WA.booking_work_start + '|' + CLINIC_SETTINGS_WA.booking_work_end + '|' + CLINIC_SETTINGS_WA.booking_work_days") == '09:00|20:00|0,1,2,3,4,6')
        wr = [x for x in db.writes if 'clinic_settings' in json.dumps(x, ensure_ascii=False)]
        ok(T + ' the save sends the map only (no legacy columns)', wr and all(('booking_work_start' not in json.dumps(x)) for x in wr[-1:]), wr[-1:] )
        # copy first day
        p.locator('[onclick="chCopyFirst()"]').click(); p.wait_for_timeout(150)
        ok(T + ' «apply first day» copies both periods to the enabled days only', p.evaluate("document.getElementById('chE4a').value + document.getElementById('chS4b').value + '|' + document.getElementById('chOn5').checked") == '13:0016:00|false')
        # booking card
        bk = p.evaluate("({days: !!document.getElementById('bkDay0'), win: document.getElementById('bkWinRow').hidden, note: !!document.querySelector('#bookingSection .bk-hours-note')})")
        ok(T + ' booking card: no day/hour fields, follows the hours card, window hidden until switched on', (not bk['days']) and bk['win'] and bk['note'], bk)
        p.locator('#bkWinOn').check(); p.select_option('#bkFrom', '21:00'); p.locator('#btnSaveBooking').click(); p.wait_for_timeout(300)
        ok(T + ' a window outside the working hours is refused', any('خارج دوام العيادة' in t for t in p.evaluate('window.__toasts')) and not db.rows('clinic_settings')[0].get('booking_from'), p.evaluate('window.__toasts'))
        p.select_option('#bkFrom', '10:00'); p.select_option('#bkTo', '18:00'); p.locator('#btnSaveBooking').click()
        p.wait_for_function("window.__toasts.some(function(t){return t.indexOf('حُفظت إعدادات الحجز')>-1})", timeout=8000)
        r = db.rows('clinic_settings')[0]
        ok(T + ' booking save writes the window and leaves hours/legacy alone', r.get('booking_from') == '10:00' and r.get('booking_to') == '18:00' and r.get('work_hours', {}).get('6') and r.get('booking_work_start') == '09:00', {k: r.get(k) for k in ('booking_from', 'booking_to', 'booking_work_start')})
        ok(T + ' no page errors', not errs, errs)
        ctx.close()
        # reload from stored map, dark + english
        db2 = mkdb({'work_hours': {'6': [['09:00', '13:00'], ['16:00', '20:00']], '0': [['10:00', '15:00']]}, 'booking_work_days': '0,6', 'booking_work_start': '09:00', 'booking_work_end': '20:00'})
        ctx, p, errs = openp(b, db2, w, h, 'dark', 'en')
        p.wait_for_timeout(600)
        st = p.evaluate("({two: !document.getElementById('chP6').hidden, s2: document.getElementById('chS6b').value, mon: document.getElementById('chOn1').checked, title: document.querySelector('#clinicHoursSection .section-title').textContent, off: document.getElementById('chOff1').textContent, add: document.getElementById('chAdd0').textContent, ovf: document.documentElement.scrollWidth > innerWidth + 1, ar: (document.getElementById('clinicHoursSection').innerText.match(/[\\u0600-\\u06FF]+/g)||[]).join(' ')})")
        ok(T + ' stored map loads (second period shown, other days off), English has no Arabic left', st['two'] and st['s2'] == '16:00' and not st['mon'] and 'Clinic working hours' in st['title'] and st['off'] == 'Day off' and not st['ar'] and not st['ovf'], st)
        p.locator('#clinicHoursSection').scroll_into_view_if_needed()
        ok(T + ' dark/en no page errors', not errs, errs)
        ctx.close()
    # M259: dated rules — a range with two periods and chosen weekdays, then a one-day rule, then delete
    import datetime
    D1 = (datetime.date.today() + datetime.timedelta(days=20)).isoformat(); D2 = (datetime.date.today() + datetime.timedelta(days=49)).isoformat()
    D3 = (datetime.date.today() + datetime.timedelta(days=5)).isoformat(); PAST = (datetime.date.today() - datetime.timedelta(days=3)).isoformat()
    for (w, h, th, lg) in [(1366, 768, 'light', 'ar'), (390, 844, 'dark', 'en')]:
        T = 'rules[%d]' % w
        db = mkdb({'hours_rules': None}); ctx, p, errs = openp(b, db, w, h, th, lg)
        p.locator('#chRuleAddBtn').scroll_into_view_if_needed(); p.locator('#chRuleAddBtn').click()
        ok(T + ' the form opens with the weekly working days pre-ticked, weekday chips hidden until a range is entered', p.evaluate("!document.getElementById('chRuleForm').hidden && document.getElementById('chRD6').checked && !document.getElementById('chRD5').checked && document.getElementById('chRDaysWrap').hidden"))
        p.fill('#chRFrom', PAST); p.locator('#btnSaveRule').click(); p.wait_for_timeout(250)
        ok(T + ' a period already over is refused', not db.rows('clinic_settings')[0].get('hours_rules') and len(p.evaluate('window.__toasts')) == 1, p.evaluate('window.__toasts'))
        p.fill('#chRTitle', '<b>رمضان</b>'); p.fill('#chRFrom', D1); p.fill('#chRTo', D2); p.dispatch_event('#chRTo', 'change')
        ok(T + ' a range shows the weekday chips', p.evaluate("!document.getElementById('chRDaysWrap').hidden"))
        p.locator('#chRAdd').click(); p.select_option('#chRS2', '20:00'); p.select_option('#chRE2', '23:00')
        p.locator('label.bk-day:has(#chRD1)').click()   # Monday off within the period
        inside = p.evaluate("[].every.call(document.querySelectorAll('#chRuleForm input, #chRuleForm button, #chRuleForm .bk-day'), function(x){ if(!x.offsetParent) return true; var r=x.getBoundingClientRect(), c=document.getElementById('chRuleForm').getBoundingClientRect(); return r.left>=c.left-1 && r.right<=c.right+1; }) && document.documentElement.scrollWidth <= innerWidth + 1")
        ok(T + ' every control of the form stays inside it', inside)
        p.locator('#btnSaveRule').click()
        until_ok = False
        for _ in range(60):
            if db.rows('clinic_settings')[0].get('hours_rules'): until_ok = True; break
            p.wait_for_timeout(100)
        rules = db.rows('clinic_settings')[0].get('hours_rules') or []
        r0 = rules[0] if rules else {}
        ok(T + ' the range is saved: dates, both periods on the ticked weekdays only', until_ok and len(rules) == 1 and r0.get('from') == D1 and r0.get('to') == D2 and r0.get('hours', {}).get('6') == [['10:00', '15:00'], ['20:00', '23:00']] and '1' not in r0.get('hours', {}) and '5' not in r0.get('hours', {}) and len(r0.get('hours', {})) == 5, rules)
        p.wait_for_timeout(300)
        row = p.evaluate("(function(){var r=document.querySelector('#chRulesList .ch-rule'); if(!r) return null; var b=r.querySelector('.ch-rule-del').getBoundingClientRect(), c=r.getBoundingClientRect(); return {html: r.querySelector('.ch-rule-t').innerHTML, days: r.querySelectorAll('.ch-rule-days span').length, del: b.width>0 && b.left>=c.left-1 && b.right<=c.right+1 && b.bottom<=c.bottom+1, form: document.getElementById('chRuleForm').hidden, ar: lang_ar(r)}; function lang_ar(x){return (x.innerText.replace('رمضان','').match(/[\u0600-\u06FF]+/g)||[]).join(' ');}})()")
        ok(T + ' the list shows the rule (title escaped as text, 5 days, delete inside its row) and the form closes', row and '&lt;b&gt;' in row['html'] and row['days'] == 5 and row['del'] and row['form'] and (lg == 'ar' or not row['ar']), row)
        # another device adds a rule meanwhile — the next save must keep it (the list is re-read before writing)
        D4 = (datetime.date.today() + datetime.timedelta(days=200)).isoformat()
        db.rows('clinic_settings')[0]['hours_rules'] = list(db.rows('clinic_settings')[0]['hours_rules']) + [{'id': 'other-device', 'title': None, 'from': D4, 'to': D4, 'hours': {}}]
        # one-day rule on a single date
        p.locator('#chRuleAddBtn').click(); p.fill('#chRFrom', D3); p.select_option('#chRS1', '09:00'); p.select_option('#chRE1', '12:00'); p.locator('#btnSaveRule').click()
        for _ in range(60):
            if len(db.rows('clinic_settings')[0].get('hours_rules') or []) == 3: break
            p.wait_for_timeout(100)
        rules = db.rows('clinic_settings')[0].get('hours_rules') or []
        one = [x for x in rules if x.get('from') == D3]
        dow = str((datetime.date.fromisoformat(D3).weekday() + 1) % 7)
        ok(T + ' a one-day rule carries that date\'s weekday only; a rule added from another device meanwhile is kept', len(rules) == 3 and any(x.get('id') == 'other-device' for x in rules) and one and one[0].get('to') == D3 and list(one[0].get('hours', {}).keys()) == [dow] and one[0]['hours'][dow] == [['09:00', '12:00']], rules)
        p.wait_for_timeout(300)
        p.locator('#chRulesList .ch-rule-del').first.click()
        try: p.wait_for_selector('.sy-dialog', timeout=6000); p.wait_for_timeout(400)
        except Exception: pass
        ok(T + ' delete asks first, nothing removed yet', p.evaluate("!!document.querySelector('.sy-dialog')") and len(db.rows('clinic_settings')[0].get('hours_rules') or []) == 3)
        p.locator('.sy-dialog .btn-sy-ok').click()
        for _ in range(60):
            if len(db.rows('clinic_settings')[0].get('hours_rules') or []) == 2: break
            p.wait_for_timeout(100)
        left = db.rows('clinic_settings')[0].get('hours_rules') or []
        ok(T + ' confirming removes that rule only (the earliest listed); the other device\'s rule survives', len(left) == 2 and sorted(x.get('from') for x in left) == [D1, D4], left)
        ok(T + ' no page errors', not errs, errs)
        ctx.close()
    # plan without booking: hours card still usable
    db = mkdb(); db.t['subscription_plans'] = [{'code': 'pro', 'entitlements': {'booking': False}}]
    ctx, p, errs = openp(b, db, 1366, 768)
    p.wait_for_timeout(800)
    st = p.evaluate("({locked: /غير متاحة في خطتك/.test(document.getElementById('bookingSection').innerText), hours: !!document.getElementById('chOn6') && !document.getElementById('btnSaveHours').disabled})")
    ok('plan without booking: the booking card is locked, the hours card still loads and can save', st['locked'] and st['hours'], st)
    ctx.close()

def run_once():
    del res[:]
    with sync_playwright() as pw:
        b = pw.chromium.launch()
        try: scenario(b)
        finally: b.close()
    return [r for r in res if not r[0]]

if not SELF:
    bad = run_once()
    for r in bad: print('FAIL', r[1], '—', r[2])
    print(('❌' if bad else '✅') + ' بطاقة دوام العيادة بمتصفحٍ حقيقي: %d/%d' % (len(res) - len(bad), len(res)))
    sys.exit(1 if bad else 0)
MUTS = [
  ('الحفظُ يتجاوز التحقّق', 'settings.html', "  if (got.error) { showToast('⚠️ ' + got.error, true); return; }\n  var btn = chEl('btnSaveHours');", "  var btn = chEl('btnSaveHours');"),
  ('اليومُ المطفأ يُحفظ', 'clinic-hours.js', "      if (!r || !r.on) continue;", "      if (!r) continue;"),
  ('الفترةُ الثانية لا تظهر عند التحميل', 'settings.html', "    chEl('chP' + d).dataset.on = (p && p[1]) ? '1' : '';\n  });\n  chSync();\n}\nfunction chRows", "    chEl('chP' + d).dataset.on = '';\n  });\n  chSync();\n}\nfunction chRows"),
  ('دوامٌ مؤقتٌ منتهٍ يُحفظ', 'settings.html', "  if (to < today) { showToast('⚠️ هذه المدّة انتهت — اختر تاريخاً قادماً', true); return; }", "  void 0;"),
  ('اسمُ الدوام المؤقت بلا تهريب', 'settings.html', "(r.title ? chEsc(r.title) :", "(r.title ? r.title :"),
  ('اليومُ الواحد يأخذ كل الأيام', 'settings.html', "on: one ? d === H.dowOf(from) : chEl('chRD' + d).checked", "on: chEl('chRD' + d).checked"),
  ('الحفظُ من نسخة الصفحة لا من القاعدة', 'settings.html', "  var fresh = await chRulesFresh();\n  if (!fresh) { btn.disabled = false; return; }\n  var list = fresh.filter(", "  var fresh = window.SyClinicHours.rulesOf(CLINIC_SETTINGS_WA);\n  var list = fresh.filter("),
  ('الحذفُ بلا سؤال', 'settings.html', "  if (!await SyDialog.confirm({ title: 'حذف الدوام المؤقت', message: 'يعود الدوام الأسبوعي لهذه الأيام. متابعة؟', danger: true })) return;", ""),
  ('نافذةُ الحجز خارج الدوام تُقبل', 'settings.html', "showToast('⚠️ ساعات حجز المرضى خارج دوام العيادة — لن يظهر أي وقت على البوابة', true); return;", "void 0;"),
]
red = 0
for name, f, a, r in MUTS:
    MUT.clear(); MUT[f] = (a, r)
    try: bad = run_once()
    except Exception as e: bad = [(False, 'exception', str(e)[:120])]
    if bad: red += 1
    else: print('MUTANT SURVIVED:', name)
MUT.clear()
print(('✅' if red == len(MUTS) else '❌') + ' بطاقة دوام العيادة بمتصفحٍ حقيقي — الطفرات: %d/%d' % (red, len(MUTS)))
sys.exit(0 if red == len(MUTS) else 1)
