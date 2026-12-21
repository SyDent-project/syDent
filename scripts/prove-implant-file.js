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
   ٨) ج3 (M283) — الدعامة: جلسةُ «دعامة على زرعة» منجزة أو زيارةُ «تركيب الدعامة» ⇒ محطّةُ «دعامة» ومرحلةُ «الدعامة مركّبة»
      (التاجُ المنجز يغلب · المخطّطةُ لا تُحسب · دعامةُ زرعةٍ سابقة لا تُحسب).
   ٩) ج3 — الإزالة: سجلُّ زرعةٍ يحمل removed_at ⇒ يخرج من بيانات الزرعة الحالية إلى removed[] وحدثٍ بالخط الزمني؛ موقعٌ بلا زرعة
      يُدرج بقسم «زرعات أُزيلت» (أو «قيد التحضير» إن سُجّل عليه شيءٌ بعدها)؛ فشلٌ مبكر/متأخر من تاجٍ منجز قبل الإزالة؛ جلسةُ
      وتاجُ الزرعة المُزالة لا يُنسبان لزرعةٍ لاحقة؛ العرضُ التاريخي قبل الإزالة يراها قائمة.
   --self-test: كلُّ طفرةٍ تعضّ. */
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const ROOT = path.join(__dirname, '..');
const SELF = process.argv.includes('--self-test');
const FILES = ['pp-implant-file.js', 'patient-profile.html', 'patient-profile.css', 'pp-dental.js', 'pp-clinical.js', 'scripts/cache-bust.sh', 'scripts/check-mirrors.js', 'i18n-en.js', 'pp-followup.js',
  'pp-implant-svc.js', 'migrations/283_implant_abutment_removal.sql', 'pp-core.js', 'migrations/285_implant_record_details.sql', 'scripts/db-bootstrap.py'];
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
  'implant-soft-graft': 'soft', 'implant-crown': 'crown', 'implant-abutment': 'abutment', filling: 'other' /* نوعٌ لا يخصّ الزرع — الملفُّ نفسُه يستبعده */ };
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
  ok(JSON.stringify(f.miles) === JSON.stringify({ extraction: '2026-03-01', graft: '2026-03-01', grafts: 1, placed: '2026-06-10', uncover: '2026-10-01', abut: '', crown: '2026-11-15', crownPlanned: false }), 'milestones: ' + JSON.stringify(f.miles));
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
  const _ctx0 = { window: {} }; vm.createContext(_ctx0); vm.runInContext(F['i18n-en.js'], _ctx0);
  const D = _ctx0.window.SyI18nDict;
  ok(/<button class="tab" id="tabBtnImplant" data-en="Implants" onclick="switchTab\('implfile',this\); imfOpenTab\(\);" style="display:none;"/.test(PP)
    && /<div class="panel" id="tab-implfile">[\s\S]{0,900}<div id="imfBody" class="imf-body"><\/div>/.test(PP), 'the tab is hidden by default and has its panel');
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
  ok(['🦴 ملف الزرع', 'الزرعات', 'مواقع قيد التحضير', 'بيانات الزرعة:', 'غير مسجّلة بعد', 'التالي بالخطة:', 'الخطوة التالية:', '🔁 زيارة متابعة', '➕ خدمة على الموقع', '🦷 فتح السن', '🧪 طلب مخبر',
      'زرعات أُزيلت', 'زرعة أُزيلت', 'وُضعت', 'إزالة الزرعة', 'أُزيلت', 'طعم السنخ:', 'دعامة على زرعة', 'نوع الدعامة']
    .concat(Object.keys(X.IMF_HINT).map(k => X.IMF_HINT[k]).filter(Boolean)).every(k => typeof D[k] === 'string' && !/[\u0600-\u06FF]/.test(D[k]))
    && D['زيارة متابعة'] === undefined && (IF.match(/title === IMF_VISIT \? ' data-en="Follow-up visit"'|x\.text === IMF_VISIT \? ' data-en="Follow-up visit"'/g) || []).length === 2
    && Object.keys(X.IMF_STAGE).every(k => /^[A-Za-z -]+$/.test(X.IMF_STAGE[k].en)) && X.IMF_MILESTONES.every(d => /^[A-Za-z]+$/.test(d[2])), 'every label has its English (a step-less visit by data-en: no general «زيارة متابعة» key, which would half-translate other lines)');

  /* ── ٨) ج3: الدعامة ── */
  const ab = site(36, 'implant-abutment', { date: '2026-11-01', created_at: '2026-11-01T10:00:00+00:00', implant_mat: 'abut_custom' });
  f = one([T(36)], [im, v2, ab]);
  ok(f.stage === 'abutment' && f.miles.abut === '2026-11-01' && f.miles.uncover === '2026-10-01' && f.next.text === X.IMF_HINT.abutment && f.events.some(e => e.id === ab.id && e.kind === 'abutment' && e.mat === 'abut_custom'),
    'a completed «abutment on an implant» session: the abutment milestone, the stage and its hint');
  ok(one([T(36)], [im, ab]).stage === 'abutment' && one([T(36)], [im, site(36, 'implant-abutment', { status: 'planned', created_at: '2026-11-01T10:00:00+00:00' })]).stage === 'healing'
    && one([T(36)], [im, site(36, 'implant-abutment', { status: 'planned', created_at: '2026-11-01T10:00:00+00:00' })]).miles.abut === '', 'a planned abutment is not placed');
  ok(one([T(36)], [im, ab, cr]).stage === 'restored' && one([T(36)], [im, ab, cr]).miles.abut === '2026-11-01', 'a completed crown wins over the abutment stage; the milestone stays');
  f = one([T(36)], [im, kid(im, 'تركيب الدعامة', { date: '2026-11-05' }), kid(im, 'تركيب الدعامة', { date: '2026-11-03', status: 'planned' })]);
  ok(f.stage === 'abutment' && f.miles.abut === '2026-11-05' && one([T(36)], [im, kid(im, 'تركيب الدعامة', { date: '2026-06-01' })]).miles.abut === '', 'a completed «تركيب الدعامة» visit places the abutment — not a planned one, nor one dated before the placement');
  ok(one([T(36)], [im, ab, kid(im, 'تركيب الدعامة', { date: '2026-10-20' })]).miles.abut === '2026-10-20', 'the earliest of the session and the visit dates the abutment');
  ok(one([T(36)], [im, site(36, 'implant-abutment', { date: '2026-01-05', created_at: '2026-01-05T10:00:00+00:00' })]).stage === 'healing', 'an abutment recorded before the current implant session belongs to an earlier implant');
  ok(X.IMF_MILESTONES.map(d => d[0]).join() === 'extraction,graft,placed,uncover,abut,crown' && X.IMF_ABUT.test('تركيب الدعامة') && !X.IMF_ABUT.test('مشكّل لثة') && /implantology: \[[^\]]*'تركيب الدعامة'/.test(F['pp-followup.js']),
    'the abutment milestone sits between the uncovering and the crown; its visit step is one the follow-up window offers');

  /* ── ٩) ج3: الإزالة ── */
  const L = (o) => Object.assign({ id: 'lg' + (++seq), tooth_num: '36', brand: 'X', placed_at: '2026-06-10', loaded_at: null, removed_at: null, removal_reason: null, removal_note: null }, o);
  const gone = L({ removed_at: '2026-09-01', removal_reason: 'no_osseo' });
  m = build([], [im, v1], { log: [gone] });
  ok(m.implants.length === 0 && m.sites.length === 0 && m.removed.length === 1 && m.removed[0].n === 36 && m.removed[0].state === 'removed' && m.removed[0].stage === '' && X.imfHas(m)
    && m.removed[0].removed.length === 1 && m.removed[0].removed[0].reason === 'no_osseo' && m.removed[0].removed[0].days === 83 && m.removed[0].removed[0].loaded === false && m.removed[0].fuBase === null,
    'a site whose implant was removed is listed under «removed»: reason, days in place, early failure, no follow-up button');
  ok(build([], [im, site(36, 'implant-bone-graft', { date: '2026-09-01' })], { log: [gone] }).removed[0].fuBase === null, 'no follow-up button on a removed site, even with a service on the removal day');
  ok(m.removed[0].events.map(e => e.kind).join() === 'implant,visit,removed' && m.removed[0].events[2].date === '2026-09-01' && m.removed[0].events[2].reason === 'no_osseo', 'the removal is an event on the timeline, in date order');
  ok(build([], [], { log: [gone] }).removed.length === 1 && build([], [], { log: [L({})] }).removed.length === 0 && !X.imfHas(build([], [], { log: [L({})] })), 'a removal record alone keeps the site in the file; a record without a removal opens none');
  const lateCr = site(36, 'implant-crown', { date: '2026-08-01', created_at: '2026-08-01T10:00:00+00:00' });
  ok(build([], [im, lateCr], { log: [gone] }).removed[0].removed[0].loaded === true && build([], [im, site(36, 'implant-crown', { date: '2026-09-15' })], { log: [gone] }).removed[0].removed[0].loaded === false
    && build([], [im, site(36, 'implant-crown', { date: '2026-08-01', status: 'planned' })], { log: [gone] }).removed[0].removed[0].loaded === false
    && build([], [im], { log: [L({ removed_at: '2026-09-01', loaded_at: '2026-08-10' })] }).removed[0].removed[0].loaded === true, 'late failure = a crown completed (or a loading date) before the removal; a planned or later crown is not');
  m = build([], [im, site(36, 'implant-bone-graft', { date: '2026-10-01' })], { log: [gone] });
  ok(m.removed.length === 0 && m.sites.length === 1 && m.sites[0].state === 'prep' && m.sites[0].removed.length === 1 && m.sites[0].fuBase !== null, 'a service recorded after the removal puts the site back «in preparation», with the removal kept');
  ok(build([], [im, site(36, 'implant-bone-graft', { date: '2026-08-01' })], { log: [gone] }).removed.length === 1
    && build([], [im, site(36, 'implant-bone-graft', { status: 'planned', created_at: '2026-08-01T10:00:00+00:00' })], { log: [gone] }).removed.length === 1
    && build([], [im, site(36, 'implant-bone-graft', { status: 'planned', created_at: '2026-09-05T10:00:00+00:00' })], { log: [gone] }).sites.length === 1, 'what was recorded or planned before the removal does not reopen the site; an item planned after it does');
  ok(build([], [im, site(36, 'implant-crown', { status: 'planned', created_at: '2026-09-05T10:00:00+00:00' }), site(36, 'implant-abutment', { status: 'planned', created_at: '2026-09-06T10:00:00+00:00' })], { log: [gone] }).removed.length === 1,
    'a crown or an abutment left in the plan does not reopen a removed site (neither can be completed without an implant)');
  /* زُرع من جديد بجلسته */
  const im2 = tooth(36, 'implant', { date: '2026-12-01', created_at: '2026-12-01T10:00:00+00:00' }), open2 = L({ placed_at: '2026-12-01', brand: 'Y' });
  f = one([T(36)], [im, lateCr, im2], { log: [open2, gone] });
  ok(f.stage === 'healing' && f.placed === '2026-12-01' && f.cur.id === im2.id && f.log.length === 1 && f.log[0].id === open2.id && f.removed.length === 1 && f.crown === null
    && f.events.filter(e => e.kind === 'removed').length === 1, 'a re-implanted site: the new implant is current, the removed record leaves its data, and the old crown is not its crown');
  /* سُجّلت من جديد «موجودة» بلا جلسة: جلسةُ الزرعة المُزالة ليست الحالية */
  f = one([T(36, 'existing_other')], [im, lateCr, kid(im, 'مشكّل لثة', { date: '2026-07-01' })], { log: [gone] });
  ok(f.stage === 'existing' && f.cur === null && f.placed === '' && f.crown === null && f.miles.uncover === '' && f.fuBase === null, 'an implant recorded again without a session does not inherit the removed implant\'s session, crown or visits');
  ok(one([T(36)], [tooth(36, 'implant', { date: '2026-09-01', created_at: '2026-09-01T12:00:00+00:00' })], { log: [gone] }).cur !== null, 'an implant placed on the removal day is the new one');
  ok(build([], [im], { log: [L({ removed_at: '2026-09-01', removal_reason: 'fracture' }), L({ removed_at: '2026-09-01', removal_reason: 'fracture', brand: 'old' })] }).removed[0].removed.length === 1
    && build([], [im], { log: [L({ removed_at: '2026-09-01' }), L({ removed_at: '2025-02-01', placed_at: '2024-01-01' })] }).removed[0].removed.map(x => x.removed).join() === '2026-09-01,2025-02-01', 'records stamped by one removal are one removal; two removals list newest first');
  ok(build([T(36)], [im], { log: [gone], hist: '2026-08-01' }).implants[0].removed.length === 0 && build([T(36)], [im], { log: [gone], hist: '2026-08-01' }).implants[0].log.length === 1
    && build([], [im], { log: [gone], hist: '2026-08-01' }).removed.length === 0, 'history before the removal date: the implant record is still current, nothing is «removed»');
  ok(build([], [], { log: [L({ tooth_num: '37', removed_at: '2026-09-01' })] }).removed[0].n === 37 && build([], [], { log: [L({ tooth_num: '99', removed_at: '2026-09-01' }), L({ tooth_num: '36x', removed_at: '2026-09-01' })] }).removed.length === 0 && !X.imfHas(build([], [], { log: [L({ tooth_num: '36x', removed_at: '2026-09-01' })] }))
    && build([T(36)], [im], { log: [L({ tooth_num: '37', removed_at: '2026-09-01' })] }).implants[0].removed.length === 0, 'another tooth\'s removal stays with its tooth; a record with no valid tooth opens no file');
  const sp = X.imfSpan;
  ok(sp(null) === null && [0, 1, 2, 5, 59, 61, 183, 400].map(d => sp(d).ar).join('|') === 'باليوم نفسه|بعد يوم|بعد يومين|بعد 5 أيام|بعد 59 يوماً|بعد شهرين|بعد 6 أشهر|بعد 13 شهراً'
    && [0, 1, 59, 183].map(d => sp(d).en).join('|') === 'the same day|after 1 day|after 59 days|after 6 months', 'the time-in-place wording');
  ok(X.imfMileDate('10/12/2026') === '10/12<span class="imf-mile-sl">/</span><span class="imf-mile-y">2026</span>' && X.imfMileDate('2026') === '2026'
    && /\.imf-mile-sl\{display:none;\}/.test(F['patient-profile.css']) && /\.imf-mile-y\{display:block;\}/.test(F['patient-profile.css']), 'a milestone date keeps its text; on a phone the year drops to its own line (six milestones)');
  const reasonsPD = (PD.match(/var IMPLANT_REMOVAL_REASONS = \[([\s\S]*?)\];/) || [])[1] || '', pairs = [...reasonsPD.matchAll(/\['([a-z_]+)', '([^']+)'\]/g)].map(x => [x[1], x[2]]);
  const sqlList = ((F['migrations/283_implant_abutment_removal.sql'].match(/removal_reason = ANY \(ARRAY\[([^\]]+)\]/) || [])[1] || '').replace(/'|\s|::text/g, '');
  ok(pairs.length === 7 && pairs.map(p => p[0]).join() === sqlList && pairs.every(p => X.IMF_REASON[p[0]] === p[1] && typeof D[p[1]] === 'string' && !/[\u0600-\u06FF]/.test(D[p[1]])) && Object.keys(X.IMF_REASON).length === 7,
    'the removal reasons are one list: the window, the file, the database constraint — each with its English');
  const rmFn = (PD.match(/async function _removeImplant_inner\(num\) \{[\s\S]*?\n\}/) || [''])[0];
  ok(rmFn.indexOf('_rm = await implantRemovalAsk(num);') > 0 && rmFn.indexOf('if (_rm === null) return;') > rmFn.indexOf('_rm = await implantRemovalAsk(num);')
    && rmFn.indexOf('if (_rm === null) return;') < rmFn.indexOf(".from('teeth_status').delete()") && /if \(!implantRowsAllPlanned\(num\)\) \{\s*_rm = await implantRemovalAsk\(num\);/.test(rmFn)
    && /followUpRemovedSessions\(_imPl, _rm \? \[\] : _imDone,/.test(rmFn) && /var _rmOk = _rm \? await implantRemovalSave\(num, _rm\) : true;/.test(rmFn),
    'removal asks for the reason before any write, for a placed implant only; a recorded removal keeps the completed sessions');
  ok(/if \(i === 0\) return false;/.test(PD) && /d > today \|\| \(placed && d < placed\)/.test(PD) && /\.update\(patch\)\.eq\('owner_id', currentUser\.id\)\.eq\('patient_id', patientId\)\s*\.in\('id', open\.map/.test(PD)
    && /placed_at: rm\.placed \|\| null, removed_at: rm\.date, removal_reason: rm\.reason, removal_note: rm\.note \|\| null/.test(PD), 'a correction records nothing; the date is between the placement and today; the record is stamped (or created) for this patient');
  ok((PD.match(/\+ _implantRemovedLine\(r\)/g) || []).length === 2 && /data-il-removed=/.test(PD) && /escapeHtml\(r\.removal_note\)/.test(PD) && /\.implant-removed-line\{/.test(F['patient-profile.css']),
    'the record window and the «الزرعات» card mark a removed implant (note escaped)');
  ok(/if \(r\.removed_at\) \{\s*var _rmWhy = [^\n]*implantRemovalReasonLabel\(r\.removal_reason\)[^\n]*\n\s*html \+= '<tr data-il-print-removed="1">[^\n]*escapeHtml\(fmtD\(r\.removed_at\)\)\s*\n[^\n]*escapeHtml\(_rmWhy\)[^\n]*escapeHtml\(r\.removal_note\)/.test(F['pp-core.js']),
    'the printed patient file marks a removed implant under its record row (date · reason · note, escaped)');
  ok(/imfEsc\(x\.note\)/.test(IF) && /imfEsc\(e\.note\)/.test(IF) && /data-imf-sec="removed"/.test(IF) && /f\.state === 'removed' \? imfChip\('أُزيلت', 'red', 'Removed'\)/.test(IF), 'the file shows the removed section and chip; free text is escaped');
  ok(/if \(typeof isImplantKey === 'function' && !isImplantKey\(sm\.WHOLE\)\) \{ for \(var q in sm\)/.test(IF) && /status: \(sm\.__status && sm\.__status\[sf\]\) \|\| 'completed'/.test(IF), 'the chart status is read from the implant\'s own surface (legacy rows)');
  const SV = F['pp-implant-svc.js'];
  ok(/if \(!r \|\| String\(r\.tooth_num\) !== tn \|\| !r\.removed_at\) return;/.test(SV) && /if \(hist && d > hist\) return;\s*var ms = Date\.parse\(d \+ 'T00:00:00Z'\) \|\| 0;/.test(SV)
    && /rows \|\| \[\]\)\.some\(function \(r\) \{ return r && r\.removed_at; \}\) && typeof renderTeeth === 'function'\) renderTeeth\(\);/.test(PP),
    'the chart, too, stops drawing a removed implant\'s crown on a later one — and redraws when the records arrive after it');

  /* ── ١٠) ج4-أ (M285): سجلُّ الزرعة الموسّع ولوتُ الخدمة ── */
  const M285 = F['migrations/285_implant_record_details.sql'];
  const a0 = PD.indexOf('var IMPLANT_BONE = '), a1 = PD.indexOf('/* ج3 (M283): سطرُ «أُزيلت» لسجلِّ زرعةٍ أُزيلت');
  const els = {}; const el = (id) => (els[id] = els[id] || { value: '' });
  const dctx = { document: { getElementById: el }, Number, isFinite, Math, String, Object, isNaN, window: {}, implantLogCache: [], escapeHtml: (x) => String(x) };
  vm.createContext(dctx); vm.runInContext(PD.slice(a0, a1) + '\nthis.X = { surg: _implantSurgLine, read: implantLogReadDetails, has: implantLogHasDetails, miss: _implantDetailColMissing, BONE: IMPLANT_BONE, TIMING: IMPLANT_TIMING, STAGE: IMPLANT_STAGE, COLS: IMPLANT_DETAIL_COLS };', dctx);
  const Y = dctx.X, list = (re) => ((M285.match(re) || [])[1] || '').replace(/'|\s/g, '');
  ok(a0 > 0 && a1 > a0 && Y.BONE.join() === list(/bone_type = ANY \(ARRAY\[([^\]]+)\]/) && Y.TIMING.map(x => x[0]).join() === list(/timing = ANY \(ARRAY\[([^\]]+)\]/) && Y.STAGE.map(x => x[0]).join() === list(/stage_mode = ANY \(ARRAY\[([^\]]+)\]/)
    && Y.COLS.every(c => new RegExp('ADD COLUMN IF NOT EXISTS ' + c + ' ').test(M285)) && Y.COLS.length === 6, 'the bone, timing and stage lists and the six columns are the migration\'s, letter for letter');
  ok(['ilBone', 'ilTiming', 'ilStage'].map(id => [...(PP.match(new RegExp('<select id="' + id + '">([\\s\\S]*?)</select>')) || ['', ''])[1].matchAll(/value="([^"]*)"/g)].map(x => x[1]).join()).join('|')
    === ',D1,D2,D3,D4|,immediate,early,delayed|,one,two', 'the window\'s three lists offer exactly those values');
  const full = { torque_ncm: 35, isq_place: 72, isq_uncover: 78, bone_type: 'D2', timing: 'immediate', stage_mode: 'two' };
  const txt = (h) => h.replace(/<[^>]+>/g, '');
  ok(txt(Y.surg(full)) === 'العزم 35 Ncm · ISQ عند الوضع 72 · ISQ عند الكشف 78 · عظم D2 · زرع فوري · مرحلتان'
    && [...Y.surg(full).matchAll(/data-en="([^"]+)"/g)].map(x => x[1]).join(' · ') === 'Torque 35 Ncm · ISQ at placement 72 · ISQ at uncovering 78 · Bone D2 · Immediate placement · Two-stage',
    'the surgery line: every part in order, each with its English');
  ok(Y.surg({}) === '' && Y.surg(null) === '' && Y.surg({ torque_ncm: null, isq_place: '', bone_type: 'D9', timing: 'x', stage_mode: '<b>' }) === '' && txt(Y.surg({ isq_uncover: '80' })) === 'ISQ عند الكشف 80'
    && !/<script|<b>/.test(Y.surg({ torque_ncm: '<script>', bone_type: '<b>', timing: '<b>', stage_mode: '<b>', isq_place: 'x' })), 'an empty record has no line; a value outside the closed lists or not a number is never drawn');
  const rd = (o) => { Object.keys(els).forEach(k => { els[k].value = ''; }); Object.keys(o).forEach(k => { el(k).value = o[k]; }); return Y.read(); };
  let d = rd({ ilTorque: '35.26', ilIsqPlace: '72', ilIsqUncover: ' 78 ', ilBone: 'D3', ilTiming: 'early', ilStage: 'one' });
  ok(d.ok && JSON.stringify(d.vals) === JSON.stringify({ torque_ncm: 35.3, isq_place: 72, isq_uncover: 78, bone_type: 'D3', timing: 'early', stage_mode: 'one' }) && Y.has(d.vals), 'the form reads into the six columns (torque to one decimal)');
  d = rd({});
  ok(d.ok && Y.COLS.every(c => d.vals[c] === null) && !Y.has(d.vals), 'an empty form is six NULLs — and not «a detail»');
  ok(!rd({ ilTorque: '0' }).ok && !rd({ ilTorque: '-3' }).ok && !rd({ ilTorque: '150.5' }).ok && !rd({ ilTorque: 'abc' }).ok && rd({ ilTorque: '150' }).ok && rd({ ilTorque: '0.5' }).ok, 'torque: above 0 up to 150');
  ok(!rd({ ilIsqPlace: '0' }).ok && !rd({ ilIsqPlace: '101' }).ok && !rd({ ilIsqPlace: '72.5' }).ok && !rd({ ilIsqUncover: '0' }).ok && !rd({ ilIsqUncover: '101' }).ok && rd({ ilIsqPlace: '1', ilIsqUncover: '100' }).ok, 'ISQ: a whole number from 1 to 100, both fields');
  d = rd({ ilBone: 'D7', ilTiming: 'late', ilStage: 'three' });
  ok(d.ok && d.vals.bone_type === null && d.vals.timing === null && d.vals.stage_mode === null, 'a value outside a closed list is saved as none');
  ok(Y.miss({ message: "Could not find the 'isq_place' column of 'implant_log' in the schema cache" }) && Y.miss({ message: 'column "torque_ncm" of relation "implant_log" does not exist' })
    && !Y.miss({ message: 'new row violates check constraint "implant_log_details_valid"' }) && !Y.miss({ message: 'network error' }) && !Y.miss(null) && !Y.miss({ message: 'numeric field overflow', details: 'isq_place' }), 'only a missing-column error triggers the save without the surgery details');
  const sv = (PD.match(/async function _saveImplantLog_inner\(\) \{[\s\S]*?\n\}/) || [''])[0];
  ok(/if \(!det\.ok\) \{ showToast\(det\.msg\); return; \}/.test(sv) && sv.indexOf('if (!det.ok)') < sv.indexOf("window.sb.from('implant_log')")
    && /\.update\(body\)\.eq\('id', editId\)\.eq\('owner_id', currentUser\.id\)\.eq\('patient_id', patientId\)\.select\(\)\.single\(\)/.test(sv)
    && /\.insert\(Object\.assign\(\{ owner_id: currentUser\.id, patient_id: patientId, tooth_num: implantLogTooth \}, body\)\)/.test(sv) && !/tooth_num/.test((sv.match(/var row = \{[\s\S]*?\};/) || [''])[0])
    && /if \(ins\.error && _implantDetailColMissing\(ins\.error\)\) \{ noCols = true; ins = await send\(false\); \}/.test(sv) && /logAudit\('implant_log\.update'/.test(sv),
    'saving: validation before any write · an edit updates its own row (id + owner + patient) and never moves it to another tooth · before the migration it retries without the new columns');
  ok((PD.match(/\+ _implantSurgLine\(r\)\n/g) || []).length === 2 && /typeof _implantSurgLine === 'function'\) \? _implantSurgLine\(r\) : ''\) \+ '<\/div>';/.test(IF) && /if \(_surg\) html \+= '<tr data-il-print-surg="1">/.test(F['pp-core.js'])
    && /onclick="editImplantLog\(\\'' \+ r\.id \+ '\\'\)"/.test(PD) && /\.implant-surg-line span\{unicode-bidi:isolate;\}/.test(F['patient-profile.css']),
    'the surgery line shows in the record window, the «الزرعات» card, the implant file and the printed file; each record has its edit button');
  const lotS = site(36, 'implant-bone-graft', { date: '2026-07-01', implant_mat: 'xenograft', implant_lot: ' BG-2291 ' });
  f = one([T(36)], [im, lotS, site(36, 'implant-membrane', { date: '2026-07-02' })]);
  ok(f.events.filter(e => e.id === lotS.id)[0].lot === 'BG-2291' && f.events.filter(e => e.kind === 'membrane')[0].lot === '' && /if \(e\.lot\) sub \+= \(sub \? ' · ' : ''\) \+ 'Lot: ' \+ e\.lot;/.test(IF) && /'<span>' \+ imfEsc\(sub\) \+ '<\/span>/.test(IF),
    'a site service carries its lot into the timeline (trimmed, drawn escaped); none when not recorded');
  const SV2 = F['pp-implant-svc.js'];
  ok(/function isvLotKind\(kind\) \{ return ISV_KINDS\.indexOf\(kind\) >= 0 && kind !== 'crown'; \}/.test(SV2) && /var ISV_LOT_MAX = 60;/.test(SV2) && /char_length\(implant_lot\) BETWEEN 1 AND 60/.test(M285)
    && /var lot = isvLotKind\(p\.kind\) \? isvLotRead\(\) : '';\s*if \(lot\) payload\.implant_lot = lot;/.test(SV2) && /if \(rS\.error && payload\.implant_lot && \/implant_lot\/\.test/.test(SV2)
    && /if \(_sgLot\) _toothPayload\.implant_lot = _sgLot;/.test(PD) && /if \(rL\.error && _toothPayload\.implant_lot && \/implant_lot\/\.test/.test(PD),
    'the lot: every site service but the crown, at most 60 characters as the database says, sent only when typed, and the save retried without it before the migration');
  ok(F['scripts/db-bootstrap.py'].indexOf("'migrations/283_implant_abutment_removal.sql',") < F['scripts/db-bootstrap.py'].indexOf("'migrations/285_implant_record_details.sql',") && F['scripts/db-bootstrap.py'].indexOf("'migrations/285_implant_record_details.sql',") > 0
    && !/UPDATE |DELETE |DROP COLUMN|CREATE OR REPLACE FUNCTION/.test(M285.slice(M285.indexOf('BEGIN;'))), 'M285 is in the bootstrap plan after M283, and changes no existing data or function');

  /* ── ١١) ج4-ب: بطاقةُ الزرعة للمريض ── */
  const rec = { id: 'r1', tooth_num: '36', brand: 'Straumann BLT', ref_no: '021.5310', lot_no: 'KX9', diameter: 4.1, length: 10, placed_at: '2026-06-10', loaded_at: null, torque_ncm: 35, isq_place: 72 };
  const gft = site(36, 'implant-bone-graft', { date: '2026-06-10', implant_mat: 'xenograft', implant_lot: 'BG-1', type: 'طعم عظمي (موقع زرعة)' });
  const abC = site(36, 'implant-abutment', { date: '2026-11-01', created_at: '2026-11-01T10:00:00+00:00', implant_mat: 'abut_custom', implant_lot: 'AB-7' });
  const abP = site(36, 'implant-abutment', { status: 'planned', created_at: '2026-11-20T10:00:00+00:00', implant_mat: 'abut_temp' });
  let pm = build([T(36), T(26, 'planned', true), T(14, 'existing_other'), T(24, 'referred')], [im, sg, gft, abC, abP, cr, site(36, 'implant-membrane', { status: 'planned', created_at: '2026-12-01T10:00:00+00:00' }), kid(im, 'مشكّل لثة', { date: '2026-10-01' })],
    { log: [rec, { id: 'r2', tooth_num: '14', brand: 'Nobel', placed_at: '2022-05-01' }] });
  let pr = X.imfPassport(pm);
  ok(pr.map(x => x.n).join() === '14,36', 'the card lists placed implants only — not a planned one, nor a referred one');
  let p36 = pr[1];
  ok(p36.brand === 'Straumann BLT' && p36.dim === '⌀4.1×10 mm' && p36.ref === '021.5310' && p36.lot === 'KX9' && p36.placed === '2026-06-10' && p36.side === 3 && p36.prov === 'D1' && p36.crown === '2026-11-15' && !p36.bare,
    'an implant row: system, size, Ref, Lot, placement date, side, dentist and crown date');
  ok(p36.abut && p36.abut.mat === 'abut_custom' && p36.abut.lot === 'AB-7' && p36.abut.date === '2026-11-01', 'the completed abutment with its type and lot — a planned one is not on the card');
  ok(p36.mats.map(m => m.mat + ':' + m.lot).join() === 'xenograft:,xenograft:BG-1' && p36.mats.every(m => m.date), 'the completed site materials (socket graft, graft) with type and lot — a planned membrane and a follow-up visit are not');
  ok(!('torque_ncm' in p36) && !/torque|isq|bone_type/i.test(JSON.stringify(p36)), 'clinical surgery data (torque, ISQ, bone) never reaches the patient card');
  ok(pr[0].brand === 'Nobel' && pr[0].placed === '2022-05-01' && pr[0].prov === null && pr[0].abut === null && pr[0].mats.length === 0 && pr[0].dim === '', 'a pre-existing implant shows what its record holds');
  ok(X.imfPassport(build([T(36)], [im])).length === 1 && X.imfPassport(build([T(36)], [im]))[0].bare === true && X.imfPassport(build([T(36, 'planned', true)], [])).length === 0 && X.imfPassport(build([], [gft])).length === 0
    && X.imfPassport(null).length === 0, 'an implant with no record is still listed (flagged bare); no placed implant ⇒ no card');
  /* زرعةٌ جديدة بعد إزالة: موادُّ ودعامةُ المُزالة لا تدخل بطاقتَها */
  const goneP = { id: 'g1', tooth_num: '36', brand: 'OLD', placed_at: '2026-06-10', removed_at: '2026-09-01', removal_reason: 'no_osseo' };
  const im2p = tooth(36, 'implant', { date: '2026-12-01', created_at: '2026-12-01T10:00:00+00:00' });
  pr = X.imfPassport(build([T(36)], [im, gft, site(36, 'implant-abutment', { date: '2026-08-01', created_at: '2026-08-01T10:00:00+00:00' }), im2p, site(36, 'implant-bone-graft', { date: '2026-12-01', implant_lot: 'NEW' })], { log: [{ id: 'n1', tooth_num: '36', brand: 'NEW', placed_at: '2026-12-01' }, goneP] }));
  ok(pr.length === 1 && pr[0].brand === 'NEW' && pr[0].placed === '2026-12-01' && pr[0].abut === null && pr[0].mats.map(m => m.lot).join() === 'NEW', 'a re-implanted site: the card carries the new implant only — not the removed one\'s record, abutment or materials');
  ok(X.imfPassport(build([], [im], { log: [goneP] })).length === 0, 'a removed implant is not on the card');
  ok(/onclick="imfPrintCard\(\)"/.test(PP) && /onclick="imfCopyCard\(\)"/.test(PP) && /<span class="sy-acts" id="imfCardActs" hidden>/.test(PP)
    && /acts\.hidden = !!window\.__historyMode \|\| !imfPassport\(model\)\.length;/.test(IF) && /'imfPrintCard'[^\]]*'imfCopyCard'/.test((F['scripts/check-mirrors.js'].match(/const PP_READ = \[[^\n]*/) || [''])[0]),
    'the two card buttons are hidden until a placed implant exists (and in the historical view), and are classified read-only');
  const ph = (IF.match(/function imfPassportHtml\(rows\) \{[\s\S]*?\n\}/) || [''])[0], pt = (IF.match(/function imfPassportText\(rows\) \{[\s\S]*?\n\}/) || [''])[0];
  ok(ph && !/torque|isq|bone/i.test(ph) && !/torque|isq|bone/i.test(pt) && /imfEsc\(pName\)/.test(ph) && /imfEsc\(c\.clinic_name\)/.test(ph) && /imfEsc\(m\.label\)/.test(ph) && /imfEsc\(x\.abut\.lot\)/.test(ph) && /imfEsc\(m\.lot\)/.test(ph)
    && /\(val \? imfEsc\(val\) : '—'\)/.test(IF) && /window\.print\(\);/.test(IF) && !/setTimeout\(function \(\) \{ window\.print/.test(IF), 'the printed card escapes every free text, shows no clinical field, and prints inside the click');
  /* 21/12 (مراجعة): ملفُّ الموقع لجلسةٍ أساسية — الزرعة أو أيُّ خدمةٍ أساسية عليه — وزيارةٌ قادمة مخطّطة تحت خدمةٍ أخرى */
  {
    const im2 = tooth(46, 'implant', { date: '2026-06-10', followup_state: 'open' });
    const g2 = site(46, 'implant-bone-graft', { date: '2026-06-10' });
    const pv = kid(g2, 'الطبعة', { status: 'planned', date: '2026-12-28' });
    const m1 = build([T(46)], [im2, g2, pv]);
    const f1 = X.imfFileFor(m1, im2.id);
    ok(f1 && f1.n === 46 && X.imfFileFor(m1, g2.id) === f1 && X.imfFileFor(m1, pv.id) === null && X.imfFileFor(m1, 'nope') === null && X.imfFileFor(null, im2.id) === null,
      'imfFileFor: the implant and any base service on the site find its file; a follow-up visit or an unknown id does not');
    ok(f1 && f1.next && f1.next.planned && f1.next.kid && f1.next.text === 'الطبعة', 'a visit planned under the graft is the site\'s planned next visit');
    const m2 = build([T(46)], [im2, g2]);
    const f2 = X.imfFileFor(m2, im2.id);
    ok(f2 && f2.next && !f2.next.planned, '… without it the next step is a hint, not a planned visit');
    ok(/if \(typeof imfPlannedVisitFor === 'function' && imfPlannedVisitFor\(baseId\)\) return;\n  fuFoldToast\(\);/.test(F['pp-followup.js'])
      && /return !!\(f && f\.next && f\.next\.planned && f\.next\.kid\);/.test(IF),
      'the next-visit question is skipped when a visit is already planned on the site');
  }

  return R;
}

const R = run(LIVE), bad = R.filter(r => !r[0]);
bad.forEach(r => console.log('FAIL ' + r[1]));
if (!SELF) { console.log((bad.length ? '❌' : '✅') + ' prove-implant-file: ' + (R.length - bad.length) + '/' + R.length); process.exit(bad.length ? 1 : 0); }

const rep = (f, a, b) => (F) => { if (!F[f].includes(a)) throw new Error('anchor missing in ' + f + ': ' + a.slice(0, 60)); const o = Object.assign({}, F); o[f] = F[f].replace(a, b); return o; };
const P = 'pp-implant-file.js';
const MUT = [
  ['the site file is found by the implant only', rep(P, "\n      || (f.events || []).some(function (e) { return e && !e.kid && e.id === baseId; })", '')],
  ['a follow-up visit finds the site file', rep(P, "return e && !e.kid && e.id === baseId;", "return e && e.id === baseId;")],
  ['the question is asked with a visit planned on the site', rep('pp-followup.js', "  if (typeof imfPlannedVisitFor === 'function' && imfPlannedVisitFor(baseId)) return;\n", '')],
  ['a planned crown item counts as a planned visit', rep(P, "return !!(f && f.next && f.next.planned && f.next.kid);", "return !!(f && f.next && f.next.planned);")],
  ['any treatment on the tooth enters the file', rep(P, "if (k !== 'implant' && k !== 'extraction' && k !== 'socket') k = '';", '')],
  ['another tooth\'s sessions enter the file', rep(P, "else if (String(s.tooth_num || '') === tn) {", 'else if (s.tooth_num) {')],
  ['another site\'s services enter the file', rep(P, "if (imfSite(s) === n) k = kindOf(s) || 'other';", "if (imfSite(s)) k = kindOf(s) || 'other';")],
  ['visits of other treatments enter the file', rep(P, 'if (!s || !s.parent_id || !byId[s.parent_id] || !imfSeen(s, hist)) return;', 'if (!s || !s.parent_id || !imfSeen(s, hist)) return; var b0 = byId[s.parent_id] || bases[0]; if (!b0) return; byId[s.parent_id] = b0;')],
  ['a visit sorts before its treatment', rep(P, 'if (a.kid !== b.kid) return a.kid ? 1 : -1;', '')],
  ['the timeline ignores dates', rep(P, "if (a.date !== b.date) return a.date < b.date ? -1 : 1;", '')],
  ['a planned crown restores', rep(P, "else if (crown && crown.status === 'completed') stage = 'restored';", "else if (crown) stage = 'restored';")],
  ['a planned visit uncovers', rep(P, "if (k.status !== 'completed' || !k.date || (placed", "if (!k.date || (placed")],
  ['any visit uncovers', rep(P, "if (IMF_UNCOVER.test(k.step) && (!uncover || k.date < uncover)) uncover = k.date;", "if (!uncover || k.date < uncover) uncover = k.date;")],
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
  ['an uncovering before the placement counts', rep(P, "(placed && k.date < placed) || (lastGone", "(lastGone")],
  ['the latest uncovering dates the milestone', rep(P, '(!uncover || k.date < uncover)) uncover = k.date;', '(!uncover || k.date > uncover)) uncover = k.date;')],
  ['a future placement has a duration', rep(P, 'days: (days != null && days >= 0) ? days : null,', 'days: days,')],
  ['a planned implant has a duration', rep(P, "var days = (placed && stage !== 'planned') ? imfDays(placed, env.today) : null;", 'var days = placed ? imfDays(placed, env.today) : null;')],
  ['weeks are rounded up', rep(P, 'var w = Math.floor(days / 7);\n  if (w === 1) return \'منذ أسبوع\';', 'var w = Math.ceil(days / 7);\n  if (w === 1) return \'منذ أسبوع\';')],
  ['next ignores planned visits', rep(P, "if (pk.length) next = {", "if (false) next = {")],
  ['next takes the latest planned visit', rep(P, 'return a.date < b.date ? -1 : (a.date > b.date ? 1 : a.ms - b.ms); });', 'return a.date > b.date ? -1 : (a.date < b.date ? 1 : a.ms - b.ms); });')],
  ['next ignores planned items', rep(P, 'else if (pb.length) next = {', 'else if (false) next = {')],
  ['next does not put the implant first', rep(P, "var ai = a.kind === 'implant' ? 0 : 1, bi = b.kind === 'implant' ? 0 : 1;", 'var ai = 0, bi = 0;')],
  ['no stage hint', rep(P, 'else if (stage && IMF_HINT[stage]) next = {', 'else if (false) next = {')],
  ['the follow-up button opens on a planned implant', rep(P, "(cur && cur.status === 'completed' && chart) ? cur.id :", '(cur && chart) ? cur.id :')],
  ['an implanted site is listed twice', rep(P, 'if (n && !seen[n] && !s.parent_id && imfSeen(s, hist)) prep[n] = 1;', 'if (n && !s.parent_id && imfSeen(s, hist)) prep[n] = 1;')],
  ['a visit alone opens a site', rep(P, 'if (n && !seen[n] && !s.parent_id && imfSeen(s, hist)) prep[n] = 1;', 'if (n && !seen[n] && imfSeen(s, hist)) prep[n] = 1;')],
  ['a tooth session is a site session', rep(P, 'function imfSite(s) { return (s && !s.tooth_num) ? imfTooth(s.implant_site) : 0; }', 'function imfSite(s) { return s ? imfTooth(s.implant_site) : 0; }')],
  ['any number is a tooth', rep(P, 'return (n >= 11 && n <= 48 && n % 10 >= 1 && n % 10 <= 8) ? n : 0; }', 'return n || 0; }')],
  ['implants are listed unsorted', rep(P, 'return { implants: implants.sort(byN), sites: sites.sort(byN), removed: gone.sort(byN) };', 'return { implants: implants, sites: sites, removed: gone };')],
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
  /* ── ج3 ── */
  ['a planned abutment is placed', rep(P, "if (e.kind !== 'abutment' || e.status !== 'completed' || !e.date ||", "if (e.kind !== 'abutment' || !e.date ||")],
  ['an earlier implant\'s abutment counts', rep(P, "if (e.kind !== 'abutment' || e.status !== 'completed' || !e.date || (since && e.ms && e.ms < since)) return;", "if (e.kind !== 'abutment' || e.status !== 'completed' || !e.date) return;")],
  ['no abutment stage', rep(P, "    else if (abut) stage = 'abutment';\n", '')],
  ['the abutment stage beats a completed crown', rep(P, "    else if (crown && crown.status === 'completed') stage = 'restored';\n    else if (chart.denture)", "    else if (abut) stage = 'abutment';\n    else if (crown && crown.status === 'completed') stage = 'restored';\n    else if (chart.denture)")],
  ['any visit places the abutment', rep(P, "if (IMF_ABUT.test(k.step) && (!abut || k.date < abut)) abut = k.date;", "if (!abut || k.date < abut) abut = k.date;")],
  ['the latest abutment dates the milestone', rep(P, 'if (!abut || e.date < abut) abut = e.date;', 'if (!abut || e.date > abut) abut = e.date;')],
  ['no abutment hint', rep(P, "  abutment: 'تركيب «تاج على زرعة»',\n", '')],
  ['the abutment milestone is last', rep(P, "['abut', 'دعامة', 'Abutment'], ['crown', 'تاج', 'Crown']];", "['crown', 'تاج', 'Crown'], ['abut', 'دعامة', 'Abutment']];")],
  ['a removed record stays the current data', rep(P, 'var logRows = allLog.filter(function (r) { return !isGone(r); });', 'var logRows = allLog;')],
  ['history ignores the removal date', rep(P, 'return !!d && (!hist || d <= hist); };', 'return !!d; };')],
  ['the removed implant\'s session is the current one', rep(P, "if (cur && cur.status === 'completed' && cur.date && cur.date < lastGone) { cur = null; placed = ''; }", '')],
  ['an implant placed on the removal day is the removed one', rep(P, "cur.date && cur.date < lastGone) { cur = null;", "cur.date && cur.date <= lastGone) { cur = null;")],
  ['the removed implant\'s crown passes on', rep(P, "    since = Math.max(cur ? cur.ms : 0, Date.parse(lastGone + 'T00:00:00Z') || 0);\n", '')],
  ['visits before the removal uncover the new implant', rep(P, " || (lastGone && k.date < lastGone)) return;", ") return;")],
  ['a crown is ignored for early/late', rep(P, " || bases.some(function (e) { return e.kind === 'crown' && e.status === 'completed' && !!e.date && e.date <= rr && (!rp || e.date >= rp); })", '')],
  ['a planned crown loads the implant', rep(P, "return e.kind === 'crown' && e.status === 'completed' && !!e.date && e.date <= rr", "return e.kind === 'crown' && !!e.date && e.date <= rr")],
  ['a crown after the removal loads it', rep(P, "&& !!e.date && e.date <= rr && (!rp", "&& !!e.date && (!rp")],
  ['the loading date is ignored', rep(P, "var loaded = (!!rl && rl <= rr) || ", "var loaded = ")],
  ['one removal is listed once per record', rep(P, "removed = removed.filter(function (x) { if (_rmSeen[x.removed]) return false; _rmSeen[x.removed] = 1; return true; });", '')],
  ['removals list oldest first', rep(P, "return a.removed < b.removed ? 1 : (a.removed > b.removed ? -1 : 0); });", "return a.removed < b.removed ? -1 : (a.removed > b.removed ? 1 : 0); });")],
  ['the removal is not on the timeline', rep(P, 'events: imfSortEvents(bases.concat(kids, rmEvents))', 'events: imfSortEvents(bases.concat(kids))')],
  ['a removed site is «in preparation»', rep(P, "if (!later) state = 'removed';", '')],
  ['a leftover planned crown reopens the site', rep(P, "if (e.kind === 'extraction' || e.kind === 'implant' || e.kind === 'crown' || e.kind === 'abutment') return false;", "if (e.kind === 'extraction' || e.kind === 'implant') return false;")],
  ['an earlier service reopens the site', rep(P, "(!!e.date && e.date > lastRm)", "(!!e.date)")],
  ['an item planned before the removal reopens the site', rep(P, "(!!e.ms && new Date(e.ms).toISOString().slice(0, 10) > lastRm)", "true")],
  ['a removal record alone opens no file', rep(P, "    if (n && String(n) === String(r.tooth_num) && !seen[n] && d && (!hist || d <= hist)) prep[n] = 1;\n", '')],
  ['a record with a malformed tooth opens a file', rep(P, "if (n && String(n) === String(r.tooth_num) && !seen[n] && d", "if (n && !seen[n] && d")],
  ['the follow-up button stays on a removed site', rep(P, "fuBase: state === 'removed' ? null : ", 'fuBase: ')],
  ['the tab hides with removed implants only', rep(P, " || (model.removed && model.removed.length))); }", ')); }')],
  ['the milestone dates collide on a phone', rep('patient-profile.css', '  .imf-mile-y{display:block;}', '')],
  ['the time-in-place is always in days', rep(P, "  if (days < 60) {\n    return { ar: days === 0", "  if (days < 6000) {\n    return { ar: days === 0")],
  ['the reason is asked after the chart is written', rep('pp-dental.js', "    _rm = await implantRemovalAsk(num);\n    if (_rm === null) return;\n  }\n  var tn = String(num);", "  }\n  var tn = String(num);")],
  ['a planned implant asks for a failure reason', rep('pp-dental.js', "  if (!implantRowsAllPlanned(num)) {\n    _rm = await implantRemovalAsk(num);", "  if (true) {\n    _rm = await implantRemovalAsk(num);")],
  ['a recorded removal offers deleting the completed sessions', rep('pp-dental.js', 'followUpRemovedSessions(_imPl, _rm ? [] : _imDone,', 'followUpRemovedSessions(_imPl, _imDone,')],
  ['a correction is recorded as a removal', rep('pp-dental.js', '  if (i === 0) return false;\n', '')],
  ['a future removal date is accepted', rep('pp-dental.js', "d > today || (placed && d < placed)", "(placed && d < placed)")],
  ['a removal before the placement is accepted', rep('pp-dental.js', "d > today || (placed && d < placed)", "d > today")],
  ['the stamp is not scoped to the patient', rep('pp-dental.js', ".update(patch).eq('owner_id', currentUser.id).eq('patient_id', patientId)", ".update(patch).eq('owner_id', currentUser.id)")],
  ['the «الزرعات» card hides a removal', rep('pp-dental.js', "          + _implantRemovedLine(r)\n", '')],
  ['the printed file shows a removed implant as current', rep('pp-core.js', "      if (r.removed_at) {\n        var _rmWhy", "      if (false) {\n        var _rmWhy")],
  ['the printed removal note is not escaped', rep('pp-core.js', "(r.removal_note ? ' (' + escapeHtml(r.removal_note) + ')' : '') + '</td></tr>';\n      }", "(r.removal_note ? ' (' + r.removal_note + ')' : '') + '</td></tr>';\n      }")],
  ['the window names a reason the database refuses', rep('pp-dental.js', "['patient', 'طلب المريض']", "['request', 'طلب المريض']")],
  ['the file words a reason differently', rep(P, "patient: 'طلب المريض'", "patient: 'رغبة المريض'")],
  ['a reason without English', rep('i18n-en.js', "'ألم أو خدر مستمر': 'Persistent pain or numbness', ", '')],
  ['the removal note is not escaped', rep(P, "imfEsc(x.note)", "x.note")],
  ['the removed section is not drawn', rep(P, 'data-imf-sec="removed"', 'data-imf-sec="sites"')],
  ['the chart status is read from WHOLE only', rep(P, "(sm.__status && sm.__status[sf]) || 'completed'", "(sm.__status && sm.__status.WHOLE) || 'completed'")],
  ['the chart ignores the removal', rep('pp-implant-svc.js', "if (!r || String(r.tooth_num) !== tn || !r.removed_at) return;", "return;")],
  /* ── ج4-ب ── */
  ['a planned implant is on the patient card', rep(P, "if (!f.chart || !f.stage || f.stage === 'planned' || f.stage === 'referred') return;", "if (!f.chart || !f.stage || f.stage === 'referred') return;")],
  ['a referred implant is on the patient card', rep(P, "if (!f.chart || !f.stage || f.stage === 'planned' || f.stage === 'referred') return;", "if (!f.chart || !f.stage || f.stage === 'planned') return;")],
  ['a planned abutment is on the card', rep(P, "var mine = function (e) { return !e.kid && e.status === 'completed' &&", "var mine = function (e) { return !e.kid &&")],
  ['the removed implant\'s materials stay on the card', rep(P, "&& (!lastRm || (e.date && e.date >= lastRm)); };", "; };")],
  ['an earlier implant\'s abutment is on the card', rep(P, "if (e.kind === 'abutment' && mine(e) && (!f.since || !e.ms || e.ms >= f.since)) abut =", "if (e.kind === 'abutment' && e.status === 'completed') abut =")],
  ['the crown is listed as a material', rep(P, "var IMF_PASS_MATS = { socket: 1, graft: 1, membrane: 1, sinus: 1, soft: 1 };", "var IMF_PASS_MATS = { socket: 1, graft: 1, membrane: 1, sinus: 1, soft: 1, crown: 1 };")],
  ['the socket graft is left off the card', rep(P, "var IMF_PASS_MATS = { socket: 1, graft: 1, membrane: 1, sinus: 1, soft: 1 };", "var IMF_PASS_MATS = { graft: 1, membrane: 1, sinus: 1, soft: 1 };")],
  ['the card drops the lot', rep(P, "ref: String(r.ref_no || ''), lot: String(r.lot_no || ''),", "ref: String(r.ref_no || ''), lot: '',")],
  ['the card carries the torque', rep(P, "loaded: imfYmd(r.loaded_at), prov:", "loaded: imfYmd(r.loaded_at), torque_ncm: r.torque_ncm, prov:")],
  ['the card names no dentist', rep(P, "prov: f.cur ? f.cur.provider_id : null, abut: abut,", "prov: null, abut: abut,")],
  ['an implant with no record is dropped from the card', rep(P, "    rows.push({ n: f.n, side: Math.floor(f.n / 10),", "    if (!f.log.length) return;\n    rows.push({ n: f.n, side: Math.floor(f.n / 10),")],
  ['the card buttons show with no placed implant', rep(P, "acts.hidden = !!window.__historyMode || !imfPassport(model).length;", "acts.hidden = !!window.__historyMode;")],
  ['the card buttons show in the historical view', rep(P, "acts.hidden = !!window.__historyMode || !imfPassport(model).length;", "acts.hidden = !imfPassport(model).length;")],
  ['the patient name is not escaped on the card', rep(P, "</strong> ' + imfEsc(pName) + '</div>'", "</strong> ' + pName + '</div>'")],
  ['a field value is not escaped on the card', rep(P, "(val ? imfEsc(val) : '—')", "(val ? val : '—')")],
  ['the card prints from a timer', rep(P, "  window.print();   /* متزامنةٌ داخل النقرة", "  setTimeout(function () { window.print(); }, 0);   /* متزامنةٌ داخل النقرة")],
  ['the card buttons are write handlers', rep('scripts/check-mirrors.js', "const PP_READ = ['imfPrintCard' /* ج4-ب: بطاقةُ الزرعة للمريض — طباعةٌ ونسخ، قراءةٌ صرفة */, 'imfCopyCard', ", "const PP_READ = [")],
  /* ── ج4-أ ── */
  ['a bone type the database refuses', rep('pp-dental.js', "var IMPLANT_BONE = ['D1', 'D2', 'D3', 'D4'];", "var IMPLANT_BONE = ['D1', 'D2', 'D3', 'D4', 'D5'];")],
  ['a timing the database refuses', rep('pp-dental.js', "['delayed', 'زرع متأخر', 'Delayed placement']", "['late', 'زرع متأخر', 'Delayed placement']")],
  ['the window offers a stage the database refuses', rep('patient-profile.html', '<option value="two">مرحلتان (زرعة مدفونة)</option>', '<option value="2">مرحلتان (زرعة مدفونة)</option>')],
  ['the surgery line drops the uncovering ISQ', rep('pp-dental.js', "  if (i2 !== null) p.push(", "  if (false) p.push(")],
  ['a surgery part without English', rep('pp-dental.js', "<span data-en=\"Bone ' + r.bone_type + '\">", "<span>")],
  ['an unknown bone type is drawn', rep('pp-dental.js', "if (IMPLANT_BONE.indexOf(r.bone_type) >= 0) p.push(", "if (r.bone_type) p.push(")],
  ['zero torque is accepted', rep('pp-dental.js', "tv <= 0 || tv > 150", "tv < 0 || tv > 150")],
  ['torque has no ceiling', rep('pp-dental.js', "tv <= 0 || tv > 150", "tv <= 0")],
  ['a fractional ISQ is accepted', rep('pp-dental.js', "Math.floor(v) === v && v >= 1 && v <= 100", "v >= 1 && v <= 100")],
  ['ISQ above 100 is accepted', rep('pp-dental.js', "Math.floor(v) === v && v >= 1 && v <= 100", "Math.floor(v) === v && v >= 1")],
  ['the uncovering ISQ is not validated', rep('pp-dental.js', "var bv = isq(b); if (isNaN(bv)) return { ok: false, msg: '⚠️ ISQ رقم صحيح بين 1 و100' }; out.isq_uncover = bv;", "out.isq_uncover = Number(b);")],
  ['an empty form counts as a detail', rep('pp-dental.js', "if (v[IMPLANT_DETAIL_COLS[i]] !== null) return true; return false; }", "if (v[IMPLANT_DETAIL_COLS[i]] !== undefined) return true; return false; }")],
  ['a value outside the list is saved', rep('pp-dental.js', "out.bone_type = IMPLANT_BONE.indexOf(bone) >= 0 ? bone : null;", "out.bone_type = bone || null;")],
  ['any save error drops the surgery details', rep('pp-dental.js', " && /column|schema cache/i.test(m);", ";") ],
  ['a constraint error drops the surgery details', rep('pp-dental.js', "return IMPLANT_DETAIL_COLS.some(function (c) { return m.indexOf(c) !== -1; }) && /column|schema cache/i.test(m);", "return /implant_log/.test(m);")],
  ['an invalid value is written', rep('pp-dental.js', "  if (!det.ok) { showToast(det.msg); return; }\n", '')],
  ['an edit is not scoped to the patient', rep('pp-dental.js', ".update(body).eq('id', editId).eq('owner_id', currentUser.id).eq('patient_id', patientId)", ".update(body).eq('id', editId).eq('owner_id', currentUser.id)")],
  ['an edit can move the record to another tooth', rep('pp-dental.js', "    var row = {\n      brand: brand || null,", "    var row = {\n      tooth_num: implantLogTooth,\n      brand: brand || null,")],
  ['no retry before the migration', rep('pp-dental.js', "    if (ins.error && _implantDetailColMissing(ins.error)) { noCols = true; ins = await send(false); }\n", '')],
  ['the «الزرعات» card hides the surgery line', rep('pp-dental.js', "          + _implantSurgLine(r)\n          + (r.notes ?", "          + (r.notes ?")],
  ['the implant file hides the surgery line', rep(P, "? _implantSurgLine(r) : '') + '</div>';", "? '' : '') + '</div>';")],
  ['the printed file hides the surgery line', rep('pp-core.js', "      if (_surg) html +=", "      if (false) html +=")],
  ['the surgery line mixes its numbers in Arabic text', rep('patient-profile.css', ".implant-surg-line span{unicode-bidi:isolate;}", "")],
  ['the timeline drops the lot', rep(P, "lot: String(s.implant_lot || '').trim(),", "lot: '',")],
  ['the lot is not trimmed', rep(P, "lot: String(s.implant_lot || '').trim(),", "lot: String(s.implant_lot || ''),")],
  ['the crown asks for a lot', rep('pp-implant-svc.js', "return ISV_KINDS.indexOf(kind) >= 0 && kind !== 'crown'; }", "return ISV_KINDS.indexOf(kind) >= 0; }")],
  ['a lot longer than the database takes', rep('pp-implant-svc.js', "var ISV_LOT_MAX = 60;", "var ISV_LOT_MAX = 80;")],
  ['no lot retry on a site service', rep('pp-implant-svc.js', "  if (rS.error && payload.implant_lot && /implant_lot/.test(", "  if (false && /implant_lot/.test(")],
  ['no lot retry on the socket graft', rep('pp-dental.js', "    if (rL.error && _toothPayload.implant_lot && /implant_lot/.test(", "    if (false && /implant_lot/.test(")],
  ['M285 is not in the bootstrap plan', rep('scripts/db-bootstrap.py', "    'migrations/285_implant_record_details.sql',", "    # 285")],
  ['a hint without English', rep('i18n-en.js', "    'وضع الزرعة': 'Placing the implant',\n", '')],
];
let bit = 0;
for (const [t, m] of MUT) { let r; try { r = run(m(LIVE)); } catch (e) { if (/anchor missing/.test(e.message)) { console.log('  ✗ ' + t + ': ' + e.message); continue; } r = [[false, 'threw']]; } if (r.some(x => !x[0])) bit++; else console.log('MUTANT SURVIVED: ' + t); }
console.log((bit === MUT.length && !bad.length ? '✅' : '❌') + ' prove-implant-file: ' + (R.length - bad.length) + '/' + R.length + ' · mutants ' + bit + '/' + MUT.length);
process.exit(bad.length || bit !== MUT.length ? 1 : 0);
