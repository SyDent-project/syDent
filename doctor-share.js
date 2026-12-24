/* doctor-share.js (24/12/2026) — window.SyDoctorShare: حصّةُ الطبيب على الأسس الأربعة من مصدرٍ واحد.
   تستهلكه تقاريرُ الأطباء (provider-reports.html) وصفحةُ الرواتب (payouts.html): كلُّ أساسٍ يعطي الرقمَ نفسه بالصفحتين.

   الحصّةُ مجموعُ حركاتٍ مؤرَّخة (rows) — كلُّ حركةٍ × النسبةِ السارية بتاريخ **جلستها** — فتقطيعُ الفترات لا يغيّر المجموع:
     إنتاج            : سعرُ كل جلسة بتاريخها
     صافٍ             : + كلُّ مخبرٍ (سالباً) بتاريخ إرساله
     تحصيل            : كلُّ توزيعٍ مكتسب بتاريخ دفعته − ما استردّه المريضُ منه بتاريخ الاسترداد
     تحصيل بعد المخبر : مثلُه، والمقبوضُ يسدّ مخبرَ جلسته أولاً (قرارُ المالك 14/12/2026)
   الخصومات («مَن يتحمّل») خارج هذا الملف: SyDentDiscounts بـsupabase-init.js.

   الاستردادُ مسجَّلٌ على المريض بلا جلسة: يأكل رصيدَه غيرَ المكتسب أولاً (مرآةُ بطاقة المريض)، والباقي يُنسب لآخر
   ما قُبض منه قبل الاسترداد (الأحدثُ أولاً) — فينقص من حصّة طبيبِ تلك الجلسة.
   قراءةٌ بحتة: لا كتابة، ولا مساس بـFIFO/payment_splits/realloc. */
(function () {
  'use strict';
  var KEY = 'sydent_pr_basis', CH = 150;
  var BASES = ['production', 'net', 'collection', 'collection_net'];

  function norm(b) { return BASES.indexOf(b) >= 0 ? b : 'production'; }
  function saved() { try { return norm(localStorage.getItem(KEY)); } catch (e) { return 'production'; } }
  function save(b) { try { localStorage.setItem(KEY, norm(b)); } catch (e) {} }
  // اسمُ الأساس بمكانٍ واحد — long = «الصافي بعد المخبر» بدل «الصافي»
  function label(b, long) {
    if (b === 'production') return 'الإنتاج';
    if (b === 'net') return long ? 'الصافي بعد المخبر' : 'الصافي';
    if (b === 'collection_net') return 'التحصيل بعد المخبر';
    return 'التحصيل';
  }
  function isCash(b) { return b === 'collection' || b === 'collection_net'; }
  function _rowCur(r) { return (r && r.currency === 'USD') ? 'USD' : 'SYP'; }
  function _n(v) { return Number(v) || 0; }
  function _pad(n) { return (n < 10 ? '0' : '') + n; }
  function localDay(ts) {   // timestamptz ⇒ يومٌ محلي (لا slice(0,10))
    var d = ts ? new Date(ts) : null;
    if (!d || isNaN(d.getTime())) return '';
    return d.getFullYear() + '-' + _pad(d.getMonth() + 1) + '-' + _pad(d.getDate());
  }
  // ترتيبُ المقبوض: تاريخُ الدفعة ← إنشاؤها ← معرّفُ التوزيع
  function _cmpPaid(a, b) {
    var k = ['date', 'created_at', 'id'];
    for (var i = 0; i < k.length; i++) {
      var x = String(a[k[i]] || ''), y = String(b[k[i]] || '');
      if (x !== y) return x < y ? -1 : 1;
    }
    return 0;
  }

  // ── «المقبوض يسدّ المخبر أولاً» ──
  // طلبٌ مربوطٌ بجلسةٍ سعرُها > 0 وبعملتها ⇒ يُخصم مما يُقبض عنها؛ وغيرُه كاملاً بتاريخ إرساله.
  function labFollowsPay(sessMap, lo) {
    var s = (sessMap && lo && lo.session_id) ? sessMap[lo.session_id] : null;
    return !!s && s.cost > 0 && _rowCur(lo) === s.cur;
  }
  // دالةٌ نقيّة: sess (كما يبنيه buildLink) + كلُّ التوزيعات المكتسبة لجلساته بكل تاريخ
  // [{ id, session_id, amount, currency, date, created_at }] ⇒ { split_id: خصمُ المخبر منه }.
  function splitDeductions(sess, rows) {
    var bySess = {}, out = {};
    (rows || []).forEach(function(r){
      var s = sess[r.session_id];
      if (!s || !(s.cost > 0) || !(s.lab > 0) || _rowCur(r) !== s.cur) return;
      (bySess[r.session_id] = bySess[r.session_id] || []).push(r);
    });
    Object.keys(bySess).forEach(function(sid){
      var left = sess[sid].lab;
      bySess[sid].sort(_cmpPaid).forEach(function(r){
        var amt = Math.max(0, _n(r.amount));
        var take = Math.min(amt, Math.max(0, left));
        if (take > 0) { out[r.id] = take; left -= take; }   // cur-ok: صفوفُ الجلسة الواحدة مقصورةٌ على عملتها عند الجمع (_rowCur(r) === s.cur أعلاه)
      });
    });
    return out;
  }

  // ── القراءة ──
  async function _fetchAll(build) {   // صفحاتُ 1000 بترتيب id (قاعدة #630) — الخطأُ يُرمى
    var PAGE = 1000, out = [], off = 0;
    for (;;) {
      var res = await build().order('id').range(off, off + PAGE - 1);
      if (res.error) throw res.error;
      var rows = res.data || [];
      out = out.concat(rows);
      if (rows.length < PAGE) return out;
      off += PAGE;
    }
  }
  function _chunks(ids) { var out = []; for (var i = 0; i < ids.length; i += CH) out.push(ids.slice(i, i + CH)); return out; }
  async function _pool(list, fn) {   // حتى 4 طلباتٍ متوازية — «ما قبل الفترة» قد يمتد سنوات
    var idx = 0, res = [];
    async function worker(){ while (idx < list.length) { var k = idx++; res[k] = await fn(list[k]); } }
    var ws = []; for (var w = 0; w < Math.min(4, list.length); w++) ws.push(worker());
    await Promise.all(ws);
    return res;
  }
  // يبني ربطَ الجلسات بمخابرها لسياقٍ واحد: سعرُ كل جلسة وعملتُها ومخابرُها المُرسَلة وتوزيعاتُها المكتسبة بكل تاريخ.
  // كلُّها من القاعدة لا من النافذة ⇒ كلُّ الفترات تبني للجلسة الواحدة الرقمَ نفسه. أيُّ خطأٍ يُرمى (المستدعي يُعلنه).
  async function buildLink(sb, uid, splits, labs, takes) {
    var set = {};
    [splits, labs, takes].forEach(function(list){ (list || []).forEach(function(r){ if (r.session_id) set[r.session_id] = 1; }); });
    var parts = _chunks(Object.keys(set));
    var sessRows = await _pool(parts, function(ids){
      return _fetchAll(function(){
        return sb.from('ledger_sessions').select('id,cost,currency').eq('doctor_id', uid).in('id', ids);
      });
    });
    // المُرسَل فقط (date_sent ≠ null ⇔ ليست مسودّة — قيدُ lab_orders_draft_no_date_sent)، بلا المرفوض.
    var labRows = await _pool(parts, function(ids){
      return _fetchAll(function(){
        return sb.from('lab_orders').select('id,session_id,cost,currency')
          .eq('doctor_id', uid).neq('status', 'rejected').not('date_sent', 'is', null).in('session_id', ids);
      });
    });
    // كلُّ التوزيعات المكتسبة على هذه الجلسات بكل تاريخ، بتاريخ دفعتها — ترتيبُ «المقبوض يسدّ المخبر أولاً».
    var splitRows = await _pool(parts, function(ids){
      return _fetchAll(function(){
        return sb.from('payment_splits').select('id,session_id,amount,currency,ledger_payments!inner(date,created_at)')
          .eq('doctor_id', uid).eq('is_unearned', false).in('session_id', ids);
      });
    });
    var sess = {}, flat = [];
    sessRows.forEach(function(rows){ rows.forEach(function(r){ sess[r.id] = { cost: _n(r.cost), cur: _rowCur(r), lab: 0 }; }); });
    labRows.forEach(function(rows){ rows.forEach(function(lo){
      var s = sess[lo.session_id];
      if (s && _rowCur(lo) === s.cur) s.lab += _n(lo.cost);
    }); });
    splitRows.forEach(function(rows){ rows.forEach(function(sp){
      var lp = sp.ledger_payments || {};
      flat.push({ id: sp.id, session_id: sp.session_id, amount: sp.amount, currency: sp.currency, date: lp.date || '', created_at: lp.created_at || '' });
    }); });
    return { sess: sess, spDed: splitDeductions(sess, flat) };
  }

  // ── استردادُ المرضى ──
  // نقيّة: refunds [{id, patient_id, amount, currency, date, created_at}] + كلُّ توزيعات أولئك المرضى
  // [{id, patient_id, session_id, provider_id, amount, currency, earned, date, created_at, sdate}]
  // ⇒ ما نقص من مقبوض كل طبيب: [{refund_id, patient_id, provider_id, session_id, split_id, split_amount, before, amount, currency, date, sdate}]
  function refundTakes(refunds, splits) {
    var by = {}, out = [];
    var box = function(r){ var k = r.patient_id + '|' + _rowCur(r); return (by[k] = by[k] || { un: 0, sp: [], rf: [] }); };
    (splits || []).forEach(function(s){
      var a = Math.max(0, _n(s.amount)); if (!a) return;
      if (s.earned) box(s).sp.push({ s: s, amt: a, used: 0 }); else box(s).un += a;
    });
    (refunds || []).forEach(function(r){ if (r.patient_id && _n(r.amount) > 0) box(r).rf.push(r); });
    Object.keys(by).forEach(function(k){
      var b = by[k];
      if (!b.rf.length) return;
      b.sp.sort(function(x, y){ return _cmpPaid(y.s, x.s); });   // الأحدثُ أولاً
      b.rf.sort(_cmpPaid).forEach(function(r){
        var left = _n(r.amount), free = Math.min(left, b.un);
        b.un -= free; left -= free;
        // ما قُبض قبل الاسترداد أولاً، ثم ما بعده (لا يضيع باقٍ)
        [true, false].forEach(function(before){
          b.sp.forEach(function(x){
            if (left <= 0.004 || (String(x.s.date || '') <= String(r.date || '')) !== before) return;
            var take = Math.min(left, x.amt - x.used);
            if (take <= 0.004) return;
            out.push({ refund_id: r.id, patient_id: r.patient_id, provider_id: x.s.provider_id || null, session_id: x.s.session_id, split_id: x.s.id,
                       split_amount: x.amt, before: x.used, amount: take, currency: _rowCur(r), date: r.date || '', sdate: x.s.sdate || x.s.date || '' });
            x.used += take; left -= take;
          });
        });
      });
    });
    return out;
  }
  // ما ينقص من أساس الحساب بهذا الاسترداد: بالتحصيل كلُّه؛ وبعد المخبر ما كان فوق المخبر من ذلك المبلغ وحده
  function refundBase(t, basis, spDed) {
    if (basis !== 'collection_net') return _n(t.amount);
    var ded = (spDed && spDed[t.split_id]) || 0;
    return Math.min(_n(t.amount), Math.max(0, _n(t.split_amount) - ded - _n(t.before)));
  }
  async function loadRefunds(sb, uid) {
    var refunds = await _fetchAll(function(){
      return sb.from('account_adjustments').select('id,patient_id,amount,currency,date,created_at').eq('doctor_id', uid).eq('kind', 'refund');
    });
    if (!refunds.length) return [];
    var pset = {}; refunds.forEach(function(r){ if (r.patient_id) pset[r.patient_id] = 1; });
    var parts = await _pool(_chunks(Object.keys(pset)), function(ids){
      return _fetchAll(function(){
        return sb.from('payment_splits')
          .select('id,patient_id,session_id,provider_id,amount,is_unearned,currency,ledger_payments!inner(date,created_at),ledger_sessions(status,date)')
          .eq('doctor_id', uid).in('patient_id', ids);
      });
    });
    var splits = [];
    parts.forEach(function(rows){ rows.forEach(function(sp){
      var lp = sp.ledger_payments || {}, ls = sp.ledger_sessions || null;
      splits.push({ id: sp.id, patient_id: sp.patient_id, session_id: sp.session_id, provider_id: sp.provider_id, amount: sp.amount, currency: sp.currency,
                    earned: !sp.is_unearned && !!sp.session_id && !!ls && (ls.status || 'completed') === 'completed',
                    date: lp.date || '', created_at: lp.created_at || '', sdate: (ls && ls.date) || '' });
    }); });
    return refundTakes(refunds, splits);
  }

  // ── الحركاتُ المؤرَّخة ──
  // c: { prov, sessions, splits, labs, refunds, link:{sess,spDed}|null, earned(sp), splitDay(sp), labDay(lo), sessDate(sid), rate(date) }
  // ⇒ [{ kind:'sess'|'coll'|'lab'|'refund', row, day, base, ded, rate, amt, cur }]  (amt = base × rate٪)
  function rows(basis, c) {
    var out = [], link = c.link || null, dd = link && link.spDed;
    var mine = function(r){ return r.provider_id === c.prov; };
    var push = function(kind, row, day, base, rateDate, ded) {
      var r = c.rate(rateDate || day);
      out.push({ kind: kind, row: row, day: day || '', base: base, ded: ded || 0, rate: r, amt: base * r / 100, cur: _rowCur(row) });
    };
    var lab = function(lo){ var day = c.labDay(lo); push('lab', lo, day, -_n(lo.cost), (lo.session_id && c.sessDate(lo.session_id)) || day); };
    if (!isCash(basis)) {
      (c.sessions || []).forEach(function(s){ if (mine(s)) push('sess', s, s.date, _n(s.cost)); });
      if (basis === 'net') (c.labs || []).forEach(function(lo){ if (mine(lo)) lab(lo); });
      return out;
    }
    (c.splits || []).forEach(function(sp){
      if (!mine(sp) || !c.earned(sp)) return;
      var ded = (basis === 'collection_net' && dd && dd[sp.id]) || 0, day = c.splitDay(sp);
      push('coll', sp, day, _n(sp.amount) - ded, c.sessDate(sp.session_id) || day, ded);
    });
    if (basis === 'collection_net') (c.labs || []).forEach(function(lo){ if (mine(lo) && !labFollowsPay(link && link.sess, lo)) lab(lo); });
    (c.refunds || []).forEach(function(t){
      if (!mine(t)) return;
      var b = refundBase(t, basis, dd);
      if (b > 0.004) push('refund', t, t.date, -b, t.sdate);
    });
    return out;
  }
  function sum(list) { return (list || []).reduce(function(a, r){ return a + r.amt; }, 0); }

  // بياناتُ طبيبٍ واحد بكل التاريخ — لصفحة الرواتب (تقاريرُ الأطباء تحمّل نوافذها بنفسها). أيُّ خطأٍ يُرمى.
  async function loadDoctor(sb, uid, provId) {
    var got = await Promise.all([
      _fetchAll(function(){
        return sb.from('payment_splits').select('id,session_id,provider_id,amount,currency,ledger_payments!inner(date,created_at),ledger_sessions(status,date)')
          .eq('doctor_id', uid).eq('provider_id', provId).eq('is_unearned', false);
      }),
      _fetchAll(function(){
        return sb.from('lab_orders').select('id,session_id,provider_id,cost,currency,date_sent,ledger_sessions(date)')
          .eq('doctor_id', uid).eq('provider_id', provId).neq('status', 'rejected').not('date_sent', 'is', null);
      }),
      loadRefunds(sb, uid)
    ]);
    var takes = got[2].filter(function(t){ return t.provider_id === provId; });
    var sdate = {};
    got[0].concat(got[1]).forEach(function(r){ if (r.session_id && r.ledger_sessions) sdate[r.session_id] = r.ledger_sessions.date || ''; });
    return { splits: got[0], labs: got[1], refunds: takes, sdate: sdate, link: await buildLink(sb, uid, got[0], got[1], takes) };
  }
  // حركاتُ الطبيب من تلك البيانات (sessions = جلساته المنجزة المحمّلة بالصفحة أصلاً)
  function doctorRows(basis, provId, d, sessions, rate) {
    return rows(basis, {
      prov: provId, sessions: sessions, splits: d.splits, labs: d.labs, refunds: d.refunds, link: d.link, rate: rate,
      earned: function(sp){ return !!sp.session_id && !!sp.ledger_sessions && (sp.ledger_sessions.status || 'completed') === 'completed'; },
      splitDay: function(sp){ return (sp.ledger_payments || {}).date || ''; },
      labDay: function(lo){ return localDay(lo.date_sent); },
      sessDate: function(sid){ return d.sdate[sid] || ''; }
    });
  }

  window.SyDoctorShare = { KEY: KEY, BASES: BASES, norm: norm, saved: saved, save: save, label: label, isCash: isCash, localDay: localDay,
    labFollowsPay: labFollowsPay, splitDeductions: splitDeductions, buildLink: buildLink, refundTakes: refundTakes, refundBase: refundBase,
    loadRefunds: loadRefunds, rows: rows, sum: sum, loadDoctor: loadDoctor, doctorRows: doctorRows };
})();
