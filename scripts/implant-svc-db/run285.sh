#!/usr/bin/env bash
# M285 — the expanded implant record + the lot on a site-service session, on a real Postgres (throwaway cluster in /tmp, removed at the end).
# extract.py --log (live table shapes from db/schema.sql, before M281/M283/M285) → M281 → M282's constraint → M283 →
# migrations/285_implant_record_details.sql (or a mutant of it) → test285.sql. No Postgres binaries ⇒ skip with exit 0.
set -u
DIR="$(cd "$(dirname "$0")" && pwd)"; ROOT="$(cd "$DIR/../.." && pwd)"
BIN="$(ls -d /usr/lib/postgresql/*/bin 2>/dev/null | sort -V | tail -1)"
if [ -z "$BIN" ] || [ ! -x "$BIN/initdb" ]; then echo "⏭️  Postgres غير متاح — تخطّي مثبت قاعدة سجل الزرعة الموسّع"; exit 0; fi
T="$(mktemp -d /tmp/isvdb5.XXXXXX)"; chmod 777 "$T"; PORT=$((57000 + RANDOM % 900))
RUN=""; [ "$(id -u)" = "0" ] && RUN="su nobody -s /bin/bash -c"
start() { if [ -n "$RUN" ]; then $RUN "$1"; else bash -c "$1"; fi; }
cleanup() { start "$BIN/pg_ctl -D $T/data -m immediate stop >/dev/null 2>&1"; rm -rf "$T"; }
trap cleanup EXIT
start "$BIN/initdb -D $T/data -A trust -U postgres >/dev/null && $BIN/pg_ctl -D $T/data -o '-p $PORT -k $T -c jit=off' -l $T/log start >/dev/null" || { echo "⏭️  تعذّر تشغيل Postgres محلي — تخطّي مثبت قاعدة سجل الزرعة الموسّع"; exit 0; }
P="psql -h $T -p $PORT -U postgres -v ON_ERROR_STOP=1 -q -X"
M281="$ROOT/migrations/281_implant_site_services.sql"; M282="$ROOT/migrations/282_implant_notes.sql"; M283="$ROOT/migrations/283_implant_abutment_removal.sql"; MIG="$ROOT/migrations/285_implant_record_details.sql"
python3 "$DIR/extract.py" --log > "$T/base.sql" || exit 1
# M282 up to its constraint only: portal_info needs tables this base does not carry (proven by run282.sh)
python3 - "$M282" "$T/m282c.sql" <<'PY' || exit 1
import sys; s=open(sys.argv[1],encoding='utf-8').read(); i=s.index('ALTER TABLE public.ledger_sessions DROP CONSTRAINT IF EXISTS ledger_sessions_implant_mat_valid;'); j=s.index(';', s.index('ADD CONSTRAINT ledger_sessions_implant_mat_valid', i))+1
open(sys.argv[2],'w',encoding='utf-8').write(s[i:j]+'\n')
PY
pass() {   # $1 = the M285 file (may be a mutant copy) · 0 = every check passed
  $P -c "drop database if exists isv" -c "create database isv" >/dev/null 2>&1 || return 2
  $P -d isv -f "$T/base.sql" >/dev/null 2>&1 || return 2
  $P -d isv -f "$M281" >/dev/null 2>&1 || return 2
  $P -d isv -f "$T/m282c.sql" >/dev/null 2>&1 || return 2
  $P -d isv -f "$M283" >/dev/null 2>&1 || return 2
  $P -d isv -f "$DIR/pre285.sql" >/dev/null 2>&1 || return 2
  $P -d isv -f "$1" >/dev/null 2>&1 || return 3
  OUT="$($P -d isv -At -f "$DIR/test285.sql" 2>&1)" || return 1
  FAILS="$(echo "$OUT" | grep '^FAIL' || true)"; LAST="$(echo "$OUT" | tail -1)"
  [ -z "$FAILS" ] && echo "$LAST" | grep -qE '^([0-9]+)/\1$'
}
if [ "${1:-}" != "--self-test" ]; then
  if pass "$MIG"; then echo "✅ قاعدة سجل الزرعة الموسّع واللوت (M285) على Postgres حقيقي: $LAST"; exit 0; fi
  echo "${FAILS:-${OUT:-build failed}}" | tail -8; echo "❌ قاعدة سجل الزرعة الموسّع واللوت (M285): ${LAST:-خطأ}"; exit 1
fi
RED=0; N=0
while IFS='|' read -r NAME A B; do
  [ -z "$NAME" ] && continue; N=$((N+1))
  python3 - "$MIG" "$T/mut.sql" "$A" "$B" <<'PY' || { echo "مرساةٌ مفقودة: $NAME"; exit 1; }
import sys; s=open(sys.argv[1],encoding='utf-8').read(); a=sys.argv[3].replace('\\n','\n'); b=sys.argv[4].replace('\\n','\n')
assert s.count(a)==1, a; open(sys.argv[2],'w',encoding='utf-8').write(s.replace(a,b))
PY
  pass "$T/mut.sql"; RC=$?
  # 2 = the test database could not be built: a harness fault, never a caught mutant
  [ "$RC" = "2" ] && { echo "❌ مثبت M285: تعذّر بناءُ القاعدة عند الطفرة «$NAME»"; exit 1; }
  [ "$RC" = "0" ] && { echo "MUTANT SURVIVED: $NAME"; continue; }
  RED=$((RED+1))
done <<'MUTS'
torque of any value|(torque_ncm IS NULL OR (torque_ncm > 0 AND torque_ncm <= 150))|(torque_ncm IS NULL OR torque_ncm IS NOT NULL)
zero torque|torque_ncm > 0 AND|torque_ncm >= 0 AND
torque with no ceiling|torque_ncm > 0 AND torque_ncm <= 150|torque_ncm > 0
ISQ at placement unbounded|AND (isq_place IS NULL OR (isq_place >= 1 AND isq_place <= 100))\n|
ISQ at placement from zero|isq_place >= 1|isq_place >= 0
ISQ at uncovering unbounded|AND (isq_uncover IS NULL OR (isq_uncover >= 1 AND isq_uncover <= 100))\n|
ISQ at uncovering above 100|isq_uncover <= 100|isq_uncover <= 1000
any bone type|AND (bone_type IS NULL OR bone_type = ANY (ARRAY['D1', 'D2', 'D3', 'D4']))\n|
one bone type missing|'D1', 'D2', 'D3', 'D4'|'D1', 'D2', 'D3'
any timing|AND (timing IS NULL OR timing = ANY (ARRAY['immediate', 'early', 'delayed']))\n|
one timing missing|'immediate', 'early', 'delayed'|'immediate', 'delayed'
any stage mode|         AND (stage_mode IS NULL OR stage_mode = ANY (ARRAY['one', 'two'])));|         AND true);
a field made mandatory|ADD COLUMN IF NOT EXISTS bone_type text;|ADD COLUMN IF NOT EXISTS bone_type text NOT NULL DEFAULT 'D2';
a lot on any session|             AND (implant_site IS NOT NULL\n                  OR (tooth_num IS NOT NULL AND treatment_key IS NOT NULL AND treatment_key = 'socket-graft'))));|             ));
a lot on any tooth treatment|OR (tooth_num IS NOT NULL AND treatment_key IS NOT NULL AND treatment_key = 'socket-graft')|OR (tooth_num IS NOT NULL AND treatment_key IS NOT NULL)
the lot test not NULL-safe|OR (tooth_num IS NOT NULL AND treatment_key IS NOT NULL AND treatment_key = 'socket-graft')|OR (tooth_num IS NOT NULL AND NOT (treatment_key <> 'socket-graft'))
a lot on any jaw session|AND (implant_site IS NOT NULL\n                  OR|AND (arch IS NOT NULL\n                  OR
an empty lot|char_length(implant_lot) BETWEEN 1 AND 60|char_length(implant_lot) BETWEEN 0 AND 60
a lot of any length|char_length(implant_lot) BETWEEN 1 AND 60|char_length(implant_lot) >= 1
the lot column missing its constraint|ALTER TABLE public.ledger_sessions ADD CONSTRAINT ledger_sessions_implant_lot_valid\n  CHECK (implant_lot IS NULL\n         OR (|ALTER TABLE public.ledger_sessions ADD CONSTRAINT ledger_sessions_implant_lot_valid\n  CHECK (implant_lot IS NULL OR implant_lot IS NOT NULL\n         OR (
the migration rewrites existing rows|\nCOMMIT;|\nUPDATE public.implant_log SET isq_place = 50;\nCOMMIT;
MUTS
if [ "$RED" = "$N" ]; then echo "✅ قاعدة سجل الزرعة الموسّع واللوت (M285): $RED/$N طفرات تعضّ"; exit 0; fi
echo "❌ قاعدة سجل الزرعة الموسّع واللوت (M285): $RED/$N طفرات تعضّ"; exit 1
