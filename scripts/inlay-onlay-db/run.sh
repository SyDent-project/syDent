#!/usr/bin/env bash
# M289 — the inlay/onlay tags on a real Postgres (throwaway cluster in /tmp, removed at the end).
# extract.py (live shapes from db/schema.sql, the resto_kind check stripped, plus a clinic veneer saved before M289) →
# migrations/289_inlay_onlay.sql (or a mutant of it) → test.sql. No Postgres binaries ⇒ skip with exit 0.
set -u
DIR="$(cd "$(dirname "$0")" && pwd)"; ROOT="$(cd "$DIR/../.." && pwd)"
BIN="$(ls -d /usr/lib/postgresql/*/bin 2>/dev/null | sort -V | tail -1)"
if [ -z "$BIN" ] || [ ! -x "$BIN/initdb" ]; then echo "⏭️  Postgres غير متاح — تخطّي مثبت قاعدة Inlay/Onlay"; exit 0; fi
T="$(mktemp -d /tmp/iodb.XXXXXX)"; chmod 777 "$T"; PORT=$((59000 + RANDOM % 900))
RUN=""; [ "$(id -u)" = "0" ] && RUN="su nobody -s /bin/bash -c"
start() { if [ -n "$RUN" ]; then $RUN "$1"; else bash -c "$1"; fi; }
cleanup() { start "$BIN/pg_ctl -D $T/data -m immediate stop >/dev/null 2>&1"; rm -rf "$T"; }
trap cleanup EXIT
start "$BIN/initdb -D $T/data -A trust -U postgres >/dev/null && $BIN/pg_ctl -D $T/data -o '-p $PORT -k $T -c jit=off' -l $T/log start >/dev/null" || { echo "⏭️  تعذّر تشغيل Postgres محلي — تخطّي مثبت قاعدة Inlay/Onlay"; exit 0; }
P="psql -h $T -p $PORT -U postgres -v ON_ERROR_STOP=1 -q -X"
MIG="$ROOT/migrations/289_inlay_onlay.sql"
python3 "$DIR/extract.py" > "$T/base.sql" || exit 1
pass() {   # $1 = the M289 file (may be a mutant copy) · 0 = every check passed
  $P -c "drop database if exists vdb" -c "create database vdb" >/dev/null 2>&1 || return 2
  $P -d vdb -f "$T/base.sql" >/dev/null 2>&1 || return 2
  $P -d vdb -f "$1" >/dev/null 2>&1 || return 3
  # the trigger function's own body, callable with an id (NEW := the auth.users row)
  $P -d vdb -c "CREATE FUNCTION public.handle_new_doctor_run(p uuid) RETURNS void LANGUAGE plpgsql AS \$w\$ BEGIN CREATE TRIGGER t_new AFTER UPDATE ON auth.users FOR EACH ROW EXECUTE FUNCTION public.handle_new_doctor(); UPDATE auth.users SET email = email WHERE id = p; DROP TRIGGER t_new ON auth.users; END \$w\$" >/dev/null 2>&1 || return 2
  OUT="$($P -d vdb -At -f "$DIR/test.sql" 2>&1)" || return 1
  FAILS="$(echo "$OUT" | grep '^FAIL' || true)"; LAST="$(echo "$OUT" | tail -1)"
  [ -z "$FAILS" ] && echo "$LAST" | grep -qE '^([0-9]+)/\1$'
}
if [ "${1:-}" != "--self-test" ]; then
  if pass "$MIG"; then echo "✅ قاعدة Inlay/Onlay (M289) على Postgres حقيقي: $LAST"; exit 0; fi
  echo "${FAILS:-${OUT:-build failed}}" | tail -8; echo "❌ قاعدة Inlay/Onlay (M289): ${LAST:-خطأ}"; exit 1
fi
RED=0; N=0
while IFS='|' read -r NAME A B; do
  [ -z "$NAME" ] && continue; N=$((N+1))
  python3 - "$MIG" "$T/mut.sql" "$A" "$B" <<'PY' || { echo "مرساةٌ مفقودة: $NAME"; exit 1; }
import sys; s=open(sys.argv[1],encoding='utf-8').read(); a=sys.argv[3].replace('\\n','\n'); b=sys.argv[4].replace('\\n','\n')
assert s.count(a)==1, a; open(sys.argv[2],'w',encoding='utf-8').write(s.replace(a,b))
PY
  pass "$T/mut.sql"; RC=$?
  # 2 = the test database could not be built: a harness fault, never a caught mutant (#868)
  [ "$RC" = "2" ] && { echo "❌ مثبت قاعدة Inlay/Onlay: تعذّر بناءُ القاعدة عند الطفرة «$NAME»"; exit 1; }
  [ "$RC" = "0" ] && { echo "MUTANT SURVIVED: $NAME"; continue; }
  RED=$((RED+1))
done <<'MUTS'
the inlay tag refused|ARRAY['veneer'::text, 'inlay'::text, 'onlay'::text]|ARRAY['veneer'::text, 'onlay'::text]
the onlay tag refused|ARRAY['veneer'::text, 'inlay'::text, 'onlay'::text]|ARRAY['veneer'::text, 'inlay'::text]
the veneer tag refused|ARRAY['veneer'::text, 'inlay'::text, 'onlay'::text]|ARRAY['inlay'::text, 'onlay'::text]
the tag on any target|'onlay'::text]) AND target_part = 'crown'::text));|'onlay'::text]) OR target_part = 'crown'::text));
the tag open to any value|CHECK (resto_kind IS NULL OR (resto_kind = ANY (ARRAY['veneer'::text, 'inlay'::text, 'onlay'::text]) AND target_part = 'crown'::text));|CHECK (resto_kind IS NULL OR target_part = 'crown'::text);
the inlay not seeded|    (NEW.id, 'inlay', 'Inlay|    (NEW.id, 'inlay-x', 'Inlay
the onlay not seeded|    (NEW.id, 'onlay', 'Onlay|    (NEW.id, 'onlay-x', 'Onlay
the inlay untagged|'emax', NULL, NULL, 'inlay'),|'emax', NULL, NULL, NULL),
the onlay tagged as an inlay|'emax', NULL, NULL, 'onlay')|'emax', NULL, NULL, 'inlay')
the inlay chairside|'#0d9488', '#115e59', 0, false, true, 'crown'|'#0d9488', '#115e59', 0, false, false, 'crown'
the onlay chairside|'#7c3aed', '#4c1d95', 0, false, true, 'crown'|'#7c3aed', '#4c1d95', 0, false, false, 'crown'
the onlay with no material|'permanent', NULL, NULL, NULL, 'emax', NULL, NULL, 'onlay')|'permanent', NULL, NULL, NULL, NULL, NULL, NULL, 'onlay')
the inlay on primary teeth|'حشوة من المخبر داخل السن', 'permanent'|'حشوة من المخبر داخل السن', 'all'
the inlay on a full crown|'#0d9488', '#115e59', 0, false, true, 'crown', 'restorative'|'#0d9488', '#115e59', 0, false, true, 'crown_full', 'restorative'
the onlay at a duplicate position|'restorative', 52, false|'restorative', 51, false
a veneer of round 1 dropped|    (NEW.id, 'veneer-direct', 'فينير مباشر (كومبوزيت)', 'ف', '#f0abfc', '#a21caf', 0, false, false, 'crown', 'prosth_cosmetic', 50, false, false, true, 'قشرة تجميلية بالحشوة على وجه السن', 'permanent', NULL, NULL, NULL, NULL, NULL, NULL, 'veneer'),\n|
the seed overwriting a clinic's row|  ON CONFLICT (doctor_id, treatment_key) DO NOTHING;|  ON CONFLICT (doctor_id, treatment_key) DO UPDATE SET name = EXCLUDED.name;
MUTS
[ "$RED" = "$N" ] && [ "$N" -gt 0 ] && { echo "✅ مثبت قاعدة Inlay/Onlay يحمرّ بكل طفرةٍ بالهجرة ($RED/$N)"; exit 0; }
echo "❌ مثبت قاعدة Inlay/Onlay: $RED/$N طفرةً فقط احمرّت"; exit 1
