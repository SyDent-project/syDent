/* مثبتُ نافذة «تبديل الموظف» (14/12/2026) — مستقل، على الملفات الحيّة، بطفرات تعضّ.
   (١) الاسم لا يلتحم بشارة الدور: الشارةُ صندوقٌ مستقلّ (inline-block) — كان «مرح»+«السكرتيرة» يُرسم «مرد».
   (٢) طبيبُ الأسنان يُعرض بلقب «د.» (المالكُ يحفظه باسمه؛ الأطباء محفوظون بلا لقب) — لا لمساعدٍ ولا سكرتيرة، ولا تكرار.
   (٣) نسيان رقم سرّ المالك: الطلبُ يُسجَّل ثم خروج؛ دخولٌ **جديد** (جلسةٌ غير جلسة الطلب) يعيد الجهاز للمالك
       ويفتح «تغيير رقم سرّي». الجلسةُ نفسها / طلبٌ منتهٍ / خروجٌ أُلغي ⇒ لا شيء يتغيّر.
   --self-test: كلُّ طفرةٍ لا بدّ أن تحمّر. */
'use strict';
const fs = require('fs'), vm = require('vm'), path = require('path');
const ROOT = path.join(__dirname, '..');
const read = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
let pass = 0, fail = 0;
const ok = (c, m) => { if (c) pass++; else { fail++; console.log('FAIL', m); } };
const base = { 'supabase-init.js': read('supabase-init.js'), 'employees.html': read('employees.html'),
  'audit-log.html': read('audit-log.html'), 'i18n-en.js': read('i18n-en.js') };
const between = (s, a, b) => { const i = s.indexOf(a), j = s.indexOf(b, i + 1); return (i < 0 || j < 0) ? '' : s.slice(i, j); };
const tok = sid => 'h.' + Buffer.from(JSON.stringify({ session_id: sid })).toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '') + '.s';

async function suite(F) {
  const I = F['supabase-init.js'];
  const modal = between(I, 'async function openSwitchModal() {', 'async function openSwitchModalLegacy()');

  /* (١) */
  ok(/'<span class="sd-opt-tag" style="color:var\(--text2,#8a9ab5\);font-size:11px;margin-right:8px;">' \+ escapeHtmlLock\(roleLabel\)/.test(modal), '(١) role badge is a tagged box');
  ok(/'<span class="sd-opt-tag" style="color:var\(--yellow/.test(modal), '(١) «no PIN» badge is a tagged box');
  ok(/'\.sd-lock-modal \.sd-opt \.sd-opt-tag\{display:inline-block;\}'/.test(I), '(١) the tag box is inline-block (breaks Arabic joining across the boundary)');

  /* (٢) */
  ok(/escapeHtmlLock\(staffDisplayName\(emp\)\)/.test(modal), '(٢) options show the display name');
  ok(/' ' \+ staffDisplayName\(curEmp\) \+ ' \('/.test(modal), '(٢) «current staff» line shows the display name');
  const rh = between(I, 'function refreshHeaderButton(btn) {', '// ── A11y enhancer for the lock modal');
  ok(/label = staffDisplayName\(emp\);/.test(rh) && /label = staffDisplayName\(empAny\) \+ ' \(معطّل\)';/.test(rh), '(٢) header pill + footer use the display name');
  const nameMod = between(I, 'window.SyDentName = (function () {', '  // Migration 107');
  const sdn = between(I, '  function staffDisplayName(emp) {', '  function getOwnerPersonName() {');
  const ctx = { window: {} }; vm.createContext(ctx);
  vm.runInContext(nameMod + '\n' + sdn + '\nthis.f = staffDisplayName;', ctx);
  const f = ctx.f;
  ok(f({ role: 'doctor', name: 'براء محمد', provider_type: 'doctor' }) === 'د. براء محمد', '(٢) dentist gets «د.»');
  ok(f({ role: 'doctor', name: 'براء محمد' }) === 'د. براء محمد', '(٢) dentist without a subtype (older rows) gets «د.»');
  ok(f({ role: 'doctor', name: 'د. براء محمد' }) === 'د. براء محمد' && f({ role: 'doctor', name: 'د براء' }) === 'د. براء', '(٢) a title already in the name is not doubled');
  ok(f({ role: 'doctor', name: 'دانا', provider_type: 'doctor' }) === 'د. دانا', '(٢) a name starting with «د» is not read as a title');
  ok(f({ role: 'doctor', name: 'سامر', provider_type: 'hygienist' }) === 'سامر' && f({ role: 'doctor', name: 'لينا', provider_type: 'assistant' }) === 'لينا', '(٢) assistants get no title');
  ok(f({ role: 'secretary', name: 'مرح' }) === 'مرح' && f({ role: 'owner', name: 'د. ايهم غنيم' }) === 'د. ايهم غنيم', '(٢) secretary unchanged · owner as stored');

  /* (٣) الواجهة */
  ok(/id="sdForgotOwner"/.test(modal) && /forgot\.style\.display = \(needPin && target\.role === 'owner'\) \? 'inline-block' : 'none';/.test(modal), '(٣) «forgot» link only when the owner\'s PIN is asked');
  ok(/addEventListener\('click', async function \(\) \{[\s\S]{0,300}await requestOwnerRecovery\(\)/.test(modal), '(٣) «sign out and continue» runs the request');
  ok(/try \{ if \(await completeOwnerRecovery\(\)\) return; \}/.test(between(I, 'async function autoInit()', 'presenceHeartbeat();')) &&
     I.indexOf('await completeOwnerRecovery()') > I.indexOf('await ensureOwnerEmployee();', I.indexOf('async function autoInit()')), '(٣) the first page after sign-in completes the recovery');
  const E = F['employees.html'];
  ok(/if \(action === 'owner-pin'\) \{[\s\S]{0,300}openOwnerPinModal\(\);/.test(E) && E.indexOf("if (action === 'owner-pin')") > E.indexOf("if (action && window.SyDentSub)"), '(٣) employees page opens «change my PIN» (after the read-only check)');
  ok(require('./audit-visible.js')(F, 'lock.owner_recovery', 'lock.owner_recovered'), '(٣) both events show under the «lock» filter');
  ok(F['i18n-en.js'].indexOf("'نسيت رقم سرّ المالك؟':") > 0 && F['i18n-en.js'].indexOf("'تسجيل الخروج والمتابعة':") > 0, '(٣) English strings present');

  /* (٣) السلوك على الكتلة الحيّة */
  const blk = between(I, '  const LS_OWNER_RECOVERY', '  // ── DOM guards');
  function rig(o) {
    const store = Object.assign({}, o.store || {});
    const st = { sess: o.sess === undefined ? { access_token: tok('S1') } : o.sess, now: o.now || 1e12, role: o.role || 'secretary',
      applied: null, logs: [], replaced: null, reset: 0, signedOut: 0 };
    const c = {
      JSON, String, Number, Buffer, atob: s => Buffer.from(s, 'base64').toString('binary'), console: { warn() {} },
      Date: { now: () => st.now },
      localStorage: { getItem: k => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); }, removeItem: k => { delete store[k]; } },
      window: { sb: { auth: { getSession: async () => ({ data: { session: st.sess } }), signOut: async () => { st.sess = null; } } },
        location: { replace: u => { st.replaced = u; }, href: '' },
        sbSignOut: o.cancel ? async () => {} : async () => { st.signedOut++; st.sess = null; } },
      getRole: () => st.role, getDoctorId: () => null, getEmployeeId: () => 'e-sec',
      loadEmployees: async () => [{ id: 'e-sec', role: 'secretary' }, { id: 'e-own', role: 'owner' }],
      applyRole: (r, d, e) => { st.applied = [r, d, e]; }, resetFails: () => { st.reset++; },
      logAudit: async (t, x) => { st.logs.push(t); }
    };
    vm.createContext(c);
    vm.runInContext(blk + '\nthis.req = requestOwnerRecovery; this.done = completeOwnerRecovery; this.K = LS_OWNER_RECOVERY;', c);
    return { c, st, store };
  }
  let r = rig({});
  let res = await r.c.req();
  const saved = JSON.parse(r.store[r.c.K] || 'null');
  ok(res.ok && r.st.signedOut === 1 && saved && saved.sid === 'S1' && r.st.logs[0] === 'lock.owner_recovery', '(٣) request: logged, stored with the current session id, signed out');
  r = rig({ cancel: true });
  res = await r.c.req();
  ok(!res.ok && res.reason === 'signout_cancelled' && !(r.c.K in r.store), '(٣) sign-out cancelled ⇒ no pending request');
  r = rig({ sess: null });
  res = await r.c.req();
  ok(!res.ok && !(r.c.K in r.store), '(٣) no session ⇒ nothing stored');

  const K = 'sydent.lock.ownerRecovery';
  r = rig({ store: { [K]: JSON.stringify({ sid: 'S1', at: 1e12 - 60000 }) }, sess: { access_token: tok('S2') } });
  ok(await r.c.done() === true && r.st.applied && r.st.applied[0] === 'owner' && r.st.applied[2] === 'e-own' && r.st.reset === 1 &&
     r.st.replaced === 'employees.html?action=owner-pin' && r.st.logs.indexOf('lock.owner_recovered') >= 0 && !(K in r.store), '(٣) new sign-in ⇒ owner mode, attempts reset, logged, «change my PIN»');
  r = rig({ store: { [K]: JSON.stringify({ sid: 'S1', at: 1e12 - 60000 }) }, sess: { access_token: tok('S1') } });
  ok(await r.c.done() === false && !r.st.applied && (K in r.store), '(٣) same session (token refresh) ⇒ nothing changes');
  r = rig({ store: { [K]: JSON.stringify({ sid: 'S1', at: 1e12 - 31 * 60000 }) }, sess: { access_token: tok('S2') } });
  ok(await r.c.done() === false && !r.st.applied && !(K in r.store), '(٣) expired request ⇒ a normal later sign-in keeps the device role');
  r = rig({ store: { [K]: JSON.stringify({ sid: 'S1', at: 1e12 + 3600000 }) }, sess: { access_token: tok('S2') } });
  ok(await r.c.done() === false && !r.st.applied, '(٣) a request dated in the future is not trusted');
  r = rig({ store: { [K]: JSON.stringify({ sid: 'S1', at: 1e12 - 60000 }) }, sess: null });
  ok(await r.c.done() === false && (K in r.store), '(٣) still signed out ⇒ the request waits');
  r = rig({ sess: { access_token: tok('S2') } });
  ok(await r.c.done() === false && !r.st.applied, '(٣) no request ⇒ an ordinary sign-in keeps the device role');
  r = rig({ store: { [K]: '{bad' }, sess: { access_token: tok('S2') } });
  ok(await r.c.done() === false && !(K in r.store), '(٣) a broken record is dropped');
}

const rep = (f, a, b) => F0 => { const F = Object.assign({}, F0); F[f] = F[f].split(a).join(b); return F; };
const MUTANTS = [
  ['badge joins the name again', rep('supabase-init.js', "'.sd-lock-modal .sd-opt .sd-opt-tag{display:inline-block;}'", "'.sd-lock-modal .sd-opt .sd-opt-tag{}'")],
  ['options show the raw name', rep('supabase-init.js', 'escapeHtmlLock(staffDisplayName(emp))', 'escapeHtmlLock(emp.name)')],
  ['assistants get «د.»', rep('supabase-init.js', "emp.role === 'doctor' && emp.provider_type !== 'hygienist' && emp.provider_type !== 'assistant'", "emp.role === 'doctor'")],
  ['title doubled', rep('supabase-init.js', '    if (parts.title) return N ? N.display(n) : n;\n', '')],
  ['link shown for every target', rep('supabase-init.js', "(needPin && target.role === 'owner') ? 'inline-block'", "needPin ? 'inline-block'")],
  ['same session completes recovery', rep('supabase-init.js', '    if (!sid || sid === req.sid) return false;', '    if (!sid) return false;')],
  ['request never expires', rep('supabase-init.js', '!(age >= 0 && age < OWNER_RECOVERY_TTL_MS)', '!(age >= 0)')],
  ['cancelled sign-out keeps the request', rep('supabase-init.js', "      try { localStorage.removeItem(LS_OWNER_RECOVERY); } catch (e) {}\n      return { ok: false, reason: 'signout_cancelled' };", "      return { ok: false, reason: 'signout_cancelled' };")],
  ['recovery not run after sign-in', rep('supabase-init.js', '    try { if (await completeOwnerRecovery()) return; }', '    try { if (false) return; }')],
  ['PIN window not opened', rep('employees.html', "      openOwnerPinModal();\n    } else if (action === 'add-doctor') {", "    } else if (action === 'add-doctor') {")]
];

(async () => {
  await suite(base);
  const bp = pass, bf = fail;
  if (process.argv.includes('--self-test')) {
    let bit = 0;
    for (const [name, mut] of MUTANTS) {
      const F2 = mut(base);
      if (JSON.stringify(F2) === JSON.stringify(base)) { console.log('MUTANT DID NOT APPLY:', name); continue; }
      pass = 0; fail = 0; const lg = console.log; console.log = () => {};
      try { await suite(F2); } catch (e) { fail++; }
      console.log = lg;
      if (fail > 0) bit++; else console.log('MUTANT SURVIVED:', name);
    }
    pass = bp; fail = bf;
    const all = bit === MUTANTS.length;
    console.log((fail === 0 && all ? '✅' : '❌') + ' prove-owner-recovery: ' + pass + '/' + (pass + fail) + ' · mutants ' + bit + '/' + MUTANTS.length);
    process.exit(fail === 0 && all ? 0 : 1);
  }
  console.log((fail === 0 ? '✅' : '❌') + ' prove-owner-recovery: ' + pass + '/' + (pass + fail));
  process.exit(fail === 0 ? 0 : 1);
})();
