#!/usr/bin/env bash
# M287 — the veneer tag and the VENEER surface on a real Postgres (throwaway cluster in /tmp, removed at the end).
# extract.py (live shapes of doctors · treatments · teeth_status · ledger_sessions from db/schema.sql, M287 stripped) →
# migrations/287_veneer.sql (or a mutant of it) → test.sql. No Postgres binaries ⇒ skip with exit 0.
set -u
DIR="$(cd "$(dirname "$0")" && pwd)"; ROOT="$(cd "$DIR/../.." && pwd)"
BIN="$(ls -d /usr/lib/postgresql/*/bin 2>/dev/null | sort -V | tail -1)"
if [ -z "$BIN" ] || [ ! -x "$BIN/initdb" ]; then echo "⏭️  Postgres غير متاح — تخطّي مثبت قاعدة الفينير"; exit 0; fi
T="$(mktemp -d /tmp/vendb.XXXXXX)"; chmod 777 "$T"; PORT=$((59000 + RANDOM % 900))
RUN=""; [ "$(id -u)" = "0" ] && RUN="su nobody -s /bin/bash -c"
start() { if [ -n "$RUN" ]; then $RUN "$1"; else bash -c "$1"; fi; }
cleanup() { start "$BIN/pg_ctl -D $T/data -m immediate stop >/dev/null 2>&1"; rm -rf "$T"; }
trap cleanup EXIT
start "$BIN/initdb -D $T/data -A trust -U postgres >/dev/null && $BIN/pg_ctl -D $T/data -o '-p $PORT -k $T -c jit=off' -l $T/log start >/dev/null" || { echo "⏭️  تعذّر تشغيل Postgres محلي — تخطّي مثبت قاعدة الفينير"; exit 0; }
P="psql -h $T -p $PORT -U postgres -v ON_ERROR_STOP=1 -q -X"
MIG="$ROOT/migrations/287_veneer.sql"
python3 "$DIR/extract.py" > "$T/base.sql" || exit 1
pass() {   # $1 = the M287 file (may be a mutant copy) · 0 = every check passed
  $P -c "drop database if exists vdb" -c "create database vdb" >/dev/null 2>&1 || return 2
  $P -d vdb -f "$T/base.sql" >/dev/null 2>&1 || return 2
  $P -d vdb -f "$1" >/dev/null 2>&1 || return 3
  # the trigger function's own body, callable with an id (NEW := the auth.users row)
  $P -d vdb -c "CREATE FUNCTION public.handle_new_doctor_run(p uuid) RETURNS void LANGUAGE plpgsql AS \$w\$ BEGIN CREATE TRIGGER t_new AFTER UPDATE ON auth.users FOR EACH ROW EXECUTE FUNCTION public.handle_new_doctor(); UPDATE auth.users SET email = email WHERE id = p; DROP TRIGGER t_new ON auth.users; END \$w\$" >/dev/null 2>&1 || return 2
  OUT="$($P -d vdb -At -f "$DIR/test.sql" 2>&1)" || return 1
  FAILS="$(echo "$OUT" | grep '^FAIL' || true)"; LAST="$(echo "$OUT" | tail -1)"
  [ -z "$FAILS" ] && echo "$LAST" | grep -qE '^([0-9]+)/\1$'
}
if [ "${1:-}" != "--self-test" ]; then
  if pass "$MIG"; then echo "✅ قاعدة الفينير (M287) على Postgres حقيقي: $LAST"; exit 0; fi
  echo "${FAILS:-${OUT:-build failed}}" | tail -8; echo "❌ قاعدة الفينير (M287): ${LAST:-خطأ}"; exit 1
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
  [ "$RC" = "2" ] && { echo "❌ مثبت قاعدة الفينير: تعذّر بناءُ القاعدة عند الطفرة «$NAME»"; exit 1; }
  [ "$RC" = "0" ] && { echo "MUTANT SURVIVED: $NAME"; continue; }
  RED=$((RED+1))
done <<'MUTS'
the tag open to any value|CHECK (resto_kind IS NULL OR (resto_kind = 'veneer'::text AND target_part = 'crown'::text));|CHECK (resto_kind IS NULL OR target_part = 'crown'::text);
the tag on any target|CHECK (resto_kind IS NULL OR (resto_kind = 'veneer'::text AND target_part = 'crown'::text));|CHECK (resto_kind IS NULL OR resto_kind = 'veneer'::text);
no tag check at all|  CHECK (resto_kind IS NULL OR (resto_kind = 'veneer'::text AND target_part = 'crown'::text));|  CHECK (true);
the chart refuses VENEER|      'VENEER'::text\n    ]))\n  );\n\nALTER TABLE public.ledger_sessions|      'P1'::text\n    ]))\n  );\n\nALTER TABLE public.ledger_sessions
a session refuses VENEER|      'VENEER'::text\n    ]))\n  );\n\n-- [3]|      'P1'::text\n    ]))\n  );\n\n-- [3]
the chart loses an old code|'SPACER'::text, 'SOCKET'::text, 'COND'::text, 'SN'::text, 'DENTURE'::text,|'SPACER'::text, 'SOCKET'::text, 'COND'::text, 'DENTURE'::text,
a session loses an old code|      'SPACER'::text, 'SOCKET'::text,\n      'R1'::text|      'SPACER'::text,\n      'R1'::text
the chart check gone|ALTER TABLE public.teeth_status ADD CONSTRAINT teeth_status_surface_check\n  CHECK (|ALTER TABLE public.teeth_status ADD CONSTRAINT teeth_status_surface_check\n  CHECK (true OR
chart-only codes on a session|      'SPACER'::text, 'SOCKET'::text,\n      'R1'::text|      'SPACER'::text, 'SOCKET'::text, 'COND'::text,\n      'R1'::text
the indirect veneer not seeded|    (NEW.id, 'veneer', 'فينير غير مباشر (مخبري)'|    (NEW.id, 'veneer-x', 'فينير غير مباشر (مخبري)'
the indirect veneer untagged|'emax', NULL, NULL, 'veneer'),|'emax', NULL, NULL, NULL),
the indirect veneer chairside|'#db2777', '#be185d', 0, false, true, 'crown'|'#db2777', '#be185d', 0, false, false, 'crown'
the direct veneer sent to the lab|'#f0abfc', '#a21caf', 0, false, false, 'crown'|'#f0abfc', '#a21caf', 0, false, true, 'crown'
the direct veneer untagged|NULL, NULL, NULL, NULL, NULL, NULL, 'veneer')|NULL, NULL, NULL, NULL, NULL, NULL, NULL)
the veneers on primary teeth|'قشرة تجميلية بالحشوة على وجه السن', 'permanent'|'قشرة تجميلية بالحشوة على وجه السن', 'all'
the indirect veneer with no material|'permanent', NULL, NULL, NULL, 'emax', NULL, NULL, 'veneer')|'permanent', NULL, NULL, NULL, NULL, NULL, NULL, 'veneer')
an old catalogue row dropped|    (NEW.id, 'implant-abutment', 'دعامة على زرعة', 'د', '#94a3b8', '#475569', 0, false, false, 'arch', 'implantology', 48, false, false, true, 'القطعة التي تصل الزرعة بالتاج', 'permanent', NULL, NULL, NULL, NULL, NULL, 'abutment', NULL),\n|
the seed overwriting a clinic's row|  ON CONFLICT (doctor_id, treatment_key) DO NOTHING;|  ON CONFLICT (doctor_id, treatment_key) DO UPDATE SET name = EXCLUDED.name;
MUTS
[ "$RED" = "$N" ] && [ "$N" -gt 0 ] && { echo "✅ مثبت قاعدة الفينير يحمرّ بكل طفرةٍ بالهجرة ($RED/$N)"; exit 0; }
echo "❌ مثبت قاعدة الفينير: $RED/$N طفرةً فقط احمرّت"; exit 1
