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
# one pass on a fresh database: M272 then M274 (each may be a mutant copy) · 0 = every check passed
M2="$ROOT/migrations/272_booking_services.sql"; M3="$ROOT/migrations/274_booking_resources.sql"
pass() {   # $1 = M272 file · $2 = M274 file
  $P -c "drop database if exists bk" -c "create database bk" >/dev/null || return 2
  $P -d bk -f "$DIR/base.sql" >/dev/null && $P -d bk -f "$T/fns.sql" >/dev/null && $P -d bk -f "$1" >/dev/null 2>&1 && $P -d bk -f "$2" >/dev/null 2>&1 || return 2
  OUT="$($P -d bk -At -f "$DIR/test.sql" 2>&1)" || return 1
  FAILS="$(echo "$OUT" | grep '^FAIL' || true)"; LAST="$(echo "$OUT" | tail -1)"
  [ -z "$FAILS" ] && echo "$LAST" | grep -qE '^([0-9]+)/\1$'
}
if [ "${1:-}" != "--self-test" ]; then
  if pass "$M2" "$M3"; then echo "✅ قاعدة الحجز بالخدمات (M272 · M274) على Postgres حقيقي: $LAST"; exit 0; fi
  echo "${FAILS:-$OUT}" | tail -8; echo "❌ قاعدة الحجز بالخدمات (M272 · M274): ${LAST:-خطأ}"; exit 1
fi
# --self-test: each mutant of a migration must turn a check red
RED=0; N=0
while IFS='|' read -r NAME WHICH A B; do
  [ -z "$NAME" ] && continue; N=$((N+1))
  SRC="$M2"; [ "$WHICH" = "274" ] && SRC="$M3"
  python3 - "$SRC" "$T/mut.sql" "$A" "$B" <<'PY' || { echo "مرساةٌ مفقودة: $NAME"; exit 1; }
import sys; s=open(sys.argv[1],encoding='utf-8').read(); a=sys.argv[3].replace('\\n','\n'); b=sys.argv[4].replace('\\n','\n')
assert s.count(a)==1, a; open(sys.argv[2],'w',encoding='utf-8').write(s.replace(a,b))
PY
  if [ "$WHICH" = "274" ]; then pass "$M2" "$T/mut.sql"; else pass "$T/mut.sql" "$M3"; fi && { echo "MUTANT SURVIVED: $NAME"; continue; }
  RED=$((RED+1))
done <<'MUTS'
no chair capacity|274|       AND (nch.n = 0 OR NOT EXISTS (   -- chairs|       AND (true OR NOT EXISTS (   -- chairs
a doctor's own hours ignored|274|       AND NOT EXISTS (SELECT 1 FROM off WHERE off.pid = dc.id|       AND NOT EXISTS (SELECT 1 FROM off WHERE false AND off.pid = dc.id
the service fits past the day's end|274|floor((EXTRACT(EPOCH FROM (i.work_end - i.work_start)) / 60 - sv.dur) / i.slot_minutes)|floor((EXTRACT(EPOCH FROM (i.work_end - i.work_start)) / 60) / i.slot_minutes)
a doctorless request blocks nobody|274|AND (x.pid = dc.id OR x.pid IS NULL) AND x.s < c.e|AND (x.pid = dc.id) AND x.s < c.e
the service list ignores the doctor list|272|             WHERE at.online_provider_ids IS NULL OR cardinality(at.online_provider_ids) = 0 OR dc.id = ANY (at.online_provider_ids)) AS doctors|             WHERE true) AS doctors
internal engine open to anon|274|REVOKE ALL ON FUNCTION public._booking_svc_slots(uuid, uuid, uuid, date, date) FROM anon, authenticated, public;|GRANT EXECUTE ON FUNCTION public._booking_svc_slots(uuid, uuid, uuid, date, date) TO anon;
the patient's doctor not checked|274|  IF NOT v_any AND NOT EXISTS (|  IF false AND NOT EXISTS (
one pending request per clinic slot again|272|  (clinic_id, requested_date, requested_time, COALESCE(provider_id, '00000000-0000-0000-0000-000000000000'::uuid))|  (clinic_id, requested_date, requested_time)
a busy chair still offered|274|       WHERE NOT EXISTS (SELECT 1 FROM busy x WHERE x.d = b.d AND x.oid = o.id AND x.s < b.e AND b.s < x.e)|       WHERE true
a blocked chair still offered|274|         AND NOT EXISTS (SELECT 1 FROM chb h WHERE h.d = b.d AND h.oid = o.id AND h.s < b.e AND b.s < h.e)|         AND true
the service's chair list ignored|274|    SELECT o.* FROM ops o CROSS JOIN svc WHERE svc.oids IS NULL OR cardinality(svc.oids) = 0 OR o.id = ANY (svc.oids)|    SELECT o.* FROM ops o
the template's chair not first|274|       ORDER BY (o.id = svc.def_op) DESC NULLS LAST, (o.default_provider_id = b.pid) DESC NULLS LAST, o.sort_order NULLS LAST, o.id|       ORDER BY o.sort_order NULLS LAST, o.id
devices ignored|274|             SELECT 1 FROM dev v|             SELECT 1 FROM (SELECT * FROM dev WHERE false) v
device quantity ignored|274|AND y.s <= pts.p AND pts.p < y.e) >= v.q))|AND y.s <= pts.p AND pts.p < y.e) >= 1))
the request keeps no chair|274|       v_op)|       NULL)
«any doctor» claimed with one doctor|274|                     AND (v_svc.pids IS NULL OR cardinality(v_svc.pids) = 0 OR cd.id = ANY (v_svc.pids))) > 1,|                     AND (v_svc.pids IS NULL OR cardinality(v_svc.pids) = 0 OR cd.id = ANY (v_svc.pids))) > 0,
MUTS
echo "$([ $RED = $N ] && echo ✅ || echo ❌) قاعدة الحجز بالخدمات (M272 · M274) — الطفرات: $RED/$N"; [ $RED = $N ]
