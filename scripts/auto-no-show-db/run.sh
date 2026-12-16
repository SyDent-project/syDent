#!/usr/bin/env bash
# M273 — automatic no-show on a real Postgres (throwaway cluster in /tmp, removed at the end).
# base.sql (the tables the function reads) →
# migrations/273_auto_no_show.sql → test.sql (16 checks). No Postgres binaries ⇒ skip with exit 0 (like the acorn guards).
set -u
DIR="$(cd "$(dirname "$0")" && pwd)"; ROOT="$(cd "$DIR/../.." && pwd)"
BIN="$(ls -d /usr/lib/postgresql/*/bin 2>/dev/null | sort -V | tail -1)"
if [ -z "$BIN" ] || [ ! -x "$BIN/initdb" ]; then echo "⏭️  Postgres غير متاح — تخطّي مثبت عدم الحضور التلقائي"; exit 0; fi
T="$(mktemp -d /tmp/nsdb.XXXXXX)"; chmod 777 "$T"; PORT=$((56000 + RANDOM % 900))
RUN=""; [ "$(id -u)" = "0" ] && RUN="su nobody -s /bin/bash -c"
start() { if [ -n "$RUN" ]; then $RUN "$1"; else bash -c "$1"; fi; }
cleanup() { start "$BIN/pg_ctl -D $T/data -m immediate stop >/dev/null 2>&1"; rm -rf "$T"; }
trap cleanup EXIT
start "$BIN/initdb -D $T/data -A trust -U postgres >/dev/null && $BIN/pg_ctl -D $T/data -o '-p $PORT -k $T -c jit=off' -l $T/log start >/dev/null" || { echo "⏭️  تعذّر تشغيل Postgres محلي — تخطّي مثبت عدم الحضور التلقائي"; exit 0; }
P="psql -h $T -p $PORT -U postgres -v ON_ERROR_STOP=1 -q -X"
$P -c "create database bk" >/dev/null || exit 1
$P -d bk -f "$DIR/base.sql" >/dev/null && $P -d bk -f "$ROOT/migrations/273_auto_no_show.sql" >/dev/null 2>&1 || { echo "❌ بناء القاعدة أو M273 فشل"; exit 1; }
# one pass on a fresh database: 0 = every check passed
pass() {   # $1 = migration file to apply
  $P -c "drop database if exists bk" -c "create database bk" >/dev/null || return 2
  $P -d bk -f "$DIR/base.sql" >/dev/null && $P -d bk -f "$1" >/dev/null 2>&1 || return 2
  OUT="$($P -d bk -At -f "$DIR/test.sql" 2>&1)" || return 1
  FAILS="$(echo "$OUT" | grep '^FAIL' || true)"; LAST="$(echo "$OUT" | tail -1)"
  [ -z "$FAILS" ] && echo "$LAST" | grep -qE '^([0-9]+)/\1$'
}
if [ "${1:-}" != "--self-test" ]; then
  if pass "$ROOT/migrations/273_auto_no_show.sql"; then echo "✅ عدم الحضور التلقائي (M273) على Postgres حقيقي: $LAST"; exit 0; fi
  echo "${FAILS:-$OUT}" | tail -8; echo "❌ عدم الحضور التلقائي (M273): ${LAST:-خطأ}"; exit 1
fi
# --self-test: each mutant of the migration must turn a check red
RED=0; N=0
while IFS='|' read -r NAME A B; do
  [ -z "$NAME" ] && continue; N=$((N+1))
  python3 - "$ROOT/migrations/273_auto_no_show.sql" "$T/mut.sql" "$A" "$B" <<'PY' || { echo "مرساةٌ مفقودة: $NAME"; exit 1; }
import sys; s=open(sys.argv[1],encoding='utf-8').read(); a=sys.argv[3].replace('\\n','\n'); b=sys.argv[4].replace('\\n','\n')
assert s.count(a)==1, a; open(sys.argv[2],'w',encoding='utf-8').write(s.replace(a,b))
PY
  if pass "$T/mut.sql"; then echo "MUTANT SURVIVED: $NAME"; else RED=$((RED+1)); fi
done <<'MUTS'
arrival ignored|       AND a.arrived_at IS NULL AND a.seated_at IS NULL|       AND a.seated_at IS NULL
seat ignored|       AND a.arrived_at IS NULL AND a.seated_at IS NULL|       AND a.arrived_at IS NULL
dismissal ignored|AND a.seated_at IS NULL AND a.dismissed_at IS NULL|AND a.seated_at IS NULL
no cutoff (old ones converted)|       AND a.date >= DATE '2026-12-16'\n|
today converted|       AND a.date <  v_today|       AND a.date <= v_today
planned converted|     WHERE a.is_planned IS NOT TRUE\n|     WHERE true\n
completed converted|NOT IN ('completed','cancelled','no_show','broken')|NOT IN ('cancelled','no_show','broken')
cancelled converted|NOT IN ('completed','cancelled','no_show','broken')|NOT IN ('completed','no_show','broken')
empty status skipped|       AND (a.status IS NULL OR a.status NOT IN|       AND (a.status NOT IN
no activity log|    FROM hit h;|    FROM hit h WHERE false;
no timestamp|       SET status = 'no_show', auto_no_show_at = now()|       SET status = 'no_show'
callable by clients|REVOKE ALL ON FUNCTION public.auto_mark_no_shows() FROM PUBLIC, anon, authenticated;|GRANT EXECUTE ON FUNCTION public.auto_mark_no_shows() TO anon, authenticated;
MUTS
echo "$([ $RED = $N ] && echo ✅ || echo ❌) عدم الحضور التلقائي (M273) — الطفرات: $RED/$N"; [ $RED = $N ]
