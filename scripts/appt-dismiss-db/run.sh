#!/usr/bin/env bash
# M277 — completed today stamps dismissed_at on a real Postgres (throwaway cluster in /tmp, removed at the end).
# base.sql (the tables the function reads) →
# migrations/277_appt_completed_dismissed.sql → test.sql (12 checks). No Postgres binaries ⇒ skip with exit 0 (like the acorn guards).
set -u
DIR="$(cd "$(dirname "$0")" && pwd)"; ROOT="$(cd "$DIR/../.." && pwd)"
BIN="$(ls -d /usr/lib/postgresql/*/bin 2>/dev/null | sort -V | tail -1)"
if [ -z "$BIN" ] || [ ! -x "$BIN/initdb" ]; then echo "⏭️  Postgres غير متاح — تخطّي مثبت ختم الخروج"; exit 0; fi
T="$(mktemp -d /tmp/addb.XXXXXX)"; chmod 777 "$T"; PORT=$((56000 + RANDOM % 900))
RUN=""; [ "$(id -u)" = "0" ] && RUN="su nobody -s /bin/bash -c"
start() { if [ -n "$RUN" ]; then $RUN "$1"; else bash -c "$1"; fi; }
cleanup() { start "$BIN/pg_ctl -D $T/data -m immediate stop >/dev/null 2>&1"; rm -rf "$T"; }
trap cleanup EXIT
start "$BIN/initdb -D $T/data -A trust -U postgres >/dev/null && $BIN/pg_ctl -D $T/data -o '-p $PORT -k $T -c jit=off' -l $T/log start >/dev/null" || { echo "⏭️  تعذّر تشغيل Postgres محلي — تخطّي مثبت ختم الخروج"; exit 0; }
P="psql -h $T -p $PORT -U postgres -v ON_ERROR_STOP=1 -q -X"
$P -c "create database bk" >/dev/null || exit 1
$P -d bk -f "$DIR/base.sql" >/dev/null && $P -d bk -f "$ROOT/migrations/277_appt_completed_dismissed.sql" >/dev/null 2>&1 || { echo "❌ بناء القاعدة أو M277 فشل"; exit 1; }
# one pass on a fresh database: 0 = every check passed
pass() {   # $1 = migration file to apply
  $P -c "drop database if exists bk" -c "create database bk" >/dev/null || return 2
  $P -d bk -f "$DIR/base.sql" >/dev/null && $P -d bk -f "$1" >/dev/null 2>&1 || return 2
  OUT="$($P -d bk -At -f "$DIR/test.sql" 2>&1)" || return 1
  FAILS="$(echo "$OUT" | grep '^FAIL' || true)"; LAST="$(echo "$OUT" | tail -1)"
  [ -z "$FAILS" ] && echo "$LAST" | grep -qE '^([0-9]+)/\1$'
}
if [ "${1:-}" != "--self-test" ]; then
  if pass "$ROOT/migrations/277_appt_completed_dismissed.sql"; then echo "✅ ختم الخروج عند الإكمال (M277) على Postgres حقيقي: $LAST"; exit 0; fi
  echo "${FAILS:-$OUT}" | tail -8; echo "❌ ختم الخروج عند الإكمال (M277): ${LAST:-خطأ}"; exit 1
fi
# --self-test: each mutant of the migration must turn a check red
RED=0; N=0
while IFS='|' read -r NAME A B; do
  [ -z "$NAME" ] && continue; N=$((N+1))
  python3 - "$ROOT/migrations/277_appt_completed_dismissed.sql" "$T/mut.sql" "$A" "$B" <<'PY' || { echo "مرساةٌ مفقودة: $NAME"; exit 1; }
import sys; s=open(sys.argv[1],encoding='utf-8').read(); a=sys.argv[3].replace('\\n','\n'); b=sys.argv[4].replace('\\n','\n')
assert s.count(a)==1, a; open(sys.argv[2],'w',encoding='utf-8').write(s.replace(a,b))
PY
  if pass "$T/mut.sql"; then echo "MUTANT SURVIVED: $NAME"; else RED=$((RED+1)); fi
done <<'MUTS'
no stamp|    NEW.dismissed_at := now();|    NULL;
status ignored|  IF NEW.status = 'completed'\n     AND|  IF true\n     AND
re-stamp completed|     AND (TG_OP = 'INSERT' OR OLD.status IS DISTINCT FROM 'completed')\n|
planned stamped|     AND NEW.is_planned IS NOT TRUE\n|
overwrite stamp|     AND NEW.dismissed_at IS NULL\n|
any day stamped|     AND NEW.date = (now() AT TIME ZONE 'Asia/Damascus')::date THEN|     THEN
insert skipped|  BEFORE INSERT OR UPDATE OF status ON|  BEFORE UPDATE OF status ON
callable by clients|REVOKE ALL ON FUNCTION public.appt_completed_stamp_dismissed() FROM PUBLIC, anon, authenticated;|GRANT EXECUTE ON FUNCTION public.appt_completed_stamp_dismissed() TO authenticated;
MUTS
echo "$([ $RED = $N ] && echo ✅ || echo ❌) ختم الخروج عند الإكمال (M277) — الطفرات: $RED/$N"; [ $RED = $N ]
