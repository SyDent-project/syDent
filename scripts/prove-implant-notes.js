#!/usr/bin/env node
/* M282 — ملاحظاتُ جولة الزرع ج1 (قرار المالك 19/12/2026): عقدٌ ومنطقٌ نقيّ. السلوكُ على الصفحات الحقيقية بـ
   scripts/dom-smoke/implant-svc/run.py (draw · guard · portal)، وعلى Postgres حقيقي بـscripts/implant-notes-db.sql.
   ١) الترحيل: portal_info = دالةُ M270 حرفياً إلا المفتاحَ 'site' (implant_site) في السابقة (+ عمودُه بالاستعلام الفرعي بعد
      العمود 8) وبنودِ الخطة وبنودِ البدائل — لا مالَ ولا ملاحظةَ جديدة · SECURITY DEFINER · STABLE · الصلاحياتُ نفسها ·
      قيدُ implant_mat يقبل جلسةَ سنٍّ بمفتاح socket-graft بأنواع الطعم الأربعة وحدها (وبحارس NULL) · اللقطةُ تطابقه ·
      db-bootstrap يطبّقها · قائمةُ الواجهة تطابق القيد.
   ٢) البوابة (portal.html في vm): whereOf يقرأ 'site' (سنٌّ دائم واحد) قبل الفك · غيرُه كما كان · نصٌّ لا HTML.
   ٣) تاجُ الزرعة: SyImplantSvc.crownOf (المنجزُ يغلب المخطّط · المتابعةُ وخدماتُ الموقع الأخرى ليست تاجاً · العرضُ التاريخي
      بتاريخه) و implantCrownView (الرسمُ القديم بلا وحدة، وللموجودة مسبقاً بلا جلسة تاج).
   ٤) صفحةُ العلاجات: isProtectedTreatment يحمي خدماتِ الموقع الموسومة و«حفاظ السنخ»، ونسخُ العيادة (custom_) تُحذف.
   --self-test: طفراتٌ تعضّ. */
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const ROOT = path.join(__dirname, '..');
const SELF = process.argv.includes('--self-test');
const M270 = 'migrations/270_portal_bridge_teeth.sql', M282 = 'migrations/282_implant_notes.sql';
const FILES = [M270, M282, 'portal.html', 'scripts/db-bootstrap.py', 'db/schema.sql', 'pp-implant-svc.js', 'pp-dental.js', 'treatments.html'];

function pickFn(src, name) {
  const i = src.indexOf('function ' + name + '('); if (i < 0) return '';
  let d = 0, j = src.indexOf('{', i);
  for (; j < src.length; j++) { if (src[j] === '{') d++; else if (src[j] === '}' && --d === 0) break; }
  return src.slice(i, j + 1);
}

function run(F) {
  const R = [];
  const ok = (c, m) => R.push([!!c, m]);

  /* ── ١) الترحيل ── */
  const fnOf = sql => { const i = sql.indexOf('CREATE OR REPLACE FUNCTION public.portal_info('); if (i < 0) return '';
    const e = 'GRANT EXECUTE ON FUNCTION public.portal_info(text) TO anon, authenticated;'; const j = sql.indexOf(e, i); return j < 0 ? '' : sql.slice(i, j + e.length); };
  const f270 = fnOf(F[M270]), f282 = fnOf(F[M282]);
  const back = f282
    .replace("'bridge', h.bridge_teeth, 'site', h.implant_site, 'units'", "'bridge', h.bridge_teeth, 'units'")
    .replace("                   s.bridge_teeth,        -- M270: خدمةٌ على جسرٍ قائم ⇒ أسنانُ الجسر (بعد العمود 8 أيضاً)\n                   s.implant_site         -- M282: خدمةٌ على موقع زرعة ⇒ سنُّ الموقع (بعد العمود 8 أيضاً)\n",
             "                   s.bridge_teeth         -- M270: خدمةٌ على جسرٍ قائم ⇒ أسنانُ الجسر (بعد العمود 8 أيضاً)\n")
    .replace("'bridge', s.bridge_teeth, 'site', s.implant_site, 'phase'", "'bridge', s.bridge_teeth, 'phase'")
    .replace("'bridge', lo.bridge_teeth, 'site', lo.implant_site, 'phase'", "'bridge', lo.bridge_teeth, 'phase'");
  ok(f270 && f282 && f282 !== f270 && back === f270, 'M282: portal_info is the M270 function literally — only the «site» key (history · plan items · alternatives) and its history column');
  ok((f282.match(/'site', (h|s|lo)\.implant_site/g) || []).length === 3, 'M282: the key rides history, plan items and alternatives items');
  ok(/LANGUAGE plpgsql SECURITY DEFINER STABLE SET search_path = public/.test(f282)
     && /REVOKE ALL ON FUNCTION public\.portal_info\(text\) FROM PUBLIC;\s+GRANT EXECUTE ON FUNCTION public\.portal_info\(text\) TO anon, authenticated;/.test(f282)
     && /^BEGIN;$/m.test(F[M282]) && /^COMMIT;$/m.test(F[M282]) && (F[M282].match(/^BEGIN;$/mg) || []).length === 1,
     'M282: SECURITY DEFINER · STABLE · search_path · same grants · one transaction');
  ok(/'migrations\/282_implant_notes\.sql',/.test(F['scripts/db-bootstrap.py'])
     && F['scripts/db-bootstrap.py'].indexOf("'migrations/281_implant_site_services.sql',") < F['scripts/db-bootstrap.py'].indexOf("'migrations/282_implant_notes.sql',"),
     'db-bootstrap applies M282 after M281');
  const con = (F[M282].match(/ADD CONSTRAINT ledger_sessions_implant_mat_valid\s+CHECK \(([\s\S]*?)\);\n/) || [])[1] || '';
  const flat = con.replace(/\s+/g, ' ');
  ok(/^implant_mat IS NULL OR \(implant_site IS NOT NULL AND implant_mat = ANY \(ARRAY\['autograft', 'allograft', 'xenograft', 'alloplast', 'resorbable', 'nonresorbable'\]\)\) OR \(implant_site IS NULL AND tooth_num IS NOT NULL AND treatment_key IS NOT NULL AND treatment_key = 'socket-graft' AND implant_mat = ANY \(ARRAY\['autograft', 'allograft', 'xenograft', 'alloplast'\]\)\)$/.test(flat),
     'M282: the type is accepted on a site session (six types) or on a «socket-graft» tooth session (the four graft types, NULL-safe key test) — nothing else');
  ok(/DROP CONSTRAINT IF EXISTS ledger_sessions_implant_mat_valid;/.test(F[M282]) && !/ADD COLUMN|DROP COLUMN|UPDATE |DELETE /.test(F[M282].slice(F[M282].indexOf('BEGIN;'), F[M282].indexOf('CREATE OR REPLACE FUNCTION'))),
     'M282: the constraint is replaced in place — no column and no data change');
  const snap = (F['db/schema.sql'].match(/CONSTRAINT "ledger_sessions_implant_mat_valid" CHECK .*\n/) || [''])[0];
  ok(/\("treatment_key" IS NOT NULL\) AND \("treatment_key" = 'socket-graft'::"text"\) AND \("implant_mat" = ANY \(ARRAY\['autograft'::"text", 'allograft'::"text", 'xenograft'::"text", 'alloplast'::"text"\]\)\)/.test(snap)
     && /\("implant_site" IS NOT NULL\) AND \("implant_mat" = ANY \(ARRAY\['autograft'::"text", 'allograft'::"text", 'xenograft'::"text", 'alloplast'::"text", 'resorbable'::"text", 'nonresorbable'::"text", 'abut_stock'::"text", 'abut_custom'::"text", 'abut_tibase'::"text", 'abut_multiunit'::"text", 'abut_temp'::"text"\]\)\)\)/.test(snap),
     'the schema snapshot carries the same constraint (the site list as M283 extended it: the five abutment types — the socket-graft branch unchanged)');
  /* قائمةُ الواجهة = قائمةُ القيد، والمفتاحُ نفسه بالكتالوج */
  const S = F['pp-implant-svc.js'];
  let mats = null, sockKey = null;
  try { const c = {}; vm.runInNewContext((S.match(/var ISV_MATS = \{[\s\S]*?\n\};/) || [''])[0] + '\n' + (S.match(/var ISV_SOCKET_KEY = [^\n]+/) || [''])[0] + '\nthis.M = ISV_MATS; this.K = ISV_SOCKET_KEY;', c); mats = c.M; sockKey = c.K; } catch (e) { mats = null; }
  ok(mats && mats.graft.map(x => x[0]).join() === 'autograft,allograft,xenograft,alloplast' && sockKey === 'socket-graft'
     && /treatment_key:'socket-graft', name:'طعم عظمي \(حفاظ سنخ\)'/.test(F['treatments.html']),
     'the graft list of the type field and the socket-graft key match the constraint and the catalogue');

  /* ── ٢) البوابة: whereOf في vm ── */
  const html = F['portal.html'];
  const fa = html.match(/var FULL_ARCH = [^\n]+\n/);
  const src = 'function esc(s){return String(s).replace(/[&<>"]/g,function(c){return {"&":"&amp;","<":"&lt;",">":"&gt;","\\"":"&quot;"}[c];});}\n'
    + (fa ? fa[0] : '') + pickFn(html, 'ptSupPlace') + '\n' + pickFn(html, 'whereOf') + '\nthis.whereOf = whereOf;';
  const ctx = {}; let W = null;
  try { vm.runInNewContext(src, ctx); W = ctx.whereOf; } catch (e) { W = null; }
  const w = it => { try { return W ? W(it) : null; } catch (e) { return 'ERR'; } };
  ok(w({ arch: 'L', site: '36' }) === 'موقع الزرعة 36' && w({ arch: 'U', site: '11', teeth: null, bridge: null }) === 'موقع الزرعة 11', 'portal: an implant-site service reads «موقع الزرعة 36»');
  ok(w({ arch: 'U' }) === 'الفك العلوي' && w({ arch: 'U', site: null }) === 'الفك العلوي' && w({ arch: 'U', teeth: '14,15' }) === 'الفك العلوي — الأسنان 14، 15', 'portal: ordinary jaw rows unchanged');
  ok(w({ arch: 'U', site: '<b>1</b>' }) === 'الفك العلوي' && w({ arch: 'L', site: '55' }) === 'الفك السفلي' && w({ arch: 'L', site: '36,37' }) === 'الفك السفلي' && w({ arch: 'L', site: '49' }) === 'الفك السفلي',
     'portal: a malformed / primary / multiple / impossible «site» is ignored (never HTML)');
  ok(w({ tooth: '14', site: '36' }) === 'سن 14' && w({ arch: 'U', bridge: '14,15,16' }) === 'جسر الأسنان 14، 15، 16', 'portal: tooth rows and bridge services unchanged');

  /* ── ٣) تاجُ الزرعة ── */
  const TR = { cr: { implant_svc: 'crown', target_part: 'arch' }, cr2: { implant_svc: 'crown', target_part: 'arch' }, gr: { implant_svc: 'graft', target_part: 'arch' }, tooth: { implant_svc: 'crown', target_part: 'whole' } };
  const mkC = (sessions, hist) => {
    const c = { sessions, window: { __historyMode: !!hist }, historyDate: hist || '', getTreatment: k => TR[k] || null,
      sessionTreatmentKey: x => x.treatment_key, isImplantKey: k => k === 'implant' };
    vm.runInNewContext("var ISV_KINDS = ['graft', 'membrane', 'sinus', 'soft', 'crown', 'other'];\n" + pickFn(S, 'isvKind') + '\n' + pickFn(S, 'isvSite') + '\n' + pickFn(S, 'isvSessionsOf') + '\n' + pickFn(S, 'isvImplantSince') + '\n' + pickFn(S, 'isvOnImplantOf') + '\n' + pickFn(S, 'isvCrownOf') + '\nthis.f = isvCrownOf;', c);   /* ج3: isvCrownOf = isvOnImplantOf(n, 'crown') */
    return n => { try { return c.f(n); } catch (e) { return 'ERR:' + e.message; } };
  };
  const ss = (o) => Object.assign({ id: 'S1', tooth_num: null, implant_site: '36', treatment_key: 'cr', status: 'completed', date: '2026-12-10', created_at: '2026-12-01T08:00:00Z', parent_id: null }, o);
  const j = x => JSON.stringify(x);
  ok(mkC([])(36) === null && mkC([ss({ treatment_key: 'gr' })])(36) === null && mkC([ss({ implant_site: '26' })])(36) === null,
     'crown: none without a crown session on that site (a graft, or a crown on another site, is not one)');
  ok(j(mkC([ss({ status: 'planned' })])(36)) === j({ st: 'planned', key: 'cr', id: 'S1' }) && j(mkC([ss({})])(36)) === j({ st: 'completed', key: 'cr', id: 'S1' }), 'crown: planned and completed read from the session');
  ok(j(mkC([ss({ status: 'planned', treatment_key: 'cr2' }), ss({})])(36)) === j({ st: 'completed', key: 'cr', id: 'S1' }) && j(mkC([ss({ status: 'planned', treatment_key: 'cr2' }), ss({ status: 'planned' })])(36)) === j({ st: 'planned', key: 'cr2', id: 'S1' }),
     'crown: a completed crown wins over a newer planned one; among planned the newest (first) wins');
  ok(mkC([ss({ parent_id: 'B1' })])(36) === null && mkC([ss({ treatment_key: 'tooth' })])(36) === null && mkC([ss({ tooth_num: '36' })])(36) === null && mkC([ss({ treatment_key: 'gone' })])(36) === null,
     'crown: a follow-up visit, an untagged or deleted treatment and a tooth session never draw a crown');
  ok(mkC([ss({})], '2026-12-09')(36) === null && j(mkC([ss({})], '2026-12-10')(36)) === j({ st: 'completed', key: 'cr', id: 'S1' })
     && mkC([ss({ status: 'planned', created_at: '2026-12-05T08:00:00Z', date: '2026-12-20' })], '2026-12-04')(36) === null
     && j(mkC([ss({ status: 'planned', created_at: '2026-12-05T08:00:00Z', date: '2026-12-20' })], '2026-12-05')(36)) === j({ st: 'planned', key: 'cr', id: 'S1' }),
     'crown: the history view shows the crown from its own day on (completed by its date, planned by the day it was planned)');
  /* مراجعة ج1: تاجٌ أقدمُ من جلسة الزرعة الحالية على السن تاجُ زرعةٍ سابقة — لا يُرسم على الجديدة */
  const imp = (o) => Object.assign({ id: 'I', tooth_num: '36', implant_site: null, treatment_key: 'implant', status: 'completed', date: '2026-12-01', created_at: '2026-12-01T08:00:00+00:00', parent_id: null }, o);
  const crn = (at, o) => ss(Object.assign({ created_at: at }, o || {}));
  ok(mkC([crn('2026-11-01T08:00:00+00:00'), imp({})])(36) === null && j(mkC([crn('2026-12-02T08:00:00+00:00'), imp({})])(36)) === j({ st: 'completed', key: 'cr', id: 'S1' })
     && j(mkC([crn('2026-12-01T08:00:00+00:00'), imp({})])(36)) === j({ st: 'completed', key: 'cr', id: 'S1' }),
     'crown: one recorded before the current implant session is a previous implant\'s crown (not drawn); one recorded with or after it draws');
  ok(j(mkC([crn('2026-11-01T08:00:00+00:00')])(36)) === j({ st: 'completed', key: 'cr', id: 'S1' })
     && j(mkC([crn('2026-11-01T08:00:00+00:00'), imp({ tooth_num: '26' })])(36)) === j({ st: 'completed', key: 'cr', id: 'S1' })
     && j(mkC([crn('2026-11-01T08:00:00+00:00'), imp({ parent_id: 'B' })])(36)) === j({ st: 'completed', key: 'cr', id: 'S1' })
     && j(mkC([crn('2026-11-01T08:00:00+00:00'), imp({ treatment_key: 'filling' })])(36)) === j({ st: 'completed', key: 'cr', id: 'S1' }),
     'crown: an implant with no session of its own, another tooth\'s implant, a follow-up visit and another treatment set no cut-off');
  ok(mkC([crn('2026-11-15T08:00:00+00:00'), imp({ created_at: '2026-11-01T08:00:00+00:00' }), imp({ id: 'I2', created_at: '2026-12-01T08:00:00+00:00' })])(36) === null
     && j(mkC([crn('2026-11-01T08:00:00+00:00', { status: 'planned' }), crn('2026-12-05T08:00:00+00:00', { id: 'S2', status: 'planned' }), imp({})])(36)) === j({ st: 'planned', key: 'cr', id: 'S2' }),
     'crown: the newest implant session sets the cut-off, and it applies to planned crowns too');
  const D = F['pp-dental.js'];
  const cv = (mod, st) => { const c = { window: mod === undefined ? {} : { SyImplantSvc: { crownOf: () => mod } }, teethMap: {}, isBridgeKey: () => false, IMPLANT_RETAINER_SURFACE: 'BRIDGE' }; vm.runInNewContext(pickFn(D, 'implantCrownView') + '\nthis.f = implantCrownView;', c); try { return JSON.stringify(c.f(36, st)); } catch (e) { return 'ERR'; } };
  ok(cv(undefined, 'completed') === j({ old: true, crown: null }), 'view: without the services module the old drawing stays');
  ok(cv(null, 'completed') === j({ old: false, crown: null }) && cv(null, 'planned') === j({ old: false, crown: null }) && cv(null, 'referred') === j({ old: false, crown: null }),
     'view: a placed, planned or referred implant with no crown session is drawn without a crown');
  ok(cv(null, 'existing_other') === j({ old: true, crown: null }) && cv(null, 'existing_current') === j({ old: true, crown: null }) && cv(null, 'existing') === j({ old: true, crown: null }),
     'view: an implant recorded as already present keeps the old crown when no crown session exists');
  ok(cv({ st: 'planned', key: 'cr' }, 'existing_other') === j({ old: false, crown: { st: 'planned', key: 'cr' } }) && cv({ st: 'completed', key: 'cr' }, 'completed') === j({ old: false, crown: { st: 'completed', key: 'cr' } }),
     'view: a crown session always decides the crown');
  ok(/var _icv = implantCrownView\(num, _iStat\)/.test(D) && /implantCrownView\(num, \(sm\.__status && sm\.__status\.WHOLE\) \|\| 'completed'\)/.test(D)
     && /class="implant-crown-none"[^\n]*clip-path="url\(#cclip/.test(D) && /class="implant-crown" data-crown="completed"[^\n]*clip-path="url\(#cclip/.test(D),
     'view: both chart views read the one helper, and every crown path keeps the clip the denture layer hides by');

  /* ── ٤) الحماية من الحذف ── */
  const T = F['treatments.html'];
  let P = null;
  try { const c = {}; vm.runInNewContext('function isRootPostDefault(){return false;}\nfunction isSpacerTreatment(){return false;}\n' + pickFn(T, 'isProtectedTreatment') + '\nthis.f = isProtectedTreatment;', c); P = c.f; } catch (e) { P = null; }
  const pr = t => { try { return P ? P(t) : null; } catch (e) { return 'ERR'; } };
  ok(['implant-crown', 'implant-bone-graft', 'implant-membrane', 'sinus-lift-open', 'sinus-lift-closed', 'implant-soft-graft'].every(k => pr({ treatment_key: k, target_part: 'arch', implant_svc: 'x', category: 'implantology', name: k }) === true)
     && pr({ treatment_key: 'socket-graft', target_part: 'whole', category: 'surgical', name: 'طعم عظمي (حفاظ سنخ)' }) === true,
     'treatments: the tagged site services and the socket graft are protected from deletion');
  ok(pr({ treatment_key: 'custom_1', target_part: 'arch', implant_svc: 'graft', category: 'implantology', name: 'نسخة' }) === false
     && pr({ treatment_key: 'whitening', target_part: 'arch', implant_svc: null, category: 'cosmetic', name: 'تبييض' }) === false
     && pr({ treatment_key: 'x', target_part: 'whole', implant_svc: 'graft', category: 'surgical', name: 'y' }) === false
     && pr({ treatment_key: 'filling', target_part: 'surface', category: 'restorative', name: 'حشوة' }) === false,
     'treatments: a clinic copy, an untagged jaw treatment and an ordinary treatment stay deletable');
  ok(pr({ treatment_key: 'implant', target_part: 'implant', category: 'implantology', name: 'زراعة' }) === true && pr({ treatment_key: 'extracted', target_part: 'extraction', category: 'surgical', name: 'قلع' }) === true,
     'treatments: the earlier protected set is unchanged');
  return R;
}

const F = {};
for (const f of FILES) F[f] = fs.readFileSync(path.join(ROOT, f), 'utf8');
const R = run(F), bad = R.filter(r => !r[0]);
if (!SELF) {
  bad.forEach(r => console.log('FAIL', r[1]));
  console.log((bad.length ? '❌' : '✅') + ' prove-implant-notes: ' + (R.length - bad.length) + '/' + R.length);
  process.exit(bad.length ? 1 : 0);
}
const rep = (file, a, b) => G => { if (G[file].indexOf(a) === -1) throw new Error('mutant anchor missing: ' + a.slice(0, 60)); const o = Object.assign({}, G); o[file] = G[file].replace(a, b); return o; };
const MUT = [
  ['history drops the key', rep(M282, "'site', h.implant_site, ", '')],
  ['plan items drop the key', rep(M282, "'site', s.implant_site, ", '')],
  ['alternatives drop the key', rep(M282, "'site', lo.implant_site, ", '')],
  ['a note leaks with the key', rep(M282, "'site', s.implant_site, ", "'site', s.implant_site, 'notes', s.notes, ")],
  ['history column before 8 (ORDER BY 8 moves)', rep(M282, "      FROM (SELECT s.type, s.tooth_num,", "      FROM (SELECT s.implant_site, s.type, s.tooth_num,")],
  ['grant to PUBLIC', rep(M282, 'REVOKE ALL ON FUNCTION public.portal_info(text) FROM PUBLIC;', 'GRANT EXECUTE ON FUNCTION public.portal_info(text) TO PUBLIC;')],
  ['bootstrap skips M282', rep('scripts/db-bootstrap.py', "'migrations/282_implant_notes.sql',", "'migrations/282_x.sql',")],
  ['the NULL-key hole', rep(M282, "AND treatment_key IS NOT NULL AND treatment_key = 'socket-graft'", "AND treatment_key = 'socket-graft'")],
  ['a membrane type on a tooth session', rep(M282, "             AND implant_mat = ANY (ARRAY['autograft', 'allograft', 'xenograft', 'alloplast'])));", "             AND implant_mat = ANY (ARRAY['autograft', 'allograft', 'xenograft', 'alloplast', 'resorbable'])));")],
  ['the type on any tooth session', rep(M282, " AND treatment_key IS NOT NULL AND treatment_key = 'socket-graft'\n", "\n")],
  ['the snapshot keeps the old constraint', rep('db/schema.sql', ` OR (("implant_site" IS NULL) AND ("tooth_num" IS NOT NULL) AND ("treatment_key" IS NOT NULL) AND ("treatment_key" = 'socket-graft'::"text") AND ("implant_mat" = ANY (ARRAY['autograft'::"text", 'allograft'::"text", 'xenograft'::"text", 'alloplast'::"text"])))`, '')],
  ['the type field offers a type the constraint refuses', rep('pp-implant-svc.js', "['alloplast', 'طعم صنعي (Alloplast)']]", "['alloplast', 'طعم صنعي (Alloplast)'], ['dfdba', 'DFDBA']]")],
  ['another socket key', rep('pp-implant-svc.js', "var ISV_SOCKET_KEY = 'socket-graft';", "var ISV_SOCKET_KEY = 'socket';")],
  ['portal ignores the key', rep('portal.html', "  if (it.site && /^[1-4][1-8]$/.test(String(it.site)))", '  if (false)')],
  ['portal trusts any value', rep('portal.html', "/^[1-4][1-8]$/.test(String(it.site))", 'true')],
  ['portal reads the site before the tooth', rep('portal.html', "  if (it.tooth && /^\\d{2}(,\\d{2})+$/.test(String(it.tooth)))", "  if (it.site && /^[1-4][1-8]$/.test(String(it.site))) return 'موقع الزرعة ' + String(it.site);\n  if (it.tooth && /^\\d{2}(,\\d{2})+$/.test(String(it.tooth)))")],
  ['any site service is a crown', rep('pp-implant-svc.js', "    if (s.parent_id || isvKind(t) !== kind) continue;", "    if (s.parent_id) continue;")],
  ['a follow-up visit is a crown', rep('pp-implant-svc.js', "    if (s.parent_id || isvKind(t) !== kind) continue;", "    if (isvKind(t) !== kind) continue;")],
  ['planned wins over completed', rep('pp-implant-svc.js', "    if (st === 'completed') return o;", "    if (st === 'completed' && !plan) plan = o;")],
  ['the oldest planned wins', rep('pp-implant-svc.js', "    if (st === 'planned' && !plan) plan", "    if (st === 'planned') plan")],
  ['a new implant inherits the old crown', rep('pp-implant-svc.js', "if (born && born < since) continue; }", "}")],
  ['the oldest implant session sets the cut-off', rep('pp-implant-svc.js', "    if (ms > best) best = ms;", "    if (!best || ms < best) best = ms;")],
  ['a follow-up visit of the implant moves the cut-off', rep('pp-implant-svc.js', "    if (!s || s.parent_id || String(s.tooth_num || '') !== tn) return;", "    if (!s || String(s.tooth_num || '') !== tn) return;")],
  ['any tooth\'s implant sets the cut-off', rep('pp-implant-svc.js', "    if (!s || s.parent_id || String(s.tooth_num || '') !== tn) return;", "    if (!s || s.parent_id) return;")],
  ['any treatment on the tooth sets the cut-off', rep('pp-implant-svc.js', "    if (typeof isImplantKey !== 'function' || !isImplantKey(k)) return;", "")],
  ['history ignores the date', rep('pp-implant-svc.js', "      if (d && d > hist) continue;", "")],
  ['history dates a planned crown by its visit date', rep('pp-implant-svc.js', "(st === 'planned' ? (s.created_at || s.date) : s.date)", "(s.date)")],
  ['no module ⇒ no crown', rep('pp-dental.js', "  if (c === undefined) return { old: true, crown: null };", "  if (c === undefined) c = null;")],
  ['an existing implant loses its crown', rep('pp-dental.js', "  if (!c && st !== 'completed' && st !== 'planned' && st !== 'referred') return { old: true, crown: null };\n", "")],
  ['a referred implant keeps the old crown', rep('pp-dental.js', " && st !== 'planned' && st !== 'referred') return { old: true", " && st !== 'planned') return { old: true")],
  ['the occlusal view decides by itself', rep('pp-dental.js', "var _oicv = isImplant ? implantCrownView(num, (sm.__status && sm.__status.WHOLE) || 'completed') : null;", "var _oicv = isImplant ? { old: false, crown: null } : null;")],
  ['the empty crown escapes the denture layer', rep('pp-dental.js', `stroke-dasharray="3.5 3" stroke-linejoin="round" clip-path="url(#cclip' + gid + ')"/>'`, `stroke-dasharray="3.5 3" stroke-linejoin="round"/>'`)],
  ['the site services are deletable', rep('treatments.html', "  if (key === 'socket-graft' || (!!t.implant_svc && tp === 'arch')) return true;", "  if (key === 'socket-graft') return true;")],
  ['the socket graft is deletable', rep('treatments.html', "  if (key === 'socket-graft' || (!!t.implant_svc && tp === 'arch')) return true;", "  if (!!t.implant_svc && tp === 'arch') return true;")],
  ['a clinic copy is protected', rep('treatments.html', "  if (/^custom_/.test(t.treatment_key || '')) return false;\n", "  if (!!t.implant_svc && (t.target_part || '') === 'arch') return true;\n  if (/^custom_/.test(t.treatment_key || '')) return false;\n")],
  ['a tagged tooth treatment is protected', rep('treatments.html', "(!!t.implant_svc && tp === 'arch')) return true;", "(!!t.implant_svc)) return true;")],
];
let bit = 0;
for (const [t, m] of MUT) { let r; try { r = run(m(F)); } catch (e) { console.log('  ✗ ' + t + ': ' + e.message); continue; } if (r.some(x => !x[0])) bit++; else console.log('MUTANT SURVIVED: ' + t); }
console.log((bit === MUT.length ? '✅' : '❌') + ' prove-implant-notes: ' + R.filter(r => r[0]).length + '/' + R.length + ' · mutants ' + bit + '/' + MUT.length);
process.exit(bad.length || bit !== MUT.length ? 1 : 0);
