#!/usr/bin/env node
/* backup-restore.js — turns a clinic's «💾 نسخة احتياطية» Excel file (format sydent-backup/3, or
   the older /2; written by dashBackupBuild in index.html) back into SQL that restores the rows it holds.

   Restore is additive: every row is inserted with ON CONFLICT DO NOTHING, so rows still in the
   database (including ones edited after the backup) are left alone and only missing rows come
   back. User triggers of the table are switched off for the insert and back on in the same
   transaction (no audit rows, no updated_at rewrite, no signup seeding); foreign keys stay on,
   so files run parent tables first, and inside a table that points at itself (SELF_PARENT) the
   rows pointed at come before the rows that point at them. A column that points at a table
   restored LATER in the backup order (LATE_REFS) is left empty on insert and filled by a closing
   «late» file once the table it points at is back. Photos and files are not in the backup; they live in Storage.

   Each SQL file is self-contained: a pg_temp helper reads the target's own column types, so
   jsonb/array cells (written as JSON text) are parsed back, generated columns and columns the
   target no longer has are skipped, and missing columns take their defaults.

   Steps (see docs/reference/RESTORE_FROM_BACKUP_AR.md):
     1. node scripts/backup-restore.js <backup.xlsx> --out <dir>
          [--to-owner <uuid>]   restore into a different account (rewrites the backup's account id)
          [--only t1,t2]        restore only these tables
          [--chunk 300]         rows per SQL file
     2. Run <dir>/00-compare.sql first: per table, rows in the backup and how many are missing now.
     3. Run the numbered restore files in order; each returns the rows it inserted. Each file is
        one transaction, so a file that fails changes nothing. The «-late-» files at the end fill
        the links that point forward (LATE_REFS); each returns the links it filled.

   The backup file holds patient data: keep it and <dir> out of the repository. */
'use strict';
const fs = require('fs');
const path = require('path');

const FORMAT = 'sydent-backup/3';
const FORMATS = ['sydent-backup/2', FORMAT];   // /2: no long-text sheet (cells over 32000 characters were cut)
const LONG_SHEET = 'نصوص طويلة';
const LONG_MARK = /^⟦sydent-long:(\d+)⟧$/;
const META_ROWS = 3;   // الصيغة · الحساب · تاريخ النسخة

function loadXLSX() {
  const src = fs.readFileSync(path.join(__dirname, '..', 'vendor', 'xlsx-0.18.5.full.min.js'), 'utf8');
  const mod = { exports: {} };
  new Function('module', 'exports', 'require', src)(mod, mod.exports, require);
  return mod.exports;
}

function args(argv) {
  const o = { file: null, out: null, toOwner: null, only: null, chunk: 300 };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--out') o.out = argv[++i];
    else if (a === '--to-owner') o.toOwner = argv[++i];
    else if (a === '--only') o.only = argv[++i].split(',').map(s => s.trim()).filter(Boolean);
    else if (a === '--chunk') o.chunk = Math.max(1, parseInt(argv[++i], 10) || 300);
    else if (!o.file) o.file = a;
    else throw new Error('unknown argument: ' + a);
  }
  if (!o.file || !o.out) throw new Error('usage: backup-restore.js <backup.xlsx> --out <dir> [--to-owner uuid] [--only t1,t2] [--chunk n]');
  return o;
}

/* Reads the workbook into { uid, stamp, tables: [{ table, sheet, rows: [obj] }], skipped: [table] }.
   Data sheets follow the notes sheet in the order of the notes rows that carry a row count. */
function readBackup(XLSX, buf) {
  const wb = XLSX.read(buf, { type: 'buffer' });
  const names = wb.SheetNames;
  const aoa = n => XLSX.utils.sheet_to_json(wb.Sheets[n], { header: 1, raw: true, defval: null, blankrows: true });
  const notes = aoa(names[0]);
  // notes[0] = headers; then the meta rows
  const meta = notes.slice(1, 1 + META_ROWS);
  if (!meta[0] || FORMATS.indexOf(meta[0][1]) < 0) throw new Error('not a ' + FORMAT + ' backup (format cell: ' + (meta[0] && meta[0][1]) + ')');
  /* long texts: the last sheet holds (number, part, text); a cell that is exactly a marker of a
     number found there takes the joined parts back. A marker with no parts is an error, not data. */
  const longs = new Map();
  if (names.indexOf(LONG_SHEET) > 0) {
    aoa(LONG_SHEET).slice(1).filter(x => x && x[0] !== null).forEach(x => {
      const k = String(x[0]);
      if (!longs.has(k)) longs.set(k, []);
      longs.get(k)[Number(x[1]) - 1] = (x[2] === null || x[2] === undefined) ? '' : String(x[2]);
    });
    longs.forEach((parts, k) => { for (let i = 0; i < parts.length; i++) if (parts[i] === undefined) throw new Error('long text ' + k + ': part ' + (i + 1) + ' is missing'); });
  }
  const whole = v => {
    const m = (typeof v === 'string') ? v.match(LONG_MARK) : null;
    if (!m) return v;
    if (!longs.has(m[1])) throw new Error('long text ' + m[1] + ' is referenced but not in the «' + LONG_SHEET + '» sheet');
    return longs.get(m[1]).join('');
  };
  const uid = String(meta[1][1] || '');
  const stamp = String(meta[2][1] || '');
  const tables = [], skipped = [];
  let sheetIdx = 1;
  notes.slice(1 + META_ROWS).forEach(r => {
    if (!r || !r[1]) return;
    if (r[2] === null || r[2] === '') { skipped.push(r[1]); return; }
    const sheet = names[sheetIdx++];
    if (!sheet) throw new Error('missing sheet for table ' + r[1]);
    const grid = aoa(sheet);
    const head = grid[0] || [];
    const rows = grid.slice(1).filter(x => x && x.some(v => v !== null)).map(x => {
      const o = {};
      head.forEach((h, i) => { if (h !== null) o[h] = whole(i < x.length ? x[i] : null); });
      return o;
    });
    if (rows.length !== Number(r[2])) throw new Error(r[1] + ': notes say ' + r[2] + ' rows, sheet has ' + rows.length);
    tables.push({ table: String(r[1]), sheet, rows });
  });
  return { uid, stamp, tables, skipped };
}

function quoteTag(json) {
  let tag = '$sydent_restore$', k = 0;
  while (json.indexOf(tag) >= 0) tag = '$sydent_restore' + (++k) + '$';
  return tag;
}
const ident = s => '"' + String(s).replace(/"/g, '""') + '"';

/* pg_temp helpers, defined inside each file's transaction. sydent_fix turns one backup row into
   the target's shape: keys the target lacks and generated columns are dropped, and JSON text in
   json/jsonb/array columns is parsed back. */
const HELPERS = `create function pg_temp.sydent_fix(t text, r jsonb) returns jsonb language sql stable as $f$
  select coalesce(jsonb_object_agg(e.k, case when c.data_type in ('json','jsonb','ARRAY') and jsonb_typeof(e.v) = 'string'
                                             then (e.v #>> '{}')::jsonb else e.v end), '{}'::jsonb)
    from jsonb_each(r) e(k, v)
    join information_schema.columns c
      on c.table_schema = 'public' and c.table_name = t and c.column_name = e.k and c.is_generated <> 'ALWAYS'
$f$;
create function pg_temp.sydent_restore(t text, data jsonb) returns table(table_name text, in_file int, inserted int)
language plpgsql as $f$
declare cols text; n int;
begin
  select string_agg(quote_ident(c.column_name), ', ' order by c.ordinal_position) into cols
    from information_schema.columns c
   where c.table_schema = 'public' and c.table_name = t and c.is_generated <> 'ALWAYS'
     and exists (select 1 from jsonb_array_elements(data) x where x ? c.column_name);
  if cols is null then return query select t, jsonb_array_length(data), 0; return; end if;
  execute format('alter table public.%I disable trigger user', t);
  execute format('with ins as (insert into public.%I (%s) select %s from jsonb_populate_recordset(null::public.%I, '
              || '(select jsonb_agg(pg_temp.sydent_fix(%L, x)) from jsonb_array_elements($1) x)) '
              || 'on conflict do nothing returning 1) select count(*)::int from ins', t, cols, cols, t, t)
    into n using data;
  execute format('alter table public.%I enable trigger user', t);
  return query select t, jsonb_array_length(data), n;
end $f$;
`;

/* Tables whose rows point at other rows of the same table (table → column). The backup is read
   ordered by id, so a row can sit in an earlier file than the row it points at; two files that
   each hold a row the other one needs can then never be inserted in either order. parentsFirst
   keeps the backup order and only moves each row after the row it points at.
   prove-backup-restore checks this list against the self foreign keys in db/schema.sql and migrations/. */
const SELF_PARENT = { ledger_sessions: 'parent_id', patients: 'referred_by_patient_id' };
function parentsFirst(rows, col) {
  const byId = new Map();
  rows.forEach(r => { if (r.id !== null && r.id !== undefined) byId.set(String(r.id), r); });
  const depth = new Map();
  const d = (r, seen) => {
    const k = String(r.id);
    if (depth.has(k)) return depth.get(k);
    const p = (r[col] === null || r[col] === undefined) ? null : byId.get(String(r[col]));
    const v = (!p || p === r || seen.has(k)) ? 0 : d(p, seen.add(k)) + 1;
    depth.set(k, v);
    return v;
  };
  return rows.map((r, i) => [d(r, new Set()), i, r]).sort((a, b) => a[0] - b[0] || a[1] - b[1]).map(x => x[2]);
}

/* Columns that point at a table restored LATER in the backup order (table → { column: referenced table }).
   Inserted as they are, such a row fails on its foreign key until the other table is back, and two of
   them can make a cycle no order of files resolves: ledger_sessions.face_photo_id → patient_documents
   (M246) while patient_documents.session_id → ledger_sessions. So the column goes in empty, and a
   closing «late» file per column fills it where it is still empty and the row it names exists.
   prove-backup-restore checks this list against every forward foreign key of db/schema.sql and
   migrations/ in the order dashBackupBuild (index.html) writes the tables. */
const LATE_REFS = {
  appointment_types: { default_lab_id: 'labs', default_treatment_id: 'treatments' },
  expenses: { supplier_id: 'inventory_suppliers' },
  ledger_sessions: { face_photo_id: 'patient_documents' },
  patient_documents: { lab_order_id: 'lab_orders' },
  inventory_movements: { count_id: 'inventory_counts', receipt_id: 'inventory_receipts' }
};
function lateSql(table, col, ref, json, tag) {
  return 'begin;\n' +
    'alter table public.' + ident(table) + ' disable trigger user;\n' +
    'with v as (select x ->> \'id\' as id, x ->> \'ref\' as ref from jsonb_array_elements(' + tag + json + tag + '::jsonb) x),\n' +
    '     u as (update public.' + ident(table) + ' t set ' + ident(col) + ' = r.id from v join public.' + ident(ref) + ' r on r.id::text = v.ref\n' +
    '            where t.id::text = v.id and t.' + ident(col) + ' is null returning 1)\n' +
    "select '" + table + '.' + col + "' as table_name, " + 'jsonb_array_length(' + tag + json + tag + '::jsonb) as in_file, (select count(*)::int from u) as inserted;\n' +
    'alter table public.' + ident(table) + ' enable trigger user;\n' +
    'commit;\n';
}

/* Builds { compare, files: [{ name, sql, table, rows }], report } without touching the database. */
function plan(backup, opts) {
  opts = opts || {};
  const chunk = opts.chunk || 300;
  const files = [], report = [], cmp = [], late = [];
  let n = 0;
  backup.tables.forEach(tb => {
    if (opts.only && opts.only.indexOf(tb.table) < 0) return;
    if (!tb.rows.length) return;
    let rows = tb.rows.map(r => {
      const o = {};
      Object.keys(r).forEach(c => {
        let v = r[c];
        if (v === undefined) v = null;
        if (opts.toOwner && backup.uid && v === backup.uid) v = opts.toOwner;
        o[c] = v;
      });
      return o;
    });
    if (LATE_REFS[tb.table] && 'id' in rows[0]) {
      const L = LATE_REFS[tb.table];
      Object.keys(L).forEach(col => {
        const links = rows.filter(r => r[col] !== null && r[col] !== undefined && r.id !== null).map(r => ({ id: String(r.id), ref: String(r[col]) }));
        if (links.length) late.push({ table: tb.table, col, ref: L[col], links });
      });
      rows = rows.map(r => { const o = Object.assign({}, r); Object.keys(L).forEach(col => { if (col in o) o[col] = null; }); return o; });
    }
    if (SELF_PARENT[tb.table]) rows = parentsFirst(rows, SELF_PARENT[tb.table]);
    if ('id' in rows[0]) {
      const ids = JSON.stringify(rows.map(r => r.id).filter(x => x !== null).map(String));
      const tag = quoteTag(ids);
      cmp.push("select '" + tb.table + "' as table_name, " + rows.length + ' as in_backup, ' +
        '(select count(*) from jsonb_array_elements_text(' + tag + ids + tag + '::jsonb) b(id) ' +
        'where not exists (select 1 from public.' + ident(tb.table) + ' x where x.id::text = b.id)) as missing_now');
    } else {
      cmp.push("select '" + tb.table + "' as table_name, " + rows.length + ' as in_backup, null::bigint as missing_now');
    }
    for (let i = 0; i < rows.length; i += chunk) {
      const part = rows.slice(i, i + chunk);
      const json = JSON.stringify(part);
      const tag = quoteTag(json);
      const sql = 'begin;\n' + HELPERS +
        "select * from pg_temp.sydent_restore('" + tb.table + "', " + tag + json + tag + '::jsonb);\ncommit;\n';
      n++;
      files.push({ name: String(n).padStart(3, '0') + '-' + tb.table + '.sql', sql, table: tb.table, rows: part.length });
    }
  });
  late.forEach(L => {
    for (let i = 0; i < L.links.length; i += chunk) {
      const json = JSON.stringify(L.links.slice(i, i + chunk));
      n++;
      files.push({ name: String(n).padStart(3, '0') + '-late-' + L.table + '.' + L.col + '.sql', sql: lateSql(L.table, L.col, L.ref, json, quoteTag(json)),
                   table: L.table, rows: Math.min(chunk, L.links.length - i), late: L.col });
    }
  });
  return { compare: cmp.join('\nunion all\n') + '\norder by 1;\n', files, report };
}

function main() {
  const o = args(process.argv.slice(2));
  const XLSX = loadXLSX();
  const backup = readBackup(XLSX, fs.readFileSync(o.file));
  const p = plan(backup, { toOwner: o.toOwner, only: o.only, chunk: o.chunk });
  fs.mkdirSync(o.out, { recursive: true });
  fs.writeFileSync(path.join(o.out, '00-compare.sql'), p.compare);
  p.files.forEach(f => fs.writeFileSync(path.join(o.out, f.name), f.sql));
  console.log('backup of account ' + backup.uid + ' taken ' + backup.stamp);
  console.log(backup.tables.length + ' tables · ' + backup.tables.reduce((a, t) => a + t.rows.length, 0) + ' rows · ' + p.files.length + ' restore files → ' + o.out);
  if (backup.skipped.length) console.log('tables that failed to read at backup time: ' + backup.skipped.join(', '));
  p.report.forEach(l => console.log('! ' + l));
}

if (require.main === module) {
  try { main(); } catch (e) { console.error('✗ ' + e.message); process.exit(1); }
}
module.exports = { loadXLSX, readBackup, plan, HELPERS, FORMAT, FORMATS, LONG_SHEET, SELF_PARENT, LATE_REFS, parentsFirst };
