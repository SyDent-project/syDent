#!/usr/bin/env bash
# M298 — the activity log is append and archive only, on a real Postgres (throwaway cluster in /tmp, removed at the end).
# base.sql (the live table, its alert trigger, foreign keys, RLS and grants) → migrations/298 twice (idempotent) → test.sql.
# No Postgres binaries ⇒ skip with exit 0 (like the other database provers). --self-test: each mutant must turn a check red.
set -u
DIR="$(cd "$(dirname "$0")" && pwd)"; ROOT="$(cd "$DIR/../.." && pwd)"; MIG="$ROOT/migrations/298_audit_log_append_only.sql"
BIN="$(ls -d /usr/lib/postgresql/*/bin 2>/dev/null | sort -V | tail -1)"
if [ -z "$BIN" ] || [ ! -x "$BIN/initdb" ]; then echo "⏭️  Postgres غير متاح — تخطّي مثبت قفل السجل"; exit 0; fi
T="$(mktemp -d /tmp/aldb.XXXXXX)"; chmod 777 "$T"; PORT=$((57000 + RANDOM % 900))
RUN=""; [ "$(id -u)" = "0" ] && RUN="su nobody -s /bin/bash -c"
start() { if [ -n "$RUN" ]; then $RUN "$1"; else bash -c "$1"; fi; }
cleanup() { start "$BIN/pg_ctl -D $T/data -m immediate stop >/dev/null 2>&1"; rm -rf "$T"; }
trap cleanup EXIT
start "$BIN/initdb -D $T/data -A trust -U postgres >/dev/null && $BIN/pg_ctl -D $T/data -o '-p $PORT -k $T -c jit=off' -l $T/log -w start >/dev/null" || { echo "⏭️  تعذّر تشغيل Postgres محلياً — تخطّي"; exit 0; }
P="psql -h $T -p $PORT -U postgres -v ON_ERROR_STOP=1 -q -X"
pass() {   # $1 = migration file ('' = none)
  $P -c "drop database if exists al" -c "create database al" >/dev/null 2>&1 || return 2
  OUT="$($P -d al -f "$DIR/base.sql" 2>&1)" || return 2
  if [ -n "$1" ]; then OUT="$($P -d al -f "$1" -f "$1" 2>&1)" || return 2; fi
  OUT="$($P -d al -At -f "$DIR/test.sql" 2>&1)" || return 1
  FAILS="$(echo "$OUT" | grep '^FAIL' || true)"; LAST="$(echo "$OUT" | tail -1)"
  [ -z "$FAILS" ] && echo "$LAST" | grep -qE '^([0-9]+)/\1$'
}
if [ "${1:-}" != "--self-test" ]; then
  if [ "${1:-}" = "--before" ]; then pass "" ; echo "${FAILS:-$OUT}"; echo "قبل القفل: ${LAST:-خطأ}"; exit 0; fi
  if pass "$MIG"; then echo "✅ قفل سجل النشاطات (M298) على Postgres حقيقي: $LAST"; exit 0; fi
  echo "${FAILS:-$OUT}" | tail -8; echo "❌ قفل سجل النشاطات (M298): ${LAST:-خطأ}"; exit 1
fi
pass "$MIG" || { echo "❌ الأساس ليس أخضر — لا معنى للطفرات: ${FAILS:-$OUT}"; exit 1; }
RED=0; N=0
while IFS='|' read -r NAME A B; do
  [ -z "$NAME" ] && continue; N=$((N+1))
  python3 - "$MIG" "$T/mut.sql" "$A" "$B" <<'PY' || { echo "مرساةٌ مفقودة: $NAME"; exit 1; }
import sys; s=open(sys.argv[1],encoding='utf-8').read(); a=sys.argv[3]; b=sys.argv[4]
assert s.count(a)==1, a; open(sys.argv[2],'w',encoding='utf-8').write(s.replace(a,b))
PY
  chmod 644 "$T/mut.sql"
  if pass "$T/mut.sql"; then echo "MUTANT SURVIVED: $NAME"; else RED=$((RED+1)); fi
done <<'MUTS'
nothing revoked|REVOKE ALL ON TABLE public.audit_log FROM PUBLIC, anon, authenticated;|
anon keeps its rights|ON TABLE public.audit_log FROM PUBLIC, anon, authenticated;|ON TABLE public.audit_log FROM PUBLIC, authenticated;
deletion allowed|GRANT SELECT, INSERT ON TABLE|GRANT SELECT, INSERT, DELETE ON TABLE
content editable|GRANT UPDATE (is_archived, archived_at) ON|GRANT UPDATE ON
description editable|GRANT UPDATE (is_archived, archived_at)|GRANT UPDATE (is_archived, archived_at, description)
archive broken|GRANT UPDATE (is_archived, archived_at)|GRANT UPDATE (is_archived)
adding broken|GRANT SELECT, INSERT ON TABLE|GRANT SELECT ON TABLE
future kept|IF NEW.created_at > now() THEN NEW.created_at := now(); END IF;|
every time replaced|IF NEW.created_at > now() THEN|IF true THEN
after the alert rules|CREATE TRIGGER trg_audit_log_time|CREATE TRIGGER trg_zz_audit_log_time
MUTS
echo "$([ $RED = $N ] && echo ✅ || echo ❌) قفل سجل النشاطات (M298): 39 توكيداً — الطفرات: $RED/$N"; [ $RED = $N ]
