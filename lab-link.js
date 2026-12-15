/* ════════════════════════════════════════════════════════════════════════
   SyDent — lab-link.js · ربطُ طلب المخبر بجلسة علاج سنّه (15/12/2026)
   ────────────────────────────────────────────────────────────────────────
   لماذا: طلبُ «＋ طلب جديد» (بطاقة المريض · صفحة المخابر) كان يُحفظ بلا جلسة، فيُخصم
   مخبرُه بأساس «التحصيل (بعد المخبر)» كاملاً بتاريخ إرساله حتى قبل أن يدفع المريض.
   الطلبُ المربوط بجلسته يُسدّ من دفعات المريض عنها («المقبوض يسدّ المخبر أولاً»).
   ماذا: حقلٌ «جلسة العلاج» بنافذة الطلب بالسطحين — حين يُكتب رقمُ السن تُعرض جلساتُ هذا
   المريض على هذا السن (بسعرٍ، بلا جلسات المتابعة، منجزةً أو مخطّطة) ويُقترح أحدثُها غيرُ
   المربوط بطلبٍ آخر. الطبيبُ يؤكّد بالحفظ أو يغيّر أو يختار «بلا ربط» — لا ربطَ صامت.
   القفل: الطلبُ القادم من جلسة (حفظ + مخبر · دفعة أسنان) أو طلبُ جهازٍ بلا سن مربوطٌ
   بجلسته ⇒ الحقل مخفيّ وvalue() = undefined فيبقى الربطُ كما هو بالبناء.
   صفرُ كتابةٍ هنا للقاعدة: الصفحةُ تقرأ value() عند الحفظ وتضعه بحمولتها.
   ════════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  if (window.SyLabLink) return;

  function s_(v) { return v == null ? '' : String(v).trim(); }
  function esc(v) {
    return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  /* نقيّة: جلساتُ السن المؤهّلة للربط — الأحدثُ أولاً */
  function candidates(sessions, tooth) {
    var t = s_(tooth);
    if (!t) return [];
    return (sessions || []).filter(function (x) {
      if (!x || !x.id || x.parent_id) return false;
      var st = x.status || 'completed';
      if (st !== 'completed' && st !== 'planned') return false;
      return s_(x.tooth_num) === t && (Number(x.cost) || 0) > 0;
    }).sort(function (a, b) {
      var ad = s_(a.date), bd = s_(b.date);
      if (ad !== bd) return ad < bd ? 1 : -1;
      var ac = s_(a.created_at), bc = s_(b.created_at);
      if (ac !== bc) return ac < bc ? 1 : -1;
      return s_(a.id) < s_(b.id) ? 1 : -1;
    });
  }
  /* نقيّة: جلسةٌ مربوطةٌ بطلبٍ آخر غير ملغى؟ */
  function linkedElsewhere(orders, sid, orderId) {
    return (orders || []).some(function (o) {
      return o && o.session_id === sid && o.id !== orderId && o.status !== 'rejected';
    });
  }
  /* نقيّة: الاقتراح = أحدثُ جلسةٍ ليست مربوطةً بطلبٍ آخر؛ لا اقتراحَ إن كانت كلُّها مربوطة */
  function suggest(cands, orders, orderId) {
    for (var i = 0; i < (cands || []).length; i++) {
      if (!linkedElsewhere(orders, cands[i].id, orderId)) return cands[i].id;
    }
    return '';
  }
  function money(x) {
    var n = Number(x.cost) || 0;
    return n.toLocaleString('en-US') + ' ' + (x.currency === 'USD' ? '$' : 'ل.س');
  }
  function label(x) {
    var d = (window.SyDT && window.SyDT.numDate) ? window.SyDT.numDate(x.date) : s_(x.date);
    var name = s_(x.type) || s_(x.description) || 'جلسة';
    /* الاسمُ معزولٌ اتجاهياً (FSI…PDI): اسمٌ عربي داخل سطرٍ إنجليزي لا يقلب ترتيبَ التاريخ والسعر */
    return d + ' · \u2068' + name + '\u2069 · ' + money(x) + ((x.status === 'planned') ? ' · مخطّطة' : '');
  }

  var S = { box: null, sel: null, hint: null, toothEl: null, provEl: null, sessions: [], orders: [],
            orderId: '', current: null, locked: false, touched: false, seq: 0 };

  function hide() { if (S.box) { S.box.hidden = true; S.box.innerHTML = ''; } S.sel = null; S.hint = null; }

  function fillProvider(sid) {
    if (!S.provEl || S.provEl.value || !sid) return;
    var x = (S.sessions || []).find(function (q) { return q.id === sid; });
    if (!x || !x.provider_id) return;
    if (Array.prototype.some.call(S.provEl.options || [], function (o) { return o.value === x.provider_id; })) S.provEl.value = x.provider_id;
  }
  function setHint() {
    if (!S.hint || !S.sel) return;
    S.hint.textContent = S.sel.value
      ? 'يُسدّ هذا المخبر من دفعات المريض عن هذه الجلسة (أساس «التحصيل بعد المخبر» بالتقارير).'
      : 'بلا ربط: يُخصم هذا المخبر كاملاً بتاريخ إرساله.';
  }

  function render() {
    if (!S.box) return;
    if (S.locked) { hide(); return; }
    var cands = candidates(S.sessions, S.toothEl ? S.toothEl.value : '');
    var list = cands.slice();
    if (S.current && !list.some(function (x) { return x.id === S.current; })) {
      var cur = (S.sessions || []).find(function (x) { return x.id === S.current; });
      if (cur) list.unshift(cur);
    }
    if (!list.length) { hide(); return; }
    var prevVal = S.sel ? S.sel.value : null;
    var pick;
    if (S.touched && prevVal !== null && (prevVal === '' || list.some(function (x) { return x.id === prevVal; }))) pick = prevVal;
    else if (S.current) pick = S.current;
    else pick = suggest(cands, S.orders, S.orderId);
    S.box.hidden = false;
    S.box.innerHTML = '<label for="labLinkSel">جلسة العلاج</label>'
      + '<select id="labLinkSel"><option value="">— بلا ربط —</option>'
      + list.map(function (x) {
          return '<option value="' + esc(x.id) + '"' + (x.id === pick ? ' selected' : '') + '>' + esc(label(x)) + '</option>';
        }).join('')
      + '</select><div class="lab-link-hint" style="font-size:11px;color:var(--text2);margin-top:4px;line-height:1.6;"></div>';
    S.sel = S.box.querySelector('select');
    S.hint = S.box.querySelector('.lab-link-hint');
    S.sel.value = pick || '';
    S.sel.onchange = function () { S.touched = true; fillProvider(S.sel.value); setHint(); };
    if (pick && !S.touched && !S.current) fillProvider(pick);
    setHint();
  }

  /* opts: { box, toothEl, providerEl, sessions, orders, orderId, current, locked } */
  function mount(opts) {
    opts = opts || {};
    S.seq++;
    S.box = opts.box || null; S.toothEl = opts.toothEl || null; S.provEl = opts.providerEl || null;
    S.sessions = opts.sessions || []; S.orders = opts.orders || []; S.orderId = opts.orderId || '';
    S.current = opts.current || null; S.locked = !!opts.locked; S.touched = false; S.sel = null;
    if (S.toothEl && !S.toothEl.__labLink) {
      S.toothEl.__labLink = true;
      S.toothEl.addEventListener('input', function () { render(); });
    }
    render();
    return S.seq;
  }
  /* جلساتُ المريض تصل لاحقاً (صفحة المخابر) — seq يمنع ردّاً قديماً من الكتابة فوق نافذةٍ أحدث */
  function setSessions(list, seq) {
    if (seq != null && seq !== S.seq) return;
    S.sessions = list || [];
    render();
  }
  /* undefined = لا تلمس session_id (مقفول) · null = بلا ربط · معرّف = الجلسة المختارة */
  /* الحقلُ مخفيّ (لا جلسات لهذا السن · لم تصل الجلسات بعد · فشل جلبُها) ⇒ الربطُ المحفوظ يبقى كما هو. */
  function value() {
    if (S.locked) return undefined;
    if (!S.sel) return S.current ? undefined : null;
    return S.sel.value || null;
  }

  window.SyLabLink = { candidates: candidates, suggest: suggest, linkedElsewhere: linkedElsewhere, label: label,
                       mount: mount, setSessions: setSessions, value: value, _state: S };
})();
