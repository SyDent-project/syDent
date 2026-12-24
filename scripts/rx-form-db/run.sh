#!/usr/bin/env bash
# M296 — prescription form and amount, on a real Postgres (throwaway cluster in /tmp, removed at the end).
# prescription_items as before the migration (db/schema.sql minus its two columns) with one old row → M284's helper →
# migrations/296 (or a mutant), twice → the checks below. The literal diff against M284 is scripts/prove-rx-form.js.
# No Postgres binaries ⇒ skip with exit 0.
set -u
ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
BIN="$(ls -d /usr/lib/postgresql/*/bin 2>/dev/null | sort -V | tail -1)"
if [ -z "$BIN" ] || [ ! -x "$BIN/initdb" ]; then echo "⏭️  Postgres غير متاح — تخطّي مثبت قاعدة الروشتة"; exit 0; fi
T="$(mktemp -d /tmp/rxdb.XXXXXX)"; chmod 777 "$T"; PORT=$((57900 + RANDOM % 900))
RUN=""; [ "$(id -u)" = "0" ] && RUN="su nobody -s /bin/bash -c"
start() { if [ -n "$RUN" ]; then $RUN "$1"; else bash -c "$1"; fi; }
cleanup() { start "$BIN/pg_ctl -D $T/data -m immediate stop >/dev/null 2>&1"; rm -rf "$T"; }
trap cleanup EXIT
start "$BIN/initdb -D $T/data -A trust -U postgres >/dev/null && $BIN/pg_ctl -D $T/data -o '-p $PORT -k $T -c jit=off' -l $T/log start >/dev/null" || { echo "⏭️  تعذّر تشغيل Postgres محلي — تخطّي مثبت قاعدة الروشتة"; exit 0; }
P="psql -h $T -p $PORT -U postgres -v ON_ERROR_STOP=1 -q -X"
MIG="$ROOT/migrations/296_prescription_form_qty.sql"
$P -c "create role anon nologin" -c "create role authenticated nologin" >/dev/null
gen() {   # $1 = the migration file → base.sql · test.sql
python3 - "$ROOT" "$T" "$1" <<'PY'
import re, sys
root, t, mig = sys.argv[1:]
s = open(root + '/db/schema.sql', encoding='utf-8').read()
b = re.search(r'CREATE TABLE IF NOT EXISTS "public"\."prescription_items" \((.*?)\n\);', s, re.S).group(1)
b = re.sub(r'\n    CONSTRAINT "prescription_items_(?:dose_qty|drug_form)_check".*', '', b)
b = re.sub(r'\n    "(?:drug_form|dose_qty)" "?[a-z]+"?,?', '', b).rstrip().rstrip(',')
assert 'drug_form' not in b and 'dose_qty' not in b
open(t + '/base.sql', 'w', encoding='utf-8').write('CREATE TABLE public.prescription_items (%s\n);\n' % b +
  "INSERT INTO public.prescription_items (owner_id, prescription_id, drug_name, dosage, frequency) VALUES ('11111111-1111-1111-1111-111111111111','22222222-2222-2222-2222-222222222222','old','457','3');\n")
m = open(mig, encoding='utf-8').read()
q = re.search(r"SELECT jsonb_agg\((jsonb_build_object\('drug', i\.drug_name.*?)\) ORDER BY i\.sort_order, i\.id\)", m, re.S).group(1) + ')'
q = q[:-1] if q.count('(') < q.count(')') else q
open(t + '/test.sql', 'w', encoding='utf-8').write('''
CREATE TEMP TABLE r (n serial, ok boolean, name text);
CREATE FUNCTION pg_temp.put(f text, q numeric) RETURNS boolean LANGUAGE plpgsql AS $f$
BEGIN INSERT INTO public.prescription_items (owner_id, prescription_id, drug_name, drug_form, dose_qty)
  VALUES ('11111111-1111-1111-1111-111111111111','22222222-2222-2222-2222-222222222222','new', f, q); RETURN true;
EXCEPTION WHEN check_violation THEN RETURN false; END $f$;
INSERT INTO r (ok, name) SELECT count(*) = 1, 'the old row is kept, with no form and no amount' FROM public.prescription_items WHERE drug_name = 'old' AND dosage = '457' AND frequency = '3' AND drug_form IS NULL AND dose_qty IS NULL;
INSERT INTO r (ok, name) SELECT bool_and(pg_temp.put(f, 1)), 'every form is accepted' FROM unnest(ARRAY['tablet','capsule','syrup','mouthwash','gel','injection','other']) f;
INSERT INTO r (ok, name) SELECT NOT pg_temp.put('pill', 1), 'an unknown form is refused';
INSERT INTO r (ok, name) SELECT pg_temp.put(NULL, NULL) AND pg_temp.put('syrup', 2.5) AND pg_temp.put('syrup', 1000), 'empty, 2.5 and 1000 are accepted';
INSERT INTO r (ok, name) SELECT NOT pg_temp.put('syrup', 0) AND NOT pg_temp.put('syrup', -5) AND NOT pg_temp.put('syrup', 1001), '0, a negative and 1001 are refused';
INSERT INTO r (ok, name) SELECT count(*) = 1, 'the portal item carries form and qty' FROM public.prescription_items i WHERE i.dose_qty = 2.5 AND %s @> '{"form":"syrup","qty":2.5}'::jsonb;
INSERT INTO r (ok, name) SELECT count(*) = 1 AND bool_and(p.prosecdef AND p.provolatile = 's' AND p.proconfig = ARRAY['search_path=public']
    AND has_function_privilege('anon', p.oid, 'EXECUTE') AND NOT EXISTS (SELECT 1 FROM aclexplode(p.proacl) a WHERE a.grantee = 0)), 'portal_info keeps its security shape' FROM pg_proc p WHERE p.proname = 'portal_info';
SELECT 'FAIL ' || name FROM r WHERE NOT ok ORDER BY n;
SELECT count(*) FILTER (WHERE ok) || '/' || count(*) FROM r;
''' % q)
PY
}
pass() {
  gen "$1" || return 2
  $P -c "drop database if exists rx" -c "create database rx" >/dev/null 2>&1 || return 2
  $P -d rx -f "$T/base.sql" >/dev/null 2>"$T/err" || return 2
  $P -d rx -f "$1" >/dev/null 2>"$T/err" || return 3
  $P -d rx -f "$1" >/dev/null 2>"$T/err" || return 3   # idempotent
  OUT="$($P -d rx -At -f "$T/test.sql" 2>&1)" || return 1
  FAILS="$(echo "$OUT" | grep '^FAIL' || true)"; LAST="$(echo "$OUT" | tail -1)"
  [ -z "$FAILS" ] && echo "$LAST" | grep -qE '^([0-9]+)/\1$'
}
if ! pass "$MIG"; then cat "$T/err" 2>/dev/null; echo "${FAILS:-${OUT:-build failed}}" | tail -8; echo "❌ قاعدة الروشتة (M296)"; exit 1; fi
BASE="$LAST"
if [ "${1:-}" != "--self-test" ]; then echo "✅ قاعدة الروشتة (M296) على Postgres حقيقي: $BASE"; exit 0; fi
RED=0; N=0
while IFS=$'\t' read -r NAME A B; do
  [ -z "$NAME" ] && continue; N=$((N+1))
  python3 - "$MIG" "$T/mut.sql" "$A" "$B" <<'PY' || { echo "مرساةٌ مفقودة: $NAME"; exit 1; }
import sys; s=open(sys.argv[1],encoding='utf-8').read(); a, b = sys.argv[3], sys.argv[4]
assert s.count(a)==1, a; open(sys.argv[2],'w',encoding='utf-8').write(s.replace(a,b))
PY
  pass "$T/mut.sql"; RC=$?
  # a mutant counts only when the checks ran and failed (1) — a build that breaks proves nothing
  if [ "$RC" = 1 ]; then RED=$((RED+1)); else echo "MUTANT NOT CAUGHT ($RC): $NAME"; fi
done <<'MUTS'
any form accepted	CHECK (drug_form IS NULL OR drug_form = ANY (ARRAY['tablet', 'capsule', 'syrup', 'mouthwash', 'gel', 'injection', 'other']))	CHECK (true)
syrup not in the list	'capsule', 'syrup', 'mouthwash'	'capsule', 'mouthwash'
zero accepted	dose_qty > 0 AND	dose_qty >= 0 AND
no upper limit	(dose_qty > 0 AND dose_qty <= 1000)	(dose_qty > 0)
old rows given a form	ADD COLUMN IF NOT EXISTS drug_form text	ADD COLUMN IF NOT EXISTS drug_form text DEFAULT 'tablet'
the portal without the amount	'qty', i.dose_qty, 	
the portal open to everyone	REVOKE ALL ON FUNCTION public.portal_info(text) FROM PUBLIC;	GRANT EXECUTE ON FUNCTION public.portal_info(text) TO PUBLIC;
MUTS
if [ "$RED" = "$N" ]; then echo "✅ قاعدة الروشتة (M296): $BASE · $RED/$N طفرات تعضّ"; exit 0; fi
echo "❌ قاعدة الروشتة (M296): $RED/$N طفرات تعضّ"; exit 1
