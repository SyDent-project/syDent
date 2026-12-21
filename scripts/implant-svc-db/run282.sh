#!/usr/bin/env bash
# M282 — implant notes on a real Postgres (throwaway cluster in /tmp, removed at the end).
# extract.py (live table shapes from db/schema.sql) → M281 → migrations/282_implant_notes.sql (or a mutant of it) → test282.sql.
# portal_info is created for real (syntax · SECURITY DEFINER · grants); its rows are proven by scripts/implant-notes-db.sql on a
# full local database and by scripts/prove-implant-notes.js (literal diff against M270). No Postgres binaries ⇒ skip with exit 0.
set -u
DIR="$(cd "$(dirname "$0")" && pwd)"; ROOT="$(cd "$DIR/../.." && pwd)"
BIN="$(ls -d /usr/lib/postgresql/*/bin 2>/dev/null | sort -V | tail -1)"
if [ -z "$BIN" ] || [ ! -x "$BIN/initdb" ]; then echo "⏭️  Postgres غير متاح — تخطّي مثبت قاعدة ملاحظات الزرع"; exit 0; fi
T="$(mktemp -d /tmp/isvdb2.XXXXXX)"; chmod 777 "$T"; PORT=$((58000 + RANDOM % 900))
RUN=""; [ "$(id -u)" = "0" ] && RUN="su nobody -s /bin/bash -c"
start() { if [ -n "$RUN" ]; then $RUN "$1"; else bash -c "$1"; fi; }
cleanup() { start "$BIN/pg_ctl -D $T/data -m immediate stop >/dev/null 2>&1"; rm -rf "$T"; }
trap cleanup EXIT
start "$BIN/initdb -D $T/data -A trust -U postgres >/dev/null && $BIN/pg_ctl -D $T/data -o '-p $PORT -k $T -c jit=off' -l $T/log start >/dev/null" || { echo "⏭️  تعذّر تشغيل Postgres محلي — تخطّي مثبت قاعدة ملاحظات الزرع"; exit 0; }
P="psql -h $T -p $PORT -U postgres -v ON_ERROR_STOP=1 -q -X"
M281="$ROOT/migrations/281_implant_site_services.sql"; MIG="$ROOT/migrations/282_implant_notes.sql"
python3 "$DIR/extract.py" > "$T/base.sql" || exit 1
pass() {   # $1 = the M282 file (may be a mutant copy) · 0 = every check passed
  $P -c "drop database if exists isv" -c "create database isv" >/dev/null 2>&1 || return 2
  $P -d isv -f "$T/base.sql" >/dev/null 2>&1 || return 2
  $P -d isv -f "$M281" >/dev/null 2>&1 || return 2
  $P -d isv -f "$1" >/dev/null 2>&1 || return 3
  OUT="$($P -d isv -At -f "$DIR/test282.sql" 2>&1)" || return 1
  FAILS="$(echo "$OUT" | grep '^FAIL' || true)"; LAST="$(echo "$OUT" | tail -1)"
  [ -z "$FAILS" ] && echo "$LAST" | grep -qE '^([0-9]+)/\1$'
}
if [ "${1:-}" != "--self-test" ]; then
  if pass "$MIG"; then echo "✅ قاعدة ملاحظات الزرع (M282) على Postgres حقيقي: $LAST"; exit 0; fi
  echo "${FAILS:-${OUT:-build failed}}" | tail -8; echo "❌ قاعدة ملاحظات الزرع (M282): ${LAST:-خطأ}"; exit 1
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
  [ "$RC" = "2" ] && { echo "❌ تعذّر بناءُ القاعدة عند الطفرة «$NAME»"; exit 1; }
  [ "$RC" = "0" ] && { echo "MUTANT SURVIVED: $NAME"; continue; }
  RED=$((RED+1))
done <<'MUTS'
the NULL-key hole|AND treatment_key IS NOT NULL AND treatment_key = 'socket-graft'|AND treatment_key = 'socket-graft'
any tooth treatment carries the type|AND treatment_key IS NOT NULL AND treatment_key = 'socket-graft'|AND treatment_key IS NOT NULL
a membrane type on the tooth session|AND implant_mat = ANY (ARRAY['autograft', 'allograft', 'xenograft', 'alloplast'])));|AND implant_mat = ANY (ARRAY['autograft', 'allograft', 'xenograft', 'alloplast', 'nonresorbable'])));
any text on the tooth session|             AND implant_mat = ANY (ARRAY['autograft', 'allograft', 'xenograft', 'alloplast'])));|));
a jaw session with the key carries it|OR (implant_site IS NULL AND tooth_num IS NOT NULL AND treatment_key IS NOT NULL|OR (implant_site IS NULL AND treatment_key IS NOT NULL
the old constraint stays|         OR (implant_site IS NULL AND tooth_num IS NOT NULL AND treatment_key IS NOT NULL AND treatment_key = 'socket-graft'\n             AND implant_mat = ANY (ARRAY['autograft', 'allograft', 'xenograft', 'alloplast'])));|);
the site types widened to any text|             AND implant_mat = ANY (ARRAY['autograft', 'allograft', 'xenograft', 'alloplast', 'resorbable', 'nonresorbable']))|)
the portal open to everyone|REVOKE ALL ON FUNCTION public.portal_info(text) FROM PUBLIC;|GRANT EXECUTE ON FUNCTION public.portal_info(text) TO PUBLIC;
the portal not SECURITY DEFINER|LANGUAGE plpgsql SECURITY DEFINER STABLE SET search_path = public|LANGUAGE plpgsql STABLE SET search_path = public
the plan drops the site|'site', s.implant_site, |
MUTS
if [ "$RED" = "$N" ]; then echo "✅ قاعدة ملاحظات الزرع (M282): $RED/$N طفرات تعضّ"; exit 0; fi
echo "❌ قاعدة ملاحظات الزرع (M282): $RED/$N طفرات تعضّ"; exit 1
