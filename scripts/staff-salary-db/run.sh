#!/usr/bin/env bash
# M295 — the salary account and the deductions on a real Postgres (throwaway cluster in /tmp, removed at the end).
# extract.py (the live shape of clinic_employees, before M295) → migrations/295_staff_salary_ledger.sql twice (idempotent; or a mutant) → test.sql.
# No Postgres binaries ⇒ skip with exit 0.
set -u
DIR="$(cd "$(dirname "$0")" && pwd)"; ROOT="$(cd "$DIR/../.." && pwd)"
BIN="$(ls -d /usr/lib/postgresql/*/bin 2>/dev/null | sort -V | tail -1)"
if [ -z "$BIN" ] || [ ! -x "$BIN/initdb" ]; then echo "⏭️  Postgres غير متاح — تخطّي مثبت قاعدة رواتب الموظفين"; exit 0; fi
T="$(mktemp -d /tmp/ssdb.XXXXXX)"; chmod 777 "$T"; PORT=$((58000 + RANDOM % 900))
RUN=""; [ "$(id -u)" = "0" ] && RUN="su nobody -s /bin/bash -c"
start() { if [ -n "$RUN" ]; then $RUN "$1"; else bash -c "$1"; fi; }
cleanup() { start "$BIN/pg_ctl -D $T/data -m immediate stop >/dev/null 2>&1"; rm -rf "$T"; }
trap cleanup EXIT
start "$BIN/initdb -D $T/data -A trust -U postgres >/dev/null && $BIN/pg_ctl -D $T/data -o '-p $PORT -k $T -c jit=off' -l $T/log start >/dev/null" || { echo "⏭️  تعذّر تشغيل Postgres محلي — تخطّي مثبت قاعدة رواتب الموظفين"; exit 0; }
P="psql -h $T -p $PORT -U postgres -v ON_ERROR_STOP=1 -q -X"
MIG="$ROOT/migrations/295_staff_salary_ledger.sql"; M297="$ROOT/migrations/297_staff_pay_cycle.sql"
python3 "$DIR/extract.py" > "$T/base.sql" || exit 1
pass() {
  $P -c "drop database if exists ss" -c "create database ss" >/dev/null 2>&1 || return 2
  $P -d ss -f "$T/base.sql" > "$T/base.log" 2>&1 || return 2
  $P -d ss -f "$1" > "$T/mig.log" 2>&1 || return 3
  $P -d ss -f "$1" > "$T/mig.log" 2>&1 || return 3
  $P -d ss -f "${2:-$M297}" > "$T/mig.log" 2>&1 || return 3   # M297: دورةُ الدفع فوق M295، مرّتين
  $P -d ss -f "${2:-$M297}" > "$T/mig.log" 2>&1 || return 3
  OUT="$($P -d ss -At -f "$DIR/test.sql" 2>&1)" || return 1
  FAILS="$(echo "$OUT" | grep '^FAIL' || true)"; LAST="$(echo "$OUT" | tail -1)"
  [ -z "$FAILS" ] && echo "$LAST" | grep -qE '^([0-9]+)/\1$'
}
if [ "${1:-}" != "--self-test" ]; then
  if pass "$MIG"; then echo "✅ قاعدة رواتب الموظفين (M295 · M297) على Postgres حقيقي: $LAST"; exit 0; fi
  tail -4 "$T/base.log" "$T/mig.log" 2>/dev/null; echo "${FAILS:-${OUT:-build failed}}" | tail -8; echo "❌ قاعدة رواتب الموظفين (M295): ${LAST:-خطأ}"; exit 1
fi
pass "$MIG" || { echo "❌ قاعدة رواتب الموظفين: الأصل أحمر"; exit 1; }
GOOD="$LAST"
RED=0; N=0
while IFS='|' read -r NAME A B; do
  [ -z "$NAME" ] && continue; N=$((N+1))
  python3 - "$MIG" "$T/mut.sql" "$A" "$B" <<'PY' || { echo "مرساةٌ مفقودة: $NAME"; exit 1; }
import sys; s=open(sys.argv[1],encoding='utf-8').read(); a=sys.argv[3].replace('~','|'); b=sys.argv[4].replace('~','|')
assert s.count(a)==1, a; open(sys.argv[2],'w',encoding='utf-8').write(s.replace(a,b))
PY
  pass "$T/mut.sql"; RC=$?
  [ "$RC" = "2" ] && { echo "❌ مثبت M295: تعذّر بناءُ القاعدة عند الطفرة «$NAME»"; exit 1; }
  [ "$RC" = "0" ] && { echo "MUTANT SURVIVED: $NAME"; continue; }
  RED=$((RED+1))
done <<'MUTS'
a start invented for a running account|IF v_old = 0 AND NEW.salary_start IS NULL THEN|IF NEW.salary_start IS NULL THEN
a new employee with no start|IF v_new > 0 AND NEW.salary_start IS NULL|IF v_new < 0 AND NEW.salary_start IS NULL
a start for a percentage dentist|IF v_new > 0 AND NEW.salary_start IS NULL|IF NEW.salary_start IS NULL
the raise rewrites the past|IF jsonb_array_length(v_hist) = 0 THEN|IF false THEN
the day of leaving is not earned|v_from := v_today + 1;|v_from := v_today;
two entries on one day|< to_char(v_from, 'YYYY-MM-DD');|<= to_char(v_from, 'YYYY-MM-DD');
a currency change goes unseen|(v_new = 0 OR NEW.salary_currency IS NOT DISTINCT FROM OLD.salary_currency)|true
the page cannot re-date|IF NEW.salary_history IS DISTINCT FROM OLD.salary_history THEN RETURN NEW; END IF;|
hybrid is not a salary|COALESCE(NEW.is_active, true) AND NEW.compensation_model IN ('salary', 'hybrid')|COALESCE(NEW.is_active, true) AND NEW.compensation_model IN ('salary')
leaving never stops the salary|CASE WHEN COALESCE(NEW.is_active, true) AND NEW.|CASE WHEN NEW.
impossible dates in the history|IF to_char(f::date, 'YYYY-MM-DD') <> f THEN RETURN false; END IF;|NULL;
history out of order|OR f <= prev THEN|THEN
a negative salary|(e ->> 'amount')::numeric < 0 OR|
the table does not check the history|CHECK (public._salary_history_ok(salary_history))|CHECK (true)
the check is not callable by the clinic|GRANT EXECUTE ON FUNCTION public._salary_history_ok(jsonb) TO authenticated, service_role;|
a zero deduction|CHECK (amount > 0)|CHECK (amount >= 0)
absence as a reason|('late', 'violation', 'damage', 'other')|('late', 'violation', 'damage', 'other', 'absence')
other with no text|CHECK (reason <> 'other' OR char_length(btrim(COALESCE(note, ''))) > 0)|CHECK (true)
any number of days|(days > 0 AND days <= 31)|(days > 0)
another clinic's employee|AND EXISTS (SELECT 1 FROM public.clinic_employees e WHERE e.id = employee_id AND e.owner_id = (SELECT auth.uid())));|);
no row security|ALTER TABLE public.staff_deductions ENABLE ROW LEVEL SECURITY;|
no subscription gate|SELECT public._sub_guard_table('public.staff_deductions');|
open to visitors|REVOKE ALL ON TABLE public.staff_deductions FROM PUBLIC, anon;|GRANT SELECT ON TABLE public.staff_deductions TO anon;
missing from the live channel|ALTER PUBLICATION supabase_realtime ADD TABLE public.staff_deductions;|NULL;
missing from the backup|"staff_deductions":"owner_id",|
an orphan blocks the delete|REFERENCES public.clinic_employees(id) ON DELETE CASCADE|REFERENCES public.clinic_employees(id)
MUTS
# M297 — طفراتُ هجرة دورة الدفع فوق M295 السليمة
while IFS='|' read -r NAME A B; do
  [ -z "$NAME" ] && continue; N=$((N+1))
  python3 -c "import sys; s=open(sys.argv[1],encoding='utf-8').read(); assert s.count(sys.argv[3])==1, sys.argv[3]; open(sys.argv[2],'w',encoding='utf-8').write(s.replace(sys.argv[3],sys.argv[4]))" "$M297" "$T/mut.sql" "$A" "$B" || { echo "مرساةٌ مفقودة: $NAME"; exit 1; }
  if pass "$MIG" "$T/mut.sql"; then echo "MUTANT SURVIVED: $NAME"; else RED=$((RED+1)); fi
done <<'MUTS'
everyone weekly by default|NOT NULL DEFAULT 'month';|NOT NULL DEFAULT 'week';
any word is a cycle|CHECK (pay_cycle = ANY (ARRAY['month', 'week']));|CHECK (true);
an empty cycle|text NOT NULL DEFAULT 'month'|text DEFAULT 'month'
absences not live|ALTER PUBLICATION supabase_realtime ADD TABLE public.staff_leaves;|NULL;
MUTS
[ "$RED" = "$N" ] && { echo "✅ قاعدة رواتب الموظفين (M295 · M297): $GOOD · $RED/$N طفرة"; exit 0; }
echo "❌ قاعدة رواتب الموظفين: $RED/$N طفرة"; exit 1
