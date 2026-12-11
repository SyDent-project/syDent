/* ═════════════════════════════════════════════════════════════════════════════════════════
   SyDent — specialty.js: اختصاصُ الطبيب قائمةً يُختار منها (مع «أخرى…» لنصٍّ حر)
   ─────────────────────────────────────────────────────────────────────────────────────────
   الحقلُ نفسُه (clinic_doctors.role، نصّ) لا يتغيّر ولا تتغيّر قاعدةُ البيانات: القائمةُ تكتب فيه
   اسمَ الاختصاص كما هو، والنصوصُ القديمة الحرّة تبقى كما كُتبت (تظهر «أخرى…» بنصّها).
   kindOf(نص) ⇒ مفتاحُ الاختصاص من أي صيغةٍ قديمة («تقويم»، «تقويم الأسنان»، «Ortho»…) —
   به يقترح ملفُّ التقويم طبيبَ التقويم لزياراته.
   attach(input): يضع قائمةً قبل الحقل ويُخفيه إلا لـ«أخرى…»؛ وتعيينُ input.value برمجياً
   (فتحُ نافذة التعديل) يحدّث القائمةَ تلقائياً — فلا تُلمس مواضعُ التعبئة القائمة.
   ═════════════════════════════════════════════════════════════════════════════════════════ */
(function (root) {
  'use strict';
  var LIST = [
    ['general', 'طبيب أسنان عام'],
    ['ortho', 'تقويم الأسنان'],
    ['surgery', 'جراحة الفم والفكين'],
    ['endo', 'مداواة لبية'],
    ['implant', 'زراعة الأسنان'],
    ['prostho', 'تعويضات'],
    ['perio', 'أمراض اللثة'],
    ['pedo', 'طب أسنان الأطفال'],
    ['cosmetic', 'تجميل الأسنان']
  ];
  var OTHER = '__other';
  // الترتيبُ مقصود: «جراحة» قبل «زراعة» لا يهمّ، أمّا «طبيب أسنان عام» فبعد كل الاختصاصات
  var RULES = [
    ['ortho', /تقويم|ortho/i],
    ['surgery', /جراح|surg|maxillo/i],
    ['endo', /لب|جذور|endo/i],
    ['implant', /زرع|زراعة|implant/i],
    ['prostho', /تعويض|ترميم|prosth/i],
    ['perio', /لث|perio/i],
    ['pedo', /أطفال|اطفال|pedo|pediatric/i],
    ['cosmetic', /تجميل|cosmetic|esthetic|aesthetic/i],
    ['general', /عام|طبيب أسنان|general|gp\b/i]
  ];
  function labelOf(key) { for (var i = 0; i < LIST.length; i++) if (LIST[i][0] === key) return LIST[i][1]; return ''; }
  function keyOfLabel(t) { t = String(t == null ? '' : t).trim(); for (var i = 0; i < LIST.length; i++) if (LIST[i][1] === t) return LIST[i][0]; return null; }
  function kindOf(t) {
    t = String(t == null ? '' : t).trim();
    if (!t) return null;
    for (var i = 0; i < RULES.length; i++) if (RULES[i][1].test(t)) return RULES[i][0];
    return null;
  }
  // طبيبُ التقويم المقترح: أوّلُ طبيبٍ نشط اختصاصُه تقويم (القائمةُ مرتّبةٌ كما تُعرض) — وإلا null
  function orthodontist(docs) {
    var list = Array.isArray(docs) ? docs : [];
    for (var i = 0; i < list.length; i++) if (list[i] && list[i].is_active !== false && kindOf(list[i].role) === 'ortho') return list[i];
    return null;
  }

  var VALUE = (typeof HTMLInputElement !== 'undefined') ? Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value') : null;
  function attach(input) {
    if (!input || input.__sySpec || !VALUE) return null;
    var sel = document.createElement('select');
    sel.className = input.className; sel.id = input.id + 'Sel';
    sel.setAttribute('aria-label', 'الاختصاص');
    var o0 = document.createElement('option'); o0.value = ''; o0.textContent = '— اختر الاختصاص —'; sel.appendChild(o0);
    LIST.forEach(function (it) { var o = document.createElement('option'); o.value = it[0]; o.textContent = it[1]; sel.appendChild(o); });
    var oo = document.createElement('option'); oo.value = OTHER; oo.textContent = 'أخرى…'; sel.appendChild(oo);
    input.parentNode.insertBefore(sel, input);
    input.placeholder = 'اكتب الاختصاص';
    function show(other) { input.style.display = other ? '' : 'none'; }
    function sync() {   // من الحقل إلى القائمة
      var v = VALUE.get.call(input), k = keyOfLabel(v);
      if (k) { sel.value = k; show(false); }
      else if (!String(v || '').trim()) { sel.value = ''; show(false); }
      else { sel.value = OTHER; show(true); }
    }
    sel.addEventListener('change', function () {
      if (sel.value === OTHER) { if (keyOfLabel(VALUE.get.call(input))) VALUE.set.call(input, ''); show(true); try { input.focus(); } catch (e) {} }
      else { VALUE.set.call(input, sel.value ? labelOf(sel.value) : ''); show(false); }
      try { input.dispatchEvent(new Event('input', { bubbles: true })); } catch (e) {}
    });
    // تعيينٌ برمجي (فتحُ نافذة تعديل/إضافة) ⇒ القائمةُ تتبعه
    Object.defineProperty(input, 'value', { configurable: true, get: function () { return VALUE.get.call(input); }, set: function (v) { VALUE.set.call(input, v); sync(); } });
    input.__sySpec = { select: sel, sync: sync };
    sync();
    return input.__sySpec;
  }

  // كلُّ حقلٍ يحمل data-specialty يصير قائمةً عند تحميل الصفحة
  function auto() { var l = document.querySelectorAll('input[data-specialty]'); for (var i = 0; i < l.length; i++) attach(l[i]); }
  if (typeof document !== 'undefined' && !(typeof module !== 'undefined' && module.exports)) {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', auto); else auto();
  }

  var api = { LIST: LIST, kindOf: kindOf, labelOf: labelOf, keyOfLabel: keyOfLabel, orthodontist: orthodontist, attach: attach };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.SySpecialty = api;
})(typeof window !== 'undefined' ? window : this);
