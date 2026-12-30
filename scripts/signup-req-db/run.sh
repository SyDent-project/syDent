#!/usr/bin/env bash
# M301 + M302 — sign-up requirements, the syndicate card photo and the «request refused» WhatsApp template, on a real Postgres
# (throwaway cluster in /tmp, removed at the end).
# base.sql (platform_settings + trial_requests with their live policies, the four templates, and a stand-in for auth/storage)
# → migrations/301 twice (idempotent) → migrations/302, an admin edit of the new template, migrations/302 again → test.sql.
# No Postgres binaries ⇒ skip with exit 0 (like the other database provers).
# --self-test: each mutant of either migration must turn a check red.
set -u
DIR="$(cd "$(dirname "$0")" && pwd)"; ROOT="$(cd "$DIR/../.." && pwd)"; MIG="$ROOT/migrations/301_signup_requirements.sql"; MIG2="$ROOT/migrations/302_signup_reject_template.sql"
BIN="$(ls -d /usr/lib/postgresql/*/bin 2>/dev/null | sort -V | tail -1)"
if [ -z "$BIN" ] || [ ! -x "$BIN/initdb" ]; then echo "⏭️  Postgres غير متاح — تخطّي مثبت متطلبات التسجيل"; exit 0; fi
T="$(mktemp -d /tmp/srdb.XXXXXX)"; chmod 777 "$T"; PORT=$((58000 + RANDOM % 900))
RUN=""; [ "$(id -u)" = "0" ] && RUN="su nobody -s /bin/bash -c"
start() { if [ -n "$RUN" ]; then $RUN "$1"; else bash -c "$1"; fi; }
cleanup() { start "$BIN/pg_ctl -D $T/data -m immediate stop >/dev/null 2>&1"; rm -rf "$T"; }
trap cleanup EXIT
start "$BIN/initdb -D $T/data -A trust -U postgres >/dev/null && $BIN/pg_ctl -D $T/data -o '-p $PORT -k $T -c jit=off' -l $T/log -w start >/dev/null" || { echo "⏭️  تعذّر تشغيل Postgres محلياً — تخطّي"; exit 0; }
P="psql -h $T -p $PORT -U postgres -v ON_ERROR_STOP=1 -q -X"
pass() {   # $1 = migration 301 file · $2 = migration 302 file
  $P -c "drop database if exists sr" -c "create database sr" >/dev/null 2>&1 || return 2
  OUT="$($P -d sr -f "$DIR/base.sql" 2>&1)" || return 2
  OUT="$($P -d sr -f "$1" -f "$1" 2>&1)" || return 2
  OUT="$($P -d sr -f "$2" -c "UPDATE public.notification_templates SET body = 'نصٌّ عدّله المشرف بعد أول تطبيق' WHERE code = 'wa_rejected'" -f "$2" 2>&1)" || return 2
  OUT="$($P -d sr -At -f "$DIR/test.sql" 2>&1)" || return 1
  FAILS="$(echo "$OUT" | grep '^FAIL' || true)"; LAST="$(echo "$OUT" | tail -1)"
  [ -z "$FAILS" ] && echo "$LAST" | grep -qE '^([0-9]+)/\1$'
}
if [ "${1:-}" != "--self-test" ]; then
  if pass "$MIG" "$MIG2"; then echo "✅ متطلبات التسجيل وصورة البطاقة وقالب الرفض (M301 · M302) على Postgres حقيقي: $LAST"; exit 0; fi
  echo "${FAILS:-$OUT}" | tail -8; echo "❌ متطلبات التسجيل (M301 · M302): ${LAST:-خطأ}"; exit 1
fi
pass "$MIG" "$MIG2" || { echo "❌ الأساس ليس أخضر — لا معنى للطفرات: ${FAILS:-$OUT}"; exit 1; }
BASE_N="$LAST"
RED=0; N=0
while IFS='|' read -r NAME A B; do
  [ -z "$NAME" ] && continue; N=$((N+1))
  SRC="$MIG"; case "$NAME" in M302*) SRC="$MIG2" ;; esac
  python3 - "$SRC" "$T/mut.sql" "$A" "$B" <<'PY' || { echo "مرساةٌ مفقودة: $NAME"; exit 1; }
import sys; s=open(sys.argv[1],encoding='utf-8').read(); a=sys.argv[3]; b=sys.argv[4]
assert s.count(a)==1, a; open(sys.argv[2],'w',encoding='utf-8').write(s.replace(a,b))
PY
  chmod 644 "$T/mut.sql"
  if [ "$SRC" = "$MIG" ]; then pass "$T/mut.sql" "$MIG2"; else pass "$MIG" "$T/mut.sql"; fi; RC=$?
  if [ $RC = 0 ]; then echo "MUTANT SURVIVED: $NAME"; elif [ $RC = 2 ]; then echo "MUTANT BROKE THE MIGRATION (not a check): $NAME — $(echo "$OUT" | tail -1)"; else RED=$((RED+1)); fi
done <<'MUTS'
default not required|('signup_req_card',         'required')|('signup_req_card',         'optional')
any value accepted|OR value IN ('required', 'optional', 'hidden'));|OR true);
visitor cannot read the requirements|FOR SELECT TO anon|FOR SELECT TO service_role
clinic loses the Sham Cash account|'payment_instructions_ar', 'shamcash_account',|'payment_instructions_ar',
card path in any folder|AND split_part(syndicate_card_path, '/', 1) = user_id::text));|AND true));
path of any length|(char_length(syndicate_card_path) <= 200|(char_length(syndicate_card_path) <= 20000
pdf allowed|ARRAY['image/jpeg','image/png','image/webp','image/heic','image/heif'])|ARRAY['image/jpeg','image/png','image/webp','image/heic','image/heif','application/pdf'])
any folder writable|WITH CHECK (bucket_id = 'syndicate-cards' AND (storage.foldername(name))[1] = (SELECT auth.uid())::text|WITH CHECK (bucket_id = 'syndicate-cards'
no cap|AND (SELECT public.syncard_room_ok()));|);
cap of fifty|'/%')) < 5 END;|'/%')) < 50 END;
cap counts the whole bucket|AND o.name LIKE (auth.uid()::text|AND o.name LIKE ('%'
visitor calls the cap function|REVOKE ALL ON FUNCTION public.syncard_room_ok() FROM PUBLIC, anon;|GRANT EXECUTE ON FUNCTION public.syncard_room_ok() TO anon;
admin cannot read the cards|CREATE POLICY p_syncards_admin_select ON storage.objects FOR SELECT TO authenticated|CREATE POLICY p_syncards_admin_select ON storage.objects FOR DELETE TO authenticated
admin cannot delete a card|CREATE POLICY p_syncards_admin_delete ON storage.objects FOR DELETE TO authenticated|CREATE POLICY p_syncards_admin_delete ON storage.objects FOR SELECT TO authenticated
account cannot clean up its photo|CREATE POLICY p_syncards_owner_delete ON storage.objects FOR DELETE TO authenticated|CREATE POLICY p_syncards_owner_delete ON storage.objects FOR SELECT TO authenticated
M302 an edited body is overwritten|) ON CONFLICT (code) DO NOTHING;|) ON CONFLICT (code) DO UPDATE SET body = EXCLUDED.body;
M302 seeded as an sms template|  'whatsapp',|  'sms',
M302 no reason variable|    {"key":"reason","desc":"سبب الرفض المختار بنافذة الرفض"},|
M302 any code accepted|CHECK (code IN ('wa_reminder','wa_welcome','wa_suspended','wa_renewed','wa_rejected'));|CHECK (true);
MUTS
echo "$([ $RED = $N ] && echo ✅ || echo ❌) متطلبات التسجيل وصورة البطاقة وقالب الرفض (M301 · M302): $BASE_N توكيداً — الطفرات: $RED/$N"; [ $RED = $N ]
