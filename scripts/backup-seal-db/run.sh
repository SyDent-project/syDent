#!/usr/bin/env bash
# M278 + M280 — the backup seal and «↩️ استرجاع الناقص» on a real Postgres (throwaway cluster in /tmp, removed at the end).
# base.sql → migrations/278_backup_self_restore.sql → migrations/280_backup_server_seal.sql → test.sql (22 checks):
# the server seals only rows that are in the database now, a client cannot write a seal, restore only adds,
# keeps the plan limit, and puts every trigger back. No Postgres binaries ⇒ skip with exit 0 (like the acorn guards).
set -u
DIR="$(cd "$(dirname "$0")" && pwd)"; ROOT="$(cd "$DIR/../.." && pwd)"
BIN="$(ls -d /usr/lib/postgresql/*/bin 2>/dev/null | sort -V | tail -1)"
if [ -z "$BIN" ] || [ ! -x "$BIN/initdb" ]; then echo "⏭️  Postgres غير متاح — تخطّي مثبت ختم النسخة الاحتياطية"; exit 0; fi
T="$(mktemp -d /tmp/bsdb.XXXXXX)"; chmod 777 "$T"; PORT=$((56000 + RANDOM % 900))
RUN=""; [ "$(id -u)" = "0" ] && RUN="su nobody -s /bin/bash -c"
start() { if [ -n "$RUN" ]; then $RUN "$1"; else bash -c "$1"; fi; }
cleanup() { start "$BIN/pg_ctl -D $T/data -m immediate stop >/dev/null 2>&1"; rm -rf "$T"; }
trap cleanup EXIT
start "$BIN/initdb -D $T/data -A trust -U postgres >/dev/null && $BIN/pg_ctl -D $T/data -o '-p $PORT -k $T -c jit=off' -l $T/log start >/dev/null" || { echo "⏭️  تعذّر تشغيل Postgres محلي — تخطّي مثبت ختم النسخة الاحتياطية"; exit 0; }
P="psql -h $T -p $PORT -U postgres -v ON_ERROR_STOP=1 -q -X"
$P -c "create database bk" >/dev/null || exit 1
M278="$ROOT/migrations/278_backup_self_restore.sql"; M280="$ROOT/migrations/280_backup_server_seal.sql"
# one pass on a fresh database: 0 = every check passed
pass() {   # $1 = migration file to apply
  $P -c "drop database if exists bk" -c "create database bk" >/dev/null || return 2
  $P -d bk -f "$DIR/base.sql" >/dev/null 2>&1 && $P -d bk -f "$M278" >/dev/null 2>&1 && $P -d bk -f "$1" >/dev/null 2>&1 || return 2
  OUT="$($P -d bk -At -f "$DIR/test.sql" 2>&1)" || return 1
  FAILS="$(echo "$OUT" | grep '^FAIL' || true)"; LAST="$(echo "$OUT" | tail -1)"
  [ -z "$FAILS" ] && echo "$LAST" | grep -qE '^([0-9]+)/\1$'
}
if [ "${1:-}" != "--self-test" ]; then
  if pass "$M280"; then echo "✅ ختم النسخة الاحتياطية والاسترجاع (M278 · M280) على Postgres حقيقي: $LAST"; exit 0; fi
  echo "${FAILS:-$OUT}" | tail -8; echo "❌ ختم النسخة الاحتياطية والاسترجاع (M278 · M280): ${LAST:-خطأ}"; exit 1
fi
# --self-test: each mutant of the migration must turn a check red
RED=0; N=0
while IFS='|' read -r NAME A B; do
  [ -z "$NAME" ] && continue; N=$((N+1))
  python3 - "$M280" "$T/mut.sql" "$A" "$B" <<'PY' || { echo "مرساةٌ مفقودة: $NAME"; exit 1; }
import sys; s=open(sys.argv[1],encoding='utf-8').read(); a=sys.argv[3].replace('\\n','\n'); b=sys.argv[4].replace('\\n','\n')
assert s.count(a)==1, a; open(sys.argv[2],'w',encoding='utf-8').write(s.replace(a,b))
PY
  if pass "$T/mut.sql"; then echo "MUTANT SURVIVED: $NAME"; else RED=$((RED+1)); fi
done <<'MUTS'
seal without checking the rows|  IF v_n IS DISTINCT FROM jsonb_array_length(v_rows) THEN RETURN false; END IF;|
seal by a blocked account|  IF public.tenant_access_level(v_uid) = 'none' THEN RAISE EXCEPTION 'subscription_blocked' USING ERRCODE = '42501'; END IF;|
client grant not revoked|REVOKE INSERT, UPDATE, DELETE, TRUNCATE, REFERENCES, TRIGGER ON TABLE public.backup_seals FROM authenticated;|CREATE POLICY mut_all ON public.backup_seals FOR ALL TO authenticated USING (true) WITH CHECK (true); GRANT ALL ON public.backup_seals TO authenticated;
helper callable|REVOKE ALL ON FUNCTION public._backup_tables() FROM PUBLIC, anon, authenticated;|
restore of an unsealed chunk|    RAISE EXCEPTION 'backup_not_sealed' USING ERRCODE = '42501';|    NULL;
restore by a read-only account|  IF public.tenant_access_level(v_uid) <> 'full' THEN RAISE EXCEPTION 'subscription_read_only' USING ERRCODE = '42501'; END IF;|
plan limit switched off|    EXECUTE format('ALTER TABLE public.%I ENABLE TRIGGER %I', v_t, v_trg);|    NULL;
restore overwrites|jsonb_populate_record(null::public.%I, $1) ON CONFLICT DO NOTHING',|jsonb_populate_record(null::public.%I, $1) ON CONFLICT (id) DO UPDATE SET name = EXCLUDED.name',
existing row counted as over the limit|            IF v_n > 0 THEN v_have := v_have + 1; ELSE v_lim := v_lim + 1; END IF;|            v_lim := v_lim + 1;
triggers left off|  EXECUTE format('ALTER TABLE public.%I ENABLE TRIGGER USER', v_t);\n|
anon can seal|REVOKE ALL ON FUNCTION public.backup_seal_chunk(text) FROM PUBLIC, anon;|
MUTS
echo "$([ $RED = $N ] && echo ✅ || echo ❌) ختم النسخة الاحتياطية والاسترجاع (M278 · M280) — الطفرات: $RED/$N"; [ $RED = $N ]
