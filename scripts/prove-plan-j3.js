#!/usr/bin/env node
/* ج3 (M239 · M240) — البوابةُ والموافقاتُ ومودالُ الإكمال تقرأ البدائلَ مجموعةً مجموعة.
   ١) عقدُ الهجرتين: portal_info = دالةُ M217 حرفياً إلا كتلةَ الخطة · _consent_sync = دالةُ M225 حرفياً إلا شرطَي البديل ·
      _plan_open_groups داخليةٌ بلا صلاحية (لا anon ولا authenticated) وقاعدتُها قاعدةُ بطاقة المريض.
   ٢) البوابة (portal.html في vm): المعتمدُ ثم «🔀 بدائل بانتظار قرارك» مشكلةً مشكلة · «⭐ يوصي به طبيبك» · إجماليُّ كل خيار ·
      «الإجمالي التقديري من … إلى …» لكل عملة · خادمٌ قديم (بلا groups) ⇒ التنبيهُ القديم · الهروب.
   ٣) مودالُ إكمال الموعد: «🔀 خيار أ/ب» للبند المشترك · ٤) الإنكليزية.
   (السلوكُ الحيّ على Postgres 16 حقيقي جُرِّب خارج هذا الملف — انظر رسالةَ الإصدار.)
   --self-test: طفراتٌ تعضّ. */
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const ROOT = path.join(__dirname, '..');
const SELF = process.argv.includes('--self-test');

function run(F) {
  const R = [];
  const ok = (c, m) => R.push([!!c, m]);
  const M = f => F['migrations/' + f];
  const strip = s => s.replace(/--[^\n]*/g, '');
  const fnOf = (sql, name, endTok) => { const i = sql.indexOf('CREATE OR REPLACE FUNCTION public.' + name + '('); if (i < 0) return ''; const j = sql.indexOf(endTok, i); return sql.slice(i, j + endTok.length); };
  const PB = '  -- ── plan', PE = "    v_out := v_out || jsonb_build_object('plan', v_plan);";
  const planBlock = s => { const i = s.indexOf(PB), j = s.indexOf(PE, i); return (i < 0 || j < 0) ? null : s.slice(i, j); };

  /* ── ١) العقد ── */
  const m239 = M('239_plan_groups_portal.sql') || '', m240 = M('240_plan_groups_consent.sql') || '';
  const pi239 = fnOf(m239, 'portal_info', 'END; $$;'), pi217 = fnOf(M('217_portal_history_followups.sql') || '', 'portal_info', 'END; $$;');
  const b239 = planBlock(pi239), b217 = planBlock(pi217);
  ok(b239 && b217 && pi239.replace(b239, b217).replace("  v_open   TEXT[];   -- M239: open alternatives groups (replaces v_opts)\n", "  v_opts   INT;\n") === pi217,
    'M239: portal_info is the M217 function literally — only the plan block and its one variable change');
  const pb = strip(b239 || '');
  ok(/v_open := public\._plan_open_groups\(v\.owner_id, v\.patient_id\);/.test(pb) && /'pending_options', cardinality\(v_open\) > 0/.test(pb)
    && (pb.match(/AND NOT \(COALESCE\(s\.plan_option, 0\) BETWEEN 1 AND 3 AND COALESCE\(s\.plan_group::text, 'P'\) = ANY \(v_open\)\)/g) || []).length === 2,
    'M239: items and totals = everything planned except alternatives of open groups; pending_options = an open group exists');
  ok(/WHERE o = r\.plan_option OR \(COALESCE\(r\.plan_also, 0\) & \(1 << \(o - 1\)\)\) <> 0/.test(pb) && /AND s\.plan_option BETWEEN 1 AND 3 AND COALESCE\(s\.plan_group::text, 'P'\) = ANY \(v_open\)/.test(pb)
    && /'rec', CASE WHEN EXISTS \(SELECT 1 FROM opt WHERE opt\.gk = grp\.gk AND opt\.o = grp\.rec0\) THEN grp\.rec0 END/.test(pb) && /ORDER BY \(grp\.gk = 'P'\) DESC, grp\.first/.test(pb)
    && !/'gk',|'plan_group'|'id', /.test(pb),
    'M239: groups — a shared item counts for each of its letters · recommended only while its letter exists · legacy group first · no group id leaves the server');
  ok(/AND COALESCE\(s\.status, 'completed'\) = 'planned' AND s\.parent_id IS NULL/.test(pb) && (pb.match(/s\.parent_id IS NULL/g) || []).length === 3,
    'M239: planned rows only, follow-up visits never (items · totals · groups)');
  const hp = fnOf(m239, '_plan_open_groups', '$$;');
  ok(/RETURNS TEXT\[\]\s+LANGUAGE sql STABLE SET search_path = public/.test(hp) && !/SECURITY DEFINER/.test(hp)
    && /REVOKE ALL ON FUNCTION public\._plan_open_groups\(uuid, uuid\) FROM PUBLIC, anon, authenticated;/.test(m239) && !/GRANT[^;]*_plan_open_groups/.test(m239),
    'M239: _plan_open_groups is internal — invoker, STABLE, no grant to anyone (only the definer functions call it)');
  ok(/WHERE o = s\.plan_option OR \(COALESCE\(s\.plan_also, 0\) & \(1 << \(o - 1\)\)\) <> 0/.test(hp) && /AND COALESCE\(s\.status, 'completed'\) = 'planned' AND s\.parent_id IS NULL/.test(hp)
    && /HAVING count\(DISTINCT l\.o\) > 1/.test(hp) && /COALESCE\(s\.plan_group::text, 'P'\)/.test(hp),
    'M239: an open group = ≥2 distinct letters (plan_option + plan_also) among planned non-follow-up rows of one group (legacy rows = «P») — the patient-card rule');
  ok(/LANGUAGE plpgsql SECURITY DEFINER STABLE SET search_path = public/.test(pi239) && !/\b(INSERT\s+INTO|UPDATE\s+public\.|DELETE\s+FROM|TRUNCATE)\b/i.test(strip(pi239))
    && /REVOKE ALL ON FUNCTION public\.portal_info\(text\) FROM PUBLIC;\s+GRANT EXECUTE ON FUNCTION public\.portal_info\(text\) TO anon, authenticated;/.test(m239),
    'M239: portal_info stays SECURITY DEFINER · STABLE · zero writes · same grants');
  const cs240 = fnOf(m240, '_consent_sync', 'END; $$;'), cs225 = fnOf(M('225_consent_planned_only.sql') || '', '_consent_sync', 'END; $$;');
  const back = cs240.replace("  v_open   TEXT[];   -- M239: open alternatives groups (replaces v_opts)\n", "  v_opts   INT;\n")
    .replace("  -- M239: an alternative is skipped only while ITS group is still open (≥2 letters) — not while any group anywhere is\n  v_open := public._plan_open_groups(p_owner, p_patient);",
      "  SELECT count(DISTINCT s.plan_option) INTO v_opts\n    FROM public.ledger_sessions s\n   WHERE s.doctor_id = p_owner AND s.patient_id = p_patient\n     AND COALESCE(s.status, 'completed') = 'planned' AND s.plan_option BETWEEN 1 AND 3;")
    .split("NOT (COALESCE(s.plan_option, 0) BETWEEN 1 AND 3 AND COALESCE(s.plan_group::text, 'P') = ANY (v_open))").join('(v_opts <= 1 OR s.plan_option IS NULL OR s.plan_option NOT BETWEEN 1 AND 3)');
  ok(cs240 && cs225 && back === cs225 && (cs240.match(/= ANY \(v_open\)/g) || []).length === 2 && !/v_opts/.test(strip(cs240)),
    'M240: _consent_sync is the live M225 function literally — both alternative tests now ask «is ITS group still open»');
  ok(/REVOKE ALL ON FUNCTION public\._consent_sync\(uuid, uuid\) FROM PUBLIC, anon, authenticated;/.test(m240) && m240.indexOf('clinic_settings') === -1 && m239.indexOf('_consent_sync(') === -1,
    'M240: same grants; the consent migration never names the settings table (prove-settings-once) and M239 does not define it');
  const boot = F['scripts/db-bootstrap.py'];
  ok(/'migrations\/238_plan_rec_rejected\.sql',[^\n]*\n    'migrations\/239_plan_groups_portal\.sql',[^\n]*\n    'migrations\/240_plan_groups_consent\.sql',/.test(boot), 'bootstrap: M239 then M240, right after M238');

  /* ── ٢) البوابة ── */
  const html = F['portal.html'];
  const load = (info) => {
    const script = html.slice(html.lastIndexOf('<script>') + 8, html.lastIndexOf('</script>'));
    const els = { app: { innerHTML: '' } };
    const ctx = { window: { supabase: { createClient: () => ({ rpc: async () => ({ data: null }) }) } }, document: { getElementById: id => els[id] || null, title: '' },
      location: { search: '' }, encodeURIComponent, Date, Array, Object, String, Number, Math, RegExp, JSON, Promise, console };
    vm.createContext(ctx); vm.runInContext(script, ctx);
    return ctx.sectionPlan(info);
  };
  const txt = h => h.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
  const P = {
    pending_options: true,
    items: [{ type: 'تاج', tooth: '46', cost: 250000, currency: 'SYP' }, { type: 'تنظيف', cost: 30000, currency: 'SYP', phase: 1 }],
    totals: [{ currency: 'SYP', total: 280000 }],
    groups: [{ rec: 2, options: [
      { o: 1, items: [{ type: 'قلع', tooth: '36', cost: 50000, currency: 'SYP' }, { type: 'زرعة', tooth: '36', cost: 900, currency: 'USD' }], totals: [{ currency: 'USD', total: 900 }, { currency: 'SYP', total: 50000 }] },
      { o: 2, items: [{ type: 'قلع', tooth: '36', cost: 50000, currency: 'SYP' }, { type: 'جسر', tooth: '35,36,37', units: 3, cost: 600000, currency: 'SYP' }], totals: [{ currency: 'SYP', total: 650000 }] }] }]
  };
  const h1 = load(P), t1 = txt(h1);
  ok(/تاج/.test(t1) && /إجمالي المعتمد 280,000 ل\.س/.test(t1) && t1.indexOf('إجمالي المعتمد') < t1.indexOf('🔀 بدائل بانتظار قرارك') && !/خطتك تحوي أكثر من بديل/.test(t1),
    'portal: the adopted plan stays visible with its own total, alternatives come after it (one open tooth no longer hides the plan)');
  ok(/🦷 الأسنان 35، 36، 37 — يُختار واحد/.test(t1) && /🦷 السن 36 — يُختار واحد/.test(txt(load({ items: [], totals: [], groups: [{ options: [{ o: 1, items: [{ type: 'x', tooth: '36', cost: 1, currency: 'SYP' }], totals: [] }, { o: 2, items: [{ type: 'y', tooth: '36', cost: 1, currency: 'SYP' }], totals: [] }] }] }))) && (h1.match(/class="pl-opt/g) || []).length === 2 && /الخيار أ/.test(t1) && /الخيار ب ⭐ يوصي به طبيبك/.test(t1)
    && (h1.match(/pl-rec/g) || []).length === 1 && /class="pl-opt rec"/.test(h1),
    'portal: one box per problem titled by its teeth, one card per option, only the recommended one marked');
  ok(/إجمالي الخيار أ \(\$\) 900 \$/.test(t1) && /إجمالي الخيار أ \(ل\.س\) 50,000 ل\.س/.test(t1) && /إجمالي الخيار ب 650,000 ل\.س/.test(t1) && /جسر ×3 الأسنان 35، 36، 37/.test(t1),
    'portal: every option carries its own totals, per currency · a bridge row reads «الأسنان 35، 36، 37»');
  ok(/الإجمالي التقديري \(ل\.س\) من 330,000 إلى 930,000 ل\.س/.test(t1) && /الإجمالي التقديري \(\$\) من 0 إلى 900 \$/.test(t1),
    'portal: estimated total per currency = adopted + cheapest … dearest option of each open problem');
  const h2 = load({ pending_options: true, items: [], totals: [] }), t2 = txt(h2);
  ok(/خطتك تحوي أكثر من بديل بانتظار قرارك/.test(t2) && !/ل\.س|\$|🔀/.test(t2), 'portal: an older server (no «groups») keeps the old notice and shows no numbers');
  const h3 = load({ pending_options: false, items: P.items, totals: P.totals, groups: [] }), t3 = txt(h3);
  ok(/الإجمالي 280,000 ل\.س/.test(t3) && !/إجمالي المعتمد|🔀|التقديري/.test(t3), 'portal: nothing open ⇒ exactly the old plan card');
  const h4 = load({ pending_options: true, items: [], totals: [], groups: [{ rec: '<b>', options: [
    { o: 1, items: [{ type: '<img src=x onerror=1>', tooth: '<i>', cost: 10, currency: 'SYP' }], totals: [{ currency: 'SYP', total: 10 }] },
    { o: 3, items: [{ type: 'ب', cost: 10, currency: 'SYP' }], totals: [{ currency: 'SYP', total: 10 }] }] }] });
  ok(!/<img|<i>|<b>/.test(h4) && /&lt;img src=x onerror=1&gt;/.test(h4) && !/pl-rec/.test(h4) && /الإجمالي التقديري<\/span><span class="v">10 ل\.س/.test(h4) && /الخيار ج/.test(txt(h4)),
    'portal: clinic text escaped · a bogus recommended value marks nothing · equal bounds read as one figure');

  /* ── ٣) مودالُ إكمال الموعد ── */
  const at = F['appt-time.js'];
  const ctxA = {}; vm.createContext(ctxA);
  vm.runInContext(at.slice(at.indexOf('function _apptOptLbl'), at.indexOf('\n}\n', at.indexOf('function _apptOptLbl')) + 2), ctxA);
  ok(ctxA._apptOptLbl({ plan_option: 1 }) === '🔀 خيار أ' && ctxA._apptOptLbl({ plan_option: 1, plan_also: 2 }) === '🔀 خيار أ/ب' && ctxA._apptOptLbl({ plan_option: 2, plan_also: 4 }) === '🔀 خيار ب/ج',
    'appointments: the complete dialog names every letter of a shared item («خيار أ/ب»)');
  ok(/\.select\(_sesCols \+ ', plan_option, plan_also'\)/.test(F['appointments.html']) && /<div class="dcm-opt"[^']*'\s*\+ _apptOptLbl\(s\) \+ '<\/div>'/.test(at),
    'appointments: plan_also is read; the label is its own node (translated alone)');

  /* ── ٣ب) بصمةُ الموافقات: الخادمُ يحكم بالمجموعة وكل الحروف ⇒ البصمةُ تتغيّر بتغيّرها (مراجعة ج3) ── */
  { const cc = {}; vm.createContext(cc); const src = F['pp-consent.js'];
    const i = src.indexOf('function ppConsentPlanSig'); vm.runInContext(src.slice(i, src.indexOf('\n}\n', i) + 2), cc);
    const sig = list => { cc.sessions = list; return vm.runInContext('ppConsentPlanSig()', cc); };
    const base = [{ id: 'a', status: 'planned', treatment_key: 'ext', plan_option: 1, plan_also: null, plan_group: 'g1' }];
    ok(sig(base) !== sig([Object.assign({}, base[0], { plan_also: 4 })]) && sig(base) !== sig([Object.assign({}, base[0], { plan_group: 'g2' })])
      && sig(base) === sig([Object.assign({}, base[0], { plan_rec: 2, cost: 5 })]) && sig([Object.assign({}, base[0], { status: 'completed' })]) === '',
      'consents: the patient card re-syncs when an item gains a letter or changes group (not on price or recommendation)'); }
  /* ── ٤) الإنكليزية ── */
  const c = { window: {} }; vm.createContext(c); vm.runInContext(F['i18n-en.js'], c);
  const D = c.window.SyI18nDict, PT = c.window.SyI18nPatterns;
  const tr = s => { if (D[s] != null) return D[s]; for (const p of PT) if (p[0].test(s)) return s.replace(p[0], p[1]); return null; };
  ok(tr('🔀 خيار أ/ب') === '🔀 Option A/B' && tr('🔀 خيار ج') === '🔀 Option C'
    && /^🔀 Some of these items belong to plan alternatives/.test(tr('🔀 بعض هذه البنود من خيارات خطة بديلة — بعد الإكمال افتح ملف المريض واعتمد الخيار لإزالة البدائل وتحديث المخطط.') || '')
    && /^🔀 Some of these items/.test(tr('🔀 بعض هذه البنود من خيارات خطة بديلة — بعد الإكمال افتح ملف المريض واعتمد الخيار لإزالة البدائل.') || ''),
    'English: the option label and both dialog notes');
  return R;
}

const FILES = ['portal.html', 'pp-consent.js', 'appt-time.js', 'appointments.html', 'i18n-en.js', 'scripts/db-bootstrap.py',
  'migrations/217_portal_history_followups.sql', 'migrations/225_consent_planned_only.sql', 'migrations/239_plan_groups_portal.sql', 'migrations/240_plan_groups_consent.sql'];
const LIVE = {}; FILES.forEach(f => { LIVE[f] = fs.readFileSync(path.join(ROOT, f), 'utf8'); });
const res = run(LIVE);
res.forEach(([c, m]) => { if (!c || process.env.VERBOSE) console.log((c ? '  ✓ ' : '  ✗ ') + m); });
const bad = res.filter(r => !r[0]).length;
if (!SELF) { console.log(bad ? '⛔ prove-plan-j3: ' + (res.length - bad) + '/' + res.length : '✅ prove-plan-j3: ' + res.length + '/' + res.length + ' توكيداً'); process.exit(bad ? 1 : 0); }
if (bad) { console.log('⛔ prove-plan-j3: الحالةُ الحيّة حمراء'); process.exit(1); }
const MUT = [
  ['migrations/239_plan_groups_portal.sql', "AND NOT (COALESCE(s.plan_option, 0) BETWEEN 1 AND 3 AND COALESCE(s.plan_group::text, 'P') = ANY (v_open))), '[]'::jsonb),", "), '[]'::jsonb),"],
  ['migrations/239_plan_groups_portal.sql', "WHERE o = r.plan_option OR (COALESCE(r.plan_also, 0) & (1 << (o - 1))) <> 0) l", "WHERE o = r.plan_option) l"],
  ['migrations/239_plan_groups_portal.sql', "          HAVING count(DISTINCT l.o) > 1) x;", "          HAVING count(DISTINCT l.o) > 0) x;"],
  ['migrations/239_plan_groups_portal.sql', "REVOKE ALL ON FUNCTION public._plan_open_groups(uuid, uuid) FROM PUBLIC, anon, authenticated;", "GRANT EXECUTE ON FUNCTION public._plan_open_groups(uuid, uuid) TO anon;"],
  ['migrations/239_plan_groups_portal.sql', "'rec', CASE WHEN EXISTS (SELECT 1 FROM opt WHERE opt.gk = grp.gk AND opt.o = grp.rec0) THEN grp.rec0 END,", "'rec', grp.rec0,"],
  ['migrations/239_plan_groups_portal.sql', "  IF v.revoked_at IS NOT NULL THEN", "  IF false THEN"],
  ['migrations/240_plan_groups_consent.sql', "                AND NOT (COALESCE(s.plan_option, 0) BETWEEN 1 AND 3 AND COALESCE(s.plan_group::text, 'P') = ANY (v_open))))", "                AND true))"],
  ['portal.html', "  if (p && p.pending_options && !groups.length) {", "  if (p && p.pending_options) {"],
  ['portal.html', "  var out = teeth.length ? [(teeth.length === 1 ? 'السن ' : 'الأسنان ') + teeth.join('، ')] : [];", "  var out = teeth.length ? ['الأسنان ' + teeth.join('، ')] : [];"],
  ['portal.html', "        var rec = g.rec === o.o;", "        var rec = !!g.rec;"],
  ['portal.html', "      add(lo, cur, Math.min.apply(null, vals)); add(hi, cur, Math.max.apply(null, vals));", "      add(lo, cur, Math.max.apply(null, vals)); add(hi, cur, Math.max.apply(null, vals));"],
  ['portal.html', "      var vals = (g.options || []).map(function(o){ var t = (o.totals || []).filter(function(x){ return x.currency === cur; })[0]; return t ? Number(t.total || 0) : 0; });", "      var vals = (g.options || []).filter(function(o){ return (o.totals || []).some(function(x){ return x.currency === cur; }); }).map(function(o){ return Number(o.totals.filter(function(x){ return x.currency === cur; })[0].total || 0); });"],
  ['portal.html', "  if (it.phase) sub.push('المرحلة ' + esc(it.phase));\n  return '<div class=\"pl-row\"><div class=\"pl-name\">' + esc(it.type || 'علاج')", "  if (it.phase) sub.push('المرحلة ' + esc(it.phase));\n  return '<div class=\"pl-row\"><div class=\"pl-name\">' + (it.type || 'علاج')"],
  ['portal.html', "    h += '<div class=\"total\"><span>' + (groups.length ? 'إجمالي المعتمد' : 'الإجمالي')", "    h += '<div class=\"total\"><span>' + ('الإجمالي')"],
  ['portal.html', "  if (it.tooth && /^\\d{2}(,\\d{2})+$/.test(String(it.tooth))) return", "  if (false) return"],
  ['pp-consent.js', " + ':' + (s.plan_also || '') + ':' + (s.plan_group || '')", ""],
  ['appt-time.js', "o === s.plan_option || ((s.plan_also || 0) & (1 << (o - 1)))", "o === s.plan_option"],
  ['appointments.html', ".select(_sesCols + ', plan_option, plan_also')", ".select(_sesCols + ', plan_option')"],
  ['i18n-en.js', "[/^🔀 خيار ([أبج](?:\\/[أبج])*)$/", "[/^🔀 خيار ([أبج])$/"],
];
let bit = 0;
MUT.forEach(([f, a, b], i) => {
  const F = Object.assign({}, LIVE);
  if (F[f].indexOf(a) < 0) { console.log('  ✗ طفرة ' + (i + 1) + ': المرساة غائبة بـ' + f); return; }
  F[f] = F[f].replace(a, b);
  let red; try { red = run(F).some(r => !r[0]); } catch (e) { red = true; }
  if (red) bit++; else console.log('  ✗ طفرة ' + (i + 1) + ' لا تعضّ: ' + f + ' :: ' + a.slice(0, 70));
});
console.log((bit === MUT.length ? '✅' : '⛔') + ' prove-plan-j3: ' + res.length + '/' + res.length + ' توكيداً · ' + bit + '/' + MUT.length + ' طفرة تعضّ');
process.exit(bit === MUT.length ? 0 : 1);
