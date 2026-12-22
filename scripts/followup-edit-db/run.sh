#!/usr/bin/env bash
# M293 — a recorded follow-up visit is edited, on a real Postgres (throwaway cluster in /tmp, removed at the end).
# extract.py (live shapes of clinic_doctors · ledger_sessions session_edit and the follow-up functions from db/schema.sql) → pre.sql →
# migrations/293_followup_edit.sql (or a mutant of it) → test.sql. No Postgres binaries ⇒ skip with exit 0.
set -u
DIR="$(cd "$(dirname "$0")" && pwd)"; ROOT="$(cd "$DIR/../.." && pwd)"
BIN="$(ls -d /usr/lib/postgresql/*/bin 2>/dev/null | sort -V | tail -1)"
if [ -z "$BIN" ] || [ ! -x "$BIN/initdb" ]; then echo "⏭️  Postgres غير متاح — تخطّي مثبت قاعدة تعديل زيارة المتابعة"; exit 0; fi
T="$(mktemp -d /tmp/fedb.XXXXXX)"; chmod 777 "$T"; PORT=$((57000 + RANDOM % 900))
RUN=""; [ "$(id -u)" = "0" ] && RUN="su nobody -s /bin/bash -c"
start() { if [ -n "$RUN" ]; then $RUN "$1"; else bash -c "$1"; fi; }
cleanup() { start "$BIN/pg_ctl -D $T/data -m immediate stop >/dev/null 2>&1"; rm -rf "$T"; }
trap cleanup EXIT
start "$BIN/initdb -D $T/data -A trust -U postgres >/dev/null && $BIN/pg_ctl -D $T/data -o '-p $PORT -k $T -c jit=off' -l $T/log start >/dev/null" || { echo "⏭️  تعذّر تشغيل Postgres محلي — تخطّي مثبت قاعدة تعديل زيارة المتابعة"; exit 0; }
P="psql -h $T -p $PORT -U postgres -v ON_ERROR_STOP=1 -q -X"
MIG="$ROOT/migrations/293_followup_edit.sql"
python3 "$DIR/extract.py" > "$T/base.sql" || exit 1
pass() {   # $1 = the M293 file (may be a mutant copy) · 0 = every check passed
  $P -c "drop database if exists vdb" -c "create database vdb" >/dev/null 2>&1 || return 2
  $P -d vdb -f "$T/base.sql" >/dev/null 2>&1 || return 2
  $P -d vdb -f "$DIR/pre.sql" >/dev/null 2>&1 || return 2
  $P -d vdb -f "$1" >/dev/null 2>&1 || return 3
  OUT="$($P -d vdb -At -f "$DIR/test.sql" 2>&1)" || return 1
  FAILS="$(echo "$OUT" | grep '^FAIL' || true)"; LAST="$(echo "$OUT" | tail -1)"
  [ -z "$FAILS" ] && echo "$LAST" | grep -qE '^([0-9]+)/\1$'
}
if [ "${1:-}" != "--self-test" ]; then
  if pass "$MIG"; then echo "✅ قاعدة تعديل زيارة المتابعة (M293) على Postgres حقيقي: $LAST"; exit 0; fi
  echo "${FAILS:-${OUT:-build failed}}" | tail -8; echo "❌ قاعدة تعديل زيارة المتابعة (M293): ${LAST:-خطأ}"; exit 1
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
  [ "$RC" = "2" ] && { echo "❌ مثبت قاعدة تعديل زيارة المتابعة: تعذّر بناءُ القاعدة عند الطفرة «$NAME»"; exit 1; }
  [ "$RC" = "0" ] && { echo "MUTANT SURVIVED: $NAME"; continue; }
  RED=$((RED+1))
done <<'MUTS'
a date before the treatment allowed|      IF p_date < v_base OR (|      IF (
a planned visit in the past allowed|= 'planned' AND p_date < v_today) THEN|= 'planned' AND false) THEN
an empty visit allowed|      IF r.description IS NULL AND r.notes IS NULL THEN|      IF false THEN
a base treatment accepted|  IF NOT FOUND OR s.parent_id IS NULL THEN|  IF NOT FOUND THEN
no length limit|> 80 OR char_length|> 800 OR char_length
the whole visit always|(COALESCE(p_visit, false) AND k.patient_id|(true AND k.patient_id
every follow-up of the patient|            AND k.created_at = s.created_at AND|            AND
notes wiped with the step|notes = CASE WHEN p_set_notes THEN v_notes ELSE notes END|notes = v_notes
the step kept|SET description = CASE WHEN p_set_step THEN v_step ELSE description END|SET description = description
the doctor ignored|p_provider, COALESCE(p_set_provider, false), NULL, NULL);|p_provider, false, NULL, NULL);
the date ignored|public.session_edit(r.id, NULL, p_date,|public.session_edit(r.id, NULL, NULL,
another clinic allowed|WHERE id = p_id AND doctor_id = v_uid;|WHERE id = p_id;
anon may call|boolean, boolean) FROM PUBLIC, anon;|boolean, boolean) FROM PUBLIC; GRANT EXECUTE ON FUNCTION public.session_followup_edit(uuid, date, uuid, boolean, text, boolean, text, boolean, boolean) TO anon;
MUTS
[ "$RED" = "$N" ] && [ "$N" -gt 0 ] && { echo "✅ مثبت قاعدة تعديل زيارة المتابعة يحمرّ بكل طفرةٍ بالهجرة ($RED/$N)"; exit 0; }
echo "❌ مثبت قاعدة تعديل زيارة المتابعة: $RED/$N طفرةً فقط احمرّت"; exit 1
