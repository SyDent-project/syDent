#!/usr/bin/env bash
# M284 — «د.» before a dentist's name on the patient portal, on a real Postgres (throwaway cluster in /tmp, removed at the end).
# extract.py (live table shapes) → M281 → M282 → migrations/284_portal_doctor_title.sql (or a mutant of it) → test.sql.
# The literal diff against M282 is scripts/prove-portal-doctor-title.js. No Postgres binaries ⇒ skip with exit 0.
set -u
DIR="$(cd "$(dirname "$0")" && pwd)"; ROOT="$(cd "$DIR/../.." && pwd)"
BIN="$(ls -d /usr/lib/postgresql/*/bin 2>/dev/null | sort -V | tail -1)"
if [ -z "$BIN" ] || [ ! -x "$BIN/initdb" ]; then echo "⏭️  Postgres غير متاح — تخطّي مثبت قاعدة «د.» ببوابة المريض"; exit 0; fi
T="$(mktemp -d /tmp/pdtdb.XXXXXX)"; chmod 777 "$T"; PORT=$((58900 + RANDOM % 900))
RUN=""; [ "$(id -u)" = "0" ] && RUN="su nobody -s /bin/bash -c"
start() { if [ -n "$RUN" ]; then $RUN "$1"; else bash -c "$1"; fi; }
cleanup() { start "$BIN/pg_ctl -D $T/data -m immediate stop >/dev/null 2>&1"; rm -rf "$T"; }
trap cleanup EXIT
start "$BIN/initdb -D $T/data -A trust -U postgres >/dev/null && $BIN/pg_ctl -D $T/data -o '-p $PORT -k $T -c jit=off' -l $T/log start >/dev/null" || { echo "⏭️  تعذّر تشغيل Postgres محلي — تخطّي مثبت قاعدة «د.» ببوابة المريض"; exit 0; }
P="psql -h $T -p $PORT -U postgres -v ON_ERROR_STOP=1 -q -X"
M281="$ROOT/migrations/281_implant_site_services.sql"; M282="$ROOT/migrations/282_implant_notes.sql"; MIG="$ROOT/migrations/284_portal_doctor_title.sql"
python3 "$ROOT/scripts/implant-svc-db/extract.py" > "$T/base.sql" || exit 1
pass() {   # $1 = the M284 file (may be a mutant copy) · 0 = every check passed
  $P -c "drop database if exists isv" -c "create database isv" >/dev/null 2>&1 || return 2
  $P -d isv -f "$T/base.sql" >/dev/null 2>&1 || return 2
  $P -d isv -f "$M281" >/dev/null 2>&1 || return 2
  $P -d isv -f "$M282" >/dev/null 2>&1 || return 2
  $P -d isv -f "$1" >/dev/null 2>&1 || return 3
  OUT="$($P -d isv -At -f "$DIR/test.sql" 2>&1)" || return 1
  FAILS="$(echo "$OUT" | grep '^FAIL' || true)"; LAST="$(echo "$OUT" | tail -1)"
  [ -z "$FAILS" ] && echo "$LAST" | grep -qE '^([0-9]+)/\1$'
}
if [ "${1:-}" != "--self-test" ]; then
  if pass "$MIG"; then echo "✅ قاعدة «د.» ببوابة المريض (M284) على Postgres حقيقي: $LAST"; exit 0; fi
  echo "${FAILS:-${OUT:-build failed}}" | tail -8; echo "❌ قاعدة «د.» ببوابة المريض (M284): ${LAST:-خطأ}"; exit 1
fi
RED=0; N=0
while IFS=$'\t' read -r NAME A B; do   # tab-separated: the anchors carry «|»
  [ -z "$NAME" ] && continue; N=$((N+1))
  python3 - "$MIG" "$T/mut.sql" "$A" "$B" <<'PY' || { echo "مرساةٌ مفقودة: $NAME"; exit 1; }
import sys; s=open(sys.argv[1],encoding='utf-8').read(); a=sys.argv[3].replace('\\n','\n'); b=sys.argv[4].replace('\\n','\n')
assert s.count(a)==1, a; open(sys.argv[2],'w',encoding='utf-8').write(s.replace(a,b))
PY
  if pass "$T/mut.sql"; then echo "MUTANT SURVIVED: $NAME"; continue; fi
  RED=$((RED+1))
done <<'MUTS'
no title for a dentist	    ELSE 'د. ' || n	    ELSE n
the aesthetic practitioner titled	    WHEN COALESCE(p_type, 'doctor') <> 'doctor' THEN n\n	
a NULL type left bare	COALESCE(p_type, 'doctor') <> 'doctor'	COALESCE(p_type, '') <> 'doctor'
«دانا» read as a title	|د[[:space:]]*\.|د[[:space:]]+)'	|د[[:space:]]*\.?|د[[:space:]]+)'
a typed «د.» doubled	(ال)?دكتور|د[[:space:]]*\.|	(ال)?دكتور|
«دكتور» doubled	[أاإٱ]ستاذ[[:space:]]+(ال)?دكتور|(ال)?دكتور|	[أاإٱ]ستاذ[[:space:]]+(ال)?دكتور|
spaces not folded	btrim(regexp_replace(COALESCE(p_name, ''), '[[:space:]]+', ' ', 'g'))	COALESCE(p_name, '')
the helper open to anon	REVOKE ALL ON FUNCTION public._doc_title(text, text) FROM anon, authenticated;	GRANT EXECUTE ON FUNCTION public._doc_title(text, text) TO anon;
the portal open to everyone	REVOKE ALL ON FUNCTION public.portal_info(text) FROM PUBLIC;	GRANT EXECUTE ON FUNCTION public.portal_info(text) TO PUBLIC;
the portal not SECURITY DEFINER	LANGUAGE plpgsql SECURITY DEFINER STABLE SET search_path = public	LANGUAGE plpgsql STABLE SET search_path = public
the prescriptions keep the bare name	'notes', r.notes, 'doctor', public._doc_title(d.name, d.provider_type),	'notes', r.notes, 'doctor', d.name,
MUTS
if [ "$RED" = "$N" ]; then echo "✅ قاعدة «د.» ببوابة المريض (M284): $RED/$N طفرات تعضّ"; exit 0; fi
echo "❌ قاعدة «د.» ببوابة المريض (M284): $RED/$N طفرات تعضّ"; exit 1
