#!/usr/bin/env bash
# M309 — ending an appointment in one transaction, on a real Postgres (throwaway cluster in /tmp, removed at the end).
# base.sql (the tables the function reads) →
# migrations/309_complete_appt_visit.sql → test.sql (behaviour checks). No Postgres binaries ⇒ skip with exit 0 (like the acorn guards).
set -u
DIR="$(cd "$(dirname "$0")" && pwd)"; ROOT="$(cd "$DIR/../.." && pwd)"
BIN="$(ls -d /usr/lib/postgresql/*/bin 2>/dev/null | sort -V | tail -1)"
if [ -z "$BIN" ] || [ ! -x "$BIN/initdb" ]; then echo "⏭️  Postgres غير متاح — تخطّي مثبت إنهاء الموعد"; exit 0; fi
T="$(mktemp -d /tmp/avdb.XXXXXX)"; chmod 777 "$T"; PORT=$((57000 + RANDOM % 900))
RUN=""; [ "$(id -u)" = "0" ] && RUN="su nobody -s /bin/bash -c"
start() { if [ -n "$RUN" ]; then $RUN "$1"; else bash -c "$1"; fi; }
cleanup() { start "$BIN/pg_ctl -D $T/data -m immediate stop >/dev/null 2>&1"; rm -rf "$T"; }
trap cleanup EXIT
start "$BIN/initdb -D $T/data -A trust -U postgres >/dev/null && $BIN/pg_ctl -D $T/data -o '-p $PORT -k $T -c jit=off' -l $T/log start >/dev/null" || { echo "⏭️  تعذّر تشغيل Postgres محلي — تخطّي مثبت إنهاء الموعد"; exit 0; }
P="psql -h $T -p $PORT -U postgres -v ON_ERROR_STOP=1 -q -X"
$P -c "create database bk" >/dev/null || exit 1
$P -d bk -f "$DIR/base.sql" >/dev/null && $P -d bk -f "$ROOT/migrations/309_complete_appt_visit.sql" >/dev/null 2>&1 || { echo "❌ بناء القاعدة أو M309 فشل"; exit 1; }
# one pass on a fresh database: 0 = every check passed
pass() {   # $1 = migration file to apply
  $P -c "drop database if exists bk" -c "create database bk" >/dev/null || return 2
  $P -d bk -f "$DIR/base.sql" >/dev/null && $P -d bk -f "$1" >/dev/null 2>&1 || return 2
  OUT="$($P -d bk -At -f "$DIR/test.sql" 2>&1)" || return 1
  FAILS="$(echo "$OUT" | grep '^FAIL' || true)"; LAST="$(echo "$OUT" | tail -1)"
  [ -z "$FAILS" ] && echo "$LAST" | grep -qE '^([0-9]+)/\1$'
}
if [ "${1:-}" != "--self-test" ]; then
  if pass "$ROOT/migrations/309_complete_appt_visit.sql"; then echo "✅ إنهاء الموعد بمعاملة واحدة (M309) على Postgres حقيقي: $LAST"; exit 0; fi
  echo "${FAILS:-$OUT}" | tail -8; echo "❌ إنهاء الموعد بمعاملة واحدة (M309): ${LAST:-خطأ}"; exit 1
fi
# --self-test: each mutant of the migration must turn a check red
RED=0; N=0
while IFS='|' read -r NAME A B; do
  [ -z "$NAME" ] && continue; N=$((N+1))
  python3 - "$ROOT/migrations/309_complete_appt_visit.sql" "$T/mut.sql" "$A" "$B" <<'PY' || { echo "مرساةٌ مفقودة: $NAME"; exit 1; }
import sys; s=open(sys.argv[1],encoding='utf-8').read(); a=sys.argv[3].replace('\\n','\n'); b=sys.argv[4].replace('\\n','\n')
assert s.count(a)==1, a; open(sys.argv[2],'w',encoding='utf-8').write(s.replace(a,b))
PY
  if pass "$T/mut.sql"; then echo "MUTANT SURVIVED: $NAME"; else RED=$((RED+1)); fi
done <<'MUTS'
session count unchecked|    IF v_n <> v_want THEN RAISE EXCEPTION 'visit_session_missing' USING ERRCODE = 'P0001'; END IF;|
any appointment's treatment|AND s.appointment_id = p_appt AND s.status = 'planned';\n    SELECT count(*) INTO v_n FROM public.ledger_sessions s\n     WHERE s.id = ANY (v_sess) AND s.doctor_id = v_uid AND s.appointment_id = p_appt AND|AND s.status = 'planned';\n    SELECT count(*) INTO v_n FROM public.ledger_sessions s\n     WHERE s.id = ANY (v_sess) AND s.doctor_id = v_uid AND
completed rewritten|s.appointment_id = p_appt AND s.status = 'planned';\n    SELECT|s.appointment_id = p_appt;\n    SELECT
detach takes completed|s.appointment_id = p_appt AND s.status = 'planned';\n    GET|s.appointment_id = p_appt;\n    GET
stamp overwritten|COALESCE(t.dismissed_at, p_stamp)|COALESCE(p_stamp, t.dismissed_at)
no stamp|           dismissed_at = COALESCE(t.dismissed_at, p_stamp)|           dismissed_at = t.dismissed_at
status always completed|CASE WHEN p_complete THEN 'completed' ELSE t.status END|'completed'
future follow-up|LEAST(a.date, v_today)|a.date
follow-up keeps its date|CASE WHEN s.parent_id IS NOT NULL AND a.date IS NOT NULL THEN LEAST(a.date, v_today) ELSE s.date END|s.date
every treatment re-dated|WHEN s.parent_id IS NOT NULL AND a.date|WHEN a.date
doctor never unified|CASE WHEN p_unify AND a.provider_id|CASE WHEN false AND a.provider_id
doctor always unified|CASE WHEN p_unify AND a.provider_id|CASE WHEN a.provider_id
planned appointment|  IF a.is_planned THEN RAISE EXCEPTION 'visit_appt_planned' USING ERRCODE = 'P0001'; END IF;|
overlap|  IF v_sess && v_det THEN RAISE EXCEPTION 'visit_bad_request' USING ERRCODE = 'P0001'; END IF;|
bypasses policies|SECURITY INVOKER\nSET|SECURITY DEFINER\nSET
callable signed out|boolean) FROM PUBLIC, anon;|boolean) FROM service_role;
MUTS
echo "$([ $RED = $N ] && echo ✅ || echo ❌) إنهاء الموعد بمعاملة واحدة (M309) — الطفرات: $RED/$N"; [ $RED = $N ]
