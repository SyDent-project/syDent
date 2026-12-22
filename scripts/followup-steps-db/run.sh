#!/usr/bin/env bash
# M292 — the clinic's own follow-up steps, on a real Postgres (throwaway cluster in /tmp, removed at the end).
# extract.py (live shape of clinic_settings from db/schema.sql) →
# migrations/292_followup_steps.sql (or a mutant of it) → test.sql. No Postgres binaries ⇒ skip with exit 0.
set -u
DIR="$(cd "$(dirname "$0")" && pwd)"; ROOT="$(cd "$DIR/../.." && pwd)"
BIN="$(ls -d /usr/lib/postgresql/*/bin 2>/dev/null | sort -V | tail -1)"
if [ -z "$BIN" ] || [ ! -x "$BIN/initdb" ]; then echo "⏭️  Postgres غير متاح — تخطّي مثبت قاعدة قائمة خطوات المتابعة"; exit 0; fi
T="$(mktemp -d /tmp/fsdb.XXXXXX)"; chmod 777 "$T"; PORT=$((58000 + RANDOM % 900))
RUN=""; [ "$(id -u)" = "0" ] && RUN="su nobody -s /bin/bash -c"
start() { if [ -n "$RUN" ]; then $RUN "$1"; else bash -c "$1"; fi; }
cleanup() { start "$BIN/pg_ctl -D $T/data -m immediate stop >/dev/null 2>&1"; rm -rf "$T"; }
trap cleanup EXIT
start "$BIN/initdb -D $T/data -A trust -U postgres >/dev/null && $BIN/pg_ctl -D $T/data -o '-p $PORT -k $T -c jit=off' -l $T/log start >/dev/null" || { echo "⏭️  تعذّر تشغيل Postgres محلي — تخطّي مثبت قاعدة قائمة خطوات المتابعة"; exit 0; }
P="psql -h $T -p $PORT -U postgres -v ON_ERROR_STOP=1 -q -X"
MIG="$ROOT/migrations/292_followup_steps.sql"
python3 "$DIR/extract.py" > "$T/base.sql" || exit 1
pass() {   # $1 = the M292 file (may be a mutant copy) · 0 = every check passed
  $P -c "drop database if exists vdb" -c "create database vdb" >/dev/null 2>&1 || return 2
  $P -d vdb -f "$T/base.sql" >/dev/null 2>&1 || return 2
  $P -d vdb -f "$1" >/dev/null 2>&1 || return 3
  OUT="$($P -d vdb -At -f "$DIR/test.sql" 2>&1)" || return 1
  FAILS="$(echo "$OUT" | grep '^FAIL' || true)"; LAST="$(echo "$OUT" | tail -1)"
  [ -z "$FAILS" ] && echo "$LAST" | grep -qE '^([0-9]+)/\1$'
}
if [ "${1:-}" != "--self-test" ]; then
  if pass "$MIG"; then echo "✅ قاعدة قائمة خطوات المتابعة (M292) على Postgres حقيقي: $LAST"; exit 0; fi
  echo "${FAILS:-${OUT:-build failed}}" | tail -8; echo "❌ قاعدة قائمة خطوات المتابعة (M292): ${LAST:-خطأ}"; exit 1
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
  [ "$RC" = "2" ] && { echo "❌ مثبت قاعدة قائمة خطوات المتابعة: تعذّر بناءُ القاعدة عند الطفرة «$NAME»"; exit 1; }
  [ "$RC" = "0" ] && { echo "MUTANT SURVIVED: $NAME"; continue; }
  RED=$((RED+1))
done <<'MUTS'
the name separators allowed| OR v_n ~ '[·،,+]' OR| OR
repeated names allowed| OR v_n = ANY (seen) THEN| THEN
no upper bound on steps|jsonb_array_length(p) > 24 THEN|jsonb_array_length(p) > 240 THEN
unknown fields allowed|(e - 'n' - 'f' - 'k') <> '{}'::jsonb THEN|false THEN
the final flag may be missing|jsonb_typeof(e -> 'f') IS DISTINCT FROM 'boolean' THEN|jsonb_typeof(e -> 'f') <> 'boolean' THEN
no table check|ADD CONSTRAINT clinic_settings_followup_steps_ok CHECK (public._followup_steps_ok(followup_steps));|ADD CONSTRAINT clinic_settings_followup_steps_ok CHECK (true);
unknown sections allowed|(p - 't' - 'c' - 'a') <> '{}'::jsonb THEN|false THEN
older names dropped|jsonb_set(v, '{a}', (v -> 'a')|jsonb_set(v, '{a}', '{}'::jsonb
the treatment keeps its own list|v := v #- ARRAY['t', p_treatment];|v := v;
restore does nothing|v := v #- ARRAY[v_s, v_key];|v := v;
the scopes swapped|WHEN 'treatment' THEN 't' WHEN 'category' THEN 'c' END|WHEN 'treatment' THEN 'c' WHEN 'category' THEN 't' END
the save wipes the other lists|COALESCE(v, '{}'::jsonb);|'{}'::jsonb;
no settings row is created|  INSERT INTO public.clinic_settings (owner_id) VALUES (v_uid) ON CONFLICT (owner_id) DO NOTHING;\n|
an empty document is kept|SET followup_steps = CASE WHEN v -> 't' = '{}'::jsonb AND v -> 'c' = '{}'::jsonb AND v -> 'a' = '{}'::jsonb THEN NULL ELSE v END|SET followup_steps = v
anon may call|REVOKE ALL ON FUNCTION public.followup_steps_save(text, text, jsonb, text, jsonb) FROM PUBLIC, anon;|GRANT EXECUTE ON FUNCTION public.followup_steps_save(text, text, jsonb, text, jsonb) TO anon;
runs as the owner|RETURNS jsonb LANGUAGE plpgsql SECURITY INVOKER SET search_path = public AS $$|RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
MUTS
[ "$RED" = "$N" ] && [ "$N" -gt 0 ] && { echo "✅ مثبت قاعدة قائمة خطوات المتابعة يحمرّ بكل طفرةٍ بالهجرة ($RED/$N)"; exit 0; }
echo "❌ مثبت قاعدة قائمة خطوات المتابعة: $RED/$N طفرةً فقط احمرّت"; exit 1
