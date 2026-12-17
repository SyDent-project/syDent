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
M2="$ROOT/migrations/272_booking_services.sql"; M3="$ROOT/migrations/274_booking_resources.sql"; M5="$ROOT/migrations/275_booking_multi.sql"; M6="$ROOT/migrations/276_aesthetic_practitioner.sql"
pass() {   # $1 = M272 file · $2 = M274 file · $3 = M275 file · $4 = M276 file
  $P -c "drop database if exists bk" -c "create database bk" >/dev/null || return 2
  $P -d bk -f "$DIR/base.sql" >/dev/null && $P -d bk -f "$T/fns.sql" >/dev/null && $P -d bk -f "$1" >/dev/null 2>&1 && $P -d bk -f "$2" >/dev/null 2>&1 && $P -d bk -f "${3:-$M5}" >/dev/null 2>&1 && $P -d bk -f "${4:-$M6}" >/dev/null 2>&1 || return 2
  OUT="$($P -d bk -At -f "$DIR/test.sql" 2>&1)" || return 1
  FAILS="$(echo "$OUT" | grep '^FAIL' || true)"; LAST="$(echo "$OUT" | tail -1)"
  [ -z "$FAILS" ] && echo "$LAST" | grep -qE '^([0-9]+)/\1$'
}
if [ "${1:-}" != "--self-test" ]; then
  if pass "$M2" "$M3" "$M5"; then echo "✅ قاعدة الحجز بالخدمات (M272 · M274 · M275 · M276) على Postgres حقيقي: $LAST"; exit 0; fi
  echo "${FAILS:-$OUT}" | tail -8; echo "❌ قاعدة الحجز بالخدمات (M272 · M274 · M275 · M276): ${LAST:-خطأ}"; exit 1
fi
# --self-test: each mutant of a migration must turn a check red
RED=0; N=0
while IFS='|' read -r NAME WHICH A B; do
  [ -z "$NAME" ] && continue; N=$((N+1))
  SRC="$M2"; [ "$WHICH" = "274" ] && SRC="$M3"; [ "$WHICH" = "275" ] && SRC="$M5"; [ "$WHICH" = "276" ] && SRC="$M6"
  # a later migration that re-creates the same function carries the same mutation (M276 copies the M275 bodies)
  python3 - "$SRC" "$T/mut.sql" "$A" "$B" "$M6" "$T/mut6.sql" "$WHICH" <<'PY' || { echo "مرساةٌ مفقودة: $NAME"; exit 1; }
import sys; s=open(sys.argv[1],encoding='utf-8').read(); a=sys.argv[3].replace('\\n','\n'); b=sys.argv[4].replace('\\n','\n')
assert s.count(a)==1, a; open(sys.argv[2],'w',encoding='utf-8').write(s.replace(a,b))
s6=open(sys.argv[5],encoding='utf-8').read()
if sys.argv[7] != '276' and s6.count(a) == 1: s6 = s6.replace(a, b)
open(sys.argv[6],'w',encoding='utf-8').write(s6)
PY
  case "$WHICH" in 274) pass "$M2" "$T/mut.sql" "$M5" "$T/mut6.sql";; 275) pass "$M2" "$M3" "$T/mut.sql" "$T/mut6.sql";; 276) pass "$M2" "$M3" "$M5" "$T/mut.sql";; *) pass "$T/mut.sql" "$M3" "$M5" "$T/mut6.sql";; esac && { echo "MUTANT SURVIVED: $NAME"; continue; }
  RED=$((RED+1))
done <<'MUTS'
the page is not told the provider's kind|276|jsonb_build_object('id', dc.id, 'name', dc.name, 'kind', dc.kind)|jsonb_build_object('id', dc.id, 'name', dc.name)
the aesthetic practitioner not offered on the page|276|            WHERE cd.owner_id = p_clinic AND cd.is_active IS NOT FALSE AND COALESCE(cd.provider_type, 'doctor') IN ('doctor', 'aesthetic')),|            WHERE cd.owner_id = p_clinic AND cd.is_active IS NOT FALSE AND COALESCE(cd.provider_type, 'doctor') = 'doctor'),
the page closes when only she works|276|               AND COALESCE(provider_type, 'doctor') IN ('doctor', 'aesthetic')),|               AND COALESCE(provider_type, 'doctor') = 'doctor'),
her own hours ignored|276|       AND COALESCE(cd.provider_type, 'doctor') IN ('doctor', 'aesthetic')   -- dentists + aesthetic|       AND COALESCE(cd.provider_type, 'doctor') = 'doctor'   -- dentists + aesthetic
the trainee becomes bookable|276|AND COALESCE(cd.provider_type, 'doctor') IN ('doctor', 'aesthetic')\n       AND NOT EXISTS (SELECT 1 FROM svc0 z|AND COALESCE(cd.provider_type, 'doctor') IN ('doctor', 'aesthetic', 'hygienist')\n       AND NOT EXISTS (SELECT 1 FROM svc0 z
no chair capacity|275|       AND (nch.n = 0 OR NOT EXISTS (   -- chairs|       AND (true OR NOT EXISTS (   -- chairs
a doctor's own hours ignored|275|       AND NOT EXISTS (SELECT 1 FROM off WHERE off.pid = dc.id|       AND NOT EXISTS (SELECT 1 FROM off WHERE false AND off.pid = dc.id
the service fits past the day's end|275|floor((EXTRACT(EPOCH FROM (i.work_end - i.work_start)) / 60 - sv.dur) / i.slot_minutes)|floor((EXTRACT(EPOCH FROM (i.work_end - i.work_start)) / 60) / i.slot_minutes)
a doctorless request blocks nobody|275|AND (x.pid = dc.id OR x.pid IS NULL) AND x.s < c.e|AND (x.pid = dc.id) AND x.s < c.e
the service list ignores the doctor list|275|             WHERE at.online_provider_ids IS NULL OR cardinality(at.online_provider_ids) = 0 OR dc.id = ANY (at.online_provider_ids)) AS doctors|             WHERE true) AS doctors
internal engine open to anon|275|REVOKE ALL ON FUNCTION public._booking_svc_slots(uuid, uuid[], uuid, date, date) FROM anon, authenticated, public;|GRANT EXECUTE ON FUNCTION public._booking_svc_slots(uuid, uuid[], uuid, date, date) TO anon;
the patient's doctor not checked|275|  IF NOT v_any AND NOT EXISTS (|  IF false AND NOT EXISTS (
one pending request per clinic slot again|272|  (clinic_id, requested_date, requested_time, COALESCE(provider_id, '00000000-0000-0000-0000-000000000000'::uuid))|  (clinic_id, requested_date, requested_time)
a busy chair still offered|275|       WHERE NOT EXISTS (SELECT 1 FROM busy x WHERE x.d = b.d AND x.oid = o.id AND x.s < b.e AND b.s < x.e)|       WHERE true
a blocked chair still offered|275|         AND NOT EXISTS (SELECT 1 FROM chb h WHERE h.d = b.d AND h.oid = o.id AND h.s < b.e AND b.s < h.e)|         AND true
the service's chair list ignored|275|     WHERE NOT EXISTS (SELECT 1 FROM svc0 z WHERE z.online_operatory_ids IS NOT NULL AND cardinality(z.online_operatory_ids) > 0|     WHERE NOT EXISTS (SELECT 1 FROM svc0 z WHERE false AND z.online_operatory_ids IS NOT NULL AND cardinality(z.online_operatory_ids) > 0
the template's chair not first|275|       ORDER BY (o.id = svc.def_op) DESC NULLS LAST, (o.default_provider_id = b.pid) DESC NULLS LAST, o.sort_order NULLS LAST, o.id|       ORDER BY o.sort_order NULLS LAST, o.id
devices ignored|275|             SELECT 1 FROM dev v|             SELECT 1 FROM (SELECT * FROM dev WHERE false) v
device quantity ignored|275|AND y.s <= pts.p AND pts.p < y.e) >= v.q))|AND y.s <= pts.p AND pts.p < y.e) >= 1))
the request keeps no chair|275|       v_op, NULLIF(p_types[2:3], '{}'::uuid[]))|       NULL, NULLIF(p_types[2:3], '{}'::uuid[]))
«any doctor» claimed with one doctor|275|                                       AND NOT (cd.id = ANY (z.online_provider_ids)))) > 1,|                                       AND NOT (cd.id = ANY (z.online_provider_ids)))) > 0,
a visit's doctor need only do the first service|275|       AND NOT EXISTS (SELECT 1 FROM svc0 z WHERE z.online_provider_ids IS NOT NULL AND cardinality(z.online_provider_ids) > 0|       AND NOT EXISTS (SELECT 1 FROM svc0 z WHERE z.ord > 1 AND false AND z.online_provider_ids IS NOT NULL AND cardinality(z.online_provider_ids) > 0
a visit is one service long|275|    SELECT sum(s.default_duration_min)::int AS dur,|    SELECT max(s.default_duration_min)::int AS dur,
a request's extra services hold no device|275|           array_prepend(br.appointment_type_id, COALESCE(br.extra_type_ids, '{}'::uuid[])), br.requested_time::interval,|           ARRAY[br.appointment_type_id], br.requested_time::interval,
the same service twice accepted|275|     OR (SELECT count(DISTINCT x) FROM unnest(p_types) AS x) <> cardinality(p_types) THEN RAISE EXCEPTION 'bad_service'; END IF;|     THEN RAISE EXCEPTION 'bad_service'; END IF;
too long accepted|275|  IF v_svc.dur > 240 THEN RAISE EXCEPTION 'too_long'; END IF;|  NULL;
the request keeps no extra services|275|       v_op, NULLIF(p_types[2:3], '{}'::uuid[]))|       v_op, NULL)
the category not sent|275|'dur', sv.dur, 'category', sv.cat,|'dur', sv.dur,
MUTS
echo "$([ $RED = $N ] && echo ✅ || echo ❌) قاعدة الحجز بالخدمات (M272 · M274 · M275 · M276) — الطفرات: $RED/$N"; [ $RED = $N ]
