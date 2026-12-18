/* prove-backup-self-restore — «↩️ استرجاع الناقص» (M278 · index.html BACKUP block ↔ migrations/278_backup_self_restore.sql)
   The seal: the chunks hashed when the file is downloaded (dashBackupSealChunks, from the rows as read) and the chunks
   rebuilt from the file (dashBackupFileChunks, after a real .xlsx round trip through vendor SheetJS) are the same text,
   byte for byte — long texts joined back, jsonb as text, null apart from '', numbers and booleans as they were, a row
   that points at its own table after the row it points at. One edited cell changes its chunk. Chunks stay small.
   The money family is restored together, in backup order. The function's two lists mirror DASH_BACKUP_TABLES and
   LATE_REFS (scripts/backup-restore.js), and it checks the seal, the account, the subscription, and only adds.
   --self-test also runs mutants that each must be caught. */
'use strict';
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const ROOT = path.join(__dirname, '..');
const IX0 = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
const SQ0 = fs.readFileSync(path.join(ROOT, 'migrations', '278_backup_self_restore.sql'), 'utf8');
const RS = require('./backup-restore.js');

const UID = '11111111-2222-4333-8444-555555555555';
const STAMP = '2026-12-18 10:00';
const SIG = 'data:image/png;base64,' + Array.from({ length: 70001 }, (_, i) => 'AbC9+/أ'[i % 7]).join('');
const FIX = {
  clinic_settings: [{ id: 'c1', owner_id: UID, clinic_name: 'عيادة', lock_pin_hash: 'SECRET', staff_msg_presets: ['أ', 'ب'], ai_features_enabled: true, ratio: 0.1 + 0.2, defs: { a: [1, 'ب'] } }],
  patients: [
    { id: 'p1', doctor_id: UID, name: 'سطر\r\nثانٍ', notes: '', allergies: null, referred_by_patient_id: 'p3' },
    { id: 'p2', doctor_id: UID, name: '=1+1', notes: ' مسافة ', allergies: '', referred_by_patient_id: null },
    { id: 'p3', doctor_id: UID, name: '⟦sydent-long:99⟧ نص', notes: '0012', allergies: 'x', referred_by_patient_id: 'p2', total: 1250000.5 }
  ],
  patient_consents: [{ id: 'k1', owner_id: UID, patient_id: 'p1', signature: SIG, session_ids: ['s1'] }],
  ledger_sessions: Array.from({ length: 650 }, (_, i) => ({ id: 's' + String(i).padStart(4, '0'), doctor_id: UID, patient_id: 'p1', cost: i * 1.5, done: i % 2 === 0, parent_id: i === 0 ? 's0649' : null })),
  teeth_status: [{ doctor_id: UID, patient_id: 'p1', tooth_num: '11', surface: 'B', treatment_key: 'treated' }]
};

function api(ix) {
  const block = ix.slice(ix.indexOf('// BACKUP-BEGIN'), ix.indexOf('// BACKUP-END'));
  return new Function(block + '; return { DASH_BACKUP_TABLES, DASH_BACKUP_SELF_PARENT, DASH_BACKUP_LATE, DASH_BACKUP_FAMILY, dashBackupBuild, dashBackupParse, dashBackupDiff, dashBackupSealChunks, dashBackupFileChunks, dashBackupChunks, dashBackupHash, dashBackupRestoreOrder, dashBackupRestoreReport, dashBackupReport };')();
}
const jsonConst = (sql, name) => { const m = sql.match(new RegExp(name + " CONSTANT jsonb := '([^']*)'")); return m ? JSON.parse(m[1]) : null; };

async function run(ix, sq) {
  const out = [];
  const ok = (c, msg) => out.push([!!c, msg]);
  let A;
  try { A = api(ix); } catch (e) { ok(false, 'load: ' + e.message); return out; }
  const X = RS.loadXLSX();
  const results = A.DASH_BACKUP_TABLES.filter(t => FIX[t[0]]).map(t => ({ t, rows: FIX[t[0]] }));
  const sealed = A.dashBackupSealChunks(UID, STAMP, results);
  const sheets = A.dashBackupBuild(UID, STAMP, results);
  const write = shs => { const wb = X.utils.book_new(); shs.forEach(sh => X.utils.book_append_sheet(wb, X.utils.aoa_to_sheet([sh.headers].concat(sh.rows)), sh.name)); return X.write(wb, { type: 'buffer', bookType: 'xlsx' }); };
  const parse = buf => A.dashBackupParse(X, X.read(new Uint8Array(buf), { type: 'array' }));
  const P = parse(write(sheets));
  const fileChunks = [].concat.apply([], P.tables.map(tb => A.dashBackupFileChunks(P, tb)));
  const st = sealed.map(c => c.text), ft = fileChunks.map(c => c.text);
  ok(st.length > 0 && st.length === ft.length && st.every((t, i) => t === ft[i]), 'the file rebuilds exactly the chunks sealed at download (' + st.length + ' chunks)');
  ok(!/SECRET/.test(st.join('')), 'secret columns are not in the sealed text');
  const pat = JSON.parse(st.find(t => JSON.parse(t).t === 'patients'));
  const col = c => pat.h.indexOf(c);
  ok(pat.r.map(r => r[col('id')]).join() === 'p2,p3,p1', 'a row that points at its own table comes after the row it points at');
  ok(pat.r[2][col('notes')] === '' && pat.r[2][col('allergies')] === null && pat.r[0][col('name')] === '=1+1' && pat.r[1][col('notes')] === '0012', "'' stays apart from null, and text stays text");
  const cs = JSON.parse(st.find(t => JSON.parse(t).t === 'clinic_settings'));
  ok(cs.r[0][cs.h.indexOf('defs')] === '{"a":[1,"ب"]}' && cs.r[0][cs.h.indexOf('ratio')] === 0.1 + 0.2 && cs.r[0][cs.h.indexOf('ai_features_enabled')] === true, 'jsonb as text, numbers and booleans as they were');
  const kc = JSON.parse(st.find(t => JSON.parse(t).t === 'patient_consents'));
  ok(kc.r[0][kc.h.indexOf('signature')] === SIG, 'a text longer than a cell is sealed and rebuilt whole');
  const sess = sealed.filter(c => JSON.parse(c.text).t === 'ledger_sessions');
  ok(sess.length === 3 && sess.every(c => JSON.parse(c.text).r.length <= 300) && [].concat.apply([], sess.map(c => c.keys)).indexOf('s0649') < [].concat.apply([], sess.map(c => c.keys)).indexOf('s0000'), 'big tables split into chunks of at most 300 rows (parents first across chunks)');
  const big = A.dashBackupChunks(UID, STAMP, 'patient_consents', ['id', 'owner_id', 'signature'], Array.from({ length: 12 }, (_, i) => ['k' + i, UID, SIG]));
  ok(big.length >= 2 && big.every(c => c.text.length < 400000 + SIG.length * 2), 'chunks of long texts stay small enough to send');
  ok(sealed.every(c => JSON.parse(c.text).f === 'sydent-seal/1' && JSON.parse(c.text).u === UID && JSON.parse(c.text).s === STAMP), 'each chunk names the seal format, the account and the backup date');
  ok(JSON.stringify(sealed.find(c => JSON.parse(c.text).t === 'teeth_status').keys) === JSON.stringify(['p1|11|B']), 'chunk keys use the same key as the file check');
  /* one edited cell */
  const ed = JSON.parse(JSON.stringify(sheets));
  const shP = ed.find(s => s.name === 'المرضى'); shP.rows[1][shP.headers.indexOf('notes')] = 'معدل';
  const P2 = parse(write(ed));
  const f2 = [].concat.apply([], P2.tables.map(tb => A.dashBackupFileChunks(P2, tb))).map(c => c.text);
  ok(f2.filter((t, i) => t !== st[i]).length === 1, 'one edited cell changes exactly its own chunk');
  const h = await A.dashBackupHash(st[0]);
  ok(h === crypto.createHash('sha256').update(st[0], 'utf8').digest('hex'), 'the browser hash is SHA-256 of the UTF-8 text, as Postgres computes it');
  /* order + family */
  const miss = { patients: { p1: 1 }, ledger_payments: { x: 1 }, payment_splits: { y: 1 }, teeth_status: { z: 1 } };
  const ord = A.dashBackupRestoreOrder(['teeth_status', 'ledger_payments', 'patients'], miss);
  ok(ord.join() === 'patients,ledger_payments,payment_splits,teeth_status', 'restored in backup order; a payment brings the rest of the money family that is missing');
  ok(A.dashBackupRestoreOrder(['patients'], miss).join() === 'patients', 'nothing is added that was not picked outside the money family');
  const rr = A.dashBackupRestoreReport([{ table: 'patients', inserted: 2, existing: 1, skipped: 1 }, { table: 'patients', inserted: 1 }], STAMP, { patients: 'المرضى' });
  ok(rr.indexOf('استُرجع: 3 صفاً') > 0 && rr.indexOf('• المرضى: 3') > 0 && rr.some(l => /^موجودٌ أصلاً فبقي كما هو: 1$/.test(l)) && rr.some(l => /^لم يُسترجع: 1 /.test(l)), 'the result counts restored, already there and not restored');
  const rep = A.dashBackupDiff(P, { patients: [{ id: 'p1' }], clinic_settings: [{ id: 'c1' }] });
  ok(rep.missKeys.patients && rep.missKeys.patients.p2 && rep.missKeys.patients.p3 && !rep.missKeys.patients.p1 && rep.items.some(i => i.table === 'patients'), 'the check keeps which rows are missing, per table');
  ok(A.dashBackupReport(Object.assign({}, rep, { sealed: true })).some(l => /استرجاع الناقص/.test(l) && !/الدعم/.test(l)) && A.dashBackupReport(Object.assign({}, rep, { sealed: false })).some(l => /غير مختوم/.test(l) && /الدعم/.test(l)), 'the report says whether the file can be restored here or through support');
  /* mirrors */
  const ten = jsonConst(sq, 'c_tenant'), late = jsonConst(sq, 'c_late');
  const tmap = {}; A.DASH_BACKUP_TABLES.forEach(t => tmap[t[0]] = t[1]);
  ok(ten && JSON.stringify(ten) === JSON.stringify(tmap), 'the function\'s table list is DASH_BACKUP_TABLES (table → clinic column)');
  ok(late && JSON.stringify(late) === JSON.stringify(RS.LATE_REFS) && A.DASH_BACKUP_LATE.join() === Object.keys(RS.LATE_REFS).join(), 'forward links mirror LATE_REFS (function and page)');
  ok(JSON.stringify(A.DASH_BACKUP_SELF_PARENT) === JSON.stringify(RS.SELF_PARENT), 'self links mirror SELF_PARENT');
  ok(A.DASH_BACKUP_FAMILY.every(t => tmap[t]), 'the money family are backup tables');
  /* the function */
  ok(/encode\(sha256\(convert_to\(p_text, 'UTF8'\)\), 'hex'\)/.test(sq) && /s\.owner_id = v_uid/.test(sq) && /RAISE EXCEPTION 'backup_not_sealed'/.test(sq), 'the function hashes the text itself and needs it sealed for this account');
  ok(/v_doc ->> 'u' IS DISTINCT FROM v_uid::text/.test(sq) && /IF v_obj ->> v_ten IS DISTINCT FROM v_uid::text THEN\s+RAISE/.test(sq), 'another account\'s chunk or row is refused');
  ok(/tenant_access_level\(v_uid\) <> 'full'/.test(sq), 'a read-only subscription cannot restore (the function bypasses RLS)');
  ok(/jsonb_populate_record\(null::public\.%I, \$1\) ON CONFLICT DO NOTHING'/.test(sq) && !/DO UPDATE|DELETE FROM/i.test(sq.replace(/--.*$/gm, '')) && /t\.%I IS NULL/.test(sq), 'only adds: existing rows stay, links are filled only where empty');
  ok(/DISABLE TRIGGER USER[\s\S]*ENABLE TRIGGER USER/.test(sq) && /'lock_timeout', '3s'/.test(sq), 'triggers come back on in the same call; the table lock never waits long');
  ok(/REVOKE ALL ON FUNCTION public\.backup_restore_chunk\(text, boolean\) FROM PUBLIC, anon;/.test(sq) && /REVOKE ALL ON FUNCTION public\._backup_fix\(text, jsonb\) FROM PUBLIC, anon, authenticated;/.test(sq), 'anon cannot call it; the helper is not callable from the API');
  ok(/SELECT public\._sub_guard_table\('public\.backup_seals'\)/.test(sq) && !/backup_seals[^;]*FOR (UPDATE|DELETE)/.test(sq), 'seals: subscription guard, and no update or delete for clients');
  ok(/if \(!pre\.ok\)/.test(ix) && /sealed = true;/.test(ix) && /ignoreDuplicates: true/.test(ix), 'the page restores only after a good fresh backup, and seals every download');
  return out;
}

const MUTANTS = [
  ['sealed from the raw jsonb, not its text', 'ix', "return typeof v === 'object' ? JSON.stringify(v) : v;", 'return v;'],
  ['long text not joined back', 'ix', "return m && (m[1] in parsed.longs) ? parsed.longs[m[1]] : v;", 'return v;'],
  ['self links in backup order', 'ix', 'if (sp && ii >= 0 && pi >= 0) list = _dashBackupParentsFirst(list, ii, pi);', ''],
  ['no row limit per chunk', 'ix', 'cur.length >= DASH_BACKUP_CHUNK_ROWS ||', ''],
  ['secret columns sealed', 'ix', "if (cols.indexOf(k) < 0 && !DASH_BACKUP_SECRET.test(k)) cols.push(k);", 'if (cols.indexOf(k) < 0) cols.push(k);'],
  ['money family split', 'ix', 'if (DASH_BACKUP_FAMILY.some(function (t) { return set[t]; })) ', 'if (0) '],
  ['account left out of the chunk', 'ix', 'f: DASH_BACKUP_SEAL, u: uid,', 'f: DASH_BACKUP_SEAL,'],
  ['missing keys not kept', 'ix', 'if (!have[key]) { miss++; mk[key] = 1; }', 'if (!have[key]) miss++;'],
  ['table list drifts', 'sq', '"teeth_status":"doctor_id",', ''],
  ['forward link list drifts', 'sq', '"expenses":{"supplier_id":"inventory_suppliers"},', ''],
  ['seal not checked', 'sq', "RAISE EXCEPTION 'backup_not_sealed'", "RAISE NOTICE 'backup_not_sealed'"],
  ['row of another account accepted', 'sq', 'IF v_obj ->> v_ten IS DISTINCT FROM v_uid::text THEN', 'IF false THEN'],
  ['read-only subscription restores', 'sq', "IF public.tenant_access_level(v_uid) <> 'full' THEN", 'IF false THEN'],
  ['restore overwrites', 'sq', "jsonb_populate_record(null::public.%I, $1) ON CONFLICT DO NOTHING'", "jsonb_populate_record(null::public.%I, $1) ON CONFLICT DO UPDATE SET id = EXCLUDED.id'"],
  ['link fill overwrites', 'sq', 'AND t.%I IS NULL', ''],
  ['triggers left off', 'sq', "  EXECUTE format('ALTER TABLE public.%I ENABLE TRIGGER USER', v_t);\n", ''],
  ['restore without a fresh backup', 'ix', "if (!pre.ok) {", "if (false) {"]
];

(async function () {
  const base = await run(IX0, SQ0);
  let pass = 0, fail = 0;
  base.forEach(([c, m]) => { if (c) pass++; else { fail++; console.log('FAIL ' + m); } });
  let bit = 0;
  const self = process.argv.includes('--self-test');
  if (self) {
    for (const [name, where, a, b] of MUTANTS) {
      const ix = where === 'ix' ? IX0.replace(a, b) : IX0, sq = where === 'sq' ? SQ0.replace(a, b) : SQ0;
      if (ix === IX0 && sq === SQ0) { console.log('MUTANT DID NOT APPLY: ' + name); continue; }
      let res;
      try { res = await run(ix, sq); } catch (e) { res = [[false, String(e)]]; }
      if (res.some(([c]) => !c)) bit++; else console.log('MUTANT SURVIVED: ' + name);
    }
  }
  const all = !self || bit === MUTANTS.length;
  console.log((fail === 0 && all ? '✅' : '❌') + ' prove-backup-self-restore: ' + pass + '/' + (pass + fail) + (self ? ' · mutants ' + bit + '/' + MUTANTS.length : ''));
  process.exit(fail === 0 && all ? 0 : 1);
})();
