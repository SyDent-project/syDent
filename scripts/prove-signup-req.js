/* M301 — مثبتُ «متطلبات التسجيل + صورة البطاقة النقابية» — مستقل، على الملفات الحيّة.
   (١) الهجرة: ثلاثةُ مفاتيح signup_req_* بقيمٍ مقيَّدة (required | optional | hidden) والافتراضي required ·
       قراءةُ الزائر والمستأجر تشملها وعددُ سياسات platform_settings يبقى 4 · trial_requests.syndicate_card_path
       بمجلد صاحب الطلب وحده · الحاويةُ syndicate-cards خاصة 5MB صور فقط · سياساتُها (صاحبُ المجلد · المشرف · لا زائر) ·
       مرايا db/schema.sql · خطةُ البناء (db-bootstrap.py) · إعادةُ بناء التخزين · نسخُ الملفات بين المشاريع.
   (٢) صفحةُ التسجيل (نصّاً — السلوكُ يثبته scripts/dom-smoke/signup-req بمتصفحٍ حقيقي): القراءةُ نداءٌ مباشر
       بمفتاح النشر · حدودُ الصورة تطابق الحاوية · الرفعُ بعد إنشاء الحساب وقبل تسجيل الطلب.
   (٣) لوحةُ الأدمن (admin-settings.js يُشغَّل بـvm فوق DOM وعميلٍ وهميَّين): المنتقياتُ تُملأ من الكاش ·
       الحفظُ يكتب المفاتيح التي تغيّرت وحدها · سجلُّ التغييرات يحمل القيمة القديمة · فشلُ الحفظ لا يمسّ الكاش ·
       السجلُّ يعرض الرموز بكلماتها · زرُّ «عرض البطاقة النقابية» برابطٍ موقَّع قصير من الحاوية الخاصة.
   (٤) الترجمة: كلُّ رسالةٍ يبنيها الكودُ الجديد وقت التشغيل تمرّ بمحرّك SyI18n الحقيقي بلا حرفٍ عربي باقٍ.
   (٥) الجولة ٢ — مراجعةُ الطلب بلوحة المشرف (السلوكُ يثبته scripts/dom-smoke/signup-admin بمتصفحٍ حقيقي):
       M302 قالبُ «رفض طلب التسجيل» خامسُ القوالب وبذرتُه تطابق النصَّ الاحتياطي حرفياً · signupMissing يتبع الإعداد ·
       purgeSyndicateCards يحذف كلَّ المجلد ويعدّ الحذفَ المرفوض فشلاً · الرفضُ يمرّ بالنافذة ويصفّر المسار ·
       القبولُ الناقص يسأل · حذفُ الحساب يحذف الصور.
   --self-test: كلُّ طفرةٍ لا بدّ أن تحمّر. */
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const ROOT = path.join(__dirname, '..');
const read = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
let pass = 0, fail = 0;
const ok = (c, m) => { if (c) pass++; else { fail++; console.log('FAIL', m); } };
const MIG = 'migrations/301_signup_requirements.sql', MIG2 = 'migrations/302_signup_reject_template.sql', MIG3 = 'migrations/303_signup_attach_card.sql', MIG4 = 'migrations/304_syncard_guard.sql', MIG5 = 'migrations/305_signup_incomplete_template.sql', MIG6 = 'migrations/306_signup_incomplete_lines.sql';
const FILES = [MIG, MIG2, MIG3, MIG4, MIG5, MIG6, 'signup-card.js', 'scripts/cache-bust.sh', 'admin-wa.js', 'scripts/dom-smoke/pages/run.py', 'db/schema.sql', 'scripts/db-bootstrap.py', 'migrations/bootstrap/01_storage_rebuild.sql', 'scripts/storage-copy.py',
  'auth.html', 'pending.html', 'admin.html', 'admin-settings.js', 'admin-render.js', 'admin.css', 'i18n-en.js', 'theme.js', 'scripts/validate.sh'];
const base = {}; FILES.forEach(f => base[f] = read(f));
const AR = /[\u0600-\u06FF]/;

/* admin-settings.js كاملاً بـvm: DOM بالحدّ الأدنى (عناصرُ بالمعرّف) وعميلٌ يسجّل كلَّ كتابة */
function adminRun(src, opts) {
  opts = opts || {};
  const els = {}, alerts = [], upserts = [], audits = [];
  const el = id => (els[id] = els[id] || { id, value: '', disabled: false, textContent: '', innerHTML: '', classList: { add() {}, remove() {}, toggle() {}, contains: () => false }, style: {}, addEventListener() {}, setAttribute() {}, getAttribute: () => null, querySelector: () => null, querySelectorAll: () => [] });
  ['psReqBranch', 'psReqSyndicateNo', 'psReqCard', 'btnPsSaveSignupReq', 'psAuditList'].forEach(el);
  const chain = (table) => {
    const q = { _rows: null,
      upsert(rows) { q._rows = Array.isArray(rows) ? rows : [rows]; if (table === 'platform_settings') upserts.push(JSON.parse(JSON.stringify(q._rows))); return q; },
      insert(rows) { if (table === 'platform_settings_audit') audits.push(...JSON.parse(JSON.stringify(rows))); return Promise.resolve({ error: null }); },
      select() { return q; }, order() { return q; }, limit() { return Promise.resolve({ data: [], error: null }); }, maybeSingle() { return q; },
      then(res, rej) {
        const out = opts.upsertError ? { data: null, error: { message: 'denied' } } : (opts.upsertEmpty ? { data: [], error: null } : { data: q._rows, error: null });
        return Promise.resolve(out).then(res, rej);
      } };
    return q;
  };
  const signed = [], sto = { listed: [], removed: [] };
  const ctx = {
    console: { log() {}, warn() {}, error() {} }, setTimeout, clearTimeout, setInterval: () => 0, clearInterval() {}, Promise, JSON, Array, Object, String, Number, Date, Math, RegExp, Error, isFinite, parseInt, parseFloat, encodeURIComponent, decodeURIComponent,
    document: { getElementById: id => els[id] || null, querySelector: () => null, querySelectorAll: () => [], addEventListener() {}, activeElement: null, createElement: () => el('_tmp' + Math.random()), body: {} },
    SyDialog: { alert: m => { alerts.push(String(m)); return Promise.resolve(); }, confirm: () => Promise.resolve(true) },
    escapeHtml: s => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'),
    SyDT: { numDate: () => '29/12/2026', time12: () => '10:00' },
    allRequests: opts.requests || [],
    opened: []
  };
  ctx.window = ctx; ctx.navigator = {}; ctx.location = { href: '' };
  ctx.open = (u) => { const w = { location: { href: u || '' }, closed: false, close() { w.closed = true; } }; ctx.opened.push(w); return w; };
  ctx.sb = { from: chain,
    auth: { getSession: () => Promise.resolve({ data: { session: { user: { email: 'admin@sydent.app' } } } }) },
    storage: { from: bucket => ({
      createSignedUrl: (p, secs) => { signed.push({ bucket, p, secs }); return Promise.resolve(opts.signFail ? { data: null, error: { message: 'nope' } } : { data: { signedUrl: 'https://signed/' + p }, error: null }); },
      list: (prefix) => { sto.listed.push({ bucket, prefix }); return Promise.resolve(opts.listFail ? { data: null, error: { message: 'list down' } } : { data: ((opts.files || {})[prefix] || []).map(n => ({ name: n })), error: null }); },
      remove: (paths) => { if (opts.denyDelete) return Promise.resolve({ data: [], error: null }); sto.removed.push(...paths); return Promise.resolve({ data: paths.map(n => ({ name: n })), error: null }); }
    }) } };
  vm.createContext(ctx);
  vm.runInContext(src, ctx);
  return { ctx, els, alerts, upserts, audits, signed, sto };
}

function engineTr(F) {   // المحرّكُ الحقيقي بالإنجليزية على صفحة التسجيل ⇒ دالةُ ترجمة عقدة نص
  const store = { 'sydent.lang': 'en' }; let walker = null;
  const elx = () => ({ getAttribute: () => null, setAttribute() {}, closest: () => null, nodeName: 'DIV' });
  const ctx = { console, setTimeout: () => 0,
    localStorage: { getItem: k => store[k] || null, setItem: (k, v) => { store[k] = v; } },
    location: { search: '', pathname: '/auth.html', reload() {} },
    document: { readyState: 'complete', title: '', documentElement: { classList: { add() {} } }, body: elx(), write() {}, querySelector: () => null, getElementById: () => null, addEventListener() {},
      createTreeWalker: () => ({ nextNode: () => null }), createElement: () => Object.assign(elx(), { addEventListener() {} }) },
    MutationObserver: function (cb) { walker = cb; this.observe = () => {}; } };
  ctx.window = ctx; ctx.window.addEventListener = () => {};
  vm.createContext(ctx);
  const th = F['theme.js'], start = th.indexOf('/* ── SyI18n'), end = th.indexOf('})();', start) + 5;
  vm.runInContext(F['i18n-en.js'], ctx);
  vm.runInContext(th.slice(start, end), ctx);
  return s => {   // عقدةُ نصٍّ أُضيفت للصفحة ⇒ ما يكتبه المحرّك فيها
    const node = { nodeType: 3, nodeValue: s, parentNode: { nodeName: 'DIV', getAttribute: () => null, closest: () => null } };
    if (walker) walker([{ type: 'childList', addedNodes: [node], target: node.parentNode }]);
    return node.nodeValue;
  };
}

async function suite(F) {
  /* ── (١) الهجرة ومراياها ── */
  const M = F[MIG];
  ok(/\('signup_req_branch',\s+'required'\),\s*\n\s*\('signup_req_syndicate_no', 'required'\),\s*\n\s*\('signup_req_card',\s+'required'\)\s*\nON CONFLICT \(key\) DO NOTHING;/.test(M), '(١) three keys seeded as required, never overwriting an admin choice');
  ok(/CHECK \(left\(key, 11\) <> 'signup_req_' OR value IN \('required', 'optional', 'hidden'\)\);/.test(M) && 'signup_req_'.length === 11, '(١) values limited to required | optional | hidden (DB-enforced)');
  ok(/FOR SELECT TO anon\s+USING \(key IN \('support_phone', 'support_email',\s+'signup_req_branch', 'signup_req_syndicate_no', 'signup_req_card'\)\);/.test(M), '(١) the visitor reads the three keys and nothing more than before');
  ok(/FOR SELECT TO authenticated\s+USING \(key IN \('support_phone', 'support_email', 'payment_instructions_ar', 'shamcash_account',\s+'signup_req_branch', 'signup_req_syndicate_no', 'signup_req_card'\)\);/.test(M), '(١) the tenant read policy keeps its four keys and gains the three');
  ok((M.match(/CREATE POLICY [a-z_]+\s+ON public\.platform_settings/g) || []).length === 2 && (M.match(/DROP POLICY IF EXISTS [a-z_]+ ON public\.platform_settings;/g) || []).length === 2, '(١) the two read policies are replaced, none added (count stays 4)');
  ok(/ADD COLUMN IF NOT EXISTS syndicate_card_path text;/.test(M) && /CHECK \(syndicate_card_path IS NULL\s+OR \(char_length\(syndicate_card_path\) <= 200\s+AND user_id IS NOT NULL\s+AND split_part\(syndicate_card_path, '\/', 1\) = user_id::text\)\);/.test(M), '(١) card path only inside the requester\'s own folder');
  ok(/VALUES \('syndicate-cards', 'syndicate-cards', false, 5242880,\s+ARRAY\['image\/jpeg','image\/png','image\/webp','image\/heic','image\/heif'\]\)/.test(M) && /ON CONFLICT \(id\) DO UPDATE SET public = false/.test(M), '(١) private bucket, 5MB, images only');
  ok(/p_syncards_owner_insert ON storage\.objects FOR INSERT TO authenticated\n  WITH CHECK \(bucket_id = 'syndicate-cards' AND \(storage\.foldername\(name\)\)\[1\] = \(SELECT auth\.uid\(\)\)::text\n\s+AND \(SELECT public\.syncard_room_ok\(\)\)\);/.test(M)
    && /p_syncards_owner_select ON storage\.objects FOR SELECT TO authenticated\n  USING \(bucket_id = 'syndicate-cards' AND \(storage\.foldername\(name\)\)\[1\] = \(SELECT auth\.uid\(\)\)::text\);/.test(M)
    && /p_syncards_owner_delete ON storage\.objects FOR DELETE TO authenticated\n  USING \(bucket_id = 'syndicate-cards' AND \(storage\.foldername\(name\)\)\[1\] = \(SELECT auth\.uid\(\)\)::text\);/.test(M), '(١) storage: the account reaches its own folder only');
  ok(/p_syncards_admin_select ON storage\.objects FOR SELECT TO authenticated\n  USING \(bucket_id = 'syndicate-cards' AND \(SELECT public\.is_platform_admin\(\)\)\);/.test(M)
    && /p_syncards_admin_delete ON storage\.objects FOR DELETE TO authenticated\n  USING \(bucket_id = 'syndicate-cards' AND \(SELECT public\.is_platform_admin\(\)\)\);/.test(M), '(١) storage: the platform admin reads and deletes');
  ok(!/storage\.objects[^;]*\bTO (anon|public)\b/.test(M) && (M.match(/CREATE POLICY p_syncards_/g) || []).length === 5, '(١) storage: five policies, none for visitors');
  ok(/CREATE OR REPLACE FUNCTION public\.syncard_room_ok\(\)\nRETURNS boolean\nLANGUAGE sql STABLE SECURITY DEFINER SET search_path = public/.test(M)
    && /SELECT CASE WHEN auth\.uid\(\) IS NULL THEN false\s+ELSE \(SELECT count\(\*\) FROM storage\.objects o\s+WHERE o\.bucket_id = 'syndicate-cards'\s+AND o\.name LIKE \(auth\.uid\(\)::text \|\| '\/%'\)\) < 5 END;/.test(M)
    && /REVOKE ALL ON FUNCTION public\.syncard_room_ok\(\) FROM PUBLIC, anon;/.test(M), '(١) at most five photos per account, counted in its own folder; not callable by visitors');
  ok(/^BEGIN;$/m.test(M) && /^COMMIT;$/m.test(M), '(١) one transaction');
  const S = F['db/schema.sql'];
  ok(/"wipe_started_at" timestamp with time zone,\n    "syndicate_card_path" "text",/.test(S) && /CONSTRAINT "trial_requests_syndicate_card_own_folder" CHECK/.test(S) && /CONSTRAINT "platform_settings_signup_req_values" CHECK/.test(S), '(١) db/schema.sql mirrors the column and both constraints');
  ok(/TO "anon" USING \(\("key" = ANY \(ARRAY\['support_phone'::"text", 'support_email'::"text", 'signup_req_branch'::"text", 'signup_req_syndicate_no'::"text", 'signup_req_card'::"text"\]\)\)\);/.test(S)
    && /'shamcash_account'::"text", 'signup_req_branch'::"text", 'signup_req_syndicate_no'::"text", 'signup_req_card'::"text"\]\)\)\);/.test(S), '(١) db/schema.sql mirrors both read policies');
  ok(/'migrations\/300_portal_contact_template\.sql',[^\n]*\n    'migrations\/301_signup_requirements\.sql',/.test(F['scripts/db-bootstrap.py']), '(١) registered in the bootstrap plan right after M300');
  const R = F['migrations/bootstrap/01_storage_rebuild.sql'];
  ok(/VALUES \('syndicate-cards', 'syndicate-cards', false, 5242880,/.test(R) && (R.match(/CREATE POLICY p_syncards_/g) || []).length === 5 && /AND \(SELECT public\.syncard_room_ok\(\)\)\);/.test(R) && /CREATE OR REPLACE FUNCTION "public"\."syncard_room_ok"\(\) RETURNS boolean/.test(S), '(١) fresh-project storage rebuild carries the bucket and its policies');
  ok(/BUCKETS = \['patient-files', 'payment-receipts', 'syndicate-cards'\]/.test(F['scripts/storage-copy.py']), '(١) project-to-project file copy includes the bucket');

  /* ── (٢) صفحةُ التسجيل ── */
  const A = F['auth.html'];
  ok(/\/rest\/v1\/platform_settings\?select=key,value&key=in\.\(signup_req_branch,signup_req_syndicate_no,signup_req_card\)'/.test(A) && /headers: \{ apikey: key, Authorization: 'Bearer ' \+ key \}/.test(A), '(٢) requirements read directly with the publishable key (visitor role, never a busy client)');
  ok(/var regReq = \{ branch: 'required', syndicate_no: 'required', card: 'required' \};/.test(A), '(٢) built-in default = the owner\'s decision (all three required)');
  const C = F['signup-card.js'];
  ok(/var MAX = 5 \* 1024 \* 1024;/.test(C) && /var TYPES = \/\^image\\\/\(jpeg\|png\|webp\|heic\|heif\)\$\/;/.test(C) && /var BUCKET = 'syndicate-cards';/.test(C) && /accept="image\/jpeg,image\/png,image\/webp,image\/heic,image\/heif"/.test(A), '(٢) client limits match the bucket');
  ok(!/id="regCardFile"[^>]*\bcapture\b/.test(A) && !/id="regCardFile"[^>]*\brequired\b/.test(A), '(٢) no capture (camera and gallery both offered) and no native required on the hidden file input');
  const iUp = A.indexOf("await window.SyCard.upload(window.sb, data.user.id, card)"), iSign = A.indexOf('window.sb.auth.signUp('), iRow = A.indexOf("from('trial_requests').insert(trRow)");
  ok(iSign > 0 && iUp > iSign && iRow > iUp, '(٢) order: account, then photo upload, then the request row that carries its path');
  ok((A.match(/data-signup-field="(branch|syndicate_no|card)"/g) || []).length === 3, '(٢) the three configurable groups are marked');
  ok(/if \(qs\.get\('card'\) === 'missing'\)/.test(F['pending.html']) && /id="cardNote"/.test(F['pending.html']), '(٢) the pending page can say the photo was not uploaded');

  /* ── (٣) لوحةُ الأدمن ── */
  const H = F['admin.html'];
  for (const id of ['psReqBranch', 'psReqSyndicateNo', 'psReqCard']) {
    const m = H.match(new RegExp('<select id="' + id + '" onchange="onPsSignupReqChange\\(\\)">([\\s\\S]*?)</select>'));
    ok(!!m && JSON.stringify([...m[1].matchAll(/<option value="([a-z]+)">/g)].map(x => x[1])) === '["required","optional","hidden"]', '(٣) ' + id + ': the three choices');
  }
  ok(/id="btnPsSaveSignupReq" onclick="savePsSignupReq\(\)" disabled>/.test(H), '(٣) save button starts disabled');
  ok(/\.ps-field select\{[^}]*font-size:13px/.test(F['admin.css']) && /@media \(max-width:768px\)\{\s*\.ps-req-grid\{grid-template-columns:1fr;[^}]*\}\s*\.ps-field select\{font-size:16px;\}/.test(F['admin.css']), '(٣) selects styled; one column and 16px on phones (no iOS zoom)');
  {
    const r = adminRun(F['admin-settings.js']);
    const C = r.ctx.PLATFORM_SETTINGS_CACHE;
    C.signup_req_branch = 'required'; C.signup_req_card = 'optional';   // syndicate_no غائب ⇒ إلزامي
    r.ctx.hydratePsUI();
    ok(r.els.psReqBranch.value === 'required' && r.els.psReqSyndicateNo.value === 'required' && r.els.psReqCard.value === 'optional', '(٣) selects hydrate from the cache; a missing key shows as required');
    ok(r.els.btnPsSaveSignupReq.disabled === true, '(٣) nothing changed ⇒ save disabled');
    r.els.psReqCard.value = 'hidden'; r.ctx.onPsSignupReqChange();
    ok(r.els.btnPsSaveSignupReq.disabled === false, '(٣) a changed choice enables save');
    await r.ctx.savePsSignupReq();
    ok(r.upserts.length === 1 && r.upserts[0].length === 1 && r.upserts[0][0].key === 'signup_req_card' && r.upserts[0][0].value === 'hidden' && r.upserts[0][0].updated_by === 'admin@sydent.app', '(٣) only the changed key is written, stamped with the admin');
    ok(r.audits.length === 1 && r.audits[0].setting_key === 'signup_req_card' && r.audits[0].old_value === 'optional' && r.audits[0].new_value === 'hidden', '(٣) the change log carries the old value (read before the cache moves)');
    ok(C.signup_req_card === 'hidden' && r.els.btnPsSaveSignupReq.disabled === true && /✅/.test(r.alerts.join('|')), '(٣) cache updated, button back to saved, success said');
    await r.ctx.savePsSignupReq();
    ok(r.upserts.length === 1, '(٣) pressing again with nothing changed writes nothing');
    r.ctx.renderSettingsAudit([{ setting_key: 'signup_req_card', old_value: 'optional', new_value: 'hidden', changed_by: 'a', changed_at: '2026-12-29T10:00:00Z' }]);
    ok(/التسجيل — صورة البطاقة النقابية/.test(r.els.psAuditList.innerHTML) && /اختياري/.test(r.els.psAuditList.innerHTML) && /مخفي/.test(r.els.psAuditList.innerHTML) && !/optional|hidden/.test(r.els.psAuditList.innerHTML.replace(/class="[^"]*"/g, '')), '(٣) the change log shows the choices in words, not codes');
  }
  for (const mode of ['upsertError', 'upsertEmpty']) {
    const r = adminRun(F['admin-settings.js'], { [mode]: true });
    const C = r.ctx.PLATFORM_SETTINGS_CACHE; C.signup_req_branch = 'required';
    r.ctx.hydratePsUI(); r.els.psReqBranch.value = 'optional'; r.ctx.onPsSignupReqChange();
    await r.ctx.savePsSignupReq();
    ok(C.signup_req_branch === 'required' && r.audits.length === 0 && /❌/.test(r.alerts.join('|')) && r.els.btnPsSaveSignupReq.disabled === false, '(٣) ' + mode + ': a refused save leaves the cache, logs nothing, says so, and can be retried');
  }
  {
    const req = { id: 'R1', syndicate_card_path: 'u1/card-1.jpg' };
    const r = adminRun(F['admin-settings.js'], { requests: [req, { id: 'R2', syndicate_card_path: null }] });
    await r.ctx.trViewSyndicateCard('R1');
    ok(r.signed.length === 1 && r.signed[0].bucket === 'syndicate-cards' && r.signed[0].p === 'u1/card-1.jpg' && r.signed[0].secs === 120 && r.ctx.opened.length === 1 && r.ctx.opened[0].location.href === 'https://signed/u1/card-1.jpg', '(٣) the card opens through a 2-minute signed URL from the private bucket');
    await r.ctx.trViewSyndicateCard('R2');
    ok(r.signed.length === 1 && r.ctx.opened.length === 1, '(٣) a request without a card opens nothing');
    const r2 = adminRun(F['admin-settings.js'], { requests: [req], signFail: true });
    await r2.ctx.trViewSyndicateCard('R1');
    ok(r2.ctx.opened.length === 1 && r2.ctx.opened[0].closed === true && /❌/.test(r2.alerts.join('|')), '(٣) a failed link closes the blank tab and says so');
  }
  ok(/\(r\.syndicate_card_path \? '<div class="req-info-row">🖼️ <button type="button" class="req-card-link" onclick="trViewSyndicateCard\(\\'' \+ id \+ '\\', this\)">عرض البطاقة النقابية<\/button><\/div>' : ''\)/.test(F['admin-render.js']), '(٣) the request card shows «عرض البطاقة النقابية» only when a photo exists');
  ok(!/getPublicUrl\([^)]*syndicate/.test(F['admin-settings.js'] + F['admin-render.js'] + A), '(٣) no public URL to a card anywhere');

  /* ── (٤) الترجمة ── */
  const tr = engineTr(F);
  const from = A.indexOf('M301 — متطلبات التسجيل (يحدّدها المشرف)'), to = A.indexOf('// Pull-to-refresh');
  const NEW = A.slice(from, to);
  const lits = new Set();
  for (const m of NEW.matchAll(/'((?:[^'\\\n]|\\.)*[\u0600-\u06FF](?:[^'\\\n]|\\.)*)'/g)) lits.add(m[1]);
  const M301 = [...lits].filter(s => /^(❌ |📷 |جارٍ تجهيز)/.test(s) && /(البطاقة|الصورة|صورة|متطلبات التسجيل|الرقم النقابي إلزامي|الملف ليس)/.test(s));
  ok(M301.length >= 9, '(٤) the new runtime messages are found in the page (' + M301.length + ')');
  const left = M301.filter(s => AR.test(tr(s)));
  ok(left.length === 0, '(٤) every new runtime message is translated by the real engine' + (left.length ? ' — left: ' + left[0] : ''));
  const note = (F['pending.html'].match(/id="cardNote"[^>]*>([^<]+)</) || [])[1] || '';
  ok(note && !AR.test(tr(note)), '(٤) the pending-page notice is translated');
  ok(tr('❌ صورة البطاقة النقابية إلزامية — التقط صورة لبطاقتك أو اخترها من المعرض').indexOf('syndicate card photo is required') > -1, '(٤) wording: the required-photo message');

  /* ── (٥) الجولة ٢ ── */
  const M2 = F[MIG2], W = F['admin-wa.js'];
  ok(/DROP CONSTRAINT IF EXISTS notification_templates_code_check;\nALTER TABLE public\.notification_templates ADD CONSTRAINT notification_templates_code_check\n  CHECK \(code IN \('wa_reminder','wa_welcome','wa_suspended','wa_renewed','wa_rejected'\)\);/.test(M2), '(٥) M302: the code check keeps the four templates and adds wa_rejected');
  ok(/\) ON CONFLICT \(code\) DO NOTHING;/.test(M2) && !/ON CONFLICT \(code\) DO UPDATE/.test(M2) && !/\b(UPDATE|DELETE FROM) public\.notification_templates/.test(M2.replace(/^--.*$/gm, '')), '(٥) M302: seeds one row, never touches a body the admin edited');
  {
    const seed = (M2.split("'wa_rejected',")[1] || '').split("'[")[0];
    const sqlBody = [...seed.matchAll(/E'((?:[^'\\]|\\.)*)'/g)].map(m => m[1].replace(/\\n/g, '\n')).join('');
    const c = { window: {}, console: { log() {}, warn() {}, error() {} }, document: { getElementById: () => null, querySelectorAll: () => [], addEventListener() {} }, setTimeout, clearTimeout };
    c.window = c; vm.createContext(c);
    let fb = '', defs = [], label = '';
    try { vm.runInContext(W, c); fb = c.FALLBACK_TEMPLATES.wa_rejected; defs = (c.TPL_VAR_DEFS.wa_rejected || []).map(v => v.key); label = c.tplCodeLabel('wa_rejected'); } catch (e) { fb = 'THROW ' + e.message; }
    ok(sqlBody.length > 40 && sqlBody === fb, '(٥) M302: the seeded body equals the built-in fallback, character for character');
    ok(/\{name\}/.test(fb) && /\{reason\}/.test(fb) && /\{support_phone\}/.test(fb) && JSON.stringify(defs) === '["name","reason","support_phone","support_email"]' && label === 'إشعار رفض طلب التسجيل', '(٥) the template carries name and reason; the editor lists its variables and names it');
    const seedVars = [...(M2.split("'[")[1] || '').matchAll(/"key":"([a-z_]+)"/g)].map(m => m[1]);
    ok(JSON.stringify(seedVars) === JSON.stringify(defs), '(٥) M302: seeded variables = the editor\'s chips');
  }
  ok(/'wa_renewed'::"text", 'wa_rejected'::"text", 'wa_incomplete'::"text"\]\)\)\)/.test(S) && /'migrations\/301_signup_requirements\.sql',[^\n]*\n    'migrations\/302_signup_reject_template\.sql',/.test(F['scripts/db-bootstrap.py']), '(٥) M302 mirrored in db/schema.sql and registered after M301');
  ok(/data-tpl-code="wa_rejected"\s+onclick="selectTplTab\('wa_rejected',this\)"/.test(H), '(٥) the template editor has the «رفض طلب» tab');
  ok(/async function waRejectedLink\(phone, name, reason\)/.test(W) && /renderTemplate\('wa_rejected', vars\)/.test(W) && /window\.SyDentWA\.open\(url\)/.test(W.slice(W.indexOf('function openWaRejected'))), '(٥) the message is built from the template and opened through SyDentWA');
  {
    const r = adminRun(F['admin-settings.js']);
    const C = r.ctx.PLATFORM_SETTINGS_CACHE, miss = q => JSON.stringify(r.ctx.signupMissing(q));
    ok(miss({ city: 'دمشق', syndicate_no: '1', syndicate_card_path: 'u/c.jpg' }) === '[]' && miss({ city: ' ', syndicate_no: null, syndicate_card_path: null }) === '["فرع النقابة","الرقم النقابي","صورة البطاقة النقابية"]', '(٥) signupMissing: nothing missing / all three, under the default (all required)');
    C.signup_req_card = 'optional'; C.signup_req_syndicate_no = 'hidden';
    ok(miss({ city: '', syndicate_no: null, syndicate_card_path: null }) === '["فرع النقابة"]' && miss(null) === '[]', '(٥) signupMissing follows the settings: optional and hidden are never «missing»');
  }
  {
    const U = 'u1', r = adminRun(F['admin-settings.js'], { files: { u1: ['card-1.jpg', 'card-0.jpg'] } });
    const out = await r.ctx.purgeSyndicateCards(U);
    ok(out.ok === true && out.removed === 2 && r.sto.listed.length === 1 && r.sto.listed[0].bucket === 'syndicate-cards' && r.sto.listed[0].prefix === 'u1' && JSON.stringify(r.sto.removed) === '["u1/card-1.jpg","u1/card-0.jpg"]', '(٥) purge: every photo in the account folder of the private bucket');
    const e = adminRun(F['admin-settings.js'], { files: {} }); const o2 = await e.ctx.purgeSyndicateCards(U);
    ok(o2.ok === true && o2.removed === 0 && e.sto.removed.length === 0 && (await e.ctx.purgeSyndicateCards('')).ok === true && e.sto.listed.length === 1, '(٥) purge: an empty folder is a success; no account ⇒ no call');
    const d = adminRun(F['admin-settings.js'], { files: { u1: ['card-1.jpg'] }, denyDelete: true }); const o3 = await d.ctx.purgeSyndicateCards(U);
    const l = adminRun(F['admin-settings.js'], { listFail: true }); const o4 = await l.ctx.purgeSyndicateCards(U);
    ok(o3.ok === false && o4.ok === false && /list down/.test(o4.error), '(٥) purge: a delete the policy refused, or a failed listing, is a failure — not silence');
  }
  ok(/if \(typeof openRejectModal === 'function'\) \{ openRejectModal\(id\); return; \}/.test(H) && /if \(!await SyDialog\.confirm\(\{ message: 'رفض طلب ' \+ \(r\.name \|\| ''\) \+ '؟', danger: true \}\)\) return;/.test(H), '(٥) reject never fires on a single tap: the reasons window, or at least a confirmation');
  ok(/if \(eventType === 'reject' && r\.syndicate_card_path\) updatePayload\.syndicate_card_path = null;/.test(H) && /if \(eventType === 'reject' && newUserId && typeof purgeSyndicateCards === 'function'\) \{/.test(H), '(٥) reject clears the path with the status and purges the folder; suspend does neither');
  {
    const iUpd = H.indexOf(".update(updatePayload).eq('id', r.id).select().maybeSingle();"), iPurge = H.indexOf("cardPurge = await purgeSyndicateCards(newUserId);"), iDelRow = H.indexOf("var del = await window.sb.from('trial_requests').delete().eq('id', r.id);"), iDelPurge = H.indexOf('var _pgD = await purgeSyndicateCards(newUserId);');
    ok(iUpd > 0 && iPurge > iUpd && iDelRow > 0 && iDelPurge > iDelRow, '(٥) photos are deleted only after the reject / the account deletion has been written');
  }
  ok(/var _miss = \(typeof signupMissing === 'function' && computeAccountState\(r\)\.state === 'new'\) \? signupMissing\(r\) : \[\];/.test(H) && /confirmText: 'قبول على أي حال', danger: true \}\);\n    if \(!_go\) return;/.test(H), '(٥) accepting an incomplete request asks first');
  ok(/<div class="modal-overlay sy-m" id="rejectModal">\n  <div class="modal-box"/.test(H) && (H.match(/name="rejectReason" value="(not_dentist|incomplete|duplicate|other)"/g) || []).length === 4 && /value="not_dentist" onchange="onRejectReasonChange\(\)" checked>/.test(H), '(٥) the reject window is on the modal kit with four reasons, «ليس طبيب أسنان» first');
  ok(/var rj = document\.getElementById\('rejectModal'\);\n      if \(rj && rj\.classList\.contains\('open'\)\)\{ window\.closeRejectModal\(\); return true; \}/.test(H) && /'bkExtendOverlay': 480, 'rejectModal': 480,/.test(F['scripts/dom-smoke/pages/run.py']), '(٥) Escape closes it; its width is declared to the modal check');
  ok(/if \(rejectCtx && rejectCtx\.inFlight\) return;   \/\/ الرفضُ جارٍ/.test(F['admin-settings.js']), '(٥) the window cannot be closed while the reject is being written');

  /* ── (٦) الجولة ٣: صاحبُ الطلب يرفع صورةَ بطاقته من صفحة الانتظار ── */
  const M3 = F[MIG3], P = F['pending.html'];
  ok(/CREATE OR REPLACE FUNCTION public\.signup_attach_card\(p_path text\)\nRETURNS jsonb\nLANGUAGE plpgsql SECURITY DEFINER SET search_path = public/.test(M3)
    && /REVOKE ALL ON FUNCTION public\.signup_attach_card\(text\) FROM PUBLIC, anon;\nGRANT EXECUTE ON FUNCTION public\.signup_attach_card\(text\) TO authenticated, service_role;/.test(M3), '(٦) M303: definer function, fixed search_path, not callable by visitors');
  ok(/IF v_uid IS NULL THEN\s+RETURN jsonb_build_object\('ok', false, 'error', 'not_signed_in'\);/.test(M3)
    && /IF p_path IS NULL OR char_length\(p_path\) > 200\s+OR split_part\(p_path, '\/', 1\) <> v_uid::text OR split_part\(p_path, '\/', 2\) = '' THEN\s+RETURN jsonb_build_object\('ok', false, 'error', 'bad_path'\);/.test(M3), '(٦) M303: the path must sit in the caller\'s own folder, within the column limit');
  ok(/FROM public\.trial_requests t WHERE t\.user_id = v_uid FOR UPDATE;/.test(M3) && /IF v_status IS DISTINCT FROM 'new' THEN\s+RETURN jsonb_build_object\('ok', false, 'error', 'not_pending'\);/.test(M3), '(٦) M303: only the caller\'s own request, and only while it is «new»');
  ok(/IF NOT EXISTS \(SELECT 1 FROM storage\.objects o\s+WHERE o\.bucket_id = 'syndicate-cards' AND o\.name = p_path\) THEN\s+RETURN jsonb_build_object\('ok', false, 'error', 'no_file'\);/.test(M3), '(٦) M303: the photo must exist in the private bucket');
  {
    const code = M3.replace(/^--.*$/gm, '');
    const writes = code.match(/(?<!FOR )\b(UPDATE|INSERT INTO|DELETE FROM|ALTER TABLE|CREATE POLICY|DROP POLICY)\b[^;]*;/g) || [];   // «FOR UPDATE» قفلُ صفّ لا كتابة
    ok(writes.length === 1 && writes[0] === 'UPDATE public.trial_requests SET syndicate_card_path = p_path WHERE user_id = v_uid;', '(٦) M303: one write — the card path of the caller\'s row; no policy, table or status change');
    ok(/RETURN jsonb_build_object\('ok', true, 'previous', v_old\);/.test(M3) && /^BEGIN;$/m.test(M3) && /^COMMIT;$/m.test(M3), '(٦) M303: answers with the previous path (the browser removes that photo); one transaction');
  }
  ok(/'migrations\/302_signup_reject_template\.sql',[^\n]*\n    'migrations\/303_signup_attach_card\.sql',/.test(F['scripts/db-bootstrap.py']), '(٦) M303 registered in the bootstrap plan right after M302');
  {
    const body = (M3.split('AS $$\n')[1] || '').split('\n$$;')[0];
    ok(body.length > 400 && S.indexOf('CREATE OR REPLACE FUNCTION "public"."signup_attach_card"("p_path" "text") RETURNS "jsonb"\n    LANGUAGE "plpgsql" SECURITY DEFINER\n    SET "search_path" TO \'public\'\n    AS $$\n' + body + '\n$$;') > -1, '(٦) db/schema.sql mirrors the function body exactly');
    ok(/REVOKE ALL ON FUNCTION "public"\."signup_attach_card"\("p_path" "text"\) FROM PUBLIC;\nGRANT ALL ON FUNCTION "public"\."signup_attach_card"\("p_path" "text"\) TO "authenticated";\nGRANT ALL ON FUNCTION "public"\."signup_attach_card"\("p_path" "text"\) TO "service_role";/.test(S) && !/"signup_attach_card"\("p_path" "text"\) TO "anon"/.test(S), '(٦) db/schema.sql mirrors its grants (none for visitors)');
  }
  /* الملفُّ المشترك: مصدرٌ واحد لحدود الصورة ورفعِها */
  ok(!/REG_CARD_MAX|REG_CARD_TYPES|function regCardShrink|function regCardType/.test(A) && !/function (shrink|type)\(file\)/.test(P) && !/toBlob\(/.test(A + P), '(٦) one implementation of the photo limits and shrinking (signup-card.js) — no copy in either page');
  ok(/<script src="signup-card\.js\?v=[A-Za-z0-9]+"><\/script>/.test(A) && /<script src="signup-card\.js\?v=[A-Za-z0-9]+"><\/script>/.test(P) && (F['scripts/cache-bust.sh'].match(/signup-card\\\.js\|/g) || []).length === 2, '(٦) both pages load it, and the release token covers it');
  ok(/id="cardFile" class="card-file" accept="image\/jpeg,image\/png,image\/webp,image\/heic,image\/heif"/.test(P) && !/id="cardFile"[^>]*\bcapture\b/.test(P), '(٦) pending page: same file types as the bucket, camera and gallery both offered');
  {
    /* SyCard.type و SyCard.upload بـvm */
    const mk = (answers) => {
      const calls = [];
      const sb = { storage: { from(b) { return { upload: async (pth, blob, o) => { calls.push({ b, pth, o }); const a = answers[calls.length - 1]; if (a === 'throw') throw new Error('net'); return a; } }; } } };
      const c = { window: {}, URL: { createObjectURL: () => 'blob:x', revokeObjectURL() {} }, Image: function () {}, document: {}, Date: { now: () => 1767000000000 } };
      vm.createContext(c); vm.runInContext(C, c);
      return { K: c.window.SyCard, sb, calls };
    };
    const card = { blob: { size: 10 }, type: 'image/jpeg', ext: 'jpg' };
    let t = mk([{ error: null }]);
    ok(t.K && t.K.MAX === 5242880 && t.K.SRC_MAX === 26214400 && t.K.SIDE === 1800 && t.K.BUCKET === 'syndicate-cards', '(٦) SyCard limits: 5MB after shrinking, 25MB source, 1800px, the private bucket');
    ok(t.K.type({ type: 'image/jpeg' }) === 'image/jpeg' && t.K.type({ type: 'image/jpg' }) === 'image/jpeg' && t.K.type({ type: 'image/HEIC' }) === 'image/heic' && t.K.type({ type: '', name: 'IMG_1.JPG' }) === 'image/jpeg'
      && t.K.type({ type: 'application/pdf', name: 'a.jpg' }) === '' && t.K.type({ type: '', name: 'a.pdf' }) === '' && t.K.type({ type: 'image/gif' }) === '' && t.K.type(null) === '', '(٦) SyCard.type: the five image types (declared or by extension), nothing else');
    let out = await t.K.upload(t.sb, 'u1', card);
    ok(out === 'u1/card-1767000000000.jpg' && t.calls.length === 1 && t.calls[0].b === 'syndicate-cards' && t.calls[0].pth === out && t.calls[0].o.upsert === false && t.calls[0].o.contentType === 'image/jpeg', '(٦) SyCard.upload: own folder, card-<time>.<ext>, never overwriting');
    t = mk([{ error: { message: 'storage down' } }, { error: null }]); out = await t.K.upload(t.sb, 'u1', card);
    ok(out === 'u1/card-1767000000000.jpg' && t.calls.length === 2 && t.calls[0].pth === t.calls[1].pth, '(٦) SyCard.upload: a failed try is repeated once, same path');
    t = mk(['throw', { error: { message: 'The resource already exists' } }]); out = await t.K.upload(t.sb, 'u1', card);
    ok(out === 'u1/card-1767000000000.jpg', '(٦) SyCard.upload: «already exists» on the second try = the first arrived');
    t = mk([{ error: { message: 'The resource already exists' } }, { error: { message: 'storage down' } }]); out = await t.K.upload(t.sb, 'u1', card);
    ok(out === null && t.calls.length === 2, '(٦) SyCard.upload: «already exists» on the FIRST try is not a success; two failures ⇒ null');
    t = mk([{ error: null }]);
    ok(await t.K.upload(t.sb, '', card) === null && await t.K.upload(null, 'u1', card) === null && await t.K.upload(t.sb, 'u1', null) === null && t.calls.length === 0, '(٦) SyCard.upload: no account, client or photo ⇒ nothing sent');
  }
  /* صفحةُ الانتظار */
  ok(/<script src="\/vendor\/supabase-[0-9.]+\.min\.js"><\/script>\n<script src="supabase-init\.js\?v=[A-Za-z0-9]+"><\/script>\n<script src="signup-card\.js\?v=[A-Za-z0-9]+"><\/script>/.test(P), '(٦) pending page loads the Supabase client, the shared init and the card file, in that order');
  {
    const iSw1 = P.indexOf('await pendSweep(PEND.path);'), iUpl = P.indexOf('var path = await window.SyCard.upload(window.sb, PEND.uid, card);'), iAtt = P.indexOf('var res = await pendAttach(path);'), iSet = P.indexOf('PEND.path = path;\n    await pendSweep(path);');
    ok(iSw1 > 0 && iUpl > iSw1 && iAtt > iUpl && iSet > iAtt, '(٦) pending page order: clear strays (keeping the current photo), upload, attach, then remove the previous one');
  }
  ok(/window\.sb\.rpc\('signup_attach_card', \{ p_path: path \}\)/.test(P) && !/from\('trial_requests'\)\s*\.(update|insert|upsert|delete)\(/.test(P), '(٦) pending page writes the request only through signup_attach_card');
  ok(/from\('trial_requests'\)\.select\('status, syndicate_card_path'\)\.eq\('user_id', user\.id\)\.maybeSingle\(\)/.test(P) && /if \(st === 'accepted'\) \{[\s\S]{0,900}?if \(!manual && hop && Date\.now\(\) - hop >= 0 && Date\.now\(\) - hop < PEND_HOP_MS\) \{ pendAccepted\(\); return true; \}\n    try \{ sessionStorage\.setItem\(PEND_HOP_KEY, String\(Date\.now\(\)\)\); \} catch \(e\) \{\}\n    window\.location\.replace\('index\.html'\);\n    return false;\n  \}/.test(P)
    && /if \(st === 'rejected' \|\| st === 'suspended'\) \{\n    try \{ await window\.sb\.auth\.signOut\(\{ scope: 'local' \}\); \} catch \(e\) \{\}\n    window\.location\.replace\('auth\.html\?denied=' \+ encodeURIComponent\(st\)\);/.test(P)
    && /if \(st !== 'new'\) return true;/.test(P), '(٦) pending page: accepted ⇒ the app · rejected/suspended ⇒ sign-in page, signed out · only «new» gets the box');
  ok(/return \(v === 'optional' \|\| v === 'hidden'\) \? v : 'required';/.test(P) && /var on = !!PEND\.uid && \(PEND\.mode === 'required' \|\| PEND\.mode === 'optional'\);/.test(P), '(٦) pending page: the box follows the admin setting (hidden ⇒ none; unknown ⇒ required)');
  ok(/createSignedUrl\(path, 120\)/.test(P) && !/getPublicUrl/.test(P), '(٦) pending page previews the stored photo through a 2-minute signed URL');
  /* صفحةُ الدخول والتسجيل */
  {
    const iNew = A.indexOf("if (status === 'new') {"), iRej = A.indexOf("if (status === 'rejected') {");
    const br = A.slice(iNew, iRej);
    ok(iNew > 0 && iRej > iNew && /window\.location\.replace\('pending\.html'\);\n        return;/.test(br) && !/signOut/.test(br) && /signedIn = true;/.test(br), '(٦) sign-in with a «new» request opens the pending page and keeps the session (uploading needs it)');
    ok(/if \(!cardFailed\) \{ try \{ await window\.sb\.auth\.signOut\(\{ scope: 'local' \}\); \} catch\(e\) \{\} \}/.test(A), '(٦) sign-up: the session is kept only when the photo upload failed');
  }
  /* الترجمة: كلُّ نصٍّ عربي يكتبه سكربت صفحة الانتظار + عناصرُها الجديدة */
  {
    const from3 = P.indexOf('/* ── M303: صفحةُ الانتظار لصاحب طلبٍ دخل بحسابه ──'), blk = P.slice(from3);
    const lits3 = new Set();
    for (const m of blk.replace(/\/\/[^\n]*/g, '').replace(/\/\*[\s\S]*?\*\//g, '').matchAll(/'((?:[^'\\\n]|\\.)*[\u0600-\u06FF](?:[^'\\\n]|\\.)*)'/g)) lits3.add(m[1]);
    for (const m of P.matchAll(/id="(?:cardNote|cardTitle|cardBtn|refreshBtn|logoutBtn)"[^>]*>([^<]+)</g)) lits3.add(m[1]);
    ok(from3 > 0 && lits3.size >= 18, '(٦) the pending-page texts are found (' + lits3.size + ')');
    const left3 = [...lits3].filter(x => AR.test(tr(x)));
    ok(left3.length === 0, '(٦) every pending-page text is translated by the real engine' + (left3.length ? ' — left: ' + left3[0] : ''));
    ok(tr('🕐 حسابك قيد المراجعة — جارٍ فتح صفحة الطلب...').indexOf('opening your request page') > -1 && !AR.test(tr('❌ لم تكتمل الصفحة بسبب ضعف الاتصال — أعد تحميلها ثم اختر الصورة')), '(٦) the two new sign-in page messages are translated');
  }

  /* ── (٧) مراجعةُ ما بعد النشر (M304): المربوطةُ لا يحذفها صاحبُها · الرفعُ لمن لم يُراجَع · لوحةُ المشرف تتحدّث ── */
  const M4 = F[MIG4];
  ok(/CREATE OR REPLACE FUNCTION public\.syncard_attached\(p_name text\)\nRETURNS boolean\nLANGUAGE sql STABLE SECURITY DEFINER SET search_path = public/.test(M4)
    && /SELECT EXISTS \(SELECT 1 FROM public\.trial_requests t\s+WHERE t\.user_id = auth\.uid\(\) AND t\.syndicate_card_path = p_name\);/.test(M4)
    && /REVOKE ALL ON FUNCTION public\.syncard_attached\(text\) FROM PUBLIC, anon;/.test(M4), '(٧) M304: syncard_attached answers about the caller\'s own request only; not callable by visitors');
  ok(/DROP POLICY IF EXISTS p_syncards_owner_delete ON storage\.objects;\nCREATE POLICY p_syncards_owner_delete ON storage\.objects FOR DELETE TO authenticated\n  USING \(bucket_id = 'syndicate-cards' AND \(storage\.foldername\(name\)\)\[1\] = \(SELECT auth\.uid\(\)\)::text\n         AND NOT public\.syncard_attached\(name\)\);/.test(M4), '(٧) M304: the owner deletes in its own folder, except the photo attached to its request');
  ok((M4.match(/CREATE POLICY /g) || []).length === 1 && (M4.match(/DROP POLICY IF EXISTS /g) || []).length === 1 && !/p_syncards_admin_|p_syncards_owner_(insert|select)/.test(M4.replace(/^--.*$/gm, '')), '(٧) M304: one policy replaced, the other four untouched (count stays 5)');
  ok(/WHEN auth\.uid\(\) IS NULL THEN false\s+WHEN NOT EXISTS \(SELECT 1 FROM auth\.users u WHERE u\.id = auth\.uid\(\)\) THEN false\s+WHEN EXISTS \(SELECT 1 FROM public\.trial_requests t\s+WHERE t\.user_id = auth\.uid\(\) AND t\.status IS DISTINCT FROM 'new'\) THEN false\s+ELSE \(SELECT count\(\*\) FROM storage\.objects o\s+WHERE o\.bucket_id = 'syndicate-cards'\s+AND o\.name LIKE \(auth\.uid\(\)::text \|\| '\/%'\)\) < 5 END;/.test(M4)
    && /REVOKE ALL ON FUNCTION public\.syncard_room_ok\(\) FROM PUBLIC, anon;/.test(M4), '(٧) M304: upload needs a live account whose request is not reviewed yet (or not registered yet), and room under the cap of five');
  ok(/^BEGIN;$/m.test(M4) && /^COMMIT;$/m.test(M4) && !/\b(ALTER TABLE|DELETE FROM|UPDATE public\.|INSERT INTO)\b/.test(M4.replace(/^--.*$/gm, '')), '(٧) M304: one transaction, no data or table change');
  ok(/'migrations\/303_signup_attach_card\.sql',[^\n]*\n    'migrations\/304_syncard_guard\.sql',/.test(F['scripts/db-bootstrap.py']), '(٧) M304 registered in the bootstrap plan right after M303');
  for (const fn of ['syncard_attached', 'syncard_room_ok']) {
    const body = ((M4.split('CREATE OR REPLACE FUNCTION public.' + fn)[1] || '').split('AS $$\n')[1] || '').split('\n$$;')[0];
    const sig = fn === 'syncard_attached' ? '"syncard_attached"("p_name" "text")' : '"syncard_room_ok"()';
    ok(body.length > 100 && S.indexOf('CREATE OR REPLACE FUNCTION "public".' + sig + ' RETURNS boolean\n    LANGUAGE "sql" STABLE SECURITY DEFINER\n    SET "search_path" TO \'public\'\n    AS $$\n' + body + '\n$$;') > -1
      && S.indexOf('REVOKE ALL ON FUNCTION "public".' + sig + ' FROM PUBLIC;\nGRANT ALL ON FUNCTION "public".' + sig + ' TO "authenticated";\nGRANT ALL ON FUNCTION "public".' + sig + ' TO "service_role";') > -1
      && S.indexOf('FUNCTION "public".' + sig + ' TO "anon"') === -1, '(٧) db/schema.sql mirrors ' + fn + ' exactly, with its grants');
  }
  ok(/CREATE POLICY p_syncards_owner_delete ON storage\.objects FOR DELETE TO authenticated\n  USING \(bucket_id = 'syndicate-cards' AND \(storage\.foldername\(name\)\)\[1\] = \(SELECT auth\.uid\(\)\)::text\n         AND NOT public\.syncard_attached\(name\)\);/.test(R), '(٧) fresh-project storage rebuild carries the guarded delete policy');
  ok(/if \(res && res\.error === 'net'\) \{[^}]*var now = await pendRowPath\(\);\n      if \(now\.ok && now\.path === path\) res = \{ ok: true \};\n    \}\n    if \(!res \|\| !res\.ok\) \{/.test(P)
    && /async function pendRowPath\(\) \{\n  try \{\n    var r = await window\.sb\.from\('trial_requests'\)\.select\('syndicate_card_path'\)\.eq\('user_id', PEND\.uid\)\.maybeSingle\(\);/.test(P), '(٧) pending page: a lost attach reply is settled by reading the request, before anything is removed');
  {
    const AR2 = F['admin-render.js'];
    ok(/\{ event: 'INSERT', schema: 'public', table: 'trial_requests' \}/.test(AR2) && /\{ event: 'UPDATE', schema: 'public', table: 'trial_requests' \},\n          function\(payload\) \{ onSignupCardChanged\(payload && payload\.new\); \}\)/.test(AR2), '(٧) admin page listens to request updates too (the card attached from the pending page)');
    /* onSignupCardChanged بـvm */
    const from = AR2.indexOf('function onSignupCardChanged(row) {'), to = AR2.indexOf('// === Unified attention badges');
    const c = { allRequests: [{ id: 'R1', status: 'new', syndicate_card_path: null }, { id: 'R2', status: 'new', syndicate_card_path: 'u2/a.jpg' }], renders: 0 };
    c.renderAll = () => { c.renders++; };
    vm.createContext(c); vm.runInContext(AR2.slice(from, to), c);
    const r1 = c.onSignupCardChanged({ id: 'R1', status: 'accepted', syndicate_card_path: 'u1/card-1.jpg' });
    ok(from > 0 && to > from && r1 === true && c.allRequests[0].syndicate_card_path === 'u1/card-1.jpg' && c.allRequests[0].status === 'new' && c.renders === 1, '(٧) a card that arrives updates that row\'s path only (nothing else from the event) and redraws once');
    ok(c.onSignupCardChanged({ id: 'R1', syndicate_card_path: 'u1/card-1.jpg' }) === false && c.onSignupCardChanged({ id: 'R2', syndicate_card_path: 'u2/a.jpg' }) === false && c.onSignupCardChanged({ id: 'R9', syndicate_card_path: 'x' }) === false && c.onSignupCardChanged(null) === false && c.renders === 1, '(٧) an update that does not change the card, or a row not loaded, redraws nothing');
    ok(c.onSignupCardChanged({ id: 'R2', syndicate_card_path: null }) === true && c.allRequests[1].syndicate_card_path === null && c.renders === 2, '(٧) a card removed (reject) is followed too');
  }

  /* ── (٨) قرارُ المالك «طبّق توصياتك»: الطلبُ الناقص يُستكمَل ولا يُرفض (M305) · لا يُرفع إلا ما فكّه المتصفح ── */
  const M5 = F[MIG5];
  ok(/DROP CONSTRAINT IF EXISTS notification_templates_code_check;\nALTER TABLE public\.notification_templates ADD CONSTRAINT notification_templates_code_check\n  CHECK \(code IN \('wa_reminder','wa_welcome','wa_suspended','wa_renewed','wa_rejected','wa_incomplete'\)\);/.test(M5), '(٨) M305: the code check keeps the five templates and adds wa_incomplete');
  ok(/\) ON CONFLICT \(code\) DO NOTHING;/.test(M5) && !/ON CONFLICT \(code\) DO UPDATE/.test(M5) && !/\b(UPDATE|DELETE FROM) public\.notification_templates/.test(M5.replace(/^--.*$/gm, '')) && /^BEGIN;$/m.test(M5) && /^COMMIT;$/m.test(M5), '(٨) M305: seeds one row in one transaction, never touches a body the admin edited');
  {
    /* M306 بدّلت نصَّ البذرة: النصُّ الحيّ = «SET body» بـM306، وشرطُها = بذرةُ M305 حرفياً */
    const M6 = F[MIG6];
    const esc = t => [...t.matchAll(/E'((?:[^'\\]|\\.)*)'/g)].map(m => m[1].replace(/\\n/g, '\n')).join('');
    const seed305 = esc((M5.split("'wa_incomplete',")[1] || '').split("'[")[0]);
    const sqlBody = esc((M6.split('SET body =')[1] || '').split('variables =')[0]);
    const cond306 = esc((M6.split("WHERE code = 'wa_incomplete'")[1] || '').split('COMMIT;')[0]);
    ok(seed305.length > 80 && cond306 === seed305 && sqlBody !== seed305 && / WHERE code = 'wa_incomplete'\n   AND body =\n  E'/.test(M6) && (M6.replace(/^--.*$/gm, '').match(/\bUPDATE\b/g) || []).length === 1 && !/\b(INSERT|DELETE|ALTER)\b/.test(M6.replace(/^--.*$/gm, '')), '(٨) M306: one UPDATE, only while the body is still the M305 seed character for character (an edited template is left alone)');
    const opened = [], alerts = [];
    const c = { window: {}, console: { log() {}, warn() {}, error() {} }, document: { getElementById: () => null, querySelectorAll: () => [], addEventListener() {} }, setTimeout, clearTimeout,
      PLATFORM_SETTINGS_CACHE: { support_phone: '963934012433' }, supportPhoneVars: () => ({ support_phone: '963934012433' }), SyDialog: { alert: m => { alerts.push(String(m)); } },
      SyDentWA: { open: u => { opened.push(u); } }, sb: null,
      allRequests: [{ id: 'R1', name: 'د. سامر الحلبي', phone: '0933111222', status: 'new' }, { id: 'R2', name: 'رامي', phone: '0944', status: 'new' }],
      signupMissing: r => r.id === 'R1' ? ['الرقم النقابي', 'صورة البطاقة النقابية'] : [] };
    c.window = c; vm.createContext(c);
    let fb = '', defs = [], label = '', url = '', thrown = '';
    try {
      vm.runInContext(W, c); fb = c.FALLBACK_TEMPLATES.wa_incomplete; defs = (c.TPL_VAR_DEFS.wa_incomplete || []).map(v => v.key); label = c.tplCodeLabel('wa_incomplete');
      url = await c.waIncompleteLink('0933111222', 'د. سامر الحلبي', ['الرقم النقابي', 'صورة البطاقة النقابية']);
    } catch (e) { thrown = e.message; }
    ok(!thrown && sqlBody.length > 80 && sqlBody === fb, '(٨) M306: the template body equals the built-in fallback, character for character' + (thrown ? ' — ' + thrown : ''));
    ok(JSON.stringify(defs) === '["name","missing","login_url","other_missing","support_phone","support_email"]' && label === 'طلب استكمال بيانات التسجيل' && /\{missing\}/.test(fb) && /\{login_url\}/.test(fb) && /\{other_missing\}/.test(fb), '(٨) the template carries what is missing and the sign-in link; the editor lists its variables and names it');
    const seedVars = [...(M6.split("'[")[1] || '').matchAll(/"key":"([a-z_]+)"/g)].map(m => m[1]);
    ok(JSON.stringify(seedVars) === JSON.stringify(defs), '(٨) M306: template variables = the editor\'s chips');
    const text = decodeURIComponent((url.split('?text=')[1] || ''));
    ok(/^https:\/\/wa\.me\/963933111222\?text=/.test(url) && text.indexOf('• الرقم النقابي\n• صورة البطاقة النقابية') > -1 && text.indexOf('www.sydent.app') > -1 && text.indexOf('963934012433') > -1 && !/\{[a-z_]+\}/.test(text) && text.indexOf('د. د.') === -1, '(٨) the message lists each missing item on its own line, with the sign-in link and the support number, and no raw placeholder');
    ok(text.indexOf('📷 صورة البطاقة النقابية: سجّل الدخول') > -1 && text.indexOf('✍️ الرقم النقابي: أرسلها بالرد') > -1, '(٨) both missing: the photo line and the «send by reply» line naming the other item');
    const only = async list => decodeURIComponent(((await c.waIncompleteLink('0933111222', 'سامر', list)).split('?text=')[1]) || '');
    const tN = await only(['الرقم النقابي', 'فرع النقابة']), tP = await only(['صورة البطاقة النقابية']);
    ok(tN.indexOf('📷') === -1 && tN.indexOf('sydent.app') === -1 && tN.indexOf('✍️ الرقم النقابي و فرع النقابة: أرسلها بالرد'.replace(' و ', ' و')) > -1 && !/\{[a-z_]+\}/.test(tN) && !/\n{3,}/.test(tN), '(٨) only data missing: no photo line, no sign-in link; the reply line names what to send');
    ok(tP.indexOf('📷 صورة البطاقة النقابية: سجّل الدخول') > -1 && tP.indexOf('✍️') === -1 && !/\{[a-z_]+\}/.test(tP) && !/\n{3,}/.test(tP) && tP.indexOf('للاستفسار: ') > -1, '(٨) only the photo missing: no «send by reply» line');
    c.openWaIncomplete('R1', null); await new Promise(r => setTimeout(r, 30));
    ok(opened.length === 1 && decodeURIComponent(opened[0]).indexOf('• صورة البطاقة النقابية') > -1 && !alerts.length, '(٨) the button builds the message from the request as it is now and opens it through SyDentWA');
    c.openWaIncomplete('R2', null); c.openWaIncomplete('R9', null); await new Promise(r => setTimeout(r, 30));
    ok(opened.length === 1 && alerts.length === 2, '(٨) a request that lacks nothing any more (or is not loaded) opens nothing and says so');
  }
  ok(/'migrations\/304_syncard_guard\.sql',[^\n]*\n    'migrations\/305_signup_incomplete_template\.sql',/.test(F['scripts/db-bootstrap.py']), '(٨) M305 registered in the bootstrap plan right after M304');
  ok(/'migrations\/305_signup_incomplete_template\.sql',[^\n]*\n    'migrations\/306_signup_incomplete_lines\.sql',/.test(F['scripts/db-bootstrap.py']), '(٨) M306 registered in the bootstrap plan right after M305');
  ok(/data-tpl-code="wa_incomplete" onclick="selectTplTab\('wa_incomplete',this\)"/.test(H) && H.indexOf('data-tpl-code="wa_incomplete"') < H.indexOf('data-tpl-code="wa_rejected"'), '(٨) the template editor has the «استكمال طلب» tab, before «رفض طلب»');
  ok(/\(String\(r\.phone \|\| ''\)\.replace\(\/\\D\/g, ''\) \? '<button type="button" class="req-miss-wa" onclick="openWaIncomplete\(\\'' \+ id \+ '\\', event\)">📱 اطلب استكماله<\/button>' : ''\)/.test(F['admin-render.js']), '(٨) the «ناقص» row carries the button only when the request has a phone number');
  ok(/id="rejectIncompleteHint" style="display:none">[^<]*لا يستطيع التسجيل من جديد[^<]*اطلب استكماله/.test(H) && /_rejShow\('rejectIncompleteHint', rejectReasonPicked\(\) === 'incomplete'\);/.test(F['admin-settings.js']), '(٨) the reject window warns, on the «incomplete» reason, that a rejected account cannot register again');
  {
    const ST = F['admin-settings.js'], mN = /var REJECT_HINT_NUDGE = '([^']+)';/.exec(ST), mP = /var REJECT_HINT_PLAIN = '([^']+)';/.exec(ST), mH = /id="rejectIncompleteHint" style="display:none">([^<]*)</.exec(H);
    ok(mN && mP && mH && mH[1] === mN[1] && /اطلب استكماله/.test(mN[1]) && !/اطلب استكماله/.test(mP[1]) && /لا يستطيع التسجيل من جديد/.test(mP[1])
      && /var hasBtn = !!\(rq && signupMissing\(rq\)\.length && String\(rq\.phone \|\| ''\)\.replace\(\/\\D\/g, ''\)\);\n    hint\.textContent = hasBtn \? REJECT_HINT_NUDGE : REJECT_HINT_PLAIN;/.test(ST), '(٨) the hint names the «اطلب استكماله» button only when that request carries it (same condition as the button)');
  }
  {
    /* SyCard.shrink: لا يُرفع إلا ما فكّه المتصفح — دائماً JPEG */
    const run = async (file, how) => {
      const c = { window: {}, URL: { createObjectURL: () => 'blob:x', revokeObjectURL() {} }, document: { createElement: () => ({ getContext: () => ({ fillRect() {}, drawImage() {} }), toBlob(cb) { cb(how === 'noblob' ? null : { size: how === 'big' ? 6 * 1024 * 1024 : 1000 }); } }) } };
      c.Image = function () { const im = this; im.naturalWidth = how === 'zero' ? 0 : 3000; im.naturalHeight = 2000; Object.defineProperty(im, 'src', { set() { setTimeout(() => (how === 'undecodable' ? im.onerror() : im.onload()), 0); } }); };
      c.setTimeout = setTimeout; vm.createContext(c); vm.runInContext(C, c);
      try { return await c.window.SyCard.shrink(file); } catch (e) { return 'ERR:' + e.message; }
    };
    const good = await run({ type: 'image/png', size: 9e6, name: 'a.png' }, 'ok');
    ok(good && good.type === 'image/jpeg' && good.ext === 'jpg' && good.blob.size === 1000, '(٨) a decoded photo is always uploaded as the JPEG the browser drew');
    ok(await run({ type: 'image/heic', size: 2e6, name: 'IMG.HEIC' }, 'undecodable') === 'ERR:heic' && await run({ type: '', size: 2e6, name: 'IMG_2.heif' }, 'undecodable') === 'ERR:heic', '(٨) HEIC/HEIF this browser cannot decode is refused with its own reason (never uploaded as is)');
    ok(await run({ type: 'image/jpeg', size: 100, name: 'broken.jpg' }, 'undecodable') === 'ERR:type' && await run({ type: 'image/png', size: 100, name: 'z.png' }, 'zero') === 'ERR:type' && await run({ type: 'image/png', size: 100, name: 'z.png' }, 'noblob') === 'ERR:type', '(٨) any other file the browser cannot decode or draw is refused too');
    ok(await run({ type: 'image/jpeg', size: 9e6, name: 'huge.jpg' }, 'big') === 'ERR:big', '(٨) a result over the bucket limit is refused');
    ok(!/blob: file/.test(C) && !/\bEXT\b/.test(C), '(٨) no path uploads the original file');
    ok(/e\.message === 'heic'\)\s+\? '❌ هذه الصيغة \(HEIC\) لا يقرؤها متصفحك/.test(A) && /eS\.message === 'heic'\) \? 'هذه الصيغة \(HEIC\) لا يقرؤها متصفحك/.test(P), '(٨) both pages say what to do about HEIC');
    ok(!AR.test(tr('❌ هذه الصيغة (HEIC) لا يقرؤها متصفحك — التقط صورة البطاقة بالكاميرا مباشرة أو اختر صورة JPG')) && !AR.test(tr('هذه الصيغة (HEIC) لا يقرؤها متصفحك — التقط صورة البطاقة بالكاميرا مباشرة أو اختر صورة JPG.')), '(٨) the HEIC message is translated on both pages');
  }

  /* ── الربط بالبوابة ── */
  const V = F['scripts/validate.sh'];
  ok(/sy 'node "\$S\/prove-signup-req\.js" --self-test \| tail -1'/.test(V) && /sy 'python3 "\$S\/dom-smoke\/signup-req\/run\.py" \| tail -1'/.test(V) && /sy 'python3 "\$S\/dom-smoke\/signup-req\/run\.py" --self-test \| tail -1'/.test(V)
    && /sy 'bash "\$S\/signup-req-db\/run\.sh" \| tail -1'/.test(V) && /sy 'bash "\$S\/signup-req-db\/run\.sh" --self-test \| tail -1'/.test(V)
    && /sy 'python3 "\$S\/dom-smoke\/signup-admin\/run\.py" \| tail -1'/.test(V) && /sy 'python3 "\$S\/dom-smoke\/signup-admin\/run\.py" --self-test \| tail -1'/.test(V)
    && /sy 'python3 "\$S\/dom-smoke\/signup-pending\/run\.py" \| tail -1'/.test(V) && /sy 'python3 "\$S\/dom-smoke\/signup-pending\/run\.py" --self-test \| tail -1'/.test(V), 'wired into validate.sh (prover · two browser runs · database run, each with its self-test)');
}

const rep = (f, a, b) => F0 => { const F = Object.assign({}, F0); F[f] = F[f].split(a).join(b); return F; };
const MUTANTS = [
  ['a fourth value allowed by the DB', rep(MIG, "value IN ('required', 'optional', 'hidden'));", "value IN ('required', 'optional', 'hidden', 'off'));")],
  ['seed overwrites the admin choice', rep(MIG, "ON CONFLICT (key) DO NOTHING;", "ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value;")],
  ['visitor reads payment instructions too', rep(MIG, "USING (key IN ('support_phone', 'support_email',\n                 'signup_req_branch'", "USING (key IN ('support_phone', 'support_email', 'payment_instructions_ar',\n                 'signup_req_branch'")],
  ['tenant loses the Sham Cash account', rep(MIG, "'payment_instructions_ar', 'shamcash_account',\n", "'payment_instructions_ar',\n")],
  ['card path in any folder', rep(MIG, "             AND split_part(syndicate_card_path, '/', 1) = user_id::text));", "             ));")],
  ['bucket public', rep(MIG, "VALUES ('syndicate-cards', 'syndicate-cards', false, 5242880,", "VALUES ('syndicate-cards', 'syndicate-cards', true, 5242880,")],
  ['any folder writable', rep(MIG, "  WITH CHECK (bucket_id = 'syndicate-cards' AND (storage.foldername(name))[1] = (SELECT auth.uid())::text\n", "  WITH CHECK (bucket_id = 'syndicate-cards'\n")],
  ['no cap on photos per account', rep(MIG, "\n              AND (SELECT public.syncard_room_ok()));", ");")],
  ['cap counts every account together', rep(MIG, "                       AND o.name LIKE (auth.uid()::text || '/%')) < 5 END;", "                       ) < 5 END;")],
  ['visitors can call the cap function', rep(MIG, "REVOKE ALL ON FUNCTION public.syncard_room_ok() FROM PUBLIC, anon;", "")],
  ['every account reads every card', rep(MIG, "  USING (bucket_id = 'syndicate-cards' AND (SELECT public.is_platform_admin()));\nDROP POLICY IF EXISTS p_syncards_admin_delete", "  USING (bucket_id = 'syndicate-cards');\nDROP POLICY IF EXISTS p_syncards_admin_delete")],
  ['visitors read the bucket', rep(MIG, "CREATE POLICY p_syncards_owner_select ON storage.objects FOR SELECT TO authenticated", "CREATE POLICY p_syncards_owner_select ON storage.objects FOR SELECT TO anon")],
  ['M301 not in the bootstrap plan', rep('scripts/db-bootstrap.py', "    'migrations/301_signup_requirements.sql',", "    #")],
  ['schema snapshot without the column', rep('db/schema.sql', '    "syndicate_card_path" "text",\n', '')],
  ['requirements read through the client session', rep('auth.html', "headers: { apikey: key, Authorization: 'Bearer ' + key }, signal: ctrl ? ctrl.signal : undefined", "signal: ctrl ? ctrl.signal : undefined")],
  ['built-in default lets the card go', rep('auth.html', "var regReq = { branch: 'required', syndicate_no: 'required', card: 'required' };", "var regReq = { branch: 'required', syndicate_no: 'required', card: 'optional' };")],
  ['client accepts bigger than the bucket', rep('signup-card.js', "var MAX = 5 * 1024 * 1024;", "var MAX = 50 * 1024 * 1024;")],
  ['camera forced (no gallery)', rep('auth.html', 'accept="image/jpeg,image/png,image/webp,image/heic,image/heif" tabindex="-1"', 'accept="image/jpeg,image/png,image/webp,image/heic,image/heif" capture="environment" tabindex="-1"')],
  ['save writes all three keys', rep('admin-settings.js', "    if (v !== signupReqNorm(c[f.key])) out.push({ key: f.key, value: v });", "    out.push({ key: f.key, value: v });")],
  ['cache moves before the log', rep('admin-settings.js', "    await logSettingChanges(rows);   // قبل تحديث الكاش: القيمة القديمة تُقرأ منه\n    rows.forEach(function (r) { PLATFORM_SETTINGS_CACHE[r.key] = r.value; });", "    rows.forEach(function (r) { PLATFORM_SETTINGS_CACHE[r.key] = r.value; });\n    await logSettingChanges(rows);")],
  ['refused save still updates the cache', rep('admin-settings.js', "    if (!res.data || res.data.length !== rows.length) { SyDialog.alert('❌ لم تُحفَظ التغييرات — قد تكون الصلاحيات مرفوضة.\\nتأكّد من تشغيل Migration 301 وأن دورك admin.'); return; }", "")],
  ['missing key shows as hidden', rep('admin-settings.js', "  return SIGNUP_REQ_AR[v] ? v : 'required';", "  return SIGNUP_REQ_AR[v] ? v : 'hidden';")],
  ['log shows codes', rep('admin-settings.js', "  return (/^signup_req_/.test(String(key || '')) && SIGNUP_REQ_AR[v]) ? SIGNUP_REQ_AR[v] : v;", "  return v;")],
  ['public URL to the card', rep('admin-settings.js', "storage.from('syndicate-cards').createSignedUrl(req.syndicate_card_path, 120)", "storage.from('syndicate-cards').getPublicUrl(req.syndicate_card_path)")],
  ['long-lived card link', rep('admin-settings.js', "createSignedUrl(req.syndicate_card_path, 120)", "createSignedUrl(req.syndicate_card_path, 86400)")],
  ['card button on every request', rep('admin-render.js', "(r.syndicate_card_path ? '<div class=\"req-info-row\">🖼️", "(true ? '<div class=\"req-info-row\">🖼️")],
  ['a message left untranslated', rep('i18n-en.js', "  '❌ صورة البطاقة النقابية إلزامية — التقط صورة لبطاقتك أو اخترها من المعرض':", "  '❌ صورة البطاقة النقابية إلزامية':")],
  ['pending notice untranslated', rep('i18n-en.js', "  'لم تُرفع صورة البطاقة النقابية بسبب ضعف الاتصال. طلبك مسجَّل — سجّل الدخول بحسابك لرفعها وإكمال الطلب.':", "  'x':")],
  ['browser run not in the gate', rep('scripts/validate.sh', "sy 'python3 \"$S/dom-smoke/signup-req/run.py\" | tail -1'", "# off")],
  ['M302 drops a live template code', rep(MIG2, "('wa_reminder','wa_welcome','wa_suspended','wa_renewed','wa_rejected')", "('wa_reminder','wa_welcome','wa_renewed','wa_rejected')")],
  ['M302 overwrites an edited body', rep(MIG2, ") ON CONFLICT (code) DO NOTHING;", ") ON CONFLICT (code) DO UPDATE SET body = EXCLUDED.body;")],
  ['seed and fallback drift', rep('admin-wa.js', "    'نعتذر، لم يُقبل طلب التسجيل:\\n' +", "    'نعتذر، تعذّر قبول طلب التسجيل:\\n' +")],
  ['template without the reason', rep('admin-wa.js', "    '{reason}\\n\\n' +\n    'للاستفسار: {support_phone}'", "    'للاستفسار: {support_phone}'")],
  ['M302 not in the bootstrap plan', rep('scripts/db-bootstrap.py', "    'migrations/302_signup_reject_template.sql',", "    #")],
  ['missing ignores the settings', rep('admin-settings.js', "    if (signupReqNorm(c[f.key]) === 'required' && !has[f.key]) out.push(SIGNUP_FIELD_AR[f.key]);", "    if (!has[f.key]) out.push(SIGNUP_FIELD_AR[f.key]);")],
  ['purge trusts a refused delete', rep('admin-settings.js', "    if (n !== paths.length) return { ok: false, removed: n, error: 'removed ' + n + ' of ' + paths.length };", "")],
  ['purge lists another bucket', rep('admin-settings.js', "    var bucket = window.sb.storage.from('syndicate-cards');\n    var ls", "    var bucket = window.sb.storage.from('payment-receipts');\n    var ls")],
  ['one-tap reject is back', rep('admin.html', "  if (!await SyDialog.confirm({ message: 'رفض طلب ' + (r.name || '') + '؟', danger: true })) return;\n", "")],
  ['suspend clears the card path', rep('admin.html', "      if (eventType === 'reject' && r.syndicate_card_path) updatePayload.syndicate_card_path = null;", "      if (r.syndicate_card_path) updatePayload.syndicate_card_path = null;")],
  ['photos deleted before the reject is written', rep('admin.html', "  var upd = await window.sb.from('trial_requests')\n    .update(updatePayload)", "  if (eventType === 'reject') { cardPurge = await purgeSyndicateCards(newUserId); }\n  var upd = await window.sb.from('trial_requests')\n    .update(updatePayload)")],
  ['incomplete accepted without asking', rep('admin.html', "    if (!_go) return;", "")],
  ['reject window closable mid-write', rep('admin-settings.js', "  if (rejectCtx && rejectCtx.inFlight) return;   // الرفضُ جارٍ: النافذةُ تبقى حتى يُعرف ما حدث\n", "")],
  ['admin browser run not in the gate', rep('scripts/validate.sh', "sy 'python3 \"$S/dom-smoke/signup-admin/run.py\" | tail -1'", "# off")],
  ['M303 any status may attach', rep(MIG3, "  IF v_status IS DISTINCT FROM 'new' THEN", "  IF v_status = 'rejected' THEN")],
  ['M303 another folder accepted', rep(MIG3, "OR split_part(p_path, '/', 1) <> v_uid::text OR split_part", "OR split_part")],
  ['M303 no photo needed', rep(MIG3, "WHERE o.bucket_id = 'syndicate-cards' AND o.name = p_path) THEN", "WHERE o.bucket_id = 'syndicate-cards') THEN")],
  ['M303 rewrites the status too', rep(MIG3, "SET syndicate_card_path = p_path WHERE user_id = v_uid;", "SET syndicate_card_path = p_path, status = 'accepted' WHERE user_id = v_uid;")],
  ['M303 adds an owner update policy', rep(MIG3, "\nCOMMIT;", "\nCREATE POLICY trial_requests_self_update ON public.trial_requests FOR UPDATE TO authenticated USING (user_id = auth.uid());\nCOMMIT;")],
  ['M303 callable by visitors', rep(MIG3, "REVOKE ALL ON FUNCTION public.signup_attach_card(text) FROM PUBLIC, anon;", "REVOKE ALL ON FUNCTION public.signup_attach_card(text) FROM PUBLIC;")],
  ['M303 not in the bootstrap plan', rep('scripts/db-bootstrap.py', "    'migrations/303_signup_attach_card.sql',", "    #")],
  ['schema snapshot drifts from M303', rep('db/schema.sql', "  IF v_status IS DISTINCT FROM 'new' THEN", "  IF v_status <> 'new' THEN")],
  ['a second copy of the shrinker', rep('pending.html', "function pendEl(id) {", "function shrink(file) { return null; }\nfunction pendEl(id) {")],
  ['card file outside the release token', rep('scripts/cache-bust.sh', "signup-card\\.js|", "")],
  ['upload overwrites', rep('signup-card.js', "upsert: false", "upsert: true")],
  ['one upload try', rep('signup-card.js', "for (var i = 0; i < 2; i++) {", "for (var i = 0; i < 1; i++) {")],
  ['exists on the first try counts', rep('signup-card.js', "if (i > 0 && /exist|duplicate/i", "if (/exist|duplicate/i")],
  ['gif accepted', rep('signup-card.js', "var TYPES = /^image\\/(jpeg|png|webp|heic|heif)$/;", "var TYPES = /^image\\/(jpeg|png|webp|heic|heif|gif)$/;")],
  ['pending page forces the camera', rep('pending.html', 'id="cardFile" class="card-file" accept="image/jpeg,image/png,image/webp,image/heic,image/heif"', 'id="cardFile" class="card-file" accept="image/jpeg,image/png,image/webp,image/heic,image/heif" capture="environment"')],
  ['current photo removed before the new one is attached', rep('pending.html', "    await pendSweep(PEND.path);\n    var path = await window.SyCard.upload(window.sb, PEND.uid, card);", "    var path = await window.SyCard.upload(window.sb, PEND.uid, card);\n    PEND.path = path;\n    await pendSweep(path);")],
  ['pending page edits the request directly', rep('pending.html', "      var r = await window.sb.rpc('signup_attach_card', { p_path: path });", "      var r = await window.sb.from('trial_requests').update({ syndicate_card_path: path }).eq('user_id', PEND.uid);")],
  ['accepted account kept on the pending page', rep('pending.html', "    window.location.replace('index.html');\n    return false;\n  }\n  if (st === 'rejected'", "    return true;\n  }\n  if (st === 'rejected'")],
  ['no bounce guard between the pending page and the app gate', rep('pending.html', "    if (!manual && hop && Date.now() - hop >= 0 && Date.now() - hop < PEND_HOP_MS) { pendAccepted(); return true; }\n", "")],
  ['rejected account keeps its session', rep('pending.html', "    try { await window.sb.auth.signOut({ scope: 'local' }); } catch (e) {}\n    window.location.replace('auth.html?denied='", "    window.location.replace('auth.html?denied='")],
  ['hidden setting still shows the box', rep('pending.html', "return (v === 'optional' || v === 'hidden') ? v : 'required';", "return (v === 'optional') ? v : 'required';")],
  ['stored photo through a public URL', rep('pending.html', ".createSignedUrl(path, 120);", ".getPublicUrl(path);")],
  ['sign-in signs a new request out', rep('auth.html', "        signedIn = true;\n        showMsg('🕐 حسابك قيد المراجعة — جارٍ فتح صفحة الطلب...', 'success');", "        try { await window.sb.auth.signOut({ scope: 'local' }); } catch(e){}\n        signedIn = true;\n        showMsg('🕐 حسابك قيد المراجعة — جارٍ فتح صفحة الطلب...', 'success');")],
  ['sign-up always signs out', rep('auth.html', "    if (!cardFailed) { try { await", "    if (true) { try { await")],
  ['a pending-page text left untranslated', rep('i18n-en.js', "  'رُفعت الصورة ولم تُربط بطلبك — تحقّق من الاتصال ثم أعد المحاولة.':", "  'x2':")],
  ['pending browser run not in the gate', rep('scripts/validate.sh', "sy 'python3 \"$S/dom-smoke/signup-pending/run.py\" | tail -1'", "# off")],
  ['M304 the attached photo is deletable again', rep(MIG4, "\n         AND NOT public.syncard_attached(name));", ");")],
  ['M304 attached asked about any account', rep(MIG4, "WHERE t.user_id = auth.uid() AND t.syndicate_card_path = p_name);", "WHERE t.syndicate_card_path = p_name);")],
  ['M304 a reviewed account uploads', rep(MIG4, "AND t.status IS DISTINCT FROM 'new') THEN false", "AND t.status = 'rejected') THEN false")],
  ['M304 a deleted account uploads', rep(MIG4, "              WHEN NOT EXISTS (SELECT 1 FROM auth.users u WHERE u.id = auth.uid()) THEN false\n", "")],
  ['M304 cap lost', rep(MIG4, "|| '/%')) < 5 END;", "|| '/%')) < 500 END;")],
  ['M304 replaces an admin policy too', rep(MIG4, "\n-- ٢) الرفعُ:", "\nDROP POLICY IF EXISTS p_syncards_admin_delete ON storage.objects;\nCREATE POLICY p_syncards_admin_delete ON storage.objects FOR DELETE TO authenticated USING (bucket_id = 'syndicate-cards');\n-- ٢) الرفعُ:")],
  ['M304 visitors call syncard_attached', rep(MIG4, "REVOKE ALL ON FUNCTION public.syncard_attached(text) FROM PUBLIC, anon;", "REVOKE ALL ON FUNCTION public.syncard_attached(text) FROM PUBLIC;")],
  ['M304 not in the bootstrap plan', rep('scripts/db-bootstrap.py', "    'migrations/304_syncard_guard.sql',", "    #")],
  ['schema snapshot keeps the old upload rule', rep('db/schema.sql', "              WHEN NOT EXISTS (SELECT 1 FROM auth.users u WHERE u.id = auth.uid()) THEN false\n", "")],
  ['storage rebuild keeps the old delete policy', rep('migrations/bootstrap/01_storage_rebuild.sql', "\n         AND NOT public.syncard_attached(name));", ");")],
  ['lost reply treated as a failure', rep('pending.html', "      if (now.ok && now.path === path) res = { ok: true };\n", "")],
  ['lost reply treated as a success without reading', rep('pending.html', "      if (now.ok && now.path === path) res = { ok: true };", "      res = { ok: true };")],
  ['admin page ignores request updates', rep('admin-render.js', "{ event: 'UPDATE', schema: 'public', table: 'trial_requests' }", "{ event: 'DELETE', schema: 'public', table: 'trial_requests' }")],
  ['the update event overwrites the whole row', rep('admin-render.js', "  r.syndicate_card_path = path;\n  if (typeof renderAll", "  Object.assign(r, row);\n  if (typeof renderAll")],
  ['every update redraws', rep('admin-render.js', "  if (!r || (r.syndicate_card_path || null) === path) return false;", "  if (!r) return false;")],
  ['M305 drops a live template code', rep(MIG5, "'wa_renewed','wa_rejected','wa_incomplete')", "'wa_renewed','wa_incomplete')")],
  ['M305 overwrites an edited body', rep(MIG5, ") ON CONFLICT (code) DO NOTHING;", ") ON CONFLICT (code) DO UPDATE SET body = EXCLUDED.body;")],
  ['M306 body and fallback drift', rep('admin-wa.js', "    'لإكمال مراجعة طلبك ينقصنا:\\n' +", "    'ينقص طلبك:\\n' +")],
  ['completion template without the missing list', rep('admin-wa.js', "    '{missing}\\n\\n' +\n    '📷", "    '📷")],
  ['missing items on one line', rep('admin-wa.js', ".filter(function(m) { return m.length > 2; }).join('\\n');", ".filter(function(m) { return m.length > 2; }).join(' ');")],
  ['completion message without the sign-in link', rep('admin-wa.js', "  if (items.indexOf(CARD) !== -1) vars.login_url = 'www.sydent.app';\n", "")],
  ['photo line shown when the photo is not missing', rep('admin-wa.js', "  if (items.indexOf(CARD) !== -1) vars.login_url = 'www.sydent.app';", "  vars.login_url = 'www.sydent.app';")],
  ['reply line shown when only the photo is missing', rep('admin-wa.js', "  if (others.length) vars.other_missing = others.join(' و');", "  vars.other_missing = others.join(' و') || 'أي بيانات أخرى';")],
  ['a line with an unfilled variable is left in the message', rep('admin-wa.js', "    return line.indexOf('{login_url}') === -1 && line.indexOf('{other_missing}') === -1;", "    return true;")],
  ['M306 rewrites an edited template', rep(MIG6, " WHERE code = 'wa_incomplete'\n   AND body =", " WHERE code = 'wa_incomplete'\n   AND true OR body =")],
  ['M306 not in the bootstrap plan', rep('scripts/db-bootstrap.py', "    'migrations/306_signup_incomplete_lines.sql',", "    #")],
  ['the button sends a stale missing list', rep('admin-wa.js', "  if (!r || !miss.length) { SyDialog.alert('لم يعد ينقص هذا الطلب شيء.'); return false; }\n", "")],
  ['M305 not in the bootstrap plan', rep('scripts/db-bootstrap.py', "    'migrations/305_signup_incomplete_template.sql',", "    #")],
  ['schema snapshot refuses the new template', rep('db/schema.sql', ", 'wa_incomplete'::\"text\"])))", "])))")],
  ['no editor tab for the completion template', rep('admin.html', 'data-tpl-code="wa_incomplete" onclick="selectTplTab(\'wa_incomplete\',this)"', 'data-tpl-code="wa_incomplete2" onclick="selectTplTab(\'wa_incomplete2\',this)"')],
  ['completion button without a phone', rep('admin-render.js', "(String(r.phone || '').replace(/\\D/g, '') ? '<button type=\"button\" class=\"req-miss-wa\"", "(true ? '<button type=\"button\" class=\"req-miss-wa\"")],
  ['reject hint points to a button that is not there', rep('admin-settings.js', "hint.textContent = hasBtn ? REJECT_HINT_NUDGE : REJECT_HINT_PLAIN;", "hint.textContent = REJECT_HINT_NUDGE;")],
  ['reject window hint never shown', rep('admin-settings.js', "  _rejShow('rejectIncompleteHint', rejectReasonPicked() === 'incomplete');", "")],
  ['undecodable HEIC uploaded as is', rep('signup-card.js', "        end(reject, new Error((t === 'image/heic' || t === 'image/heif') ? 'heic' : 'type'));", "        end(resolve, { blob: file, type: t, ext: 'heic' });")],
  ['HEIC told as a generic failure', rep('signup-card.js', "(t === 'image/heic' || t === 'image/heif') ? 'heic' : 'type'", "'type'")],
  ['HEIC message untranslated', rep('i18n-en.js', "  'هذه الصيغة (HEIC) لا يقرؤها متصفحك — التقط صورة البطاقة بالكاميرا مباشرة أو اختر صورة JPG.':", "  'x3':")],
  ['database run not in the gate', rep('scripts/validate.sh', "sy 'bash \"$S/signup-req-db/run.sh\" | tail -1'", "# off")]
];

(async () => {
  try { await suite(base); } catch (e) { fail++; console.log('FAIL suite threw:', e && e.stack || e); }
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
    console.log((fail === 0 && all ? '✅' : '❌') + ' prove-signup-req: ' + pass + '/' + (pass + fail) + ' · mutants ' + bit + '/' + MUTANTS.length);
    process.exit(fail === 0 && all ? 0 : 1);
  }
  console.log((fail === 0 ? '✅' : '❌') + ' prove-signup-req: ' + pass + '/' + (pass + fail));
  process.exit(fail === 0 ? 0 : 1);
})();
