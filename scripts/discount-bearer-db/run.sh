#!/usr/bin/env bash
# M286 — who bears a discount, on a real Postgres (throwaway cluster in /tmp, removed at the end).
# extract.py (live shapes of clinic_doctors · ledger_sessions · account_adjustments from db/schema.sql, M286 stripped) → pre.sql
# (the rows that exist before it) → migrations/286_discount_bearer.sql (or a mutant of it) → test.sql. No Postgres ⇒ skip, exit 0.
set -u
DIR="$(cd "$(dirname "$0")" && pwd)"; ROOT="$(cd "$DIR/../.." && pwd)"
BIN="$(ls -d /usr/lib/postgresql/*/bin 2>/dev/null | sort -V | tail -1)"
if [ -z "$BIN" ] || [ ! -x "$BIN/initdb" ]; then echo "⏭️  Postgres غير متاح — تخطّي مثبت قاعدة «مين بيتحمّل الخصم»"; exit 0; fi
T="$(mktemp -d /tmp/dbear.XXXXXX)"; chmod 777 "$T"; PORT=$((59000 + RANDOM % 900))
RUN=""; [ "$(id -u)" = "0" ] && RUN="su nobody -s /bin/bash -c"
start() { if [ -n "$RUN" ]; then $RUN "$1"; else bash -c "$1"; fi; }
cleanup() { start "$BIN/pg_ctl -D $T/data -m immediate stop >/dev/null 2>&1"; rm -rf "$T"; }
trap cleanup EXIT
start "$BIN/initdb -D $T/data -A trust -U postgres >/dev/null && $BIN/pg_ctl -D $T/data -o '-p $PORT -k $T -c jit=off' -l $T/log start >/dev/null" || { echo "⏭️  تعذّر تشغيل Postgres محلي — تخطّي مثبت قاعدة «مين بيتحمّل الخصم»"; exit 0; }
P="psql -h $T -p $PORT -U postgres -v ON_ERROR_STOP=1 -q -X"
MIG="$ROOT/migrations/286_discount_bearer.sql"; MIG2="$ROOT/migrations/288_session_linked_discount_guard.sql"
python3 "$DIR/extract.py" > "$T/base.sql" || exit 1
pass() {   # $1 = the M286 file · $2 = the M288 file (either may be a mutant copy) · 0 = every check passed
  $P -c "drop database if exists dbr" -c "create database dbr" >/dev/null 2>&1 || return 2
  $P -d dbr -f "$T/base.sql" >/dev/null 2>&1 || return 2
  $P -d dbr -f "$DIR/pre.sql" >/dev/null 2>&1 || return 2
  $P -d dbr -f "$1" >/dev/null 2>&1 || return 3
  $P -d dbr -f "${2:-$MIG2}" >/dev/null 2>&1 || return 3
  OUT="$($P -d dbr -At -f "$DIR/test.sql" 2>&1)" || return 1
  FAILS="$(echo "$OUT" | grep '^FAIL' || true)"; LAST="$(echo "$OUT" | tail -1)"
  [ -z "$FAILS" ] && echo "$LAST" | grep -qE '^([0-9]+)/\1$'
}
if [ "${1:-}" != "--self-test" ]; then
  if pass "$MIG" "$MIG2"; then echo "✅ قاعدة «مين بيتحمّل الخصم» (M286 + M288) على Postgres حقيقي: $LAST"; exit 0; fi
  echo "${FAILS:-${OUT:-build failed}}" | tail -8; echo "❌ قاعدة «مين بيتحمّل الخصم» (M286 + M288): ${LAST:-خطأ}"; exit 1
fi
# Not mutated, on purpose (equivalent today — the mutant behaves exactly like the original):
#  · M286 «pg_trigger_depth() > 1 ⇒ skip»: the two internal writes (the provider sync · ON DELETE SET NULL) pass the checks anyway,
#    and M288 now forbids the session changes (price below · status · currency · patient) that could make them fail; kept as defence.
#  · M288 «kind IN (discount, write_off)»: a refund cannot be linked to a session (M286 adjustment_session_kind); kept as defence.
RED=0; N=0
while IFS='|' read -r NAME A B; do
  [ -z "$NAME" ] && continue; N=$((N+1))
  SRC="$MIG"; case "$NAME" in M288:*) SRC="$MIG2";; esac
  python3 - "$SRC" "$T/mut.sql" "$A" "$B" <<'PY' || { echo "مرساةٌ مفقودة: $NAME"; exit 1; }
import sys; s=open(sys.argv[1],encoding='utf-8').read(); a=sys.argv[3].replace('\\n','\n'); b=sys.argv[4].replace('\\n','\n')
assert s.count(a)==1, a; open(sys.argv[2],'w',encoding='utf-8').write(s.replace(a,b))
PY
  if [ "$SRC" = "$MIG2" ]; then pass "$MIG" "$T/mut.sql"; else pass "$T/mut.sql" "$MIG2"; fi; RC=$?
  # 2 = the test database could not be built: a harness fault, never a caught mutant (a vacuous self-test was shipped once)
  [ "$RC" = "2" ] && { echo "❌ مثبت «مين بيتحمّل الخصم»: تعذّر بناءُ القاعدة عند الطفرة «$NAME»"; exit 1; }
  [ "$RC" = "0" ] && { echo "MUTANT SURVIVED: $NAME"; continue; }
  # 1 = a check went red (the mutant is caught) · 3 = the mutant does not apply — caught only if the original applies (checked below)
  RED=$((RED+1))
done <<'MUTS'
a bearer value missing|CHECK (discount_bearer = ANY (ARRAY['clinic', 'shared', 'provider']));|CHECK (discount_bearer = ANY (ARRAY['clinic', 'shared']));
the default not on the clinic|discount_bearer text NOT NULL DEFAULT 'clinic';|discount_bearer text NOT NULL DEFAULT 'shared';
the bearer open to any text|OR (bearer = ANY (ARRAY['clinic', 'shared', 'provider'])\n             AND kind|OR (true\n             AND kind
a refund carrying a bearer|AND kind = ANY (ARRAY['discount', 'write_off'])));|AND kind = ANY (ARRAY['discount', 'write_off', 'refund'])));
shared with no session|    IF NEW.bearer IS NOT NULL AND NEW.bearer <> 'clinic'\n       AND (TG_OP|    IF false\n       AND (TG_OP
unlinked row put on a doctor by update|AND (TG_OP = 'INSERT' OR NEW.provider_id IS NULL OR NEW.provider_id IS DISTINCT FROM OLD.provider_id)|AND (TG_OP = 'INSERT')
a refund linked to a session|  IF NEW.kind NOT IN ('discount', 'write_off') THEN|  IF false THEN
another clinic's session|WHERE id = NEW.session_id AND doctor_id = NEW.doctor_id AND patient_id = NEW.patient_id;|WHERE id = NEW.session_id AND patient_id = NEW.patient_id;
another patient's session|AND doctor_id = NEW.doctor_id AND patient_id = NEW.patient_id;|AND doctor_id = NEW.doctor_id;
a planned session|  IF COALESCE(s.status, 'completed') <> 'completed' THEN|  IF false THEN
another currency|  IF NEW.currency IS DISTINCT FROM s.currency THEN|  IF false THEN
past the price|  IF v_used + NEW.amount > COALESCE(s.cost, 0) + 0.005 THEN|  IF v_used > COALESCE(s.cost, 0) + 0.005 THEN
the row itself counted twice on update|     AND a.kind IN ('discount', 'write_off') AND a.id IS DISTINCT FROM NEW.id;|     AND a.kind IN ('discount', 'write_off');
the client's doctor kept|  NEW.provider_id := s.provider_id;|  NEW.provider_id := COALESCE(NEW.provider_id, s.provider_id);
no bearer default|  NEW.bearer := COALESCE(NEW.bearer, 'clinic');|  NEW.bearer := NEW.bearer;
a doctorless session on a doctor|  IF NEW.bearer <> 'clinic' AND s.provider_id IS NULL THEN|  IF false THEN
the sync missing|       SET provider_id = NEW.provider_id,|       SET provider_id = OLD.provider_id,
the sync leaves the bearer|           bearer = CASE WHEN NEW.provider_id IS NULL THEN 'clinic' ELSE bearer END|           bearer = bearer
the sync touching another clinic|     WHERE session_id = NEW.id AND doctor_id = NEW.doctor_id;|     WHERE session_id = NEW.id OR doctor_id = NEW.doctor_id;
anon can call|REVOKE ALL ON FUNCTION public.account_adjustments_session_link() FROM PUBLIC, anon, authenticated;|GRANT ALL ON FUNCTION public.account_adjustments_session_link() TO anon;
M288: price below the discounts|  IF COALESCE(NEW.cost, 0) + 0.005 < v_sum THEN|  IF false THEN
M288: a session back to planned|  IF COALESCE(NEW.status, 'completed') <> 'completed'\n     OR|  IF false\n     OR
M288: currency changes|     OR NEW.currency IS DISTINCT FROM OLD.currency\n     OR NEW.patient_id|     OR NEW.patient_id
M288: patient changes|     OR NEW.patient_id IS DISTINCT FROM OLD.patient_id\n     OR NEW.doctor_id IS DISTINCT FROM OLD.doctor_id THEN|     OR NEW.doctor_id IS DISTINCT FROM OLD.doctor_id THEN
M288: the patient's discounts counted|   WHERE a.session_id = OLD.id AND a.kind IN ('discount', 'write_off');|   WHERE a.patient_id = OLD.patient_id AND a.session_id IS NOT NULL;
M288: every session guarded|  IF v_sum IS NULL THEN\n    RETURN NEW;|  IF false THEN\n    RETURN NEW;
M288: no trigger|  BEFORE UPDATE OF cost, status, currency, patient_id, doctor_id ON public.ledger_sessions|  BEFORE UPDATE OF notes ON public.ledger_sessions
M288: callable|REVOKE ALL ON FUNCTION public.ledger_sessions_linked_adjustments_guard() FROM PUBLIC, anon, authenticated;|GRANT ALL ON FUNCTION public.ledger_sessions_linked_adjustments_guard() TO anon;
MUTS
pass "$MIG" "$MIG2" || { echo "❌ مثبت «مين بيتحمّل الخصم»: القاعدةُ السليمة لم تمرّ بعد الطفرات"; exit 1; }
[ "$RED" = "$N" ] && [ "$N" -gt 0 ] && { echo "✅ مثبت «مين بيتحمّل الخصم» يحمرّ بكل طفرةٍ بالهجرة ($RED/$N)"; exit 0; }
echo "❌ مثبت «مين بيتحمّل الخصم»: $RED/$N طفرةً فقط احمرّت"; exit 1
