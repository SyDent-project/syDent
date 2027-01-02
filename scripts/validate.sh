#!/usr/bin/env bash
# SyDent — validate.sh: تشغيل كل حُرّاس الجودة دفعة واحدة.
# الاستخدام: bash scripts/validate.sh   (من أي مكان داخل الريبو)
set -uo pipefail
cd "$(git rev-parse --show-toplevel)"
S=scripts; FAIL=0

# ── التقسيم (sharding) — 19/12/2026 ─────────────────────────────────────
# كل فحص يمرّ بـ sy '<الأمر>'. النصُّ بين الفاصلتين هو مفتاحُ الفحص وأمرُه معاً.
#   بلا متغيّرات      ⇒ يشغّل كل الفحوص بالترتيب كما كان تماماً (محلياً).
#   SY_SHARD=i/N      ⇒ يشغّل فقط فحوص القسم i من N (البوابة على GitHub: 8 أجهزة
#                        متوازية). التوزيع حتميّ من scripts/validate-weights.tsv
#                        (أطول فحص أولاً إلى أخفّ قسم) فكل الأجهزة تحسب الخطة نفسها.
#   SY_SHARD_LIST=1   ⇒ يطبع مفاتيح كل الفحوص ولا يشغّل شيئاً.
#   SY_SHARD_MANIFEST ⇒ يُلحق سطراً لكل فحص شُغّل: الرمز · الثواني · تخطّى؟ · أُعيد؟ · المفتاح
# job «guards» على GitHub يجمع سجلات الأقسام ويتحقّق أن كل فحص شُغّل مرةً واحدة
# بالضبط، وأن لا فحص تخطّى نفسه بصمت (scripts/validate-shard-plan.py census).
_sy_once() {   # يشغّل الفحص مرةً: السجلُّ كاملاً بـ$log، وعلى الشاشة ما كان يظهر قبل (سطرُ tail -1 أو كلُّ الخرج)
  # stdout ⇒ السجلّ ويُطبع سطرُه الأخير (كـ«| tail -1» تماماً)؛ stderr يُطبع كما كان ويُضمّ للسجلّ.
  if [ "$tl" = 1 ]; then ( eval "$cmd" ) > "$log" 2> "$log.e"; rc=$?
    cat "$log.e" >&2; tail -1 "$log"; cat "$log.e" >> "$log"; rm -f "$log.e"
  else ( eval "$key" ) 2>&1 | tee "$log"; rc=${PIPESTATUS[0]}; fi
}
sy() {
  local key="$1" cmd tl=0 log rc t0 retried skip=0
  if [ -n "${SY_SHARD_LIST:-}" ]; then printf 'SYKEY\t%s\n' "$key"; return 0; fi
  if [ -n "${SY_SHARD_KEYS:-}" ] && ! grep -Fxq -- "$key" "$SY_SHARD_KEYS"; then return 0; fi
  # «… | tail -1»: يُشغَّل الأمرُ بلا الأنبوب ويُطبع سطرُه الأخير (الرمزُ نفسُه بـpipefail)، فيبقى
  # سجلُّه كاملاً — فشلٌ يطبع تفاصيله كلها لا سطراً واحداً (19/12: «⛔ 2 فشل» بلا أيّ توكيدٍ فشل).
  cmd="$key"; case "$key" in *' | tail -1') cmd="${key% | tail -1}"; tl=1 ;; esac
  log="$(mktemp)"; t0=$SECONDS; retried=0
  _sy_once
  # انهيارُ Chromium عند الإقلاع (قبل أي كودٍ لنا) = عطلُ بنية: يُعاد الفحصُ وحده مرةً واحدة.
  # فشلٌ ثانٍ يبقى أحمر، والإعادةُ تظهر تحذيراً بإحصاء البوابة (validate-shard-plan.py).
  if [ "$rc" -ne 0 ] && python3 "$S/validate-shard-plan.py" is-launch-crash "$log"; then
    echo "♻️ انهار Chromium عند الإقلاع — إعادةُ هذا الفحص مرةً واحدة: $key"
    retried=1
    _sy_once
  fi
  if [ "$rc" -ne 0 ] && [ "$tl" = 1 ]; then
    grep -E '^(FAIL|❌|⛔)|Error|Traceback' "$log" | head -40 | sed 's/^/   ↳ /'
    [ -n "${GITHUB_ACTIONS:-}" ] && echo "::group::⛔ السجلّ الكامل — $key"
    cat "$log"
    [ -n "${GITHUB_ACTIONS:-}" ] && echo "::endgroup::"
  fi
  grep -q '⏭' "$log" && skip=1
  [ -n "${SY_SHARD_MANIFEST:-}" ] && printf '%s\t%s\t%s\t%s\t%s\n' "$rc" "$((SECONDS - t0))" "$skip" "$retried" "$key" >> "$SY_SHARD_MANIFEST"
  rm -f "$log"
  [ "$rc" -eq 0 ] || FAIL=1
}
if [ -n "${SY_SHARD:-}" ] && [ -z "${SY_SHARD_LIST:-}" ]; then
  SY_SHARD_KEYS="$(mktemp)"
  python3 "$S/validate-shard-plan.py" plan "$SY_SHARD" > "$SY_SHARD_KEYS" || { echo "⛔ تعذّر حساب خطة التقسيم"; exit 1; }
  echo "🧩 القسم $SY_SHARD: $(wc -l < "$SY_SHARD_KEYS") فحصاً"
fi
# 01/01/2027: صفحاتُ الاختبار فوق قاعدةٍ وهمية، لكن مقبسَ التحديث اللحظي (WebSocket) لا يمرّ بمعترض الطلبات فكان يصل القاعدةَ الحيّة
# (~34 ألف محاولةٍ مرفوضة بيومٍ واحد). على جهاز GitHub المؤقت وحده: عنوانُ القاعدة يُحلّ محلياً فلا يخرج شيء — لكل اختبارٍ حالي ولاحق.
if [ -n "${GITHUB_ACTIONS:-}" ] && [ -z "${SY_SHARD_LIST:-}" ]; then
  LIVE_DB="$(grep -oE "SUPABASE_URL = 'https://[a-z0-9]+\.supabase\.co" supabase-init.js | sed 's#.*//##')"
  [ -n "$LIVE_DB" ] && printf '127.0.0.1 %s\n::1 %s\n' "$LIVE_DB" "$LIVE_DB" | sudo -n tee -a /etc/hosts >/dev/null 2>&1
  if [ -n "$LIVE_DB" ] && [ "$(getent ahostsv4 "$LIVE_DB" | awk 'NR==1{print $1}')" = "127.0.0.1" ]; then echo "🔌 القاعدةُ الحيّة معزولةٌ عن الاختبارات"
  else echo "⛔ تعذّر عزلُ القاعدة الحيّة عن الاختبارات"; FAIL=1; fi
fi
echo "═══ SyDent — الحُرّاس الثامن والأربعون ═══"
sy 'node "$S/validate-js.js"'
sy 'python3 "$S/check-divs.py"'
sy 'bash "$S/check-cdn-order.sh"'
sy 'bash "$S/scan-secrets.sh" --all'
sy 'node "$S/check-mirrors.js" | tail -1'
sy 'bash "$S/check-offline-guard.sh"'
sy 'node "$S/check-critical-logic.js" | tail -1'
sy 'node "$S/check-xss.js"'
sy 'node "$S/check-sw-logic.js"'
sy 'node "$S/prove-offline-outbox.js" --self-test | tail -1'   # مثبت سلوكي لطبقة الأوفلاين: كاش القراءة + الطابور + مسح الكاش عند كل خروج — على الموديول الحي + طفرات
sy 'node "$S/prove-sw-instant.js" --self-test | tail -1'   # مسار الصفحات بـsw.js الحي: فتح فوري من الكاش + تحديث بالخلفية + إبلاغ التبويب · مستقبِل theme.js — طفرات
sy 'node "$S/check-catalog-parity.js"'
sy 'node "$S/check-datatest-census.js"'
sy 'node "$S/check-plan-gating.js"'
sy 'node "$S/check-scopes.js"'
sy 'node "$S/check-scopes.js" --self-test | tail -1'   # 27/12: قراءةُ اسمٍ قبل إسناده بلا تعريف (_hcBusy) كانت تمرّ — تسعُ لقطات + نزعُ التعريف من الصفحة الحقيقية يُسقطه
sy 'node "$S/check-demo-sandbox.js"'
sy 'node "$S/check-template-scope.js"'
sy 'node "$S/check-colors.js"'
sy 'node "$S/check-guides.js"'   # أدلة الأقسام: لكل قسم رئيسي دليلٌ مكتوب (guides.js)
sy 'node "$S/check-audit-coverage.js"'   # 26/12/2026: كلُّ كتابةٍ على القاعدة تُسجَّل بـ«سجل النشاطات» أو تُعلَّل · كلُّ نوعٍ باسمه وفلتره وإنكليزيّته
sy 'node "$S/check-audit-coverage.js" --self-test'   # … ويحمرّ بكل طفرة
sy 'python3 "$S/dom-smoke/audit/run.py" | tail -1'   # … وعلى الصفحات الحقيقية بمتصفحٍ حقيقي: المواعيد · الحجز · المخبر · المريض · الدخول والخروج · صفحة السجل
sy 'python3 "$S/dom-smoke/audit/run.py" --self-test | tail -1'   # … ويحمرّ بكل طفرة
sy 'node "$S/check-fusha.js"'   # C1/C2: نصوص الواجهة بالفصحى — لا كلمات عامية شائعة
# v432: مثبت DOM حيّ — ينقر مودال السن كما ينقر الطبيب (يتخطّى نفسه بلا playwright)
sy 'python3 "$S/dom-smoke/run.py" | tail -1'
sy 'node "$S/check-modal-behaviour.js" | tail -1'
sy 'python3 "$S/dom-smoke/appointments/run.py" | tail -1'
sy 'python3 "$S/dom-smoke/appt-head/run.py" | tail -1'   # v592: رأسُ بطاقة الموعد — الحالةُ لا تركب فوق الشارات/«+N» (رسمٌ حقيقي)
sy 'python3 "$S/dom-smoke/appt-head/run.py" --self-test | tail -1'   # v592: … وتحمرّ بإعادة absolute
sy 'python3 "$S/dom-smoke/i18n-reports/run.py" | tail -1'   # تقاريرُ الأطباء بالإنجليزية: النصُّ المبنيّ وقت التشغيل (بطاقات · تفاصيل · كشف حساب · دفعة · ستّ تبويبات) بالمحرّك الحقيقي — Chromium وواجهةٌ مُعترَضة بأربع حالات
sy 'python3 "$S/dom-smoke/i18n-reports/run.py" --self-test | tail -1'   # … وتحمرّ بحذف مفتاحٍ أو نمطٍ أو data-l من المحرّك
sy 'python3 "$S/dom-smoke/collnet/run.py" | tail -1'   # أساس «التحصيل (بعد المخبر)» بمتصفحٍ حقيقي فوق محاكي PostgREST بفلاتره: المقبوض − حصّة مخبر كل جلسة من ثمنها − غير المربوط بتاريخه · مخبرُ فترةٍ سابقة يُخصم من دفعة اليوم · الرصيد السابق · طبقة الدولار · كشف الحساب · CSV · إعادة التحميل · فشلُ الربط معلَن · حاسوب/هاتف × فاتح/داكن × عربي/إنجليزي
sy 'python3 "$S/dom-smoke/collnet/run.py" --self-test | tail -1'   # … ويحمرّ بتسع طفرات بالمعادلة والجلب
sy 'node "$S/prove-lab-link.js" | tail -1'   # ربطُ طلب المخبر بجلسة علاج سنّه (lab-link.js): المرشّحات · الاقتراح · القفل · لا مسحَ لربطٍ محفوظ · التوصيل بالسطحين
sy 'node "$S/prove-lab-link.js" --self-test | tail -1'   # … ويحمرّ بكل طفرة
sy 'python3 "$S/dom-smoke/lab-link/run.py" | tail -1'   # … وبمتصفحٍ حقيقي على بطاقة المريض وصفحة المخابر: الاقتراحُ والحفظ · «بلا ربط» · المقفول · الجهازُ بلا سن · الربطُ المحفوظ · حاسوب/هاتف × فاتح/داكن × عربي/إنجليزي
sy 'python3 "$S/dom-smoke/lab-link/run.py" --self-test | tail -1'   # … ويحمرّ بسبع طفرات
sy 'python3 "$S/dom-smoke/lab-unsent/run.py" | tail -1'   # v1168: الطلبُ يولد «لم تُرسل» من كل باب والطبيبُ يضغط «تم التسليم للمخبر» — الختمُ والاستحقاقُ بالنقرة، بالسطحين وبأربع هيئات
sy 'python3 "$S/dom-smoke/lab-unsent/run.py" --self-test | tail -1'   # … ويحمرّ بسبع طفرات
sy 'python3 "$S/dom-smoke/dash-unsent/run.py" | tail -1'   # v1176: الطلباتُ غير المُرسَلة ببطاقة المخابر بلوحة التحكم — مجموعةٌ فوق النشطة، ورابطٌ لصفحة المخابر على «مسودّات»
sy 'python3 "$S/dom-smoke/dash-unsent/run.py" --self-test | tail -1'   # … ويحمرّ بتسع طفرات
sy 'python3 "$S/dom-smoke/appt-unsent/run.py" | tail -1'   # v1181: طلبُ مخبرٍ مربوطٌ بموعدٍ لم يُسلَّم للمخبر — شارةُ الموعد ونافذتُه، والإكمالُ لا يقلبه «تم التركيب»
sy 'python3 "$S/dom-smoke/appt-unsent/run.py" --self-test | tail -1'   # … ويحمرّ بثماني طفرات
sy 'python3 "$S/dom-smoke/labs-view/run.py" | tail -1'   # v1189: زرّا طريقة عرض طلبات المخابر — «قائمة» (فوق بعض) و«بطاقات»، والاختيارُ محفوظ بالجهاز
sy 'python3 "$S/dom-smoke/labs-view/run.py" --self-test | tail -1'   # … ويحمرّ بتسع طفرات
sy 'python3 "$S/dom-smoke/trt-view/run.py" | tail -1'   # v1192: زرّا طريقة عرض قائمة العلاجات — «قائمة» (علاجٌ بكل سطر) و«بطاقات»، و«⋯ المزيد» منسدلةٌ بالقائمة
sy 'python3 "$S/dom-smoke/trt-view/run.py" --self-test | tail -1'   # … ويحمرّ بثلاث عشرة طفرة
sy 'python3 "$S/dom-smoke/lab-ready/run.py" | tail -1'   # M299: إبلاغُ المريض أن عمله من المخبر جاهز — السؤالُ بعد الاستلام · الرسالةُ ورابطُ البوابة أو الموعدُ القادم · الختمُ والمراسلات · المظهر
sy 'python3 "$S/dom-smoke/lab-ready/run.py" --self-test | tail -1'   # … ويحمرّ بكل طفرة
sy 'python3 "$S/dom-smoke/patients/run.py" | tail -1'
sy 'python3 "$S/dom-smoke/patient-profile/run.py" | tail -1'
sy 'python3 "$S/dom-smoke/pages/run.py" | tail -1'
sy 'node "$S/check-row-actions.js"'
# v485: الإثباتُ العكسي للطقم بالبوابة — كان يُشغَّل يدوياً فتقادمت مراسيه منذ v482 بصمت
sy 'node "$S/check-row-actions.js" --self-test > /tmp/sy-ra-self.log 2>&1 && tail -1 /tmp/sy-ra-self.log || { cat /tmp/sy-ra-self.log; false; }'
sy 'node "$S/check-sydt.js"'
sy 'node "$S/prove-removal-sessions/clear.js"'   # v488: جلساتُ ما تزيله أزرار المخطط (#664/#665)
sy 'node "$S/prove-removal-sessions/paths.js"'
# v576: jsdom أداةُ بناءٍ صرفة كـacorn؛ تُثبَّت هنا --no-save لأن رمزَ الدفع بلا نطاق workflow (لا يمسّ ci-guards.yml) — وعند التعذّر يتخطّى المثبتُ نفسه بوضوح
[ -n "${SY_SHARD_LIST:-}" ] || node -e "require('jsdom')" 2>/dev/null || npm install jsdom acorn --no-save --no-audit --no-fund --silent >/dev/null 2>&1 || true   # v600: acorn معه — تثبيتُ --no-save يقلّم ما ثُبّت قبله بـ--no-save (أسقط acorn بـCI فسقط مثبتُ خيارات الخطة)
sy 'node "$S/prove-chart-conditions.js" | tail -1'   # v576: التماسُ المفتوح بخطّين على سنّين · الكسرُ إطباقياً بالراية · سهمُ الانطمار ذرويّ — jsdom على عُدّة dom-smoke + ٤ طفرات تعضّ (يتخطّى بلا jsdom)
sy 'node "$S/prove-chart-status.js" | tail -1'   # v595: الحالةُ تُرسم على الإجراء نفسه (منجز صلب · مخطط تهشير · موجود أفتح · محوَّل منقّط) بلا تعتيم السن — 20 توكيداً + 9 طفرات تعضّ
sy 'node "$S/prove-chart-dx.js" | tail -1'   # v606 (M179): التشخيصُ يبقى تحت العلاج — رمزٌ فوق المخطّط · «التشخيص/عولج» · «سبب العلاج» · الإزالةُ تعيد الحالة · المركّبُ يحمل حروفه — مساراتُ المودال والإزالة والفحص الحقيقية + ١٤ طفرة
sy 'node "$S/prove-root-posts.js" --self-test | tail -1'   # v831 (M233): وتد الجذر (فايبر · برغي) — صفٌّ مستقل على P لا يدوس القناة · الرسمُ بشكله وحالته · الحفظ/الدفعة/الفحص/المخبر · الإزالةُ وحدها · الحمايةُ والبلاطتان · الهجرة · الإنجليزية — بطفراته
sy 'python3 "$S/dom-smoke/posts/run.py" | tail -1'   # v831: … وعلى الصفحات الحقيقية بمتصفحٍ حقيقي: نقرُ الجذر · الحفظ · زرُّ الإزالة والحواران · الفحص والدفعة · حاسوب/هاتف × فاتح/داكن × عربي/إنجليزي · صفحة العلاجات
sy 'python3 "$S/dom-smoke/posts/run.py" --self-test | tail -1'   # … ويحمرّ بكل طفرة
sy 'node "$S/prove-root-pulp.js" --self-test | tail -1'   # v833: حجرةُ اللب مع علاج الجذور — كلُّ الجذور ⇒ الحجرة + القنوات شكلاً واحداً · جزءٌ منها ⇒ قناةٌ وحدها · صاحبُ الحجرة · الهندسة · الحالةُ بالشكل · الطبقات — بطفراته
sy 'node "$S/prove-pulpotomy.js" --self-test | tail -1'   # v837 (M235): «بتر لب» يُرسم حجرةَ اللب وحدها بدل الحلقة · الحالةُ بالشكل · الاستئصالُ الكامل يغلب · التلميح · الإطباقي · صفحةُ العلاجات · الهجرة · الإنجليزية — بطفراته
sy 'node "$S/prove-veneer.js" --self-test | tail -1'   # M287 (21/12/2026): الفينير مباشر · غير مباشر — سطحُه VENEER بجانب الأسطح · الوجهُ كلُّه دهليزياً وشريطٌ إطباقياً بالحالة · الأماميةُ والضواحك وحدها · المنجزُ يمحو الوجه ويحمل حالاته · الإزالةُ تعيدها · صفحةُ العلاجات · الإنجليزية — ويحمرّ بكل طفرة
sy 'bash "$S/veneer-db/run.sh" | tail -1'   # M287 على Postgres حقيقي: الوسمُ على سطح التاج وحده · VENEER على المخطط والجلسة وكلُّ رمزٍ قديم باقٍ · الكتالوج 50
sy 'node "$S/prove-furcation.js" --self-test | tail -1'   # M314 (2/1/2027): تشخيص «إصابة مفترق الجذور» I · II · III — للأسنان متعدّدة الجذور · خانتُه FURC بجانب اللبّي والحول ذروي · رمزٌ عند المفترق دهليزياً · بلا أي سطرٍ مالي · المقترحات والربط · الهجرة · الإنجليزية
sy 'bash "$S/veneer-db/run.sh" --self-test'   # … ويحمرّ بكل طفرةٍ بالهجرة
sy 'bash "$S/fixed-svc-db/run.sh" | tail -1'   # M291 على Postgres حقيقي: خدمةٌ على سنٍّ واحد أو جسرٍ كامل · «الصاق جسر» ← «إعادة إلصاق» بالاسم الافتراضي وحده · الكتالوج
sy 'bash "$S/fixed-svc-db/run.sh" --self-test'   # … ويحمرّ بكل طفرةٍ بالهجرة
sy 'python3 "$S/dom-smoke/veneer/run.py" | tail -1'   # M287: … وعلى الصفحات الحقيقية بمتصفحٍ حقيقي: نقرُ الدهليزي · الحفظُ والمحو والحمل · الإزالةُ والحوار · حاسوب/هاتف × فاتح/داكن × عربي/إنجليزي · صفحة العلاجات
sy 'python3 "$S/dom-smoke/veneer/run.py" --self-test | tail -1'   # … ويحمرّ بكل طفرة
sy 'node "$S/prove-inlay-onlay.js" --self-test | tail -1'   # M289 (21/12/2026): Inlay و Onlay — للضواحك والأرحاء الدائمة · حدبةُ الـOnlay الوظيفية تُضاف ولا تُنزع آخرُها · إطارُ المخبر والمنجزُ صلب · الحدبةُ بعرض السن بالمنظرين · البلاطتان والكتالوج
sy 'bash "$S/inlay-onlay-db/run.sh" | tail -1'   # M289 على Postgres حقيقي: الوسومُ الثلاثة على سطح التاج وحده · الكتالوج 52 · فينيرُ العيادة القائم يبقى صالحاً
sy 'bash "$S/inlay-onlay-db/run.sh" --self-test'   # … ويحمرّ بكل طفرةٍ بالهجرة
sy 'python3 "$S/dom-smoke/inlay-onlay/run.py" | tail -1'   # M289: … وعلى الصفحات الحقيقية بمتصفحٍ حقيقي: إطارُ المخبر وحدبةُ الـOnlay · النافذةُ والشرائح والحفظ · البلاطتان
sy 'python3 "$S/dom-smoke/inlay-onlay/run.py" --self-test | tail -1'   # … ويحمرّ بكل طفرة
sy 'node "$S/prove-tx-effect.js" --self-test | tail -1'   # ج1 (11/12/2026): «الأثر على المخطط» — اقتراحُ «يطبَّق على» من اسم العلاج (الكتالوجُ بلا مخالفة · الأخصُّ أولاً · الاسمُ يغلب التصنيف)
sy 'python3 "$S/dom-smoke/tx-effect/run.py" | tail -1'   # … وعلى صفحة العلاجات الحقيقية: الشريط · النافذة · القفل · الحفظ · القراءة · حاسوب/هاتف × فاتح/داكن × عربي/إنجليزي
sy 'python3 "$S/dom-smoke/tx-effect/run.py" --self-test | tail -1'   # … ويحمرّ بكل طفرة
sy 'python3 "$S/dom-smoke/bridge-svc/run.py" | tail -1'   # M266 (13/12/2026): «خدمات الجسر» — جلسةُ فكٍّ مربوطة بأسنان جسرٍ قائم، صفرُ كتابةٍ على المخطط: الزرُّ والقائمة · الحفظ · الإنجاز والحذف · البلاطة والاقتراح
sy 'python3 "$S/dom-smoke/bridge-svc/run.py" --self-test | tail -1'   # … ويحمرّ بكل طفرة
sy 'python3 "$S/dom-smoke/dent-fixed/run.py" | tail -1'   # 27/12/2026: جسرٌ أو زرعة فوق جهازٍ متحرك قائم — السنُّ يخرج من الجهاز (حفظٌ · دفعة · إنجازٌ بالبطاقة والمواعيد)
sy 'python3 "$S/dom-smoke/dent-over-implants/run.py" | tail -1'   # ج4 (28/12/2026): جزئيٌّ فوق زرعاتٍ منجزة — تُعرض وتدخل بنقرة، وصفُّ الزرعة لا يُمسّ (بلاغ المالك «ما حط التيجان»)
sy 'python3 "$S/dom-smoke/dent-over-implants/run.py" --self-test | tail -1'   # … ويحمرّ بكل طفرة
sy 'python3 "$S/dom-smoke/dent-fixed/run.py" --self-test | tail -1'   # … ويحمرّ بكل طفرة
sy 'python3 "$S/dom-smoke/implant-bridge/run.py" | tail -1'   # ج2 (27/12/2026): الزرعةُ دعامةُ جسر — صفُّ الزرعة لا يُمسّ، والمثبِّتُ صفٌّ بسطح BRIDGE (زرعتان · زرعة وسن · مخطّطة · تاجٌ مفرد · دفعة · مواعيد · عربي/إنجليزي)
sy 'python3 "$S/dom-smoke/implant-bridge/run.py" --self-test | tail -1'   # … ويحمرّ بكل طفرة
sy 'python3 "$S/dom-smoke/implant-svc/run.py" | tail -1'   # M281 (19/12/2026): «خدمات موقع الزرع» — جلسةُ فكٍّ مربوطة بسنٍّ مزروع أو مفقود، صفرُ كتابةٍ على المخطط: الزرُّ والقائمة · نوعُ الطعم والغشاء · التاجُ على الزرعة · الحفظ · الإنجاز والحذف · البلاطة والاقتراح
sy 'python3 "$S/dom-smoke/implant-svc/run.py" --self-test flow looks treat appt draw guard portal window removal labels file | tail -1'   # … ويحمرّ بكل طفرة (سيناريوهات ج1 وج2)
sy 'python3 "$S/dom-smoke/implant-svc/run.py" --self-test j4b | tail -1'   # … وطفراتُ ج4-ب (بطاقةُ الزرعة للمريض) بسطرها
sy 'python3 "$S/dom-smoke/implant-svc/run.py" --self-test j4c | tail -1'   # … وطفراتُ ج4-ج (Lot الزرعة من المخزون) بسطرها
sy 'node "$S/prove-implant-lot.js" --self-test | tail -1'   # ج4-ج (20/12/2026): «Lot الزرعة من المخزون» (implant-lot.js) — قرارُ plan() (خدمةُ الموقع · سجلٌّ مفتوح · سجلٌّ جديد · لا تخمين · لا مساسَ بالمكتوب) · الكتاباتُ المقيّدة · التوصيلُ بنافذتي الخصم والمنتقيين · الإنجليزية — ويحمرّ بكل طفرة
sy 'python3 "$S/dom-smoke/implant-svc/run.py" --self-test j4d | tail -1'   # … وطفراتُ ج4-د (تبويبُ الزرعات بالتقارير) بسطرها
sy 'python3 "$S/dom-smoke/implant-svc/run.py" --self-test fuask | tail -1'   # … وطفراتُ سؤال الزيارة القادمة (21/12: لا يُسأل مع زيارةٍ مخطّطة على الموقع) بسطرها
sy 'node "$S/prove-staff-ledger.js" --self-test | tail -1'   # M295 (23/12/2026): رصيدُ راتب الموظف (staff-ledger.js) — حالةُ المالك · المقدَّمُ والباقي القديم لا يضيعان · رفعُ الراتب · الغياب · الخصم · 400 حساب عشوائي ضد عدٍّ يوميّ مستقل
sy 'bash "$S/staff-salary-db/run.sh" | tail -1'   # M295 على Postgres حقيقي: بدايةُ الراتب وسجلُّه بالمشغّل · عقدُ الخصومات وعزلُها
sy 'bash "$S/staff-salary-db/run.sh" --self-test | tail -1'   # … ويحمرّ بكل طفرةٍ بالهجرة
sy 'node "$S/prove-rpt-implants.js" --self-test | tail -1'   # ج4-د (20/12/2026): تبويبُ «🔩 الزرعات» (rpt-implants.js) — زرعاتُ الفترة · الفشلُ المبكر/المتأخر · النسبةُ من 5 · النظامُ والطبيب · النطاق · بحثُ Lot · المهرَّب · Excel · التوصيل — ويحمرّ بكل طفرة
sy 'python3 "$S/dom-smoke/implant-svc/run.py" --self-test j4a | tail -1'   # … وطفراتُ ج4-أ (M285: سجلُّ الزرعة الموسّع ولوتُ الخدمة) بسطرها
sy 'bash "$S/implant-svc-db/run285.sh" | tail -1'   # M285 (ج4-أ · 20/12/2026) على Postgres حقيقي: العزم (0–150] · ISQ 1–100 بحقليه · نوعُ العظم والتوقيت والمراحل قوائمُ مغلقة · لوتُ الخدمة على جلسة الموقع أو «حفاظ السنخ» وحدهما (≤ 60) · لا مساسَ بصفٍّ قائم
sy 'bash "$S/implant-svc-db/run285.sh" --self-test | tail -1'   # … ويحمرّ بكل طفرةٍ بالهجرة
sy 'bash "$S/discount-bearer-db/run.sh" | tail -1'   # M286 (20/12/2026) + M288 (21/12/2026: سعرُ الجلسة/حالتُها/عملتُها مع خصمٍ مربوط) على Postgres حقيقي: مين بيتحمّل الخصم (على العيادة · مشترك · على الطبيب) · الربطُ بجلسةٍ منجزةٍ للمريض نفسه وبعملتها وبحدود سعرها · الطبيبُ من الجلسة لا من العميل · تغييرُ طبيب الجلسة ينقل خصوماتها · لا مساسَ بصفٍّ قائم
sy 'bash "$S/discount-bearer-db/run.sh" --self-test | tail -1'   # … ويحمرّ بكل طفرةٍ بالهجرة
sy 'node "$S/prove-discount-bearer.js" | tail -1'   # M286 ج1: الجلساتُ المؤهّلة للخصم ومَن يُسأل عنه وما ينقص من حصته (صرفة) · أسلاكُ المودال والبطاقة وصفحة الموظفين · النصوصُ المبنية بالمحرّك الإنجليزي
sy 'node "$S/prove-discount-bearer.js" --self-test | tail -1'   # … ويحمرّ بكل طفرة
sy 'node "$S/prove-discount-share.js" | tail -1'   # M286 ج2: SyDentDiscounts · التوزيعُ (FIFO) بصفحاته الثلاث بسعر الجلسة بعد خصوماتها · computePayout بالأسس الأربعة × مَن يتحمّل × نسبة تاريخ الجلسة · computeSuggestion · الأسلاك
sy 'node "$S/prove-discount-share.js" --self-test | tail -1'   # … ويحمرّ بكل طفرة
sy 'node "$S/prove-doctor-share.js" --self-test | tail -1'   # 24/12/2026: حصّةُ الطبيب على الأسس الأربعة — التقاريرُ وصفحةُ الرواتب رقمٌ واحد · أسابيعٌ تتصل بلا زيادةٍ ولا ضياع · الاسترداد · السلفة · المخططة
sy 'python3 "$S/dom-smoke/doctor-share/run.py" | tail -1'   # … وعلى الصفحتين الحقيقيتين بمتصفحٍ حقيقي: دفترُ شهرٍ كامل بالأسس الأربعة · الانتقالُ والحفظ · هاتف/حاسوب
sy 'python3 "$S/dom-smoke/doctor-share/run.py" --self-test | tail -1'   # … ويحمرّ بكل طفرة
sy 'python3 "$S/dom-smoke/implant-svc/run.py" --self-test j3 | tail -1'   # … وطفراتُ ج3 (M283) بسطرها: الفحصُ قُسم قسمين ليتوزّع على جهازين (146 طفرة بسطرٍ واحد كانت تُطيل قسماً كاملاً)
sy 'bash "$S/implant-svc-db/run.sh" | tail -1'   # M281 على Postgres حقيقي: قيودُ الوسمين (النوع · فكُّ السن · لا مع جسرٍ أو جهاز · النوعُ بلا موقع) والكتالوجُ الذي يأخذه حسابٌ جديد (47 · الخدماتُ الست)
sy 'bash "$S/implant-svc-db/run.sh" --self-test | tail -1'   # … ويحمرّ بكل طفرةٍ بالهجرة
sy 'node "$S/prove-implant-notes.js" --self-test | tail -1'   # M282 (19/12/2026): ملاحظاتُ الزرع — portal_info = M270 حرفياً + مفتاح «site» · قيدُ نوع الطعم على جلسة سنِّ «حفاظ السنخ» · تاجُ الزرعة من جلسته (crownOf · implantCrownView) · حمايةُ خدمات الموقع من الحذف — 25 توكيداً · 31 طفرة
sy 'bash "$S/implant-svc-db/run282.sh" | tail -1'   # M282 على Postgres حقيقي: نوعُ الطعم على جلسة سنِّ socket-graft وحدها (أربعةُ أنواع · حارسُ NULL) وشكلُ دالة البوابة وصلاحياتُها
sy 'bash "$S/implant-svc-db/run282.sh" --self-test | tail -1'   # … ويحمرّ بكل طفرةٍ بالهجرة
sy 'bash "$S/implant-svc-db/run283.sh" | tail -1'   # M283 (ج3 · 20/12/2026) على Postgres حقيقي: وسمُ «abutment» وأنواعُ الدعامة الخمسة على جلسة الموقع وحدها · أعمدةُ إزالة الزرعة وقيدُها (السببُ من القائمة · لا سببَ بلا تاريخ) · الكتالوجُ 48
sy 'bash "$S/implant-svc-db/run283.sh" --self-test | tail -1'   # … ويحمرّ بكل طفرةٍ بالهجرة
sy 'node "$S/prove-rx-form.js" --self-test | tail -1'   # M296 (24/12/2026): الروشتة — كلُّ رقمٍ بعنوانه ووحدته بالواتساب والنسخ والطباعة والبوابة (مرآة) · القديمُ بلا تخمين · الجمعُ والتنبيه · portal_info = M284 حرفياً + form/qty
sy 'bash "$S/rx-form-db/run.sh" --self-test | tail -1'   # M296 على Postgres حقيقي: الشكلُ قائمةٌ مغلقة · الكمية 0–1000 · القديمُ يبقى · بنودُ البوابة تحمل المفتاحين — بطفراته
sy 'python3 "$S/dom-smoke/rx-form/run.py" | tail -1'   # M296 بمتصفحٍ حقيقي: الخانات · التنبيه · الحفظ · القالب القديم · الرسالة · الطباعة · الموبايل · الإنجليزية
sy 'python3 "$S/dom-smoke/rx-form/run.py" --self-test | tail -1'   # … ويحمرّ بكل طفرة
sy 'node "$S/prove-msg-balance.js" --self-test | tail -1'   # 24/12/2026: رصيدُ المريض بالرسائل ({balance_due}) · رمزٌ مخترَع يُعاد صياغته بالخادم ويوقف الإرسال بالنافذتين
sy 'python3 "$S/dom-smoke/msg-balance/run.py" | tail -1'   # … بمتصفحٍ حقيقي على بطاقة المريض وصفحة المرضى
sy 'python3 "$S/dom-smoke/msg-balance/run.py" --self-test | tail -1'   # … ويحمرّ بكل طفرة
sy 'node "$S/prove-portal-doctor-title.js" --self-test | tail -1'   # M284 (20/12/2026): «د.» قبل اسم طبيب الأسنان ببوابة المريض — portal_info = M282 حرفياً إلا الاسمَ بمواضعه الأربعة · _doc_title مغلقة · bootstrap · الاسمُ مهرَّب — بطفراته
sy 'bash "$S/portal-doctor-title/run.sh" | tail -1'   # M284 على Postgres حقيقي: قاعدةُ اللقب (د. · د · دكتور/ة · أ.د. · «دانا» ليست لقباً · التجميل والمساعدة بلا لقب · المسافات) وشكلُ دالة البوابة وصلاحياتُها
sy 'bash "$S/portal-doctor-title/run.sh" --self-test | tail -1'   # … ويحمرّ بكل طفرةٍ بالهجرة
sy 'node "$S/prove-implant-file.js" --self-test | tail -1'   # ج2 (20/12/2026): «ملف الزرع» — ما يدخل ملفَّ الموقع · المرحلة · المحطّات · المدّة والتالي · مواقعُ قيد التحضير · العرضُ التاريخي · التوصيل (53 طفرة)؛ والصفحةُ الحقيقية بسيناريو file بمثبت خدمات موقع الزرع
sy 'node "$S/prove-canals.js" --self-test | tail -1'   # M279 (18/12/2026): أطوالُ الأقنية — الأقنيةُ الافتراضية لكل سن (= rootsCount) · الإضافةُ وانقسامُ القناة الوحيدة · الأسماءُ بالفك · قراءةُ الطول · مرآةُ _canals_ok وشرطِ الحذف · التوصيلُ والهجرة — بطفراته
sy 'python3 "$S/dom-smoke/canals/run.py" | tail -1'   # … وعلى بطاقة المريض الحقيقية: السطرُ تحت المعالجة اللبية وحدها · النافذةُ والاقتراحاتُ والقناةُ الإضافية · الحفظُ الذرّي وفحصُ التغيّر · الحذف · القراءة · بلا اتصال · حاسوب/هاتف × فاتح/داكن × عربي/إنجليزي
sy 'python3 "$S/dom-smoke/canals/run.py" --self-test | tail -1'   # … ويحمرّ بكل طفرة
sy 'node "$S/prove-portal-bridge.js" --self-test | tail -1'   # M270 (15/12/2026): بوابةُ المريض — خدمةُ الجسر بأسنان الجسر (portal_info = M239 حرفياً إلا مفتاح bridge)
sy 'node "$S/prove-appt-surface-names.js" --self-test | tail -1'   # v838: المواعيد ولوحة التحكم وبطاقة المريض تسمّي موضعَ الجلسة (كل الجذور · إنسي·إطباقي·وحشي · التاج كامل) لا رمزَه (R1R2 · MOD · CROWN_FULL) — مرآةُ أسماء المخطط على كل سنٍّ ورمز · الإنجليزية كاملة
sy 'python3 "$S/dom-smoke/appt-surface/run.py" | tail -1'   # v838: … على الصفحات الحقيقية: نافذةُ الموعد · نافذةُ الإكمال · سؤالُ «خرج» · بطاقةُ المريض — حاسوب/هاتف × فاتح/داكن × عربي/إنجليزي
sy 'python3 "$S/dom-smoke/appt-surface/run.py" --self-test | tail -1'   # … ويحمرّ بكل طفرة
sy 'node "$S/prove-supernumerary.js" --self-test | tail -1'   # ج1 (M226): السنُّ الزائد كسنٍّ مستقل — الرمزُ (مضيف×10+موضع · الخطُّ الناصف · فراغٌ واحد = رمزٌ واحد) · شكلُ المضيف أصغر · الرسمُ بين السنّين وبممرّ المضيف · خريطةُ SN · نافذتُه وإضافتُه وإزالتُه · M226 · الإنكليزية — بطفراته
sy 'node "$S/prove-plan-options/run.js" | tail -1'   # v600: خياراتُ الخطة على الكود الحقيقي (527 توكيداً · v840 run7: حروفُ البدائل فريدةٌ على أسنان الوحدة · v842 run8: حروفٌ تلقائية على السن الواحد · ج1 run9 (M237): مجموعاتُ البدائل + مراجعتها · ج2: بطاقاتٌ ومستندٌ لكل مجموعة) — منها run6: بدائلُ السن نفسه بأي ترتيب (قلعٌ مخطّط = سنٌّ قائم · زرعةٌ على قلعٍ مخطّط جلسةُ خطة · جسرٌ بديل للزرعة)
sy 'python3 "$S/prove-plan-options/mutants.py" | tail -1'   # v600: … وعشرُ طفراتٍ تعضّ (#637)
sy 'node "$S/prove-plan-cards.js" --self-test | tail -1'   # v597: خياراتُ الخطة بطاقاتٌ مسمّاة بمحتواها + ضابطُ الصفّ (المرحلة · البديل) — 23 توكيداً + 10 طفرات تعضّ
sy 'node "$S/prove-plan-j3.js" --self-test | tail -1'   # ج3 (M239 · M240): البوابةُ تعرض المعتمدَ ثم بدائلَ كل مشكلة (⭐ الموصى به · إجماليُّ كل خيار · من–إلى) · الموافقاتُ تنتظر مجموعتَها وحدها · «خيار أ/ب» بمودال الإكمال — عقدُ الهجرتين حرفياً + طفرات
sy 'node "$S/prove-extraction-wipe.js" --self-test | tail -1'   # v608: القلعُ المنجز يُنهي السن — محوُ أسطحه وحالاته، حملُها dx على صفّ القلع، وعودتُها بإلغاء القلع (jsdom · 14 توكيداً · 5 طفرات)
sy 'node "$S/prove-condition-conflicts.js" --self-test | tail -1'   # v609: الحالاتُ مقابل العلاجات على مسار الحفظ الحقيقي — التاجُ الكامل/مثبِّتُ الجسر يمحو أسطح التاج ويحمل حالاتها، الزرعة تحمل حالات السن، إزالة التاج تعيد الحالة، v610: حالةٌ على سطحٍ معالج = «ملاحظة على العلاج» (dx «!») بالوضعين العادي والفحص · v612: مظهرُ الحالة بمودال السن (jsdom · 34 توكيداً · 9 طفرات)
sy 'node "$S/prove-denture.js" --self-test | tail -1'   # M202: التعويضات المتحركة (ج1) — جلسةُ فكٍّ + صفوفُ وحدةٍ بمعرّفها · المنتقي (كامل/جزئي) · تعليمُ المفقود · التراجعُ عند فشل الرسم · الرسمُ بالمنظرين والحالةُ بالشكل · الإزالة والإنجاز والحذف · حرّاسُ القلع/الزرعة/الفحص/الدفعة · مخططٌ بلا جهاز لا يتغيّر فيه بايت (jsdom · 165 توكيداً · 160 طفرة) · ج1-ب: المدخلُ من نافذة السن على فكّه · «فك أدرد» · فئةُ «تعويضات متحركة» (M203) · v711: لا جهازَ على سنٍّ قائم (نقرةُ الفحص · حذفُ جلسة القلع · «سليم») · «تراجع» يعيد الجهاز و«فك أدرد» كاملَين · ج2-أ (v717): التعايش — الجهازُ بديلٌ عن زرعةٍ/دميةِ جسرٍ مخطّطة بنقرةٍ صريحة · الكاملُ فوق زرعاتٍ منجزة · زرعةٌ وجسرٌ على سنٍّ يعوّضه جهاز · القاعدةُ وحدها فوق دمية الجسر · إزالةُ الزرعة (زرُّها · حذفُ جلستها · إلغاءُ ختمها) تعيد السن مفقوداً · v719: الجهازُ يركب على الزرعة — تاجُها يُخفى وسنُّ الجهاز فوق برغيها بالمنظرين · ج2-ب (v720 · M204): جهازٌ فوق جهاز = جلسةٌ معلّقة بأسنانها (بديل/تبديل) · وسمُ أ/ب مقابل جهازٍ/زرعةٍ/جسرٍ مخطّط · المعلّقُ يأخذ الرسم عند خلوّ أسنانه أو إنجازه · مرآةُ المواعيد · v721: الزرعةُ المخطّطة تحت الجهاز تُسأل «يركب عليها/بديل عنها» (لا وسمَ تلقائي) · فشلُ التبديل يعيد رسمَ القديم · اسمُ العلاج مهرَّب بالملاحظة · v722: الواجهة الإنجليزية — كلُّ نصٍّ يبنيه الكود للجهاز (عُقد نصّ · سمات · رسائل · حوارات) يمرّ بالمحرّك الحقيقي فلا يبقى حرفٌ عربي خارج اسم العلاج ولا يضيع رقم · قيمةٌ خارج الجداول المغلقة تبقى عربيةً كاملة · شريحةُ الشريط تلتفّ على الهاتف · ج2-ج (v723 · M205): الجهازُ الفوري — سنٌّ قلعُه مخطّط يقبل جهازاً مخطّطاً فقط · القاعدةُ وحدها حتى إنجاز القلع ثم سنُّ الجهاز · وسمُ «فوري» · تنبيهُ الإنجاز · حذفُ القلع المخطّط تحته مرفوض · موضعُ جلسة الجهاز بأسنانه بالقوائم (sessWhere) · سطرُ الأجهزة بطباعة المخطط · v724: سؤالُ الزرعة المخطّطة غير المرسومة تحت الجهاز الفوري · الخطوةُ الثانية للفوري على «مخطّط» · نصُّ الإزالة لا يسمّي القائمَ مفقوداً
sy 'node "$S/prove-denture-svc.js" --self-test | tail -1'   # ج4-أ (M208): خدماتُ ما بعد تسليم الجهاز — جلسةُ فكٍّ مربوطة بجهازها · «إضافة سن» ترسم بمعرّف الوحدة (منجزةً أو عند الإنجاز، هنا وبصفحة المواعيد) · الحذفُ يعيد الرسم · لا كتابةَ لـunit_teeth · الواجهة الإنجليزية
sy 'node "$S/prove-followup.js" --self-test | tail -1'   # M210 (ج1): جلساتُ المتابعة — صفٌّ مربوط بأساسيته بلا مال وبلا موضع (شكلٌ تفرضه القاعدة) · الحارسان والدالتان الذرّيتان · الجدولُ يرتّبها تحت أساسيتها بشارة «قيد الإنجاز/اكتمل» · النافذتان والحفظ والإغلاق والحذف · محرّكُ المخطط وكشفُ الحساب والتقاريرُ وكشفُ اليوم لا تراها · الواجهة الإنجليزية (jsdom)
sy 'node "$S/prove-followup-e2e.js" --self-test | tail -1'   # M211 (ج2-أ): «يحتاج جلسات متابعة» على مسار حفظ نافذة السن الحقيقي (عُدّة dom-smoke) — يُعلَّم المنجزُ وحده، والمفتاحُ يتبع العلاج، وفشلُ القاعدة لا يمسّ الجلسة
sy 'node "$S/prove-ortho.js" --self-test | tail -1'   # M245 (ج1) · ج6 (المخططُ الرئيسي: الملفُّ يحكم الجهاز · السلكُ حتى آخر حاصرة · طبقةُ المطاط) · ج7 M253 (الزيارةُ الجديدة فارغة · المطاط بلا تغيير/تغيير/إيقاف) · ج8 M254 (رسمُ الزيارة جلسةٌ بنافذتها · الأقساط · صفرُ كتابةٍ مالية من الملف) · M250 (ج5: الخطةُ والجراحةُ مرآةُ قيود الهجرة · الطباعةُ مهرَّبة ومتزامنة) · M249 (ج4: صورُ المراحل وأزواجُ المقارنة · الرفعُ بـSyDentFiles) · M248 (ج3: حاصرةٌ لكل سن ونهايتا المطاط · المخططُ بلا ملفٍّ كما كان) · M247 (ج2: الزيارات — السلكُ الحالي والمسار · قراءةُ النموذج ≡ قيود الهجرة · لا كتابةَ بجلسة): ملفُّ التقويم — السلكُ يتبع حالةَ الملف (بلا ملفٍّ كما كان) · رقعةُ الحالة ≡ قيود الهجرة · مدى القياسات مرآتُها · الاقتراحُ من جلسة التقويم · لا كتابةَ بجدولٍ مالي · RLS وملكيةُ المريض · التوصيل (تحميل · لحظي · نسخة احتياطية · سجل · قراءة · إنجليزية) — وطفراتٌ تعضّ
sy 'python3 "$S/dom-smoke/ortho/run.py" | tail -1'   # M245: … وعلى الصفحة الحقيقية بمتصفحٍ حقيقي: فتحُ الملف من الجلسة · التشخيص · التثبيتُ يُخفي السلك · الحذف · وضعُ القراءة · البطاقةُ التجريبية · حاسوب/هاتف × فاتح/داكن × عربي/إنجليزي
sy 'python3 "$S/dom-smoke/ortho/run.py" --self-test flow visits blank fee elarch appliance photos plan chart reload guard looks looks-en looks-phone orthdoc | tail -1'   # … ويحمرّ بكل طفرة — ثلاثةُ أسطرٍ على ثلاثة أجهزة (31/12/2026: 258 طفرة بسطرٍ واحد تُطيل قسماً كاملاً؛ prove-ortho يتحقّق أن كلَّ وسمٍ بسطرٍ واحد بالضبط)
sy 'python3 "$S/dom-smoke/ortho/run.py" --self-test removable missing | tail -1'   # … طفراتُ ج0–ج1: الأسنانُ المفقودة · الجهازُ المتحرك
sy 'python3 "$S/dom-smoke/ortho/run.py" --self-test other | tail -1'   # … طفراتُ ج2: باقي الأجهزة (سطرٌ وحده منذ 2/1/2027: السطرُ المشترك قيس 771 ث — أثقلُ فحصٍ بالبوابة)
sy 'python3 "$S/dom-smoke/ortho/run.py" --self-test quick | tail -1'   # … طفراتُ ج3: الزيارةُ السريعة من تبويب الجهاز
sy 'python3 "$S/dom-smoke/ortho/run.py" --self-test arch | tail -1'   # … طفراتُ ج4 (M310): جهازٌ مختلف لكل فك
sy 'python3 "$S/dom-smoke/ortho/run.py" --self-test primary | tail -1'   # … طفراتُ ج5 (M312): مكوّناتُ الجهاز على سنٍّ لبني
sy 'node "$S/prove-ceph.js" --self-test | tail -1'   # M251 (ج1): تحليلُ السيفالومتريك — رموزُ النقاط ≡ _ceph_points_ok · المنقّي ≡ قيدُ القاعدة · النقطةُ التالية · كلُّ كتابةٍ محروسة (canEdit + locked) ومقيّدةٌ بالمالك · لا جدولَ مالياً · تحريكُ نقطةٍ يسحب الاعتماد (الصفحة والقاعدة) · زرُّ العارض على السيفالومترية وحدها · النسخ الاحتياطي · الإنجليزية
sy 'node "$S/prove-ceph-ai.js" --self-test | tail -1'   # م2 (ج4): «✨ اقتراح النقاط» — هندسةُ المتصفح ≡ هندسةُ التدريب (بايثون) رقماً برقم · فكُّ الخرائط والثقة · لا اقتراحَ فوق نقطةٍ موضوعة · البوابةُ بوابةُ المساعد الذكي · الاقتراحُ لا يُحفظ حتى يُثبَّت · CSP لـ WebAssembly وحدها · مكتبةُ التشغيل والنموذجُ بالبصمة · الإنجليزية
sy 'node "$S/prove-specialty.js" --self-test | tail -1'   # اختصاصُ الطبيب قائمةً يُختار منها (نصُّ القديم يبقى «أخرى…») · زيارةُ التقويم تقترح طبيبَ التقويم حين لا زيارةَ قبلها
sy 'python3 "$S/dom-smoke/ceph/run.py" | tail -1'   # M251: … وعلى الصفحة الحقيقية بمتصفحٍ حقيقي: الوضعُ بالنقر والسحبُ والتراجعُ والمعايرةُ والحفظُ التلقائي والاعتمادُ والحذف · القراءةُ والتاريخيُّ والجدولُ الغائب والقراءةُ الفاشلة · حاسوب/هاتف × فاتح/داكن × عربي/إنجليزي
sy 'python3 "$S/dom-smoke/ceph/run.py" --self-test | tail -1'   # … ويحمرّ بكل طفرة
sy 'python3 "$S/dom-smoke/ceph/ai_csp.py" --self-test | tail -1'   # م2 (ج4): النموذجُ يعمل بمتصفحٍ حقيقي تحت ترويسة CSP المنشورة نفسِها (من رابط ومن عنصر صورة blob:) · fetch لـblob: ممنوعٌ فعلاً · بلا wasm-unsafe-eval يحمرّ
sy 'node "$S/prove-appt-followup.js" --self-test | tail -1'   # ج2-ب-2: زيارةٌ انتهت بلا علاجٍ مربوط ⇒ «هل كانت متابعةً لعلاجٍ قيد الإنجاز؟» — appt-followup.js وSyDialog.choose الحيّان (jsdom)
sy 'bash "$S/followup-group-db/run.sh" | tail -1'   # M290 (21/12/2026): زيارةٌ واحدة لعدّة علاجات على Postgres حقيقي — متابعةٌ لكلٍّ بالقواعد نفسها · كلُّها أو لا شيء · مريضٌ واحد · ١–٣٢ · بلا مال
sy 'bash "$S/followup-group-db/run.sh" --self-test'   # … ويحمرّ بكل طفرةٍ بالدالّتين
sy 'bash "$S/followup-steps-db/run.sh" | tail -1'   # M292 (22/12/2026): قوائمُ خطوات المتابعة تعدّلها العيادة — الحفظُ الذرّي والشكلُ المغلق على Postgres حقيقي
sy 'bash "$S/followup-steps-db/run.sh" --self-test'   # … ويحمرّ بكل طفرةٍ بالهجرة
sy 'bash "$S/followup-edit-db/run.sh" | tail -1'   # M293 (22/12/2026): تعديلُ زيارة متابعةٍ مسجَّلة على Postgres حقيقي
sy 'bash "$S/followup-edit-db/run.sh" --self-test'   # … ويحمرّ بكل طفرةٍ بالهجرة
sy 'python3 "$S/dom-smoke/fu-steps/run.py" | tail -1'   # M292: … والمحرّرُ على بطاقة المريض الحقيقية بمتصفحٍ حقيقي
sy 'python3 "$S/dom-smoke/fu-steps/run.py" --self-test | tail -1'   # … ويحمرّ بكل طفرة
sy 'python3 "$S/dom-smoke/fu-group/run.py" | tail -1'   # M290: … وعلى بطاقة المريض الحقيقية بمتصفحٍ حقيقي: الرفقةُ محدّدة · نداءٌ واحد · سؤالٌ واحد للزيارة القادمة · الشرائحُ داخل النافذة بكل الأوضاع واللغتين
sy 'python3 "$S/dom-smoke/fu-group/run.py" --self-test | tail -1'   # … ويحمرّ بكل طفرة
sy 'python3 "$S/dom-smoke/fu-close/run.py" | tail -1'   # 18/12/2026: زيارةُ المتابعة بخطوتها («متابعة: غسل أقنية — بتر لب» · «ضمن العلاج») و«مستمر / اكتمل العلاج» بنافذة إنهاء الموعد — يُسأل قبل إلغاء الزيارات الباقية ومع طلب المخبر المفتوح («اكتمل + تم التركيب») · حاسوب/هاتف × فاتح/داكن × عربي/إنجليزي
sy 'python3 "$S/dom-smoke/fu-close/run.py" --self-test modal close keep card dash leave cardleave | tail -1'   # … ويحمرّ بكل طفرة
sy 'python3 "$S/dom-smoke/fu-close/run.py" --self-test dead stale stamp cut unsaved | tail -1'   # 02/01/2027: … موعدُ «عدم حضور»/«ملغى» · بطاقةٌ قديمة · الختمُ الأول يبقى · إنهاءٌ انقطع بترك الصفحة يُستكمل (SyTail)
sy 'node "$S/prove-ptr-modal.js" --self-test | tail -1'   # v732: «اسحب للتحديث» لا يعمل ونافذةٌ مفتوحة (كان السحبُ داخل نموذج «إضافة علاج» يُعيد تحميل الصفحة فتنغلق) — خمسُ نسخٍ مضمَّنة + sidebar.js
sy 'node "$S/prove-chart-modes.js" --self-test | tail -1'   # v712 · v714 (رأسُ الصفحة لا يلصق بالوضعين · أقسامٌ مؤطَّرة · أزرارُ الرأس مجموعة): شريطا الفحص الأولي والتحديد المتعدد — «موجود مسبقاً» بالدفعة بلا جلسة · الشريطان ثابتان والسطرُ الرفيع وحده يرافق التمرير · فلترُ التصنيفات بالوضعين (jsdom · 37 توكيداً · 26 طفرة)
sy 'node "$S/prove-batch-save.js" --self-test | tail -1'   # 22/12/2026: حفظُ «التحديد المتعدد» = نافذةُ السن — الأشعةُ بلا رسم ولا تمحو جسراً/قلعاً/بترَ لب · سؤالُ المخطّط الآخر مرةً واحدة · المركّبُ يمحو مفرداتِه (والمخبر) · التاجُ يحدّد كلَّ الجذور · سطرُ المجموع · الجسورُ وإعادةُ الإلصاق جلسةٌ لكل وحدة — ويحمرّ بكل طفرة
sy 'node "$S/prove-exam-mode.js" --self-test | tail -1'   # 22/12/2026: «الفحص الأولي» — ما له جلسة لا يُمسّ · «تراجع» يعيد الأسنانَ حرفياً (جسر/زرعة) · النقراتُ السريعة طابور · جذورُ الرحى معاً
sy 'node "$S/prove-chart-mix.js" --self-test | tail -1'   # 23/12/2026: خلطةٌ عشوائية من كل مسارات الكتابة على المخطط بقيود القاعدة وزنادها
sy 'node "$S/prove-delete-drawing.js" --self-test | tail -1'   # 23/12/2026: حذفُ الجلسة ورسمُها — المنجزُ الممتدّ على أسنان يُسأل عنه · الأشعةُ لا تُبقي رسماً ولا تمحو غيرَها
sy 'node "$S/prove-planned-ext.js" --self-test | tail -1'   # 23/12/2026: جسر/حافظ مسافة/علاج موقع القلع فوق قلعٍ لم يُنجز ⇒ «مخطّط» فقط ولا يُكمَّل قبله
sy 'node "$S/prove-staff-msgs.js" --self-test | tail -1'   # v579: الرسائل الداخلية — وصولٌ لحظي بقناة Realtime مرشَّحة بالعيادة (M175) · إعلانٌ واحد لكل رسالة (توست + نغمة) · لا AudioContext قبل لمسة · 🔕 يُحفظ · لا صوت بوضع القراءة · الاستطلاعُ احتياط — jsdom + ١٢ طفرة (يتخطّى بلا jsdom)
sy 'node "$S/prove-appt-conflict.js" --self-test | tail -1'   # v495: حارسُ التعارض عند الحفظ — بإثباته العكسي
sy 'node "$S/prove-pt-reliability.js" --self-test | tail -1'   # v497: مؤشّرُ التزام المريض — بإثباته العكسي
sy 'node "$S/prove-sched-blocks.js" --self-test | tail -1'   # v498: الحجوزاتُ المغلقة (M154) — بإثباته العكسي
sy 'node "$S/prove-clinic-hours.js" --self-test | tail -1'   # M257: دوامُ العيادة — كل يومٍ بساعاته وفترتان · التظليل · الفجوات · الهجرة · بطاقةُ الإعدادات — بإثباته العكسي
sy 'python3 "$S/dom-smoke/hours/run.py" | tail -1'   # … وبمتصفحٍ حقيقي: بطاقةُ «دوام العيادة» بالإعدادات (حاسوب/هاتف · داكن/إنجليزي · خطةٌ بلا حجز)
sy 'python3 "$S/dom-smoke/hours/run.py" --self-test | tail -1'   # … وتحمرّ بأربع طفرات
sy 'node "$S/prove-booking-card-layout.js" --self-test | tail -1'   # v503: تخطيطُ بطاقة الحجز الإلكتروني على الجوال
sy 'node "$S/prove-noshow-list.js" --self-test | tail -1'   # v504: قائمة «غابوا» + قاعدة M156 للبوابة
sy 'node "$S/prove-appt-series.js" --self-test | tail -1'   # v505: المواعيدُ المتكرّرة (M157)
sy 'node "$S/prove-appt-family.js" --self-test | tail -1'   # v506: حجزُ الأسرة المتتابع
sy 'node "$S/prove-appt-unconfirmed.js" --self-test | tail -1'   # v534: «غير مؤكد» — خيار المودالين · صفرُ حالةٍ فارغة · أثرُ الدفعات التابعة · نبضُ اليوم موحّدٌ مع التقويم
sy 'node "$S/prove-acc-aging.js" --self-test | tail -1'   # v507: تقادمُ ذمم المرضى — مرآةُ رصيد اللوحة + حفظُ الذمم
sy 'node "$S/prove-acc-daysheet.js" --self-test | tail -1'   # v508: كشفُ اليوم + طرقُ الدفع الموحَّدة (pay-methods.js)
sy 'node "$S/prove-acc-trend.js" --self-test | tail -1'   # v509: الاتجاهُ الشهري — computeSummary بتبديل السياق، حفظٌ، مرآةُ اللوادر
sy 'node "$S/prove-huddle-flags.js" --self-test | tail -1'   # v514: أعلامُ الهدل الصباحي — رصيدٌ من dashFin · مخطّطٌ حرّ بـSyDentApptDead · مرآةُ التحذيرات ×4
sy 'node "$S/prove-dash-amounts.js" --self-test | tail -1'   # v1097: مبالغُ الليرة في بطاقات اللوحة كاملةٌ بفواصل تحت المليون (2,500 لا «3K»)
sy 'node "$S/prove-fu-unbooked.js" --self-test | tail -1'   # ج3-ج: «علاجٌ قيد الإنجاز بلا موعد قادم» — تنبيهُ اللوحة ورقاقةُ الهدل (fu-unbooked.js الحيّ · SyDentApptDead · المحرّك الإنجليزي)
sy 'node "$S/prove-dash-unresolved.js" --self-test | tail -1'   # (هـ) 16/12/2026: تنبيهُ اللوحة «موعد مضى بلا نتيجة» — التعريفُ = ppApptBucket «unresolved» · الأحدثُ أولاً · 5 + «و N» · التسابق · الإنجليزية
sy 'node "$S/prove-auto-no-show.js" --self-test | tail -1'   # M273 (17/12/2026): «غاب — رسم عدم الحضور؟» باللوحة + «بدون رسم» بالموعد
sy 'bash "$S/auto-no-show-db/run.sh" --self-test'   # M273: auto_mark_no_shows() على Postgres حقيقي (16 توكيداً · 12 طفرة)
sy 'bash "$S/audit-lock-db/run.sh" --self-test'   # M298: سجلُّ النشاطات للإضافة والأرشفة فقط — على Postgres حقيقي (39 توكيداً · 10 طفرات)
sy 'node "$S/prove-appt-dismiss-stamp.js" --self-test | tail -1'   # M277 (18/12/2026، بلاغ رمال): «خرج + إكمال المحدد» يكتب الختمَ مع «مكتمل» (أو وحده للجزئي) قبل رسالة «تم» وإعادة التحميل — كان بعد الإرجاع فضاع بترك الصفحة · زرُّ «إكمال الموعد» يختم اليوم فقط ولا يمسّ ختماً قائماً
sy 'bash "$S/appt-dismiss-db/run.sh" --self-test'   # M277: مكتملٌ اليوم بلا ختم ⇒ dismissed_at = now() على Postgres حقيقي (12 توكيداً · 8 طفرات)
sy 'bash "$S/appt-visit-db/run.sh" | tail -1'   # M309 (01/01/2027، بلاغ ربا): إنهاءُ الموعد بمعاملةٍ واحدة على Postgres حقيقي — العلاجات وفكُّ الباقي و«مكتمل» والختم معاً أو لا شيء · إعادةُ المحاولة آمنة · عزلُ العيادة ووضعُ القراءة
sy 'bash "$S/appt-visit-db/run.sh" --self-test | tail -1'   # … ويحمرّ بكل طفرة
sy 'node "$S/prove-dash-arrival.js" --self-test | tail -1'   # v515: «وصل» لكل موعدٍ غير منتهٍ + التأكيدُ الضمني بالكتابة نفسها
sy 'node "$S/prove-dash-yesterday.js" --self-test | tail -1'   # v517: ملخّصُ أمس — أرقامُ SyDentDaySheet رقماً برقم · آخرُ يوم عمل · الإقفال · ?ds=
sy 'node "$S/prove-dash-goal.js" --self-test | tail -1'   # v518: الإنتاجُ مقابل الهدف — المجدولُ بكيس عملته · الشهرُ عبر SyDentDaySheet · M159
sy 'node "$S/prove-dash-gaps.js" --self-test | tail -1'   # v519: الفجواتُ القابلة للتعبئة — الساعات · المشغول · قائمةُ الانتظار · العلاجُ بلا موعد · روابطُ ?slot=/?moveTo=
sy 'node "$S/prove-lab-redo.js" --self-test | tail -1'   # v523: دورةُ إعادة المخبر — date_sent لا يتحرّك · السبب · M160 · السطحان
sy 'node "$S/prove-lab-stages.js" --self-test | tail -1'   # ج3-أ (M206): مراحلُ طلب المخبر — المرحلةُ = الزيارةُ التي يلزمها العمل · date_sent لا يتحرّك بالانتقال ولا بالتراجع · «تم التركيب» للأخيرة · إكمالُ الموعد لا يسلّم طلباً بمرحلةٍ وسطى · المنتقي والحوار · السطحان · الواجهة الإنجليزية · ج3-ب: ورقةُ المخبر وخانةُ السن وتنبيهُ الموعد · v727: سطرُ المراحل صفٌّ تابع (109 توكيدات · 51 طفرة)
sy 'node "$S/prove-lab-status.js" --self-test | tail -1'   # v728 (M207): حالةُ طلب المخبر من نافذته — تصحيحُ خطوة · إلغاءٌ واستعادة (الحالةُ المستثناة مالياً) · دليلُ الألوان (16 · 29 · 20) · قياسُ المخبر بالمرحلة · كتاباتُ الحالة مشروطة · الواجهة الإنجليزية (71 توكيداً · 38 طفرة)
sy 'node "$S/prove-lab-due.js" --self-test | tail -1'   # v524: الاستحقاقُ التلقائي بأيام الدوام · سقفُ موعد التركيب · الحفظُ يرفض ما بعده · الزرّ العائم
sy 'node "$S/prove-lab-worklist.js" --self-test | tail -1'   # v527: «بدها تحرّك» — متأخر · قارب الموعد · بلا موعد تركيب (SyDentApptDead) · ?newFor= · الإعادةُ على اللوحة
sy 'node "$S/prove-lab-slip.js" --self-test | tail -1'   # v528: ورقةُ طلب المخبر — تهريب · بلا تكلفة · الترخيص (M115) · الدفعة · print متزامن
sy 'node "$S/prove-lab-perf.js" --self-test | tail -1'   # v532: أداءُ المخبر — مدّة الدورة الأولى بأيام الدوام · بالموعد · الإعادة · الحدود الدنيا
sy 'node "$S/prove-lab-files.js" --self-test | tail -1'   # v535: مرفقاتُ الطلب — ملفاتُ المريض + lab_order_id (M162) · رفعٌ فوري/محجوز · الدفعة · الحد
sy 'node "$S/prove-rpt-treat.js" --self-test | tail -1'   # v539: تبويبُ العلاجات بالتقارير — تقسيمٌ لا معادلة (= إنتاج تبويب الأطباء بكل نطاق/طبقة) · مرآةُ التصنيفات وهوية العلاج · الفترة السابقة
sy 'node "$S/prove-rpt-newpt.js" --self-test | tail -1'   # v540: المرضى الجدد — أولُ علاجٍ منجز من كل التاريخ (لا رسم/رصيد سابق) · طبيبُ أول زيارة · مرآةُ المصادر · سجّلوا وما بلّشوا
sy 'node "$S/prove-rpt-att.js" --self-test | tail -1'   # v541: الحضور والغياب — التصنيف مرآةُ SyDentReliability · النسب من المنتهي · الوقت الضائع · طبيبُ الموعد · المكرّرون
sy 'node "$S/prove-rpt-ret.js" --self-test | tail -1'   # v542: الاحتفاظ — النشط خلال 12 شهراً · المفقودون · الجدد بتعريف المرضى الجدد · حجزوا الخطوة الجاية · الاتجاه
sy 'node "$S/prove-rpt-ref.js" --self-test | tail -1'   # v544: مين حوّل المريض (M164) — الحارس · المنتقي بالمصدر والمالك · النموذجان والبطاقة · تقرير المُعرِّفين
sy 'node "$S/prove-rpt-sum.js" --self-test | tail -1'   # v545: ملخّص الفترة — clinicTotals مصدرٌ واحد · الفترة/السابقة/السنة الماضية بمحرّكات التبويبات · الطباعة والنص
sy 'node "$S/prove-acc-xlsx.js" --self-test | tail -1'   # v546: Excel المحاسبة — SyDentXlsx بأوراق (الواحدةُ كما كانت) · buildAccSheets من الطبقات نفسها · الفترة المطبَّقة
sy 'node "$S/prove-period-paging.js" --self-test | tail -1'   # v547: قراءاتُ الفترة مصفّحة (1000 صفّ) بالتقارير والمحاسبة واتجاهها · الفشلُ لا يُبتلع · مقاطع 150
sy 'node "$S/prove-no-hidden-scroll.js" --self-test | tail -1'   # v547: لا شريطَ يُخفي عناصرَه بتمريرٍ أفقي بلا إشارة (التقارير · الإعدادات · تصنيفات العلاجات)
sy 'python3 "$S/dom-smoke/settings-menu/run.py" | tail -1'   # قائمة الإعدادات الجانبية بمتصفحٍ حقيقي: كل صفحةٍ تُظهر أقسامها وحدها وكل قسمٍ موجودٍ يُبلَغ من القائمة (قسمٌ غير مسجَّل بـSTG_PAGES يُسقطه) · لا تمرير أفقياً · الهاتف والتابلت يبدآن بالقائمة · الروابط العميقة القديمة والجديدة · «قوالب الرسائل» قالبٌ واحد والحفظ يحمل الكل · وضع القراءة · الإنجليزية
sy 'python3 "$S/dom-smoke/settings-menu/run.py" --self-test | tail -1'   # … وتحمرّ بعشر طفرات (منها رسائل البوابة بصفحة القوالب)
sy 'python3 "$S/dom-smoke/clinic-brand/run.py" | tail -1'   # M261: شعار العيادة وعنوانها بمتصفحٍ حقيقي — الرفعُ يُصغَّر ويُحفظ صورةً نقطية ضمن الحدّ ثم العلامة · SVG وغير الصور مرفوضة · العنوان · الحذف يسأل · بطاقة المريض تجلبه مرةً وتقرؤه من نسخة المتصفح · الترويسات السبع · قيمةٌ ليست صورةً لا تُرسَم · نمطٌ واحد بالمتصفح والقاعدة
sy 'python3 "$S/dom-smoke/clinic-brand/run.py" --self-test | tail -1'   # … وتحمرّ بإحدى عشرة طفرة
sy 'node "$S/prove-fetchall.js" --self-test | tail -1'   # v548: قصّ 1000 صفّ بكل المنصة — SyDentFetchAll + جردٌ آلي لكل قراءة جماعية بلا تصفيح (استثناءاتٌ مسبَّبة)
sy 'node "$S/prove-deepcode-b1.js" --self-test | tail -1'   # v550: Deep Code دفعة ١ — شريطُ التنبيه الطبي اللاصق · لا «لا يوجد» قبل التحميل · هيكلُ التحميل · مسافةُ الزر العائم (والتنحّي بالتمرير محروسٌ غائباً — v579)
sy 'node "$S/prove-perf-calendar.js" --self-test | tail -1'   # v551: Deep Code #1 — إقلاعُ التقويم دفعةٌ متوازية (12 جولة ⇒ 1–2) · أولُ رسمٍ ينتظر الدفعة · المواعيد/الجلسات/المخابر معاً
sy 'node "$S/prove-appt-window.js" --self-test | tail -1'   # v808: صفحةُ المواعيد تحمّل نافذة (من أول الشهر الماضي) والأقدمُ عند الرجوع/بالمعرّف
sy 'node "$S/prove-appt-quick-open.js" | tail -1'   # v593: «موعد سريع» — الكتالوج/الأطباء مرةً بالإقلاع · أسماءُ المرضى مع الدفعة برابطٍ عميق · فتحُ النافذة بلا رحلات متسلسلة
sy 'node "$S/prove-appt-quick-open.js" --self-test | tail -1'   # v593: … و5 طفرات تعضّ
sy 'node "$S/prove-intake.js" --self-test | tail -1'   # v595: استمارةُ المريض الرقمية (M177) — مرايا المفاتيح ×3 · سطحٌ مستقلّ · ERR_MAP ≡ استثناءات الهجرة · بوابات الأمن · خطةُ الدمج اتحادٌ لا استبدال · الرسمُ بأزرارٍ حرفية · التوصيل ×6 — 10 طفرات تعضّ
sy 'node "$S/prove-read-retry.js" --self-test | tail -1'   # 28/11: قراءةٌ علقت بلا ردّ وبلا كاش تُعاد على اتصالٍ جديد (10 ث ثم 25 ث) — ردٌّ سريع = طلبٌ واحد · الكاش يُخدَم عند 6 ث كما كان · لا إعادة بلا اتصال · فشلُ الإعادة لا يُسقط شيئاً — 6 طفرات
sy 'node "$S/prove-portal.js" --self-test | tail -1'   # v613: بوابةُ المريض الخفيفة (M180) — سطحٌ مستقلّ قراءةً محضة · RPC واحد STABLE بلا كتابة · كلُّ قسمٍ خلف مفتاحه · >1 خيار ⇒ لا بنود · تكافؤ SQL ↔ computeFinancials/ppPlanCalc على 300 عيّنة (#684) · صفُّ البطاقة بأزرارٍ حرفية · التوصيل ×7 — 12 طفرة تعضّ · v628 (M187): العلاجاتُ السابقة + الإلغاءُ وطلبُ التغيير · v629 (M188): تحصين · v630 (M189): المريض يختار وقتاً والطبيب يعتمده · v632 (M190): اعتمادُ الإلغاء · v633 (M191): إشعارُ الرفض · v723 (M205): علاجُ الفك بفكّه والجهازُ المتحرك بأسنانه (الدالةُ = M191 حرفياً + ثلاثة مواضع · الصفحةُ تطبع أرقام FDI وحدها) — 78 طفرة
sy 'python3 "$S/dom-smoke/portal-invite/run.py" | tail -1'   # v1169: رسالةُ رابط البوابة تشرح ما فيها (الأقسامُ المفعّلة وحدها) · «نسخ الرابط» يسأل · بطاقةُ «ماذا تجد في هذه الصفحة؟» بصفحة المريض — بمتصفحٍ حقيقي
sy 'python3 "$S/dom-smoke/portal-invite/run.py" --self-test | tail -1'   # … ويحمرّ بسبع عشرة طفرة (منها ستٌّ لرسالة المريض للعيادة M300)
sy 'python3 "$S/dom-smoke/wa-sent/run.py" | tail -1'   # 01/01/2027: «هل أرسلت الرسالة؟» (wa-sent.js) — لا يُسجَّل بالمراسلات إلا ما أُكّد إرسالُه، من كل مسارات الإرسال · حذفُ رسالة
sy 'python3 "$S/dom-smoke/wa-sent/run.py" --self-test | tail -1'   # … ويحمرّ بكل طفرة
sy 'python3 "$S/dom-smoke/noshow-msg/run.py" | tail -1'   # M307: قالبا الغياب عن الموعد والموعد الأبكر — الإعدادات والإرسال من صفحتي المرضى والمواعيد
sy 'python3 "$S/dom-smoke/noshow-msg/run.py" --self-test | tail -1'   # … ويحمرّ باثنتي عشرة طفرة
sy 'node "$S/prove-perio-compare.js" --self-test | tail -1'   # v634: مقارنة فحوص اللثة (جولة فجوات المنافسين ③) — أيُّ فحصٍ أسبق أساساً · القيمةُ السابقة تحت كل عمق (بلا فأرة) · عدُّ التحسّن/التراجع/الثبات والنزف · تبديلٌ بلا تكديس وخروجٌ بلا أثر · طباعةُ المريض (جملة · جدول قبل/بعد · ▼/▲) — 9 طفرات
sy 'node "$S/prove-public-mobile.js" --self-test | tail -1'   # v619: الصفحاتُ العامة على الموبايل (book · portal · intake) — رأسٌ ومرآةُ CSS بايت-بايت · Sentry غيرُ حاجب بلا توكن · كلُّ RPC بمهلةٍ وحارس · أهدافُ لمس 44 · ساعةُ الحجز دمشق (نيويورك ×2 لحظة · DST) — 10 طفرات
sy 'node "$S/prove-live.js" --self-test | tail -1'   # v623: التحديثُ اللحظي (SyLive · M185) — النشرُ يغطّي كلَّ جدولٍ مُراقَب بعمود عزله الحقيقي · الصفحاتُ السبع والشريط · تجميع · لا رسمَ أثناء نافذةٍ/كتابةٍ/سحب · الحذفُ للمعروض فقط · التبويبُ المخفي · سقوطُ القناة واللحاق · جدارُ الأوفلاين المالي — v626 (M186): الأطباء · الموظفون · المستحقّات · سجلُّ النشاط (jsdom: لا وميض · لا فقدَ لما حُمِّل · مرساة · حبّةٌ باسم المريض · الفلاترُ المطبَّقة) + عمودُ العزل = عمودُ سياسة المالك · v627: حدثٌ تسبقه «عرض المزيد» لا يضيع · لا تكرار بالإزاحة · صمتُ فشل الأطباء — 32 طفرة
sy 'node "$S/prove-xray-upload.js" --self-test | tail -1'   # v635 (M192): الأشعة ج1 — فحصُ الملف (DICM · 30MB) · الأشعة بلا ضغط · حصّةُ الخطة قبل الرفع وبالخادم (سياسةٌ مقيِّدة) · حذفٌ لا يترك يتيماً · حذفُ المريض يمسح مجلده أولاً · عدُّ كل أسنان الصورة · الخطُّ الزمني بتاريخ الالتقاط · حارسُ القراءة · الحذفُ الجزئي يُعلَن — 17 طفرة
sy 'node "$S/prove-xray-viewer.js" --self-test | tail -1'   # v636: عارضُ الأشعة ج2 — تنقيةُ التعليقات · المليمترُ بالمعايرة · التكبيرُ حول نقطةٍ ثابتة · textContent لا innerHTML · فلاترُ CSS (سفاري) · حفظٌ مؤجَّل لا يضيع ولا يُكتب بالقراءة · المغادرةُ تُفرغ المعلّق · الحذفُ يُغلق العارض — 13 طفرة
sy 'node "$S/prove-xray-compare-dicom.js" --self-test | tail -1'   # v637: الأشعة ج3 — DICOM على ملفاتٍ حقيقية (مطابقٌ لـpydicom بكسلاً ببكسل · 3 ترميزات = صورةٌ واحدة · MONOCHROME1 · JPEG Baseline · المضغوطُ يُعلَن) · المكتبةُ كسولةٌ وSHA-256 · مزامنةُ المقارنة النسبية · معرضُ السن وانتقاءُ صورتين · إرفاقُ صورة جلسة «أشعة» — 14 طفرة
sy 'node --no-warnings "$S/prove-portal-xrays.js" --self-test | tail -1'   # v638 (M193): الأشعة ج4 — صورُ البوابة مطفأةٌ افتراضياً ومشارَكةٌ صورةً صورة · الدالةُ لمفتاح الخدمة وحده بنفس بوابات البوابة · الدالةُ الطرفية تُشغَّل فعلاً (توقيعٌ 15 دقيقة · لا مسار) · الصفحةُ بـhttps مهرّب بلا RPC جديدة · زرُّ المشاركة محروس — 12 طفرة
sy 'node "$S/prove-intraoral-camera.js" --self-test | tail -1'   # v642: كاميرا الفم بالمتصفح — اختيارُ الكاميرا الخارجية · الأخطاءُ بأسمائها · لقطةٌ بكامل الدقّة والانعكاسُ كما يُرى · البثُّ يُوقف · اللقطاتُ صورٌ سريرية بالسن · حرّاسُ القراءة · Permissions-Policy للتطبيق لا للحجز — 10 طفرات
sy 'node --no-warnings "$S/prove-bridge-core.js" --self-test | tail -1'   # v643 (M194): SyDent Bridge ج٢ — تجزئةُ المفتاح فقط · رمزٌ 8 أحرف 10 دقائق · لا جهازَ من العميل والإيقافُ نهائي · الطلبُ محروس والخادمُ وحده يُنجزه · الواردُ تحت _inbox وليس يتيماً · دوالُّ الجسر لمفتاح الخدمة · الدالةُ الطرفية تُشغَّل فعلاً (مفتاحٌ جديد · 401 · رفعٌ موقّع · حذفُ كائنٍ مرفوض) · العيادة: اقتران/إيقاف/التقاط/وارد محروسة — 13 طفرة
sy 'node "$S/prove-bridge-agent.js" --self-test | tail -1'   # v644: برنامجُ SyDent Bridge لويندوز — استقرارُ الملف قبل الرفع · القديمُ لا يُرفع · لا رفعَ مرتين · DICM · 4 محاولات · 401 يمسح المفتاح · واجهةٌ محلية فقط · الحزمةُ المنشورة بـSHA-256 · SW يمرّر /downloads/ · v646: مستقبِلُ DICOM (AE · Part 10 · كتابةٌ ذرّية · ترميزاتٌ مضغوطة · جدارُ ويندوز) · v647: نوافذُ الأوامر مخفية · v648: TWAIN (التسلسلُ الكامل بمحاكاة · 32-bit) · v649: سكربتُ الواجهة يُفكّ ولا تُمسح بطاقةُ الاقتران أثناء الكتابة · v650: KeepAlive وV4/V5 — 18 طفرة
sy 'node "$S/prove-pwa-samsung.js" --self-test | tail -1'   # v625: متصفحُ سامسونج يُوجَّه لـChrome بدل زرّ تثبيتٍ يُنتج تطبيقاً يحظره Google Play Protect — البطاقةُ العائمة وبطاقةُ الإعدادات · مفتاحُ رفضٍ مستقل · كروم وiOS كما كانا — jsdom + ٧ طفرات
sy 'node "$S/prove-turnstile.js" --self-test | tail -1'   # v702: مربعُ التحقق (Turnstile) — لونُه من ثيم المنصة لا من وضع الجهاز ويُعاد رسمُه عند تبديل الثيم · بعرض الحقول (ويُصغَّر إليها على الهواتف الأضيق من 300px) · مساعدٌ واحد بالصفحات الثلاث · حذفُ الحساب ينتظر التوكن ولا يرسل فارغاً — jsdom + ١٩ طفرة
sy 'node --no-warnings "$S/prove-login-gate.js" --self-test | tail -1'   # v913 (M255): الدخول عبر دالة الخادم auth-login بقفل المحاولات — المربعُ احتياطٌ فقط، والدالةُ لا تعطي رمزَ دخولٍ إلا لصاحب كلمة المرور الصحيحة
sy 'node "$S/prove-weak-net-session.js" --self-test | tail -1'   # v972: الجلسة لا تسقط على شبكةٍ ضعيفة — getSession تعيد الجلسةَ المحفوظة عند فشل التجديد بالشبكة · التوكنُ المنتهي ومفتاحُ النشر لا يُرسَلان لمسارات البيانات · بوابةُ الحساب لا تصدّق «لا صفّ» بلا جلسةٍ حيّة وعدٍّ من الخادم
sy 'node "$S/prove-perf-reports.js" --self-test | tail -1'   # v552: Deep Code #1 — التقارير: المجموعاتُ الأربع والسياقان معاً · fetchCtx أربعُ قراءاتٍ بجولة وترتيبُ الأخطاء كما كان · ذاكرتا القفل معاً
sy 'node "$S/prove-perf-dashboard.js" --self-test | tail -1'   # v554: Deep Code #1 — اللوحة: سبعُ قراءاتٍ مبكرة تُستهلك بمواضعها · تكافؤُ محفظة اللوحة (pre ≡ .in) · مصفّحة · البطاقاتُ الثانوية قبل الهدل
sy 'node "$S/prove-perf-shell.js" --self-test | tail -1'   # v555: Deep Code #1 — الغلاف: قراءاتُ القائمة الخمس معاً · الخطة: الكتالوجُ مع طلب التجربة · القفل: الأطباء مع فحص الأدمن
sy 'node "$S/prove-settings-once.js" --self-test | tail -1'   # v802: صفُّ إعدادات العيادة يُقرأ مرةً واحدة لكل فتح صفحة — طبقةُ fetch تخدم القراءةَ البسيطة من قراءةٍ مشتركة: الإسقاطُ وشكلُ PostgREST · الحدودُ (كلُّ شكلٍ آخر · عمودٌ غائب · لا صف · فشل) · المفتاحُ بالمالك ورمز الجلسة · العمر · الكتابةُ تُسقط المحفوظ عند بدئها وانتهائها · القائمةُ الهادئة مبرَّرةٌ من القاعدة (38 توكيداً · 29 طفرة)
sy 'node "$S/prove-lock-footer.js" --self-test | tail -1'   # v556: Deep Code #5 — تذييلُ القائمة يتبع الشخصَ الفعّال بعد تبديل الموظف (نصٌّ لا HTML)
sy 'node "$S/prove-owner-recovery.js" --self-test | tail -1'   # 14/12: نافذة تبديل الموظف — الاسم لا يلتحم بشارة الدور · «د.» لطبيب الأسنان · نسيان رقم سرّ المالك (دخولٌ جديد بكلمة مرور الحساب يعيد الجهاز للمالك)
sy 'node "$S/prove-wa-desktop.js" --self-test | tail -1'   # v652 (+v653 النافذةُ المسبقة): واتساب من الحاسوب بالتطبيق مباشرةً (SyDentWA · whatsapp://send) — التحويل · كشفُ الجهاز · التبويبُ الحالي لا صفحةَ wa.me · احتياطٌ بعد المهلة إن لم يغادر التركيز · النافذةُ المسبقة (المخبر) · التقاطُ الروابط بمرحلة الالتقاط · جردُ كلِّ فاتحٍ بملفات العيادة · الصفحاتُ العامة بلا مساس · v1036: حاسوبٌ بلا تطبيق ⇒ نافذةُ «فتح في WhatsApp Web» بدل تبويبٍ يحجبه كروم + وضعُ الجهاز بالإعدادات — 23 طفرة
sy 'node "$S/prove-clinic-msg.js" --self-test | tail -1'   # رسائلُ المريض تعرّف بالعيادة (SyClinicMsg): زرُّ طلبات الحجز · التأكيد + سطرُ الاستمارة بلا عناصر نائبة · الرسالةُ الحرة · شرحُ الخطة · لا «عيادة عيادة» · بديلُ اسم الطبيب · الوقتُ معزولُ الاتجاه · M294: قالبا تأكيد الحجز والردّ على طلبه · المراجعة: التعبئةُ لا تفسّر الاسم · رمزٌ غير مدعوم يُنبَّه إليه · تحديثُ القالب من جهازٍ آخر — 27 طفرة
sy 'node "$S/prove-perf-lists.js" --self-test | tail -1'   # v557: Deep Code #1 — المرضى (دفاترٌ مبكرة مصفّحة ≡ .in · المتابعة والالتزام معاً) · المحاسبة (الإعداداتُ الثلاث مع المرجعية)
sy 'node "$S/prove-deepcode-g1.js" --self-test | tail -1'   # v558: Deep Code #11 تعريفٌ واحد لمواعيد اليوم · #3 نسبُ البطاقات بحدّ ±999% وتفسير · #4 نصُّ المراجع
sy 'node "$S/prove-phone-tidy.js" --self-test | tail -1'   # v559: Deep Code #13 — صيغةُ هاتفٍ واحدة عند كل حفظ · تلميحاتٌ لا تمنع (رقمٌ مشترك = عائلة · الاسم+الميلاد) · عرضٌ LTR
sy 'node "$S/prove-datefield.js" --self-test | tail -1'   # v560: Deep Code #19 — حقلُ تاريخٍ موحّد يوم/شهر/سنة بكل جهاز · value بـYYYY-MM-DD كما كان · لا حلقة مراقب · المنتقي محصور
sy 'node "$S/prove-audit-alerts.js" --self-test | tail -1'   # v561: Deep Code #10 — M166: لا تنبيهَ على أفعال المالك · القاعدة ٣ مرةً لكل مجموعة · أرشفةٌ لا حذف · أولويةُ حرج/للمراجعة
sy 'node "$S/prove-deepcode-ui1.js" --self-test | tail -1'   # v562: Deep Code #9 بطاقاتُ الهاتف (محاسبة · دفعات · مصاريف) · #20 نافذةُ السن لا تغطّيه · #14 منطقةُ الخطر
sy 'node "$S/prove-appt-badges.js" --self-test | tail -1'   # v563: Deep Code #15 — ثلاثُ شاراتٍ والباقي خلف +N · الطبيُّ و«انتظار» لا تُطوى أبداً
sy 'node "$S/prove-watch-renew.js" --self-test | tail -1'   # v589: 🔁 «مراجعة اليوم» على المراقبة المستحقّة — تجديدُ review_at بنفس المدّة من سجل M76 · condition فقط · لا تلامس ✕ · مخفيةٌ بالقراءة — ٦ طفرات تعضّ
sy 'node "$S/prove-recall-watches.js" --self-test | tail -1'   # v590: مراقباتُ الأسنان بالمتابعة — teeth_status بلا id ⇒ أعمدةُ ترتيبٍ مركّبة لـSyDentFetchAll · الحالاتُ السريرية ليست مراقبات · صاحبُ المراقبة يظهر مع موعده 📅 — ٦ طفرات تعضّ
sy 'node "$S/prove-shamcash-receipt.js" --self-test | tail -1'   # v566: Deep Code #8 — M167 إيصالُ شام كاش: رقمٌ أو صورة (قيدٌ بالقاعدة) · حاويةٌ خاصة · عرضٌ موقَّع للمشرف
sy 'node "$S/prove-signup-req.js" --self-test | tail -1'   # M301: متطلباتُ التسجيل يحدّدها المشرف (فرع · رقم نقابي · صورة البطاقة — إلزامي/اختياري/مخفي) · مسارُ الصورة بمجلد صاحبها · حاويةٌ خاصة · حفظُ الأدمن وسجلُّه · عرضٌ موقَّع · الترجمة
sy 'python3 "$S/dom-smoke/signup-req/run.py" | tail -1'   # M301: صفحةُ التسجيل نفسُها بمتصفحٍ حقيقي — الحقولُ بحسب الإعداد · التصغيرُ والرفعُ لمجلد الحساب الجديد · الطلبُ يحمل المسار · فشلُ الرفع وفشلُ الطلب · حاسوب/هاتف · فاتح/داكن · عربي/إنجليزي
sy 'python3 "$S/dom-smoke/signup-req/run.py" --self-test | tail -1'   # … ويحمرّ بسبع عشرة طفرة
sy 'bash "$S/signup-req-db/run.sh" | tail -1'   # M301 على Postgres حقيقي: المفاتيحُ الثلاثة وقيمُها · قراءةُ الزائر والمستأجر · مسارُ البطاقة بمجلد صاحبها · الحاويةُ الخاصة (مجلدُ الحساب · خمسُ صور · المشرفُ يقرأ ويحذف · لا زائر) · الحاويةُ المجاورة كما هي
sy 'bash "$S/signup-req-db/run.sh" --self-test | tail -1'   # … ويحمرّ بكل طفرةٍ بالهجرة
sy 'python3 "$S/dom-smoke/signup-admin/run.py" | tail -1'   # M301 ج2: لوحةُ المشرف نفسُها بمتصفحٍ حقيقي — سطرُ «ناقص» يتبع الإعداد · القبولُ الناقص يسأل · الرفضُ بسببٍ ونافذة (لا بنقرة) يصفّر المسار ويحذف صور المجلد ويسجّل السبب · رسالةُ واتساب بالاسم والسبب · حذفُ الحساب يحذف الصور
sy 'python3 "$S/dom-smoke/signup-admin/run.py" --self-test | tail -1'   # … ويحمرّ بكل طفرة (زرُّ «اطلب استكماله» وقالبُه — M305)
sy 'python3 "$S/dom-smoke/signup-pending/run.py" | tail -1'   # M303 ج3: صفحةُ الانتظار نفسُها بمتصفحٍ حقيقي — صاحبُ طلبٍ جديد يرفع صورةَ بطاقته أو يبدّلها (تصغير · رفع · ربط بالطلب · حذف القديمة) · الحالة والتحديث والخروج · الدخول بطلبٍ جديد · عربي/إنجليزي · فاتح/داكن · حاسوب/هاتف
sy 'python3 "$S/dom-smoke/signup-pending/run.py" --self-test | tail -1'   # … ويحمرّ بكل طفرة (جوابُ ربطٍ ضاع · تبويبٌ قديم · حارسُ الارتداد — M304)
sy 'node "$S/prove-inv-consume.js" --self-test | tail -1'   # v568: جولة المخزون 1 — M169 خصمٌ ذرّي بالقاعدة مربوطٌ بالجلسة · FEFO على الدفعات (المنتهي آخراً) · الثابتُ بتريغرين · حرّاسُ ملكية · النافذتان بعميلٍ مصطنع
sy 'node "$S/prove-inv-order.js" --self-test | tail -1'   # v569: جولة المخزون 2 — M170 كميةُ الطلب · «جهّز الطلبية» (واتساب · نسخ · طباعة · إكسل) بلا أسعار للمورّد · isLow تعريفٌ واحد للصفحة واللوحة
sy 'node "$S/prove-inv-count.js" --self-test | tail -1'   # v570: جولة المخزون 3 — M171 الجردُ الدوري: الفرقُ على ما رآه العادّ · النقصُ FEFO · السعرُ وقت الجرد · القيمةُ لكل عملة · ورقةٌ عمياء · بوابةُ الاشتراك وحرّاسُ الملكية
sy 'node "$S/prove-inv-po.js" --self-test | tail -1'   # C3: جولة المخزون 4 — M172 الموردون والطلبيات والاستلامُ الجزئي: لا فوق المطلوب بلا تأكيد · قفلٌ بترتيب الصنف · الكميةُ قبل الدفعة · قيمةٌ لكل عملة · «سجّلها مصروفاً» يعبّي ولا يحفظ ويربط مرةً واحدة (#721) · بوابةُ الاشتراك وحرّاسُ الملكية
sy 'node "$S/prove-inv-trace.js" --self-test | tail -1'   # C3b: جولة المخزون 5 — M173 رقمُ الدفعة LOT: الاستلامُ والشراءُ يحملانه · الخصمُ يأخذ الدفعةَ المختارة أولاً ثم FEFO · «المواد ورقم الدفعة» ببطاقة المريض · «تتبّع دفعة» ومرضاها Excel
sy 'node "$S/prove-inv-return.js" --self-test | tail -1'   # v651: M195 مرتجعٌ للمورّد — حركةُ خصمٍ باسمها عبر RPC ذرّي (الدفعةُ المختارة ثم FEFO · لا يتجاوز المتوفّر) · «مرتجع» القديم إضافةٌ بالاسم · خارج كلفة المواد
sy 'node "$S/prove-mat-cost.js" --self-test | tail -1'   # C3c: كلفةُ المواد بدالّةٍ واحدة للمحاسبة وتبويب «المواد» بالتقارير — مطابقةُ الصيغة السابقة على 400 عيّنة · كلُّ تفصيلٍ يحفظ المجموع لكل عملة · لا ترتيبَ بالمبلغ · أشهرٌ رقمية
sy 'node "$S/prove-inv-harden.js" --self-test | tail -1'   # C3d: إحكامُ جولة المخزون — M174 قفلُ الصنف عند نموّ الدفعة فقط · تصفيرُ المنتهية · دوالُّ التريغرات مغلقةٌ أمام anon · كشفُ المخزون Excel بعملة كل صنف · LOT بالسجل
sy 'node "$S/prove-exp-suppliers.js" --self-test | tail -1'   # M201: «مواد سنية» تصنيفٌ أساسي لا يُحذف (بالقاعدة وبالواجهة) · المورّدُ بالمصروف من مورّدي المخزون (قائمة + «مورّد آخر») · الربطُ supplier_id بحارس ملكية · دوالُّ الصفحة نفسُها بـvm
sy 'node "$S/prove-consent.js" --self-test | tail -1'   # M219: موافقاتُ العلاج — الموقَّع لا يُعدَّل ولا يُزوَّر عبر الواجهة · الخطةُ المعتمدة وحدها · صفحةُ العلاجات وبطاقةُ المريض على قاعدةٍ وهمية
sy 'node "$S/prove-face.js" --self-test | tail -1'   # M243: خريطةُ الوجه (حقن التجميل) — شكلُ النقطة مرآةُ القاعدة · جلسةٌ عادية لكل منتج بنقاطه · التحقّقُ قبل أول كتابة · فشلُ منتجٍ لا يكرّر المحفوظ · علاجاتُ الوجه خارج منتقيات الأسنان · المفتاحُ والبلاطةُ مخفيان قبل الهجرة
sy 'python3 "$S/dom-smoke/face/run.py" | tail -1'   # M243: … وعلى الصفحات الحقيقية بمتصفحٍ حقيقي: التسجيل والحفظ والعرض والحذف · الإطفاء · قبل الهجرة · وضع القراءة · العلاجات · الإعدادات · 360px · الإنجليزية
sy 'python3 "$S/dom-smoke/face/run.py" --self-test | tail -1'   # … ويحمرّ بكل طفرة
sy 'python3 "$S/dom-smoke/session-edit/run.py" | tail -1'   # M271: تعديلُ الجلسة (✏️ جنب 🗑️) على بطاقة المريض الحقيقية: الطبيب · السعر · التاريخ بنداءٍ ذرّي · التوزيعُ يتبع ويُعاد بناؤه · القيود (موعد · متابعة · مستقبل · يدوي · بلا اتصال) · تحذيرُ الفترة المصروفة · الصلاحية ووضعُ القراءة · هاتف/حاسوب × فاتح/داكن × عربي/إنجليزي
sy 'python3 "$S/dom-smoke/session-edit/run.py" --self-test | tail -1'   # … ويحمرّ بكل طفرة
sy 'python3 "$S/dom-smoke/staff-salary/run.py" | tail -1'   # M295: «💵 رواتب الموظفين» على الصفحات الحقيقية — الأرقام · البداية · الخصم · الأدوار · نافذةُ الموظف · الطباعة · كلُّ المقاسات واللغتين
sy 'python3 "$S/dom-smoke/staff-salary/run.py" --self-test | tail -1'   # … ويحمرّ بكل طفرة
sy 'python3 "$S/dom-smoke/discount-bearer/run.py" | tail -1'   # M286 ج1: «مَن يتحمّل الخصم؟» على الصفحات الحقيقية — قائمةُ الجلسات · السؤالُ لطبيبٍ بنسبة غير المالك بافتراضه · التلميحُ بالأرقام · الحمولة · الاستردادُ بلا جلسة · اختيارُ الموظفين الافتراضي · هاتف/حاسوب × فاتح/داكن × عربي/إنجليزي
sy 'python3 "$S/dom-smoke/discount-bearer/run.py" --self-test | tail -1'   # … ويحمرّ بكل طفرة
sy 'python3 "$S/dom-smoke/booking-services/run.py" | tail -1'   # M272: الحجز الإلكتروني بالخدمات بمتصفحٍ حقيقي — صفحةُ الحجز (الخدمة ← الطبيب أو «أي طبيب» ← الأيام والأوقات من الخادم · «حُجز للتو» يُبقي الاسم · بلا خدمات = الصفحة القديمة حرفياً) · نافذةُ القالب «يظهر بالحجز» وأطباؤه · بطاقةُ الحجز · تأكيدُ الطلب بالقالب والطبيب · حاسوب/هاتف × فاتح/داكن × عربي/إنجليزي
sy 'python3 "$S/dom-smoke/booking-services/run.py" --self-test | tail -1'   # … ويحمرّ بكل طفرة
sy 'bash "$S/booking-services-db/run.sh" | tail -1'   # M272: المحرّكُ على Postgres حقيقي (المدة · دوامُ الطبيب · الكراسي · الطلبُ المعلّق · الصلاحيات) — يتخطّى بلا Postgres
sy 'bash "$S/booking-services-db/run.sh" --self-test | tail -1'   # … ويحمرّ بكل طفرة
sy 'node "$S/prove-staff-time.js" --self-test | tail -1'   # M222/M223: دوامُ الأشخاص وإجازاتُهم — إجازةُ الطبيب تُغلق تقويمَه · البوابةُ تحترم دوامَه · الخصمُ سطرٌ ظاهر لا صامت
sy 'node "$S/prove-staff-perms.js" --self-test | tail -1'   # M228: صلاحياتُ كل موظف فوق دوره — المالكُ لا يُقلَب · القائمةُ المغلقة (الإعدادات/الموظفون/الاشتراك للمالك) · الشريط وguardPage والحجبُ المبكر · الحفظُ بنطاق المالك
sy 'python3 "$S/dom-smoke/ai-hub/run.py" | tail -1'   # 27/12: مركزُ «المساعد الذكي» بمتصفحٍ حقيقي — توليدُ المنشور (طلبٌ واحد · الفشلُ يُقال · الزرُّ يعود) · الملخّص · السؤال · ثمانيةُ مظاهر
sy 'python3 "$S/dom-smoke/ai-hub/run.py" --self-test | tail -1'   # … ويحمرّ بكل طفرة (قفلٌ بلا تعريف · بلا قفل · قفلٌ لا يُفكّ · فشلٌ صامت)
sy 'python3 "$S/dom-smoke/e2e/run.py" | tail -1'   # M225: الموافقاتُ والدوامُ والإجازات على الصفحات الحقيقية بمتصفحٍ حقيقي فوق قاعدةٍ بالذاكرة — حوارُ الموافقة يظهر عند تخطيط السن · التوقيعُ بالبوابة يعود «موقَّعة» · المنجزُ بلا موافقة
sy 'python3 "$S/dom-smoke/e2e/run.py" --self-test | tail -1'   # … ويحمرّ بكل طفرة (حوارٌ لا يظهر · رابطٌ بلا معرّف · حجزٌ خارج الدوام بلا تنبيه · خصمٌ صامت …)
sy 'python3 "$S/db-bootstrap.py" --check | tail -1'   # A9: خطةُ بناء مشروع Supabase جديد — كل migration بعد اللقطة (>175) لازم تكون بالخطة، وكل ملف ينقسم سليماً
# D1: فحصُ الشاشات — كل صفحة بـ360/412/768/1024/1366 بمتصفحٍ حقيقي (بلا Playwright يتخطّى نفسه؛ workflow «Responsive» يشغّله إلزامياً)
if [ -n "${SY_SKIP_RESPONSIVE:-}" ]; then
  echo "⏭ فحص الشاشات: يُشغَّل منفصلاً (SY_SKIP_RESPONSIVE)"
else
  sy 'node "$S/check-responsive.js" | tail -1'
fi
sy 'node "$S/prove-ai-note-faith.js" --self-test | tail -1'   # v641: أمانةُ ملاحظة الجلسة بالمساعد الذكي — اسمُ العلاج حرفياً · لا إجراءَ ولا سنَّ غير مسجّل · إعادةُ كتابةٍ ثم رفضٌ قبل الحقل · نموذجٌ أدقّ برجوعٍ آمن
sy 'node "$S/prove-ai-output.js" --self-test | tail -1'   # 27/12: من يكتب نصَّ المساعد الذكي وما يصل منه — Claude متى وُجد مفتاحُه (Sonnet 5.6 بجهدٍ وهامش تفكير · Haiku 5.5 للمصنِّف) ولا سقوطَ إلى النموذج الأضعف · حروفٌ غريبة ⇒ إعادةٌ ثم رفض · وسومُ المنشور بسقف المنصة وبلا اسم الطبيب
sy 'node "$S/prove-backup-restore.js" --self-test | tail -1'   # النسخة الاحتياطية المحلية ↔ الاسترجاع — ذهابٌ وإيابٌ عبر xlsx حقيقي · null≠'' · لا أسرار · إضافةٌ بلا كتابةٍ فوق
sy 'node "$S/prove-backup-self-restore.js" --self-test | tail -1'   # M278 «استرجاع الناقص» — الختم يطابق الملف حرفياً · قائمتا الدالة مرآة · تضيف فقط بعد نسخةٍ جديدة
sy 'bash "$S/backup-seal-db/run.sh" --self-test'   # M278 · M280 على Postgres حقيقي: الخادم يختم ما هو موجودٌ فقط · لا كتابة ختمٍ من العميل · الاسترجاع يضيف فقط ويبقي حدّ الخطة (22 توكيداً · 11 طفرة)
sy 'node "$S/prove-mode-steps.js" --self-test | tail -1'   # شريط خطوات وضعَي التحديد المتعدد والفحص الأولي · عدّاد الأسنان · تراجع التحديد
sy 'node "$S/prove-landing-colors.js" --self-test | tail -1'   # صفحة التعريف بألوان اللوغو (بعد theme.css) والتطبيق بلونه
sy 'node "$S/prove-i18n.js" --self-test | tail -1'   # خيار الإنجليزية: قاموس المرحلة كاملٌ لصفحاتها · المحرّك (أنماط · أسهم · صفحاتٌ غير مترجمة تبقى عربية)
sy 'node "$S/prove-i18n-render.js" --self-test | tail -1'   # خيار الإنجليزية: ما يبنيه الكود وقت التشغيل (بطاقة «الإنتاج مقابل الهدف») يُرسَم بكل حالاته ويمرّ بالمحرّك الحقيقي — صفرُ حرفٍ عربي · الأرقامُ نفسُها · لبٌّ يتبعه رقمٌ عشري
sy 'node "$S/prove-tour.js" --self-test | tail -1'   # الجولات التعريفية (tour.js): نصٌّ عربي وإنجليزي لكل خطوة · الإنجليزية بلا عربي · روابطُ القائمة والمعرّفات والتبويبات موجودة · تحميلٌ من sidebar.js · صفرُ كتابة · بذورُ البطاقة التجريبية
sy 'python3 "$S/dom-smoke/tour/run.py" --part 1 | tail -1'   # … وبمتصفحٍ حقيقي على الصفحات نفسها: اللوحة · البطاقة التجريبية تفاعلياً حتى حفظ طلب المخبر · بطاقة حقيقية بلا تنفيذ · المخابر — لابتوب وموبايل
sy 'python3 "$S/dom-smoke/tour/run.py" --part 2 | tail -1'   # … ونصفُها الثاني (31/12/2026: شطران على جهازين — المشاهدُ نفسُها)
sy 'python3 "$S/dom-smoke/tour/run.py" --self-test | tail -1'   # … ويحمرّ بمعرّفٍ مكسور
sy 'python3 "$S/dom-smoke/perf-budget/run.py" | tail -1'   # v555: حارسُ ميزانية الأداء — جولاتُ كل صفحة بمتصفحٍ حقيقي (400ms/طلب) ضمن ميزانيتها
sy 'python3 "$S/dom-smoke/perf-budget/run.py" --self-test | tail -1'   # v555: … ويحمرّ بسلسلةٍ متتالية محقونة
sy 'node "$S/prove-dash-nextday.js" --self-test | tail -1'   # v520: تبديلُ اليوم/يوم العمل القادم — التأكيد · التذكير · الهدلُ بيوم ذلك اليوم
if [ -n "${SY_SKIP_RA_DOM:-}" ]; then   # محلياً فقط لتقسيم التشغيل الطويل — البوابة (CI) لا تضبطه فتشغّله دائماً
  echo "⏭ مثبت أزرار الصفوف: يُشغَّل منفصلاً (SY_SKIP_RA_DOM)"
else
  sy 'python3 "$S/dom-smoke/row-actions/run.py" | tail -1'
fi
# v488: العارضاتُ الحقيقية (لا نسخٌ مطابقة) — دوالُّ العرض والحفظ نفسُها بكل الحالات بمتصفحٍ حقيقي
if [ -n "${SY_SKIP_REAL_RENDER:-}" ]; then   # محلياً فقط لتقسيم التشغيل — البوابة تشغّله دائماً
  echo "⏭ مثبت العارضات الحقيقية: يُشغَّل منفصلاً (SY_SKIP_REAL_RENDER)"
else
  sy 'python3 "$S/dom-smoke/real-render/run.py" | tail -1'
fi

echo ""
sy 'python3 "$S/validate-shard-plan.py" --self-test | tail -1'   # 19/12/2026: تقسيمُ البوابة على 8 أجهزة — الخطةُ تغطّي كل فحصٍ مرةً واحدة، والإحصاءُ يحمرّ بفحصٍ ضائع/مكرّر/فاشل/متخطٍّ أو سطرٍ خارج sy — بطفراته
sy 'node "$S/check-currency-writes.js"'
sy 'node "$S/check-currency-reads.js"'
echo "═══════════════════════════════════"
if [ "$FAIL" -ne 0 ]; then echo "⛔ فشل واحد على الأقل — لا تعمل commit."; exit 1; fi
echo "✅ كل الحُرّاس خضر."
