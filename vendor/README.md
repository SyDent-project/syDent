# vendor/ — المكتبات الخارجية المستضافة ذاتياً

**القاعدة:** كل أصل خارجي حرج يُستضاف ذاتياً باسم مُرقَّم بالنسخة + SHA-256 موثَّق هنا.
صفر أوسمة CDN عائمة بالمشروع. ترقية نسخة = ملف جديد باسم جديد + commit يحمل النسخة
(اسم مُرقَّم ⇒ صفر مشاكل كاش بنيوياً — لا يحتاج `?v=` ولا يدخل `cache-bust.sh`).

**المصدر:** npm registry الرسمي (`registry.npmjs.org`) — نفس المنبع الذي كان jsDelivr يخدم منه.
**التحقق عند الترقية:** تنزيل tarball النسخة، استخراج ملف dist الموثَّق أدناه، `sha256sum`، تحديث هذا الجدول.

| الملف | الحزمة | المسار داخل tarball | SHA-256 | تاريخ التنزيل |
|---|---|---|---|---|
| `supabase-2.110.8.min.js` | `@supabase/supabase-js@2.110.8` | `dist/umd/supabase.js` | `913f94db33b394a97d34c058347009053ac2d9534459c0990eb08594a108d2ee` | 2026-07-24 |
| `chart-4.4.0.umd.min.js` | `chart.js@4.4.0` | `dist/chart.umd.js` | `321e3a3fa98da4aaa957d10be57cbb514de0989eed8f9d726b5d05902cd01904` | 2026-07-24 |
| `xlsx-0.18.5.full.min.js` | `xlsx@0.18.5` | `dist/xlsx.full.min.js` | `c9506197caf809a075b6dee1da0d36fb19da7158ffe8a88e7b0c96c5d8623c99` | 2026-07-24 |
| `dicom-parser-1.8.21.min.js` | `dicom-parser@1.8.21` (MIT — `dicom-parser-1.8.21.LICENSE`) | `dist/dicomParser.min.js` | `2b990e92de021a9c0d58f7dca693c95fa76be6398648b68441df9423de284a2b` | 2026-10-14 |
| `ort-1.31.1/ort.wasm.min.js` | `onnxruntime-web@1.31.1` (MIT) | `dist/ort.wasm.min.js` | `b8a78c408c40da65fdc8ba0846f7b2948e92a4c6d6b23cc8e4165e428ad95443` | 2026-12-10 |
| `ort-1.31.1/ort-wasm-simd-threaded.mjs` | `onnxruntime-web@1.31.1` (MIT) | `dist/ort-wasm-simd-threaded.mjs` | `30ed0b5cd1182ede931fea448afb567d4dc705ec957af09f108a2be5f770dac3` | 2026-12-10 |
| `ort-1.31.1/ort-wasm-simd-threaded.wasm` | `onnxruntime-web@1.31.1` (MIT) | `dist/ort-wasm-simd-threaded.wasm` | `4b884c203b0fa48d057be3332c65513ff85aa3c5bddd6946acc0fab7ecda001d` | 2026-12-10 |

**فحص السلامة المُجرى قبل الاعتماد (Node vm ببيئة تحاكي متصفحاً):**
`window.supabase.createClient` = function · `window.Chart` = function · `window.XLSX.version` = 0.18.5

**ملاحظات:**
- supabase-js كان محمَّلاً بوسم عائم `@2` — ثُبِّت على 2.110.8 (آخر 2.x وقت التثبيت = ما كان jsDelivr يخدمه فعلياً، أي صفر تغيير سلوكي).
- `supabase-2.110.8.min.js` وحده يدخل `PRECACHE_URLS` بـ `sw.js` (حرج لكل الصفحات offline)؛
  chart وxlsx يكفيهما مسار SWR (صفحة واحدة لكل منهما: admin.html · patients.html).
- **dicom-parser (v637):** يقرأ ملفَّ DICOM مفرداً (.dcm) لعارض الأشعة. **يُحمَّل كسولاً** من `xray-viewer.js` عند فتح أول ملف DICOM فقط (لا وسمَ ثابتاً بأي صفحة · لا يُسخَّن بالـSW — أوفلاين يُعرض ملفُّ DICOM بعد أول فتح من كاش المتصفح فقط). tarball متحقَّقٌ بـshasum السجل (`916fdc77…`) · النسخةُ منشورةٌ 2023-02-20 · فحصُ السلامة: `window.dicomParser.parseDicom` = function. الترميزاتُ المدعومة بالعارض: غير مضغوط (ضمني/صريح، صغير/كبير الطرف) + JPEG Baseline (يفكّه المتصفح)؛ غيرُها يُعلَن وينزَّل الملف.
- **onnxruntime-web (م2 · v1.31.1):** يشغّل نموذج «✨ اقتراح النقاط» للسيفالومتريك داخل المتصفح (WASM، خيطٌ واحد — بلا SharedArrayBuffer). **يُحمَّل كسولاً** من `ceph-ai.js` عند أول ضغطةٍ على الزر فقط (لا وسمَ ثابتاً · لا تسخينَ بالـSW · ≈ 15 م.ب من كاش المتصفح بعدها). tarball متحقَّقٌ بـshasum السجل (`309e196c…`). يتطلّب `'wasm-unsafe-eval'` في `script-src` (vercel.json) — يسمح بتجميع WebAssembly وحده، لا `eval`.
