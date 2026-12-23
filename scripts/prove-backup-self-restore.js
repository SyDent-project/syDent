/* prove-backup-self-restore — «↩️ استرجاع الناقص» (M278 · M280 · index.html BACKUP block ↔ the latest migration that defines _backup_tables)
   Behaviour of the two functions on a real Postgres: scripts/backup-seal-db/run.sh.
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
/* the functions live in M280; a table added to DASH_BACKUP_TABLES needs a new migration that redefines _backup_tables(),
   so the list is taken from the latest migration that defines it and put in M280's place */
const SQF = fs.readdirSync(path.join(ROOT, 'migrations')).filter(f => /^\d+.*\.sql$/.test(f)).sort((a, b) => parseInt(a, 10) - parseInt(b, 10))
  .filter(f => /FUNCTION public\._backup_tables\(\)/.test(fs.readFileSync(path.join(ROOT, 'migrations', f), 'utf8'))).pop();
const LISTFN = /CREATE OR REPLACE FUNCTION public\._backup_tables\(\)[\s\S]*?\$\$;/;
const SQ0 = fs.readFileSync(path.join(ROOT, 'migrations', '280_backup_server_seal.sql'), 'utf8')
  .replace(LISTFN, () => fs.readFileSync(path.join(ROOT, 'migrations', SQF), 'utf8').match(LISTFN)[0]);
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
const tableList = sql => { const m = sql.match(/FUNCTION public\._backup_tables\(\)[\s\S]*?SELECT '(\{[^']*\})'::jsonb/); return m ? JSON.parse(m[1]) : null; };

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
  const ten = tableList(sq), late = jsonConst(sq, 'c_late');
  const tmap = {}; A.DASH_BACKUP_TABLES.forEach(t => tmap[t[0]] = t[1]);
  ok(ten && JSON.stringify(ten) === JSON.stringify(tmap), 'the functions\' table list (_backup_tables in ' + SQF + ') is DASH_BACKUP_TABLES — a new backup table needs a migration that redefines it');
  ok(late && JSON.stringify(late) === JSON.stringify(RS.LATE_REFS) && A.DASH_BACKUP_LATE.join() === Object.keys(RS.LATE_REFS).join(), 'forward links mirror LATE_REFS (function and page)');
  ok(JSON.stringify(A.DASH_BACKUP_SELF_PARENT) === JSON.stringify(RS.SELF_PARENT), 'self links mirror SELF_PARENT');
  ok(A.DASH_BACKUP_FAMILY.every(t => tmap[t]), 'the money family are backup tables');
  /* the function */
  const sealFn = sq.slice(sq.indexOf('FUNCTION public.backup_seal_chunk'), sq.indexOf('FUNCTION public.backup_restore_chunk'));
  const restFn = sq.slice(sq.indexOf('FUNCTION public.backup_restore_chunk'));
  const secretJs = (ix.match(/var DASH_BACKUP_SECRET = \/([^/]+)\/i;/) || [])[1], secretSql = (sealFn.match(/c_secret CONSTANT text := '([^']*)'/) || [])[1];
  ok(sealFn.length > 500 && secretJs && secretJs === secretSql, 'the server seal leaves out the same secret columns as the page');
  ok(/v_got IS DISTINCT FROM v_want THEN RETURN false/.test(sealFn) && /IF v_obj ->> v_ten IS DISTINCT FROM v_uid::text THEN RETURN false;/.test(sealFn)
     && /o IN \(SELECT to_jsonb\(t\) - \$3 FROM public\.%I t WHERE t\.%I = \$2/.test(sealFn) && /IF v_n IS DISTINCT FROM jsonb_array_length\(v_rows\) THEN RETURN false;/.test(sealFn)
     && /INSERT INTO public\.backup_seals[\s\S]*encode\(sha256\(convert_to\(p_text, 'UTF8'\)\), 'hex'\)/.test(sealFn),
     'the server seals a chunk only when every row of it is in the database now, for this account, with all its columns');
  ok(/REVOKE INSERT, UPDATE, DELETE[^;]*ON TABLE public\.backup_seals FROM authenticated;/.test(sq) && /DROP POLICY IF EXISTS backup_seals_owner_insert/.test(sq) && !/GRANT[^;]*(INSERT|ALL)[^;]*backup_seals[^;]*TO authenticated/.test(sq) && /DELETE FROM public\.backup_seals;/.test(sq),
     'a client cannot write a seal; seals written by a browser before are dropped');
  ok(/rpc\('backup_seal_chunk', \{ p_text: c\.text \}\)/.test(ix) && /if \(r\.error \|\| r\.data !== true\) bad = true;/.test(ix) && /sealed = !bad;/.test(ix) && !/from\('backup_seals'\)\s*\.(insert|upsert|update|delete)/.test(ix),
     'the page asks the server to seal each chunk and never writes a seal itself');
  ok(/encode\(sha256\(convert_to\(p_text, 'UTF8'\)\), 'hex'\)/.test(restFn) && /s\.owner_id = v_uid/.test(restFn) && /RAISE EXCEPTION 'backup_not_sealed'/.test(restFn), 'restore hashes the text itself and needs it sealed for this account');
  ok(/v_doc ->> 'u' IS DISTINCT FROM v_uid::text/.test(restFn) && /IF v_obj ->> v_ten IS DISTINCT FROM v_uid::text THEN\s+RAISE/.test(restFn), 'another account\'s chunk or row is refused');
  ok(/tenant_access_level\(v_uid\) <> 'full'/.test(restFn) && /tenant_access_level\(v_uid\) = 'none'/.test(sealFn), 'a read-only subscription cannot restore (it can still seal its download); a blocked one can do neither');
  ok(/jsonb_populate_record\(null::public\.%I, \$1\) ON CONFLICT DO NOTHING'/.test(restFn) && !/DO UPDATE|DELETE FROM public\.%I/i.test(restFn.replace(/--.*$/gm, '')) && /t\.%I IS NULL/.test(restFn), 'only adds: existing rows stay, links are filled only where empty');
  ok(/DISABLE TRIGGER USER[\s\S]*ENABLE TRIGGER USER/.test(restFn) && /'lock_timeout', '3s'/.test(restFn), 'triggers come back on in the same call; the table lock never waits long');
  ok(/p\.proname ~ '\^enforce_\.\*_limit\$'/.test(restFn) && /ENABLE TRIGGER %I', v_t, v_trg\)/.test(restFn) && /SQLERRM NOT LIKE 'PLAN\\_LIMIT\\_%'/.test(restFn) && /'limited', v_lim/.test(restFn), 'plan-limit triggers stay on during restore, and rows over the limit are counted apart');
  ok(/REVOKE ALL ON FUNCTION public\.backup_restore_chunk\(text, boolean\) FROM PUBLIC, anon;/.test(sq) && /REVOKE ALL ON FUNCTION public\.backup_seal_chunk\(text\) FROM PUBLIC, anon;/.test(sq)
     && ['_backup_tables()', '_backup_cols(text)', '_backup_fix(jsonb, jsonb)'].every(f => sq.indexOf('REVOKE ALL ON FUNCTION public.' + f + ' FROM PUBLIC, anon, authenticated;') > 0), 'anon can call neither function; the helpers are not callable from the API');
  ok(/if \(!go\) return;\n/.test(ix) && /hashes\.slice\(j, j \+ 40\)/.test(ix), 'the page restores only after the owner confirms, and asks for seals in short requests');
  const lr = A.dashBackupRestoreReport([{ table: 'patients', inserted: 1, limited: 2 }], STAMP, { patients: 'المرضى' });
  ok(lr.some(l => /^لم يُسترجع بسبب حد الخطة: 2 /.test(l)), 'the result says how many rows the plan limit kept out');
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
  ['secret list drifts', 'sq', "c_secret CONSTANT text := 'pin|hash|token|secret|password'", "c_secret CONSTANT text := 'pin|hash|token'"],
  ['seal without checking the rows', 'sq', '  IF v_n IS DISTINCT FROM jsonb_array_length(v_rows) THEN RETURN false; END IF;\n', ''],
  ['seal with columns left out', 'sq', '  IF v_want IS NULL OR v_got IS DISTINCT FROM v_want THEN RETURN false; END IF;\n', ''],
  ['seal of another clinic\'s row', 'sq', '    IF v_obj ->> v_ten IS DISTINCT FROM v_uid::text THEN RETURN false; END IF;\n', ''],
  ['client insert left open', 'sq', 'REVOKE INSERT, UPDATE, DELETE, TRUNCATE, REFERENCES, TRIGGER ON TABLE public.backup_seals FROM authenticated;\n', ''],
  ['browser seals kept', 'sq', 'DELETE FROM public.backup_seals;', ''],
  ['page writes the seal itself', 'ix', "window.sb.rpc('backup_seal_chunk', { p_text: c.text })", "window.sb.from('backup_seals').upsert({ chunk_hash: c.text })"],
  ['a refused seal still counts', 'ix', 'if (r.error || r.data !== true) bad = true;', 'if (r.error) bad = true;'],
  ['seal not checked', 'sq', "RAISE EXCEPTION 'backup_not_sealed'", "RAISE NOTICE 'backup_not_sealed'"],
  ['row of another account accepted', 'sq', "IF v_obj ->> v_ten IS DISTINCT FROM v_uid::text THEN\n        RAISE EXCEPTION", "IF false THEN\n        RAISE EXCEPTION"],
  ['read-only subscription restores', 'sq', "IF public.tenant_access_level(v_uid) <> 'full' THEN", 'IF false THEN'],
  ['restore overwrites', 'sq', "jsonb_populate_record(null::public.%I, $1) ON CONFLICT DO NOTHING'", "jsonb_populate_record(null::public.%I, $1) ON CONFLICT DO UPDATE SET id = EXCLUDED.id'"],
  ['link fill overwrites', 'sq', 'AND t.%I IS NULL', ''],
  ['triggers left off', 'sq', "  EXECUTE format('ALTER TABLE public.%I ENABLE TRIGGER USER', v_t);\n", ''],
  ['plan limit switched off', 'sq', "    EXECUTE format('ALTER TABLE public.%I ENABLE TRIGGER %I', v_t, v_trg);\n", ''],
  ['limit rows not reported', 'ix', "if (lim) L.push('لم يُسترجع بسبب حد الخطة: '", "if (0) L.push('لم يُسترجع بسبب حد الخطة: '"],
  ['restore without confirming', 'ix', "    if (!go) return;\n", ""]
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
