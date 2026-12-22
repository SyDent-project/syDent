#!/usr/bin/env bash
# M291 — the fixed-restoration service (one tooth or a bridge) and the rename on a real Postgres (throwaway cluster in /tmp, removed at the end).
# extract.py (live shapes of doctors · treatments · teeth_status · ledger_sessions from db/schema.sql, M287 stripped) →
# migrations/291_fixed_resto_service.sql (or a mutant of it) → test.sql. No Postgres binaries ⇒ skip with exit 0.
set -u
DIR="$(cd "$(dirname "$0")" && pwd)"; ROOT="$(cd "$DIR/../.." && pwd)"
BIN="$(ls -d /usr/lib/postgresql/*/bin 2>/dev/null | sort -V | tail -1)"
if [ -z "$BIN" ] || [ ! -x "$BIN/initdb" ]; then echo "⏭️  Postgres غير متاح — تخطّي مثبت قاعدة خدمة التعويض"; exit 0; fi
T="$(mktemp -d /tmp/fsvdb.XXXXXX)"; chmod 777 "$T"; PORT=$((59000 + RANDOM % 900))
RUN=""; [ "$(id -u)" = "0" ] && RUN="su nobody -s /bin/bash -c"
start() { if [ -n "$RUN" ]; then $RUN "$1"; else bash -c "$1"; fi; }
cleanup() { start "$BIN/pg_ctl -D $T/data -m immediate stop >/dev/null 2>&1"; rm -rf "$T"; }
trap cleanup EXIT
start "$BIN/initdb -D $T/data -A trust -U postgres >/dev/null && $BIN/pg_ctl -D $T/data -o '-p $PORT -k $T -c jit=off' -l $T/log start >/dev/null" || { echo "⏭️  تعذّر تشغيل Postgres محلي — تخطّي مثبت قاعدة خدمة التعويض"; exit 0; }
P="psql -h $T -p $PORT -U postgres -v ON_ERROR_STOP=1 -q -X"
MIG="$ROOT/migrations/291_fixed_resto_service.sql"
python3 "$DIR/extract.py" > "$T/base.sql" || exit 1
pass() {   # $1 = the M291 file (may be a mutant copy) · 0 = every check passed
  $P -c "drop database if exists fdb" -c "create database fdb" >/dev/null 2>&1 || return 2
  $P -d fdb -f "$T/base.sql" >/dev/null 2>&1 || return 2
  $P -d fdb -f "$DIR/pre.sql" >/dev/null 2>&1 || return 2
  $P -d fdb -f "$1" >/dev/null 2>&1 || return 3
  # the trigger function's own body, callable with an id (NEW := the auth.users row)
  $P -d fdb -c "CREATE FUNCTION public.handle_new_doctor_run(p uuid) RETURNS void LANGUAGE plpgsql AS \$w\$ BEGIN CREATE TRIGGER t_new AFTER UPDATE ON auth.users FOR EACH ROW EXECUTE FUNCTION public.handle_new_doctor(); UPDATE auth.users SET email = email WHERE id = p; DROP TRIGGER t_new ON auth.users; END \$w\$" >/dev/null 2>&1 || return 2
  OUT="$($P -d fdb -At -f "$DIR/test.sql" 2>&1)" || return 1
  FAILS="$(echo "$OUT" | grep '^FAIL' || true)"; LAST="$(echo "$OUT" | tail -1)"
  [ -z "$FAILS" ] && echo "$LAST" | grep -qE '^([0-9]+)/\1$'
}
if [ "${1:-}" != "--self-test" ]; then
  if pass "$MIG"; then echo "✅ قاعدة خدمة التعويض (M291) على Postgres حقيقي: $LAST"; exit 0; fi
  echo "${FAILS:-${OUT:-build failed}}" | tail -8; echo "❌ قاعدة خدمة التعويض (M291): ${LAST:-خطأ}"; exit 1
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
  [ "$RC" = "2" ] && { echo "❌ مثبت قاعدة خدمة التعويض: تعذّر بناءُ القاعدة عند الطفرة «$NAME»"; exit 1; }
  [ "$RC" = "0" ] && { echo "MUTANT SURVIVED: $NAME"; continue; }
  RED=$((RED+1))
done <<'MUTS'
one tooth refused (two at least)|(,[1-4][1-8]){0,15}$'|(,[1-4][1-8]){1,15}$'
a primary tooth accepted|  CHECK (bridge_teeth IS NULL OR (bridge_teeth ~ '^[1-4][1-8](,|  CHECK (bridge_teeth IS NULL OR (bridge_teeth ~ '^[1-8][1-8](,
any list accepted|  CHECK (bridge_teeth IS NULL OR (bridge_teeth ~ '^[1-4][1-8](,[1-4][1-8]){0,15}$'\n         AND|  CHECK (bridge_teeth IS NULL OR (true\n         AND
a tooth number on the jaw session|         AND tooth_num IS NULL AND arch IS NOT NULL AND unit_teeth IS NULL AND denture_unit IS NULL));|         AND arch IS NOT NULL AND unit_teeth IS NULL AND denture_unit IS NULL));
no jaw needed|         AND tooth_num IS NULL AND arch IS NOT NULL AND unit_teeth IS NULL AND denture_unit IS NULL));|         AND tooth_num IS NULL AND unit_teeth IS NULL AND denture_unit IS NULL));
no rename|   SET name = 'إعادة إلصاق'\n WHERE|   SET name = name\n WHERE
a clinic's own name renamed|   AND name = 'الصاق جسر';|   AND name LIKE 'الصاق جسر%';
an untagged row renamed|   AND bridge_svc IS TRUE\n   AND name = 'الصاق جسر';|   AND name = 'الصاق جسر';
another key renamed| WHERE treatment_key = 'custom_1797092825110'\n   AND bridge_svc IS TRUE| WHERE bridge_svc IS TRUE
the catalogue keeps the old name|(NEW.id, 'custom_1797092825110', 'إعادة إلصاق', 'ا',|(NEW.id, 'custom_1797092825110', 'الصاق جسر', 'ا',
MUTS
[ "$RED" = "$N" ] && [ "$N" -gt 0 ] && { echo "✅ مثبت قاعدة خدمة التعويض يحمرّ بكل طفرةٍ بالهجرة ($RED/$N)"; exit 0; }
echo "❌ مثبت قاعدة خدمة التعويض: $RED/$N طفرةً فقط احمرّت"; exit 1
