#!/usr/bin/env node
/* ج2 (20/12/2026) — مثبتُ «ملف الزرع» (pp-implant-file.js): المنطقُ النقيّ بـvm على الملف الحي + شواهدُ التوصيل.
   السلوكُ على بطاقة المريض الحقيقية بمتصفحٍ حقيقي بـscripts/dom-smoke/implant-svc/run.py (سيناريو file).
   ١) ما يدخل ملفَّ الموقع: القلعُ و«حفاظ السنخ» والزراعةُ على السن · خدماتُ الموقع (implant_site) · زياراتُ المتابعة تحتها —
      لا علاجَ آخر على السن ولا جلسةَ سنٍّ آخر ولا متابعةَ علاجٍ خارج الموقع.
   ٢) المرحلة: مخطّطة · اندماج عظمي · مشكّل لثة (زيارةُ «كشف الزرعة/مشكّل لثة» منجزة) · مكتملة بتاجها (تاجٌ منجز) ·
      موجودة مسبقاً (بلا جلسة زراعة) — والتاجُ المخطّط لا يُكمل، وتاجُ زرعةٍ سابقة لا يُحسب للجديدة.
   ٣) المحطّات: القلعُ قبل الوضع · أولُ طعمٍ وعددُها (الغشاءُ ليس طعماً) · الوضع (من الجلسة المنجزة، وللموجودة مسبقاً من سجل
      الزرعة) · الكشف · التاج.
   ٤) المدّة منذ الوضع بالأيام ونصُّها · التالي: زيارةٌ مخطّطة بتاريخها أولاً، ثم بندٌ مخطّط (الزراعةُ أولاً)، ثم تلميحُ المرحلة.
   ٥) مواقعُ قيد التحضير: موقعٌ عليه خدمةٌ ولا زرعةَ على المخطط — ولا يتكرّر موقعٌ مزروع بالقسمين.
   ٦) العرضُ التاريخي: المنجزُ حتى التاريخ، والمخطّطُ المُنشأ حتى ذلك اليوم.
   ٧) التوصيل: التبويبُ واللوحةُ والوسم · الخطافاتُ الأربعة (الجلسات · المخطط · سجل الزرعة · المخبر) · لا كتابةَ من الملف ·
      الأزرارُ تنادي المعالجاتِ القائمة · التسجيلُ بسكربتات البناء والحرّاس.
   --self-test: كلُّ طفرةٍ تعضّ. */
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const ROOT = path.join(__dirname, '..');
const SELF = process.argv.includes('--self-test');
const FILES = ['pp-implant-file.js', 'patient-profile.html', 'patient-profile.css', 'pp-dental.js', 'pp-clinical.js', 'scripts/cache-bust.sh', 'scripts/check-mirrors.js', 'i18n-en.js', 'pp-followup.js'];
const LIVE = {}; FILES.forEach(f => { LIVE[f] = fs.readFileSync(path.join(ROOT, f), 'utf8'); });

function load(F) {
  const ctx = { window: {}, console: { warn() {}, log() {} }, Date, Math, parseInt, String, Object, Array, JSON, isNaN,
    document: { getElementById() { return null; } } };
  vm.createContext(ctx); vm.runInContext(F['pp-implant-file.js'], ctx);
  return ctx;
}
/* جلساتٌ بنمط الصفحة: الأحدثُ أولاً لا يُفترض — المثبتُ يمرّر ترتيباً مخلوطاً */
let seq = 0;
const S = (o) => { seq++; return Object.assign({ id: 's' + seq, type: 'علاج', tooth_num: null, parent_id: null, status: 'completed', arch: null, implant_site: null, implant_mat: null,
  date: '2026-06-01', created_at: '2026-06-01T09:00:' + String(seq % 60).padStart(2, '0') + '+00:00', provider_id: 'D1', description: '', treatment_key: null, followup_state: null }, o); };
const KIND = { implant: 'implant', extracted: 'extraction', 'socket-graft': 'socket', 'implant-bone-graft': 'graft', 'implant-membrane': 'membrane', 'sinus-lift-open': 'sinus',
  'implant-soft-graft': 'soft', 'implant-crown': 'crown', filling: 'other' /* نوعٌ لا يخصّ الزرع — الملفُّ نفسُه يستبعده */ };
const kind = (s) => KIND[s.treatment_key] || '';
const tooth = (n, key, o) => S(Object.assign({ tooth_num: String(n), treatment_key: key, type: key }, o));
const site = (n, key, o) => S(Object.assign({ implant_site: String(n), arch: n < 30 ? 'U' : 'L', treatment_key: key, type: key, description: 'موقع الزرعة ' + n }, o));
const kid = (base, step, o) => S(Object.assign({ parent_id: base.id, description: step, type: base.type, treatment_key: base.treatment_key }, o));
const T = (n, status, planned) => ({ n, status: status || 'completed', planned: !!planned });

function run(F) {
  const R = []; const ok = (c, m) => R.push([!!c, m]);
  const X = load(F), IF = F['pp-implant-file.js'], PP = F['patient-profile.html'], PD = F['pp-dental.js'];
  const build = (teeth, sessions, extra) => X.imfBuild(Object.assign({ teeth, sessions, kind, log: [], labs: [], today: '2026-12-20', hist: '' }, extra || {}));
  const one = (teeth, sessions, extra) => build(teeth, sessions, extra).implants[0];
  seq = 0;

  /* ── ١) ما يدخل الملف ── */
  const ex = tooth(36, 'extracted', { date: '2026-03-01' }), sg = tooth(36, 'socket-graft', { date: '2026-03-01', implant_mat: 'xenograft' });
  const im = tooth(36, 'implant', { date: '2026-06-10', created_at: '2026-06-10T10:00:00+00:00', followup_state: 'open' });
  const v1 = kid(im, 'فك القطب', { date: '2026-06-20' }), v2 = kid(im, 'مشكّل لثة', { date: '2026-10-01' });
  const cr = site(36, 'implant-crown', { date: '2026-11-15', created_at: '2026-11-15T10:00:00+00:00' });
  const noise = [tooth(36, 'filling', { date: '2025-01-01' }), tooth(37, 'implant', { date: '2026-06-10' }), site(46, 'implant-bone-graft', {}),
    kid(S({ id: 'other', tooth_num: '11', treatment_key: 'rct' }), 'مشكّل لثة', { date: '2026-10-02' })];
  const all = [cr, v2, noise[0], im, noise[1], sg, v1, ex, noise[2], noise[3]];
  let f = one([T(36)], all);
  ok(f.n === 36 && f.events.map(e => e.id).join() === [ex.id, sg.id, im.id, v1.id, v2.id, cr.id].join(),
    'the site file holds the extraction, the socket graft, the implant, its visits and the crown — in date order, and nothing else');
  ok(f.events.filter(e => e.kid).every(e => e.base === im.id && e.label === 'implant') && f.events[3].step === 'فك القطب' && f.events[1].mat === 'xenograft',
    'a visit carries its step and its treatment; a graft carries its type');
  const sameDay = one([T(36)], [kid(im, 'فك القطب', { date: '2026-06-10', created_at: '2026-06-10T08:00:00+00:00' }), im]);
  ok(sameDay.events.map(e => e.kid).join() === 'false,true', 'a visit on the day of its treatment is listed after it');

  /* ── ٢) المرحلة ── */
  ok(f.stage === 'restored' && f.crown.id === cr.id, 'a completed crown ⇒ restored');
  ok(one([T(36)], [im, v1]).stage === 'healing', 'placed, nothing more ⇒ osseointegration');
  ok(one([T(36)], [im, v1, v2]).stage === 'uncovered' && one([T(36)], [im, kid(im, 'كشف الزرعة', { date: '2026-09-01' })]).stage === 'uncovered', '«مشكّل لثة» or «كشف الزرعة» visit done ⇒ healing abutment');
  ok(one([T(36)], [im, kid(im, 'مشكّل لثة', { date: '2026-12-28', status: 'planned' })]).stage === 'healing', 'a planned uncovering visit does not move the stage');
  ok(one([T(36)], [im, kid(im, 'طبعة', { date: '2026-09-01' })]).stage === 'healing', 'another visit step is not an uncovering');
  const crP = site(36, 'implant-crown', { status: 'planned', date: '2026-12-01', created_at: '2026-12-01T10:00:00+00:00' });
  f = one([T(36)], [im, v2, crP]);
  ok(f.stage === 'uncovered' && f.crown.id === crP.id && f.miles.crown === '' && f.miles.crownPlanned === true, 'a planned crown does not restore; the milestone says planned');
  ok(one([T(36, 'planned', true)], [tooth(36, 'implant', { status: 'planned' })]).stage === 'planned', 'planned on the chart ⇒ planned');
  ok(one([T(36, 'existing_other')], []).stage === 'existing' && one([T(36, 'existing_current')], []).stage === 'existing', 'pre-existing with no implant session ⇒ pre-existing');
  ok(one([T(36, 'existing_other')], [site(36, 'implant-crown', { date: '2026-11-01' })]).stage === 'restored', 'a pre-existing implant we crowned ⇒ restored');
  ok(one([T(36, 'completed')], []).stage === 'healing', 'placed on the chart with no session ⇒ osseointegration (never «pre-existing»)');
  ok(one([T(36, 'referred')], []).stage === 'referred' && one([T(36, 'referred')], [im]).stage === 'healing' && one([T(36, 'referred')], []).next === null, 'referred with no implant session ⇒ referred; with one, its real stage');
  const DN = (st, planned) => Object.assign(T(36, st, planned), { denture: true });
  ok(one([DN('completed')], [im, v2]).stage === 'overdenture' && one([DN('existing_other')], []).stage === 'overdenture' && one([DN('completed')], [im]).next.text === X.IMF_HINT.overdenture
    && one([DN('planned', true)], []).stage === 'planned' && one([DN('completed')], all).stage === 'restored', 'an implant under a denture carries it (no crown awaited) — unless still planned, or crowned');
  /* زرعةٌ جديدة لا ترث تاجَ القديمة */
  const oldIm = tooth(36, 'implant', { date: '2025-01-10', created_at: '2025-01-10T10:00:00+00:00' }), oldCr = site(36, 'implant-crown', { date: '2025-06-01', created_at: '2025-06-01T10:00:00+00:00' });
  f = one([T(36)], [oldIm, oldCr, im]);
  ok(f.stage === 'healing' && f.crown === null && f.cur.id === im.id && f.placed === '2026-06-10' && f.events.some(e => e.id === oldCr.id),
    'a new implant does not inherit the old crown (it stays in the timeline); the newest implant session is the current one');
  const twoCr = one([T(36)], [im, site(36, 'implant-crown', { status: 'planned', created_at: '2026-12-01T10:00:00+00:00', id: 'cB' }), site(36, 'implant-crown', { date: '2026-11-01', created_at: '2026-11-01T10:00:00+00:00', id: 'cA' })]);
  ok(twoCr.stage === 'restored' && twoCr.crown.id === 'cA', 'a completed crown wins over a planned one');
  ok(one([T(36)], [im, site(36, 'implant-membrane', { date: '2026-11-01' })]).stage === 'healing', 'another site service is not a crown');

  /* ── ٣) المحطّات ── */
  f = one([T(36)], all);
  ok(JSON.stringify(f.miles) === JSON.stringify({ extraction: '2026-03-01', graft: '2026-03-01', grafts: 1, placed: '2026-06-10', uncover: '2026-10-01', crown: '2026-11-15', crownPlanned: false }), 'milestones: ' + JSON.stringify(f.miles));
  const g2 = one([T(36)], [im, site(36, 'implant-bone-graft', { date: '2026-06-10' }), site(36, 'sinus-lift-open', { date: '2026-05-01' }), site(36, 'implant-membrane', { date: '2026-04-01' }),
    site(36, 'implant-bone-graft', { date: '2026-02-01', status: 'planned' })]);
  ok(g2.miles.graft === '2026-05-01' && g2.miles.grafts === 2, 'grafts: the earliest completed graft or sinus lift, counted — a membrane and a planned graft are not');
  ok(one([T(36)], [im, tooth(36, 'extracted', { date: '2026-08-01' })]).miles.extraction === '', 'an extraction after the placement is not this implant\'s extraction');
  ok(one([T(36)], [im, kid(im, 'كشف الزرعة', { date: '2026-06-01' })]).miles.uncover === '', 'an uncovering dated before the placement is ignored');
  ok(one([T(36)], [im, kid(im, 'كشف الزرعة', { date: '2026-10-05' }), kid(im, 'مشكّل لثة', { date: '2026-09-20' })]).miles.uncover === '2026-09-20', 'the earliest uncovering visit dates the milestone');
  f = one([T(14, 'existing_other')], [], { log: [{ id: 'l2', tooth_num: '14', placed_at: null }, { id: 'l1', tooth_num: '14', placed_at: '2022-05-01' }, { id: 'l0', tooth_num: '15', placed_at: '2020-01-01' }] });
  ok(f.placed === '2022-05-01' && f.log.length === 2 && f.log[0].id === 'l2', 'a pre-existing implant takes its placement date from its implant record; other teeth\'s records stay out');
  ok(one([T(36, 'planned', true)], [tooth(36, 'implant', { status: 'planned', date: '2026-12-01' })], { log: [{ id: 'l', tooth_num: '36', placed_at: '2026-01-01' }] }).placed === '', 'a planned implant session has no placement date (the record does not override it)');

  /* ── ٤) المدّة والتالي ── */
  ok(one([T(36)], [im]).days === 193 && X.imfDays('2026-12-20', '2026-12-20') === 0 && X.imfDays('', '2026-12-20') === null, 'days since placement');
  ok(one([T(36)], [tooth(36, 'implant', { date: '2026-12-25' })]).days === null && one([T(36, 'planned', true)], [tooth(36, 'implant', { status: 'planned' })]).days === null, 'no duration for a future date or a planned implant');
  ok(one([T(36, 'planned', true)], [], { log: [{ id: 'l', tooth_num: '36', placed_at: '2026-01-01' }] }).days === null, 'an implant still planned on the chart has no duration, whatever its record says');
  ok([0, 1, 2, 5, 7, 13, 14, 63, 77, 98].map(X.imfAgo).join('|') === 'اليوم|منذ يوم|منذ يومين|منذ 5 أيام|منذ أسبوع|منذ أسبوع|منذ أسبوعين|منذ 9 أسابيع|منذ 11 أسبوعاً|منذ 14 أسبوعاً' && X.imfAgo(null) === '' && X.imfAgo(-3) === '',
    'the duration wording');
  ok([0, 1, 5, 7, 63].map(X.imfAgoEn).join('|') === 'today|1 day ago|5 days ago|1 week ago|9 weeks ago', 'the English duration wording');
  const pv = kid(im, 'كشف الزرعة', { status: 'planned', date: '2026-12-27' }), pv2 = kid(im, 'طبعة', { status: 'planned', date: '2027-01-10' });
  f = one([T(36)], [im, pv2, pv, crP]);
  ok(f.next.planned && f.next.kid && f.next.text === 'كشف الزرعة' && f.next.date === '2026-12-27' && f.next.of === 'implant', 'next: the earliest planned visit, with its date and treatment');
  f = one([T(36, 'planned', true)], [site(36, 'sinus-lift-open', { status: 'planned', created_at: '2026-12-01T08:00:00+00:00' }), tooth(36, 'implant', { status: 'planned', created_at: '2026-12-01T09:00:00+00:00' })]);
  ok(f.next.planned && !f.next.kid && f.next.text === 'implant' && f.next.date === '', 'next: a planned item when no visit is planned — the implant first, no date');
  ok(one([T(36)], [im]).next.text === X.IMF_HINT.healing && !one([T(36)], [im]).next.planned && one([T(36)], [im, v2]).next.text === X.IMF_HINT.uncovered
    && one([T(36)], all).next.text === X.IMF_HINT.restored && one([T(36, 'existing_other')], []).next === null, 'next: the stage hint when nothing is planned; none for a pre-existing implant');
  ok(one([T(36)], [im]).fuBase === im.id && one([T(36, 'planned', true)], [tooth(36, 'implant', { status: 'planned' })]).fuBase === null && one([T(36, 'existing_other')], []).fuBase === null,
    'the follow-up button opens on the placed implant session only');

  /* ── ٥) مواقعُ قيد التحضير ── */
  const gr = site(16, 'implant-bone-graft', { date: '2026-12-01', implant_mat: 'allograft' });
  let m = build([T(36)], [im, gr, site(36, 'implant-membrane', {}), kid(gr, 'فك القطب', { date: '2026-12-10' }), tooth(16, 'extracted', { date: '2026-11-01' }), tooth(17, 'extracted', {})]);
  ok(m.implants.length === 1 && m.sites.length === 1 && m.sites[0].n === 16 && m.sites[0].stage === '' && m.sites[0].chart === null && m.sites[0].events.length === 3
    && m.sites[0].fuBase === gr.id && m.sites[0].next === null, 'a site with a service and no implant is «in preparation»: its extraction, service and visit — an implanted site is never listed twice');
  ok(build([], [tooth(16, 'extracted', {}), tooth(16, 'socket-graft', {})]).sites.length === 0 && !X.imfHas(build([], [])) && X.imfHas(m), 'an extraction or a socket graft alone opens no file');
  ok(build([], [kid(gr, 'فك القطب', {}), S({ parent_id: 'gone', implant_site: '16', arch: 'U' })]).sites.length === 0 && build([], [S({ implant_site: '99', arch: 'L' }), S({ implant_site: '36', tooth_num: '36' })]).sites.length === 0, 'a visit alone, a bad site number or a tooth session open no site');
  m = build([T(46), T(14), T(36), T(36), T(99)], []);
  ok(m.implants.map(x => x.n).join() === '14,36,46', 'implants are listed by tooth number, once each, permanent teeth only');

  /* ── ٦) العرضُ التاريخي ── */
  f = one([T(36)], all, { hist: '2026-07-01' });
  ok(f.events.map(e => e.id).join() === [ex.id, sg.id, im.id, v1.id].join() && f.stage === 'healing' && f.miles.crown === '', 'history: completed sessions up to the view date only');
  f = one([T(36)], [im, site(36, 'implant-crown', { status: 'planned', date: '2026-06-15', created_at: '2026-08-01T10:00:00+00:00' })], { hist: '2026-07-01' });
  ok(f.crown === null, 'history: a planned item counts from the day it was created');
  ok(build([], [gr], { hist: '2026-11-01' }).sites.length === 0, 'history: a site prepared after the view date is not listed');

  /* ── ٧) التوصيل ── */
  ok(/<button class="tab" id="tabBtnImplant" data-en="Implants" onclick="switchTab\('implfile',this\); imfOpenTab\(\);" style="display:none;"/.test(PP)
    && /<div class="panel" id="tab-implfile">[\s\S]{0,400}<div id="imfBody" class="imf-body"><\/div>/.test(PP), 'the tab is hidden by default and has its panel');
  ok(/<script src="pp-implant-svc\.js\?v=[^"]+"><\/script>\s*<script src="pp-implant-file\.js\?v=[^"]+"><\/script>/.test(PP), 'the module loads after the site-services module');
  ok((PP.match(/if \(typeof imfRefresh === 'function'\) imfRefresh\(\);/g) || []).length === 2 && /examSyncCount\(\);\s*if \(typeof imfRefresh === 'function'\) imfRefresh\(\);[^\n]*\n\}/.test(PD)
    && /var rows = implantLogCache \|\| \[\];\s*if \(typeof imfRefresh === 'function'\) imfRefresh\(\);/.test(PD) && /function renderLabOrders\(\) \{\s*if \(typeof imfRefresh === 'function'\) imfRefresh\(\);/.test(F['pp-clinical.js']),
    'the file follows the sessions table (both exits), the chart, the implant record and the lab orders');
  ok(/<span id="implantsCardOpen" style="display:none;"><button type="button" class="sy-act" onclick="switchTab\('implfile'\); imfOpenTab\(\);"/.test(PP), 'the old «الزرعات» card links to the tab (hidden by default)');
  ok(!/\.from\(|\.rpc\(|\.insert\(|\.update\(|\.delete\(|\.upsert\(/.test(IF), 'no database call in the module: it reads what the page already loaded');
  ok(/onclick="fuOpen\(/.test(IF) && /data-sub-write onclick="isvFromTooth\(/.test(IF) && /data-sub-write onclick="openImplantLog\(/.test(IF) && /onclick="openToothModal\(/.test(IF)
    && /function imfActionsHtml\(f\) \{\s*if \(window\.__historyMode\) return '';/.test(IF), 'the buttons call the existing handlers; none in the historical view');
  ok(/btn\.style\.display = has \? '' : 'none';/.test(IF) && /if \(!has && typeof switchTabByName === 'function'\) \{ switchTabByName\('file'\); return; \}/.test(IF), 'the tab shows only when there is a file, and leaves it when the last one goes');
  ok(/pp-implant-svc\.js · pp-implant-file\.js · /.test(F['scripts/cache-bust.sh']) && (F['scripts/cache-bust.sh'].match(/pp-implant-file\\\.js\|/g) || []).length === 2
    && /'pp-implant-file\.js'/.test(F['scripts/check-mirrors.js']), 'the module is registered with cache-bust and the mirrors guard');
  ok(/\.imf-grid\{columns:2;/.test(F['patient-profile.css']) && /\.imf-grid\{columns:1;\}/.test(F['patient-profile.css']), 'two columns on a desktop, one on a phone');
  ok(/implantology: \[[^\]]*'كشف الزرعة', 'مشكّل لثة'/.test(F['pp-followup.js']) && X.IMF_UNCOVER.test('كشف الزرعة') && X.IMF_UNCOVER.test('مشكّل لثة') && !X.IMF_UNCOVER.test('تركيب التاج'),
    'the uncovering steps are the ones the follow-up window offers');
  const ctx = { window: {} }; vm.createContext(ctx); vm.runInContext(F['i18n-en.js'], ctx);
  const D = ctx.window.SyI18nDict;
  ok(['🦴 ملف الزرع', 'الزرعات', 'مواقع قيد التحضير', 'بيانات الزرعة:', 'غير مسجّلة بعد', 'التالي بالخطة:', 'الخطوة التالية:', '🔁 زيارة متابعة', '➕ خدمة على الموقع', '🦷 فتح السن', '🧪 طلب مخبر']
    .concat(Object.keys(X.IMF_HINT).map(k => X.IMF_HINT[k]).filter(Boolean)).every(k => typeof D[k] === 'string' && !/[\u0600-\u06FF]/.test(D[k]))
    && D['زيارة متابعة'] === undefined && (IF.match(/title === IMF_VISIT \? ' data-en="Follow-up visit"'|x\.text === IMF_VISIT \? ' data-en="Follow-up visit"'/g) || []).length === 2
    && Object.keys(X.IMF_STAGE).every(k => /^[A-Za-z -]+$/.test(X.IMF_STAGE[k].en)) && X.IMF_MILESTONES.every(d => /^[A-Za-z]+$/.test(d[2])), 'every label has its English (a step-less visit by data-en: no general «زيارة متابعة» key, which would half-translate other lines)');
  return R;
}

const R = run(LIVE), bad = R.filter(r => !r[0]);
bad.forEach(r => console.log('FAIL ' + r[1]));
if (!SELF) { console.log((bad.length ? '❌' : '✅') + ' prove-implant-file: ' + (R.length - bad.length) + '/' + R.length); process.exit(bad.length ? 1 : 0); }

const rep = (f, a, b) => (F) => { if (!F[f].includes(a)) throw new Error('anchor missing in ' + f + ': ' + a.slice(0, 60)); const o = Object.assign({}, F); o[f] = F[f].replace(a, b); return o; };
const P = 'pp-implant-file.js';
const MUT = [
  ['any treatment on the tooth enters the file', rep(P, "if (k !== 'implant' && k !== 'extraction' && k !== 'socket') k = '';", '')],
  ['another tooth\'s sessions enter the file', rep(P, "else if (String(s.tooth_num || '') === tn) {", 'else if (s.tooth_num) {')],
  ['another site\'s services enter the file', rep(P, "if (imfSite(s) === n) k = kindOf(s) || 'other';", "if (imfSite(s)) k = kindOf(s) || 'other';")],
  ['visits of other treatments enter the file', rep(P, 'if (!s || !s.parent_id || !byId[s.parent_id] || !imfSeen(s, hist)) return;', 'if (!s || !s.parent_id || !imfSeen(s, hist)) return; var b0 = byId[s.parent_id] || bases[0]; if (!b0) return; byId[s.parent_id] = b0;')],
  ['a visit sorts before its treatment', rep(P, 'if (a.kid !== b.kid) return a.kid ? 1 : -1;', '')],
  ['the timeline ignores dates', rep(P, "if (a.date !== b.date) return a.date < b.date ? -1 : 1;", '')],
  ['a planned crown restores', rep(P, "else if (crown && crown.status === 'completed') stage = 'restored';", "else if (crown) stage = 'restored';")],
  ['a planned visit uncovers', rep(P, "if (k.status !== 'completed' || !IMF_UNCOVER.test(k.step) || !k.date) return;", "if (!IMF_UNCOVER.test(k.step) || !k.date) return;")],
  ['any visit uncovers', rep(P, "if (k.status !== 'completed' || !IMF_UNCOVER.test(k.step) || !k.date) return;", "if (k.status !== 'completed' || !k.date) return;")],
  ['«تركيب التاج» uncovers', rep(P, 'var IMF_UNCOVER = /كشف الزرعة|مشكّل لثة/;', 'var IMF_UNCOVER = /كشف الزرعة|مشكّل لثة|تركيب/;')],
  ['the chart plan is ignored', rep(P, "if (chart.planned) stage = 'planned';\n    else if (crown", "if (false) stage = 'planned';\n    else if (crown")],
  ['every implant without a session is pre-existing', rep(P, "else if (!cur && (chart.status === 'existing_current' || chart.status === 'existing_other')) stage = 'existing';", "else if (!cur) stage = 'existing';")],
  ['a denture is ignored', rep(P, "else if (chart.denture) stage = 'overdenture';\n", '')],
  ['a planned implant carries a denture', rep(P, "if (chart.planned) stage = 'planned';\n    else if (crown", "if (chart.denture) stage = 'overdenture';\n    else if (chart.planned) stage = 'planned';\n    else if (crown")],
  ['a referred implant with a session stays referred', rep(P, "else if (!cur && chart.status === 'referred') stage = 'referred';", "else if (chart.status === 'referred') stage = 'referred';")],
  ['a referred implant is osseointegrating', rep(P, "    else if (!cur && chart.status === 'referred') stage = 'referred';\n", '')],
  ['a pre-existing implant never restores', rep(P, "else if (crown && crown.status === 'completed') stage = 'restored';\n    else if (chart.denture)", "else if (chart.denture)")],
  ['a new implant inherits the old crown', rep(P, "if (e.kind !== 'crown' || (since && e.ms && e.ms < since)) return;", "if (e.kind !== 'crown') return;")],
  ['any site service is a crown', rep(P, "if (e.kind !== 'crown' || (since && e.ms && e.ms < since)) return;", "if (e.kid || (since && e.ms && e.ms < since)) return;")],
  ['the oldest implant session is the current one', rep(P, "if (e.kind === 'implant' && (!cur || e.ms > cur.ms)) cur = e;", "if (e.kind === 'implant' && (!cur || e.ms < cur.ms)) cur = e;")],
  ['a planned crown wins over a completed one', rep(P, "if (e.status === 'completed') { if (!crown || crown.status !== 'completed' || e.ms > crown.ms) crown = e; }", "if (e.status === 'completed') { if (!crown) crown = e; }")],
  ['a planned implant is placed', rep(P, "var placed = (cur && cur.status === 'completed') ? cur.date : '';", "var placed = cur ? cur.date : '';")],
  ['the record overrides a planned session', rep(P, 'if (!placed && !cur) { for', 'if (!placed) { for')],
  ['other teeth\'s records are read', rep(P, "filter(function (r) { return r && String(r.tooth_num) === tn; });", "filter(function (r) { return !!r; });")],
  ['a membrane counts as a graft', rep(P, 'var IMF_GRAFT_KINDS = { socket: 1, graft: 1, sinus: 1 };', 'var IMF_GRAFT_KINDS = { socket: 1, graft: 1, sinus: 1, membrane: 1 };')],
  ['a planned graft counts', rep(P, "if (e.status !== 'completed' || !e.date) return;\n    if (e.kind === 'extraction'", "if (!e.date) return;\n    if (e.kind === 'extraction'")],
  ['the latest graft dates the milestone', rep(P, 'if (!graft || e.date < graft) graft = e.date;', 'if (!graft || e.date > graft) graft = e.date;')],
  ['a later extraction is this implant\'s', rep(P, "if (e.kind === 'extraction' && (!placed || e.date <= placed) && e.date > ext) ext = e.date;", "if (e.kind === 'extraction' && e.date > ext) ext = e.date;")],
  ['an uncovering before the placement counts', rep(P, 'if (placed && k.date < placed) return;\n', '')],
  ['the latest uncovering dates the milestone', rep(P, 'if (!uncover || k.date < uncover) uncover = k.date;', 'if (!uncover || k.date > uncover) uncover = k.date;')],
  ['a future placement has a duration', rep(P, 'days: (days != null && days >= 0) ? days : null,', 'days: days,')],
  ['a planned implant has a duration', rep(P, "var days = (placed && stage !== 'planned') ? imfDays(placed, env.today) : null;", 'var days = placed ? imfDays(placed, env.today) : null;')],
  ['weeks are rounded up', rep(P, 'var w = Math.floor(days / 7);\n  if (w === 1) return \'منذ أسبوع\';', 'var w = Math.ceil(days / 7);\n  if (w === 1) return \'منذ أسبوع\';')],
  ['next ignores planned visits', rep(P, "if (pk.length) next = {", "if (false) next = {")],
  ['next takes the latest planned visit', rep(P, 'return a.date < b.date ? -1 : (a.date > b.date ? 1 : a.ms - b.ms); });', 'return a.date > b.date ? -1 : (a.date < b.date ? 1 : a.ms - b.ms); });')],
  ['next ignores planned items', rep(P, 'else if (pb.length) next = {', 'else if (false) next = {')],
  ['next does not put the implant first', rep(P, "var ai = a.kind === 'implant' ? 0 : 1, bi = b.kind === 'implant' ? 0 : 1;", 'var ai = 0, bi = 0;')],
  ['no stage hint', rep(P, 'else if (stage && IMF_HINT[stage]) next = {', 'else if (false) next = {')],
  ['the follow-up button opens on a planned implant', rep(P, "fuBase: (cur && cur.status === 'completed') ? cur.id :", 'fuBase: cur ? cur.id :')],
  ['an implanted site is listed twice', rep(P, 'if (n && !seen[n] && !s.parent_id && imfSeen(s, hist)) prep[n] = 1;', 'if (n && !s.parent_id && imfSeen(s, hist)) prep[n] = 1;')],
  ['a visit alone opens a site', rep(P, 'if (n && !seen[n] && !s.parent_id && imfSeen(s, hist)) prep[n] = 1;', 'if (n && !seen[n] && imfSeen(s, hist)) prep[n] = 1;')],
  ['a tooth session is a site session', rep(P, 'function imfSite(s) { return (s && !s.tooth_num) ? imfTooth(s.implant_site) : 0; }', 'function imfSite(s) { return s ? imfTooth(s.implant_site) : 0; }')],
  ['any number is a tooth', rep(P, 'return (n >= 11 && n <= 48 && n % 10 >= 1 && n % 10 <= 8) ? n : 0; }', 'return n || 0; }')],
  ['implants are listed unsorted', rep(P, 'return { implants: implants.sort(byN), sites: sites.sort(byN) };', 'return { implants: implants, sites: sites };')],
  ['a tooth is listed twice', rep(P, 'if (!n || seen[n]) return;', 'if (!n) return;')],
  ['history shows everything', rep(P, 'return !d || d <= hist;', 'return true;')],
  ['history dates a planned item by its visit date', rep(P, "var d = imfYmd(st === 'planned' ? (s.created_at || s.date) : s.date);", 'var d = imfYmd(s.date);')],
  ['the tab is always shown', rep(P, "btn.style.display = has ? '' : 'none';", "btn.style.display = '';")],
  ['the buttons stay in the historical view', rep(P, "  if (window.__historyMode) return '';\n  var h = '<div class=\"sy-acts imf-acts\">';", "  var h = '<div class=\"sy-acts imf-acts\">';")],
  ['the service button shows in read-only mode', rep(P, 'data-sub-write onclick="isvFromTooth(', 'onclick="isvFromTooth(')],
  ['the file does not follow the chart', rep('pp-dental.js', "  if (typeof imfRefresh === 'function') imfRefresh();   /* ج2: ملفُّ الزرع يتبع المخطط", "  /* ج2: ملفُّ الزرع يتبع المخطط")],
  ['the file does not follow the implant record', rep('pp-dental.js', "  if (typeof imfRefresh === 'function') imfRefresh();   /* ج2: ملفُّ الزرع يقرأ سجلَّ الزرعة", "  /* ج2: ملفُّ الزرع يقرأ سجلَّ الزرعة")],
  ['the file does not follow the lab orders', rep('pp-clinical.js', "  if (typeof imfRefresh === 'function') imfRefresh();   /* ج2: ملفُّ الزرع يعرض طلبَ المخبر", "  /* ج2: ملفُّ الزرع يعرض طلبَ المخبر")],
  ['the file does not follow the sessions', rep('patient-profile.html', "  if (typeof imfRefresh === 'function') imfRefresh();   /* ج2: ملفُّ الزرع يتبع الجلسات (ظهورُ التبويب", "  /* ج2: ملفُّ الزرع يتبع الجلسات (ظهورُ التبويب")],
  ['the tab is visible by default', rep('patient-profile.html', `onclick="switchTab('implfile',this); imfOpenTab();" style="display:none;"`, `onclick="switchTab('implfile',this); imfOpenTab();"`)],
  ['a stage without English', rep(P, "en: 'Osseointegration' }", "en: 'اندماج' }")],
  ['a general «زيارة متابعة» key', rep('i18n-en.js', "    '🔁 زيارة متابعة': '🔁 Follow-up visit',", "    'زيارة متابعة': 'Follow-up visit', '🔁 زيارة متابعة': '🔁 Follow-up visit',")],
  ['a step-less visit stays Arabic', rep(P, "(title === IMF_VISIT ? ' data-en=\"Follow-up visit\"' : '')", "''")],
  ['a hint without English', rep('i18n-en.js', "    'وضع الزرعة': 'Placing the implant',\n", '')],
];
let bit = 0;
for (const [t, m] of MUT) { let r; try { r = run(m(LIVE)); } catch (e) { if (/anchor missing/.test(e.message)) { console.log('  ✗ ' + t + ': ' + e.message); continue; } r = [[false, 'threw']]; } if (r.some(x => !x[0])) bit++; else console.log('MUTANT SURVIVED: ' + t); }
console.log((bit === MUT.length && !bad.length ? '✅' : '❌') + ' prove-implant-file: ' + (R.length - bad.length) + '/' + R.length + ' · mutants ' + bit + '/' + MUT.length);
process.exit(bad.length || bit !== MUT.length ? 1 : 0);
