#!/usr/bin/env bash
# M301–M306 — sign-up requirements, the syndicate card photo, the «request refused» WhatsApp template, attaching the
# photo from the pending page, the guard on deleting/uploading photos, and the «complete your request» template, on a real Postgres
# (throwaway cluster in /tmp, removed at the end).
# base.sql (platform_settings + trial_requests with their live policies, the four templates, and a stand-in for auth/storage)
# → migrations/301 twice (idempotent) → migrations/302, an admin edit of the new template, migrations/302 again
# → migrations/303 twice → migrations/304 twice → migrations/305, an admin edit, migrations/305 again → test.sql.
# No Postgres binaries ⇒ skip with exit 0 (like the other database provers).
# --self-test: each mutant of any of the five migrations must turn a check red.
set -u
DIR="$(cd "$(dirname "$0")" && pwd)"; ROOT="$(cd "$DIR/../.." && pwd)"; MIG="$ROOT/migrations/301_signup_requirements.sql"; MIG2="$ROOT/migrations/302_signup_reject_template.sql"; MIG3="$ROOT/migrations/303_signup_attach_card.sql"; MIG4="$ROOT/migrations/304_syncard_guard.sql"; MIG5="$ROOT/migrations/305_signup_incomplete_template.sql"; MIG6="$ROOT/migrations/306_signup_incomplete_lines.sql"
BIN="$(ls -d /usr/lib/postgresql/*/bin 2>/dev/null | sort -V | tail -1)"
if [ -z "$BIN" ] || [ ! -x "$BIN/initdb" ]; then echo "⏭️  Postgres غير متاح — تخطّي مثبت متطلبات التسجيل"; exit 0; fi
T="$(mktemp -d /tmp/srdb.XXXXXX)"; chmod 777 "$T"; PORT=$((58000 + RANDOM % 900))
RUN=""; [ "$(id -u)" = "0" ] && RUN="su nobody -s /bin/bash -c"
start() { if [ -n "$RUN" ]; then $RUN "$1"; else bash -c "$1"; fi; }
cleanup() { start "$BIN/pg_ctl -D $T/data -m immediate stop >/dev/null 2>&1"; rm -rf "$T"; }
trap cleanup EXIT
start "$BIN/initdb -D $T/data -A trust -U postgres >/dev/null && $BIN/pg_ctl -D $T/data -o '-p $PORT -k $T -c jit=off' -l $T/log -w start >/dev/null" || { echo "⏭️  تعذّر تشغيل Postgres محلياً — تخطّي"; exit 0; }
P="psql -h $T -p $PORT -U postgres -v ON_ERROR_STOP=1 -q -X"
pass() {   # $1 = migration 301 file · $2 = migration 302 file · $3 = migration 303 file · $4 = migration 304 file · $5 = migration 305 file · $6 = migration 306 file
  $P -c "drop database if exists sr" -c "create database sr" >/dev/null 2>&1 || return 2
  OUT="$($P -d sr -f "$DIR/base.sql" 2>&1)" || return 2
  OUT="$($P -d sr -f "$1" -f "$1" 2>&1)" || return 2
  OUT="$($P -d sr -f "$2" -c "UPDATE public.notification_templates SET body = 'نصٌّ عدّله المشرف بعد أول تطبيق' WHERE code = 'wa_rejected'" -f "$2" 2>&1)" || return 2
  OUT="$($P -d sr -f "$3" -f "$3" 2>&1)" || return 2
  OUT="$($P -d sr -f "$4" -f "$4" 2>&1)" || return 2
  # M305 ثم M306 على البذرة كما هي (تُبدَّل) → لقطةٌ منها → تعديلُ المشرف → الاثنتان من جديد (لا تمسّان تعديله)
  OUT="$($P -d sr -f "$5" -f "$6" -c "CREATE TABLE public._m306 AS SELECT body, variables FROM public.notification_templates WHERE code = 'wa_incomplete'" -c "UPDATE public.notification_templates SET body = 'نصُّ الاستكمال كما عدّله المشرف' WHERE code = 'wa_incomplete'" -f "$5" -f "$6" 2>&1)" || return 2
  OUT="$($P -d sr -At -f "$DIR/test.sql" 2>&1)" || return 1
  FAILS="$(echo "$OUT" | grep '^FAIL' || true)"; LAST="$(echo "$OUT" | tail -1)"
  [ -z "$FAILS" ] && echo "$LAST" | grep -qE '^([0-9]+)/\1$'
}
if [ "${1:-}" != "--self-test" ]; then
  if pass "$MIG" "$MIG2" "$MIG3" "$MIG4" "$MIG5" "$MIG6"; then echo "✅ متطلبات التسجيل وصورة البطاقة وقالب الرفض وربط الصورة وحارسها وقالب الاستكمال (M301–M306) على Postgres حقيقي: $LAST"; exit 0; fi
  echo "${FAILS:-$OUT}" | tail -8; echo "❌ متطلبات التسجيل (M301–M306): ${LAST:-خطأ}"; exit 1
fi
pass "$MIG" "$MIG2" "$MIG3" "$MIG4" "$MIG5" "$MIG6" || { echo "❌ الأساس ليس أخضر — لا معنى للطفرات: ${FAILS:-$OUT}"; exit 1; }
BASE_N="$LAST"
RED=0; N=0
while IFS='|' read -r NAME A B; do
  [ -z "$NAME" ] && continue; N=$((N+1))
  SRC="$MIG"; case "$NAME" in M302*) SRC="$MIG2" ;; M303*) SRC="$MIG3" ;; M304*) SRC="$MIG4" ;; M305*) SRC="$MIG5" ;; M306*) SRC="$MIG6" ;; esac
  python3 - "$SRC" "$T/mut.sql" "$A" "$B" <<'PY' || { echo "مرساةٌ مفقودة: $NAME"; exit 1; }
import sys; s=open(sys.argv[1],encoding='utf-8').read(); a=sys.argv[3]; b=sys.argv[4]
assert s.count(a)==1, a; open(sys.argv[2],'w',encoding='utf-8').write(s.replace(a,b))
PY
  chmod 644 "$T/mut.sql"
  case "$SRC" in
    "$MIG")  pass "$T/mut.sql" "$MIG2" "$MIG3" "$MIG4" "$MIG5" "$MIG6" ;;
    "$MIG2") pass "$MIG" "$T/mut.sql" "$MIG3" "$MIG4" "$MIG5" "$MIG6" ;;
    "$MIG3") pass "$MIG" "$MIG2" "$T/mut.sql" "$MIG4" "$MIG5" "$MIG6" ;;
    "$MIG4") pass "$MIG" "$MIG2" "$MIG3" "$T/mut.sql" "$MIG5" "$MIG6" ;;
    "$MIG5") pass "$MIG" "$MIG2" "$MIG3" "$MIG4" "$T/mut.sql" "$MIG6" ;;
    *)       pass "$MIG" "$MIG2" "$MIG3" "$MIG4" "$MIG5" "$T/mut.sql" ;;
  esac; RC=$?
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
admin cannot read the cards|CREATE POLICY p_syncards_admin_select ON storage.objects FOR SELECT TO authenticated|CREATE POLICY p_syncards_admin_select ON storage.objects FOR DELETE TO authenticated
admin cannot delete a card|CREATE POLICY p_syncards_admin_delete ON storage.objects FOR DELETE TO authenticated|CREATE POLICY p_syncards_admin_delete ON storage.objects FOR SELECT TO authenticated
M302 an edited body is overwritten|) ON CONFLICT (code) DO NOTHING;|) ON CONFLICT (code) DO UPDATE SET body = EXCLUDED.body;
M302 seeded as an sms template|  'whatsapp',|  'sms',
M302 no reason variable|    {"key":"reason","desc":"سبب الرفض المختار بنافذة الرفض"},|
M303 any status may attach|  IF v_status IS DISTINCT FROM 'new' THEN|  IF false THEN
M303 another account's folder|OR split_part(p_path, '/', 1) <> v_uid::text OR|OR
M303 a folder is enough|OR split_part(p_path, '/', 2) = '' THEN|THEN
M303 path of any length|IF p_path IS NULL OR char_length(p_path) > 200|IF p_path IS NULL OR char_length(p_path) > 20000
M303 no photo needed|                  WHERE o.bucket_id = 'syndicate-cards' AND o.name = p_path) THEN|                  WHERE o.bucket_id = 'syndicate-cards') THEN
M303 any bucket counts|                  WHERE o.bucket_id = 'syndicate-cards' AND o.name = p_path) THEN|                  WHERE o.name = p_path) THEN
M303 writes every request|  UPDATE public.trial_requests SET syndicate_card_path = p_path WHERE user_id = v_uid;|  UPDATE public.trial_requests SET syndicate_card_path = p_path WHERE status = 'new';
M303 does not say what was there|  RETURN jsonb_build_object('ok', true, 'previous', v_old);|  RETURN jsonb_build_object('ok', true, 'previous', NULL);
M303 visitor may call it|REVOKE ALL ON FUNCTION public.signup_attach_card(text) FROM PUBLIC, anon;|GRANT EXECUTE ON FUNCTION public.signup_attach_card(text) TO anon;
M303 caller rights|LANGUAGE plpgsql SECURITY DEFINER SET search_path = public|LANGUAGE plpgsql SET search_path = public
M303 open search path|LANGUAGE plpgsql SECURITY DEFINER SET search_path = public|LANGUAGE plpgsql SECURITY DEFINER
M304 cap of fifty|'/%')) < 5 END;|'/%')) < 50 END;
M304 cap counts the whole bucket|AND o.name LIKE (auth.uid()::text|AND o.name LIKE ('%'
M304 visitor calls the cap function|REVOKE ALL ON FUNCTION public.syncard_room_ok() FROM PUBLIC, anon;|GRANT EXECUTE ON FUNCTION public.syncard_room_ok() TO anon;
M304 account cannot clean up its photo|CREATE POLICY p_syncards_owner_delete ON storage.objects FOR DELETE TO authenticated|CREATE POLICY p_syncards_owner_delete ON storage.objects FOR SELECT TO authenticated
M304 the attached photo can be deleted|         AND NOT public.syncard_attached(name));|         );
M304 every stray is protected too|                  WHERE t.user_id = auth.uid() AND t.syndicate_card_path = p_name);|                  WHERE t.user_id = auth.uid());
M304 attached is asked about any account|                  WHERE t.user_id = auth.uid() AND t.syndicate_card_path = p_name);|                  WHERE t.syndicate_card_path = p_name);
M304 visitor may call syncard_attached|REVOKE ALL ON FUNCTION public.syncard_attached(text) FROM PUBLIC, anon;|GRANT EXECUTE ON FUNCTION public.syncard_attached(text) TO anon;
M304 a reviewed account uploads|                            WHERE t.user_id = auth.uid() AND t.status IS DISTINCT FROM 'new') THEN false|                            WHERE false) THEN false
M304 only a rejected account is stopped|AND t.status IS DISTINCT FROM 'new') THEN false|AND t.status = 'rejected') THEN false
M304 a deleted account uploads|              WHEN NOT EXISTS (SELECT 1 FROM auth.users u WHERE u.id = auth.uid()) THEN false|              WHEN false THEN false
M304 an account with no request cannot sign up|AND t.status IS DISTINCT FROM 'new') THEN false|AND t.status IS DISTINCT FROM 'new') OR NOT EXISTS (SELECT 1 FROM public.trial_requests t2 WHERE t2.user_id = auth.uid()) THEN false
M305 any code accepted|CHECK (code IN ('wa_reminder','wa_welcome','wa_suspended','wa_renewed','wa_rejected','wa_incomplete'));|CHECK (true);
M305 an edited body is overwritten|) ON CONFLICT (code) DO NOTHING;|) ON CONFLICT (code) DO UPDATE SET body = EXCLUDED.body;
M305 seeded as an sms template|  'whatsapp',|  'sms',
M306 rewrites a template the admin edited| WHERE code = 'wa_incomplete'| WHERE code = 'wa_incomplete' OR code = 'wa_rejected'
M306 body keeps the always-on reply line|{other_missing}: أرسلها|أي بيانات أخرى: أرسلها
M306 no other_missing variable|    {"key":"other_missing","desc":"الناقص غير الصورة — إن لم يوجد يُحذف سطرُه"},|
MUTS
echo "$([ $RED = $N ] && echo ✅ || echo ❌) متطلبات التسجيل وصورة البطاقة وقالب الرفض وربط الصورة وحارسها وقالب الاستكمال (M301–M306): $BASE_N توكيداً — الطفرات: $RED/$N"; [ $RED = $N ]
