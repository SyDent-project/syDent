#!/usr/bin/env bash
# M272 — behaviour of the service booking engine on a real Postgres (throwaway cluster in /tmp, removed at the end).
# base.sql (the tables the functions read) → the newest pre-M272 bodies of the booking functions from migrations/ →
# migrations/272_booking_services.sql → test.sql (28 checks). No Postgres binaries ⇒ skip with exit 0 (like the acorn guards).
set -u
DIR="$(cd "$(dirname "$0")" && pwd)"; ROOT="$(cd "$DIR/../.." && pwd)"
BIN="$(ls -d /usr/lib/postgresql/*/bin 2>/dev/null | sort -V | tail -1)"
if [ -z "$BIN" ] || [ ! -x "$BIN/initdb" ]; then echo "⏭️  Postgres غير متاح — تخطّي مثبت قاعدة الحجز بالخدمات"; exit 0; fi
T="$(mktemp -d /tmp/bkdb.XXXXXX)"; chmod 777 "$T"; PORT=$((56000 + RANDOM % 900))
RUN=""; [ "$(id -u)" = "0" ] && RUN="su nobody -s /bin/bash -c"
start() { if [ -n "$RUN" ]; then $RUN "$1"; else bash -c "$1"; fi; }
cleanup() { start "$BIN/pg_ctl -D $T/data -m immediate stop >/dev/null 2>&1"; rm -rf "$T"; }
trap cleanup EXIT
start "$BIN/initdb -D $T/data -A trust -U postgres >/dev/null && $BIN/pg_ctl -D $T/data -o '-p $PORT -k $T -c jit=off' -l $T/log start >/dev/null" || { echo "⏭️  تعذّر تشغيل Postgres محلي — تخطّي مثبت قاعدة الحجز بالخدمات"; exit 0; }
P="psql -h $T -p $PORT -U postgres -v ON_ERROR_STOP=1 -q -X"
$P -c "create database bk" >/dev/null || exit 1
python3 "$DIR/extract.py" _hours_periods _clinic_hours_on booking_clinic_info _clinic_closed_slots _provider_off_slots booking_blocked_slots booking_busy_slots booking_create_request > "$T/fns.sql" || exit 1
$P -d bk -f "$DIR/base.sql" >/dev/null && $P -d bk -f "$T/fns.sql" >/dev/null && $P -d bk -f "$ROOT/migrations/272_booking_services.sql" >/dev/null 2>&1 || { echo "❌ بناء القاعدة أو M272 فشل"; exit 1; }
# one pass on a fresh database: 0 = every check passed
pass() {   # $1 = migration file to apply
  $P -c "drop database if exists bk" -c "create database bk" >/dev/null || return 2
  $P -d bk -f "$DIR/base.sql" >/dev/null && $P -d bk -f "$T/fns.sql" >/dev/null && $P -d bk -f "$1" >/dev/null 2>&1 || return 2
  OUT="$($P -d bk -At -f "$DIR/test.sql" 2>&1)" || return 1
  FAILS="$(echo "$OUT" | grep '^FAIL' || true)"; LAST="$(echo "$OUT" | tail -1)"
  [ -z "$FAILS" ] && echo "$LAST" | grep -qE '^([0-9]+)/\1$'
}
if [ "${1:-}" != "--self-test" ]; then
  if pass "$ROOT/migrations/272_booking_services.sql"; then echo "✅ قاعدة الحجز بالخدمات (M272) على Postgres حقيقي: $LAST"; exit 0; fi
  echo "${FAILS:-$OUT}" | tail -8; echo "❌ قاعدة الحجز بالخدمات (M272): ${LAST:-خطأ}"; exit 1
fi
# --self-test: each mutant of the migration must turn a check red
RED=0; N=0
while IFS='|' read -r NAME A B; do
  [ -z "$NAME" ] && continue; N=$((N+1))
  python3 - "$ROOT/migrations/272_booking_services.sql" "$T/mut.sql" "$A" "$B" <<'PY' || { echo "مرساةٌ مفقودة: $NAME"; exit 1; }
import sys; s=open(sys.argv[1],encoding='utf-8').read(); a=sys.argv[3].replace('\\n','\n'); b=sys.argv[4].replace('\\n','\n')
assert s.count(a)==1, a; open(sys.argv[2],'w',encoding='utf-8').write(s.replace(a,b))
PY
  if pass "$T/mut.sql"; then echo "MUTANT SURVIVED: $NAME"; else RED=$((RED+1)); fi
done <<'MUTS'
no chair capacity|     AND (nch.n = 0 OR NOT EXISTS (|     AND (true OR NOT EXISTS (
a doctor's own hours ignored|     AND NOT EXISTS (SELECT 1 FROM off WHERE off.pid = dc.id|     AND NOT EXISTS (SELECT 1 FROM off WHERE false AND off.pid = dc.id
the service fits past the day's end|     CROSS JOIN LATERAL generate_series(0, GREATEST(-1, floor((EXTRACT(EPOCH FROM (i.work_end - i.work_start)) / 60 - sv.dur) / i.slot_minutes)::int)) AS n|     CROSS JOIN LATERAL generate_series(0, GREATEST(-1, floor((EXTRACT(EPOCH FROM (i.work_end - i.work_start)) / 60) / i.slot_minutes)::int)) AS n
a doctorless request blocks nobody|AND (x.pid = dc.id OR x.pid IS NULL) AND x.s < c.e|AND (x.pid = dc.id) AND x.s < c.e
the service list ignores the doctor list|             WHERE at.online_provider_ids IS NULL OR cardinality(at.online_provider_ids) = 0 OR dc.id = ANY (at.online_provider_ids)) AS doctors|             WHERE true) AS doctors
internal engine open to anon|REVOKE ALL ON FUNCTION public._booking_svc_slots(uuid, uuid, uuid, date, date) FROM anon, authenticated, public;|GRANT EXECUTE ON FUNCTION public._booking_svc_slots(uuid, uuid, uuid, date, date) TO anon;
the patient's doctor not checked|  IF NOT v_any AND NOT EXISTS (|  IF false AND NOT EXISTS (
one pending request per clinic slot again|  (clinic_id, requested_date, requested_time, COALESCE(provider_id, '00000000-0000-0000-0000-000000000000'::uuid))|  (clinic_id, requested_date, requested_time)
MUTS
echo "$([ $RED = $N ] && echo ✅ || echo ❌) قاعدة الحجز بالخدمات (M272) — الطفرات: $RED/$N"; [ $RED = $N ]
