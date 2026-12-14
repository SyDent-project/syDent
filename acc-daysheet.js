/* SYDENT_DAYSHEET_START — كشفُ اليوم (Day Sheet) — v508
   ─────────────────────────────────────────────────────────────
   قسمٌ قرائيٌّ بصفحة المحاسبة يجيب بآخر النهار «شو دخل الصندوق اليوم، بأيِّ طريقة،
   وشو خرج، وقدّيش لازم يكون بالدرج نقداً؟» (Dentrix Ascend «Day Sheet» + «Deposit Slip
   by payment type» · Open Dental «Daily Payments» · TOPS «close the day»).

   العقد (لا يُخالَف):
   • **صفر كتابة**، خارج كلِّ المعادلات: لا يمسّ FIFO ولا computeFinancials ولا صافي الربح.
   • **يومٌ واحد** يختاره المستخدم (افتراضياً اليوم)، مستقلٌّ عن فترة التقرير.
   • **إنتاجُ اليوم** = مجموعُ الجلسات المنجزة بتاريخ اليوم — نفسُ تعريف صفحة المحاسبة
     (`loadSessions`: status=completed · date) حرفياً؛ المثبتُ يقارن.
   • **المقبوضات** = دفعاتُ المرضى الخام بتاريخ اليوم (ما دخل الصندوق فعلاً — لا الإيرادُ
     المكتسب؛ المقدَّمُ منها يبقى مقبوضاً)، مجمَّعةً حسب الطريقة عبر `SyDentPayMethods.norm`.
   • **الخارج** = المصروفات (date) · دفعاتُ المخابر (pay_date) · الرواتبُ ودفعاتُ الأطباء
     (paid_at بيومه المحلي — مرآةُ `inLocalRange`) · الاستردادات (account_adjustments.date).
   • **كيسٌ لكلِّ عملة** (#481): لا جمعَ عابر.
   • **الدرجُ نقداً**: الداخلُ بطريقة «نقداً» − الخارجُ بطريقة «نقداً» **من الدرج**. دفعاتُ المخابر
     والاستردادات صار لها طريقةُ دفع (M200 — v702)؛ صفوفُها القديمة الفارغة تُقرأ نقداً كما كانت.
     حركةٌ بلا طريقةٍ إطلاقاً (دفعةُ مريض · مصروف · راتب) ⇒ «بلا طريقة مسجَّلة» + تنبيهٌ صريح (لا تمسّ الدرج).
   • **مصدرُ النقد (M165 — v548):** المدفوعُ نقداً «من خارج الدرج» (خزنة · جيب الطبيب —
     `cash_source='outside'`) يبقى خارجاً بالكشف والحسابات لكنه **لا يُخصم من الدرج**، ويُعرض
     سطراً مستقلاً؛ الفارغُ = من الدرج (الصفوفُ القائمة كما كانت). المتوقَّعُ السالب يُنبَّه عليه ويُؤكَّد.
   • **التفاصيل (v705):** كلُّ سطرٍ يحمل حركاتِه (`items`: من دفع · ما المصروف · أيُّ مخبر · لمن الراتب · جلساتُ
     الإنتاج) مطويةً بزرّ «التفاصيل»، وتُطبع مفتوحة؛ للعرض فقط ولا تدخل مجموعاً. الأسماءُ تحميلٌ غير حرج.
   • **أثرُ الإقفال (M200 — v702):** `closed_at` وقتُ الإقفال الأول لا يتحرّك؛ التعديلُ يُختم بالقاعدة
     (`edited_at` · `edit_count` · `first_counted`) ويُعرض بالكشف، وكلُّ إقفالٍ/تعديلٍ يُكتب بسجلّ النشاط.
   • **إقفالُ الصندوق (M158 — الكتابةُ الوحيدة بالوحدة):** صفٌّ واحد لكلِّ (مالك · يوم · عملة) بـ
     `day_closings`: المتوقّع = صافي الدرج نقداً لحظةَ الإقفال (لقطةٌ للمساءلة)، المعدود، الفرقُ مولَّد
     بالقاعدة. upsert بنطاق المالك، محروسٌ بوضع القراءة، ولا يمسّ أيَّ رقمٍ بالكشف نفسه.
   ───────────────────────────────────────────────────────────── */
(function () {
  'use strict';
  if (window.SyDentDaySheet) return;

  var CURS = ['SYP', 'USD'];
  function rc(r) { return (r && r.currency === 'USD') ? 'USD' : 'SYP'; }
  function r2(n) { return Math.round(Number(n || 0) * 100) / 100; }
  function esc(t) {
    return String(t == null ? '' : t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }
  function ymdLocal(d) {
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  }
  function todayYmd() { return ymdLocal(new Date()); }
  function shiftYmd(ymd, k) {
    var p = String(ymd).split('-');
    var d = new Date(+p[0], +p[1] - 1, +p[2] + k);
    return ymdLocal(d);
  }
  /* مرآةُ inLocalRange (accounting.html): يومُ الطابع الزمني بالتوقيت المحلي */
  function localDayOf(ts) {
    if (!ts) return null;
    var d = new Date(ts);
    if (isNaN(d.getTime())) return null;
    return ymdLocal(d);
  }
  /* مرآةُ widenStartUtc/widenEndUtc: نافذةٌ موسَّعة ±يوم ثم قصٌّ محلي */
  function widenStart(ymd) { var d = new Date(ymd + 'T00:00:00Z'); d.setUTCDate(d.getUTCDate() - 1); return d.toISOString(); }
  function widenEnd(ymd)   { var d = new Date(ymd + 'T23:59:59.999Z'); d.setUTCDate(d.getUTCDate() + 1); return d.toISOString(); }
  function PM() { return window.SyDentPayMethods; }
  function mKey(raw) { var pm = PM(); return pm ? pm.norm(raw) : 'other'; }
  function mLabel(key) { var pm = PM(); return pm ? pm.label(key) : String(key); }
  function mIsCash(key) { return key === 'cash'; }
  /* M165: هل خرج هذا النقدُ من خارج الدرج؟ (الفارغُ/المجهول ⇒ من الدرج — سلوكُ ما قبل M165) */
  function srcOutside(raw) { var pm = PM(); return pm && pm.normSource ? pm.normSource(raw) === 'outside' : String(raw || '') === 'outside'; }
  var OUT_KEY = 'cash_outside', OUT_LABEL = 'نقداً — من خارج الدرج';
  /* v702: حركةٌ حُفظت بلا طريقة دفع إطلاقاً ⇒ سلّةٌ باسمها الصريح (كانت تذوب بـ«أخرى») وتنبيهٌ بالكشف:
     لا تُحسب بالدرج، فيعرف الطبيبُ لماذا لا يطابق العدُّ ويصحّحها من مصدرها. */
  var NONE_KEY = 'none', NONE_LABEL = 'بلا طريقة مسجَّلة';
  function isBlank(raw) { return raw == null || String(raw).trim() === ''; }
  function mKeyOrNone(raw) { return isBlank(raw) ? NONE_KEY : mKey(raw); }
  /* M200: دفعاتُ المخابر والاستردادات صار لها طريقة؛ الفارغُ = صفٌّ قبل M200 ⇒ نقداً كما كان يُحتسب حرفياً */
  function mKeyLegacyCash(raw) { return isBlank(raw) ? 'cash' : mKey(raw); }
  function bucketLabel(k) { return k === OUT_KEY ? OUT_LABEL : (k === NONE_KEY ? NONE_LABEL : mLabel(k)); }

  /* ── دالةٌ محضة: صفوفُ اليوم ⇒ { SYP, USD } ──
     كلُّ طبقة: { active, production:{count,total}, collected:{count,total,byMethod[]},
                 adjustments:{reductions:{count,total}, refunds:{count,total}},
                 outflow:{expenses:{count,total,byMethod[]}, labs:{count,total}, payouts:{count,total,byMethod[]}, total},
                 net:{ all, cashIn, cashOut, cash } } */
  function compute(data, day) {
    var out = {};
    var closings = {};
    (data.closings || []).forEach(function (c) { if (c && String(c.day || '').slice(0, 10) === day) closings[rc(c)] = c; });
    CURS.forEach(function (cur) {
      var by = function () { return {}; };
      var prod = { count: 0, total: 0 };
      var col = { count: 0, total: 0, byMethod: by() };
      var red = { count: 0, total: 0 }, ref = { count: 0, total: 0, byMethod: by() };
      var noM = { count: 0, total: 0 };   /* v702: حركاتٌ بلا طريقة دفع (داخلة أو خارجة) */
      var exp = { count: 0, total: 0, byMethod: by() };
      var lab = { count: 0, total: 0, outside: 0, byMethod: by() };
      var pay = { count: 0, total: 0, byMethod: by() };
      var cashIn = 0, cashOut = 0, cashOutside = 0;
      var add = function (bucket, key, amt) { bucket[key] = (bucket[key] || 0) + amt; };
      /* v705: تفاصيلُ كلِّ سطر (من دفع · ما المصروف · لمن الراتب) — للعرض فقط، لا تدخل أيَّ مجموع.
         الأسماءُ من data.names (تحميلٌ غير حرج)؛ غيابُها ⇒ «—» والأرقامُ كما هي. */
      var N = data.names || {};
      var nm = function (map, id) { return (id != null && map && map[id]) ? String(map[id]) : ''; };
      var prodI = [], redI = [], colI = {}, refI = {}, expI = {}, labI = {}, payI = {};
      var push = function (I, key, item) { (I[key] = I[key] || []).push(item); };
      var sameDay = function (ts) { return ts && localDayOf(ts) === day ? ts : null; };

      (data.sessions || []).forEach(function (s) {
        if (rc(s) !== cur) return;
        if ((s.status || 'completed') !== 'completed') return;
        if (String(s.date || '').slice(0, 10) !== day) return;
        if (s.parent_id) return;   /* M210: جلسةُ المتابعة بلا مال — ليست بنداً بإنتاج اليوم ولا تُعدّ «جلسة منجزة» */
        prod.count++; prod.total += Number(s.cost || 0);
        prodI.push({ who: nm(N.patients, s.patient_id), pid: s.patient_id || null, what: [s.description, s.tooth_num ? ((typeof window !== 'undefined' && window.SyTooth) ? window.SyTooth.chip(s.tooth_num) : 'سن ' + s.tooth_num) : ''].filter(Boolean).join(' · '), note: '', time: null, amount: r2(s.cost || 0) });
      });
      (data.payments || []).forEach(function (p) {
        if (rc(p) !== cur || String(p.date || '').slice(0, 10) !== day) return;
        var a = Number(p.amount || 0); if (!(a > 0)) return;
        var k = mKeyOrNone(p.method);
        if (k === NONE_KEY) { noM.count++; noM.total += a; }
        col.count++; col.total += a; add(col.byMethod, k, a);
        push(colI, k, { who: nm(N.patients, p.patient_id), pid: p.patient_id || null, what: '', note: p.notes || '', time: sameDay(p.created_at), amount: r2(a) });
        if (mIsCash(k)) cashIn += a;
      });
      (data.adjustments || []).forEach(function (x) {
        if (rc(x) !== cur || String(x.date || '').slice(0, 10) !== day) return;
        var a = Number(x.amount || 0); if (!(a > 0)) return;
        if (x.kind === 'refund') {                                                       /* M200: بطريقته؛ الفارغُ القديم ⇒ نقداً */
          var kr = mKeyLegacyCash(x.payment_method);
          ref.count++; ref.total += a; add(ref.byMethod, kr, a);
          push(refI, kr, { who: nm(N.patients, x.patient_id), pid: x.patient_id || null, what: '', note: x.note || '', time: null, amount: r2(a) });
          if (mIsCash(kr)) cashOut += a;
        }
        else if (x.kind === 'discount' || x.kind === 'write_off') {
          red.count++; red.total += a;
          redI.push({ who: nm(N.patients, x.patient_id), pid: x.patient_id || null, what: x.kind === 'discount' ? 'خصم' : 'إعدام دين', note: x.note || '', time: null, amount: r2(a) });
        }
      });
      (data.expenses || []).forEach(function (e) {
        if (rc(e) !== cur || String(e.date || '').slice(0, 10) !== day) return;
        var a = Number(e.amount || 0); if (!(a > 0)) return;
        var k = mKeyOrNone(e.payment_method);
        if (k === NONE_KEY) { noM.count++; noM.total += a; }
        var ei = { who: nm(N.cats, e.category_id) || 'مصروف', pid: null, what: '', note: [e.description, e.vendor].filter(Boolean).join(' — '), time: null, amount: r2(a) };
        if (mIsCash(k) && srcOutside(e.cash_source)) { exp.count++; exp.total += a; add(exp.byMethod, OUT_KEY, a); push(expI, OUT_KEY, ei); cashOutside += a; return; }
        exp.count++; exp.total += a; add(exp.byMethod, k, a); push(expI, k, ei);
        if (mIsCash(k)) cashOut += a;
      });
      (data.labPayments || []).forEach(function (l) {
        if (rc(l) !== cur || String(l.pay_date || '').slice(0, 10) !== day) return;
        var a = Number(l.amount || 0); if (!(a > 0)) return;
        var kl = mKeyLegacyCash(l.payment_method);                                        /* M200: بطريقتها؛ الفارغُ القديم ⇒ نقداً */
        lab.count++; lab.total += a;
        var li = { who: nm(N.labs, l.lab_id) || 'مخبر', pid: null, what: '', note: l.note || '', time: null, amount: r2(a) };
        if (mIsCash(kl) && srcOutside(l.cash_source)) { lab.outside += a; add(lab.byMethod, OUT_KEY, a); push(labI, OUT_KEY, li); cashOutside += a; return; }
        add(lab.byMethod, kl, a); push(labI, kl, li);
        if (mIsCash(kl)) cashOut += a;
      });
      (data.payouts || []).forEach(function (po) {
        if (rc(po) !== cur || localDayOf(po.paid_at) !== day) return;
        var a = Number(po.amount || 0); if (!(a > 0)) return;
        var k = mKeyOrNone(po.payment_method);
        if (k === NONE_KEY) { noM.count++; noM.total += a; }
        var pi = { who: nm(N.doctors, po.provider_id) || nm(N.employees, po.employee_id), pid: null, what: '', note: po.notes || '', time: po.paid_at || null, amount: r2(a) };
        if (mIsCash(k) && srcOutside(po.cash_source)) { pay.count++; pay.total += a; add(pay.byMethod, OUT_KEY, a); push(payI, OUT_KEY, pi); cashOutside += a; return; }
        pay.count++; pay.total += a; add(pay.byMethod, k, a); push(payI, k, pi);
        if (mIsCash(k)) cashOut += a;
      });

      var toList = function (bucket, I) {
        return Object.keys(bucket).map(function (k) { return { key: k, label: bucketLabel(k), total: r2(bucket[k]), items: (I && I[k]) || [] }; })
          .sort(function (a, b) { return b.total - a.total || String(a.label).localeCompare(String(b.label), 'ar'); });
      };
      var outTotal = exp.total + lab.total + pay.total + ref.total;
      var layer = {
        production: { count: prod.count, total: r2(prod.total), items: prodI },
        collected: { count: col.count, total: r2(col.total), byMethod: toList(col.byMethod, colI) },
        adjustments: { reductions: { count: red.count, total: r2(red.total), items: redI }, refunds: { count: ref.count, total: r2(ref.total), byMethod: toList(ref.byMethod, refI) } },
        outflow: { expenses: { count: exp.count, total: r2(exp.total), byMethod: toList(exp.byMethod, expI) },
                   labs: { count: lab.count, total: r2(lab.total), outside: r2(lab.outside), byMethod: toList(lab.byMethod, labI) },
                   payouts: { count: pay.count, total: r2(pay.total), byMethod: toList(pay.byMethod, payI) },
                   total: r2(outTotal) },
        net: { all: r2(col.total - outTotal), cashIn: r2(cashIn), cashOut: r2(cashOut), cash: r2(cashIn - cashOut), cashOutside: r2(cashOutside) },
        noMethod: { count: noM.count, total: r2(noM.total) }
      };
      var cl = closings[cur] || null;
      layer.closing = cl ? { id: cl.id, expected: r2(cl.expected), counted: r2(cl.counted), variance: r2(Number(cl.counted || 0) - Number(cl.expected || 0)), note: cl.note || '', closed_at: cl.closed_at || null,
        /* M200: أثرُ التعديل — تملؤه القاعدة (تريغر)، لا العميل */
        edited_at: cl.edited_at || null, edit_count: Number(cl.edit_count || 0), first_counted: cl.first_counted == null ? null : r2(cl.first_counted) } : null;
      layer.active = !!(prod.count || col.count || red.count || ref.count || exp.count || lab.count || pay.count || cl);
      out[cur] = layer;
    });
    return out;
  }

  /* ── التحميل: يومٌ واحد، كلُّ استعلامٍ بنطاق المالك؛ الجداولُ الغائبة (هجرةٌ لم تُطبَّق)
     تُتسامَح مصفوفةً فارغة، وأيُّ خطأٍ آخر ⇒ ok:false (كشفٌ ناقص أسوأ من لا كشف). ── */
  function migrationMissing(err) {
    var msg = ((err && err.message) || '') + ' ' + ((err && err.code) || '');
    return /relation .* does not exist|42P01|PGRST205|42703/i.test(msg);
  }
  /* v705: أسماءُ أصحاب حركات اليوم (مرضى · تصنيفاتُ مصروف · مخابر · أطباء · موظفون) — بالمعرّفات التي ظهرت فعلاً
     فقط، والعزلُ بسياسات القاعدة. أيُّ فشلٍ ⇒ خريطةٌ فارغة وتظهر الحركةُ بـ«—»؛ الأرقامُ لا تتأثّر. */
  async function loadNames(sb, data) {
    var out = { patients: {}, cats: {}, labs: {}, doctors: {}, employees: {} };
    try {
      var ids = function (lists) {
        var seen = {};
        lists.forEach(function (pair) { (pair[0] || []).forEach(function (r) { if (r && r[pair[1]]) seen[r[pair[1]]] = 1; }); });
        return Object.keys(seen).slice(0, 300);
      };
      var jobs = [
        ['patients', 'patients', 'id,name', ids([[data.sessions, 'patient_id'], [data.payments, 'patient_id'], [data.adjustments, 'patient_id']])],
        ['cats', 'expense_categories', 'id,name,icon', ids([[data.expenses, 'category_id']])],
        ['labs', 'labs', 'id,name', ids([[data.labPayments, 'lab_id']])],
        ['doctors', 'clinic_doctors', 'id,name', ids([[data.payouts, 'provider_id']])],
        ['employees', 'clinic_employees', 'id,name', ids([[data.payouts, 'employee_id']])]
      ].filter(function (j) { return j[3].length; });
      var rs = await Promise.all(jobs.map(function (j) { return sb.from(j[1]).select(j[2]).in('id', j[3]); }));
      rs.forEach(function (r, i) {
        if (!r || r.error) return;
        (r.data || []).forEach(function (row) {
          out[jobs[i][0]][row.id] = jobs[i][0] === 'cats' ? ((row.icon ? row.icon + ' ' : '') + (row.name || '')).trim() : (row.name || '');
        });
      });
    } catch (e) { console.warn('daysheet names (non-critical):', e); }
    return out;
  }
  async function load(sb, uid, day) {
    var data = { sessions: [], payments: [], adjustments: [], expenses: [], labPayments: [], payouts: [], closings: [] };
    var lo = widenStart(day), hi = widenEnd(day);
    try {
      var rs = await Promise.all([
        sb.from('ledger_sessions').select('id,patient_id,description,tooth_num,cost,status,currency,date,parent_id').eq('doctor_id', uid).eq('status', 'completed').eq('date', day),
        sb.from('ledger_payments').select('id,patient_id,amount,method,notes,created_at,currency,date').eq('doctor_id', uid).eq('date', day),
        sb.from('account_adjustments').select('id,patient_id,kind,amount,note,payment_method,currency,date').eq('doctor_id', uid).eq('date', day),
        sb.from('expenses').select('id,category_id,description,vendor,amount,payment_method,cash_source,currency,date').eq('owner_id', uid).eq('date', day),
        sb.from('lab_payments').select('id,lab_id,note,amount,payment_method,cash_source,currency,pay_date').eq('doctor_id', uid).eq('pay_date', day),
        sb.from('provider_payouts').select('id,provider_id,employee_id,notes,amount,payment_method,cash_source,currency,paid_at').eq('owner_id', uid).gte('paid_at', lo).lte('paid_at', hi),
        sb.from('day_closings').select('id,day,currency,expected,counted,note,closed_at,edited_at,edit_count,first_counted,first_expected').eq('owner_id', uid).eq('day', day)
      ]);
      var keys = ['sessions', 'payments', 'adjustments', 'expenses', 'labPayments', 'payouts', 'closings'];
      var core = { sessions: true, payments: true };
      for (var i = 0; i < rs.length; i++) {
        var r = rs[i];
        if (r.error) {
          if (core[keys[i]] || !migrationMissing(r.error)) { console.warn('daysheet load failed: ' + keys[i], r.error); return { ok: false, data: data }; }
          continue;
        }
        data[keys[i]] = r.data || [];
      }
      data.payouts = data.payouts.filter(function (po) { return localDayOf(po.paid_at) === day; });   /* قصٌّ محليٌّ صارم */
      data.names = await loadNames(sb, data);   /* v705: غير حرج — فشلُه لا يُسقط الكشف */
      return { ok: true, data: data };
    } catch (e) { console.warn('daysheet load exception', e); return { ok: false, data: data }; }
  }

  /* ── العرض ── fmt(n, cur) دالةُ الصفحة بعملة الطبقة */
  function fmtDay(ymd) {
    var p = String(ymd).split('-');
    return p.length === 3 ? (+p[2]) + '/' + (+p[1]) + '/' + p[0] : ymd;
  }
  function curName(cur) { return cur === 'USD' ? 'بالدولار' : 'بالليرة'; }
  /* v702: المبلغُ السالب داخل نصٍّ عربي كان يُرسم «1,100,000-» (الناقصُ محايدٌ فيلحق اتجاهَ الفقرة) ⇒ الرقمُ وحده
     يُعزل اتجاهاً (LRI…PDI) فيبقى «-1,100,000» والعملةُ بمكانها. الموجبُ لا يُمسّ حرفياً. */
  function isoNeg(fmt) {
    if (!fmt || fmt.__dsIso) return fmt;
    var f = function (n, cur) {
      var s = String(fmt(n, cur));
      return s.charAt(0) === '-' ? s.replace(/^-[0-9.,]*/, function (m) { return '\u2066' + m + '\u2069'; }) : s;
    };
    f.__dsIso = true;
    return f;
  }
  /* v702: المعدودُ بصيغته العربية («3 دفعات» لا «3 دفعة»، «دفعتان»، «دفعة واحدة») — والعددُ لا يُترك رقماً عارياً بجانب التسمية */
  var NOUN = {
    sess: ['لا جلسات منجزة', 'جلسة منجزة واحدة', 'جلستان منجزتان', 'جلسات منجزة', 'جلسة منجزة'],
    pay:  ['لا دفعات', 'دفعة واحدة', 'دفعتان', 'دفعات', 'دفعة'],
    exp:  ['', 'مصروف واحد', 'مصروفان', 'مصروفات', 'مصروفاً'],
    adj:  ['', 'تسوية واحدة', 'تسويتان', 'تسويات', 'تسوية'],
    ref:  ['', 'استرداد واحد', 'استردادان', 'استردادات', 'استرداداً']
  };
  function cntAr(n, kind) {
    var f = NOUN[kind]; n = Number(n || 0);
    if (!n) return f[0]; if (n === 1) return f[1]; if (n === 2) return f[2];
    var m = n % 100;
    return n + ' ' + ((m >= 3 && m <= 10) ? f[3] : f[4]);
  }
  /* v705: `x` اختياري = { key, n } ⇒ زرُّ «التفاصيل» يفتح/يطوي صفَّ الحركات تحته؛ `go` اختياري = رابطٌ لصفحة المصدر */
  function row(label, amt, cur, fmt, cls, sub, x, go) {
    var open = !!(x && _st.open && _st.open[x.key]);
    var btn = (x && x.n) ? ' <button type="button" class="ds-x ds-noprint" data-ds-x="' + x.key + '" aria-expanded="' + open + '" onclick="window.SyDentDaySheet.toggle(\'' + x.key + '\')">التفاصيل <span class="ds-x-c">' + (open ? '▴' : '▾') + '</span></button>' : '';
    var lnk = go ? ' <a class="ds-go ds-noprint" href="' + go.href + '">' + go.text + ' ←</a>' : '';
    return '<tr' + (cls ? ' class="' + cls + '"' : '') + '><td>' + label + (sub ? ' <span class="ds-sub">· ' + sub + '</span>' : '') + btn + lnk + '</td><td class="num">' + fmt(amt, cur) + '</td></tr>';
  }
  function fmtTime(ts) {
    var d = new Date(ts); if (!ts || isNaN(d.getTime())) return '';
    var hh = d.getHours(), ap = hh >= 12 ? 'PM' : 'AM'; hh = hh % 12 || 12;
    return '\u2066' + String(hh).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0') + ' ' + ap + '\u2069';
  }
  /* صفُّ التفاصيل: اسمٌ (رابطٌ لملفّ المريض إن وُجد) · ما تحته (إجراء/ملاحظة/وقت) · المبلغ. مطويٌّ افتراضياً، ويُطبع مفتوحاً دائماً. */
  function det(key, items, cur, fmt) {
    if (!items || !items.length) return '';
    var open = !!(_st.open && _st.open[key]);
    return '<tr class="ds-det" data-ds-det="' + key + '"' + (open ? '' : ' hidden') + '><td colspan="2"><div class="ds-det-list">' + items.map(function (it) {
      var who = it.who ? esc(it.who) : '—';
      if (it.pid) who = '<a href="patient-profile.html?id=' + encodeURIComponent(it.pid) + '">' + who + '</a>';
      var sub = [it.what, it.note].filter(Boolean).map(esc).concat(it.time ? [fmtTime(it.time)] : []).filter(Boolean).join(' · ');
      return '<div class="ds-det-i"><div class="ds-det-who">' + who + (sub ? '<span class="ds-det-sub">' + sub + '</span>' : '') + '</div><div class="ds-det-amt">' + fmt(it.amount, cur) + '</div></div>';
    }).join('') + '</div></td></tr>';
  }
  function xk(cur, sec, k) { return (cur + '-' + sec + '-' + (k || 'all')).replace(/[^A-Za-z0-9_-]/g, ''); }
  function methodRows(list, cur, fmt, sec, cls, indent) {
    return list.map(function (m) {
      var key = xk(cur, sec, m.key);
      return row(indent + esc(m.label), m.total, cur, fmt, cls, null, { key: key, n: (m.items || []).length }) + det(key, m.items, cur, fmt);
    }).join('');
  }
  function renderLayer(L, cur, fmt, day) {
    fmt = isoNeg(fmt);
    var IN1 = '&nbsp;&nbsp;↳ ', IN2 = '&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;· ';
    var dq = /^\d{4}-\d{2}-\d{2}$/.test(String(day || '')) ? '?from=' + day + '&to=' + day : '';
    var h = '<div class="ds-layer" data-ds-cur="' + cur + '">';
    h += '<div class="ds-cards">' +
      card('💎 إنتاج اليوم', fmt(L.production.total, cur), cntAr(L.production.count, 'sess'), 'blue') +
      card('💰 المقبوضات', fmt(L.collected.total, cur), cntAr(L.collected.count, 'pay'), 'green') +
      card('📤 الخارج', fmt(L.outflow.total, cur), 'مصروفات · مخابر · رواتب · استردادات', 'red') +
      card('💵 صافي الدرج نقداً', fmt(L.net.cash, cur), 'داخلٌ نقداً ' + fmt(L.net.cashIn, cur) + ' − خارجٌ من الدرج ' + fmt(L.net.cashOut, cur), L.net.cash >= 0 ? 'yellow' : 'red') +
    '</div>';
    h += '<div class="tbl-wrap"><table class="providers ds-table"><tbody>';
    if (L.production.count) {   /* v705: جلساتُ اليوم بأسماء مرضاها (كانت رقماً بالبطاقة فقط) */
      var kp = xk(cur, 'prod');
      h += row('<b>إنتاج اليوم</b>', L.production.total, cur, fmt, 'ds-head', cntAr(L.production.count, 'sess'), { key: kp, n: (L.production.items || []).length }) + det(kp, L.production.items, cur, fmt);
    }
    h += row('<b>المقبوضات حسب الطريقة</b>', L.collected.total, cur, fmt, 'ds-head', cntAr(L.collected.count, 'pay'));
    h += L.collected.byMethod.length ? methodRows(L.collected.byMethod, cur, fmt, 'pay', 'ds-m', IN1) : '<tr class="ds-m"><td colspan="2" class="ds-empty">لا دفعات</td></tr>';
    if (L.adjustments.reductions.count) {
      var kd = xk(cur, 'red');
      h += row('<b>خصم / إعدام</b>', L.adjustments.reductions.total, cur, fmt, 'ds-head', cntAr(L.adjustments.reductions.count, 'adj') + ' — تسويةُ ذمّة، لا تمسّ الصندوق', { key: kd, n: (L.adjustments.reductions.items || []).length }) + det(kd, L.adjustments.reductions.items, cur, fmt);
    }
    h += row('<b>الخارج</b>', L.outflow.total, cur, fmt, 'ds-head');
    if (L.outflow.expenses.count) { h += row(IN1 + 'مصروفات', L.outflow.expenses.total, cur, fmt, 'ds-m', cntAr(L.outflow.expenses.count, 'exp'), null, dq ? { href: 'expenses.html' + dq, text: 'فتح بالمصروفات' } : null); h += methodRows(L.outflow.expenses.byMethod, cur, fmt, 'exp', 'ds-m2', IN2); }
    if (L.outflow.labs.count)     { h += row(IN1 + 'دفعات مخابر', L.outflow.labs.total, cur, fmt, 'ds-m', cntAr(L.outflow.labs.count, 'pay'), null, null); h += methodRows(L.outflow.labs.byMethod, cur, fmt, 'lab', 'ds-m2', IN2); }
    if (L.outflow.payouts.count)  { h += row(IN1 + 'رواتب ودفعات أطباء', L.outflow.payouts.total, cur, fmt, 'ds-m', cntAr(L.outflow.payouts.count, 'pay'), null, dq ? { href: 'payouts.html' + dq, text: 'فتح بالرواتب' } : null); h += methodRows(L.outflow.payouts.byMethod, cur, fmt, 'po', 'ds-m2', IN2); }
    if (L.adjustments.refunds.count) { h += row(IN1 + 'استرداد للمريض', L.adjustments.refunds.total, cur, fmt, 'ds-m', cntAr(L.adjustments.refunds.count, 'ref'), null, null); h += methodRows(L.adjustments.refunds.byMethod, cur, fmt, 'ref', 'ds-m2', IN2); }
    if (!L.outflow.expenses.count && !L.outflow.labs.count && !L.outflow.payouts.count && !L.adjustments.refunds.count) h += '<tr class="ds-m"><td colspan="2" class="ds-empty">لا مدفوعات خارجة</td></tr>';
    h += row('<b>صافي حركة اليوم (كل الطرق)</b>', L.net.all, cur, fmt, 'ds-total');
    h += row('<b>صافي الدرج نقداً</b>', L.net.cash, cur, fmt, 'ds-total ds-cash');
    if (L.net.cashOutside > 0) h += row('نقداً من خارج الدرج', L.net.cashOutside, cur, fmt, 'ds-m2', 'خزنة · جيب الطبيب — مصروفٌ بالحسابات، لا يُخصم من الدرج');
    h += '</tbody></table></div>';
    if (L.noMethod && L.noMethod.count) {   /* v702: سببُ عدم تطابق الدرج يُقال صراحةً */
      h += '<div class="ds-flag">⚠️ ' + (L.noMethod.count === 1 ? 'حركةٌ واحدة' : (L.noMethod.count === 2 ? 'حركتان' : L.noMethod.count + (L.noMethod.count % 100 >= 3 && L.noMethod.count % 100 <= 10 ? ' حركات' : ' حركة'))) + ' بمجموع ' + fmt(L.noMethod.total, cur) +
        ' مسجَّلةٌ بلا طريقة دفع، فلم تُحتسب في «صافي الدرج نقداً». افتح الحركة من صفحتها (الرواتب · المصروفات · دفعات المريض) وحدِّد طريقة دفعها ليصحّ الإقفال.</div>';
    }
    h += renderClosing(L, cur, fmt);
    h += '</div>';
    return h;
  }
  /* إقفالُ الصندوق (M158): مُقفلٌ ⇒ اللقطةُ والفرق (+ «تعديل» للمالك)؛ مفتوحٌ ⇒ نموذجُ العدّ */
  function renderClosing(L, cur, fmt) {
    fmt = isoNeg(fmt);
    var c = L.closing;
    var h = '<div class="ds-close" data-ds-close="' + cur + '">';
    if (c) {
      var tone = Math.abs(c.variance) < 0.005 ? 'ok' : (c.variance > 0 ? 'over' : 'short');
      var vLbl = tone === 'ok' ? 'مطابق' : (tone === 'over' ? 'زيادة ' + fmt(c.variance, cur) : 'عجز ' + fmt(-c.variance, cur));
      h += '<div class="ds-close-head">🔒 الصندوق مُقفل <span class="ds-sub">' + esc(fmtStamp(c.closed_at)) + '</span></div>' +
        '<div class="ds-close-grid">' +
          '<div><div class="ds-lbl">المتوقّع وقت الإقفال</div><div class="ds-val-s">' + fmt(c.expected, cur) + '</div></div>' +
          '<div><div class="ds-lbl">المعدود</div><div class="ds-val-s">' + fmt(c.counted, cur) + '</div></div>' +
          '<div><div class="ds-lbl">الفرق</div><div class="ds-val-s ds-var-' + tone + '">' + vLbl + '</div></div>' +
        '</div>' +
        (c.note ? '<div class="ds-close-note">📝 ' + esc(c.note) + '</div>' : '') +
        (c.edit_count > 0 ? '<div class="ds-close-trail">✏️ عُدّل هذا الإقفال ' + timesAr(c.edit_count) + (c.edited_at ? ' — آخر تعديل ' + esc(fmtStamp(c.edited_at)) : '') +
          (c.first_counted != null && Math.abs(c.first_counted - c.counted) > 0.005 ? ' · المعدود عند الإقفال الأول: ' + fmt(c.first_counted, cur) : '') + '</div>' : '') +
        (Math.abs(c.expected - L.net.cash) > 0.005 ? '<div class="ds-close-warn">⚠️ الكشفُ اليوم يحسب ' + fmt(L.net.cash, cur) + ' — تغيّر الدفترُ بعد الإقفال؛ أعد الإقفال إن لزم.</div>' : '') +
        '<div class="ds-noprint"><button type="button" class="ds-qb" data-sub-write onclick="window.SyDentDaySheet.reopen(\'' + cur + '\')">✏️ تعديل الإقفال</button></div>';
    } else {
      /* v702: على الورق يُقال صراحةً إن اليوم لم يُقفل (كان يُطبع إطارٌ فارغ مكان النموذج) */
      h += '<div class="ds-printonly">🔓 الصندوق لم يُقفل لهذا اليوم — المتوقّع نقداً بالدرج: ' + fmt(L.net.cash, cur) + '</div>';
      h += '<div class="ds-noprint ds-close-form">' +
        '<div class="ds-close-head">🔒 إقفال الصندوق نقداً <span class="ds-sub">المتوقّع من الكشف: ' + fmt(L.net.cash, cur) + '</span></div>' +
        (L.net.cash < 0 ? '<div class="ds-close-warn">⚠️ المتوقّع بالسالب: خرج من الدرج نقداً أكثر مما دخله اليوم. إذا دُفع شيءٌ من خارج الدرج (خزنة · جيب الطبيب) فعدّل «مصدر النقد» بالدفعة نفسها؛ وإذا كان بالدرج رصيدٌ من أيامٍ سابقة فاكتب المعدود واذكر ذلك بالملاحظة.</div>' : '') +
        '<div class="ds-close-row">' +
          '<label>المعدود فعلاً<input type="number" inputmode="decimal" min="0" step="any" id="dsCounted_' + cur + '" placeholder="0"></label>' +
          '<label>ملاحظة<input type="text" maxlength="300" id="dsNote_' + cur + '" placeholder="اختياري"></label>' +
          '<button type="button" class="ds-qb ds-close-btn" data-sub-write onclick="window.SyDentDaySheet.close(\'' + cur + '\')">إقفال اليوم</button>' +
        '</div></div>';
    }
    h += '</div>';
    return h;
  }
  function timesAr(n) { return n === 1 ? 'مرةً واحدة' : (n === 2 ? 'مرتين' : (n <= 10 ? n + ' مرات' : n + ' مرة')); }
  function fmtStamp(ts) {
    if (!ts) return '';
    var d = new Date(ts); if (isNaN(d.getTime())) return '';
    var hh = d.getHours(), ap = hh >= 12 ? 'PM' : 'AM'; hh = hh % 12 || 12;
    /* v702: الوقتُ معزولُ الاتجاه (مرآةُ SyDT.time12 — v485): داخل نصٍّ عربي كان «04:23 PM» يُرسم «PM 04:23» */
    return fmtDay(ymdLocal(d)) + ' — \u2066' + String(hh).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0') + ' ' + ap + '\u2069';
  }
  function card(lbl, val, sub, tone) {
    return '<div class="ds-card ds-' + tone + '"><div class="ds-lbl">' + lbl + '</div><div class="ds-val">' + val + '</div><div class="ds-note">' + sub + '</div></div>';
  }
  function renderBody(res, day, fmt) {
    if (!res) return '<div class="ds-empty">تعذّر تحميل كشف اليوم — أعد المحاولة.</div>';
    var act = CURS.filter(function (c) { return res[c] && res[c].active; });
    if (!act.length) return '<div class="ds-empty">📭 لا حركة مالية بتاريخ ' + esc(fmtDay(day)) + '.</div>';
    var h = '';
    act.forEach(function (cur) {
      if (act.length > 1) h += '<div class="ds-curhead">' + curName(cur) + '</div>';
      h += renderLayer(res[cur], cur, fmt, day);
    });
    h += '<div class="ds-note-foot">الإنتاج = الجلسات المنجزة بتاريخ اليوم. المقبوضات = ما دخل الصندوق فعلاً بتاريخ اليوم بكل الطرق (المقدَّم منها يبقى مقبوضاً). ' +
         'صافي الدرج نقداً = الداخل بطريقة «نقداً» − الخارج بطريقة «نقداً» من الدرج (مصروفات · مخابر · رواتب · استردادات، كلٌّ بطريقته المسجَّلة). المدفوع نقداً «من خارج الدرج» (خزنة · جيب الطبيب) مصروفٌ بالحسابات ولا يُخصم من الدرج. رقم تشغيلي لا يدخل صافي الربح.</div>';
    return h;
  }
  /* v1009: الكشفُ قائمةٌ منسدلة (قرار المالك 14/12 — «عملي يا dropdown»): <details> أصلية مطويةٌ افتراضياً متل
     «📈 الاتجاه الشهري» · وهي مطوية يبقى برأسها «المقبوضات · صافي الدرج نقداً» · آخرُ حالة تُحفظ على الجهاز
     (localStorage، فشلُه لا يمنع شيئاً) · التحديثُ اللحظي وتبديلُ اليوم لا يطويانها · الرابطُ ?ds= يفتحها لهذه الزيارة فقط. */
  var FOLD_KEY = 'sydent.daysheet.open';
  function foldSaved() { try { return window.localStorage && window.localStorage.getItem(FOLD_KEY) === '1'; } catch (e) { return false; } }
  function miniHtml(res, fmt) {
    if (res === undefined) return '⏳';
    if (!res) return '';
    var act = CURS.filter(function (c) { return res[c] && res[c].active; });
    if (!act.length) return '<span>لا حركة مالية</span>';
    fmt = isoNeg(fmt);
    return act.map(function (cur) {
      var L = res[cur];
      return '<span class="ds-mini-i"><span>المقبوضات</span> <b class="ds-mini-v">' + fmt(L.collected.total, cur) + '</b></span>' +
             '<span class="ds-mini-i"><span>صافي الدرج نقداً</span> <b class="ds-mini-v' + (L.net.cash < 0 ? ' ds-mini-neg' : '') + '">' + fmt(L.net.cash, cur) + '</b></span>';
    }).join('');
  }
  function paintMini(res) {
    var m = (typeof document !== 'undefined' && document.getElementById) ? document.getElementById('dsMini') : null;
    if (m) m.innerHTML = miniHtml(res, _st.fmt);
  }
  /* نداءُ ontoggle: يحفظ فقط تغييراً فعلياً من المستخدم (الرسمُ والفتحُ البرمجي يوافقان الحالةَ فلا يُحفظان) */
  function fold(v) {
    v = !!v;
    if (v === _st.isOpen) return;
    _st.isOpen = v;
    try { if (window.localStorage) window.localStorage.setItem(FOLD_KEY, v ? '1' : '0'); } catch (e) {}
  }
  function expand() {
    _st.isOpen = true;
    var sec = (typeof document !== 'undefined' && document.getElementById) ? document.getElementById('daySheetSection') : null;
    if (sec && !sec.open) sec.open = true;
  }
  function renderSection(day, bodyHtml, mini) {
    var t = todayYmd(), y = shiftYmd(t, -1);   /* v702: الزرُّ المطابق لليوم المعروض يتلوّن؛ التاريخُ القادم غيرُ متاح */
    return '<details class="section ds-section" id="daySheetSection"' + (_st.isOpen ? ' open' : '') + ' ontoggle="window.SyDentDaySheet.fold(this.open)">' +
      '<summary class="ds-sum">' +
        '<h2>🧾 كشف اليوم <span class="count">' + esc(fmtDay(day)) + '</span></h2>' +
        '<span class="ds-mini" id="dsMini">' + (mini == null ? '' : mini) + '</span>' +
      '</summary>' +
      '<div class="ds-head-row">' +
        '<div class="ds-ctl">' +
          '<input type="date" id="dsDate" value="' + esc(day) + '" max="' + esc(t) + '" aria-label="تاريخ الكشف" onchange="window.SyDentDaySheet.pick(this.value)">' +
          '<button type="button" class="ds-qb' + (day === t ? ' on' : '') + '" aria-pressed="' + (day === t) + '" onclick="window.SyDentDaySheet.pick(\'today\')">اليوم</button>' +
          '<button type="button" class="ds-qb' + (day === y ? ' on' : '') + '" aria-pressed="' + (day === y) + '" onclick="window.SyDentDaySheet.pick(\'yesterday\')">أمس</button>' +
          '<button type="button" class="ds-qb" onclick="window.SyDentDaySheet.print()">🖨️ طباعة</button>' +
        '</div>' +
      '</div>' +
      '<div id="dsBody">' + bodyHtml + '</div>' +
    '</details>';
  }

  /* ── التركيب على الصفحة ── */
  var _st = { host: null, sb: null, uid: null, fmt: null, day: null, res: null, inFlight: false, seq: 0, editing: {}, open: {}, isOpen: foldSaved() };
  async function mount(host, sb, uid, fmt) {
    _st.host = host; _st.sb = sb; _st.uid = uid; _st.fmt = fmt;
    await pick(todayYmd());
  }
  async function pick(v) {
    if (!_st.host) return;
    var day = v === 'today' ? todayYmd() : (v === 'yesterday' ? shiftYmd(todayYmd(), -1) : String(v || '').slice(0, 10));
    if (!/^\d{4}-\d{2}-\d{2}$/.test(day)) return;
    if (day > todayYmd()) {   /* v702: لا كشفَ ليومٍ لم يأتِ — يُعرض اليوم ويُقال ذلك */
      day = todayYmd();
      if (window.showToast) window.showToast('ℹ️ لا كشف لتاريخٍ قادم — عُرض كشف اليوم');
    }
    if (day !== _st.day) _st.open = {};   /* v705: التفاصيلُ المفتوحة تخصّ يومها */
    _st.day = day; _st.editing = {};
    var seq = ++_st.seq;
    _st.host.innerHTML = renderSection(day, '<div class="ds-empty">⏳ جارٍ التحميل…</div>', miniHtml(undefined));
    var r = await load(_st.sb, _st.uid, day);
    if (seq !== _st.seq) return;                                   /* حارسُ التزامن: آخرُ اختيارٍ يفوز */
    _st.res = r.ok ? compute(r.data, day) : null;
    var body = document.getElementById('dsBody');
    if (body) body.innerHTML = renderBody(_st.res, day, _st.fmt);
    paintMini(_st.res);
  }
  /* ── v702: ما كتبه المستخدم بنموذج الإقفال يُحفظ عبر أيِّ إعادة رسم (تحديثٌ لحظي · فحصُ ما قبل الإقفال) ── */
  function formSnapshot() {
    var snap = { focus: null };
    var ae = (typeof document !== 'undefined' && document.activeElement) || null;
    CURS.forEach(function (cur) {
      var c = document.getElementById('dsCounted_' + cur), n = document.getElementById('dsNote_' + cur);
      if (c || n) snap[cur] = { counted: c ? c.value : '', note: n ? n.value : '' };
      if (ae && (ae === c || ae === n)) snap.focus = ae.id;
    });
    return snap;
  }
  function formRestore(snap) {
    if (!snap) return;
    CURS.forEach(function (cur) {
      if (!snap[cur]) return;
      var c = document.getElementById('dsCounted_' + cur), n = document.getElementById('dsNote_' + cur);
      if (c && snap[cur].counted !== '') c.value = snap[cur].counted;
      if (n && snap[cur].note !== '') n.value = snap[cur].note;
    });
    if (snap.focus) { var f = document.getElementById(snap.focus); if (f && f.focus) { try { f.focus(); } catch (e) {} } }
  }
  /* يرسم نتيجةً جديدة لليوم المعروض بلا وميض، ويُبقي نموذجَ «تعديل الإقفال» مفتوحاً إن كان مفتوحاً */
  function applyResult(res, day) {
    var body = document.getElementById('dsBody');
    var snap = formSnapshot(), editing = _st.editing || {};
    _st.res = res;
    if (!body) return;
    body.innerHTML = renderBody(res, day, _st.fmt);
    paintMini(res);
    CURS.forEach(function (cur) { if (editing[cur] && res && res[cur] && res[cur].closing) openEditForm(cur); });
    formRestore(snap);
  }
  /* تحديثٌ صامت (SyLive بصفحة المحاسبة): دفعةٌ/مصروفٌ سُجّل من جهازٍ أو تبويبٍ آخر ⇒ الكشفُ يلحق بلا إعادة تحميل.
     فشلُ التحميل الصامت يُبقي آخرَ كشفٍ سليم (لا يستبدله برسالة خطأ)؛ واختيارُ يومٍ أثناء الطيران يفوز. */
  async function refresh() {
    if (!_st.host || !_st.day || _closeBusy) return false;
    var day = _st.day, seq = _st.seq;
    var r = await load(_st.sb, _st.uid, day);
    if (seq !== _st.seq || day !== _st.day || _closeBusy) return false;
    if (!r.ok) return false;
    applyResult(compute(r.data, day), day);
    return true;
  }
  /* v705: فتحُ/طيُّ تفاصيل سطر — بلا إعادة رسم، والحالةُ تُحفظ فتبقى مفتوحةً عبر التحديث اللحظي */
  function toggle(key) {
    key = String(key || '').replace(/[^A-Za-z0-9_-]/g, '');
    if (!key) return;
    var open = !_st.open[key];
    _st.open[key] = open;
    var tr = document.querySelector('tr[data-ds-det="' + key + '"]'), b = document.querySelector('button[data-ds-x="' + key + '"]');
    if (tr) { if (open) tr.removeAttribute('hidden'); else tr.setAttribute('hidden', ''); }
    if (b) { b.setAttribute('aria-expanded', String(open)); var c = b.querySelector('.ds-x-c'); if (c) c.textContent = open ? '▴' : '▾'; }
  }
  /* v702: بياناتُ رأس الورقة المطبوعة (اسمُ العيادة) — تضبطها الصفحة؛ غيابُها لا يمنع الطباعة */
  function setMeta(m) { _st.meta = { clinic: m && m.clinic ? String(m.clinic).trim().slice(0, 120) : '' }; }
  function print() {
    var sec = document.getElementById('daySheetSection');
    if (!sec || !_st.day) return;
    var body = document.getElementById('dsBody');
    var w = window.open('', '_blank', 'width=900,height=700');
    if (!w) { if (window.showToast) window.showToast('⚠️ افتح صلاحيات النوافذ المنبثقة'); return; }
    w.document.write('<!DOCTYPE html><html lang="ar" dir="rtl"><head><meta charset="UTF-8">' +
      '<title>كشف اليوم ' + esc(fmtDay(_st.day)) + '</title>' +
      '<link href="/fonts/noto-kufi-arabic.css" rel="stylesheet">' +
      '<style>body{margin:0;padding:24px;font-family:"Noto Kufi Arabic",sans-serif;color:#111;font-size:13px;}h1{font-size:18px;margin:0 0 4px;}.ds-ph-clinic{font-size:15px;font-weight:800;margin:0 0 6px;padding-bottom:6px;border-bottom:2px solid #333;}.ds-ph-meta{font-size:11px;color:#666;}@page{margin:12mm;}' +
      '.ds-cards{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px;margin:12px 0;}.ds-card{border:1px solid #bbb;border-radius:8px;padding:8px;}.ds-lbl{font-size:11px;color:#555;}.ds-val{font-size:15px;font-weight:800;}.ds-note{font-size:10px;color:#666;}' +
      'table{width:100%;border-collapse:collapse;margin-top:6px;}td{padding:5px 8px;border-bottom:1px solid #ddd;}td.num{text-align:left;white-space:nowrap;}tr.ds-head td{background:#f3f3f3;}tr.ds-total td{font-weight:800;border-top:2px solid #333;}tr.ds-m2 td{color:#555;}' +
      '.ds-noprint{display:none;}.ds-printonly{display:block;font-weight:700;}tr.ds-det[hidden]{display:table-row;}tr.ds-det td{padding:0 8px 8px 24px;border-bottom:1px solid #ddd;}.ds-det-i{display:flex;justify-content:space-between;gap:12px;padding:3px 0;border-bottom:1px dotted #ccc;font-size:11px;}.ds-det-i:last-child{border-bottom:0;}.ds-det-sub{display:block;font-size:10px;color:#666;}.ds-det-amt{white-space:nowrap;}.ds-det-who a{color:inherit;text-decoration:none;}.ds-close{margin-top:10px;border:1px solid #bbb;border-radius:8px;padding:8px;}.ds-close-grid{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;}.ds-val-s{font-weight:800;}.ds-sub{font-size:10px;color:#666;}.ds-curhead{font-weight:800;margin:14px 0 4px;font-size:14px;}.ds-note-foot{font-size:10px;color:#555;margin-top:12px;line-height:1.6;}.ds-close-trail,.ds-close-note{font-size:10px;color:#555;margin-top:6px;}.ds-flag{margin-top:8px;padding:6px 8px;border:1px solid #999;border-radius:6px;font-size:11px;}.ds-empty{padding:12px;color:#555;}</style>' +
      '</head><body>' + (_st.meta && _st.meta.clinic ? '<div class="ds-ph-clinic">' + esc(_st.meta.clinic) + '</div>' : '') +
      '<h1>🧾 كشف اليوم — ' + esc(fmtDay(_st.day)) + '</h1>' +
      '<div class="ds-ph-meta">طُبع: ' + esc(fmtStamp(new Date().toISOString())) + '</div>' +
      (body ? body.innerHTML : '') + '</body></html>');
    w.document.close();
    setTimeout(function () { w.print(); }, 600);
  }

  /* الكتابةُ الوحيدة: upsert صفِّ الإقفال (المالك · اليوم · العملة) — محروسةٌ بوضع القراءة */
  var _closeBusy = false;
  async function close(cur) {
    if (window.SyDentSub && window.SyDentSub.blockReadOnly && window.SyDentSub.blockReadOnly()) return;
    if (_closeBusy || !_st.res || !_st.res[cur] || !_st.day) return;
    var L = _st.res[cur];
    var inp = document.getElementById('dsCounted_' + cur), noteEl = document.getElementById('dsNote_' + cur);
    var counted = inp ? parseFloat(inp.value) : NaN;
    if (!isFinite(counted) || counted < 0) { if (window.showToast) window.showToast('⚠️ أدخل المبلغ المعدود'); return; }
    var note = noteEl ? String(noteEl.value || '').trim().slice(0, 300) : '';
    _closeBusy = true;
    try {
      /* v702: الإقفالُ لقطةٌ للمساءلة ⇒ يُبنى على الدفتر الآن لا على ما رُسم قبل دقائق. إن تحرّك اليومُ
         (دفعةٌ من جهازٍ آخر) أو أُقفل من جهازٍ آخر: يُعاد الرسمُ بالأرقام الجديدة ويُطلب التأكيدُ من جديد — لا كتابة. */
      var fr = await load(_st.sb, _st.uid, _st.day);
      if (!fr.ok) { if (window.showToast) window.showToast('⚠️ تعذّر التحقق من حركة اليوم — تحقّق من الاتصال وأعد المحاولة'); return; }
      var fresh = compute(fr.data, _st.day), FL = fresh[cur];
      var closedElsewhere = !!(FL.closing && !L.closing);
      if (closedElsewhere || Math.abs(FL.net.cash - L.net.cash) > 0.005) {
        if (closedElsewhere) _st.editing[cur] = false;
        applyResult(fresh, _st.day);
        if (window.showToast) window.showToast(closedElsewhere
          ? 'ℹ️ هذا اليوم أُقفل للتوّ من جهازٍ آخر — راجع الإقفال المعروض'
          : 'ℹ️ تغيّرت حركة اليوم — المتوقّع صار ' + _st.fmt(FL.net.cash, cur) + '. راجع الرقم ثم اضغط «إقفال اليوم» مجدداً');
        return;
      }
      /* M165: متوقَّعٌ سالب = دفعةٌ نقدية مسجّلة «من الدرج» أكبر من داخله — غالباً مصدرُها خطأ.
         لا منع (قد يكون بالدرج رصيدٌ سابق)، لكن تأكيدٌ صريح قبل حفظ «زيادة» محسوبة على سالب. */
      if (L.net.cash < 0) {
        var dlg = window.SyDialog;
        var go = dlg && dlg.confirm ? await dlg.confirm({ message: '⚠️ المتوقّع بالدرج سالب (' + _st.fmt(L.net.cash, cur) + ').\n\nغالباً دفعةٌ نقدية (راتب · مصروف · مخبر) دُفعت من خارج الدرج ومسجّلة «من الدرج». عدّل «مصدر النقد» بالدفعة ثم أقفل.\n\nهل تريد الإقفال رغم ذلك (رصيدٌ سابق بالدرج)؟' }) : false;
        if (!go) return;
      }
      var res = await _st.sb.from('day_closings')
        .upsert({ owner_id: _st.uid, day: _st.day, currency: cur, expected: L.net.cash, counted: counted, note: note || null, closed_at: new Date().toISOString() }, { onConflict: 'owner_id,day,currency' })
        .select().single();
      if (res.error) { if (window.showToast) window.showToast('⚠️ فشل الإقفال: ' + (res.error.message || '')); return; }
      if (window.showToast) window.showToast(L.closing ? '✅ عُدّل الإقفال وسُجّل التعديل' : '✅ أُقفل الصندوق');
      logClosing(cur, L, counted, note, res.data);
      _st.editing[cur] = false;
      await pick(_st.day);
    } catch (e) { if (window.showToast) window.showToast('⚠️ فشل الإقفال'); }
    finally { _closeBusy = false; }
  }
  /* v702: كلُّ إقفالٍ وكلُّ تعديلٍ عليه يُكتب بسجلّ النشاط (من · متى · من كم إلى كم) — لا إقفالَ يتبدّل بصمت */
  function logClosing(cur, L, counted, note, row) {
    try {
      if (!window.logAudit) return;
      var prev = L.closing, f = _st.fmt, dayTxt = fmtDay(_st.day), diff = r2(counted - L.net.cash);
      var verdict = Math.abs(diff) < 0.005 ? 'مطابق' : (diff > 0 ? 'زيادة ' + f(diff, cur) : 'عجز ' + f(-diff, cur));
      var nv = { day: _st.day, currency: cur, expected: L.net.cash, counted: counted, note: note || null };
      if (prev) {
        window.logAudit('day_closing.edit', { entityType: 'day_closing', entityId: (row && row.id) || prev.id || null,
          description: 'تعديل إقفال صندوق يوم ' + dayTxt + ': المعدود من ' + f(prev.counted, cur) + ' إلى ' + f(counted, cur) + ' · المتوقّع ' + f(L.net.cash, cur) + ' · ' + verdict,
          oldValue: { day: _st.day, currency: cur, expected: prev.expected, counted: prev.counted, note: prev.note || null }, newValue: nv });
      } else {
        window.logAudit('day_closing.create', { entityType: 'day_closing', entityId: (row && row.id) || null,
          description: 'إقفال صندوق يوم ' + dayTxt + ': المتوقّع ' + f(L.net.cash, cur) + ' · المعدود ' + f(counted, cur) + ' · ' + verdict, newValue: nv });
      }
    } catch (e) { console.warn('daysheet audit (non-critical):', e); }
  }
  /* «تعديل» = فتحُ النموذج مسبقاً بالقيم المحفوظة؛ الحفظُ يمرّ بـclose (upsert على الصف نفسه) */
  function reopen(cur) {
    if (window.SyDentSub && window.SyDentSub.blockReadOnly && window.SyDentSub.blockReadOnly()) return;
    if (!_st.res || !_st.res[cur]) return;
    _st.editing[cur] = true;
    openEditForm(cur);
  }
  function openEditForm(cur) {
    var L = _st.res && _st.res[cur]; if (!L) return;
    var prev = L.closing;
    var box = document.querySelector('.ds-close[data-ds-close="' + cur + '"]');
    if (!box) return;
    L.closing = null;
    box.outerHTML = renderClosing(L, cur, _st.fmt);
    L.closing = prev;
    var inp = document.getElementById('dsCounted_' + cur), noteEl = document.getElementById('dsNote_' + cur);
    if (inp && prev) inp.value = prev.counted;
    if (noteEl && prev) noteEl.value = prev.note || '';
  }

  window.SyDentDaySheet = {
    cntAr: cntAr, compute: compute, load: load, renderBody: renderBody, renderSection: renderSection, renderClosing: renderClosing,
    mount: mount, pick: pick, refresh: refresh, toggle: toggle, fold: fold, expand: expand, miniHtml: miniHtml, setMeta: setMeta, print: print, close: close, reopen: reopen,
    localDayOf: localDayOf, shiftYmd: shiftYmd, todayYmd: todayYmd
  };
})();
/* SYDENT_DAYSHEET_END */
