#!/usr/bin/env bash
# M283 — implant abutment + removal record on a real Postgres (throwaway cluster in /tmp, removed at the end).
# extract.py --log (live table shapes from db/schema.sql, implant_log in its pre-M283 shape) → M281 → M282's constraint →
# migrations/283_implant_abutment_removal.sql (or a mutant of it) → test283.sql. No Postgres binaries ⇒ skip with exit 0.
set -u
DIR="$(cd "$(dirname "$0")" && pwd)"; ROOT="$(cd "$DIR/../.." && pwd)"
BIN="$(ls -d /usr/lib/postgresql/*/bin 2>/dev/null | sort -V | tail -1)"
if [ -z "$BIN" ] || [ ! -x "$BIN/initdb" ]; then echo "⏭️  Postgres غير متاح — تخطّي مثبت قاعدة الدعامة وإزالة الزرعة"; exit 0; fi
T="$(mktemp -d /tmp/isvdb3.XXXXXX)"; chmod 777 "$T"; PORT=$((59000 + RANDOM % 900))
RUN=""; [ "$(id -u)" = "0" ] && RUN="su nobody -s /bin/bash -c"
start() { if [ -n "$RUN" ]; then $RUN "$1"; else bash -c "$1"; fi; }
cleanup() { start "$BIN/pg_ctl -D $T/data -m immediate stop >/dev/null 2>&1"; rm -rf "$T"; }
trap cleanup EXIT
start "$BIN/initdb -D $T/data -A trust -U postgres >/dev/null && $BIN/pg_ctl -D $T/data -o '-p $PORT -k $T -c jit=off' -l $T/log start >/dev/null" || { echo "⏭️  تعذّر تشغيل Postgres محلي — تخطّي مثبت قاعدة الدعامة وإزالة الزرعة"; exit 0; }
P="psql -h $T -p $PORT -U postgres -v ON_ERROR_STOP=1 -q -X"
M281="$ROOT/migrations/281_implant_site_services.sql"; M282="$ROOT/migrations/282_implant_notes.sql"; MIG="$ROOT/migrations/283_implant_abutment_removal.sql"
python3 "$DIR/extract.py" --log > "$T/base.sql" || exit 1
# M282 up to its constraint only: portal_info needs tables this base does not carry (proven by run282.sh)
python3 - "$M282" "$T/m282c.sql" <<'PY' || exit 1
import sys; s=open(sys.argv[1],encoding='utf-8').read(); i=s.index('ALTER TABLE public.ledger_sessions DROP CONSTRAINT IF EXISTS ledger_sessions_implant_mat_valid;'); j=s.index(';', s.index('ADD CONSTRAINT ledger_sessions_implant_mat_valid', i))+1
open(sys.argv[2],'w',encoding='utf-8').write(s[i:j]+'\n')
PY
pass() {   # $1 = the M283 file (may be a mutant copy) · 0 = every check passed
  $P -c "drop database if exists isv" -c "create database isv" >/dev/null 2>&1 || return 2
  $P -d isv -f "$T/base.sql" >/dev/null 2>&1 || return 2
  $P -d isv -f "$M281" >/dev/null 2>&1 || return 2
  $P -d isv -f "$T/m282c.sql" >/dev/null 2>&1 || return 2
  $P -d isv -f "$1" >/dev/null 2>&1 || return 3
  # the trigger function's own body, callable with an id (NEW := the auth.users row)
  $P -d isv -c "CREATE FUNCTION public.handle_new_doctor_run(p uuid) RETURNS void LANGUAGE plpgsql AS \$w\$ BEGIN CREATE TRIGGER t_new AFTER UPDATE ON auth.users FOR EACH ROW EXECUTE FUNCTION public.handle_new_doctor(); UPDATE auth.users SET email = email WHERE id = p; DROP TRIGGER t_new ON auth.users; END \$w\$" >/dev/null 2>&1
  OUT="$($P -d isv -At -f "$DIR/test283.sql" 2>&1)" || return 1
  FAILS="$(echo "$OUT" | grep '^FAIL' || true)"; LAST="$(echo "$OUT" | tail -1)"
  [ -z "$FAILS" ] && echo "$LAST" | grep -qE '^([0-9]+)/\1$'
}
if [ "${1:-}" != "--self-test" ]; then
  if pass "$MIG"; then echo "✅ قاعدة الدعامة وإزالة الزرعة (M283) على Postgres حقيقي: $LAST"; exit 0; fi
  echo "${FAILS:-${OUT:-build failed}}" | tail -8; echo "❌ قاعدة الدعامة وإزالة الزرعة (M283): ${LAST:-خطأ}"; exit 1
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
the abutment tag missing|'crown', 'abutment', 'other'|'crown', 'other'
the tag list open to any text|CHECK (implant_svc IS NULL OR (implant_svc = ANY (ARRAY['graft', 'membrane', 'sinus', 'soft', 'crown', 'abutment', 'other'])\n         AND target_part = 'arch'|CHECK (implant_svc IS NULL OR (target_part = 'arch'
the tag on a tooth treatment|AND target_part = 'arch' AND denture_svc IS NULL AND bridge_svc IS NULL));|AND denture_svc IS NULL AND bridge_svc IS NULL));
the abutment types missing|'resorbable', 'nonresorbable',\n                                          'abut_stock', 'abut_custom', 'abut_tibase', 'abut_multiunit', 'abut_temp']))|'resorbable', 'nonresorbable']))
one abutment type missing|'abut_tibase', 'abut_multiunit', 'abut_temp'|'abut_tibase', 'abut_multiunit'
any text as a site type|             AND implant_mat = ANY (ARRAY['autograft', 'allograft', 'xenograft', 'alloplast', 'resorbable', 'nonresorbable',\n                                          'abut_stock', 'abut_custom', 'abut_tibase', 'abut_multiunit', 'abut_temp']))|)
an abutment type on the socket graft|AND implant_mat = ANY (ARRAY['autograft', 'allograft', 'xenograft', 'alloplast'])));|AND implant_mat = ANY (ARRAY['autograft', 'allograft', 'xenograft', 'alloplast', 'abut_stock'])));
a membrane type on the socket graft|AND implant_mat = ANY (ARRAY['autograft', 'allograft', 'xenograft', 'alloplast'])));|AND implant_mat = ANY (ARRAY['autograft', 'allograft', 'xenograft', 'alloplast', 'resorbable'])));
a type on any jaw session|OR (implant_site IS NOT NULL\n             AND implant_mat|OR (arch IS NOT NULL\n             AND implant_mat
any reason text|CHECK ((removal_reason IS NULL OR removal_reason = ANY (ARRAY['no_osseo', 'periimplantitis', 'fracture', 'position', 'pain', 'patient', 'other']))\n         AND |CHECK (
one reason missing|'pain', 'patient', 'other'|'pain', 'other'
a reason with no date|AND (removed_at IS NOT NULL OR (removal_reason IS NULL AND removal_note IS NULL)));|AND (removed_at IS NOT NULL OR removal_note IS NULL));
a note with no date|AND (removed_at IS NOT NULL OR (removal_reason IS NULL AND removal_note IS NULL)));|AND (removed_at IS NOT NULL OR removal_reason IS NULL));
a note of any length|         AND (removal_note IS NULL OR char_length(removal_note) <= 200)\n|
the removal date missing|ALTER TABLE public.implant_log ADD COLUMN IF NOT EXISTS removed_at date;|ALTER TABLE public.implant_log ADD COLUMN IF NOT EXISTS removed_at date NOT NULL DEFAULT '2000-01-01';
the abutment row missing|'permanent', NULL, NULL, NULL, NULL, NULL, 'soft'),\n    (NEW.id, 'implant-abutment', 'دعامة على زرعة', 'د', '#94a3b8', '#475569', 0, false, false, 'arch', 'implantology', 48, false, false, true, 'القطعة التي تصل الزرعة بالتاج', 'permanent', NULL, NULL, NULL, NULL, NULL, 'abutment')|'permanent', NULL, NULL, NULL, NULL, NULL, 'soft')
the abutment row untagged|'القطعة التي تصل الزرعة بالتاج', 'permanent', NULL, NULL, NULL, NULL, NULL, 'abutment')|'القطعة التي تصل الزرعة بالتاج', 'permanent', NULL, NULL, NULL, NULL, NULL, NULL)
the abutment row priced|'#94a3b8', '#475569', 0, false, false, 'arch', 'implantology', 48|'#94a3b8', '#475569', 50, false, false, 'arch', 'implantology', 48
the abutment row sent to the lab|'#94a3b8', '#475569', 0, false, false, 'arch', 'implantology', 48|'#94a3b8', '#475569', 0, false, true, 'arch', 'implantology', 48
MUTS
if [ "$RED" = "$N" ]; then echo "✅ قاعدة الدعامة وإزالة الزرعة (M283): $RED/$N طفرات تعضّ"; exit 0; fi
echo "❌ قاعدة الدعامة وإزالة الزرعة (M283): $RED/$N طفرات تعضّ"; exit 1
