#!/usr/bin/env bash
# M281 — implant-site services on a real Postgres (throwaway cluster in /tmp, removed at the end).
# extract.py (live table shapes from db/schema.sql) → migrations/281_implant_site_services.sql → test.sql.
# handle_new_doctor is a trigger function; the prover calls its body through a one-line wrapper (handle_new_doctor_run)
# built from the migration's own text, so the catalogue it seeds is the shipped one. No Postgres binaries ⇒ skip with exit 0.
set -u
DIR="$(cd "$(dirname "$0")" && pwd)"; ROOT="$(cd "$DIR/../.." && pwd)"
BIN="$(ls -d /usr/lib/postgresql/*/bin 2>/dev/null | sort -V | tail -1)"
if [ -z "$BIN" ] || [ ! -x "$BIN/initdb" ]; then echo "⏭️  Postgres غير متاح — تخطّي مثبت قاعدة خدمات موقع الزرع"; exit 0; fi
T="$(mktemp -d /tmp/isvdb.XXXXXX)"; chmod 777 "$T"; PORT=$((57000 + RANDOM % 900))
RUN=""; [ "$(id -u)" = "0" ] && RUN="su nobody -s /bin/bash -c"
start() { if [ -n "$RUN" ]; then $RUN "$1"; else bash -c "$1"; fi; }
cleanup() { start "$BIN/pg_ctl -D $T/data -m immediate stop >/dev/null 2>&1"; rm -rf "$T"; }
trap cleanup EXIT
start "$BIN/initdb -D $T/data -A trust -U postgres >/dev/null && $BIN/pg_ctl -D $T/data -o '-p $PORT -k $T -c jit=off' -l $T/log start >/dev/null" || { echo "⏭️  تعذّر تشغيل Postgres محلي — تخطّي مثبت قاعدة خدمات موقع الزرع"; exit 0; }
P="psql -h $T -p $PORT -U postgres -v ON_ERROR_STOP=1 -q -X"
MIG="$ROOT/migrations/281_implant_site_services.sql"
python3 "$DIR/extract.py" > "$T/base.sql" || exit 1
pass() {   # $1 = the migration file (may be a mutant copy) · 0 = every check passed
  $P -c "drop database if exists isv" -c "create database isv" >/dev/null 2>&1 || return 2
  $P -d isv -f "$T/base.sql" >/dev/null 2>&1 || return 2
  $P -d isv -f "$1" >/dev/null 2>&1 || return 3
  # the trigger function's own body, callable with an id (NEW := the auth.users row)
  $P -d isv -c "CREATE FUNCTION public.handle_new_doctor_run(p uuid) RETURNS void LANGUAGE plpgsql AS \$w\$ BEGIN CREATE TRIGGER t_new AFTER UPDATE ON auth.users FOR EACH ROW EXECUTE FUNCTION public.handle_new_doctor(); UPDATE auth.users SET email = email WHERE id = p; DROP TRIGGER t_new ON auth.users; END \$w\$" >/dev/null 2>&1 || return 2
  OUT="$($P -d isv -At -f "$DIR/test.sql" 2>&1)" || return 1
  FAILS="$(echo "$OUT" | grep '^FAIL' || true)"; LAST="$(echo "$OUT" | tail -1)"
  [ -z "$FAILS" ] && echo "$LAST" | grep -qE '^([0-9]+)/\1$'
}
if [ "${1:-}" != "--self-test" ]; then
  if pass "$MIG"; then echo "✅ قاعدة خدمات موقع الزرع (M281) على Postgres حقيقي: $LAST"; exit 0; fi
  echo "${FAILS:-${OUT:-build failed}}" | tail -8; echo "❌ قاعدة خدمات موقع الزرع (M281): ${LAST:-خطأ}"; exit 1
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
  [ "$RC" = "2" ] && { echo "❌ مثبت قاعدة خدمات موقع الزرع: تعذّر بناءُ القاعدة عند الطفرة «$NAME»"; exit 1; }
  [ "$RC" = "0" ] && { echo "MUTANT SURVIVED: $NAME"; continue; }
  RED=$((RED+1))
done <<'MUTS'
any kind accepted|implant_svc = ANY (ARRAY['graft', 'membrane', 'sinus', 'soft', 'crown', 'other'])|implant_svc IS NOT NULL
the tag on any treatment|AND target_part = 'arch' AND denture_svc IS NULL AND bridge_svc IS NULL));|AND denture_svc IS NULL AND bridge_svc IS NULL));
the tag beside a bridge service|AND target_part = 'arch' AND denture_svc IS NULL AND bridge_svc IS NULL));|AND target_part = 'arch' AND denture_svc IS NULL));
the tag beside a denture service|AND target_part = 'arch' AND denture_svc IS NULL AND bridge_svc IS NULL));|AND target_part = 'arch' AND bridge_svc IS NULL));
any tooth text accepted|implant_site ~ '^[1-4][1-8]$'|implant_site ~ '^[0-9,]+$'
a tooth session may carry a site|AND tooth_num IS NULL AND arch IS NOT NULL AND unit_teeth IS NULL AND denture_unit IS NULL AND bridge_teeth IS NULL\n|AND arch IS NOT NULL AND unit_teeth IS NULL AND denture_unit IS NULL AND bridge_teeth IS NULL\n
a site beside bridge teeth|AND unit_teeth IS NULL AND denture_unit IS NULL AND bridge_teeth IS NULL\n|AND unit_teeth IS NULL AND denture_unit IS NULL\n
the jaw is not the tooth's jaw|AND arch = (CASE WHEN left(implant_site, 1) IN ('1', '2') THEN 'U' ELSE 'L' END)));|));
any material accepted|AND implant_mat = ANY (ARRAY['autograft', 'allograft', 'xenograft', 'alloplast', 'resorbable', 'nonresorbable'])));|));
a material without a site|CHECK (implant_mat IS NULL OR (implant_site IS NOT NULL\n         AND implant_mat|CHECK (implant_mat IS NULL OR (true\n         AND implant_mat
the crown seeded without the lab|'#38bdf8', '#0369a1', 0, false, true, 'arch'|'#38bdf8', '#0369a1', 0, false, false, 'arch'
a service seeded with the wrong kind|'طعم لثة حول الزرعة', 'permanent', NULL, NULL, NULL, NULL, NULL, 'soft')|'طعم لثة حول الزرعة', 'permanent', NULL, NULL, NULL, NULL, NULL, 'graft')
a service row dropped from the catalogue|    (NEW.id, 'sinus-lift-closed', 'رفع جيب مغلق', 'ر', '#a78bfa', '#6d28d9', 0, false, false, 'arch', 'implantology', 46, false, false, true, 'رفع الجيب الفكي', 'permanent', NULL, NULL, NULL, NULL, NULL, 'sinus'),\n|
MUTS
if [ "$RED" = "$N" ]; then echo "✅ قاعدة خدمات موقع الزرع (M281): $RED/$N طفرات تعضّ"; exit 0; fi
echo "❌ قاعدة خدمات موقع الزرع (M281): $RED/$N طفرات تعضّ"; exit 1
