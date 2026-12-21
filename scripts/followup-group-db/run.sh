#!/usr/bin/env bash
# M290 — one follow-up visit for several treatments, on a real Postgres (throwaway cluster in /tmp, removed at the end).
# extract.py (live shapes of clinic_doctors · ledger_sessions and the two wrapped follow-up functions from db/schema.sql) → pre.sql →
# migrations/290_followup_group.sql (or a mutant of it) → test.sql. No Postgres binaries ⇒ skip with exit 0.
set -u
DIR="$(cd "$(dirname "$0")" && pwd)"; ROOT="$(cd "$DIR/../.." && pwd)"
BIN="$(ls -d /usr/lib/postgresql/*/bin 2>/dev/null | sort -V | tail -1)"
if [ -z "$BIN" ] || [ ! -x "$BIN/initdb" ]; then echo "⏭️  Postgres غير متاح — تخطّي مثبت قاعدة المتابعة الجماعية"; exit 0; fi
T="$(mktemp -d /tmp/fgdb.XXXXXX)"; chmod 777 "$T"; PORT=$((59000 + RANDOM % 900))
RUN=""; [ "$(id -u)" = "0" ] && RUN="su nobody -s /bin/bash -c"
start() { if [ -n "$RUN" ]; then $RUN "$1"; else bash -c "$1"; fi; }
cleanup() { start "$BIN/pg_ctl -D $T/data -m immediate stop >/dev/null 2>&1"; rm -rf "$T"; }
trap cleanup EXIT
start "$BIN/initdb -D $T/data -A trust -U postgres >/dev/null && $BIN/pg_ctl -D $T/data -o '-p $PORT -k $T -c jit=off' -l $T/log start >/dev/null" || { echo "⏭️  تعذّر تشغيل Postgres محلي — تخطّي مثبت قاعدة المتابعة الجماعية"; exit 0; }
P="psql -h $T -p $PORT -U postgres -v ON_ERROR_STOP=1 -q -X"
MIG="$ROOT/migrations/290_followup_group.sql"
python3 "$DIR/extract.py" > "$T/base.sql" || exit 1
pass() {   # $1 = the M290 file (may be a mutant copy) · 0 = every check passed
  $P -c "drop database if exists vdb" -c "create database vdb" >/dev/null 2>&1 || return 2
  $P -d vdb -f "$T/base.sql" >/dev/null 2>&1 || return 2
  $P -d vdb -f "$DIR/pre.sql" >/dev/null 2>&1 || return 2
  $P -d vdb -f "$1" >/dev/null 2>&1 || return 3
  OUT="$($P -d vdb -At -f "$DIR/test.sql" 2>&1)" || return 1
  FAILS="$(echo "$OUT" | grep '^FAIL' || true)"; LAST="$(echo "$OUT" | tail -1)"
  [ -z "$FAILS" ] && echo "$LAST" | grep -qE '^([0-9]+)/\1$'
}
if [ "${1:-}" != "--self-test" ]; then
  if pass "$MIG"; then echo "✅ قاعدة المتابعة الجماعية (M290) على Postgres حقيقي: $LAST"; exit 0; fi
  echo "${FAILS:-${OUT:-build failed}}" | tail -8; echo "❌ قاعدة المتابعة الجماعية (M290): ${LAST:-خطأ}"; exit 1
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
  [ "$RC" = "2" ] && { echo "❌ مثبت قاعدة المتابعة الجماعية: تعذّر بناءُ القاعدة عند الطفرة «$NAME»"; exit 1; }
  [ "$RC" = "0" ] && { echo "MUTANT SURVIVED: $NAME"; continue; }
  RED=$((RED+1))
done <<'MUTS'
the list not deduplicated|GROUP BY x) d;|GROUP BY x, o) d;
the order lost|SELECT array_agg(x ORDER BY o) INTO v|SELECT array_agg(x ORDER BY x) INTO v
no upper bound|OR cardinality(v) > 32 THEN|OR cardinality(v) > 64 THEN
two patients allowed|  IF (SELECT count(DISTINCT s.patient_id) FROM public.ledger_sessions s WHERE s.id = ANY (v)) > 1 THEN|  IF false THEN
the empty list allowed|  IF v IS NULL OR cardinality(v) < 1 OR|  IF false OR
the done visit skips a treatment|    v_drop := v_drop + COALESCE((r ->> 'dropped')::int, 0);\n  END LOOP;|    v_drop := v_drop + COALESCE((r ->> 'dropped')::int, 0);\n    EXIT;\n  END LOOP;
the close flag dropped|    r := public.session_followup_add(v_id, p_date, p_provider, p_step, p_notes, p_close);|    r := public.session_followup_add(v_id, p_date, p_provider, p_step, p_notes, false);
the doctor ignored|    r := public.session_followup_add(v_id, p_date, p_provider, p_step, p_notes, p_close);|    r := public.session_followup_add(v_id, p_date, NULL, p_step, p_notes, p_close);
dropped visits not counted|    v_drop := v_drop + COALESCE((r ->> 'dropped')::int, 0);|    v_drop := 0;
partial save on a refusal|    r := public.session_followup_add(v_id, p_date, p_provider, p_step, p_notes, p_close);|    BEGIN r := public.session_followup_add(v_id, p_date, p_provider, p_step, p_notes, p_close); EXCEPTION WHEN OTHERS THEN CONTINUE; END;
the plan skips a treatment|    r := public.session_followup_plan(v_id, p_date, p_provider, p_step, p_notes);|    r := public.session_followup_plan(v_id, p_date, p_provider, p_step, p_notes);\n    EXIT WHEN v_id IS NOT NULL;
partial plan on a refusal|    r := public.session_followup_plan(v_id, p_date, p_provider, p_step, p_notes);|    BEGIN r := public.session_followup_plan(v_id, p_date, p_provider, p_step, p_notes); EXCEPTION WHEN OTHERS THEN CONTINUE; END;
anon may call|REVOKE ALL ON FUNCTION public.session_followup_add_many(uuid[], date, uuid, text, text, boolean) FROM PUBLIC, anon;|GRANT EXECUTE ON FUNCTION public.session_followup_add_many(uuid[], date, uuid, text, text, boolean) TO anon;
runs as the owner|RETURNS jsonb LANGUAGE plpgsql SECURITY INVOKER SET search_path = public AS $$\nDECLARE\n  v_id  uuid;|RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$\nDECLARE\n  v_id  uuid;
MUTS
[ "$RED" = "$N" ] && [ "$N" -gt 0 ] && { echo "✅ مثبت قاعدة المتابعة الجماعية يحمرّ بكل طفرةٍ بالهجرة ($RED/$N)"; exit 0; }
echo "❌ مثبت قاعدة المتابعة الجماعية: $RED/$N طفرةً فقط احمرّت"; exit 1
