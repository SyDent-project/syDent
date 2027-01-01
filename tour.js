/* tour.js — الجولات التعريفية (SyDentTour): جولةٌ عامة على لوحة التحكم، وجولتان مفصّلتان داخل ملف المريض وصفحة المخابر.
   • sidebar.js يحمّل هذا الملف عند الطلب بتوكن sidebar.js نفسه (نمط guides.js) ثم ينادي SyDentTour.mount(activeId):
     يُضاف زرّ «🧭 جولة تعريفية» بجانب «📖 دليل هذا القسم»، وتبدأ الجولة وحدها مرةً واحدة عند أول زيارة للصفحة.
   • الجولة تتبع صلاحيات المستخدم: كل خطوةٍ عنصرُها غيرُ ظاهر (قسمٌ محجوب بالدور أو بالخطة، تحذيرٌ طبي غير موجود…)
     تُتخطّى وحدها — فلا خطوة فارغة.
   • البطاقة التجريبية (patient-profile.html?id=demo): فصل «الإرسال إلى المخبر» تفاعلي — الطبيب ينقر بنفسه (أو «نفّذ عنّي»)
     وكل شيءٍ بالذاكرة لا يُحفظ. على بطاقة مريضٍ حقيقي يبقى الفصل شرحاً فقط ويدلّ على البطاقة التجريبية — الجولة لا تكتب شيئاً.
   • الحالة لكل صفحة بـlocalStorage (sydent.tour.v1.<page>): انتهت · أُجّلت عند الخطوة N (والزر يصير «تابع الجولة N/M»).
   • النصوص ثابتة (لا إدخال مستخدم) بالعربية الفصحى، ومعها الإنجليزية لخيار اللغة (SyI18n): بالإنجليزية تُكتب البطاقة إنجليزيةً مباشرةً
     فلا يجد القاموس فيها حرفاً عربياً يترجمه (ولا تحمل data-i18n-skip لأنه يعني «محتوى عربي» فيقلبها يميناً). */
(function () {
  'use strict';
  if (window.SyDentTour) return;

  var EN = !!(window.SyI18n && window.SyI18n.lang === 'en');
  var KEY = 'sydent.tour.v1.';
  function T(o) { return o == null ? '' : (typeof o === 'string' ? o : (EN && o.en ? o.en : o.ar)); }
  function $(s, r) { try { return (r || document).querySelector(s); } catch (e) { return null; } }
  function $$(s, r) { try { return Array.prototype.slice.call((r || document).querySelectorAll(s)); } catch (e) { return []; } }
  function shown(el) {
    if (!el || !el.isConnected) return false;
    if (el.closest('[hidden]')) return false;
    var r = el.getBoundingClientRect();
    if (r.width < 2 || r.height < 2) {   /* عنصرٌ داخل مجموعةٍ مطويّة بالقائمة الجانبية: يُعدّ ظاهراً (تُفتح المجموعة عند الحاجة) */
      return !!(el.closest('.sb-group-inner') && getComputedStyle(el).display !== 'none');
    }
    var cs = getComputedStyle(el);
    return cs.visibility !== 'hidden' && cs.display !== 'none';
  }
  function modalOpen(id) { var m = document.getElementById(id); return !!(m && (m.classList.contains('open') || m.classList.contains('show'))); }
  function isMobile() { return window.matchMedia('(max-width:820px)').matches; }
  function isDemo() { return /[?&]id=demo(&|$)/.test(location.search); }
  function page() {
    var p = (String(location.pathname).split('/').pop() || '').replace(/\.html$/, '') || 'index';
    if (p === 'index') return 'dashboard';
    if (p === 'patient-profile') return 'patient';
    if (p === 'labs') return 'labs';
    if (p === 'inventory') return 'inventory';
    return null;
  }
  function nav(href) { return $('.sb-nav .sb-item[href="' + href + '"]'); }
  function tabBtn(name) {
    return $$('.pp-tabs .tab').filter(function (b) { return (b.getAttribute('onclick') || '').indexOf("switchTab('" + name + "'") > -1; })[0] || null;
  }
  function goTab(name) {
    var pane = document.getElementById('tab-' + name);
    if (pane && pane.classList.contains('active')) return 0;
    var b = tabBtn(name); if (b) { b.click(); return 220; }
    return 0;
  }
  function closeOpenModals() {
    var w = 0;
    ['labOrderModal', 'toothModal'].forEach(function (id) {
      if (modalOpen(id) && typeof window.closeModal === 'function') { try { window.closeModal(id); w = 200; } catch (e) {} }
    });
    return w;
  }
  function rowOf(id) { var e = document.getElementById(id); return e ? (e.closest('.form-group') || e.parentElement) : null; }
  /* جدولٌ أعرض من الشاشة (الموبايل) يمرّ أفقياً داخل حاويته: toEl = أظهر العنصر نفسه، وإلا عُد إلى بداية الجدول */
  function hScroll(el, toEl) {
    var box = el && el.closest ? el.closest('[style*="overflow-x"]') : null;
    if (!box || box.scrollWidth <= box.clientWidth + 1) return 0;
    var before = box.scrollLeft;
    if (toEl) {
      var b = box.getBoundingClientRect(), r = el.getBoundingClientRect();
      box.scrollLeft += (r.left + r.width / 2) - (b.left + b.width / 2);
    } else box.scrollLeft = 0;
    return box.scrollLeft !== before ? 200 : 0;
  }
  function firstShown(list) { for (var i = 0; i < list.length; i++) if (shown(list[i])) return list[i]; return null; }

  /* ═══════════════ الخطوات ═══════════════
     sel: عنصرُ الخطوة (دالة) — غيابُه يُسقط الخطوة · center: بطاقةٌ في الوسط · prep: تجهيزُ الشاشة (تبويب) ويعيد زمن الانتظار
     act: خطوةٌ ينفّذها الطبيب بنفسه — done() تُنهيها، doIt() «نفّذ عنّي» · need: شرطُ بقاء الشاشة، وإلا onLost
     demo: true = بالبطاقة التجريبية وحدها، false = خارجها وحدها · cta: زرٌّ إضافي بالبطاقة */
  var CTA_DEMO = { label: { ar: 'افتح البطاقة التجريبية', en: 'Open the demo card' }, href: 'patient-profile.html?id=demo' };

  var DASH = [
    { center: true, ico: '👋',
      title: { ar: 'أهلاً بك في SyDent', en: 'Welcome to SyDent' },
      body: { ar: 'جولةٌ قصيرة <b>(نحو دقيقة)</b> تعرّفك على أقسام النظام ومكان كل شيء. يمكنك إيقافها متى شئت وإكمالها لاحقاً من حيث توقّفت.',
              en: 'A short tour <b>(about a minute)</b> of the main sections and where everything is. Stop it any time and continue later from where you left off.' } },
    { sel: function () { var b = $('#obBanner'); return shown(b) ? b : null; }, ico: '✅',
      title: { ar: 'خطوات البداية', en: 'Getting-started steps' },
      body: { ar: 'أربع خطواتٍ تجهّز عيادتك: <b>اسم العيادة · أول مريض · أول موعد · أول جلسة وفاتورة</b>. اضغط أيّاً منها لتنتقل إليه، وتختفي القائمة حين تكتمل.', en: 'Four steps to get your clinic ready: <b>clinic name · first patient · first appointment · first session and invoice</b>. Tap any of them to go there; the list disappears once they are done.' } },
    { sel: function () { return nav('index.html'); }, ico: '🏠',
      title: { ar: 'لوحة التحكم', en: 'Dashboard' },
      body: { ar: 'نظرةٌ على يوم العيادة: <b>مواعيد اليوم</b>، والإيراد، والتنبيهات التي تحتاج انتباهك.', en: 'Your clinic day at a glance: <b>today\'s appointments</b>, revenue, and the alerts that need you.' } },
    { sel: function () { return nav('patients.html'); }, ico: '👥',
      title: { ar: 'المرضى', en: 'Patients' },
      body: { ar: 'ملفّ كل مريضٍ في مكانٍ واحد: البيانات، و<b>مخطط الأسنان</b>، والجلسات، والمدفوعات، والوثائق.', en: 'Each patient\'s file in one place: details, the <b>dental chart</b>, sessions, payments and documents.' },
      tip: { ar: 'جرّب كل شيء على <b>البطاقة التجريبية</b> دون أن يُحفظ شيء — تفتحها من آخر هذه الجولة، وتبقى في أول قائمة المرضى حتى تحذفها، ولا تأخذ رقماً.', en: 'Try everything on the <b>demo card</b> without saving anything — open it from the end of this tour; it stays at the top of the Patients list until you delete it, and takes no number.' } },
    { sel: function () { return nav('appointments.html'); }, ico: '📅',
      title: { ar: 'المواعيد', en: 'Appointments' },
      body: { ar: 'جدول العيادة بعرضٍ يومي أو أسبوعي أو شهري، و<b>طلبات الحجز</b> الإلكتروني، و<b>تذكير المرضى</b> عبر واتساب.', en: 'The clinic schedule by day, week or month, online <b>booking requests</b>, and <b>patient reminders</b> on WhatsApp.' } },
    { sel: function () { return nav('treatments.html'); }, ico: '🩺',
      title: { ar: 'قائمة العلاجات', en: 'Treatment list' },
      body: { ar: 'العلاجات التي تقدّمها العيادة <b>بأسعارها وألوانها</b> على المخطط، وما يحتاج منها إلى <b>مخبر</b> ومدّته المعتادة عنده.', en: 'The treatments your clinic offers, <b>with prices and chart colours</b>, and which need a <b>lab</b> and its usual turnaround.' } },
    { sel: function () { return nav('labs.html'); }, ico: '🧪',
      title: { ar: 'المخابر', en: 'Labs' },
      body: { ar: 'كل ما يُرسَل إلى المخبر (تاج، جسر، جهاز…) <b>من الإرسال حتى التركيب</b>، مع تاريخ الاستحقاق وحساب كل مخبر.', en: 'Everything sent to the lab (crown, bridge, denture…) <b>from sending to fitting</b>, with due dates and each lab\'s account.' } },
    { sel: function () { return nav('accounting.html'); }, ico: '📊',
      title: { ar: 'المحاسبة', en: 'Accounting' },
      body: { ar: 'الإيراد والإنتاج والمصروفات و<b>صافي الربح</b> عن أي فترة، وكشف اليوم وإغلاق الصندوق.', en: 'Revenue, production, expenses and <b>net profit</b> for any period, plus the day sheet and cash closing.' },
      tip: { ar: 'لكل عملةٍ حسابها — لا تُجمع الليرة مع الدولار.', en: 'Each currency is kept on its own — SYP and $ are never added together.' } },
    { sel: function () { return nav('provider-reports.html'); }, ico: '📈',
      title: { ar: 'التقارير', en: 'Reports' },
      body: { ar: 'أداء العيادة <b>وكل طبيب</b>: الإنتاج، والعلاجات، والحضور والغياب، والمرضى الجدد.', en: 'Performance of the clinic <b>and each dentist</b>: production, treatments, attendance and new patients.' } },
    { sel: function () { return nav('inventory.html'); }, ico: '📦',
      title: { ar: 'المخزون', en: 'Inventory' },
      body: { ar: 'مواد العيادة وكمياتها، و<b>تنبيهات النقص وانتهاء الصلاحية</b>، وطلبيات الموردين.', en: 'Clinic materials and stock, <b>low-stock and expiry alerts</b>, and supplier orders.' } },
    { sel: function () { return nav('settings.html'); }, ico: '⚙️',
      title: { ar: 'الإعدادات', en: 'Settings' },
      body: { ar: '<b>هوية العيادة</b> (الاسم والشعار والهاتف)، وأوقات العمل، والعملة، وقوالب رسائل واتساب.', en: '<b>Clinic identity</b> (name, logo, phone), working hours, currency and WhatsApp message templates.' } },
    { sel: function () { return $('#dashSearch'); }, ico: '🔎',
      title: { ar: 'البحث عن مريض', en: 'Find a patient' },
      body: { ar: 'اكتب <b>اسم المريض أو رقم هاتفه</b> واضغط إدخال، فتنتقل إلى قائمة المرضى مصفّاةً عليه.', en: 'Type the <b>patient\'s name or phone number</b> and press Enter to jump to the patient list filtered on it.' } },
    { sel: function () { return $('.sd-guide-btn'); }, ico: '📖',
      title: { ar: 'دليل هذا القسم', en: 'Guide to this section' },
      body: { ar: 'في رأس كل صفحة شرحٌ مكتوب لها خطوةً بخطوة، وكل الأدلة مجموعةٌ في <b>مركز التعلّم</b>.', en: 'Every page has a written step-by-step guide in its header, and all guides are collected in the <b>Learning centre</b>.' } },
    { center: true, final: true, ico: '🎉', cta: CTA_DEMO,
      title: { ar: 'أنت جاهز!', en: 'You\'re all set!' },
      body: { ar: 'تعرّفت على أقسام النظام. <b>الخطوة التالية:</b> افتح البطاقة التجريبية لترى ملف المريض وطريقة إرسال العمل إلى المخبر خطوةً بخطوة.', en: 'You now know the main sections. <b>Next:</b> open the demo card to see the patient file and how to send work to the lab, step by step.' },
      tip: { ar: 'أعد الجولة متى شئت من زر <b>🧭 جولة تعريفية</b> في رأس الصفحة.', en: 'Replay the tour any time from the <b>🧭 Guided tour</b> button in the page header.' } }
  ];

  function crownOpt() {
    var all = $$('#toothModal .topt').filter(shown);
    var c = all.filter(function (b) { return /pickToothTreatment\('crown'/.test(b.getAttribute('onclick') || ''); })[0];
    if (c) return c;
    return all.filter(function (b) {
      var m = (b.getAttribute('onclick') || '').match(/pickToothTreatment\('([^']+)'/);
      return m && m[1] !== 'bridge' && typeof window.needsLab === 'function' && window.needsLab(m[1]);
    })[0] || null;
  }
  function labBtnShown() { var b = $('#toothLabBtn'); return !!(b && modalOpen('toothModal') && b.style.display !== 'none' && shown(b)); }
  function labModal() { return modalOpen('labOrderModal'); }
  /* بعد نقر «حفظ + إرسال لمخبر» تُغلق نافذة السن فوراً، أمّا نافذة الطلب فتنتظر الحفظ وقراءاتٍ من الشبكة —
     على الموبايل قد تتأخّر ثوانٍ. هذه المهلة تمنع الجولة من اعتبار الشاشة «ضاعت» فتعود إلى السن في الفراغ. */
  var labWaitUntil = 0;
  function labOpening() { return Date.now() < labWaitUntil; }
  /* بلاغ المالك (19 تشرين الثاني، الموبايل): نقرةُ الطبيب نفسه على سنٍّ أو زرّ تفتح نافذةً تنتظر الشبكة ثوانٍ —
     كانت الجولة تعدّ الشاشة «ضاعت» وتعود إلى أول الفصل في الفراغ. نقرةٌ على عنصرٍ تفاعلي تمهل الشاشة 8 ثوانٍ (البطاقة وحدها بلا إطار). */
  var pendUntil = 0;
  /* ما يفتح نافذةً أو يحفظ (لا الأزرار التي تعمل في الحال: الفئات والأسطح وخيارات العلاج) */
  var PEND_SEL = '#nseGrid button, .sd-page-head__actions button, .crown-surface, .root-part, [data-occ-cell], .tooth-cell, ' +
    '#toothFoot button, #tab-payments button, #labOrderSaveBtn, .cn-line, .plan-opt-bar button, #edentOpenBtn, #regionalAreaModal .modal-foot button';
  function pending() { return Date.now() < pendUntil || Date.now() < labWaitUntil; }
  function inTooth() { return modalOpen('toothModal') || labOpening() || labModal(); }
  function inLabBtn() { return labBtnShown() || labOpening() || labModal(); }
  /* نافذة الطلب فُتحت (بنقرة الطبيب أو متأخّرةً): خطوات السن التي قبلها انتهت — تقدّمٌ إلى أول خطوةٍ في النافذة */
  var AHEAD_LAB = { when: labModal, to: 'lab-fill' };
  var LOST_LAB = { to: 'lab-tab' };

  var PATIENT = [
    { center: true, ico: '🦷', prep: function () { return closeOpenModals() + goTab('file'); },
      title: { ar: 'ملف المريض', en: 'The patient file' },
      body: function () {
        return isDemo()
          ? { ar: 'كل ما يخصّ المريض في مكانٍ واحد. الجولة قسمان: <b>① أقسام الملف</b>، ثم <b>② إرسال عملٍ إلى المخبر</b> ومتابعته حتى التركيب — وهذه بطاقةٌ تجريبية: نفّذ كل خطوةٍ بنفسك، فلا شيء هنا يُحفظ.',
              en: 'Everything about a patient in one place. Two parts: <b>① the sections of the file</b>, then <b>② sending work to the lab</b> and following it to fitting. This is the demo card — try every step yourself; nothing here is saved.' }
          : { ar: 'كل ما يخصّ المريض في مكانٍ واحد. الجولة قسمان: <b>① أقسام الملف</b>، ثم <b>② إرسال عملٍ إلى المخبر</b> ومتابعته حتى التركيب.',
              en: 'Everything about a patient in one place. Two parts: <b>① the sections of the file</b>, then <b>② sending work to the lab</b> and following it to fitting.' };
      } },
    { chap: 1, ico: '⚠️', prep: function () { return goTab('file'); },
      sel: function () { var a = $('#pMedAlert'); if (shown(a)) return a; var f = $('#iMedFlags'); return f ? (f.closest('.info-row') || f.parentElement) : null; },
      title: { ar: 'التحذيرات الطبية', en: 'Medical alerts' },
      body: { ar: 'الحساسية والأمراض المهمة (مميّعات الدم، السكري، الحمل…) تُسجَّل في معلومات المريض، ومتى وُجدت تظهر في <b>شريطٍ أحمر ثابت</b> أعلى الملف في كل تبويب — فلا تفوتك قبل أي إجراء.', en: 'Allergies and important conditions (anticoagulants, diabetes, pregnancy…) are recorded in the patient details; when present they show in a <b>red bar pinned</b> to the top of the file on every tab — you can\'t miss them before a procedure.' } },
    { chap: 1, ico: '💰', sel: function () { return $('.hcard .stats-row') || $('.stats-row'); },
      title: { ar: 'حساب المريض بلمحة', en: 'The account at a glance' },
      body: { ar: '<b>المُنجَز</b> (قيمة ما عُمل) · <b>المدفوع</b> · و<b>الرصيد</b>: ما بقي على المريض أو له. لكل عملةٍ سطرها.', en: '<b>Done</b> (value of the work) · <b>Paid</b> · and the <b>balance</b>: what the patient still owes, or is owed. Each currency has its own line.' } },
    { chap: 1, ico: '⚡', sel: function () { return $('.pp-head .sd-page-head__actions') || $('.sd-page-head__actions'); },
      title: { ar: 'أهم الأفعال', en: 'Main actions' },
      body: { ar: '<b>جلسة جديدة</b> · <b>موعد جديد</b> · <b>تسجيل دفعة</b> · رسالة <b>واتساب</b> للمريض · وقائمة <b>أدوات</b> للطباعة وكشف الحساب.', en: '<b>New session</b> · <b>New appointment</b> · <b>Record a payment</b> · a <b>WhatsApp</b> message to the patient · and <b>Tools</b> for printing and the account statement.' } },
    { chap: 1, ico: '🗂️', sel: function () { return $('.pp-tabs'); },
      title: { ar: 'تبويبات الملف', en: 'The file\'s tabs' },
      body: { ar: 'مجمّعةٌ حسب النوع: <b>العلاج</b> (الملف، فحص اللثة، التقويم، الجلسات، المخابر) · <b>المالية</b> · <b>الوثائق</b> (الملفات والأشعة، الوصفات، التعليمات) · <b>التواصل</b> (المواعيد، المراسلات) · <b>السجل</b>. الرقم بجانب التبويب عددُ ما فيه.', en: 'Grouped by kind: <b>Treatment</b> (file, perio exam, orthodontics, sessions, labs) · <b>Finance</b> · <b>Documents</b> (files and X-rays, prescriptions, instructions) · <b>Contact</b> (appointments, messages) · <b>Log</b>. The number beside a tab is how many items it holds.' },
      tip: { ar: 'تبويب <b>الزرع</b> يظهر حين تكون للمريض زرعة، و<b>خريطة الوجه</b> حين تكون حقن التجميل مفعّلة في عيادتك أو للمريض جلسةٌ منها.', en: 'The <b>Implants</b> tab appears once the patient has an implant, and the <b>Face map</b> when cosmetic injections are switched on for your clinic or the patient has such a session.' } },
    { chap: 1, ico: '🦷', prep: function () { return goTab('file'); }, sel: function () { return $('#jawWrap'); },
      title: { ar: 'مخطط الأسنان', en: 'The dental chart' },
      body: { ar: 'اضغط على <b>السن أو السطح</b> لتسجيل علاجٍ أو حالةٍ سريرية. <b>اللون</b> يدلّ على نوع العلاج (من قائمة العلاجات)، و<b>الشكل</b> على حالته: مصمتٌ للمنجز، ومخطّطٌ بخطوط للمخطّط، وفاتحٌ للموجود مسبقاً.', en: 'Tap a <b>tooth or surface</b> to record a treatment or a clinical finding. The <b>colour</b> is the treatment type (from the treatment list) and the <b>shape</b> is its status: solid = done, hatched = planned, light = existing.' } },
    { chap: 1, ico: '🧰', sel: function () { var b = $('#batchToggleBtn'); return b ? b.parentElement : null; },
      title: { ar: 'أدوات المخطط', en: 'Chart tools' },
      body: { ar: '<b>☑️ تحديد متعدد</b>: العلاج نفسه أو الحالة نفسها على عدة أسنانٍ أو أسطح دفعةً واحدة · <b>🩺 فحص أولي</b>: تسجيل الموجودات كلها مرةً واحدة · <b>🕰️ عرض تاريخي</b>: الفم كما كان بتاريخٍ سابق · <b>✏️ مسودة</b>: رسمٌ حر.', en: '<b>☑️ Multi-select</b>: the same treatment or finding on several teeth or surfaces at once · <b>🩺 Initial exam</b>: record all findings in one go · <b>🕰️ History view</b>: the mouth as it was on an earlier date · <b>✏️ Sketch</b>: free drawing.' },
      tip: { ar: 'أسنانٌ مفقودة؟ زرّ <b>🦷 درد</b>: كاملٌ لفكٍّ بلا أسنان، أو جزئي تحدّد فيه الأسنان المفقودة.', en: 'Missing teeth? The <b>🦷 Edentulism</b> button: complete for a jaw with no teeth, or partial, where you pick the missing teeth.' } },
    { chap: 1, ico: '🗒️', prep: function () { return goTab('sessions'); }, sel: function () { return $('#tab-sessions .card') || $('#sessionsContent'); },
      title: { ar: 'الجلسات وخطة العلاج', en: 'Sessions and the treatment plan' },
      body: { ar: 'كل ما أُنجز في كل زيارة بسعره وطبيبه، والعلاجات المخطّطة مع <b>زيارات الخطة</b>. البدائل <b>أ / ب / ج</b> تُجمَّع لكل مشكلة، ولكل مجموعةٍ خيارٌ <b>⭐ موصى به</b>، وتعتمد ما يختاره المريض — والخيار المعتمد وحده يدخل المواعيد.', en: 'Everything done at each visit with its price and dentist, and planned treatments with <b>plan visits</b>. Alternatives <b>A / B / C</b> are grouped per problem, each group has a <b>⭐ Recommended</b> option, and you adopt the one the patient picks — only the adopted option goes into appointments.' },
      tip: { ar: 'علاجٌ يمتدّ على زيارات (غسل أقنية، تحضير ثم تركيب)؟ <b>＋ متابعة</b> بجانب جلسته تسجّل كل زيارةٍ باسم خطوتها دون تكلفةٍ جديدة. و<b>✏️ تعديل</b> في آخر السطر يصحّح الطبيب أو السعر أو التاريخ.', en: 'A treatment over several visits? <b>＋ Follow-up</b> next to its session records each visit under its step name at no new cost. And <b>✏️ Edit</b> at the end of the row corrects the dentist, price or date.' } },
    { chap: 1, ico: '💳', prep: function () { return goTab('payments'); }, sel: function () { var s = $('#balanceSummary'); return s ? (s.closest('.card') || s) : null; },
      title: { ar: 'المدفوعات', en: 'Payments' },
      body: { ar: 'ملخّص الحساب، وتسجيل <b>الدفعات والتسويات</b>، و<b>خطة الأقساط</b> — والأقساط المستحقة تظهر أيضاً في متابعة المرضى.', en: 'The account summary, <b>payments and adjustments</b>, and <b>installment plans</b> — installments due also appear in patient follow-up.' } },

    /* ② على بطاقةٍ حقيقية: شرحٌ فقط — الجولة لا تنشئ شيئاً على مريضٍ حقيقي */
    { chap: 2, demo: false, ico: '🧪', prep: function () { return goTab('file'); }, sel: function () { return tabBtn('labs'); },
      title: { ar: 'إرسال عملٍ إلى المخبر', en: 'Sending work to the lab' },
      body: { ar: 'ابدأ <b>من السن نفسه</b>: اختر علاجاً مخبرياً (تاج، جسر، جهاز…) ثم <b>«حفظ + إرسال لمخبر»</b> — فيرتبط الطلب بالسن والجلسة، واربطه بموعد التركيب، ثم تابعه من تبويب <b>المخابر</b> حتى «تم التركيب».', en: 'Start <b>from the tooth itself</b>: pick a lab treatment (crown, bridge, denture…) then <b>«Save + send to lab»</b> — the order is tied to the tooth and the session; link it to the fitting appointment, then follow it from the <b>Labs</b> tab to «Fitted».' },
      tip: { ar: 'لتجربة الخطوات عملياً دون حفظ أي شيء: افتح <b>البطاقة التجريبية</b> من الزرّ في آخر هذه الجولة.', en: 'To try the steps hands-on without saving anything, open the <b>demo card</b> from the button at the end of this tour.' } },

    /* ② بالبطاقة التجريبية: تفاعلي */
    { chap: 2, demo: true, id: 'lab-start', reveal: true, ico: '👆', ahead: AHEAD_LAB, prep: function () { labWaitUntil = 0; return closeOpenModals() + goTab('file'); },
      sel: function () { return $('[data-occ-cell="27"]') || $('[data-tooth-cell="27"]'); },
      act: { done: function () { return modalOpen('toothModal'); }, doIt: function (t) {
        /* النقرُ يُقرأ من السطح تحت المؤشّر (مسار SVG) لا من الخلية — فنرسله لما في منتصف السن */
        function fire() {
          var k = t.getBoundingClientRect(), cx = k.left + k.width / 2, cy = k.top + k.height / 2;
          /* أول طبقةٍ داخل السن تحت النقطة — يتجاوز ما قد يعلوه مؤقتاً (تلميحُ سنٍّ مجاور، الحاجز) */
          var hit = (document.elementsFromPoint ? document.elementsFromPoint(cx, cy) : []).filter(function (x) { return t.contains(x); })[0];
          if (!hit) return false;
          ['pointerdown', 'mousedown', 'pointerup', 'mouseup', 'click'].forEach(function (ev) { hit.dispatchEvent(new MouseEvent(ev, { bubbles: true, cancelable: true, view: window, clientX: cx, clientY: cy })); });
          return true;
        }
        if (!fire()) { try { t.scrollIntoView({ block: 'center' }); } catch (e) {} setTimeout(function () { if (!fire()) t.click(); }, 450); }
      } },
      title: { ar: 'ابدأ من السن', en: 'Start from the tooth' },
      body: { ar: 'سنرسل <b>تاجاً</b> للسن 27 إلى المخبر. البداية دائماً من <b>السن نفسه</b>، فيرتبط الطلب بالسن والجلسة والموعد تلقائياً. <b>اضغط على السن 27.</b>', en: 'We will send a <b>crown</b> for tooth 27 to the lab. Always start from <b>the tooth itself</b>, so the order is tied to the tooth, session and appointment. <b>Tap tooth 27.</b>' } },
    { chap: 2, demo: true, ico: '🔗', ahead: AHEAD_LAB, need: inTooth, onLost: { to: 'lab-start' },
      sel: function () { return $('#toothModal .tx-tab[data-txtab="prosthodontics"]'); },
      act: { done: function () { var t = $('#toothModal .tx-tab[data-txtab="prosthodontics"]'); return !!(t && t.classList.contains('tx-tab-active')); }, doIt: function (t) { t.click(); } },
      title: { ar: 'فئة العلاج', en: 'Treatment category' },
      body: { ar: 'افتح فئة <b>«تعويضات ثابتة»</b>.', en: 'Open the <b>«Fixed prosthodontics»</b> category.' } },
    { chap: 2, demo: true, ico: '🥽', ahead: AHEAD_LAB, need: inTooth, onLost: { to: 'lab-start' },
      sel: function () { return crownOpt(); },
      act: { done: labBtnShown, doIt: function (t) { t.click(); } },
      title: { ar: 'اختر التاج', en: 'Pick the crown' },
      body: { ar: 'اختر <b>التاج</b>. لأنه مفعّلٌ عليه <b>«يحتاج مخبراً»</b> في قائمة العلاجات، يظهر زرّ الإرسال إلى المخبر.', en: 'Pick the <b>crown</b>. Because it is marked <b>«Needs a lab»</b> in the treatment list, the send-to-lab button appears.' },
      tip: { ar: 'فعّل «يحتاج مخبراً» مرةً واحدة لكل علاجٍ مخبري (تيجان، جسور، أجهزة…) من صفحة قائمة العلاجات.', en: 'Mark «Needs a lab» once for each lab treatment (crowns, bridges, dentures…) on the treatment list page.' } },
    { chap: 2, demo: true, ico: '📌', ahead: AHEAD_LAB, need: inLabBtn, onLost: { to: 'lab-start' }, sel: function () { return $('#toothStatusPicker'); },
      title: { ar: 'منجز أم مخطّط؟', en: 'Done or planned?' },
      body: { ar: 'الحالة تحدّد كيف يُفتح طلب المخبر: <b>منجز</b> (أخذتَ الطبعة اليوم) ⇐ يُفتح <b>بتاريخ إرسال اليوم</b>. <b>مخطّط</b> (لم تُؤخذ الطبعة بعد) ⇐ يُفتح <b>مسودّة</b> بلا تاريخ إرسال، وترسله حين تأخذ الطبعة. في هذه التجربة اتركه «منجز».', en: 'The status decides how the lab order opens: <b>Done</b> (impression taken today) ⇒ it opens <b>with today as the send date</b>. <b>Planned</b> (no impression yet) ⇒ it opens as a <b>draft</b> with no send date, and you send it when you take the impression. For this walkthrough, leave it on «Done».' },
      tip: { ar: 'مع «منجز» يظهر <b>🔁 يحتاج جلسات متابعة</b> مُعلَّماً للتاج، لأنه يمتدّ على زيارات (تحضير ثم تركيب): تُضاف زياراته اللاحقة بـ«＋ متابعة» دون تكلفة.', en: 'With «Done», <b>🔁 Needs follow-up sessions</b> is ticked for a crown, as it spans visits (prep, then fitting): its later visits are added with «＋ Follow-up» at no cost.' } },
    { chap: 2, demo: true, ico: '🥽', need: inLabBtn, onLost: { to: 'lab-start' }, sel: function () { return $('#toothLabBtn'); },
      act: { done: labModal, doIt: function (t) { t.click(); } },
      title: { ar: '«حفظ + إرسال لمخبر»', en: '«Save + send to lab»' },
      body: { ar: 'يظهر هذا الزر <b>للعلاجات المخبرية وحدها</b>: يحفظ الجلسة ويفتح طلب المخبر <b>مباشرةً</b> دون مغادرة الملف. <b>اضغطه.</b>', en: 'This button appears <b>only for lab treatments</b>: it saves the session and opens the lab order <b>straight away</b>, without leaving the file. <b>Tap it.</b>' },
      tip: { ar: '<b>للجسر:</b> اضغط على <b>السن المقلوع</b> (مكان الفراغ) واختر «جسر» — تُحدَّد الدعامات تلقائياً ويمكنك إضافة دعامة — ثم الزر نفسه يفتح طلباً واحداً للجسر كله.', en: '<b>For a bridge:</b> tap the <b>missing tooth</b> (the gap) and pick «Bridge» — the abutments are set automatically and you can add one — then the same button opens one order for the whole bridge.' } },
    { chap: 2, demo: true, id: 'lab-fill', ico: '✅', need: labModal, onLost: LOST_LAB, sel: function () { var a = rowOf('labOrderTooth'); return a ? (a.parentElement && a.parentElement.contains($('#labOrderWorkType')) ? a.parentElement : a) : null; },
      title: { ar: 'معبّأ تلقائياً', en: 'Filled in for you' },
      body: { ar: '<b>رقم السن ونوع العمل</b> جاءا من الجلسة التي حفظتها — لا حاجة لإعادة كتابتهما.', en: 'The <b>tooth number and work type</b> come from the session you just saved — no need to type them again.' },
      tip: { ar: 'و<b>الطبيب المعالج</b> يُعبّأ من الجلسة أو الموعد — وعليه تُحتسب كلفة المخبر في تقارير الأطباء. وللأعمال المتكررة احفظ الطلب <b>🧩 قالباً</b>.', en: 'The <b>treating dentist</b> is filled from the session or appointment — the lab cost is counted against them in the dentist reports. For repeated work, save the order as a <b>🧩 template</b>.' } },
    { chap: 2, demo: true, ico: '📅', need: labModal, onLost: LOST_LAB, sel: function () { return rowOf('labOrderAppointment'); },
      title: { ar: 'اربطه بموعد التركيب', en: 'Link it to the fitting appointment' },
      body: { ar: 'اختر: <b>🔄 الموعد القادم تلقائياً</b>، أو موعداً محدّداً من مواعيد المريض، أو <b>📅 تحديد موعد التركيب الآن</b> فيُنشأ الموعد تلقائياً. بالربط يعرف النظام أن هذا الموعد <b>يحتاج عودة العمل من المخبر قبله</b>.', en: 'Choose <b>🔄 Next appointment automatically</b>, a specific appointment of the patient, or <b>📅 Set the fitting appointment now</b> to create it. Linked, the system knows this appointment <b>needs the work back from the lab first</b>.' },
      tip: { ar: 'الافتراضي «غير مربوط بموعد» — اربطه ليعمل تنبيه التأخير وحساب الاستحقاق.', en: 'The default is «Not linked» — link it so the late alert and the due date work.' } },
    /* بلاغ المالك (الموبايل): كانت خطوة شرح — الحاجز يمنع الاختيار، فيصل «حفظ» بلا مخبر («⚠️ اختر المخبر»). الآن تنفيذ: يختار الطبيب المخبر بنفسه */
    { chap: 2, demo: true, ico: '🎨', need: labModal, onLost: LOST_LAB, sel: function () { return rowOf('labOrderLabSelect'); },
      act: { done: function () { var x = $('#labOrderLabSelect'); return !!(x && x.value); }, doIt: function () {
        var x = $('#labOrderLabSelect'); if (!x) return;
        var opts = $$('option', x).filter(function (o) { return o.value; });
        var o = opts.filter(function (o) { return /مخبر تجريبي|Demo lab/.test(o.textContent); })[0] || opts[0];
        if (o) { x.value = o.value; x.dispatchEvent(new Event('change', { bubbles: true })); }
      } },
      title: { ar: 'المخبر', en: 'The lab' },
      body: { ar: 'اختر المخبر من القائمة، أو <b>＋</b> لإضافة مخبرٍ جديد في ثوانٍ. <b>اختر «مخبر تجريبي»</b> — جاهزٌ في البطاقة التجريبية.', en: 'Choose the lab from the list, or <b>＋</b> to add a new one in seconds. <b>Choose «Demo lab»</b> — it is ready on the demo card.' } },
    { chap: 2, demo: true, ico: '🎨', need: labModal, onLost: LOST_LAB, sel: function () { var g = rowOf('labOrderShade'); return g ? (g.closest('.form-row') || g) : null; },
      title: { ar: 'اللون والكلفة', en: 'Shade and cost' },
      body: { ar: 'اكتب اللون أو اضغط <b>🎨</b> لاختيار الرمز من دليل <b>VITA classical</b> أو <b>3D-MASTER</b> أو <b>Chromascop</b> فيُكتب وحده. و<b>الكلفة</b> ما تدفعه العيادة للمخبر عن هذا العمل.', en: 'Type the shade or tap <b>🎨</b> to pick it from the <b>VITA classical</b>, <b>3D-MASTER</b> or <b>Chromascop</b> guide. The <b>cost</b> is what the clinic pays the lab for this work.' },
      tip: { ar: 'ألوان العيّنات على الشاشة تقريبية — المرجع هو الدليل الحقيقي في ضوء النهار.', en: 'On-screen swatches are approximate — the real guide in daylight is the reference.' } },
    { chap: 2, demo: true, ico: '💵', need: labModal, onLost: LOST_LAB, sel: function () { return rowOf('labOrderDateSent'); },
      title: { ar: 'تاريخ الإرسال', en: 'Send date' },
      body: { ar: 'يوم تسليم العمل للمخبر. <b>فارغٌ = مسودّة</b>: تُحفظ ولا تُحتسب حتى يخرج العمل فعلاً. ومن هذا التاريخ تُحتسب الكلفة على العيادة لصالح المخبر <b>في شهر الإرسال</b>.', en: 'The day the work is handed to the lab. <b>Empty = a draft</b>: saved but not counted until the work actually leaves. From this date the cost counts against the clinic, owed to the lab, <b>in the month it is sent</b>.' } },
    { chap: 2, demo: true, ico: '⏱', need: labModal, onLost: LOST_LAB, sel: function () { return rowOf('labOrderDateDue'); },
      title: { ar: 'تاريخ الاستحقاق يُحسب وحده', en: 'The due date is worked out for you' },
      body: { ar: 'من <b>«مدّة المخبر المعتادة»</b> للعلاج (في قائمة العلاجات) بأيام الدوام، و<b>لا يتجاوز موعد التركيب</b> المربوط؛ وإن كانت المدّة أطول من الوقت المتاح ينبّهك.', en: 'From the treatment\'s <b>usual lab turnaround</b> (in the treatment list) in working days, and <b>never after the linked fitting appointment</b>; if the turnaround is longer than the time left, you are warned.' },
      tip: { ar: 'إن لم تحدّد مدّةً للعلاج، يتعلّم النظام من مدد هذا المخبر في طلباتك السابقة.', en: 'With no turnaround set, the system learns from this lab\'s times on your earlier orders.' } },
    { chap: 2, demo: true, ico: '🪜', need: labModal, onLost: LOST_LAB, sel: function () { return $('#labStagesBox'); },
      title: { ar: 'مراحل العمل', en: 'Work stages' },
      body: { ar: 'للأعمال التي تعود إلى العيادة أكثر من مرة (الأجهزة المتحركة مثلاً): <b>طبعة نهائية ← تسجيل العضة ← تجربة الأسنان ← تسليم</b>، ولكل مرحلةٍ موعدها واستحقاقها. التاج رحلةٌ واحدة.', en: 'For work that comes back to the clinic more than once (dentures, for example): <b>final impression → bite registration → try-in → delivery</b>, each stage with its own appointment and due date. A crown is a single trip.' } },
    { chap: 2, demo: true, ico: '📎', need: labModal, onLost: LOST_LAB, sel: function () { return $('#lfsBox'); },
      title: { ar: 'المرفقات', en: 'Attachments' },
      body: { ar: 'صورة اللون أو المسح أو ملف PDF — تُحفظ مع الطلب وتظهر أيضاً في <b>ملفات المريض</b>.', en: 'A shade photo, a scan or a PDF — kept with the order and also shown in the <b>patient\'s files</b>.' } },
    { chap: 2, demo: true, ico: '🖨️', need: labModal, onLost: LOST_LAB, sel: function () { return firstShown($$('#labOrderModal .lsl-btn')); },
      title: { ar: 'ورقة الطلب', en: 'The lab slip' },
      body: { ar: 'ورقةٌ تُطبع وترافق الطبعة: الأسنان على المخطط، واللون، و«مطلوب قبل»، والتعليمات، وتوقيعان — <b>دون سعرٍ ولا هاتف المريض</b>.', en: 'A printed slip that goes with the impression: teeth on the chart, shade, «needed by», instructions and two signatures — <b>no price and no patient phone</b>.' },
      tip: { ar: 'مع تفعيل المساعد الذكي يظهر أيضاً <b>🤖 صياغة أمر مخبر</b> ثم <b>💬 حفظ + واتساب</b> لإرسال الأمر إلى رقم المخبر.', en: 'With the AI assistant on, <b>🤖 Draft a lab order</b> and <b>💬 Save + WhatsApp</b> also appear, to send the order to the lab\'s number.' } },
    { chap: 2, demo: true, ico: '💾', need: labModal, onLost: LOST_LAB, sel: function () { return $('#labOrderSaveBtn'); },
      act: { done: function () { return !labModal(); }, doIt: function (t) {
        var s = $('#labOrderLabSelect');
        if (s && !s.value) { var o = $$('option', s).filter(function (x) { return x.value; })[0]; if (o) { s.value = o.value; s.dispatchEvent(new Event('change', { bubbles: true })); } }
        t.click();
      } },
      title: { ar: 'احفظ الطلب', en: 'Save the order' },
      body: { ar: '<b>اضغط «حفظ».</b>', en: '<b>Tap «Save».</b>' } },
    { chap: 2, demo: true, id: 'lab-tab', ico: '🧪', prep: function () { return closeOpenModals() + goTab('labs'); },
      sel: function () { var c = $('#labOrdersContent'); return c ? (firstShown($$('#labOrdersContent > *')) || c) : null; },
      title: { ar: 'الطلب في تبويب «المخابر»', en: 'The order in the «Labs» tab' },
      body: { ar: 'كل طلبات المريض هنا: <b>الحالة</b>، والسن، ونوع العمل، والمخبر، والتواريخ.', en: 'All the patient\'s orders are here: <b>status</b>, tooth, work type, lab and dates.' } },
    { chap: 2, demo: true, ico: '👆', prep: function () { return goTab('labs'); }, sel: function () { return firstShown($$('#labOrdersContent .sy-act-primary, #labOrdersContent .sy-acts')); },
      title: { ar: 'تقدّمٌ بنقرة', en: 'One tap per step' },
      body: { ar: 'الزرّ الأساسي هو <b>الخطوة التالية</b> دائماً: <b>📤 تم التسليم للمخبر ← 📦 تم الاستلام من المخبر ← ✓ تم الفحص ← 🤝 تم التركيب</b>، وكل نقرةٍ تختم تاريخها. و<b>✏️ تعديل</b> لتصحيح خطوةٍ بالخطأ أو إلغاء الطلب.', en: 'The main button is always <b>the next step</b>: <b>📤 Sent to the lab → 📦 Received from lab → ✓ Checked → 🤝 Fitted</b>, each tap stamping its date. <b>✏️ Edit</b> corrects a wrong step or cancels the order.' },
      tip: { ar: '<b>🔄 إعادة</b> يظهر بعد وصول العمل (تم الاستلام أو تم الفحص): تختار السبب إلزاماً، وتُسجَّل كل دورة إعادة وتدخل في أداء المخبر. وبعد الاستلام يظهر أيضاً <b>📱 أبلغ المريض</b>: رسالة واتساب بأن عمله صار جاهزاً.', en: '<b>🔄 Redo</b> appears once the work is back (received or checked): a reason is required, and each redo cycle is recorded and counts in the lab\'s performance. After receiving, <b>📱 Tell the patient</b> also appears: a WhatsApp message that the work is ready.' } },
    { chap: 2, demo: true, center: true, ico: '🔗', prep: function () { return goTab('labs'); },
      title: { ar: 'الربط مع الموعد', en: 'The link with the appointment' },
      body: { ar: 'في صفحة المواعيد يظهر على موعد التركيب حالُ الطلب: <b>⚠️ «متأخر»</b> إذا فات تاريخ الاستحقاق، أو حلّ يوم الموعد والعمل ما زال عند المخبر · <b>⏰ «الاستحقاق بعد الموعد»</b> إذا كان استحقاقه بعد يوم الموعد فقد لا يلحق — فتعرف قبل أن يصل المريض. وعند إنهاء الموعد وإكماله يُسجَّل الطلب <b>«تم التركيب»</b> معه.', en: 'On the Appointments page the fitting appointment shows the order\'s state: <b>⚠️ «Late»</b> if the due date has passed, or the appointment day has come and the work is still at the lab · <b>⏰ «Due after the appointment»</b> if its due date is after the appointment day, so it may not make it — you know before the patient arrives. When you finish and complete the appointment, the order is recorded as <b>«Fitted»</b> with it.' } },
    { center: true, final: true, ico: '🎉', cta: CTA_DEMO, prep: function () { return closeOpenModals() + goTab('file'); },
      title: { ar: 'هذا هو ملف المريض', en: 'That\'s the patient file' },
      body: { ar: 'باختصار للمخبر: <b>السن ← علاجٌ مخبري ← «حفظ + إرسال لمخبر» ← اربط موعد التركيب ← حفظ</b>، ثم الزرّ الأساسي خطوةً بخطوة حتى «تم التركيب».', en: 'In short, for the lab: <b>tooth → lab treatment → «Save + send to lab» → link the fitting appointment → Save</b>, then the main button step by step until «Fitted».' },
      tip: { ar: 'للتفاصيل خطوةً خطوة (الجلسة، الأسطح، الجذور، الدفعات، المواعيد): زر <b>🧭 جولة مفصّلة</b>. والشرح المكتوب في «📖 دليل هذا القسم».', en: 'For step-by-step details (sessions, surfaces, roots, payments, appointments): the <b>🧭 Detailed tour</b> button. The written guide is in «📖 Guide to this section».' } }
  ];

  var LABS = [
    { center: true, ico: '🧪',
      title: { ar: 'صفحة المخابر', en: 'The Labs page' },
      body: { ar: 'هنا <b>كل طلبات المخبر لكل المرضى</b> في مكانٍ واحد، وحساب كل مخبرٍ وأداؤه.', en: 'Here are <b>all lab orders for all patients</b> in one place, plus each lab\'s account and performance.' },
      tip: { ar: 'الأفضل أن يبدأ الطلب من ملف المريض (من السن)؛ وهذه الصفحة للمتابعة.', en: 'Orders are best started from the patient file (from the tooth); this page is for follow-up.' } },
    { sel: function () { return $('.stats-strip'); }, ico: '📊',
      title: { ar: 'الوضع بلمحة', en: 'At a glance' },
      body: { ar: '<b>قيد العمل</b>: مُرسَل، أو وصل ولم يُفحص، أو مُعاد · <b>جاهز للتركيب</b>: فُحص وصار جاهزاً · <b>طلبات هذا الشهر</b> · و<b>المستحق للمخابر</b>.', en: '<b>In progress</b>: sent, back but not checked, or redone · <b>Ready to fit</b>: checked and ready · <b>Orders this month</b> · and <b>owed to labs</b>.' } },
    { sel: function () { var l = $('#labsList'); return l ? (l.closest('.section') || l) : null; }, ico: '🏭',
      title: { ar: 'المخابر المسجّلة', en: 'Your labs' },
      body: { ar: 'لكل مخبرٍ <b>ذمّته</b>: «مستحق له» أو «رصيد لصالح العيادة» أو «الذمة مسدَّدة»، و<b>＋ مخبر جديد</b> للإضافة. المسودّات والطلبات الملغاة لا تدخل الذمّة.', en: 'Each lab shows its <b>balance</b>: «owed to it», «credit to the clinic» or «settled», and <b>＋ New lab</b> adds one. Drafts and cancelled orders are not counted.' } },
    { sel: function () { return firstShown($$('#labsList .lab-perf')); }, ico: '⏱',
      title: { ar: 'أداء المخبر', en: 'Lab performance' },
      body: { ar: 'من طلباتك الفعلية: <b>المدّة المعتادة</b> بأيام الدوام · <b>الالتزام بالموعد</b> · <b>نسبة الإعادة</b>. الأحمر أداءٌ ضعيف — قارن قبل أن تختار المخبر.', en: 'From your real orders: <b>usual turnaround</b> in working days · <b>on-time rate</b> · <b>redo rate</b>. Red means weak — compare before you choose a lab.' } },
    { sel: function () { return firstShown($$('#labsList [onclick^="openLabStatement"]')); }, ico: '💰',
      title: { ar: 'كشف حساب المخبر', en: 'Lab statement' },
      body: { ar: 'كل الأعمال وكلفها، و<b>الدفعات</b> التي دفعتها للمخبر مع طريقة الدفع، والرصيد. سجّل الدفعة من هنا فتظهر في المحاسبة.', en: 'All the work and its cost, the <b>payments</b> you made to the lab with the method, and the balance. Record a payment here and it shows in accounting.' } },
    { sel: function () { return $('.filters'); }, ico: '🚦',
      title: { ar: 'الفلاتر', en: 'Filters' },
      body: { ar: 'تظهر عند الحاجة: <b>⚠️ متأخر</b> (تجاوز الاستحقاق ولم يصل) · <b>⏰ قارب الموعد</b> (موعد التركيب قريب والعمل ما زال خارجاً) · <b>📅 بلا موعد تركيب</b> (عملٌ لمريضٍ ليس له موعد تركيبٍ قادم) · <b>📝 مسودّات</b> (لم تُرسَل بعد) — ثم الحالات. والبحث باسم المريض أو المخبر أعلى الصفحة.', en: 'Shown when needed: <b>⚠️ Late</b> (past due and not back) · <b>⏰ Near the appointment</b> (fitting soon, work still out) · <b>📅 No fitting appointment</b> (work for a patient with no upcoming fitting) · <b>📝 Drafts</b> (not sent yet) — then the statuses. Search by patient or lab name at the top.' } },
    { sel: function () { return firstShown($$('#ordersBody tr, #ordersCards > *')); }, ico: '📋',
      title: { ar: 'سطر الطلب', en: 'An order row' },
      body: { ar: 'المريض، والسن، ونوع العمل، والمخبر، واللون، وتاريخا الإرسال والاستحقاق، والكلفة، والحالة — والمتأخر عليه شارةٌ حمراء.', en: 'Patient, tooth, work type, lab, shade, send and due dates, cost and status — late orders carry a red badge.' } },
    { center: true, ico: '👆',
      title: { ar: 'دورة الطلب', en: 'An order\'s life' },
      body: { ar: 'الزرّ الأساسي في كل سطرٍ هو الخطوة التالية: <b>📤 تم التسليم للمخبر ← 📦 تم الاستلام من المخبر ← ✓ تم الفحص ← 🤝 تم التركيب</b>. وبعد وصول العمل يظهر <b>🔄 إعادة</b> بسببٍ إلزامي — والكلفة تبقى في شهر الإرسال الأول. ومن <b>✏️ تعديل</b> تصحّح خطوةً أو تلغي الطلب.', en: 'The main button on each row is the next step: <b>📤 Sent to the lab → 📦 Received from lab → ✓ Checked → 🤝 Fitted</b>. Once the work is back, <b>🔄 Redo</b> appears with a required reason — the cost stays in the month first sent. <b>✏️ Edit</b> corrects a step or cancels the order.' },
      tip: { ar: 'الأجهزة المتحركة على <b>مراحل</b> (طبعة نهائية ← تسجيل العضة ← تجربة الأسنان ← تسليم)، والزرّ يقول «📤 للمخبر: المرحلة التالية»، و«تم التركيب» للمرحلة الأخيرة وحدها.', en: 'Dentures go in <b>stages</b> (final impression → bite → try-in → delivery); the button reads «📤 To lab: next stage», and «Fitted» is for the last stage only.' } },
    { sel: function () { return $('.sd-page-head__actions [onclick^="openLabOrderModal"]'); }, ico: '＋',
      title: { ar: 'طلب جديد من هنا', en: 'A new order from here' },
      body: { ar: 'النافذة نفسها التي في ملف المريض، لكن تختار هنا المريض والسن بنفسك. للطلبات المرتبطة بجلسة استعمل ملف المريض.', en: 'The same window as in the patient file, but here you choose the patient and tooth yourself. For orders tied to a session, use the patient file.' } },
    { center: true, final: true, ico: '🎉',
      title: { ar: 'أنت جاهز!', en: 'You\'re all set!' },
      body: { ar: 'الدورة كاملة: <b>من السن في ملف المريض ← طلبٌ مربوط بموعد التركيب ← متابعةٌ من هنا بالزرّ الأساسي ← «تم التركيب» يوم الموعد</b>، والحساب مع المخبر من كشف الحساب.', en: 'The full cycle: <b>from the tooth in the patient file → an order linked to the fitting appointment → follow it here with the main button → «Fitted» on the day</b>, and settle with the lab from its statement.' },
      tip: { ar: 'التأخير يظهر أيضاً في لوحة التحكم ضمن «يحتاج إلى متابعة».', en: 'Late work also shows on the dashboard under «Needs follow-up».' } }
  ];

  var INVENTORY = [
    { center: true, ico: '📦',
      title: { ar: 'صفحة المخزون', en: 'The Inventory page' },
      body: { ar: 'هنا <b>مواد العيادة ومستلزماتها</b>: كم بقي من كل صنف، ومتى تطلبه، وما الذي قارب انتهاء صلاحيته.', en: 'Here are <b>the clinic\'s materials and supplies</b>: how much is left of each item, when to reorder it, and what is close to expiry.' },
      tip: { ar: 'المخزون للمتابعة والتنبيهات، ولا يدخل في أرباح المحاسبة أو مصاريفها — إلا ما تسجّله أنت مصروفاً من استلام طلبية.', en: 'Inventory is for tracking and alerts and is not counted in accounting profit or expenses — except what you record as an expense from an order receipt.' } },
    { sel: function () { return $('#mgGuide'); }, ico: '📖',
      title: { ar: 'كيف أُدخل المواد؟', en: 'How do I enter materials?' },
      body: { ar: 'دليلٌ يقسم المواد إلى <b>3 أنواع</b>: <b>مواد معدودة</b> (كبسولة بنج، إبرة) · <b>مواد سائبة ثمينة</b> تُعرَّف بوحدة الاستخدام الصغيرة لا بالعبوة (الكمبوزيت بوحدة «تطبيق») · <b>مواد رخيصة كثيرة الاستهلاك</b> (قطن، شاش) لا تُربط بعلاج وتُصحَّح بالجرد آخر الشهر.', en: 'A guide that splits materials into <b>3 types</b>: <b>countable items</b> (anaesthetic cartridge, needle) · <b>valuable bulk materials</b> defined by the small unit of use, not the pack (composite as «application») · <b>cheap high-use materials</b> (cotton, gauze) not linked to a treatment and corrected by a month-end count.' },
      tip: { ar: '<b>📋 نسخ مثال</b> يعبّئ نافذة الصنف جاهزةً — راجعها ثم احفظ.', en: '<b>📋 Copy example</b> fills the item window for you — review it, then save.' } },
    { sel: function () { return $('.sd-page-head__actions [onclick^="openItemModal"]'); }, ico: '＋',
      title: { ar: 'أضف صنفاً', en: 'Add an item' },
      body: { ar: 'الاسم والوحدة والكمية الحالية، ثم <b>حدّ التنبيه</b>: عنده أو تحته يُعدّ الصنف ناقصاً · و<b>كمية الطلب</b> التي تشتريها عادةً كل مرة، فيقترح النظام كم تطلب.', en: 'Name, unit and current quantity, then the <b>alert level</b>: at or below it the item counts as low · and the <b>order quantity</b> you usually buy each time, so the system suggests how much to order.' },
      tip: { ar: 'لصنفٍ له صلاحية اكتب <b>تاريخ صلاحية الرصيد الافتتاحي</b> ليُنبّهك قبل انتهائه. وسعر الشراء اختياري، ويفيد في تقدير كلفة الطلبية وقيمة الجرد.', en: 'For an item that expires, enter the <b>expiry date of the opening stock</b> so you are warned before it expires. The purchase price is optional and helps estimate order cost and count value.' } },
    { center: true, ico: '🧰',
      title: { ar: 'الخصم التلقائي مع العلاج', en: 'Automatic deduction with treatments' },
      body: { ar: 'في صفحة <b>العلاجات</b> اربط كل علاجٍ بموادّه من زر <b>🧰 المواد</b> مع الكمية لكل استخدام. وعند تسجيل جلسةٍ <b>منجزة</b> بهذا العلاج تظهر نافذة <b>«خصم مواد من المخزون»</b>: راجع الكميات (يمكن تعديلها) ثم <b>تأكيد الخصم</b>، أو <b>تخطّي</b>.', en: 'On the <b>Treatments</b> page, link each treatment to its materials from the <b>🧰 Materials</b> button, with the quantity per use. When you record a <b>completed</b> session with that treatment, the <b>«Deduct materials from stock»</b> window appears: review the quantities (you can edit them), then <b>Confirm deduction</b>, or <b>Skip</b>.' },
      tip: { ar: 'الجلسة المخطّطة لا يُخصم لها شيء حتى تُنجَز. والخصم يبدأ من الدفعة الأقرب انتهاءً.', en: 'Nothing is deducted for a planned session until it is completed. Deduction starts from the batch closest to expiry.' } },
    { sel: function () { return $('#summaryRow'); }, ico: '📊',
      title: { ar: 'الوضع بلمحة', en: 'At a glance' },
      body: { ar: '<b>إجمالي الأصناف</b> · <b>أصناف تحت حدّ التنبيه</b> (نافدة أو عند الحدّ وتحته) · <b>دفعات قاربت أو انتهت صلاحيتها</b> (خلال 30 يوماً أو منتهية).', en: '<b>Total items</b> · <b>items below the alert level</b> (out of stock, or at or below the level) · <b>batches near or past expiry</b> (within 30 days, or expired).' } },
    { sel: function () { return $('#lowStockCard'); }, ico: '⚠️',
      title: { ar: 'أصناف تحتاج إعادة طلب', en: 'Items to reorder' },
      body: { ar: 'كل صنفٍ نافد أو عند حدّ التنبيه وتحته، مع <b>الكمية المقترحة</b> في «يُطلب» (من كمية الطلب). <b>🛒 شراء</b> يسجّل ما اشتريته مباشرة، و<b>🧾 جهّز الطلبية</b> يجمع النواقص في طلبيةٍ واحدة للمورّد.', en: 'Every item that is out of stock or at or below its alert level, with the <b>suggested quantity</b> under «To order» (from the order quantity). <b>🛒 Purchase</b> records what you bought directly, and <b>🧾 Prepare order</b> gathers the shortages into one order for the supplier.' },
      tip: { ar: 'النقص يظهر أيضاً في لوحة التحكم ضمن «يحتاج إلى متابعة».', en: 'Shortages also show on the dashboard under «Needs follow-up».' } },
    { sel: function () { return $('#expiryCard'); }, ico: '⏳',
      title: { ar: 'الصلاحية', en: 'Expiry' },
      body: { ar: 'كل شحنةٍ لها تاريخ صلاحية تُسجَّل <b>دفعةً مستقلّة</b>، وتظهر هنا قبل انتهائها بـ30 يوماً مرتّبةً الأقرب انتهاءً أولاً — فاستعملها قبل غيرها. <b>✅ انتهت</b> يُخرج ما بقي منها من الكمية.', en: 'Each shipment with an expiry date is recorded as <b>a separate batch</b>, and shows here 30 days before it expires, closest first — so use it before the others. <b>✅ Finished</b> removes what is left of it from the quantity.' } },
    { prep: function () { return hScroll(firstShown($$('#itemsList tbody tr')), false); }, sel: function () { return firstShown($$('#itemsList tbody tr')); }, ico: '📋',
      title: { ar: 'سطر الصنف', en: 'An item row' },
      body: { ar: 'الكمية بلونها (<b>أحمر</b> نافد، <b>أصفر</b> ناقص، <b>أخضر</b> كافٍ)، وحدّ التنبيه، وسعر الشراء، وأقرب صلاحية. انقر السطر للتعديل، و<b>📜 السجل</b> يعرض كل حركات الصنف.', en: 'The quantity in colour (<b>red</b> out of stock, <b>yellow</b> low, <b>green</b> enough), the alert level, the purchase price and the nearest expiry. Click the row to edit, and <b>📜 History</b> lists all the item\'s movements.' } },
    { prep: function () { return hScroll(firstShown($$('#itemsList [onclick^="openMoveModal"]')), true); }, sel: function () { return firstShown($$('#itemsList [onclick^="openMoveModal"]')); }, ico: '🔄',
      title: { ar: 'حركة مخزون', en: 'A stock movement' },
      body: { ar: 'كل تغييرٍ في الكمية حركةٌ تُحفظ في السجل: <b>شراء / إضافة وارد</b> (مع الصلاحية ورقم الدفعة) · <b>استهلاك / صرف</b> · <b>مرتجع إلى المخزون</b> · <b>مرتجع للمورّد</b> · <b>تعديل جرد</b> بكتابة الكمية الصحيحة.', en: 'Every change in quantity is a movement saved in the history: <b>Purchase / incoming</b> (with expiry and batch number) · <b>Consumption / issue</b> · <b>Return to stock</b> · <b>Return to supplier</b> · <b>Count adjustment</b> by entering the correct quantity.' },
      tip: { ar: 'حتى تغيير الكمية من نافذة الصنف يُسجَّل «تعديل جرد»، فيبقى السجل كاملاً.', en: 'Even a quantity change from the item window is recorded as a «count adjustment», so the history stays complete.' } },
    { sel: function () { return $('[onclick="openCountModal()"]'); }, ico: '🧮',
      title: { ar: 'الجرد', en: 'Stock count' },
      body: { ar: 'عُدّ الموجود فعلاً واكتبه؛ الصنف الذي تتركه فارغاً لا يتغيّر، فيمكنك جرد قسمٍ واحد فقط. وعند <b>✅ اعتمد الجرد</b> يُسجَّل الفرق وتصبح الكمية هي المعدودة.', en: 'Count what is actually there and enter it; an item you leave empty does not change, so you can count just one section. On <b>✅ Approve count</b> the difference is recorded and the quantity becomes the counted one.' },
      tip: { ar: 'يمكنك طباعة ورقة عدٍّ فارغة، والجردات السابقة محفوظةٌ بفروقها وقيمتها.', en: 'You can print a blank count sheet, and past counts are kept with their differences and value.' } },
    { sel: function () { return $('[onclick="openLotModal()"]'); }, ico: '🧪',
      title: { ar: 'تتبّع دفعة (LOT)', en: 'Batch tracking (LOT)' },
      body: { ar: 'اكتب رقم الدفعة كما هو على العبوة لتعرف <b>كل مريضٍ استُعملت له</b> — مثلاً عند سحب المورّد لدفعة — ويمكنك تصدير النتيجة إلى Excel.', en: 'Enter the batch number as printed on the pack to find <b>every patient it was used for</b> — for example when the supplier recalls a batch — and export the result to Excel.' },
      tip: { ar: '<b>⬇️ كشف المخزون</b> ينزّل ملف Excel بكل الأصناف وكمياتها وقيمتها وأقرب صلاحية.', en: '<b>⬇️ Stock report</b> downloads an Excel file with every item, its quantity, value and nearest expiry.' } },
    { sel: function () { return $('.sd-page-head__actions [onclick^="openPoModal"]'); }, ico: '🚚',
      title: { ar: 'الطلبيات والموردون', en: 'Orders and suppliers' },
      body: { ar: 'الدورة: <b>🧾 جهّز الطلبية ← أرسلها للمورّد (واتساب أو طباعة أو Excel) واحفظها طلبية ← عند وصولها سجّل ما وصل</b> مع الصلاحية ورقم الدفعة، فتزيد الكميات وحدها. ويمكن الاستلام على دفعات، وإغلاق الطلبية إن لم يصل الباقي.', en: 'The cycle: <b>🧾 Prepare order → send it to the supplier (WhatsApp, print or Excel) and save it as an order → when it arrives, record what came</b> with expiry and batch number, and the quantities go up by themselves. You can receive in parts, and close the order if the rest will not come.' },
      tip: { ar: 'بعد الاستلام يفتح <b>💸 سجّلها مصروفاً</b> صفحة المصاريف معبّأةً بالمبلغ لتحفظه — وبهذا وحده تدخل كلفة الشراء في المحاسبة. وتبويب <b>🏪 الموردون</b> لأسمائهم وأرقامهم.', en: 'After receiving, <b>💸 Record as expense</b> opens the Expenses page filled with the amount for you to save — only then does the purchase cost enter accounting. The <b>🏪 Suppliers</b> tab keeps their names and numbers.' } },
    { center: true, final: true, ico: '🎉',
      title: { ar: 'أنت جاهز!', en: 'You\'re all set!' },
      body: { ar: 'باختصار: <b>أضف الأصناف بحدّ التنبيه ← اربطها بالعلاجات ← تُخصم مع كل جلسةٍ منجزة ← اطلب النواقص ← سجّل الاستلام ← اجرد آخر الشهر</b>.', en: 'In short: <b>add items with an alert level → link them to treatments → they are deducted with each completed session → order the shortages → record the receipt → count at month end</b>.' },
      tip: { ar: 'أعد الجولة متى شئت من زر <b>🧭 جولة تعريفية</b>، والشرح المكتوب في «📖 دليل هذا القسم».', en: 'Replay it any time from <b>🧭 Guided tour</b>; the written guide is in «📖 Guide to this section».' } }
  ];

  /* ═══════════════ الجولة المفصّلة (طلب المالك، 19 تشرين الثاني 2026) ═══════════════
     زرّ «🧭 جولة مفصّلة» في بطاقة أي مريض يفتح البطاقة التجريبية (?id=demo&tour=detail&from=…) — لا تُمسّ بطاقةٌ حقيقية.
     هناك يختار الطبيب فصلاً، وكل فصلٍ جولةٌ تفاعلية مستقلة بحالتها (sydent.tour.v1.<فصل>). */
  function closeAll() {
    var w = 0;
    ['labOrderModal', 'toothModal', 'newSessionEntryModal', 'matDeductModal', 'payModal', 'apptModal', 'canalModal', 'adjModal', 'regionalAreaModal', 'implantModal'].forEach(function (id) {
      if (modalOpen(id) && typeof window.closeModal === 'function') { try { window.closeModal(id); w = 200; } catch (e) {} }
    });
    /* نوافذُ ملف التقويم وحفظِ جلسة الوجه (ج5) والروشتة والتعليمات (ج6): تُغلق بلا حفظ — لا تبقى واحدةٌ مفتوحة تحت الفصل التالي */
    ['orthCaseModal', 'orthVisitModal', 'orthDxModal', 'orthPlanModal', 'orthStatusModal', 'faceSaveModal', 'rxModal', 'rxTemplatesModal', 'postOpModal'].forEach(function (id) {
      if (modalOpen(id) && typeof window.closeModal === 'function') { try { window.closeModal(id); w = 200; } catch (e) {} }
    });
    /* نافذةُ «فحص لثة جديد» (فصل فحص اللثة): ليست modal-overlay — تُخفى مباشرةً */
    var pn = document.getElementById('perioNewModal'); if (pn && pn.style.display === 'flex') { pn.style.display = 'none'; w = Math.max(w, 200); }
    /* نافذةُ المتابعة (فصل «جلسات المتابعة») واختيارُ علاجها وتعديلُ الجلسة: تُغلق بلا حفظ */
    ['fuModal', 'fuPickModal', 'sessEditModal'].forEach(function (id) {
      if (modalOpen(id) && typeof window.closeModal === 'function') { try { window.closeModal(id); w = 200; } catch (e) {} }
    });
    /* فصلٌ أُغلق أثناء الفحص الأولي أو التحديد المتعدد: لا يبقى الوضعُ مفتوحاً تحت الفصل التالي */
    /* نافذةُ تأكيدٍ بقيت مفتوحة (اعتمادُ خيارٍ بفصل الخطة): تُلغى — لا يبقى قرارٌ معلّقٌ تحت الفصل التالي */
    var dq = $('.sy-dialog [data-sy-act="cancel"]'); if (dq) { try { dq.click(); w = Math.max(w, 200); } catch (e) {} }
    if (window.__examMode === true && typeof window.toggleExamMode === 'function') { try { window.toggleExamMode(); w = Math.max(w, 200); } catch (e) {} }
    if (window.__batchMode === true && typeof window.toggleBatchMode === 'function') { try { window.toggleBatchMode(); w = Math.max(w, 200); } catch (e) {} }
    return w;
  }
  function nseOpen() { return modalOpen('newSessionEntryModal'); }
  function toothOpen() { return modalOpen('toothModal'); }
  function step2On() { var s = $('#toothStep2'); return !!(toothOpen() && s && s.style.display !== 'none'); }
  function txTab(cat) { return $('#txTabs .tx-tab[data-txtab="' + cat + '"]'); }
  function txTabOn(cat) { var t = txTab(cat); return !!(t && t.classList.contains('tx-tab-active')); }
  /* خيار العلاج: بالاسم أولاً (قائمة كل عيادةٍ مختلفة)، ثم بالمفتاح المبني */
  function txOpt(re, key) {
    var all = $$('#toothOptsContainer .topt').filter(shown);
    return all.filter(function (b) { return re.test(b.textContent); })[0] ||
      all.filter(function (b) { return (b.getAttribute('onclick') || '').indexOf("pickToothTreatment('" + key + "'") > -1; })[0] || null;
  }
  function chip(code) { return $$('#toothSurfaceChipsRow button').filter(function (b) { return (b.getAttribute('onclick') || '').indexOf("('" + code + "')") > -1; })[0] || null; }
  function chipOn(code) { var c = chip(code); return !!(c && /^\s*✓/.test(c.textContent)); }
  function chipsBox() { var c = $('#toothSurfaceChips'); return c && shown(c) ? c : null; }
  /* SVG بلا .click(): نرسل حدث النقر للعنصر نفسه */
  function tap(t) { if (!t) return; try { t.scrollIntoView({ block: 'center' }); } catch (e) {} ['pointerdown', 'mousedown', 'pointerup', 'mouseup', 'click'].forEach(function (ev) { t.dispatchEvent(new MouseEvent(ev, { bubbles: true, cancelable: true, view: window })); }); }
  var sessBase = 0;
  function sessCount() { return (window.sessions && window.sessions.length) || 0; }
  function saved() { return !toothOpen() && sessCount() > sessBase; }
  function saveStep(lostTo, body, ico) {
    return { chap: 'd', demo: true, ico: ico || '💾', need: function () { return toothOpen() || saved(); }, onLost: { to: lostTo }, prep: function () { sessBase = sessCount(); return 0; },
      sel: function () { return $('#toothFoot .btn-save-m'); }, act: { done: saved, doIt: function (t) { t.click(); } },
      title: { ar: '«حفظ كجلسة»', en: '«Save as a session»' }, body: body };
  }
  function tabStep(cat, lostTo, need, id, ahead) {
    var L = { restorative: { ar: '🦷 ترميمي', en: '🦷 Restorative' }, endodontics: { ar: '🌱 معالجة لبية', en: '🌱 Endodontics' } }[cat];
    return { chap: 'd', demo: true, id: id, ahead: ahead, ico: '📚', need: need || toothOpen, onLost: { to: lostTo }, sel: function () { return txTab(cat); },
      act: { done: function () { return txTabOn(cat); }, doIt: function (t) { t.click(); } },
      title: { ar: 'فئة العلاج', en: 'Treatment category' },
      body: { ar: 'العلاجات مرتّبة في <b>فئات</b>، وفي أولها «⭐ المفضلة» و«🔥 شائعة» إن وُجدت. افتح <b>' + L.ar + '</b>.', en: 'Treatments are grouped in <b>categories</b>, starting with «⭐ Favourites» and «🔥 Common» when you have them. Open <b>' + L.en + '</b>.' } };
  }
  var RE_COMPOSITE = /كومبوزت|كمبوزيت|كومبوزيت|composite/i, RE_RCT = /معالجة لبية|root canal/i;
  /* M262 (12/12/2026): الكتالوجُ الافتراضي ثلاثُ معالجاتٍ لبية بنوع السن — سنا الجولة (47 · 37/17/38) أرحاء ⇒ «معالجة لبية ارحاء»
     أولاً، ثم أيُّ «معالجة لبية» لعيادةٍ كتالوجُها أقدم (اسمٌ واحد). */
  var RE_RCT_MOL = /معالجة لبية (ا|أ)رحاء|molar/i;
  function rctOpt() { return txOpt(RE_RCT_MOL, 'custom_1797065783502') || txOpt(RE_RCT, 'root-canal'); }
  function surfaceTarget(n) {
    var a = $$('[data-occ-cell="' + n + '"]').concat($$('.tooth-cell[data-tooth-cell="' + n + '"]'));
    return firstShown(a) || a[0] || null;   /* قبل فتح تبويب الملف يكفي وجودُه — يُعاد الاختيار عند العرض */
  }

  /* أزرارُ سطر الجلسة (✏️ تعديل · 🗑️ حذف…) لأول سطرٍ ظاهر — للموظف بلا صلاحية التعديل لا زرَّ فتُتخطّى الخطوة */
  function sessRowActs() { var b = firstShown($$('#sessionsContent [data-test="pp-session-edit"]')); return b ? (b.closest('.sy-acts') || b) : null; }
  /* الطبيب سبق الجولة (نقر السن أو العلاج بنفسه): الفصل يلحق به إلى الخطوة التي تطابق الشاشة */
  var AH_TOOTH = { when: toothOpen, to: 'ds-tab' }, AH_S2 = { when: step2On, to: 'ds-chips' };
  /* ① الجلسة: الأساس */
  var D_SESS = [
    { chap: 'd', demo: true, id: 'ds-start', center: true, ico: '🗂️', prep: function () { return closeAll() + goTab('file'); },
      title: { ar: 'كيف تُسجَّل جلسة؟', en: 'How is a session recorded?' },
      body: { ar: 'كل علاجٍ يبدأ من <b>السن نفسه</b>: انقر السن (أو سطحه أو جذره) في المخطط، أو اضغط <b>جلسة جديدة</b> ثم اختر السن. النافذة واحدة في الطريقتين، ويرتبط العلاج بالسن تلقائياً. نجرّب هنا «جلسة جديدة».', en: 'Every treatment starts from <b>the tooth itself</b>: tap the tooth (or its surface or root) on the chart, or press <b>New session</b> and pick the tooth. It is the same window either way, and the treatment is tied to the tooth automatically. Here we try «New session».' } },
    { chap: 'd', demo: true, ico: '➕', ahead: AH_TOOTH, sel: function () { return $('.sd-page-head__actions [onclick="openNewSessionEntry()"]'); },
      act: { done: nseOpen, doIt: function (t) { t.click(); } },
      title: { ar: '«جلسة جديدة»', en: '«New session»' },
      body: { ar: 'يفتح شبكة الأسنان لتختار السن. <b>اضغطه.</b>', en: 'It opens the tooth grid so you can pick the tooth. <b>Tap it.</b>' } },
    { chap: 'd', demo: true, ico: '🧭', ahead: AH_TOOTH, need: nseOpen, onLost: { to: 'ds-start' }, sel: function () { return $('#newSessionEntryModal .nse-alt'); },
      title: { ar: 'مداخل أخرى', en: 'Other ways in' },
      body: { ar: 'تحت الشبكة ثلاثة مداخل: <b>علاج جماعي</b> (ربع، فك، فم، جهاز متحرك) · <b>جلسة بلا سن</b> (استشارة، أشعة، أخرى) · <b>جلسة متابعة</b> لاستكمال علاجٍ سابق بلا تكلفة.', en: 'Under the grid are three more ways in: <b>Group treatment</b> (quadrant, arch, mouth, denture) · <b>Session with no tooth</b> (consultation, X-ray, other) · <b>Follow-up session</b> to continue an earlier treatment at no cost.' } },
    { chap: 'd', demo: true, ico: '🦷', ahead: AH_S2, need: function () { return nseOpen() || toothOpen(); }, onLost: { to: 'ds-start' }, sel: function () { return $('#nseGrid [onclick="nsePick(15)"]'); },
      act: { done: toothOpen, doIt: function (t) { t.click(); } },
      title: { ar: 'اختر السن', en: 'Pick the tooth' },
      body: { ar: 'الأرقام الملوّنة: عليه علاج، مخطّط، مقلوع، مزروع. <b>اضغط السن 15.</b>', en: 'Coloured numbers: treated, planned, extracted, implant. <b>Tap tooth 15.</b>' } },
    tabStep('restorative', 'ds-start', null, 'ds-tab', AH_S2),
    { chap: 'd', demo: true, ico: '🦷', ahead: AH_S2, need: toothOpen, onLost: { to: 'ds-start' }, sel: function () { return txOpt(RE_COMPOSITE, 'custom_1781292854422'); },
      act: { done: step2On, doIt: function (t) { t.click(); } },
      title: { ar: 'اختر العلاج', en: 'Pick the treatment' },
      body: { ar: 'اختر <b>حشوة كومبوزت</b> (أو الحشوة التي في قائمتك).', en: 'Pick <b>Composite filling</b> (or the filling on your list).' },
      tip: { ar: 'القائمة من صفحة <b>قائمة العلاجات</b>: هناك تضيف علاجاتك وألوانها وأسعارها.', en: 'The list comes from the <b>Treatment list</b> page: add your treatments, colours and prices there.' } },
    { chap: 'd', demo: true, id: 'ds-chips', ico: '🔲', need: step2On, onLost: { to: 'ds-start' }, sel: function () { var c = $('#toothStep2AreaSlot #toothSurfaceChips'); return c && shown(c) ? c : null; },
      title: { ar: 'الأسطح', en: 'The surfaces' },
      body: { ar: 'من «جلسة جديدة» تظهر الأسطح <b>بعد</b> اختيار العلاج، والسطح الأوسط محدَّد. التفصيل في فصل «الحشوة والأسطح».', en: 'From «New session» the surfaces appear <b>after</b> you pick the treatment, with the middle surface selected. Details are in the «Fillings and surfaces» chapter.' } },
    { chap: 'd', demo: true, ico: '📌', need: step2On, onLost: { to: 'ds-start' }, sel: function () { return $('#toothStatusPicker'); },
      title: { ar: 'حالة العلاج', en: 'Treatment status' },
      body: { ar: '<b>منجز</b>: عُمل اليوم ويدخل في حساب المريض · <b>مخطط</b>: يدخل خطة العلاج ولا يُحسب في رصيد المريض حتى يُنجَز · <b>موجود</b> (من عيادتنا أو من عيادة أخرى) و<b>محوّل</b> و<b>مراقبة</b>: توثيقٌ على المخطط فقط، بلا جلسة ولا تكلفة.', en: '<b>Done</b>: carried out today and counted in the patient\'s account · <b>Planned</b>: goes into the treatment plan and is not counted in the balance until done · <b>Existing</b> (ours or another clinic\'s), <b>Referred</b> and <b>Watch</b>: recorded on the chart only, with no session and no cost.' },
      tip: { ar: 'مع «مراقبة» تختار <b>موعد المراجعة</b>: 3 أشهر أو 6 أشهر أو سنة.', en: 'With «Watch» you pick a <b>review time</b>: 3 months, 6 months or a year.' } },
    { chap: 'd', demo: true, ico: '🔁', need: step2On, onLost: { to: 'ds-start' }, sel: function () { var b = $('#fuNeedBox'); return b && shown(b) ? b : null; },
      title: { ar: 'يحتاج جلسات متابعة', en: 'Needs follow-up sessions' },
      body: { ar: 'للعلاج الذي يمتدّ على زيارات: يُسجَّل «قيد الإنجاز» بتكلفته، وتُضاف زياراته اللاحقة من <b>＋ متابعة</b> في الجلسات <b>بلا تكلفة جديدة</b>، وكل زيارةٍ تُسمّى <b>بخطوتها</b> (غسل أقنية، طبعة، تجربة…).', en: 'For treatment that spans visits: it is recorded «in progress» with its cost, and later visits are added with <b>＋ Follow-up</b> in Sessions <b>at no new cost</b>, each named by its <b>step</b> (canal irrigation, impression, try-in…).' },
      tip: { ar: 'يظهر مع «منجز» وحده، ويُعلَّم افتراضياً للمعالجة اللبية والتعويضات والزراعة والتقويم (وتغيّر ذلك لكل علاجٍ من قائمة العلاجات). للحشوة يبقى فارغاً.', en: 'It shows with «Done» only, and is ticked by default for endodontics, prosthodontics, implants and orthodontics (you can change that per treatment in the treatment list). For a filling it stays unticked.' } },
    { chap: 'd', demo: true, ico: '👨‍⚕️', when: function () { return !!(window.CLINIC_DOCTORS && window.CLINIC_DOCTORS.length); }, need: step2On, onLost: { to: 'ds-start' }, sel: function () { var g = $('#providerPickerGroup'); return g && shown(g) ? g : null; },
      title: { ar: 'الطبيب المعالج', en: 'Treating dentist' },
      body: { ar: 'يُختار تلقائياً: الطبيب المرتبط بحسابك، وإلا صاحب العيادة. غيّره إن عالج غيرك — الجلسة تُحسب للطبيب المختار في التقارير.', en: 'Chosen automatically: the dentist linked to your account, otherwise the clinic owner. Change it if someone else treated — the session counts for the chosen dentist in reports.' } },
    { chap: 'd', demo: true, ico: '💵', need: step2On, onLost: { to: 'ds-start' }, sel: function () { var c = $('#toothCost'); return c ? (c.closest('.form-row') || rowOf('toothCost')) : null; },
      title: { ar: 'التكلفة والتاريخ', en: 'Cost and date' },
      body: { ar: 'التكلفة تُعبّأ من <b>سعر العلاج</b> في قائمة العلاجات، وتعدّلها هنا. والتاريخ اليوم افتراضياً — غيّره لتسجيل جلسةٍ سابقة.', en: 'The cost is filled from the <b>treatment\'s price</b> in the treatment list, and you can change it here. The date is today by default — change it to record an earlier session.' } },
    { chap: 'd', demo: true, ico: '📝', need: step2On, onLost: { to: 'ds-start' }, sel: function () { return rowOf('toothNotes'); },
      title: { ar: 'الملاحظات', en: 'Notes' },
      body: { ar: 'اكتب ما عملت. ويمكنك حفظ نصٍّ متكرّر <b>قالبَ ملاحظة</b> واستعماله بنقرة، أو طلب <b>🤖 اقتراح ملاحظة</b> إن كان المساعد الذكي مفعّلاً في عيادتك.', en: 'Write what you did. You can save repeated text as a <b>note template</b> and reuse it with a tap, or ask for a <b>🤖 suggested note</b> if the AI assistant is on in your clinic.' } },
    saveStep('ds-start', { ar: 'اضغطه لتحفظ الجلسة.', en: 'Tap it to save the session.' }),
    /* 27/12/2026 (تحديث الجولة بعد M271): ✏️ تعديل الجلسة — شرحٌ على أزرار السطر، بلا فتح النافذة */
    { chap: 'd', demo: true, id: 'ds-row', ico: '✏️', need: function () { return !toothOpen(); }, prep: function () { return closeAll() + goTab('sessions'); }, sel: sessRowActs,
      title: { ar: 'أزرار سطر الجلسة', en: 'The session row buttons' },
      body: { ar: '<b>✏️ تعديل</b> يصحّح <b>الطبيب أو السعر أو التاريخ</b> دون حذف الجلسة · <b>🗑️ حذف</b> · وللعلاج المخطّط <b>✅ إكمال</b>، وللعلاج المخبري <b>🥽 مخبر</b>.', en: '<b>✏️ Edit</b> corrects the <b>dentist, price or date</b> without deleting the session · <b>🗑️ Delete</b> · a planned treatment also has <b>✅ Complete</b>, and a lab treatment <b>🥽 Lab</b>.' },
      tip: { ar: 'العلاج والسن يُغيَّران من المخطط لا من «تعديل». والتعديل للمالك والأطباء، ويمنحه المالك لموظفٍ من صلاحياته.', en: 'The treatment and the tooth are changed from the chart, not from «Edit». Editing is for the owner and dentists, and the owner can grant it to a staff member in their permissions.' } },
    { chap: 'd', demo: true, final: true, chapEnd: true, ico: '🗒️', prep: function () { return closeAll() + goTab('sessions'); }, sel: function () { return $('#tab-sessions .card') || $('#sessionsContent'); },
      title: { ar: 'الجلسات وخطة العلاج', en: 'Sessions and the treatment plan' },
      body: { ar: 'الجلسة هنا، وتلوّنت السنّ في المخطط: <b>مصمت</b> للمنجز و<b>بخطوط</b> للمخطّط. والمخطّط يُنجَز لاحقاً من نافذة السن (<b>تم إنجاز العلاج المخطّط</b>) أو مع إكمال موعده المربوط.', en: 'The session is here, and the tooth is coloured on the chart: <b>solid</b> for done, <b>striped</b> for planned. A planned treatment is completed later from the tooth window (<b>The planned treatment is done</b>) or together with its linked appointment.' } }
  ];

  /* 📏 سطرُ أطوال الأقنية تحت جلسة المعالجة اللبية (pp-canals.js cnSessLine) ونافذتُه */
  function canalLine() { return firstShown($$('#sessionsContent .cn-line')); }
  function canalOn() { return modalOpen('canalModal'); }
  var AH_FILL = { when: step2On, to: 'df-status' };
  /* ② الحشوة والأسطح */
  var D_FILL = [
    { chap: 'd', demo: true, id: 'df-start', reveal: true, ico: '👆', prep: function () { return closeAll() + goTab('file'); }, sel: function () { return surfaceTarget(46); },
      act: { done: function () { return toothOpen() && !!chip('M'); }, doIt: function () { tap(firstShown($$('[data-occ-cell="46"] .crown-surface[data-surface="O"]').concat($$('.tooth-shape .crown-surface[data-tooth="46"][data-surface="O"]')))); } },
      title: { ar: 'انقر السطح', en: 'Tap the surface' },
      body: { ar: 'كل سنٍّ في المخطط مقسّم إلى <b>أسطح</b> (إطباقي، إنسي، وحشي، دهليزي، لساني) <b>وجذور</b>. <b>انقر السطح الإطباقي للسن 46</b> (الوسط): تُفتح النافذة على هذا السطح بالعلاجات المناسبة له.', en: 'Each tooth on the chart is split into <b>surfaces</b> (occlusal, mesial, distal, buccal, lingual) <b>and roots</b>. <b>Tap the occlusal surface of tooth 46</b> (the middle): the window opens on that surface with the treatments that fit it.' } },
    { chap: 'd', demo: true, ico: '🔲', ahead: AH_FILL, need: function () { return toothOpen() && !!chip('M'); }, onLost: { to: 'df-start' }, sel: chipsBox,
      act: { done: function () { return chipOn('M') && chipOn('D'); }, doIt: function () { ['M', 'D'].forEach(function (k) { if (!chipOn(k)) { var c = chip(k); if (c) c.click(); } }); } },
      title: { ar: 'الأسطح المشمولة', en: 'Surfaces included' },
      body: { ar: 'السطح الذي نقرته محدَّد. <b>أضف إنسي ووحشي</b> لحشوةٍ واحدة على ثلاثة أسطح (MOD).', en: 'The surface you tapped is selected. <b>Add mesial and distal</b> for one filling on three surfaces (MOD).' } },
    { chap: 'd', demo: true, ico: '✅', ahead: AH_FILL, need: function () { return toothOpen() && !!chip('M'); }, onLost: { to: 'df-start' }, sel: chipsBox,
      title: { ar: 'سطرٌ واحد وتكلفة واحدة', en: 'One line, one cost' },
      body: { ar: 'الأسطح الثلاثة تصير <b>ترميماً واحداً</b>: جلسة واحدة بتكلفتها، لا ثلاث. والعنوان يذكر الأسطح المختارة.', en: 'The three surfaces become <b>one restoration</b>: one session with its cost, not three. The title lists the chosen surfaces.' },
      tip: { ar: 'يبقى سطحٌ واحد على الأقل محدَّداً. ونقر سطحٍ من ترميمٍ مركّبٍ قائم يفتحه كاملاً لتعدّله.', en: 'At least one surface stays selected. Tapping a surface of an existing multi-surface restoration opens the whole of it for editing.' } },
    tabStep('restorative', 'df-start', null, null, AH_FILL),
    { chap: 'd', demo: true, ico: '🦷', ahead: AH_FILL, need: toothOpen, onLost: { to: 'df-start' }, sel: function () { return txOpt(RE_COMPOSITE, 'custom_1781292854422'); },
      act: { done: step2On, doIt: function (t) { t.click(); } },
      title: { ar: 'اختر الحشوة', en: 'Pick the filling' },
      body: { ar: 'من «🦷 ترميمي»: حشوة كومبوزت، والحشوتان المخبريتان Inlay و Onlay للأسنان الخلفية، ومن «🛡️ وقائي» سادّ الشقوق. <b>اختر حشوة كومبوزت.</b>', en: 'Under «🦷 Restorative»: composite filling, and the lab-made Inlay and Onlay for back teeth; under «🛡️ Preventive»: fissure sealant. <b>Pick Composite filling.</b>' } },
    { chap: 'd', demo: true, id: 'df-status', ico: '📌', need: step2On, onLost: { to: 'df-start' }, sel: function () { return $('#toothStatusPicker'); },
      title: { ar: 'منجز، والتكلفة', en: 'Done, and the cost' },
      body: { ar: 'اترك الحالة <b>«منجز»</b>. والتكلفة والطبيب والتاريخ كما في فصل «الجلسة: الأساس».', en: 'Leave it on <b>Done</b>. Cost, dentist and date work as in the «Session basics» chapter.' } },
    saveStep('df-start', { ar: 'اضغطه لتحفظ الحشوة.', en: 'Tap it to save the filling.' }),
    { chap: 'd', demo: true, final: true, chapEnd: true, reveal: true, ico: '🎨', prep: function () { return closeAll() + goTab('file'); }, sel: function () { return surfaceTarget(46); },
      title: { ar: 'الأسطح في المخطط', en: 'The surfaces on the chart' },
      body: { ar: 'تلوّنت <b>الأسطح الثلاثة</b> بلون الحشوة، والجلسة في «الجلسات» بسطرٍ واحد.', en: 'The <b>three surfaces</b> now carry the filling\'s colour, and the session is one line in «Sessions».' },
      tip: { ar: 'من «جلسة جديدة» الترتيب معكوس: <b>السن ← العلاج ← الأسطح</b>، والسطح الأوسط (الإطباقي للخلفي، القاطع للأمامي) محدَّد مسبقاً.', en: 'From «New session» the order is reversed: <b>tooth → treatment → surfaces</b>, with the middle surface (occlusal for back teeth, incisal for front teeth) already selected.' } }
  ];

  /* ③ المعالجة اللبية والجذور */
  function rootFlow() { return toothOpen() && !!chip('R1'); }
  var AH_ENDO = { when: step2On, to: 'de-fu' };
  var D_ENDO = [
    { chap: 'd', demo: true, id: 'de-start', reveal: true, ico: '👆', prep: function () { return closeAll() + goTab('file'); }, sel: function () { return $('.tooth-shape .root-part[data-tooth="47"][data-surface="R1"]'); },
      act: { done: rootFlow, doIt: function (t) { tap(t); } },
      title: { ar: 'انقر الجذر', en: 'Tap the root' },
      body: { ar: 'في الصورة الجانبية للمخطط <b>انقر جذر السن 47</b>. نقر الجذر يعرض <b>العلاجات المناسبة للجذر</b>.', en: 'In the side view of the chart, <b>tap a root of tooth 47</b>. Tapping a root shows <b>the treatments that fit a root</b>.' } },
    { chap: 'd', demo: true, ico: '🌿', ahead: AH_ENDO, need: rootFlow, onLost: { to: 'de-start' }, sel: chipsBox,
      act: { done: function () { return chipOn('R1') && chipOn('R2'); }, doIt: function () { var a = $('#toothSurfaceChipsRow [onclick="selectAllRootChips()"]'); if (a) a.click(); } },
      title: { ar: 'الجذور المشمولة', en: 'Roots included' },
      body: { ar: 'السن 47 له جذران: <b>الجذر الإنسي</b> و<b>الجذر الوحشي</b>. اختر جذراً أو أكثر، أو <b>اضغط «كل الجذور»</b>.', en: 'Tooth 47 has two roots: <b>mesial</b> and <b>distal</b>. Pick one root or more, or <b>tap «All roots»</b>.' },
      tip: { ar: 'الرحى العلوية ثلاثة جذور: الدهليزي الإنسي، الدهليزي الوحشي، الحنكي. وللسن وحيد الجذر لا تظهر هذه الأزرار.', en: 'Upper molars have three roots: mesiobuccal, distobuccal and palatal. A single-rooted tooth shows no root buttons.' } },
    { chap: 'd', demo: true, ico: '✅', ahead: AH_ENDO, need: rootFlow, onLost: { to: 'de-start' }, sel: chipsBox,
      title: { ar: 'معالجة واحدة', en: 'One treatment' },
      body: { ar: 'كل الجذور = <b>معالجة واحدة</b>: سطرٌ واحد وتكلفة واحدة، لا علاجٌ لكل قناة.', en: 'All roots = <b>one treatment</b>: one line and one cost, not one per canal.' } },
    tabStep('endodontics', 'de-start', rootFlow, null, AH_ENDO),
    { chap: 'd', demo: true, ico: '🌱', ahead: AH_ENDO, need: toothOpen, onLost: { to: 'de-start' }, sel: rctOpt,
      act: { done: step2On, doIt: function (t) { t.click(); } },
      title: { ar: 'اختر العلاج', en: 'Pick the treatment' },
      body: { ar: 'في «🌱 معالجة لبية» علاجات الجذر: معالجة لبية امامية وضواحك وارحاء، إعادة معالجة، وتد فايبر ووتد برغي. السن 47 رحى: <b>اختر معالجة لبية ارحاء.</b>', en: 'Under «🌱 Endodontics» are the root treatments: anterior, premolar and molar root canal, retreatment, fibre post and screw post. Tooth 47 is a molar: <b>pick the molar root canal treatment.</b>' } },
    { chap: 'd', demo: true, id: 'de-fu', ico: '🔁', need: step2On, onLost: { to: 'de-start' }, sel: function () { var b = $('#fuNeedBox'); return b && shown(b) ? b : null; },
      title: { ar: 'على عدة زيارات', en: 'Over several visits' },
      body: { ar: '<b>🔁 يحتاج جلسات متابعة</b> معلَّمٌ تلقائياً للمعالجة اللبية: تُسجَّل اليوم «قيد الإنجاز» بتكلفتها، والزيارات التالية تُضاف من <b>＋ متابعة</b> بلا تكلفة، وكلٌّ منها باسم خطوتها: <b>غسل أقنية · ضماد دوائي · تحضير أقنية · حشو أقنية · ترميم نهائي</b>.', en: '<b>🔁 Needs follow-up sessions</b> is ticked automatically for root canal treatment: it is recorded today «in progress» with its cost, and the next visits are added with <b>＋ Follow-up</b> at no cost, each under its step name: <b>canal irrigation · medicated dressing · canal preparation · obturation · final restoration</b>.' },
      tip: { ar: 'انتهت في زيارةٍ واحدة؟ ألغِ العلامة قبل الحفظ.', en: 'Finished in one visit? Untick it before saving.' } },
    saveStep('de-start', { ar: 'اضغطه لتحفظ المعالجة.', en: 'Tap it to save the treatment.' }),
    /* 27/12/2026 (تحديث الجولة بعد M279): 📏 أطوال الأقنية — السطرُ تحت جلسة المعالجة يفتح بطاقةَ أقنية السن (بالذاكرة: demoCanalsRpc) */
    { chap: 'd', demo: true, id: 'de-cn', ico: '📏', need: function () { return !toothOpen(); }, prep: function () { return closeAll() + goTab('sessions'); }, sel: canalLine,
      act: { done: canalOn, doIt: function (t) { t.click(); } },
      title: { ar: '«📏 أطوال الأقنية»', en: '«📏 Canal lengths»' },
      body: { ar: 'تحت جلسة المعالجة اللبية في «الجلسات» سطر <b>📏 أطوال الأقنية</b>: بطاقةٌ واحدة لكل سن تبقى معه في زيارات المتابعة. <b>اضغطه.</b>', en: 'Under the root canal session in «Sessions» is the <b>📏 Canal lengths</b> line: one card per tooth that stays with it through the follow-up visits. <b>Tap it.</b>' },
      tip: { ar: 'الزرّ نفسه في نافذة السن، وملخّص الأطوال يظهر في تلميح السن على المخطط.', en: 'The same button is in the tooth window, and the lengths summary shows in the tooth\'s tooltip on the chart.' } },
    { chap: 'd', demo: true, id: 'de-cnm', ico: '📐', need: canalOn, onLost: { to: 'de-end' }, sel: function () { return $('#canalModal .modal-body') || $('#canalModal .modal-box'); },
      title: { ar: 'بطاقة أقنية السن', en: 'The tooth\'s canal card' },
      body: { ar: 'الأقنية معبّأة حسب نوع السن. لكل قناة: <b>الطول بالمم</b> و<b>المرجع</b> و<b>الحالة</b> (طبيعية، متكلسة، أداة مكسورة، لم تُعالج)، وفي «تفاصيل»: آخر مبرد والاستدقاق والقمع. و<b>＋ قناة إضافية</b> لقناةٍ مثل MB2 بجذرها وجهتها.', en: 'The canals are filled in by tooth type. For each canal: the <b>length in mm</b>, the <b>reference</b> and the <b>state</b> (normal, calcified, separated instrument, not treated); under «Details»: final file, taper and master cone. <b>＋ Extra canal</b> adds one such as MB2 with its root and side.' },
      tip: { ar: 'اختر <b>طريقة تحديد الطول</b> (محدد الذروة أو الأشعة أو كلاهما)، و<b>📐 من الأشعة</b> يقيس القناة على صورةٍ معايَرة من ملفات المريض. لا حاجة للحفظ هنا — اضغط «التالي».', en: 'Choose <b>how the length was found</b> (apex locator, X-ray or both); <b>📐 From the X-ray</b> measures the canal on a calibrated image from the patient\'s files. No need to save here — press «Next».' } },
    { chap: 'd', demo: true, id: 'de-end', final: true, chapEnd: true, reveal: true, ico: '🎨', prep: function () { return closeAll() + goTab('file'); }, sel: function () { return $('.tooth-cell[data-tooth-cell="47"]'); },
      title: { ar: 'القنوات في المخطط', en: 'The canals on the chart' },
      body: { ar: 'تظهر <b>قناةٌ داخل كل جذرٍ معالَج</b>، ومع «كل الجذور» تُرسم <b>حجرة اللب</b> معها. وللتاج بعد المعالجة انقر <b>التاج نفسه</b> لا الجذر — والطريقة في فصل «الإرسال إلى المخبر».', en: 'A <b>canal appears inside each treated root</b>, and with «All roots» the <b>pulp chamber</b> is drawn too. For a crown afterwards, tap <b>the crown itself</b>, not the root — the steps are in the «Sending to the lab» chapter.' } }
  ];

  /* ④ جلسات المتابعة (طلب المالك، 31 كانون الأول 2026): «كيف تُسجَّل جلسات المتابعة — الحالية والقادمة مع ربطها بالموعد وكل التفاصيل».
     بعد «المعالجة اللبية» لأنه يبني على معالجتها «قيد الإنجاز» على السن 47: «الفصل التالي» يكمل عليها، وبطاقةٌ جديدة تسجّلها أولاً
     (خطوات fu0 — `when: fuNoBase`). يسجّل زيارةً تمّت ثم يخطّط الزيارة التالية ويربطها بموعد البطاقة القادم — كلُّه بالذاكرة وبلا تكلفة،
     فلا يتغيّر رصيدُ فصل الدفعات. الفصل لا يستدعي دوالَّ المتابعة: يقرأ الشاشة والجلسات وحدها. */
  function fuOn() { return modalOpen('fuModal'); }
  function fuPlanOn() { return fuOn() && !!$('#fuModal .fu-tab.on[data-mode="plan"]'); }
  function fuChip() { return firstShown($$('#sessionsContent [data-test="pp-session-followup"]')); }
  function fuKidN(st) { return (window.sessions || []).filter(function (x) { return x && x.parent_id && (x.status || 'completed') === st; }).length; }
  function fuNoBase() { return !(window.sessions || []).some(function (x) { return x && !x.parent_id && (x.status || 'completed') === 'completed' && !!x.followup_state; }); }
  function fuAskBtn() { return $('.sy-dialog[data-sy-kind="confirm"] .btn-sy-ok'); }
  function fuTog() { return firstShown($$('#sessionsContent [data-test="pp-fu-toggle"]')); }
  var fuKidBase = 0, fuPlanBase = 0, fuSavedAt = 0;
  /* بعد «حفظ جلسة المتابعة» يأتي سؤالُ الزيارة القادمة بعد لحظة (الحفظ يحدّث «آخر زيارة» أولاً): الخطوةُ تنتظره، وإن لم يأتِ
     (عُلّمت «آخر جلسة») تمضي بعد ثانيتين ونصف */
  function fuSavedDone() {
    if (fuOn() || fuKidN('completed') <= fuKidBase) return false;
    if (fuAskBtn()) return true;
    if (!fuSavedAt) fuSavedAt = Date.now();
    return Date.now() - fuSavedAt > 2500;
  }
  var AH_FU = { when: step2On, to: 'fu0-save' }, LOST_FU = { to: 'fu-add' }, LOST_FUP = { to: 'fu-ask' };
  var FU0_SAVE = saveStep('fu-start', { ar: '<b>🔁 يحتاج جلسات متابعة</b> معلَّمٌ تلقائياً للمعالجة اللبية، فتُسجَّل «قيد الإنجاز» بتكلفتها. <b>اضغط الحفظ.</b>', en: '<b>🔁 Needs follow-up sessions</b> is ticked automatically for a root canal, so it is recorded «in progress» with its cost. <b>Tap save.</b>' });
  FU0_SAVE.id = 'fu0-save'; FU0_SAVE.when = fuNoBase;
  var FU0_TAB = tabStep('endodontics', 'fu-start', rootFlow, null, AH_FU); FU0_TAB.when = fuNoBase;
  var D_FU = [
    { chap: 'd', demo: true, id: 'fu-start', center: true, ico: '🔁', prep: function () { return closeAll() + goTab('file'); },
      title: { ar: 'ما هي جلسة المتابعة؟', en: 'What is a follow-up session?' },
      body: { ar: 'علاجٌ يمتدّ على زيارات — معالجة لبية، تاج، جسر، زرعة، جهاز — يُسجَّل <b>مرةً واحدة بتكلفته</b> ويبقى <b>«قيد الإنجاز»</b>، وكل زيارةٍ بعده <b>جلسة متابعة بلا تكلفة</b> مربوطة به. هنا نسجّل <b>زيارةً تمّت</b>، ثم نخطّط <b>الزيارة التالية</b> ونربطها بموعد.', en: 'Treatment that spans visits — a root canal, a crown, a bridge, an implant, a denture — is recorded <b>once with its cost</b> and stays <b>«in progress»</b>; every later visit is a <b>follow-up session at no cost</b> tied to it. Here we record <b>a visit that took place</b>, then plan <b>the next visit</b> and link it to an appointment.' },
      tip: { ar: 'نعمل على معالجة السن 47 اللبية: إن سجّلتَها في الفصل السابق نكمل عليها، وإلا نسجّلها أولاً بأربع نقرات.', en: 'We work on the root canal of tooth 47: if you recorded it in the previous chapter we continue on it, otherwise we record it first in four taps.' } },
    { chap: 'd', demo: true, id: 'fu0-root', when: fuNoBase, reveal: true, ico: '👆', ahead: AH_FU, prep: function () { return closeAll() + goTab('file'); }, sel: function () { return $('.tooth-shape .root-part[data-tooth="47"][data-surface="R1"]'); },
      act: { done: rootFlow, doIt: function (t) { tap(t); } },
      title: { ar: 'أولاً: علاجٌ على زيارات', en: 'First: a treatment over visits' },
      body: { ar: 'نسجّل معالجةً لبية تُتابَع بعدها. <b>انقر جذر السن 47.</b>', en: 'We record a root canal to follow up on. <b>Tap a root of tooth 47.</b>' } },
    { chap: 'd', demo: true, when: fuNoBase, ico: '🌿', ahead: AH_FU, need: rootFlow, onLost: { to: 'fu0-root' }, sel: chipsBox,
      act: { done: function () { return chipOn('R1') && chipOn('R2'); }, doIt: function () { var a = $('#toothSurfaceChipsRow [onclick="selectAllRootChips()"]'); if (a) a.click(); } },
      title: { ar: 'كل الجذور', en: 'All roots' },
      body: { ar: '<b>اضغط «كل الجذور»</b>: معالجةٌ واحدة للسن كله.', en: '<b>Tap «All roots»</b>: one treatment for the whole tooth.' } },
    FU0_TAB,
    { chap: 'd', demo: true, when: fuNoBase, ico: '🌱', ahead: AH_FU, need: toothOpen, onLost: { to: 'fu0-root' }, sel: rctOpt,
      act: { done: step2On, doIt: function (t) { t.click(); } },
      title: { ar: 'المعالجة اللبية', en: 'The root canal' },
      body: { ar: 'السن 47 رحى: <b>اختر معالجة لبية ارحاء.</b>', en: 'Tooth 47 is a molar: <b>pick the molar root canal treatment.</b>' } },
    FU0_SAVE,
    { chap: 'd', demo: true, id: 'fu-add', ico: '➕', need: function () { return !toothOpen(); }, prep: function () { return closeAll() + goTab('sessions'); }, sel: fuChip,
      act: { done: fuOn, doIt: function (t) { t.click(); } },
      title: { ar: '«＋ متابعة»', en: '«＋ Follow-up»' },
      body: { ar: 'في «الجلسات»، بجانب كل علاجٍ يحتاج متابعة زرّ <b>＋ متابعة</b>. <b>اضغطه</b> على المعالجة اللبية.', en: 'In «Sessions», every treatment that needs follow-up has a <b>＋ Follow-up</b> button beside it. <b>Tap it</b> on the root canal.' },
      tip: { ar: 'والنافذة نفسها تُفتح من <b>نافذة السن</b> (🔁 تسجيل زيارة متابعة)، ومن <b>جلسة جديدة ← جلسة متابعة</b>، ومن <b>☑️ تحديد متعدد ← 🔁 متابعة</b> لعدة أسنان معاً.', en: 'The same window opens from the <b>tooth window</b> (🔁 Record a follow-up visit), from <b>New session → Follow-up session</b>, and from <b>☑️ Multi-select → 🔁 Follow-up</b> for several teeth at once.' } },
    { chap: 'd', demo: true, ico: '🦷', need: fuOn, onLost: LOST_FU, sel: function () { return $('#fuBase'); },
      title: { ar: 'العلاج الذي تتابعه', en: 'The treatment you follow up' },
      body: { ar: 'أعلى النافذة <b>العلاج الأساسي</b>: اسمه وسنّه وتاريخه وما سُجّل له من متابعات. الزيارة تُربط به، و<b>حسابها على جلسته الأساسية</b> — لا تكلفة جديدة.', en: 'At the top is the <b>base treatment</b>: its name, tooth, date and the follow-ups recorded so far. The visit is tied to it, and <b>it is charged on its base session</b> — no new cost.' },
      tip: { ar: 'أجرٌ إضافي في زيارةٍ لاحقة؟ سجّله <b>جلسةً جديدة</b> بسعرها، لا متابعة.', en: 'An extra fee at a later visit? Record it as a <b>new session</b> with its price, not a follow-up.' } },
    { chap: 'd', demo: true, ico: '🔀', need: fuOn, onLost: LOST_FU, sel: function () { return $('#fuTabs'); },
      title: { ar: 'زيارة تمّت أم الزيارة التالية؟', en: 'A visit that took place, or the next one?' },
      body: { ar: '<b>✅ زيارة تمّت</b>: تسجّل ما عملتَه اليوم أو في يومٍ مضى · <b>📅 الزيارة التالية</b>: تخطّط الزيارة القادمة وتربطها بموعد. نبدأ بـ«زيارة تمّت».', en: '<b>✅ Visit done</b>: record what you did today or on an earlier day · <b>📅 Next visit</b>: plan the coming visit and link it to an appointment. We start with «Visit done».' } },
    { chap: 'd', demo: true, ico: '📅', need: fuOn, onLost: LOST_FU, sel: function () { return $('#fuDateRow'); },
      title: { ar: 'تاريخ الزيارة', en: 'The visit date' },
      body: { ar: 'اليوم افتراضياً، وتغيّره لزيارةٍ سابقة — <b>لا قبل تاريخ العلاج نفسه ولا بعد اليوم</b>. ومع أكثر من طبيب يظهر <b>الطبيب المعالج</b>: طبيبُ العلاج الأساسي، وتغيّره إن عالج غيره.', en: 'Today by default; change it for an earlier visit — <b>not before the treatment\'s own date and not after today</b>. With more than one dentist the <b>treating dentist</b> shows: the base treatment\'s dentist, and you change it if someone else treated.' },
      tip: { ar: 'نسبة الطبيب تبقى على الجلسة الأساسية؛ وعدد زيارات المتابعة لكل طبيب يظهر في تقارير الأطباء.', en: 'The dentist\'s share stays on the base session; the number of follow-up visits per dentist shows in the dentist reports.' } },
    { chap: 'd', demo: true, id: 'fu-step', ico: '📝', need: fuOn, onLost: LOST_FU, sel: function () { return $('#fuStepGroup'); },
      act: { done: function () { var i = $('#fuStep'); return !!(i && String(i.value || '').trim()); }, doIt: function () { var c = $('#fuSteps .fu-step'); if (c) c.click(); } },
      title: { ar: 'ما تمّ في هذه الجلسة', en: 'What was done in this session' },
      body: { ar: 'خطواتٌ جاهزة <b>بحسب نوع العلاج</b> — للمعالجة اللبية: غسل أقنية · ضماد دوائي · تحضير أقنية · حشو أقنية · ترميم نهائي. <b>اضغط «غسل أقنية»</b>؛ ويمكنك جمع أكثر من خطوة أو الكتابة بكلماتك.', en: 'Ready steps <b>by treatment type</b> — for a root canal: canal irrigation · medicated dressing · canal preparation · canal obturation · final restoration. <b>Tap «Canal irrigation»</b>; you can combine several steps or write in your own words.' },
      tip: { ar: 'الزيارة تُسمّى بخطوتها في الجلسات والتقارير. وتُحفظ بخطوةٍ أو بملاحظةٍ على الأقل.', en: 'The visit is named by its step in Sessions and in reports. It is saved with at least a step or a note.' } },
    { chap: 'd', demo: true, ico: '✏️', need: fuOn, onLost: LOST_FU, sel: function () { var b = $('#fuStepEdit'); return b && shown(b) ? b : null; },
      title: { ar: '«✏️ تعديل القائمة»', en: '«✏️ Edit the list»' },
      body: { ar: 'القائمة قائمتك: <b>تضيف خطوةً وتعدّل اسمها وتحذفها وترتّبها</b>، وتعلّم الخطوة الأخيرة <b>«نهائية»</b>. التعديل <b>لهذا العلاج وحده</b> أو لتصنيفه كله، و«استعادة الافتراضي» تعيدها كما كانت.', en: 'The list is yours: <b>add a step, rename it, delete it and reorder</b>, and mark the last step <b>«final»</b>. The change applies <b>to this treatment only</b> or to its whole category, and «Restore defaults» brings it back.' },
      tip: { ar: 'يعدّلها المالك والأطباء، وغيرهم يختار منها. والزيارات المسجَّلة لا تتغيّر بتعديل القائمة.', en: 'The owner and dentists edit it; others pick from it. Visits already recorded do not change when the list is edited.' } },
    { chap: 'd', demo: true, ico: '🏁', need: fuOn, onLost: LOST_FU, sel: function () { var c = $('#fuLast'); return c ? (c.closest('label') || c) : null; },
      title: { ar: 'الملاحظات و«آخر جلسة»', en: 'Notes and «Last session»' },
      body: { ar: 'فوقها <b>الملاحظات</b> السريرية (اختيارية). و<b>«آخر جلسة — اكتمل العلاج»</b> تُغلق العلاج مع هذه الزيارة فيصير «اكتمل». <b>اتركها فارغة الآن</b>: المعالجة مستمرة.', en: 'Above it are the clinical <b>notes</b> (optional). <b>«Last session — the treatment is complete»</b> closes the treatment with this visit, so it reads «Complete». <b>Leave it unticked now</b>: the root canal continues.' },
      tip: { ar: 'إن كان للعلاج زيارةٌ مخطّطة وعلّمتَ «آخر جلسة»، يخبرك البرنامج قبل الحفظ أنها ستُلغى.', en: 'If the treatment has a planned visit and you tick «Last session», you are told before saving that it will be cancelled.' } },
    { chap: 'd', demo: true, id: 'fu-save', ico: '💾', need: function () { return fuOn() || fuKidN('completed') > fuKidBase; }, onLost: LOST_FU, prep: function () { fuKidBase = fuKidN('completed'); fuSavedAt = 0; return 0; }, sel: function () { return $('#fuSaveBtn'); },
      act: { done: fuSavedDone, doIt: function (t) { t.click(); } },
      title: { ar: '«حفظ جلسة المتابعة»', en: '«Save follow-up session»' },
      body: { ar: '<b>اضغطه</b>: تُحفظ الزيارة بلا تكلفة تحت علاجها.', en: '<b>Tap it</b>: the visit is saved at no cost under its treatment.' } },
    { chap: 'd', demo: true, id: 'fu-ask', ico: '❓', sel: function () { return fuAskBtn() || (fuOn() ? $('#fuModal .fu-tab[data-mode="plan"]') : fuChip()); },
      act: { done: fuPlanOn, doIt: function (t) { t.click(); } },
      title: { ar: 'الزيارة القادمة؟', en: 'The next visit?' },
      body: { ar: 'العلاج لم يكتمل، فيسألك البرنامج: <b>تحجز موعد الزيارة القادمة الآن؟</b> — <b>اضغط «📅 احجز الزيارة القادمة»</b>. و«لاحقاً» تُبقيه «قيد الإنجاز» بلا زيارةٍ قادمة، فيظهر في لوحة التحكم ضمن <b>«علاج قيد الإنجاز بلا موعد قادم»</b> حتى لا يُنسى المريض.', en: 'The treatment is not complete, so you are asked: <b>book the next visit now?</b> — <b>tap «📅 Book the next visit»</b>. «Later» keeps it «in progress» with no coming visit, and it shows on the dashboard under <b>«Treatment in progress, no upcoming appointment»</b> so the patient is not forgotten.' },
      tip: { ar: 'السؤال يأتي بعد كل زيارة متابعة ما دام العلاج «قيد الإنجاز» وبلا زيارةٍ مخطّطة. والطريق نفسه دائماً من <b>＋ متابعة</b> ثم <b>📅 الزيارة التالية</b>.', en: 'The question comes after every follow-up visit while the treatment is «in progress» with no planned visit. The same path is always <b>＋ Follow-up</b> then <b>📅 Next visit</b>.' } },
    { chap: 'd', demo: true, id: 'fu-plan', ico: '🗓️', need: fuPlanOn, onLost: LOST_FUP, sel: function () { return $('#fuStepGroup'); },
      title: { ar: 'ما سيتم في الزيارة التالية', en: 'What will be done at the next visit' },
      body: { ar: 'النافذة نفسها بوضع <b>📅 الزيارة التالية</b>. اختر الخطوة المتوقّعة (مثلاً <b>حشو أقنية</b>) فيظهر اسمها في الموعد وعند إنهائه — <b>اختيارية</b>، ويمكن تركها.', en: 'The same window in <b>📅 Next visit</b> mode. Pick the expected step (for example <b>Canal obturation</b>) and its name shows on the appointment and when it is finished — <b>optional</b>, you may leave it.' },
      tip: { ar: 'الزيارة التالية <b>مخطّطة</b>: لا تُحسب جلسةً ولا تدخل الحساب، وتصير جلسة متابعة حين يُنهى موعدها.', en: 'The next visit is <b>planned</b>: it is not counted as a session or in the account, and becomes a follow-up session when its appointment is finished.' } },
    { chap: 'd', demo: true, id: 'fu-appt', ico: '🔗', need: fuPlanOn, onLost: LOST_FUP, sel: function () { var g = $('#fuApptGroup'); return g && shown(g) ? g : null; },
      title: { ar: 'الربط بالموعد', en: 'Linking the appointment' },
      body: { ar: '<b>مواعيد المريض القادمة</b> تظهر هنا و<b>الأقرب محدَّد</b>: الزيارة تُربط به وتأخذ <b>يومه وطبيبه</b> (لذلك التاريخ مقفل). للمريض أكثر من موعد؟ اختر غيره. و<b>➕ موعد جديد</b> يفتح نافذة الموعد بعد الحفظ والزيارة مربوطةٌ بها.', en: 'The patient\'s <b>upcoming appointments</b> show here with <b>the nearest selected</b>: the visit is linked to it and takes <b>its day and dentist</b> (so the date is locked). More than one appointment? Pick another. <b>➕ New appointment</b> opens the appointment window after saving, with the visit linked to it.' },
      tip: { ar: 'مريضٌ بلا موعدٍ قادم: لا يظهر هذا القسم — تختار التاريخ ثم <b>📅 حفظ واحجز الموعد</b>.', en: 'A patient with no upcoming appointment: this section does not show — pick the date, then <b>📅 Save and book the appointment</b>.' } },
    { chap: 'd', demo: true, id: 'fu-psave', ico: '💾', need: function () { return fuPlanOn() || fuKidN('planned') > fuPlanBase; }, onLost: LOST_FUP, prep: function () { fuPlanBase = fuKidN('planned'); return 0; }, sel: function () { return $('#fuSaveBtn'); },
      act: { done: function () { return !fuOn() && fuKidN('planned') > fuPlanBase; }, doIt: function (t) { t.click(); } },
      title: { ar: 'حفظ الزيارة التالية', en: 'Saving the next visit' },
      body: { ar: 'الزرّ يقول ما سيفعله: <b>🔗 حفظ واربط بالموعد</b> لموعدٍ محجوز، أو <b>📅 حفظ واحجز الموعد</b> لموعدٍ جديد. <b>اضغطه.</b>', en: 'The button says what it will do: <b>🔗 Save and link to the appointment</b> for a booked one, or <b>📅 Save and book the appointment</b> for a new one. <b>Tap it.</b>' } },
    { chap: 'd', demo: true, id: 'fu-list', ico: '🗒️', need: function () { return !fuOn(); }, prep: function () { var w = closeAll() + goTab('sessions'), t = fuTog(); if (t && t.getAttribute('aria-expanded') !== 'true') { try { t.click(); } catch (e) {} } return w; }, sel: function () { var t = fuTog(); return t ? (t.closest('td') || t.closest('.fu-chips') || t) : null; },
      title: { ar: 'المتابعات تحت علاجها', en: 'Follow-ups under their treatment' },
      body: { ar: '<b>المتابعات (N)</b> يفتح زيارات العلاج تحته ويطويها. وشارة <b>«قيد الإنجاز»</b> بجانبه زرّ: منها تختار <b>✅ اكتمل العلاج</b>، أو <b>⏹ توقّف العلاج</b> مع سببه (قُلع السن، لم يعد المريض…)، و«اكتمل» و«توقّف» يُعاد فتحهما بضغطة.', en: '<b>Follow-ups (N)</b> opens the treatment\'s visits under it and folds them. The <b>«In progress»</b> badge beside it is a button: from it you choose <b>✅ The treatment is complete</b>, or <b>⏹ Treatment stopped</b> with its reason (tooth extracted, patient did not return…); «Complete» and «Stopped» reopen with one tap.' },
      tip: { ar: 'حذف الجلسة الأساسية يحذف متابعاتها معها، والبرنامج يذكر عددها قبل التأكيد.', en: 'Deleting the base session deletes its follow-ups with it, and you are told how many before confirming.' } },
    { chap: 'd', demo: true, id: 'fu-rows', ico: '↳', need: function () { return !fuOn(); }, sel: function () { var r = firstShown($$('#sessionsContent tr.fu-row')), g = r && r.querySelector('.fu-tag'); return g ? (g.closest('td') || g) : r; },   /* خانةُ «متابعة N» لا السطرُ كلُّه: سطرٌ بعرض الجدول يدفع البطاقة الطويلة (الإنجليزية) فوقه */
      title: { ar: 'زيارةٌ مخطّطة وزيارةٌ تمّت', en: 'A planned visit and a visit done' },
      body: { ar: 'كل زيارةٍ سطرٌ <b>«متابعة»</b> تحت علاجها: <b>المخطّطة</b> بتاريخ موعدها، و<b>التي تمّت</b> باسم خطوتها. على زيارةٍ مخطّطة <b>بلا موعد</b> (أو أُلغي موعدها) تظهر <b>📅 غير محجوزة</b>: اضغطها لتربطها بموعدٍ محجوز أو تحجز لها موعداً.', en: 'Each visit is a <b>«Follow-up»</b> line under its treatment: the <b>planned</b> one with its appointment date, and the <b>done</b> one under its step name. A planned visit <b>with no appointment</b> (or whose appointment was cancelled) shows <b>📅 Not booked</b>: tap it to link a booked appointment or book one for it.' },
      tip: { ar: '<b>✏️</b> على زيارةٍ تمّت يعدّل «ما تمّ» وملاحظاتها وتاريخها، و<b>🗑️</b> يحذفها وحدها.', en: '<b>✏️</b> on a visit done edits its «what was done», notes and date, and <b>🗑️</b> deletes it alone.' } },
    { chap: 'd', demo: true, id: 'fu-end', final: true, chapEnd: true, ico: '✅', prep: function () { return closeAll() + goTab('sessions'); }, sel: function () { return $('#tab-sessions .card') || $('#sessionsContent'); },
      title: { ar: 'يومَ الموعد', en: 'On the appointment day' },
      body: { ar: 'حين تُنهي الموعد (من صفحة المواعيد أو لوحة التحكم) <b>تصير الزيارة المخطّطة جلسةَ متابعة وحدها</b>، وتختار لعلاجها: <b>⏳ مستمر</b> أو <b>✅ اكتمل العلاج</b>. وموعدٌ انتهى بلا زيارةٍ مخطّطة يسألك: <b>«زيارة متابعة؟»</b> فتسجّلها من هناك.', en: 'When you finish the appointment (from the Appointments page or the dashboard) <b>the planned visit becomes a follow-up session by itself</b>, and you choose for its treatment: <b>⏳ Ongoing</b> or <b>✅ The treatment is complete</b>. An appointment finished with no planned visit asks you: <b>«A follow-up visit?»</b> and you record it from there.' },
      tip: { ar: '<b>زيارةٌ واحدة لعدة علاجات</b>: في نافذة المتابعة تُحدَّد معها العلاجات الأخرى «قيد الإنجاز» — تُسجَّل كلها بحفظٍ واحد وتُربط بالموعد نفسه.', en: '<b>One visit for several treatments</b>: in the follow-up window the other «in progress» treatments are selected with it — all are recorded in one save and linked to the same appointment.' } }
  ];

  /* ═══ فصولُ التشخيص (طلب المالك، 29 تشرين الثاني 2026): التشخيص ← العلاج · تشخيص اللب والجذور · الحالات السريرية والفحص الأولي ═══
     بعد «المعالجة اللبية» وقبل «المخبر»: تبني على نقر السطح والجذر و«كل الجذور». أسنانُها لا تمسّها الفصولُ الأخرى ولا بذورُ البطاقة
     (15 · 46 · 47 · 27 · 16 · 36 · 26)، وكلُّ علاجٍ فيها «مخطّط» — فلا يتغيّر رصيدُ فصل الدفعات بعدها. الحالةُ بمفتاح الفصل لا برقمه.
     إعادةُ الفصل على البطاقة نفسها (دون تحديث الصفحة): سنُّه الأول صار عليه ما سجّله الفصل، فيُختار عند بدء الفصل أولُ سنٍّ فارغ من مجموعته. */
  var DX_POOL = [45, 24, 25], DR_POOL = [37, 17, 38], DC_POOL = [44, 43, 33], EX_POOL = [34, 35, 14];
  var DX_T = DX_POOL[0], DR_T = DR_POOL[0], DC_T = DC_POOL[0], EX_T = EX_POOL[0];
  function freeTooth(pool) {
    for (var i = 0; i < pool.length; i++) { var m = tm(pool[i]); if (!Object.keys(m).some(function (k) { return k.charAt(0) !== '_' && m[k]; })) return pool[i]; }
    return pool[0];
  }
  /* نصٌّ فيه رقمُ السن المختار: {T} يُستبدل وقت العرض */
  function tn(get, o) { return function () { var n = String(get()); return { ar: o.ar.split('{T}').join(n), en: o.en.split('{T}').join(n) }; }; }
  function gDX() { return DX_T; } function gDR() { return DR_T; } function gDC() { return DC_T; } function gEX() { return EX_T; }
  function crownSurf(n, sf) {
    return firstShown($$('[data-occ-cell="' + n + '"] .crown-surface[data-surface="' + sf + '"]').concat($$('.tooth-shape .crown-surface[data-tooth="' + n + '"][data-surface="' + sf + '"]')));
  }
  function tm(n) { return (window.teethMap && window.teethMap[String(n)]) || {}; }
  function has(n, key) { var m = tm(n); return Object.keys(m).some(function (k) { return k.charAt(0) !== '_' && m[k] === key; }); }
  function dxTab() { return $('#txDxRow .tx-tab[data-txtab="diagnosis"]'); }
  function dxTabOn() { var t = dxTab(); return !!(t && t.classList.contains('tx-tab-active')); }
  function condTab() { return $('#txTabs .tx-tab[data-txtab="condition"]'); }
  function condTabOn() { var t = condTab(); return !!(t && t.classList.contains('tx-tab-active')); }
  function keyOpt(key) { return $$('#toothOptsContainer .topt').filter(shown).filter(function (b) { return (b.getAttribute('onclick') || '').indexOf("pickToothTreatment('" + key + "'") > -1; })[0] || null; }
  function picked(key) { return step2On() && window.pendingToothStatus === key; }
  function dxSugOn() { var b = $('#dxSuggestBox'); return !!(toothOpen() && b && shown(b)); }
  function dxTreatOn() { var b = $('#dxBanner'); return !!(step2On() && b && shown(b) && !$('#dxSuggestBox')); }
  function cardOn() { var c = $('#toothDxCard'); return !!(toothOpen() && c && shown(c)); }
  function listOn() { var h = $('#dxListHint'); return !!(toothOpen() && h && shown(h)); }
  function examOn() { return window.__examMode === true; }
  function examAllowed() { var b = $('#examToggleBtn'); return !!(b && b.style.display !== 'none'); }
  function footSave() { return $('#toothFoot .btn-save-m'); }
  /* «نفّذ عنّي» على عدّة نقرات (السن ← التبويب ← الخيار): كلُّ حلقةٍ تُنفَّذ مرةً وتنتظر نتيجتها قبل التالية */
  function chain(list) {
    var i = 0, fired = -1, t0 = 0;
    (function go() {
      if (i >= list.length || !active) return;   /* الفصل أُغلق: لا نقرةَ بعده */
      var it = list[i];
      if (it[0]()) { i++; return go(); }
      if (fired !== i) { fired = i; t0 = Date.now(); try { it[1](); } catch (e) {} }
      if (Date.now() - t0 > 7000) return;
      setTimeout(go, 250);
    })();
  }
  /* خيارُ تشخيصٍ في نافذة السن: التبويبُ أولاً إن لم يكن مفتوحاً */
  function dxPickSel(key) { return toothOpen() && !step2On() ? (dxTabOn() ? keyOpt(key) : dxTab()) : null; }
  function dxPickDo(n, key) {
    chain([[toothOpen, function () { tap(crownSurf(n, 'O')); }], [dxTabOn, function () { var t = dxTab(); if (t) t.click(); }],
      [function () { return picked(key); }, function () { var o = keyOpt(key); if (o) o.click(); }]]);
  }
  function sugFill() {
    var all = $$('#dxSuggestBox .dx-sg:not(.dx-sg-other)').filter(shown);
    return all.filter(function (b) { return RE_COMPOSITE.test(b.textContent); })[0] || all[0] || null;
  }
  function sugOn() { var b = sugFill(); return !!(b && b.classList.contains('selected')); }

  var AH_DXS = { when: dxSugOn, to: 'dx-sg' }, AH_DXT = { when: dxTreatOn, to: 'dx-banner' };
  /* ④ التشخيص ← العلاج */
  var D_DX = [
    { chap: 'd', demo: true, id: 'dx-start', center: true, ico: '🔬', prep: function () { return closeAll() + goTab('file'); },
      title: { ar: 'تشخيص أم حالة سريرية؟', en: 'Diagnosis or clinical finding?' },
      body: { ar: '<b>🔬 التشخيص</b> هو <b>سبب العلاج</b>: تسوس، كسر، حساسية عاجية، خراج، جذر متبقٍّ، انطمار، التهاب لب ردود أو غير ردود، تموّت لب، التهاب حول ذروي — يُسجَّل ثم يُربط بعلاجه. أمّا <b>🩺 الحالة السريرية</b> (قلح، انحسار لثوي…) فتوثيقٌ فقط، ولها فصلها.',
              en: 'A <b>🔬 diagnosis</b> is <b>the reason for a treatment</b>: caries, fracture, dentin hypersensitivity, abscess, retained root, impaction, reversible or irreversible pulpitis, pulp necrosis, apical periodontitis — you record it, then link it to its treatment. A <b>🩺 clinical finding</b> (calculus, gingival recession…) is for the record only, and has its own chapter.' },
      tip: tn(gDX, { ar: 'نجرّب هنا: <b>تسوس على السن {T} ← حشوة مربوطة به</b>.', en: 'Here we try: <b>caries on tooth {T} → a filling linked to it</b>.' }) },
    { chap: 'd', demo: true, id: 'dx-tap', reveal: true, ico: '👆', ahead: AH_DXS, prep: function () { return closeAll() + goTab('file'); }, sel: function () { return surfaceTarget(DX_T); },
      act: { done: toothOpen, doIt: function () { tap(crownSurf(DX_T, 'O')); } },
      title: { ar: 'انقر السطح', en: 'Tap the surface' },
      body: tn(gDX, { ar: 'التشخيص يُسجَّل حيث يقع. <b>انقر السطح الإطباقي للسن 45</b> (الوسط).', en: 'A diagnosis is recorded where it is. <b>Tap the occlusal surface of tooth {T}</b> (the middle).' }) },
    { chap: 'd', demo: true, id: 'dx-row', ico: '🔬', ahead: AH_DXS, need: toothOpen, onLost: { to: 'dx-tap' }, sel: dxTab,
      act: { done: dxTabOn, doIt: function (t) { t.click(); } },
      title: { ar: 'صف «🔬 التشخيص»', en: 'The «🔬 Diagnosis» row' },
      body: { ar: 'في نافذة السن صفّ <b>🔬 التشخيص</b> فوق أنواع العلاج، وصفّ <b>🩺 حالة سريرية</b> تحتها. <b>افتح «تشخيص السن (سبب العلاج)».</b>', en: 'In the tooth window the <b>🔬 Diagnosis</b> row sits above the treatment types, and the <b>🩺 Clinical finding</b> row below them. <b>Open «Tooth diagnosis (the reason for treatment)».</b>' } },
    { chap: 'd', demo: true, id: 'dx-pick', ico: '🦷', ahead: AH_DXS, need: toothOpen, onLost: { to: 'dx-tap' }, sel: function () { return keyOpt('cond-caries'); },
      act: { done: dxSugOn, doIt: function (t) { t.click(); } },
      title: { ar: 'اختر التشخيص', en: 'Pick the diagnosis' },
      body: { ar: 'التشخيصات كلها هنا. <b>اختر «تسوس (نخر)».</b>', en: 'All the diagnoses are here. <b>Pick «Caries (decay)».</b>' },
      tip: { ar: 'التسوس والكسر والحساسية على <b>السطح المنقور</b>؛ وتشخيص اللب وحول الذروة على <b>الجذر</b> — في الفصل التالي.', en: 'Caries, fracture and sensitivity go on <b>the clicked surface</b>; pulpal and apical diagnoses go on <b>the root</b> — in the next chapter.' } },
    { chap: 'd', demo: true, id: 'dx-sg', ico: '💡', ahead: AH_DXT, need: dxSugOn, onLost: { to: 'dx-tap' }, sel: function () { var b = $('#dxSuggestBox'); return b && shown(b) ? b : null; },
      title: { ar: '«💡 العلاج المناسب لهذا التشخيص»', en: '«💡 Suitable treatment for this diagnosis»' },
      body: { ar: 'علاجاتٌ مقترحة <b>من قائمة علاجات عيادتك</b> بأسعارها. اختيار أحدها يحفظ التشخيص ويفتح العلاج مربوطاً به. و<b>＋ علاج آخر من القائمة</b> لعلاجٍ غير المقترحة: يفتح قائمة العلاجات كاملةً والتشخيص مربوط.',
              en: 'Suggested treatments <b>from your clinic\'s treatment list</b>, with their prices. Picking one saves the diagnosis and opens the treatment linked to it. <b>＋ Another treatment from the list</b> is for a treatment not suggested: it opens the full treatment list with the diagnosis linked.' },
      tip: { ar: 'أو اضغط <b>«حفظ التشخيص»</b> وحده، وحدّد علاجه لاحقاً من <b>＋ اختر علاج هذا التشخيص</b> في بطاقة ملخّص السن.', en: 'Or press <b>«Save diagnosis»</b> on its own and choose its treatment later from <b>＋ Choose a treatment for this diagnosis</b> on the tooth summary card.' } },
    { chap: 'd', demo: true, id: 'dx-sgpick', ico: '🦷', ahead: AH_DXT, need: dxSugOn, onLost: { to: 'dx-tap' }, sel: sugFill,
      act: { done: sugOn, doIt: function (t) { t.click(); } },
      title: { ar: 'اختر الحشوة', en: 'Pick the filling' },
      body: { ar: '<b>اختر حشوة كومبوزت</b> (أو الحشوة المقترحة من قائمتك).', en: '<b>Pick Composite filling</b> (or the filling suggested from your list).' } },
    { chap: 'd', demo: true, id: 'dx-save', ico: '💾', need: toothOpen, onLost: { to: 'dx-tap' }, sel: footSave,
      act: { done: dxTreatOn, doIt: function (t) { t.click(); } },
      title: { ar: '«حفظ التشخيص ومتابعة العلاج»', en: '«Save diagnosis and continue to treatment»' },
      body: { ar: 'تغيّر زرّ الحفظ: يحفظ التشخيص ثم يفتح الحشوة <b>مربوطةً به</b>. <b>اضغطه.</b>', en: 'The save button has changed: it saves the diagnosis, then opens the filling <b>linked to it</b>. <b>Tap it.</b>' } },
    { chap: 'd', demo: true, id: 'dx-banner', ico: '🔗', need: dxTreatOn, onLost: { to: 'dx-tap' }, sel: function () { return $('#dxBanner'); },
      title: { ar: 'لافتة التشخيص', en: 'The diagnosis banner' },
      body: { ar: 'فوق النموذج: <b>🔬 التشخيص</b> — العلاج يُحفظ مربوطاً به سبباً له. وإن كان التشخيص على موضعٍ آخر من السن ظهر بجانبه <b>✕</b> لإلغاء الربط.', en: 'Above the form: <b>🔬 Diagnosis</b> — the treatment is saved linked to it, as its reason. When the diagnosis sits elsewhere on the tooth, a <b>✕</b> beside it removes the link.' } },
    { chap: 'd', demo: true, id: 'dx-status', ico: '📌', need: dxTreatOn, onLost: { to: 'dx-tap' }, sel: function () { return $('#toothStatusPicker'); },
      title: { ar: '«مخطط» افتراضياً', en: '«Planned» by default' },
      body: { ar: 'العلاج القادم من تشخيص يُفتح <b>مخططاً</b>: يدخل خطة العلاج ولا يُحسب في رصيد المريض. عالجته في الزيارة نفسها؟ غيّر <b>حالة العلاج</b> إلى <b>منجز</b> مباشرةً. في هذه التجربة اتركه «مخطط».',
              en: 'A treatment opened from a diagnosis starts as <b>Planned</b>: it goes into the treatment plan and is not counted in the patient\'s balance. Treated it in the same visit? Switch <b>Treatment status</b> to <b>Done</b> right here. For this walkthrough, leave it on «Planned».' },
      tip: { ar: '<b>🔁 يحتاج جلسات متابعة</b> يظهر مع «منجز» وحده — المخطط بلا متابعة.', en: '<b>🔁 Needs follow-up sessions</b> shows with «Done» only — a planned treatment has no follow-ups.' } },
    { chap: 'd', demo: true, id: 'dx-appt', ico: '📅', need: dxTreatOn, onLost: { to: 'dx-tap' }, sel: function () { var g = $('#toothApptGroup'); return g && shown(g) ? g : null; },
      title: { ar: '«📅 ربط بموعد»', en: '«📅 Link to an appointment»' },
      body: { ar: 'للعلاج المخطط: اختر <b>موعداً قائماً</b> للمريض فيُحفظ العلاج ضمنه، أو <b>＋ موعد جديد…</b> فتُفتح نافذة الموعد والعلاج مربوطٌ به. اتركه هنا «بلا موعد».',
              en: 'For a planned treatment: choose one of the patient\'s <b>existing appointments</b> and the treatment is saved within it, or <b>＋ New appointment…</b> to open the appointment window with the treatment linked. Leave it on «No appointment» here.' } },
    { chap: 'd', demo: true, id: 'dx-cost', ico: '💵', need: dxTreatOn, onLost: { to: 'dx-tap' }, sel: function () { var c = $('#toothCost'); return c ? (c.closest('.form-row') || rowOf('toothCost')) : null; },
      title: { ar: 'الطبيب والتكلفة والتاريخ', en: 'Dentist, cost and date' },
      body: { ar: 'كأي جلسة: <b>الطبيب المعالج</b>، و<b>التكلفة</b> من سعر العلاج، و<b>التاريخ</b>، و<b>الملاحظات</b> — ويُكتب التشخيص في الملاحظة <b>سبباً للعلاج</b> تلقائياً.',
              en: 'Like any session: <b>treating dentist</b>, <b>cost</b> from the treatment\'s price, <b>date</b> and <b>notes</b> — the diagnosis is written into the note <b>as the reason for treatment</b> automatically.' } },
    saveStep('dx-tap', { ar: 'اضغطه لتحفظ الحشوة المخططة مربوطةً بالتسوس.', en: 'Tap it to save the planned filling, linked to the caries.' }),
    { chap: 'd', demo: true, final: true, chapEnd: true, reveal: true, ico: '🎨', prep: function () { return closeAll() + goTab('file'); }, sel: function () { return surfaceTarget(DX_T); },
      title: { ar: 'التشخيص تحت العلاج', en: 'The diagnosis under its treatment' },
      body: tn(gDX, { ar: 'على السن {T} يبقى <b>رمز التسوس مرسوماً تحت الحشوة المخططة</b>، ويصير <b>«عولج»</b> عند إنجازها، ويعود تشخيصاً مفتوحاً إن أُزيلت. وفي <b>ملخّص السن</b> أعلى نافذته: تشخيص · علاج · حالته · الكلفة.',
              en: 'On tooth {T} the <b>caries symbol stays drawn under the planned filling</b>, becomes <b>«Treated»</b> when the filling is done, and turns back into an open diagnosis if the filling is removed. The <b>tooth summary</b> at the top of its window shows diagnosis · treatment · status · cost.' }),
      tip: { ar: 'الجذور والتشخيص اللبّي وبطاقة الملخّص بالتفصيل: الفصل التالي.', en: 'Roots, pulpal diagnoses and the summary card in detail: the next chapter.' } }
  ];

  /* ⑤ تشخيص اللب والجذور */
  function pulpSaved() { return !toothOpen() && has(DR_T, 'cond-pulpitis-irrev'); }
  function absSaved() { return !toothOpen() && has(DR_T, 'cond-abscess'); }
  var D_DXR = [
    { chap: 'd', demo: true, id: 'dr-start', reveal: true, ico: '👆', prep: function () { return closeAll() + goTab('file'); }, sel: function () { return surfaceTarget(DR_T); },
      act: { done: toothOpen, doIt: function () { tap(crownSurf(DR_T, 'O')); } },
      title: { ar: 'انقر السن', en: 'Tap the tooth' },
      body: tn(gDR, { ar: 'تشخيص اللب يخصّ <b>السن كاملاً</b>، فلا يهمّ أيّ سطحٍ تنقر. <b>انقر السن {T}.</b>', en: 'A pulpal diagnosis belongs to <b>the whole tooth</b>, so it does not matter which surface you tap. <b>Tap tooth {T}.</b>' }) },
    { chap: 'd', demo: true, id: 'dr-pulp', ico: '🔬', need: toothOpen, onLost: { to: 'dr-start' }, sel: function () { return dxPickSel('cond-pulpitis-irrev'); },
      act: { done: function () { return picked('cond-pulpitis-irrev'); }, doIt: function () { dxPickDo(DR_T, 'cond-pulpitis-irrev'); } },
      title: { ar: 'اختر «التهاب لب غير ردود»', en: 'Pick «Irreversible pulpitis»' },
      body: { ar: 'من صفّ <b>🔬 التشخيص</b>: التهاب لب ردود أو غير ردود، أو تموّت لب. <b>اختر «التهاب لب غير ردود».</b>', en: 'From the <b>🔬 Diagnosis</b> row: reversible or irreversible pulpitis, or pulp necrosis. <b>Pick «Irreversible pulpitis».</b>' } },
    { chap: 'd', demo: true, id: 'dr-root', ico: '🌿', need: function () { return picked('cond-pulpitis-irrev'); }, onLost: { to: 'dr-start' }, sel: function () { return $('#toothStep2Title'); },
      title: { ar: 'على الجذر', en: 'On the root' },
      body: { ar: 'نقرتَ سطحاً، لكن التشخيص اللبّي يُسجَّل <b>على الجذر مهما كان السطح المنقور</b> — العنوان يقول «كل الجذور»، ويُرسم في لبّ السن.', en: 'You tapped a surface, but a pulpal diagnosis is recorded <b>on the root whichever surface was tapped</b> — the title reads «All roots», and it is drawn in the pulp.' } },
    { chap: 'd', demo: true, id: 'dr-save1', ico: '💾', need: function () { return toothOpen() || pulpSaved(); }, onLost: { to: 'dr-start' }, sel: footSave,
      act: { done: pulpSaved, doIt: function (t) { t.click(); } },
      title: { ar: '«حفظ التشخيص» وحده', en: '«Save diagnosis» on its own' },
      body: { ar: 'لم تقرّر العلاج بعد؟ احفظ التشخيص وحده. <b>اضغط «حفظ التشخيص».</b>', en: 'Not decided on the treatment yet? Save the diagnosis on its own. <b>Tap «Save diagnosis».</b>' } },
    { chap: 'd', demo: true, id: 'dr-abs', reveal: true, ico: '🔴', sel: function () { return toothOpen() ? dxPickSel('cond-abscess') : surfaceTarget(DR_T); },
      act: { done: function () { return picked('cond-abscess'); }, doIt: function () { dxPickDo(DR_T, 'cond-abscess'); } },
      title: { ar: 'أضف «خراج»', en: 'Add «Abscess»' },
      body: tn(gDR, { ar: 'على السن نفسه تشخيصٌ حول ذروي أيضاً. <b>انقر السن {T} ثم اختر «خراج»</b> من صفّ التشخيص.', en: 'The same tooth also has an apical diagnosis. <b>Tap tooth {T}, then pick «Abscess»</b> from the diagnosis row.' }) },
    { chap: 'd', demo: true, id: 'dr-sites', ico: '📍', need: function () { return picked('cond-abscess'); }, onLost: { to: 'dr-abs' }, sel: function () { var b = $('#dxSiteBox'); return b && shown(b) ? b : null; },
      title: { ar: '«📍 جذر التشخيص»', en: '«📍 Diagnosis root»' },
      body: { ar: 'الخراج والالتهاب حول الذروي <b>عند ذروة الجذر</b>: اختر جذراً، أو أكثر، أو <b>«كل الجذور»</b> كما في العلاجات. هنا تبقى «كل الجذور».', en: 'An abscess or apical periodontitis sits <b>at the root apex</b>: choose one root, several, or <b>«All roots»</b>, as with treatments. Here we keep «All roots».' },
      tip: { ar: 'للسن وحيد الجذر لا يظهر هذا الاختيار.', en: 'A single-rooted tooth shows no root choice.' } },
    { chap: 'd', demo: true, id: 'dr-save2', ico: '💾', need: function () { return toothOpen() || absSaved(); }, onLost: { to: 'dr-abs' }, sel: footSave,
      act: { done: absSaved, doIt: function (t) { t.click(); } },
      title: { ar: 'اللبّي والحول ذروي معاً', en: 'Pulpal and apical together' },
      body: { ar: 'التشخيص اللبّي والحول ذروي <b>يُسجَّلان معاً للسن نفسه</b>، ولا يحلّ أحدهما محلّ الآخر. <b>اضغط «حفظ التشخيص».</b>', en: 'A pulpal and an apical diagnosis are <b>recorded together on the same tooth</b>; neither replaces the other. <b>Tap «Save diagnosis».</b>' } },
    { chap: 'd', demo: true, id: 'dr-card', reveal: true, ico: '👆', sel: function () { return surfaceTarget(DR_T); },
      act: { done: cardOn, doIt: function () { tap(crownSurf(DR_T, 'O')); } },
      title: { ar: 'افتح السن', en: 'Open the tooth' },
      body: tn(gDR, { ar: '<b>انقر السن {T} مرةً أخرى</b> لترى ما سُجّل عليه.', en: '<b>Tap tooth {T} again</b> to see what is recorded on it.' }) },
    { chap: 'd', demo: true, id: 'dr-sum', ico: '🦷', need: cardOn, onLost: { to: 'dr-card' }, sel: function () { return $('#toothDxCard'); },
      title: { ar: 'بطاقة «ملخّص السن»', en: 'The tooth summary card' },
      body: { ar: 'أعلى النافذة لكل سن: <b>التشخيص · العلاج · حالته · الكلفة</b>. التشخيصان هنا بلا علاج: «لم يُحدَّد بعد». والحالات السريرية في سطرٍ أسفلها.', en: 'At the top of the window for every tooth: <b>diagnosis · treatment · its status · cost</b>. The two diagnoses here have no treatment yet: «Not chosen yet». Clinical findings show in a line beneath.' } },
    { chap: 'd', demo: true, id: 'dr-go', ico: '＋', need: cardOn, onLost: { to: 'dr-card' }, sel: function () { return firstShown($$('#toothDxCard .dx-go')); },
      act: { done: dxSugOn, doIt: function (t) { t.click(); } },
      title: { ar: '«＋ اختر علاج هذا التشخيص»', en: '«＋ Choose a treatment for this diagnosis»' },
      body: { ar: 'تحت كل تشخيصٍ بلا علاج. <b>اضغطه لالتهاب اللب</b>: تظهر علاجاته المقترحة.', en: 'Under each diagnosis with no treatment. <b>Tap it for the pulpitis</b>: its suggested treatments appear.' } },
    { chap: 'd', demo: true, id: 'dr-other', ico: '📋', need: toothOpen, onLost: { to: 'dr-card' }, sel: function () { return firstShown($$('#dxSuggestBox .dx-sg-other')); },
      act: { done: listOn, doIt: function (t) { t.click(); setTimeout(function () { var f = footSave(); if (active && f && dxSugOn()) f.click(); }, 200); } },
      title: { ar: '«＋ علاج آخر من القائمة»', en: '«＋ Another treatment from the list»' },
      body: { ar: 'تريد علاجاً غير المقترحة؟ هذا الزر يفتح <b>قائمة العلاجات كاملةً</b> والتشخيص مربوط، وسطرٌ أعلاها يسمّيه. <b>اضغطه ثم «اختيار العلاج من القائمة».</b>', en: 'Want a treatment that is not suggested? This opens <b>the full treatment list</b> with the diagnosis linked, and a line above it names the diagnosis. <b>Tap it, then «Choose the treatment from the list».</b>' } },
    { chap: 'd', demo: true, id: 'dr-rct', ico: '🌱', need: toothOpen, onLost: { to: 'dr-card' },
      sel: function () { return step2On() ? null : (txTabOn('endodontics') ? rctOpt() : txTab('endodontics')); },
      act: { done: dxTreatOn, doIt: function () { chain([[function () { return txTabOn('endodontics'); }, function () { var t = txTab('endodontics'); if (t) t.click(); }],
        [dxTreatOn, function () { var o = rctOpt(); if (o) o.click(); }]]); } },
      title: { ar: 'معالجة لبية واحدة', en: 'One root canal treatment' },
      body: { ar: 'من «🌱 معالجة لبية» <b>اختر معالجة لبية ارحاء</b> (السن رحى): تُفتح مخططةً على كل الجذور، و<b>يرتبط بها التشخيصان معاً</b> — التهاب اللب والخراج.', en: 'Under «🌱 Endodontics» <b>pick the molar root canal treatment</b> (the tooth is a molar): it opens planned on all roots, and <b>both diagnoses link to it</b> — the pulpitis and the abscess.' } },
    saveStep('dr-card', { ar: 'اضغطه لتحفظ المعالجة المخططة.', en: 'Tap it to save the planned root canal treatment.' }),
    { chap: 'd', demo: true, final: true, chapEnd: true, reveal: true, ico: '🎨', prep: function () { return closeAll() + goTab('file'); }, sel: function () { return $('.tooth-cell[data-tooth-cell="' + DR_T + '"]'); },
      title: { ar: 'عند الذروة وفي الجلسات', en: 'At the apex and in sessions' },
      body: { ar: 'الخراج <b>دائرةٌ ممتلئة بهالة</b> عند ذروة كل جذر، والالتهاب حول الذروي <b>حلقةٌ مفرّغة</b>. وفي «الجلسات» تحت العلاج سطر <b>🔬 التشخيص</b>، وهو أيضاً في <b>تلميح السن</b> حين يمرّ المؤشّر فوقه في المخطط.',
              en: 'An abscess is a <b>filled circle with a halo</b> at each root apex, apical periodontitis an <b>open ring</b>. In «Sessions» the treatment carries a <b>🔬 Diagnosis</b> line, also shown in the <b>tooth tooltip</b> when the pointer is over it on the chart.' },
      tip: { ar: 'تشخيصٌ مفتوح سُجّل بالخطأ؟ <b>🔬 إزالة تشخيص</b> في نافذة السن — لا يمسّ العلاجات.', en: 'An open diagnosis recorded by mistake? <b>🔬 Remove diagnosis</b> in the tooth window — treatments are untouched.' } }
  ];

  /* ⑥ الحالات السريرية والفحص الأولي */
  function condSaved() { return !toothOpen() && has(DC_T, 'cond-calculus'); }
  function examOpt(key) { return $$('#examDxPalette .exam-tx, #examCondPalette .exam-tx').filter(function (b) { return (b.getAttribute('onclick') || '').indexOf("examPick('" + key + "')") > -1; })[0] || null; }
  var D_COND = [
    { chap: 'd', demo: true, id: 'dc-start', center: true, ico: '🩺', prep: function () { return closeAll() + goTab('file'); },
      title: { ar: 'الحالة السريرية: توثيق فقط', en: 'A clinical finding is for the record only' },
      body: { ar: '<b>🩺 الحالة السريرية</b> تُسجَّل على المخطط فقط — <b>بلا علاجٍ ولا تكلفة ولا سطرٍ بالحساب ولا جلسة</b>: قلح، انحسار لثوي، بقعة بيضاء، تماس مفتوح، غير بازغ، تآكل، انزياح.',
              en: 'A <b>🩺 clinical finding</b> is recorded on the chart only — <b>no treatment, no cost, no account line and no session</b>: calculus, gingival recession, white spot, open contact, unerupted, wear, drift.' },
      tip: { ar: 'الفرق عن التشخيص: التشخيص يُربط بعلاجٍ ويصير «عولج»، والحالة تبقى توثيقاً.', en: 'The difference from a diagnosis: a diagnosis is linked to a treatment and becomes «Treated»; a finding stays a record.' } },
    { chap: 'd', demo: true, id: 'dc-tap', reveal: true, ico: '👆', prep: function () { return closeAll() + goTab('file'); }, sel: function () { return surfaceTarget(DC_T); },
      act: { done: toothOpen, doIt: function () { tap(crownSurf(DC_T, 'B')); } },
      title: { ar: 'انقر السطح', en: 'Tap the surface' },
      body: tn(gDC, { ar: 'الحالة تُسجَّل حيث تنقر. <b>انقر السطح الدهليزي للسن 44.</b>', en: 'A finding is recorded where you tap. <b>Tap the buccal surface of tooth {T}.</b>' }) },
    { chap: 'd', demo: true, id: 'dc-row', ico: '🩺', need: toothOpen, onLost: { to: 'dc-tap' }, sel: condTab,
      act: { done: condTabOn, doIt: function (t) { t.click(); } },
      title: { ar: 'صف «🩺 حالة سريرية»', en: 'The «🩺 Clinical finding» row' },
      body: { ar: 'تحت أنواع العلاج، منفصلاً عن صفّ التشخيص فوقها. <b>افتح «حالات سريرية (توثيق بلا تكلفة)».</b>', en: 'Below the treatment types, apart from the diagnosis row above them. <b>Open «Clinical findings (recorded with no cost)».</b>' } },
    { chap: 'd', demo: true, id: 'dc-pick', ico: '🦷', need: toothOpen, onLost: { to: 'dc-tap' }, sel: function () { return keyOpt('cond-calculus'); },
      act: { done: function () { return picked('cond-calculus'); }, doIt: function (t) { t.click(); } },
      title: { ar: 'اختر «قلح»', en: 'Pick «Calculus»' },
      body: { ar: 'كل حالةٍ في موضعها: <b>القلح والانحسار والبقعة البيضاء والتآكل</b> على السطح المنقور · <b>التماس المفتوح</b> على الإنسي أو الوحشي · <b>غير بازغ</b> للسن كاملاً. <b>اختر «قلح».</b>',
              en: 'Each finding in its place: <b>calculus, recession, white spot and wear</b> on the clicked surface · <b>open contact</b> on the mesial or distal · <b>unerupted</b> on the whole tooth. <b>Pick «Calculus».</b>' } },
    { chap: 'd', demo: true, id: 'dc-save', ico: '💾', need: function () { return toothOpen() || condSaved(); }, onLost: { to: 'dc-tap' }, sel: footSave,
      act: { done: condSaved, doIt: function (t) { t.click(); } },
      title: { ar: '«حفظ» بلا تكلفة', en: '«Save» — no cost' },
      body: { ar: 'لا حالة علاج ولا تكلفة ولا تاريخ جلسة — زرّ <b>«حفظ»</b> فقط. <b>اضغطه.</b>', en: 'No treatment status, no cost, no session date — just <b>«Save»</b>. <b>Tap it.</b>' } },
    { chap: 'd', demo: true, id: 'dc-chart', reveal: true, ico: '🎨', prep: function () { return closeAll() + goTab('file'); }, sel: function () { return surfaceTarget(DC_T); },
      title: { ar: 'على المخطط', en: 'On the chart' },
      body: { ar: 'يظهر <b>رمز القلح</b> على السطح، وسطر «🩺 حالة سريرية» في <b>ملخّص السن</b>، والحالة في <b>مفتاح الألوان</b> أسفل المخطط. لا سطر في الجلسات ولا في الحساب.',
              en: 'The <b>calculus symbol</b> appears on the surface, a «🩺 Clinical finding» line on the <b>tooth summary</b>, and the finding in the <b>colour key</b> under the chart. No line in sessions or in the account.' },
      tip: { ar: 'لإزالتها: <b>🩺 إزالة «…»</b> في نافذة السن — بلا أثرٍ على العلاجات.', en: 'To remove it: <b>🩺 Remove «…»</b> in the tooth window — treatments are untouched.' } },
    { chap: 'd', demo: true, id: 'dc-exam', ico: '🩺', when: examAllowed, prep: function () { return closeAll() + goTab('file'); }, sel: function () { return $('#examToggleBtn'); },
      act: { done: examOn, doIt: function (t) { t.click(); } },
      title: { ar: '«🩺 فحص أولي»', en: '«🩺 Initial exam»' },
      body: { ar: 'في <b>أدوات المخطط</b>: تسجيل ما في الفم كله <b>بالنقر مباشرةً على المخطط</b>، دون فتح نافذةٍ لكل سن. <b>اضغطه.</b>', en: 'In <b>Chart tools</b>: record everything in the mouth <b>by tapping straight on the chart</b>, without opening a window for each tooth. <b>Tap it.</b>' } },
    { chap: 'd', demo: true, id: 'dc-status', ico: '📌', when: examAllowed, need: examOn, onLost: { to: 'dc-exam' }, sel: function () { var r = $('#examStatusRow'); return r && shown(r) ? r : null; },
      title: { ar: 'الحالة: موجود أو مراقبة', en: 'Status: existing or watch' },
      body: { ar: 'الترتيب: <b>الحالة</b> (موجود — من عيادتنا أو من عيادة أخرى، أو مراقبة) ← <b>العلاج أو التشخيص أو الحالة السريرية</b> ← <b>نقر الأسطح</b> على المخطط.', en: 'The order: <b>status</b> (existing — from our clinic or another clinic, or watch) → <b>the treatment, diagnosis or clinical finding</b> → <b>tap the surfaces</b> on the chart.' },
      tip: { ar: 'مع التشخيص أو الحالة السريرية يختفي هذا الصف: كلاهما توثيقٌ بلا حالة علاج.', en: 'With a diagnosis or a clinical finding this row disappears: both are recorded with no treatment status.' } },
    { chap: 'd', demo: true, id: 'dc-rows', ico: '🔬', when: examAllowed, need: examOn, onLost: { to: 'dc-exam' }, sel: function () { var r = $('#examDxRow'); return r && shown(r) ? r : null; },
      title: { ar: 'صفّا «🔬 تشخيص» و«🩺 حالات سريرية»', en: 'The «🔬 Diagnosis» and «🩺 Clinical findings» rows' },
      body: { ar: 'تحت علاجات العيادة: صفّ <b>🔬 تشخيص</b> ثم صفّ <b>🩺 حالات سريرية</b> — يُوسمان على المخطط كالعلاجات.', en: 'Under the clinic treatments: the <b>🔬 Diagnosis</b> row, then the <b>🩺 Clinical findings</b> row — marked on the chart like treatments.' } },
    { chap: 'd', demo: true, id: 'dc-xpick', reveal: true, ico: '🔬', when: examAllowed, need: examOn, onLost: { to: 'dc-exam' }, sel: function () { return examOpt('cond-caries'); },
      act: { done: function () { return window.examSelectedKey === 'cond-caries'; }, doIt: function (t) { t.click(); } },
      title: { ar: 'اختر التشخيص', en: 'Pick the diagnosis' },
      body: { ar: 'من صفّ التشخيص <b>اختر «تسوس (نخر)»</b>.', en: 'From the diagnosis row, <b>pick «Caries (decay)»</b>.' } },
    { chap: 'd', demo: true, id: 'dc-stamp', reveal: true, ico: '👆', when: examAllowed, need: examOn, onLost: { to: 'dc-exam' }, sel: function () { return surfaceTarget(EX_T); },
      act: { done: function () { return has(EX_T, 'cond-caries'); }, doIt: function () { tap(crownSurf(EX_T, 'O')); } },
      title: { ar: 'انقر السن', en: 'Tap the tooth' },
      body: tn(gEX, { ar: '<b>انقر السطح الإطباقي للسن 34</b> — يُوسم فوراً بلا نافذة.', en: '<b>Tap the occlusal surface of tooth {T}</b> — it is marked at once, with no window.' }) },
    { chap: 'd', demo: true, id: 'dc-undo', ico: '↩️', when: examAllowed, need: examOn, onLost: { to: 'dc-exam' }, sel: function () { return $('#examBar .mode-actions'); },
      title: { ar: 'الإزالة والتراجع', en: 'Clearing and undo' },
      body: { ar: '<b>نقرةٌ ثانية</b> على الموضع نفسه تزيل الوسم، و<b>↩️ تراجع</b> يلغي آخر وسم. والتشخيص حول الذروي يُسجَّل <b>على الجذر المنقور</b>، ونقرة السطح تضعه على الجذر الأول.',
              en: 'A <b>second tap</b> on the same spot clears the mark, and <b>↩️ Undo</b> cancels the last one. An apical diagnosis is recorded <b>on the clicked root</b>; tapping a surface puts it on the first root.' } },
    { chap: 'd', demo: true, id: 'dc-end', ico: '✕', when: examAllowed, sel: function () { return $('#examBar .exam-btn.exit'); },
      act: { done: function () { return !examOn(); }, doIt: function (t) { t.click(); } },
      title: { ar: '«✕ إنهاء»', en: '«✕ Finish»' },
      body: { ar: 'ينهي الفحص الأولي ويعرض عدد ما وُسم. <b>اضغطه.</b>', en: 'Ends the initial exam and shows how many spots were marked. <b>Tap it.</b>' } },
    { chap: 'd', demo: true, final: true, chapEnd: true, ico: '☑️', sel: function () { var b = $('#batchToggleBtn'); return b && shown(b) ? b : null; },
      title: { ar: '«☑️ تحديد متعدد»', en: '«☑️ Multi-select»' },
      body: { ar: 'بجانب الفحص الأولي: <b>العلاج نفسه أو الحالة نفسها على عدة أسنانٍ أو أسطح دفعةً واحدة</b> — تختار الحالة والعلاج، ثم تنقر المواضع، ثم <b>✔ تطبيق</b>. وفي الشريط نفسه <b>🔁 متابعة</b>: زيارة متابعة واحدة لعلاجاتٍ قيد الإنجاز على عدة أسنان.', en: 'Next to the initial exam: <b>the same treatment or finding on several teeth or surfaces at once</b> — choose the status and treatment, tap the spots, then <b>✔ Apply</b>. The same bar has <b>🔁 Follow-up</b>: one follow-up visit for treatments in progress on several teeth.' },
      tip: { ar: 'باختصار: <b>التشخيص</b> سببُ علاجٍ يُربط به ويصير «عولج»، و<b>الحالة السريرية</b> توثيقٌ يبقى كما هو.', en: 'In short: a <b>diagnosis</b> is the reason for a treatment, linked to it and marked «Treated»; a <b>clinical finding</b> is a record that stays as it is.' } }
  ];

  /* ⑤ الدفعات والحساب */
  function adjOn() { return modalOpen('adjModal'); }
  var D_PAY = [
    { chap: 'd', demo: true, id: 'dp-start', ahead: { when: function () { return modalOpen('payModal'); }, to: 'dp-modal' }, ico: '💼', prep: function () { return closeAll() + goTab('payments'); }, sel: function () { var s = $('#balanceSummary'); return s ? (s.closest('.card') || s) : null; },
      title: { ar: 'حساب المريض بلمحة', en: 'The account at a glance' },
      body: { ar: '<b>العلاج المنجز</b> · <b>إجمالي المدفوع</b> · و<b>الرصيد</b>: عليه أو له. والمخطّط يظهر وحده <b>غير محتسب ضمن الرصيد</b> حتى يُنجَز.', en: '<b>Treatment done</b> · <b>total paid</b> · and the <b>balance</b>: owed by or to the patient. Planned work shows apart, <b>not counted in the balance</b> until done.' } },
    { chap: 'd', demo: true, ico: '＋', prep: function () { return goTab('payments'); }, sel: function () { return $('#tab-payments [onclick="openPayModal()"]'); },
      act: { done: function () { return modalOpen('payModal'); }, doIt: function (t) { t.click(); } },
      title: { ar: 'تسجيل دفعة', en: 'Record a payment' },
      body: { ar: 'هنا، أو «تسجيل دفعة» أعلى الصفحة. <b>اضغطه.</b>', en: 'Here, or «Record a payment» at the top of the page. <b>Tap it.</b>' } },
    { chap: 'd', demo: true, id: 'dp-modal', ico: '💳', need: function () { return modalOpen('payModal'); }, onLost: { to: 'dp-start' }, sel: function () { return $('#payModal .modal-body'); },
      title: { ar: 'الدفعة', en: 'The payment' },
      body: { ar: '<b>المبلغ</b> و<b>طريقة الدفع</b> (نقداً، شام كاش، تحويل بنكي…) و<b>التاريخ</b>. الدفعة تُنقص الرصيد وتظهر في المحاسبة.', en: '<b>Amount</b>, <b>payment method</b> (cash, Sham Cash, bank transfer…) and <b>date</b>. The payment lowers the balance and shows in accounting.' } },
    { chap: 'd', demo: true, ico: '📒', prep: function () { return closeAll() + goTab('payments'); }, sel: function () { return $('#tab-payments [onclick="openObModal()"]'); },
      title: { ar: 'ذمة سابقة', en: 'Earlier balance' },
      body: { ar: 'مبلغٌ كان على المريض <b>قبل أن تبدأ باستعمال النظام</b>: يدخل رصيده دون جلسة، بتاريخه القديم.', en: 'An amount the patient owed <b>before you started using the system</b>: it enters the balance without a session, with its old date.' } },
    { chap: 'd', demo: true, id: 'dp-adj', ico: '⚖️', prep: function () { return closeAll() + goTab('payments'); }, sel: function () { return $('#tab-payments [onclick="openAdjustmentModal()"]'); },
      act: { done: adjOn, doIt: function (t) { t.click(); } },
      title: { ar: 'خصم · إعدام · استرداد', en: 'Discount · write-off · refund' },
      body: { ar: '<b>خصم</b>: تخفيضٌ على المريض · <b>إعدام دين</b>: مبلغٌ لن يُحصَّل · <b>استرداد</b>: إعادة مبلغٍ للمريض بطريقة الإعادة. <b>اضغطه</b> لترى النافذة — لن يُحفظ شيء.', en: '<b>Discount</b>: a reduction for the patient · <b>Write-off</b>: an amount that will not be collected · <b>Refund</b>: money given back to the patient, with the method. <b>Tap it</b> to see the window — nothing is saved.' } },
    /* 27/12/2026 (تحديث الجولة بعد M286): الخصمُ والإعدامُ يُربطان بجلسة، ويُسأل «مَن يتحمّل الخصم؟» لطبيبٍ غير المالك يأخذ نسبة */
    { chap: 'd', demo: true, id: 'dp-adjm', ico: '🧾', need: adjOn, onLost: { to: 'dp-end' }, sel: function () { return $('#adjModal .modal-body') || $('#adjModal .modal-box'); },
      title: { ar: 'الجلسة، ومَن يتحمّل الخصم', en: 'The session, and who bears the discount' },
      body: { ar: 'الخصم وإعدام الدين يُربطان <b>بجلسةٍ منجزة</b> تختارها من «الجلسة»، وبلا جلسة يبقى الخصم على العيادة. وإن كانت الجلسة لطبيبٍ غير صاحب العيادة يأخذ نسبة، يظهر <b>«مَن يتحمّل الخصم؟»</b>: <b>العيادة فقط</b> · <b>مشترك حسب نسبة الطبيب</b> · <b>الطبيب كاملاً</b> — وعليه تُحسب حصته في التقارير والمستحقات.', en: 'A discount or a write-off is tied to <b>a completed session</b> you choose under «Session»; with no session it stays on the clinic. If that session belongs to a dentist other than the owner who is paid a percentage, <b>«Who bears the discount?»</b> appears: <b>the clinic only</b> · <b>shared by the dentist\'s share</b> · <b>the dentist in full</b> — and the dentist\'s share in reports and payouts follows it.' },
      tip: { ar: 'الاسترداد نقدٌ يخرج من العيادة: بلا جلسة، ومعه طريقة الإعادة. اضغط «التالي» وتُغلق النافذة دون حفظ.', en: 'A refund is cash leaving the clinic: no session, and it carries the refund method. Press «Next» and the window closes without saving.' } },
    { chap: 'd', demo: true, final: true, chapEnd: true, ico: '🗓️', id: 'dp-end', prep: function () { return closeAll() + goTab('payments'); }, sel: function () { return $('#paymentPlanCard'); },
      title: { ar: 'خطة الأقساط', en: 'Installment plan' },
      body: { ar: 'تقسيم المبلغ المتبقي على دفعاتٍ بمواعيد — <b>للتذكير فقط ولا تغيّر الحساب</b>. الدفعة الفعلية تُسجَّل دائماً بـ«تسجيل دفعة».', en: 'Splits the remaining amount into dated installments — <b>a reminder only; it does not change the account</b>. The actual payment is always recorded with «Record a payment».' } }
  ];

  /* ⑥ الموعد */
  function apClosed() { return !modalOpen('apptModal'); }
  function apRow(id) { return $('#apptsContent [data-appt-open="' + id + '"]'); }
  var D_APPT = [
    { chap: 'd', demo: true, id: 'da-start', ico: '📅', prep: function () { return closeAll() + goTab('file'); }, sel: function () { return $('.sd-page-head__actions [onclick="openApptModal()"]'); },
      act: { done: function () { return modalOpen('apptModal'); }, doIt: function (t) { t.click(); } },
      title: { ar: 'موعد جديد', en: 'New appointment' },
      body: { ar: 'لحجز موعدٍ لهذا المريض. <b>اضغطه.</b>', en: 'To book an appointment for this patient. <b>Tap it.</b>' } },
    { chap: 'd', demo: true, ico: '🕘', need: function () { return modalOpen('apptModal'); }, onLost: { to: 'da-start' }, sel: function () { var a = $('#aType'); return a ? (a.closest('.form-row') || rowOf('aType')) : null; },
      title: { ar: 'بيانات الموعد', en: 'Appointment details' },
      body: { ar: '<b>نوع الموعد</b> (يبدأ «— بدون تحديد —» حتى تختاره) والمدة، ثم التاريخ والوقت، و<b>الحالة</b> (مؤكد، غير مؤكد، معلّق…) والطبيب.', en: '<b>Appointment type</b> (it starts at «— Not specified —» until you choose) and length, then date and time, the <b>status</b> (confirmed, unconfirmed, pending…) and the dentist.' } },
    { chap: 'd', demo: true, ico: '🗒️', need: function () { return modalOpen('apptModal'); }, onLost: { to: 'da-start' }, sel: function () { return $('#apptModal label.planned-toggle-pp'); },
      title: { ar: 'موعد مخطّط', en: 'Planned appointment' },
      body: { ar: '<b>بدون تاريخٍ محدّد</b>: يُحفظ للمتابعة، ويُجدول لاحقاً حين يؤكّد المريض.', en: '<b>With no date yet</b>: kept for follow-up, and scheduled later once the patient confirms.' } },
    { chap: 'd', demo: true, ico: '🔗', need: function () { return modalOpen('apptModal'); }, onLost: { to: 'da-start' }, sel: function () { var s = $('#appProcSectionPP'); return s && shown(s) ? s : null; },
      title: { ar: 'علاجات هذا الموعد', en: 'Treatments for this appointment' },
      body: { ar: 'اربط العلاجات <b>المخطّطة</b> بالموعد. وعند إكمال الموعد في صفحة المواعيد (<b>إكمال الموعد + كل العلاجات المخطّطة</b>) تُسجَّل منجزةً معه وتدخل حساب المريض — دون أن تفتح أي سن.', en: 'Link <b>planned</b> treatments to the appointment. When you complete the appointment on the Appointments page (<b>Complete the appointment + all planned treatments</b>) they are recorded as done with it and enter the patient\'s account — without opening any tooth.' },
      tip: { ar: 'و<b>زيارة المتابعة</b> المخطّطة تُربط بالموعد أيضاً، وعند إنهائه تختار لعلاجها: <b>⏳ مستمر</b> أو <b>✅ اكتمل العلاج</b>.', en: 'A planned <b>follow-up visit</b> is linked to the appointment too, and when you finish it you choose for its treatment: <b>⏳ Ongoing</b> or <b>✅ Treatment complete</b>.' } },
    /* تبويب «المواعيد» بالبطاقة (مراجعة 31/12/2026 · «نفذ توصياتك» 1/1/2027): الموعد القادم · التذكير · الفلاتر ونسبة الحضور · موعدٌ حضره ·
       موعدٌ فاته وإعادة حجزه · مراحل يوم الموعد — شرحٌ على سجلّ البطاقة التجريبية (demo-a1 قادم · demo-a2/a3 حضرهما · demo-a4 لم يحضره)، بلا أي نقرة تكتب */
    { chap: 'd', demo: true, id: 'da-tab', reveal: true, ico: '🗂️', need: apClosed, prep: function () { return closeAll() + goTab('appts'); }, sel: function () { return tabBtn('appts'); },
      title: { ar: 'تبويب «المواعيد»', en: 'The «Appointments» tab' },
      body: { ar: 'كل مواعيد هذا المريض في مكانٍ واحد: <b>القادم</b>، و<b>ما حضره</b>، و<b>ما فاته</b> — والرقم على التبويب عددُ مواعيده القادمة.', en: 'All of this patient\'s appointments in one place: the <b>upcoming</b> ones, those <b>attended</b> and those <b>missed</b> — the number on the tab counts the upcoming ones.' } },
    { chap: 'd', demo: true, id: 'da-next', ico: '⏭️', need: apClosed, sel: function () { return $('#apptsSummary .appts-next'); },
      title: { ar: 'الموعد القادم', en: 'The next appointment' },
      body: { ar: 'أقرب موعدٍ قادم: <b>كم بقي له</b>، وتاريخه ونوعه ووقته وطبيبه. وبلا موعدٍ قادم تظهر هنا آخر زيارة وزرّ <b>📅 حجز موعد</b>.', en: 'The nearest upcoming appointment: <b>how long until it</b>, its date, type, time and dentist. With none upcoming, the last visit shows here with a <b>📅 Book an appointment</b> button.' } },
    { chap: 'd', demo: true, id: 'da-remind', ico: '📱', need: apClosed, sel: function () { var b = $('#apptsSummary [data-appt-act="remind"]'); return b ? (b.closest('.sy-acts') || b) : null; },
      title: { ar: 'التذكير وفتح الموعد', en: 'Reminding and opening' },
      body: { ar: '<b>📱 تذكير</b> يفتح رسالة واتساب جاهزة بموعد المريض من قالب التذكير — تعدّل القالب من <b>الإعدادات ← قوالب WhatsApp</b>. و<b>🗓️ فتح بالتقويم</b> يفتح الموعد نفسه في صفحة المواعيد لتعديله أو نقله.', en: '<b>📱 Reminder</b> opens a ready WhatsApp message with the appointment, from the reminder template — edit the template in <b>Settings → WhatsApp templates</b>. <b>🗓️ Open in the calendar</b> opens the same appointment on the Appointments page to edit or move it.' },
      tip: { ar: '«تذكير» يظهر للمريض الذي له رقم هاتف.', en: '«Reminder» shows for a patient who has a phone number.' } },
    { chap: 'd', demo: true, id: 'da-chips', ico: '📊', need: apClosed, sel: function () { return $('#apptsChips'); },
      title: { ar: 'الفلاتر ونسبة الحضور', en: 'Filters and the attendance rate' },
      body: { ar: 'شرائح بأعدادها: <b>القادمة · السابقة · الفائتة</b> — ومعها «المخطّطة» و«الملغاة» و«بلا نتيجة» حين توجد. اضغط شريحةً لترى مواعيدها وحدها. و<b>نسبة الحضور</b> = ما حضره ÷ (ما حضره + ما فاته).', en: 'Chips with their counts: <b>Upcoming · Past · Missed</b> — plus «Planned», «Cancelled» and «No outcome» when there are any. Tap a chip to see only its appointments. The <b>attendance rate</b> = attended ÷ (attended + missed).' },
      tip: { ar: 'النسبة تظهر بعد ثلاثة مواعيد محسومة، والملغاة لا تدخل فيها.', en: 'The rate shows after three settled appointments; cancelled ones are not counted.' } },
    { chap: 'd', demo: true, id: 'da-att', ico: '✅', need: apClosed, sel: function () { return apRow('demo-a3'); },
      title: { ar: 'موعدٌ حضره', en: 'An appointment attended' },
      body: { ar: 'شارته تقول ما حصل (<b>مكتمل</b>)، وتحتها <b>الحضور</b>: متى وصل وجلس وخرج، ثم العلاجات المربوطة بالموعد إن وُجدت. و<b>📂 فتح</b> يفتحه في صفحة المواعيد.', en: 'Its badge says what happened (<b>Done</b>), and under it <b>Attendance</b>: when the patient arrived, was seated and left, then the treatments linked to the appointment, if any. <b>📂 Open</b> opens it on the Appointments page.' } },
    { chap: 'd', demo: true, id: 'da-miss', ico: '⚠️', need: apClosed, sel: function () { return apRow('demo-a4'); },
      title: { ar: 'موعدٌ فاته', en: 'An appointment missed' },
      body: { ar: '<b>عدم حضور</b>، وتحته هل حُجز له بعده: <b>لم يُعَد حجزه</b> ومعه <b>📅 إعادة حجز</b> — يفتح موعداً جديداً بنوعه ومدته وطبيبه — أو «↻ أُعيد الحجز» بتاريخ الموعد البديل.', en: '<b>No-show</b>, and under it whether another was booked after it: <b>Not rebooked</b> with <b>📅 Rebook</b> — it opens a new appointment with the same type, length and dentist — or «↻ Rebooked» with the new date.' },
      tip: { ar: 'غيابان أو أكثر: تنبيهٌ أحمر أعلى التبويب ينصح بتأكيد موعده القادم قبل يومه. وموعدٌ مضى يومه ولم تُسجَّل نتيجته: <b>📝 حدّد النتيجة</b>.', en: 'Two no-shows or more: a red alert at the top of the tab advises confirming the next appointment before its day. An appointment whose day passed with no outcome recorded: <b>📝 Set the outcome</b>.' } },
    { chap: 'd', demo: true, id: 'da-day', ico: '🚪', need: apClosed, sel: function () { return apRow('demo-a1'); },
      title: { ar: 'يومَ الموعد', en: 'On the appointment day' },
      body: { ar: 'في يوم الموعد يظهر على سطره <b>زرّ المرحلة التالية</b>: <b>🚪 وصل ← 🪑 جلس ← ✅ خرج</b> — بضغطةٍ من البطاقة دون فتح صفحة المواعيد، وكل مرحلةٍ تُسجَّل بوقتها.', en: 'On the appointment day its row shows <b>the next-stage button</b>: <b>🚪 Arrived → 🪑 Seated → ✅ Left</b> — one tap from the card without opening the Appointments page, and each stage is recorded with its time.' },
      tip: { ar: '«✅ خرج» على موعدٍ مربوطٍ به علاجٌ مخطّط أو عمل مخبر يفتح <b>نافذة الإكمال</b> في صفحة المواعيد، لتُكمل معه ما تمّ.', en: '«✅ Left» on an appointment with a planned treatment or lab work linked to it opens the <b>completion window</b> on the Appointments page, so you complete what was done with it.' } },
    { chap: 'd', demo: true, final: true, chapEnd: true, center: true, ico: '🧪', prep: function () { return closeAll() + goTab('appts'); },
      title: { ar: 'مع المخبر', en: 'With the lab' },
      body: { ar: 'في صفحة المواعيد يظهر على موعد التركيب حالُ طلب المخبر: <b>⚠️ «متأخر»</b> إذا فات تاريخ الاستحقاق، أو حلّ يوم الموعد والعمل ما زال عند المخبر · <b>⏰ «الاستحقاق بعد الموعد»</b> إذا كان استحقاقه بعد يوم الموعد فقد لا يلحق. وعند إنهاء الموعد وإكماله يُسجَّل الطلب <b>«تم التركيب»</b> معه.', en: 'On the Appointments page the fitting appointment shows the lab order\'s state: <b>⚠️ «Late»</b> if the due date has passed, or the appointment day has come and the work is still at the lab · <b>⏰ «Due after the appointment»</b> if its due date is after the appointment day, so it may not make it. When you finish and complete the appointment, the order is recorded as <b>«Fitted»</b> with it.' },
      tip: { ar: 'موعدٌ مضى يومه ولم يُسجَّل للمريض وصول يتحوّل وحده إلى <b>«عدم حضور»</b>، ويظهر تنبيهه في لوحة التحكم.', en: 'An appointment whose day has passed with no arrival recorded turns into a <b>«No-show»</b> by itself, and its alert shows on the dashboard.' } }
  ];

  /* ═══ خطة العلاج والبدائل (ج2 — طلب المالك 27/12/2026: تحديث الجولة المفصّلة «لكل العيادات وكل الجولات») ═══
     تاجٌ مخطّط ثم قلعٌ مخطّط على السن نفسه ⇒ يوسمان وحدهما «أ / ب» (pp-plan.js planAutoTagTooth: قلعٌ مقابل الحفاظ على السن)،
     ثم التوصية والاعتماد وسجلّ المرفوض وزيارات الخطة. العلاجان مبنيّان بالكتالوج (crown · extracted) فيوجدان بكل عيادة، وكلاهما
     «مخطّط» فلا رصيد يتغيّر. السنُّ من مجموعة الفصل (PL_POOL) لا تمسّها الفصولُ الأخرى ولا بذورُ البطاقة، وإعادةُ الفصل تأخذ أولَ سنٍّ فارغ. */
  var PL_POOL = [11, 12], PL_T = PL_POOL[0], plRecAt = 0, plAdoptAt = 0, plSavedAt = 0;
  function gPL() { return PL_T; }
  function plKey(x) { return typeof window.sessionTreatmentKey === 'function' ? window.sessionTreatmentKey(x) : x.treatment_key; }
  function plSess(key) {
    return (window.sessions || []).filter(function (x) { return x && String(x.tooth_num) === String(PL_T) && (x.status || 'completed') === 'planned' && !x.parent_id && plKey(x) === key; })[0] || null;
  }
  function plHas(key) { return !!plSess(key); }
  function plTagged() { var a = plSess('crown'), b = plSess('extracted'); return !!(a && b && a.plan_option && b.plan_option); }
  function plAdopted() { var a = plSess('crown'); return !!(a && !a.plan_option && !plHas('extracted')); }
  function plSurf() { return firstShown($$('.tooth-shape .crown-surface[data-tooth="' + PL_T + '"]').concat($$('[data-occ-cell="' + PL_T + '"] .crown-surface'))) || surfaceTarget(PL_T); }
  function plPlannedBtn() { return $('#toothStatusPicker .status-opt[data-status="planned"]'); }
  function plPlannedOn() { var b = plPlannedBtn(); return !!(step2On() && b && b.classList.contains('selected')); }
  function plBack() { return $('#toothFoot [onclick="backToStep1()"]'); }
  /* عنصرُ الخطوة يتبع الشاشة: السن ← فئة العلاج ← العلاج — وعلاجٌ آخر اختير بالخطأ ⇒ «رجوع». لا يعيد null أبداً (خطوةٌ بلا عنصر تُتخطّى) */
  function plPickSel(cat, key) { return !toothOpen() ? surfaceTarget(PL_T) : (step2On() ? (picked(key) ? plPlannedBtn() : plBack()) : (txTabOn(cat) ? keyOpt(key) : txTab(cat))) || surfaceTarget(PL_T); }
  function plPickDo(cat, key) {
    chain([[toothOpen, function () { tap(plSurf()); }], [function () { return !step2On() || picked(key); }, function () { var b = plBack(); if (b) b.click(); }],
      [function () { return txTabOn(cat) || picked(key); }, function () { var t = txTab(cat); if (t) t.click(); }],
      [function () { return picked(key); }, function () { var o = keyOpt(key); if (o) o.click(); }]]);
  }
  /* الحفظُ الثاني يوسم العلاجين وحده؛ إن لم يوسمهما (بندٌ مجدولٌ بزيارة مثلاً) لا يعلق الفصل: يمضي بعد 5 ث إلى ختامه */
  function plSecondSaved() {
    if (toothOpen() || !plHas('extracted')) return false;
    if (plTagged()) return true;
    if (!plSavedAt) plSavedAt = Date.now();
    return Date.now() - plSavedAt > 5000;
  }
  function plBar() { var b = $('#sessionsContent .plan-opt-bar') || $('.plan-opt-bar'); return b && shown(b) ? b : null; }
  function plBarOn() { return !!$('.plan-opt-bar') && plTagged(); }
  function plCard() {
    var a = plSess('crown'); if (!a || !a.plan_option) return null;
    return $('.plan-opt-bar .po-group[data-plan-group="' + String(a.plan_group || 'P').replace(/[^0-9a-fA-FP-]/g, '') + '"] .po-card[data-plan-opt="' + a.plan_option + '"]');
  }
  function plGroup() { var c = plCard(), g = c ? c.closest('.po-group') : null; return g && shown(g) ? g : plBar(); }
  function plRecOn() { var c = plCard(); return !!(c && c.getAttribute('data-plan-rec') === '1'); }
  function plDlg() { return $('.sy-dialog[data-sy-kind="confirm"]'); }
  function plPickStep(id, cat, key, title, body, tip) {
    return { chap: 'd', demo: true, id: id, reveal: true, ico: '👆',
      prep: function () { return toothOpen() ? 0 : closeAll() + goTab('file'); }, sel: function () { return plPickSel(cat, key); },
      act: { done: function () { return picked(key) || plHas(key); }, doIt: function () { plPickDo(cat, key); } }, title: title, body: body, tip: tip };
  }
  function plPlannedStep(id, key, lost, title, body) {
    return { chap: 'd', demo: true, id: id, ico: '📌', need: function () { return picked(key); }, onLost: { to: lost }, sel: plPlannedBtn,
      act: { done: plPlannedOn, doIt: function (t) { t.click(); } }, title: title, body: body };
  }
  function plSaveStep(id, key, lost, done, title, body, tip) {
    return { chap: 'd', demo: true, id: id, ico: '💾', need: function () { return toothOpen() || plHas(key); }, onLost: { to: lost }, sel: footSave,
      act: { done: done, doIt: function (t) { t.click(); } }, title: title, body: body, tip: tip };
  }
  var D_PLAN = [
    { chap: 'd', demo: true, id: 'dpl-start', center: true, ico: '🧭', prep: function () { return closeAll() + goTab('file'); },
      title: { ar: 'خطة العلاج والبدائل', en: 'The treatment plan and its alternatives' },
      body: { ar: 'كل علاجٍ تسجّله <b>مخططاً</b> يدخل <b>خطة العلاج</b>. وحين يكون للمشكلة الواحدة أكثر من حلّ — تاجٌ يحفظ السن، أو قلعه — تسجّل الحلّين مخطّطين على السن نفسه فيصيران <b>بديلين أ / ب</b> تعرضهما على المريض، ثم <b>تعتمد</b> ما يختاره.',
              en: 'Every treatment you record as <b>planned</b> goes into the <b>treatment plan</b>. When one problem has more than one answer — a crown that keeps the tooth, or extracting it — you record both as planned on the same tooth and they become <b>alternatives A / B</b> to offer the patient; then you <b>adopt</b> the one they choose.' },
      tip: tn(gPL, { ar: 'نجرّب هنا: <b>تاج مخطّط على السن {T}</b>، ثم <b>قلعٌ مخطّط</b> بديلاً عنه.', en: 'Here we try: <b>a planned crown on tooth {T}</b>, then <b>a planned extraction</b> as its alternative.' }) },
    plPickStep('dpl-a1', 'prosthodontics', 'crown',
      { ar: 'البديل الأول: تاج', en: 'First alternative: a crown' },
      tn(gPL, { ar: '<b>انقر السن {T}</b>، ثم افتح <b>«🔗 تعويضات ثابتة»</b>، ثم اختر <b>التاج</b>.', en: '<b>Tap tooth {T}</b>, open <b>«🔗 Fixed prosthodontics»</b>, then pick the <b>crown</b>.' })),
    plPlannedStep('dpl-a2', 'crown', 'dpl-a1', { ar: 'الحالة: مخطط', en: 'Status: planned' },
      { ar: 'البديل يُعرض على المريض قبل تنفيذه: اختر <b>مخطط</b>. المخطط يدخل الخطة ولا يُحسب في رصيد المريض حتى يُنجَز.', en: 'An alternative is offered to the patient before it is carried out: choose <b>Planned</b>. Planned work goes into the plan and is not counted in the balance until it is done.' }),
    plSaveStep('dpl-a3', 'crown', 'dpl-a1', function () { return !toothOpen() && plHas('crown'); }, { ar: 'احفظ البديل الأول', en: 'Save the first alternative' },
      { ar: 'السعر من قائمة العلاجات وتعدّله هنا — وهو ما سيراه المريض في الخطة. <b>اضغط «حفظ كجلسة».</b>', en: 'The price comes from the treatment list and you can change it here — it is what the patient sees in the plan. <b>Tap «Save as a session».</b>' }),
    plPickStep('dpl-b1', 'surgical', 'extracted',
      { ar: 'البديل الثاني: قلع', en: 'Second alternative: extraction' },
      tn(gPL, { ar: 'الحلّ الآخر للسن نفسه: <b>انقر السن {T} مرةً أخرى</b>، ثم افتح <b>«🔪 جراحي»</b>، ثم اختر <b>قلع</b>.', en: 'The other answer for the same tooth: <b>tap tooth {T} again</b>, open <b>«🔪 Surgical»</b>, then pick <b>Extraction</b>.' }),
      { ar: 'التاج المخطّط يبقى كما هو — لا يُحذف شيء بإضافة بديل.', en: 'The planned crown stays as it is — adding an alternative deletes nothing.' }),
    plPlannedStep('dpl-b2', 'extracted', 'dpl-b1', { ar: 'مخطط أيضاً', en: 'Planned as well' },
      { ar: 'اختر <b>مخطط</b> للقلع أيضاً: القلع المخطّط يُرسم سنّاً قائماً عليه ✕ حتى يُنجَز.', en: 'Choose <b>Planned</b> for the extraction too: a planned extraction is drawn as a standing tooth with an ✕ until it is done.' }),
    plSaveStep('dpl-b3', 'extracted', 'dpl-b1', plSecondSaved, { ar: 'احفظ البديل الثاني', en: 'Save the second alternative' },
      { ar: '<b>اضغط «حفظ كجلسة».</b> قلعُ السن والحفاظُ عليه لا يجتمعان، فيصير العلاجان بديلين وحدهما.', en: '<b>Tap «Save as a session».</b> Extracting a tooth and keeping it cannot both happen, so the two treatments become alternatives by themselves.' },
      { ar: 'إشعار الحفظ يقول ذلك: أُضيف «قلع» كـ«الخيار ب» — بديلٌ للتاج (أ).', en: 'The save notice says so: «Extraction» was added as «Option B» — an alternative to the crown (A).' }),
    { chap: 'd', demo: true, id: 'dpl-bar', ico: '🔀', need: plBarOn, onLost: { to: 'dpl-end' }, prep: function () { return closeAll() + goTab('sessions'); }, sel: plGroup,
      title: { ar: '«🔀 خيارات الخطة»', en: '«🔀 Plan options»' },
      body: tn(gPL, { ar: 'في «الجلسات» <b>مجموعةٌ لكل مشكلة</b> — هنا «🦷 السن {T}: يُختار واحد» — وبطاقةٌ لكل خيار ببنوده وإجماليه.', en: 'In «Sessions» there is <b>a group for each problem</b> — here «🦷 Tooth {T}: choose one» — and a card for each option with its items and total.' }) },
    { chap: 'd', demo: true, id: 'dpl-range', ico: '💰', need: plBarOn, onLost: { to: 'dpl-end' }, sel: function () { var b = plBar(), x = b ? b.querySelector('.po-range') : null; return x && shown(x) ? x : null; },
      title: { ar: 'الثابت والإجمالي التقديري', en: 'Fixed items and the estimated total' },
      body: { ar: 'ما يُنفَّذ أيّاً كان الاختيار يُجمع في بطاقة <b>«ثابت»</b>، و<b>💰 الإجمالي التقديري</b> مدى: الثابت + أرخص خيار إلى أغلى خيار من كل مجموعة.', en: 'What is done whatever the choice is gathered in the <b>«Fixed»</b> card, and the <b>💰 estimated total</b> is a range: the fixed items plus the cheapest to the dearest option of each group.' },
      tip: { ar: 'العلاجات التي يكمّل بعضها بعضاً (معالجة لبية ثم وتد ثم تاج) لا تصير بدائل وتبقى ثابتة.', en: 'Treatments that complete one another (root canal, then post, then crown) never become alternatives and stay fixed.' } },
    { chap: 'd', demo: true, id: 'dpl-rec', ico: '⭐', need: plBarOn, onLost: { to: 'dpl-end' }, sel: function () { var c = plCard(); return c ? c.querySelector('.po-recbtn') : null; },
      act: { done: plRecOn, doIt: function (t) { if (Date.now() - plRecAt < 1500) return; plRecAt = Date.now(); t.click(); } },   /* الزرُّ مبدِّل: نقرتان تلغيان التوصية */
      title: { ar: 'الخيار الموصى به', en: 'The recommended option' },
      body: { ar: 'علّم الخيار الذي تنصح به: يصير <b>⭐ موصى به</b> ويظهر كذلك في الخطة المطبوعة والمنسوخة. <b>اضغط «☆ توصية» على خيار التاج.</b>', en: 'Mark the option you advise: it becomes <b>⭐ Recommended</b> and shows that way in the printed and copied plan. <b>Tap «☆ Recommend» on the crown option.</b>' },
      tip: { ar: 'نقرةٌ ثانية على «⭐ موصى به» تلغي التوصية.', en: 'A second tap on «⭐ Recommended» removes the recommendation.' } },
    { chap: 'd', demo: true, id: 'dpl-row', ico: '🎚️', need: plBarOn, onLost: { to: 'dpl-end' },
      sel: function () { var a = plSess('crown'); return a ? firstShown($$('#sessionsContent [onclick="planRowCtlToggle(\'' + a.id + '\')"]')) : null; },
      title: { ar: 'شريحة «ترتيب / بديل»', en: 'The «Order / alternative» chip' },
      body: { ar: 'في صفّ كل بندٍ مخطّط: <b>المرحلة</b> 1 / 2 / 3 لترتيب التنفيذ، و<b>بديل</b> أ / ب / ج لنقل البند إلى خيارٍ آخر، و«—» ليصير مشتركاً بكل الخيارات — حين تريد غير ما وُضع تلقائياً.', en: 'On every planned row: <b>Stage</b> 1 / 2 / 3 orders the work, <b>Alternative</b> A / B / C moves the item to another option, and «—» makes it shared by all options — for when you want something other than the automatic choice.' } },
    { chap: 'd', demo: true, id: 'dpl-adopt', ico: '✅', need: plBarOn, onLost: { to: 'dpl-end' }, sel: function () { var c = plCard(); return c ? c.querySelector('.po-adopt') : null; },
      act: { done: function () { return !!plDlg() || plAdopted(); }, doIt: function (t) { if (Date.now() - plAdoptAt < 1500) return; plAdoptAt = Date.now(); t.click(); } },
      title: { ar: 'اعتماد ما اختاره المريض', en: 'Adopting what the patient chose' },
      body: { ar: 'وافق المريض على التاج: <b>اضغط «✓ اعتماد» على خيار التاج.</b> الاعتماد يخصّ مجموعته وحدها — بقية المجموعات تنتظر قرارها.', en: 'The patient agreed to the crown: <b>tap «✓ Adopt» on the crown option.</b> Adopting affects its own group only — the other groups wait for their decision.' } },
    { chap: 'd', demo: true, id: 'dpl-ok', ico: '☑️', need: function () { return !!plDlg() || plAdopted(); }, onLost: { to: 'dpl-adopt' }, sel: function () { return $('.sy-dialog[data-sy-kind="confirm"] .btn-sy-ok'); },
      act: { done: plAdopted, doIt: function (t) { t.click(); } },
      title: { ar: 'تأكيد الاعتماد', en: 'Confirming the adoption' },
      body: { ar: 'الرسالة تعدّد ما سيُحذف — <b>بند القلع</b> من الخيار الآخر — وتقول إن التاج يصير <b>جزءاً ثابتاً من الخطة</b>. <b>اضغط «تأكيد».</b>', en: 'The message lists what will be removed — the <b>extraction item</b> of the other option — and says the crown becomes <b>a fixed part of the plan</b>. <b>Tap «Confirm».</b>' } },
    { chap: 'd', demo: true, id: 'dpl-rej', ico: '🗂️', need: plAdopted, onLost: { to: 'dpl-end' }, prep: function () { var w = closeAll() + goTab('sessions'), r = $('.po-rejected'); if (r) r.open = true; return w; }, sel: function () { var r = $('#sessionsContent .po-rejected') || $('.po-rejected'); return r && shown(r) ? r : null; },
      title: { ar: '«🗂️ البدائل المرفوضة»', en: '«🗂️ Declined plan alternatives»' },
      body: { ar: 'ما عُرض على المريض ولم يختره يُحفظ هنا <b>للتاريخ فقط</b>: الخيار وسعره، وما اعتُمد بدله، وأيّها كان الموصى به — ولا يدخل الخطة ولا الحساب.', en: 'What was offered and not chosen is kept here <b>for the record only</b>: the option and its price, what was adopted instead, and which one was recommended — it enters neither the plan nor the account.' } },
    { chap: 'd', demo: true, id: 'dpl-visits', ico: '🗓️', need: plAdopted, onLost: { to: 'dpl-end' }, sel: function () { var v = $('#sessionsContent .plan-visits') || $('.plan-visits'); return v && shown(v) ? v : null; },
      title: { ar: '«🗓️ زيارات الخطة»', en: '«🗓️ Plan visits»' },
      body: { ar: 'البنود المعتمدة تُجدوَل من هنا: <b>➕ زيارة</b> تنشئ موعداً مخطّطاً ببنودها، و<b>🔗 موعد قائم</b> يربطها بموعدٍ محجوز للمريض. وإن وزّعتها على مراحل فلكل مرحلةٍ زيارتها.', en: 'Adopted items are scheduled from here: <b>➕ Visit</b> creates a planned appointment with its items, and <b>🔗 Existing appointment</b> links them to one the patient already has. If you spread them over stages, each stage gets its visit.' },
      tip: { ar: 'البنود البديلة لا تُجدوَل قبل اعتمادها — فلا يُحجز موعدٌ لعلاجٍ لم يوافق عليه المريض.', en: 'Alternative items are never scheduled before they are adopted — no appointment is booked for a treatment the patient has not agreed to.' } },
    { chap: 'd', demo: true, id: 'dpl-end', final: true, chapEnd: true, reveal: true, ico: '🎨', prep: function () { return closeAll() + goTab('file'); }, sel: function () { return surfaceTarget(PL_T); },
      title: { ar: 'الخطة على المخطط', en: 'The plan on the chart' },
      body: tn(gPL, { ar: 'التاج المعتمد على السن {T} <b>مرسومٌ بخطوط</b> حتى يُنجَز، والقلع غير المختار زال عن المخطط. والخطة تُطبع من <b>أدوات ← 🦷 خطة العلاج</b>، أو تُنسخ نصّاً للواتساب.', en: 'The adopted crown on tooth {T} is <b>drawn hatched</b> until it is done, and the extraction that was not chosen is gone from the chart. Print the plan from <b>Tools → 🦷 Treatment plan</b>, or copy it as text for WhatsApp.' }),
      tip: { ar: 'تاجان مختلفان على السن نفسه (خزف أو زركون) يصيران بديلين بالطريقة نفسها، وكذلك زرعةٌ وجسرٌ لمكان سنٍّ واحد.', en: 'Two different crowns on the same tooth (porcelain or zirconia) become alternatives the same way, and so do an implant and a bridge for one missing tooth.' } }
  ];

  /* ═══ الدرد والأجهزة المتحركة (ج4 — طلب المالك 27/12/2026: تحديث الجولة المفصّلة «لكل العيادات وكل الجولات») ═══
     «🦷 درد» جزئي يعلّم سنّين مفقودين (بلا جلسة ولا تكلفة)، ثم جهازٌ جزئي مخطّط يعوّضهما مع السن المقلوع ببذور البطاقة — فلا رصيد يتغيّر.
     سنّا الفصل (DN_A · DN_B) لا تمسّهما الفصولُ الأخرى ولا البذور. علاجاتُ الجهاز ليست مبنيّة (لا تُضاف وحدها للحسابات القائمة — قرار المالك):
     عيادةٌ بلا علاج جهازٍ جزئي ترى خطوةً تدلّها على «استعادة الافتراضي» بدل خطوات التسجيل. والجهازُ يُختار بنوع تطبيقه (denture_partial) لا باسمه.
     إعادةُ الفصل على البطاقة نفسها شرحٌ على ما سُجّل (dnFresh): جهازٌ ثانٍ على الفكّ نفسه كان سيصير بديلاً للأول. */
  var DN_A = 31, DN_B = 41, dnWas = { fresh: true, tx: true };
  function dnTx(k) { try { return typeof window.getTreatment === 'function' ? window.getTreatment(k) : null; } catch (e) { return null; } }
  function dnIsPartial(k) { var t = dnTx(k); return !!(t && t.target_part === 'denture_partial'); }
  function dnHasTx() { try { return (typeof TREATMENTS !== 'undefined' ? TREATMENTS : []).some(function (t) { return t && t.target_part === 'denture_partial' && t.is_active !== false; }); } catch (e) { return false; } }
  function dnSess() { return (window.sessions || []).filter(function (x) { return x && x.arch === 'L' && x.unit_teeth && !x.parent_id && dnIsPartial(plKey(x)); })[0] || null; }
  function dnMissing(n) { return tm(n).WHOLE === 'extracted'; }
  function dnMarked() { return dnMissing(DN_A) && dnMissing(DN_B); }
  function dnFresh() { return !dnSess() && !Object.keys(tm(DN_A)).some(function (k) { return k.charAt(0) !== '_' && tm(DN_A)[k]; }) && !Object.keys(tm(DN_B)).some(function (k) { return k.charAt(0) !== '_' && tm(DN_B)[k]; }); }
  function dnPd() { return window.pendingDenture || null; }
  function dnArea() { return modalOpen('regionalAreaModal'); }
  function dnEdentOn() { var p = dnPd(); return !!(dnArea() && p && p.kind === 'edent'); }
  function dnPickerOn() { var p = dnPd(); return !!(dnArea() && p && p.kind !== 'edent'); }
  function dnScopeBtn() { return $('#dentScopeSeg [data-dent-scope="partial"]'); }
  function dnPartialOn() { var b = dnScopeBtn(); return !!(dnEdentOn() && b && b.classList.contains('active')); }
  function dnGridBtn(n) { return $('#dentTeethGrid [onclick="dentToothToggle(' + n + ')"]'); }
  function dnPicked(n) { var b = dnGridBtn(n); return !!(b && b.classList.contains('dent-on')); }
  function dnAreaOk() { return $('#regionalAreaModal .modal-foot .btn-save-m'); }
  function dnCell(n) { return firstShown($$('.tooth-cell[data-tooth-cell="' + n + '"]')) || surfaceTarget(n); }
  /* سنٌّ مفقود بلا أسطح: النقرةُ تُرسَل لما تحت منتصف خليّته (كخطوة «ابدأ من السن») */
  function dnTap(n) {
    var t = dnCell(n); if (!t) return;
    try { t.scrollIntoView({ block: 'center' }); } catch (e) {}
    var k = t.getBoundingClientRect(), cx = k.left + k.width / 2, cy = k.top + k.height / 2;
    var hit = (document.elementsFromPoint ? document.elementsFromPoint(cx, cy) : []).filter(function (x) { return t.contains(x); })[0] || t.querySelector('svg') || t;
    ['pointerdown', 'mousedown', 'pointerup', 'mouseup', 'click'].forEach(function (ev) { hit.dispatchEvent(new MouseEvent(ev, { bubbles: true, cancelable: true, view: window, clientX: cx, clientY: cy })); });
  }
  function dnOpt() {
    return $$('#toothOptsContainer .topt').filter(shown).filter(function (b) { var m = /pickToothTreatment\('([^']+)'/.exec(b.getAttribute('onclick') || ''); return !!(m && dnIsPartial(m[1])); })[0] || null;
  }
  function dnStep2() { return step2On() && dnIsPartial(window.pendingToothStatus); }
  /* عنصرُ خطوة اختيار الجهاز يتبع الشاشة: السن المفقود ← «تعويضات متحركة» ← الجهاز الجزئي؛ علاجٌ آخر بالخطأ ⇒ «رجوع» */
  function dnPickSel() {
    if (dnPickerOn()) return $('#dentPickBox');
    if (!toothOpen()) return dnCell(DN_A);
    return (step2On() ? plBack() : (txTabOn('prosth_removable') ? dnOpt() : txTab('prosth_removable'))) || dnCell(DN_A);
  }
  function dnPickDo() {
    chain([[function () { return toothOpen() || dnPickerOn(); }, function () { dnTap(DN_A); }], [function () { return !step2On() || dnPickerOn(); }, function () { var b = plBack(); if (b) b.click(); }],
      [function () { return txTabOn('prosth_removable') || dnPickerOn(); }, function () { var t = txTab('prosth_removable'); if (t) t.click(); }],
      [dnPickerOn, function () { var o = dnOpt(); if (o) o.click(); }]]);
  }
  function dnAB(o) { return function () { return { ar: o.ar.split('{A}').join(String(DN_A)).split('{B}').join(String(DN_B)), en: o.en.split('{A}').join(String(DN_A)).split('{B}').join(String(DN_B)) }; }; }
  function dnNew() { return dnWas.fresh; }
  function dnNewTx() { return dnWas.fresh && dnWas.tx; }
  var D_DENT = [
    { chap: 'd', demo: true, id: 'dn-start', center: true, ico: '🧩', prep: function () { return closeAll() + goTab('file'); },
      title: { ar: 'الدرد والأجهزة المتحركة', en: 'Missing teeth and removable dentures' },
      body: { ar: 'الجهاز المتحرك يُسجَّل على <b>الأسنان التي يعوّضها</b>. فالبداية أن يعرف المخطط ما هو مفقود: زرّ <b>🦷 درد</b> يعلّم الأسنان المفقودة دفعةً واحدة، ثم تختار الجهاز — كاملاً أو جزئياً — فيُرسم مكانها.', en: 'A removable denture is recorded on <b>the teeth it replaces</b>. So the chart first needs to know what is missing: the <b>🦷 Edentulism</b> button marks the missing teeth in one go, then you choose the denture — complete or partial — and it is drawn in their place.' },
      tip: dnAB({ ar: 'نجرّب هنا: درد جزئي سفلي (السنّان {A} و{B})، ثم <b>جهاز جزئي مخطّط</b> يعوّضهما مع السن المقلوع أصلاً.', en: 'Here we try: partial lower edentulism (teeth {A} and {B}), then a <b>planned partial denture</b> replacing them and the tooth already extracted.' }) },
    { chap: 'd', demo: true, id: 'dn-edent', ico: '🦷', when: dnNew, prep: function () { return dnEdentOn() ? 0 : closeAll() + goTab('file'); }, sel: function () { var b = $('#edentOpenBtn'); return b && shown(b) ? b : null; },
      act: { done: function () { return dnEdentOn() || dnMarked(); }, doIt: function (t) { t.click(); } },
      title: { ar: '«🦷 درد»', en: '«🦷 Edentulism»' },
      body: { ar: 'في أدوات المخطط. <b>اضغطه.</b>', en: 'It is among the chart tools. <b>Tap it.</b>' },
      tip: { ar: 'الزرّ نفسه في شريط «🩺 فحص أولي».', en: 'The same button is in the «🩺 Initial exam» bar.' } },
    { chap: 'd', demo: true, id: 'dn-scope', ico: '◐', when: dnNew, need: function () { return dnEdentOn() || dnMarked(); }, onLost: { to: 'dn-edent' }, sel: dnScopeBtn,
      act: { done: function () { return dnPartialOn() || dnMarked(); }, doIt: function (t) { t.click(); } },
      title: { ar: 'كامل أم جزئي؟', en: 'Complete or partial?' },
      body: { ar: '<b>درد كامل</b>: تختار الفك فتُعلَّم أسنانه القائمة كلها مفقودة بكبسة. <b>درد جزئي</b>: تنقر الأسنان المفقودة بعينها في الفكّين. <b>اختر «درد جزئي».</b>', en: '<b>Complete</b>: choose the jaw and all its standing teeth are marked missing in one tap. <b>Partial</b>: tap the very teeth that are missing, in either jaw. <b>Choose «Partial edentulism».</b>' } },
    { chap: 'd', demo: true, id: 'dn-teeth', ico: '👆', when: dnNew, need: function () { return dnPartialOn() || dnMarked(); }, onLost: { to: 'dn-edent' }, sel: function () { return $('#dentTeethGrid'); },
      act: { done: function () { return (dnPicked(DN_A) && dnPicked(DN_B)) || dnMarked(); }, doIt: function () { [DN_A, DN_B].forEach(function (n) { var b = dnGridBtn(n); if (b && !b.classList.contains('dent-on')) b.click(); }); } },
      title: { ar: 'انقر الأسنان المفقودة', en: 'Tap the missing teeth' },
      body: dnAB({ ar: '<b>انقر السنّين {A} و{B}</b> في الفك السفلي. المشطوب مفقودٌ أصلاً، والباهت يبقى كما هو — انقره لتعرف السبب.', en: '<b>Tap teeth {A} and {B}</b> in the lower jaw. A crossed-out tooth is already missing, and a faded one stays as it is — tap it to see why.' }) },
    { chap: 'd', demo: true, id: 'dn-mark', ico: '✔️', when: dnNew, need: function () { return dnEdentOn() || dnMarked(); }, onLost: { to: 'dn-edent' }, sel: dnAreaOk,
      act: { done: function () { return !dnArea() && dnMarked(); }, doIt: function (t) { t.click(); } },
      title: { ar: '«علّمها مفقودة»', en: '«Mark them missing»' },
      body: { ar: 'تُعلَّم مفقودةً <b>بلا جلسة ولا تكلفة</b> — توثيقٌ لحال الفم كما وصل المريض. <b>اضغطه.</b>', en: 'They are marked missing <b>with no session and no cost</b> — a record of the mouth as the patient arrived. <b>Tap it.</b>' } },
    { chap: 'd', demo: true, id: 'dn-line', ico: '📝', need: function () { return !dnArea(); }, prep: function () { return closeAll() + goTab('file'); }, sel: function () { var l = $('#edentLine'); return l && shown(l) ? l : null; },
      title: { ar: 'سطر الدرد تحت المخطط', en: 'The edentulism line under the chart' },
      body: { ar: 'يسمّي درد كل فك <b>محسوباً من المخطط نفسه</b>: كامل أو جزئي، والأسنان المفقودة. و<b>↩️ تراجع</b> يعيد ما علّمته للتوّ.', en: 'It names each jaw\'s edentulism, <b>worked out from the chart itself</b>: complete or partial, and the missing teeth. <b>↩️ Undo</b> brings back what you have just marked.' } },
    { chap: 'd', demo: true, id: 'dn-notx', center: true, ico: '🧰', when: function () { return dnWas.fresh && !dnWas.tx; },
      title: { ar: 'علاجات الجهاز في قائمتك', en: 'Denture treatments on your list' },
      body: { ar: 'قائمة علاجاتك ليس فيها <b>جهاز متحرك جزئي</b> بعد. من صفحة <b>قائمة العلاجات ← استعادة الافتراضي</b> تُضاف علاجات «تعويضات متحركة» الناقصة (كامل، جزئي أكريل أو هيكل معدني أو مرن، وخدمات الجهاز) دون مساسٍ بعلاجاتك.', en: 'Your treatment list has no <b>partial removable denture</b> yet. On the <b>Treatment list → Restore defaults</b> page the missing «Removable prosthodontics» treatments are added (complete, partial acrylic, metal frame or flexible, and the denture services) without touching your own.' } },
    { chap: 'd', demo: true, id: 'dn-pick', reveal: true, ico: '🧩', when: dnNewTx, prep: function () { return (toothOpen() || dnPickerOn()) ? 0 : closeAll() + goTab('file'); }, sel: dnPickSel,
      act: { done: function () { return dnPickerOn() || dnStep2() || !!dnSess(); }, doIt: dnPickDo },
      title: { ar: 'الجهاز من السن المفقود', en: 'The denture, from the missing tooth' },
      body: dnAB({ ar: '<b>انقر السن المفقود {A}</b>، ثم افتح <b>«🧩 تعويضات متحركة»</b>، ثم اختر <b>الجهاز المتحرك الجزئي</b>.', en: '<b>Tap the missing tooth {A}</b>, open <b>«🧩 Removable prosthodontics»</b>, then pick the <b>partial removable denture</b>.' }),
      tip: { ar: 'الطريق الآخر: «جلسة جديدة» ← «علاج جماعي».', en: 'The other way in: «New session» → «Group treatment».' } },
    { chap: 'd', demo: true, id: 'dn-grid', ico: '✅', when: dnNewTx, need: function () { return dnPickerOn() || dnStep2() || !!dnSess(); }, onLost: { to: 'dn-pick' }, sel: function () { return dnPickerOn() ? dnAreaOk() : null; },
      act: { done: function () { return dnStep2() || !!dnSess(); }, doIt: function (t) { t.click(); } },
      title: { ar: 'الأسنان التي يعوّضها', en: 'The teeth it replaces' },
      body: { ar: 'الفك محدَّد من السن الذي نقرته، و<b>المفقود محدَّد مسبقاً</b>. انقر سنّاً لتضيفه أو تستبعده؛ والسن القائم يُعلَّم مفقوداً بتأكيد. <b>اضغط «متابعة».</b>', en: 'The jaw is set from the tooth you tapped, and <b>the missing teeth are already selected</b>. Tap a tooth to add or leave it out; a standing tooth is marked missing after you confirm. <b>Tap «Continue».</b>' } },
    { chap: 'd', demo: true, id: 'dn-planned', ico: '📌', when: dnNewTx, need: function () { return dnStep2() || !!dnSess(); }, onLost: { to: 'dn-pick' }, sel: plPlannedBtn,
      act: { done: function () { return plPlannedOn() || !!dnSess(); }, doIt: function (t) { t.click(); } },
      title: { ar: 'مخطط أم منجز أم موجود؟', en: 'Planned, done or existing?' },
      body: { ar: '<b>مخطط</b>: يدخل الخطة حتى يُسلَّم · <b>منجز</b>: سُلّم اليوم ويدخل الحساب · <b>موجود</b>: جهازٌ يلبسه المريض أصلاً، يُرسم بلا جلسة ولا تكلفة. <b>اختر «مخطط».</b>', en: '<b>Planned</b>: in the plan until it is delivered · <b>Done</b>: delivered today and counted in the account · <b>Existing</b>: a denture the patient already wears, drawn with no session and no cost. <b>Choose «Planned».</b>' } },
    { chap: 'd', demo: true, id: 'dn-save', ico: '💾', when: dnNewTx, need: function () { return toothOpen() || !!dnSess(); }, onLost: { to: 'dn-pick' }, sel: footSave,
      act: { done: function () { return !toothOpen() && !!dnSess(); }, doIt: function (t) { t.click(); } },
      title: { ar: 'احفظ الجهاز', en: 'Save the denture' },
      body: { ar: 'جلسةٌ واحدة للجهاز كله بتكلفته. <b>اضغط «حفظ كجلسة».</b>', en: 'One session for the whole denture, with its cost. <b>Tap «Save as a session».</b>' },
      tip: { ar: '«حفظ + إرسال لمخبر» يفتح طلب المخبر بمراحله: طبعة نهائية ← تسجيل العضة ← تجربة الأسنان ← تسليم، ولكل مرحلةٍ موعدها.', en: '«Save + send to lab» opens the lab order with its stages: final impression → bite registration → teeth try-in → delivery, each with its appointment.' } },
    { chap: 'd', demo: true, id: 'dn-banner', ico: '🏷️', need: function () { return !!dnSess(); }, onLost: { to: 'dn-end' }, prep: function () { return closeAll() + goTab('file'); }, sel: function () { var b = $('#dentureBanner'); return b && shown(b) ? b : null; },
      title: { ar: 'شريحة الجهاز والضمّات', en: 'The denture chip and its clasps' },
      body: { ar: 'تحت المخطط: نوع الجهاز وفكّه وعدد أسنانه وحالته، و<b>ضمّاته</b> — يقترحها النظام على الأسنان الداعمة. من نافذة السن الحامل: <b>✕ إلغاء الضمّة</b>، ومن نافذة سنٍّ قائم آخر: <b>＋ ضمّة على الرسم</b>.', en: 'Under the chart: the denture\'s type, jaw, number of teeth and status, and its <b>clasps</b> — suggested by the system on the abutment teeth. From the clasped tooth\'s window: <b>✕ Remove the clasp</b>; from another standing tooth\'s window: <b>＋ Clasp on the drawing</b>.' } },
    { chap: 'd', demo: true, id: 'dn-svc', center: true, ico: '🛠', prep: function () { return closeAll() + goTab('file'); },
      title: { ar: 'خدمات الجهاز بعد تسليمه', en: 'Denture services after delivery' },
      body: { ar: 'من نافذة أي سنٍّ في فكّ الجهاز: <b>🛠 خدمات الجهاز</b> — تبطين، إصلاح كسر، تبديل سن مكسور، إضافة سن، إضافة أو إصلاح ضمّة، تعديل. كل خدمةٍ جلسةٌ بسعرها <b>مربوطةٌ بجهازها</b>، وما يحتاج المخبر يفتح طلبه.', en: 'From the window of any tooth in the denture\'s jaw: <b>🛠 Denture services</b> — reline, fracture repair, replacing a broken tooth, adding a tooth, adding or repairing a clasp, adjustment. Each service is a session with its price, <b>tied to its denture</b>, and those that need the lab open its order.' },
      tip: { ar: 'و«🦷 إزالة الجهاز» في النافذة نفسها تزيل رسمه عن المخطط.', en: '«🦷 Remove the denture» in the same window takes its drawing off the chart.' } },
    { chap: 'd', demo: true, id: 'dn-end', final: true, chapEnd: true, reveal: true, ico: '🎨', prep: function () { return closeAll() + goTab('file'); }, sel: function () { return dnCell(DN_A); },
      title: { ar: 'الجهاز على المخطط', en: 'The denture on the chart' },
      body: { ar: 'أسنان الجهاز مرسومةٌ مكان المفقود بلون علاجه، والضمّات على دعاماتها. وإنجازه لاحقاً من الجلسات (<b>✅ إكمال</b>) أو مع إكمال موعد التسليم.', en: 'The denture\'s teeth are drawn where the missing ones were, in its treatment colour, with the clasps on their abutments. Complete it later from Sessions (<b>✅ Complete</b>) or together with the delivery appointment.' },
      tip: { ar: 'للفك الأدرد: «درد كامل» ثم «جهاز متحرك كامل». والجهاز الفوري يُسجَّل على قلعٍ مخطّط، ويبدَّل الجهاز القديم بتسجيل الجديد فوقه.', en: 'For a toothless jaw: «Complete edentulism», then a «Complete removable denture». An immediate denture is recorded on a planned extraction, and an old denture is replaced by recording the new one over it.' } }
  ];

  /* ═══ الجسر والتعويضات الثابتة · الزرع (ج3 — طلب المالك 27/12/2026: تحديث الجولة المفصّلة «لكل العيادات وكل الجولات») ═══
     الجسر: فراغُ الفصل (FX_G) يوثَّق مفقوداً «من عيادة أخرى» (بلا جلسة ولا تكلفة) ثم جسرٌ مخطّط بدعامتَيه المجاورتين (FX_A · FX_B).
     الزرع: سنُّ الفصل (IM_T) يوثَّق مفقوداً كذلك ثم زرعةٌ مخطّطة ⇒ يظهر تبويب «الزرع» بملفّه وسجلّ الزرعة وخدمات الموقع.
     «جسر» و«قلع» و«زراعة» مبنيّة بالكتالوج فتوجد بكل عيادة، وكلُّ ما يُحفظ مخطّط أو توثيق ⇒ لا رصيد يتغيّر.
     أسنانُ الفصلين بالفك العلوي ولا تمسّها الفصولُ الأخرى ولا البذور — ولا شيء على السن المقلوع بالبذور (جهازُ فصل الأجهزة يعوّضه، فتعويضٌ
     آخر عليه كان سيصير بديلاً له بالخطة). إعادةُ أيٍّ من الفصلين على البطاقة نفسها شرحٌ على ما سُجّل (fxWas · imWas). */
  var FX_G = 22, FX_A = 21, FX_B = 23, IM_T = 13, fxWas = { fresh: true }, imWas = { fresh: true };
  function txEmpty(n) { var m = tm(n); return !Object.keys(m).some(function (k) { return k.charAt(0) !== '_' && m[k]; }); }
  function stBtn(st) { return $('#toothStatusPicker .status-opt[data-status="' + st + '"]'); }
  function stOn(st) { var b = stBtn(st); return !!(step2On() && b && b.classList.contains('selected')); }
  function gone(n) { return tm(n).WHOLE === 'extracted'; }
  /* خطوةُ اختيارٍ عنصرُها يتبع الشاشة: السن ← فئة العلاج ← العلاج ← (after)؛ علاجٌ آخر بالخطأ ⇒ «رجوع». لا يعيد null أبداً */
  function txPickSel(n, cat, key, after) {
    if (!toothOpen()) return dnCell(n);
    return (step2On() ? (picked(key) ? (after ? after() : plPlannedBtn()) : plBack()) : (txTabOn(cat) ? keyOpt(key) : txTab(cat))) || dnCell(n);
  }
  function txPickList(n, cat, key) {
    return [[toothOpen, function () { dnTap(n); }], [function () { return !step2On() || picked(key); }, function () { var b = plBack(); if (b) b.click(); }],
      [function () { return txTabOn(cat) || picked(key); }, function () { var t = txTab(cat); if (t) t.click(); }],
      [function () { return picked(key); }, function () { var o = keyOpt(key); if (o) o.click(); }]];
  }
  function nums(o, map) { return function () { var r = { ar: o.ar, en: o.en }; Object.keys(map).forEach(function (k) { r.ar = r.ar.split('{' + k + '}').join(String(map[k]())); r.en = r.en.split('{' + k + '}').join(String(map[k]())); }); return r; }; }
  var FXN = { G: function () { return FX_G; }, A: function () { return FX_A; }, B: function () { return FX_B; } }, IMN = { T: function () { return IM_T; } };

  /* ── الجسر ── */
  function fxSess() {
    return (window.sessions || []).filter(function (x) { return x && (x.status || 'completed') === 'planned' && !x.parent_id && plKey(x) === 'bridge' && String(x.tooth_num || '').split(',').indexOf(String(FX_G)) > -1; })[0] || null;
  }
  function fxFresh() { return !fxSess() && txEmpty(FX_G) && txEmpty(FX_A) && txEmpty(FX_B); }
  function fxNew() { return fxWas.fresh; }
  function fxGapSel() {
    if (!toothOpen()) return dnCell(FX_G);
    if (step2On() && picked('extracted')) return (stOn('existing_other') ? footSave() : stBtn('existing_other')) || dnCell(FX_G);
    return txPickSel(FX_G, 'surgical', 'extracted', function () { return stBtn('existing_other'); });
  }
  function fxGapDo() {
    chain(txPickList(FX_G, 'surgical', 'extracted').concat([[function () { return stOn('existing_other') || gone(FX_G); }, function () { var b = stBtn('existing_other'); if (b) b.click(); }],
      [function () { return gone(FX_G); }, function () { var b = footSave(); if (b) b.click(); }]]));
  }
  var D_FIXED = [
    { chap: 'd', demo: true, id: 'fx-start', center: true, ico: '🌉', prep: function () { return closeAll() + goTab('file'); },
      title: { ar: 'الجسر والتعويضات الثابتة', en: 'Bridges and fixed prosthetics' },
      body: { ar: 'التاج مرّ في فصل «الإرسال إلى المخبر». هنا <b>الجسر</b>: يُسجَّل من <b>مكان السن المفقود</b>، فتُحدَّد دعامتاه المجاورتان وحدهما، وهو <b>جلسةٌ واحدة وطلبُ مخبرٍ واحد</b> للوحدة كلها. ثم الفينير و Inlay / Onlay وإعادة الإلصاق.', en: 'The crown was covered in «Sending to the lab». Here is the <b>bridge</b>: it is recorded from <b>the place of the missing tooth</b>, its two neighbouring abutments are set by themselves, and it is <b>one session and one lab order</b> for the whole unit. Then veneers, Inlay / Onlay and re-cementation.' },
      tip: nums({ ar: 'نجرّب هنا: السن {G} مفقود، وجسرٌ مخطّط دعامتاه {A} و{B}.', en: 'Here we try: tooth {G} is missing, and a planned bridge on abutments {A} and {B}.' }, FXN) },
    { chap: 'd', demo: true, id: 'fx-gap', reveal: true, ico: '🦷', when: fxNew, prep: function () { return toothOpen() ? 0 : closeAll() + goTab('file'); }, sel: fxGapSel,
      act: { done: function () { return (!toothOpen() && gone(FX_G)) || !!fxSess(); }, doIt: fxGapDo },
      title: { ar: 'سجّل السن مفقوداً', en: 'Record the tooth as missing' },
      body: nums({ ar: 'المريض وصل وسنّه {G} مفقود: <b>انقر السن {G}</b> ← <b>«🔪 جراحي»</b> ← <b>قلع</b> ← الحالة <b>«موجود — من عيادة أخرى»</b> ← <b>حفظ</b>. يُوثَّق على المخطط بلا جلسة ولا تكلفة.', en: 'The patient arrived with tooth {G} missing: <b>tap tooth {G}</b> → <b>«🔪 Surgical»</b> → <b>Extraction</b> → status <b>«Existing — from another clinic»</b> → <b>Save</b>. It is recorded on the chart with no session and no cost.' }, FXN),
      tip: { ar: 'عدة أسنان مفقودة؟ زرّ «🦷 درد» يعلّمها دفعةً واحدة — في فصل «الدرد والأجهزة المتحركة».', en: 'Several missing teeth? The «🦷 Edentulism» button marks them in one go — see the «Missing teeth and dentures» chapter.' } },
    { chap: 'd', demo: true, id: 'fx-pick', reveal: true, ico: '🌉', when: fxNew, prep: function () { return toothOpen() ? 0 : closeAll() + goTab('file'); },
      sel: function () { return txPickSel(FX_G, 'prosthodontics', 'bridge', function () { var r = $('#bridgeUnitRow'); return r && shown(r) ? r : plPlannedBtn(); }); },
      act: { done: function () { return picked('bridge') || !!fxSess(); }, doIt: function () { chain(txPickList(FX_G, 'prosthodontics', 'bridge')); } },
      title: { ar: 'الجسر من مكان الفراغ', en: 'The bridge, from the gap' },
      body: nums({ ar: '<b>انقر مكان السن {G}</b>، ثم افتح <b>«🔗 تعويضات ثابتة»</b>، ثم اختر <b>جسر</b>.', en: '<b>Tap the place of tooth {G}</b>, open <b>«🔗 Fixed prosthodontics»</b>, then pick <b>Bridge</b>.' }, FXN) },
    { chap: 'd', demo: true, id: 'fx-unit', ico: '🔗', when: fxNew, need: function () { return picked('bridge') || !!fxSess(); }, onLost: { to: 'fx-pick' }, sel: function () { var r = $('#bridgeUnitRow'); return r && shown(r) ? r : null; },
      title: { ar: 'وحدة الجسر', en: 'The bridge unit' },
      body: nums({ ar: 'الدعامتان المجاورتان للفراغ — {A} و{B} — <b>محدَّدتان بالأخضر وحدهما</b>. و<b>«+ دعامة»</b> على أيّ طرف تضيف دعامةً أبعد (بالكهرماني) لجسرٍ أطول.', en: 'The two abutments next to the gap — {A} and {B} — are <b>set in green by themselves</b>. <b>«+ Abutment»</b> at either end adds one further out (in amber) for a longer bridge.' }, FXN),
      tip: { ar: 'الجسر يقبل أكثر من فراغ ضمن الوحدة، وزرعةً دعامةً له — وسنٌّ قلعه مخطّط يجعل الجسر مخطّطاً حتى يُنجَز القلع.', en: 'A bridge can span more than one gap within the unit and take an implant as an abutment — and a tooth whose extraction is still planned keeps the bridge planned until it is done.' } },
    { chap: 'd', demo: true, id: 'fx-planned', ico: '📌', when: fxNew, need: function () { return picked('bridge') || !!fxSess(); }, onLost: { to: 'fx-pick' }, sel: plPlannedBtn,
      act: { done: function () { return plPlannedOn() || !!fxSess(); }, doIt: function (t) { t.click(); } },
      title: { ar: 'جسرٌ مخطّط', en: 'A planned bridge' },
      body: { ar: 'اختر <b>مخطط</b>: يدخل الخطة بسعره، ويُرسم بخطوط حتى يُنجَز.', en: 'Choose <b>Planned</b>: it goes into the plan with its price and is drawn hatched until it is done.' } },
    { chap: 'd', demo: true, id: 'fx-save', ico: '💾', when: fxNew, need: function () { return toothOpen() || !!fxSess(); }, onLost: { to: 'fx-pick' }, sel: footSave,
      act: { done: function () { return !toothOpen() && !!fxSess(); }, doIt: function (t) { t.click(); } },
      title: { ar: 'احفظ الجسر', en: 'Save the bridge' },
      body: { ar: '<b>اضغط «حفظ كجلسة».</b> السعر واحدٌ للجسر كله — وعدد وحداته يظهر في الجلسات.', en: '<b>Tap «Save as a session».</b> One price for the whole bridge — and its number of units shows in Sessions.' },
      tip: { ar: '«حفظ + إرسال لمخبر» يفتح طلباً واحداً يسمّي أسنان الجسر كلها.', en: '«Save + send to a lab» opens one order naming every tooth of the bridge.' } },
    { chap: 'd', demo: true, id: 'fx-chart', reveal: true, ico: '🎨', need: function () { return !!fxSess(); }, onLost: { to: 'fx-end' }, prep: function () { return closeAll() + goTab('file'); }, sel: function () { return dnCell(FX_G); },
      title: { ar: 'الجسر على المخطط', en: 'The bridge on the chart' },
      body: nums({ ar: '<b>الدمية</b> مكان السن {G}، و<b>الدعامتان</b> {A} و{B} بلون الجسر، والوحدة موصولة. نقرُ أيّ سنٍّ منها يفتح الجسر كله: <b>🔗 إزالة الجسر</b>، و<b>🔀 جسر بديل</b> خياراً آخر بالخطة.', en: 'The <b>pontic</b> stands where tooth {G} was, the <b>abutments</b> {A} and {B} take the bridge colour, and the unit is joined. Tapping any of its teeth opens the whole bridge: <b>🔗 Remove the bridge</b>, and <b>🔀 Alternative bridge</b> as another option in the plan.' }, FXN) },
    { chap: 'd', demo: true, id: 'fx-svc', center: true, ico: '🔧', prep: function () { return closeAll() + goTab('file'); },
      title: { ar: 'خدمة على التعويض: إعادة الإلصاق', en: 'A service on the restoration: re-cementation' },
      body: { ar: 'تاجٌ أو جسرٌ أو فينير <b>مركَّب</b> سقط؟ من نافذة سنّه: <b>🔧 خدمة على التعويض</b> — «إعادة إلصاق» جلسةٌ بسعرها مربوطةٌ به ولا تغيّر المخطط. وإن كانت بلا تكلفة: <b>🔁 إعادة إلصاق</b> زيارةَ متابعةٍ على العلاج نفسه.', en: 'A <b>fitted</b> crown, bridge or veneer came off? From its tooth window: <b>🔧 Service on the restoration</b> — «Re-cementation» is a session with its price, tied to it, and changes nothing on the chart. If there is no charge: <b>🔁 Re-cement</b> as a follow-up visit on the same treatment.' } },
    { chap: 'd', demo: true, id: 'fx-more', center: true, ico: '💎',
      title: { ar: 'الفينير و Inlay / Onlay', en: 'Veneers and Inlay / Onlay' },
      body: { ar: '<b>الفينير</b> من «💎 تعويض تجميلي»: يُرسم على <b>الوجه الدهليزي كله</b> — المباشر (كومبوزيت) زيارةٌ واحدة، وغير المباشر مخبري على زيارات. و<b>Inlay / Onlay</b> من «🦷 ترميمي» للأسنان الخلفية: حشوتان مخبريتان على الأسطح التي تختارها، والـ Onlay يغطّي حدبة.', en: '<b>Veneers</b> are under «💎 Cosmetic prosthetics»: drawn on <b>the whole facial surface</b> — a direct one (composite) is a single visit, an indirect one is lab-made over several visits. <b>Inlay / Onlay</b> are under «🦷 Restorative» for back teeth: lab-made fillings on the surfaces you choose, and an Onlay covers a cusp.' },
      tip: { ar: 'إن لم تجدها في قائمتك: قائمة العلاجات ← استعادة الافتراضي.', en: 'If they are not on your list: Treatment list → Restore defaults.' } },
    { chap: 'd', demo: true, id: 'fx-end', final: true, chapEnd: true, ico: '🗒️', prep: function () { return closeAll() + goTab('sessions'); }, sel: function () { return $('#tab-sessions .card') || $('#sessionsContent'); },
      title: { ar: 'سطرٌ واحد للجسر', en: 'One line for the bridge' },
      body: { ar: 'في «الجلسات» الجسر <b>سطرٌ واحد</b> بأسنانه كلها وسعره، يُنجَز بـ<b>✅ إكمال</b> أو مع موعد تركيبه — وزياراته (طبعة، تجربة، إلصاق نهائي) من <b>＋ متابعة</b>.', en: 'In «Sessions» the bridge is <b>one line</b> with all its teeth and its price, completed with <b>✅ Complete</b> or with its fitting appointment — and its visits (impression, try-in, final cementation) come from <b>＋ Follow-up</b>.' } }
  ];

  /* ── الزرع ── */
  function imSess() { return (window.sessions || []).filter(function (x) { return x && String(x.tooth_num) === String(IM_T) && !x.parent_id && plKey(x) === 'implant'; })[0] || null; }
  function imHas() { return tm(IM_T).WHOLE === 'implant' || !!imSess(); }
  function imFresh() { return !imHas() && txEmpty(IM_T); }
  function imNew() { return imWas.fresh; }
  function imTabOn() { var p = $('#tab-implfile'); return !!(p && p.classList.contains('active')); }
  function imTabBtn() { var b = $('#tabBtnImplant'); return b && shown(b) ? b : null; }
  function imIn(sel) { return firstShown($$('#tab-implfile ' + sel)); }
  var D_IMPL = [
    { chap: 'd', demo: true, id: 'im-start', center: true, ico: '🔩', prep: function () { return closeAll() + goTab('file'); },
      title: { ar: 'الزرع', en: 'Implants' },
      body: { ar: 'الزرعة تُسجَّل على <b>موقع السن المفقود</b>. ومتى صار للمريض زرعة ظهر تبويب <b>«الزرع»</b>: ملفٌّ لكل زرعة بمرحلتها ومحطّاتها، ومعه <b>سجل الزرعة</b> (الماركة والقياس واللوت) و<b>خدمات الموقع</b> (طعم، غشاء، رفع جيب، دعامة، تاج).', en: 'An implant is recorded on <b>the site of the missing tooth</b>. Once the patient has one, the <b>«Implants»</b> tab appears: a file for each implant with its stage and milestones, plus the <b>implant record</b> (brand, size, lot) and the <b>site services</b> (graft, membrane, sinus lift, abutment, crown).' },
      tip: nums({ ar: 'نجرّب هنا: السن {T} مفقود، ثم <b>زرعة مخطّطة</b> مكانه.', en: 'Here we try: tooth {T} is missing, then a <b>planned implant</b> in its place.' }, IMN) },
    { chap: 'd', demo: true, id: 'im-ext', reveal: true, ico: '👆', when: imNew, prep: function () { return toothOpen() ? 0 : closeAll() + goTab('file'); },
      sel: function () { return txPickSel(IM_T, 'surgical', 'extracted', function () { return stBtn('existing_other'); }); },
      act: { done: function () { return picked('extracted') || gone(IM_T) || imHas(); }, doIt: function () { chain(txPickList(IM_T, 'surgical', 'extracted')); } },
      title: { ar: 'السن المفقود أولاً', en: 'The missing tooth first' },
      body: nums({ ar: '<b>انقر السن {T}</b>، ثم افتح <b>«🔪 جراحي»</b>، ثم اختر <b>قلع</b>.', en: '<b>Tap tooth {T}</b>, open <b>«🔪 Surgical»</b>, then pick <b>Extraction</b>.' }, IMN) },
    { chap: 'd', demo: true, id: 'im-exist', ico: '📌', when: imNew, need: function () { return picked('extracted') || gone(IM_T) || imHas(); }, onLost: { to: 'im-ext' }, sel: function () { return stBtn('existing_other'); },
      act: { done: function () { return stOn('existing_other') || gone(IM_T) || imHas(); }, doIt: function (t) { t.click(); } },
      title: { ar: 'مفقودٌ من قبل', en: 'Missing from before' },
      body: { ar: 'السن فُقد قبل أن يصلك المريض: اختر <b>«موجود — من عيادة أخرى»</b> — يُوثَّق على المخطط <b>بلا جلسة ولا تكلفة</b>. ولو قلعته أنت اليوم لاخترت «منجز» بسعره.', en: 'The tooth was lost before the patient came to you: choose <b>«Existing — from another clinic»</b> — it is recorded on the chart <b>with no session and no cost</b>. Had you extracted it today, you would choose «Done» with its price.' } },
    { chap: 'd', demo: true, id: 'im-extsave', ico: '💾', when: imNew, need: function () { return toothOpen() || gone(IM_T) || imHas(); }, onLost: { to: 'im-ext' }, sel: footSave,
      act: { done: function () { return (!toothOpen() && gone(IM_T)) || imHas(); }, doIt: function (t) { t.click(); } },
      title: { ar: 'احفظ التوثيق', en: 'Save the record' },
      body: { ar: '<b>اضغط الحفظ</b> — لا جلسة تُسجَّل ولا رصيد يتغيّر.', en: '<b>Tap save</b> — no session is recorded and no balance changes.' } },
    { chap: 'd', demo: true, id: 'im-pick', reveal: true, ico: '🔩', when: imNew, prep: function () { return toothOpen() ? 0 : closeAll() + goTab('file'); },
      sel: function () { return txPickSel(IM_T, 'implantology', 'implant', plPlannedBtn); },
      act: { done: function () { return picked('implant') || imHas(); }, doIt: function () { chain(txPickList(IM_T, 'implantology', 'implant')); } },
      title: { ar: 'الزرعة على الموقع', en: 'The implant on the site' },
      body: nums({ ar: '<b>انقر مكان السن {T}</b>، ثم افتح <b>«🔩 زراعة»</b>، ثم اختر <b>زراعة</b>.', en: '<b>Tap the place of tooth {T}</b>, open <b>«🔩 Implant»</b>, then pick <b>Implant</b>.' }, IMN) },
    { chap: 'd', demo: true, id: 'im-planned', ico: '📌', when: imNew, need: function () { return picked('implant') || imHas(); }, onLost: { to: 'im-pick' }, sel: plPlannedBtn,
      act: { done: function () { return plPlannedOn() || imHas(); }, doIt: function (t) { t.click(); } },
      title: { ar: 'زرعةٌ مخطّطة', en: 'A planned implant' },
      body: { ar: 'اختر <b>مخطط</b>: تدخل الخطة حتى يوم الجراحة. و«موجود» لزرعةٍ وُضعت في عيادةٍ أخرى — تُرسم ويُفتح لها ملفٌّ بلا جلسة.', en: 'Choose <b>Planned</b>: it stays in the plan until the surgery day. «Existing» is for an implant placed elsewhere — it is drawn and gets a file with no session.' } },
    { chap: 'd', demo: true, id: 'im-save', ico: '💾', when: imNew, need: function () { return toothOpen() || imHas(); }, onLost: { to: 'im-pick' }, sel: footSave,
      act: { done: function () { return !toothOpen() && imHas(); }, doIt: function (t) { t.click(); } },
      title: { ar: 'احفظ الزرعة', en: 'Save the implant' },
      body: { ar: '<b>اضغط «حفظ كجلسة».</b>', en: '<b>Tap «Save as a session».</b>' },
      tip: { ar: 'عند إنجازها تُعلَّم «تحتاج جلسات متابعة» تلقائياً: فك القطب، كشف الزرعة، مشكّل لثة، طبعة، تركيب الدعامة، تركيب التاج.', en: 'When it is done, «Needs follow-up sessions» is ticked by itself: suture removal, implant uncovering, healing abutment, impression, abutment placement, crown fitting.' } },
    { chap: 'd', demo: true, id: 'im-tab', ico: '🗂️', reveal: true, need: imHas, onLost: { to: 'im-end' }, prep: function () { return closeAll(); }, sel: imTabBtn,
      act: { done: imTabOn, doIt: function (t) { t.click(); } },
      title: { ar: 'تبويب «الزرع»', en: 'The «Implants» tab' },
      body: { ar: 'ظهر التبويب لأن للمريض زرعة. <b>اضغطه.</b>', en: 'The tab appeared because the patient now has an implant. <b>Tap it.</b>' } },
    { chap: 'd', demo: true, id: 'im-file', ico: '🦴', need: imTabOn, onLost: { to: 'im-end' }, sel: function () { return imIn('.imf-card'); },
      title: { ar: 'ملف الزرعة', en: 'The implant file' },
      body: { ar: '<b>المرحلة</b> محسوبةٌ مما سجّلته: مخطّطة ← اندماج عظمي ← مشكّل لثة ← مكتملة بتاجها. و<b>المحطّات</b> بتواريخها: قلع · طعم · زرع · كشف · دعامة · تاج. و<b>«التالي»</b> يذكّرك بالخطوة القادمة.', en: 'The <b>stage</b> is worked out from what you recorded: planned → osseointegration → healing abutment → complete with its crown. The <b>milestones</b> carry their dates: extraction · graft · implant · uncovering · abutment · crown. And <b>«Next»</b> reminds you of the coming step.' },
      tip: { ar: 'الملف لا يُكتب فيه شيء: يقرأ الجلسات وزيارات المتابعة وسجل الزرعة وطلبات المخبر.', en: 'Nothing is typed into the file: it reads the sessions, follow-up visits, the implant record and the lab orders.' } },
    { chap: 'd', demo: true, id: 'im-svc', ico: '➕', need: imTabOn, onLost: { to: 'im-end' }, sel: function () { return imIn('[onclick="isvFromTooth(' + IM_T + ')"]'); },
      title: { ar: '«➕ خدمة على الموقع»', en: '«➕ Service on the site»' },
      body: { ar: 'ما يُعمل حول الزرعة: <b>طعم عظمي · غشاء · رفع جيب · طعم لثوي · دعامة · تاج على زرعة</b>. كل خدمةٍ جلسةٌ بسعرها <b>مربوطةٌ بموقعها</b> وتدخل خطّه الزمني، ولا تغيّر رسم الزرعة.', en: 'What is done around the implant: <b>bone graft · membrane · sinus lift · soft-tissue graft · abutment · crown on the implant</b>. Each service is a session with its price, <b>tied to its site</b> and entered in its timeline, and it does not change the implant drawing.' },
      tip: { ar: 'الخدمات نفسها في نافذة السن المزروع تحت «🔩 زراعة». وإن لم تجدها: قائمة العلاجات ← استعادة الافتراضي.', en: 'The same services are in the implant tooth\'s window under «🔩 Implant». If they are missing: Treatment list → Restore defaults.' } },
    { chap: 'd', demo: true, id: 'im-log', ico: '🦴', need: imTabOn, onLost: { to: 'im-end' }, sel: function () { return imIn('[onclick="openImplantLog(\'' + IM_T + '\')"]'); },
      act: { done: function () { return modalOpen('implantModal'); }, doIt: function (t) { t.click(); } },
      title: { ar: '«🦴 سجل الزرعة»', en: '«🦴 Implant record»' },
      body: { ar: 'بيانات الزرعة نفسها. <b>اضغطه</b> — لن يُحفظ شيء.', en: 'The data of the implant itself. <b>Tap it</b> — nothing is saved.' } },
    { chap: 'd', demo: true, id: 'im-logm', ico: '📋', need: function () { return modalOpen('implantModal'); }, onLost: { to: 'im-end' }, sel: function () { return $('#implantModal .modal-body') || $('#implantModal .modal-box'); },
      title: { ar: 'ما يُوثَّق عن الزرعة', en: 'What is recorded about the implant' },
      body: { ar: '<b>الماركة / النظام</b> و<b>Reference</b> و<b>Lot</b> والقطر والطول، وتاريخا الزرع والتحميل. و«بيانات الجراحة» اختيارية: العزم، ISQ، نوع العظم، توقيت الزرع، مرحلة أو مرحلتان. واحفظ ما يتكرّر <b>قالباً</b>.', en: 'The <b>brand / system</b>, <b>Reference</b> and <b>Lot</b>, diameter and length, and the placement and loading dates. «Surgery data» is optional: torque, ISQ, bone type, timing, one or two stages. Save what repeats as a <b>template</b>.' },
      tip: { ar: 'ومنه <b>بطاقة الزرعة</b> للمريض (طباعة ونسخ) من رأس ملف الزرع، وتبويب «🔩 الزرعات» في التقارير. اضغط «التالي» وتُغلق النافذة دون حفظ.', en: 'From it come the patient\'s <b>implant card</b> (print and copy) in the implant file header, and the «🔩 Implants» tab in Reports. Press «Next» and the window closes without saving.' } },
    { chap: 'd', demo: true, id: 'im-end', final: true, chapEnd: true, reveal: true, ico: '🎨', prep: function () { return closeAll() + goTab('file'); }, sel: function () { return dnCell(IM_T); },
      title: { ar: 'الزرعة على المخطط', en: 'The implant on the chart' },
      body: nums({ ar: 'الزرعة المخطّطة مرسومةٌ مكان السن {T}. ونافذة سنّها تفتح على خدمات الموقع والتاج أولاً، وفيها <b>🔀 جسر بديل للزرعة</b> خياراً آخر بالخطة، و<b>🔩 إزالة الزراعة</b> بسببها إن فشلت.', en: 'The planned implant is drawn where tooth {T} was. Its tooth window opens on the site services, crown first, and has <b>🔀 Alternative bridge</b> as another option in the plan, and <b>🔩 Remove the implant</b> with its reason if it fails.' }, IMN) }
  ];

  /* فحص اللثة (مراجعة 31/12/2026 · «نفذ توصياتك» 1/1/2027): تبويب «فحص اللثة» لم تكن له خطوة. الفصل يُنشئ فحصاً فارغاً للمريض التجريبي
     (توثيقٌ سريري بالذاكرة: لا جلسة ولا تكلفة) ثم يشرح الجدول والألوان والملخّص والمقارنة والحفظ — لا يكتب قيمةً ولا يحفظ. */
  function peNew() { var m = $('#perioNewModal'); return !!(m && m.style.display === 'flex'); }
  function peBody() { var b = $('#perioBody'); return !!(b && b.style.display === 'block' && !peNew()); }
  function peClose() { var m = $('#perioNewModal'); if (m && m.style.display === 'flex') { m.style.display = 'none'; return 200; } return 0; }
  var LOST_PE = { to: 'pe-new' }, peAt = 0;
  var D_PERIO = [
    { chap: 'd', demo: true, id: 'pe-tab', reveal: true, ico: '🦷', need: function () { return !peNew(); }, prep: function () { return closeAll() + goTab('perio'); }, sel: function () { return tabBtn('perio'); },
      title: { ar: 'تبويب «فحص اللثة»', en: 'The «Perio exam» tab' },
      body: { ar: '<b>مخطط اللثة</b>: فحصٌ بتاريخه يسجّل لكل سن <b>عمق الجيوب والنزف والانحسار والحركة والتشعّب</b> — وكل فحصٍ جديد يُقارَن بما قبله لترى هل تحسّنت اللثة بعد العلاج.', en: 'The <b>perio chart</b>: a dated exam recording for each tooth the <b>pocket depths, bleeding, recession, mobility and furcation</b> — and every new exam is compared with the one before it, to see whether the gums improved after treatment.' },
      tip: { ar: 'توثيقٌ سريري فقط: لا جلسة ولا تكلفة ولا أثر على حساب المريض.', en: 'Clinical record only: no session, no cost and no effect on the patient\'s account.' } },
    { chap: 'd', demo: true, id: 'pe-new', ico: '➕', need: function () { return !peNew(); }, prep: function () { return goTab('perio'); }, sel: function () { return firstShown($$('#tab-perio [onclick="perioNewExam()"]')); },
      act: { done: peNew, doIt: function (t) { t.click(); } },
      title: { ar: 'فحص جديد', en: 'A new exam' },
      body: { ar: '<b>اضغط «+ إنشاء أول فحص»</b> (ولمريضٍ له فحوص: «+ فحص جديد» أعلى المخطط).', en: '<b>Tap «+ Create the first exam»</b> (for a patient with exams: «+ New exam» above the chart).' } },
    { chap: 'd', demo: true, id: 'pe-form', ico: '📝', need: peNew, onLost: LOST_PE, sel: function () { var m = $('#perioNewModal'); return m ? m.firstElementChild : null; },
      title: { ar: 'بيانات الفحص', en: 'The exam details' },
      body: { ar: '<b>تاريخ الفحص</b> (اليوم افتراضياً) و<b>الطبيب</b> وملاحظة اختيارية. ولمريضٍ له فحصٌ سابق يظهر <b>«نسخ قيم آخر فحص كنقطة بداية»</b>: تبدأ من أرقامه وتعدّل ما تغيّر فقط.', en: 'The <b>exam date</b> (today by default), the <b>dentist</b> and an optional note. For a patient with an earlier exam, <b>«Copy the last exam\'s values as a starting point»</b> shows: you start from its numbers and change only what differs.' } },
    { chap: 'd', demo: true, id: 'pe-create', ico: '✅', need: function () { return peNew() || peBody(); }, onLost: LOST_PE, sel: function () { return $('#perioNewModal [onclick="perioCreateExam()"]'); },
      act: { done: peBody, doIt: function (t) { if (Date.now() - peAt < 2500) return; peAt = Date.now(); t.click(); } },
      title: { ar: '«إنشاء»', en: '«Create»' },
      body: { ar: '<b>اضغطه</b>: يُفتح المخطط فارغاً بتاريخ الفحص.', en: '<b>Tap it</b>: the chart opens empty under the exam date.' } },
    { chap: 'd', demo: true, id: 'pe-grid', reveal: true, ico: '🔢', need: peBody, onLost: LOST_PE, sel: function () { var i = $('#perioUpper td input'); return i ? (i.closest('td') || i) : $('#perioUpper'); },   /* خانةُ سنٍّ واحدة (ثلاث نقاط) لا الجدول كله: الجدول بعرض الصفحة وارتفاعها فتغطّيه البطاقة */
      title: { ar: 'الجدول: ثلاث نقاط لكل سن', en: 'The grid: three points per tooth' },
      body: { ar: 'هذه خانة سنٍّ واحد. لكل سن من الدهليزي ثم الحنكي: <b>العمق</b> بالملم عند ثلاث نقاط (أنسي · وسط · وحشي)، و<b>الانحسار</b>، و<b>النزف</b> بضغطةٍ على دائرته. اكتب الرقم فينتقل المؤشّر وحده إلى النقطة التالية.', en: 'This is the cell of one tooth. For each tooth, buccal then palatal: the <b>depth</b> in mm at three points (mesial · middle · distal), the <b>recession</b>, and <b>bleeding</b> with a tap on its circle. Type the number and the cursor moves to the next point by itself.' },
      tip: { ar: 'العمق يتلوّن: <b>أصفر ≥4</b> و<b>أحمر ≥6</b>. و<b>CAL</b> يُحسب وحده (عمق + انحسار). والأسنان المقلوعة معطّلة تلقائياً.', en: 'Depth is coloured: <b>yellow ≥4</b> and <b>red ≥6</b>. <b>CAL</b> is calculated by itself (depth + recession). Extracted teeth are disabled automatically.' } },
    { chap: 'd', demo: true, id: 'pe-stats', ico: '📊', need: peBody, onLost: LOST_PE, sel: function () { return $('#perioStats'); },
      title: { ar: 'ملخّص الفحص', en: 'The exam summary' },
      body: { ar: 'يتحدّث مع كل رقم: <b>الأسنان المفحوصة</b> · <b>نسبة النزف BOP</b> · <b>المواقع ≥4مم و≥6مم</b> · <b>CAL ≥5مم</b> — صورة الحالة بسطرٍ واحد.', en: 'It updates with every number: <b>teeth examined</b> · <b>bleeding BOP %</b> · <b>sites ≥4mm and ≥6mm</b> · <b>CAL ≥5mm</b> — the case in one line.' },
      tip: { ar: 'تحت الجدولين: <b>الحركة 0–3</b> لكل سن، و<b>التشعّب</b> على الأرحاء (درجة I · II · III).', en: 'Under each grid: <b>mobility 0–3</b> per tooth, and <b>furcation</b> on molars (grade I · II · III).' } },
    { chap: 'd', demo: true, id: 'pe-cmp', ico: '🔍', need: peBody, onLost: LOST_PE, sel: function () { var b = $('#perioCompareBtn'); return b ? (b.parentElement || b) : null; },
      title: { ar: 'الفحوص والمقارنة', en: 'Exams and comparison' },
      body: { ar: 'القائمة تنقلك بين <b>فحوص المريض بتواريخها</b>. و<b>🔍 مقارنة بالسابق</b> تضع هذا الفحص مقابل فحصٍ أقدم: <b>إطار أحمر</b> لما تدهور و<b>أخضر</b> لما تحسّن. و<b>🖨 طباعة</b> تعطي المريض مخططه.', en: 'The list moves between <b>the patient\'s exams by date</b>. <b>🔍 Compare with previous</b> sets this exam against an older one: a <b>red frame</b> for what got worse and <b>green</b> for what improved. <b>🖨 Print</b> gives the patient their chart.' },
      tip: { ar: 'المقارنة تحتاج فحصين على الأقل. و«🗑» يحذف الفحص المعروض بتأكيد.', en: 'Comparison needs at least two exams. «🗑» deletes the exam on screen, with confirmation.' } },
    { chap: 'd', demo: true, id: 'pe-end', final: true, chapEnd: true, ico: '💾', prep: function () { return peClose() + closeAll() + goTab('perio'); }, sel: function () { return $('#perioSaveBtn'); },
      title: { ar: '«💾 حفظ»', en: '«💾 Save»' },
      body: { ar: 'الأرقام تُحفظ بـ<b>💾 حفظ</b> — <b>احفظ قبل أن تغادر التبويب</b>؛ وإن فتحتَ فحصاً آخر أو أنشأتَ جديداً قبل الحفظ يسألك البرنامج أولاً. والفحص يبقى في ملف المريض بتاريخه لتقارنه بفحص المراجعة القادمة.', en: 'The numbers are saved with <b>💾 Save</b> — <b>save before you leave the tab</b>; if you open another exam or create a new one before saving, you are asked first. The exam stays in the patient\'s file under its date, to compare with the next review\'s exam.' } }
  ];

  /* الملف والسجل (مراجعة 31/12/2026 · «نفذ توصياتك» 1/1/2027): ما بقي بلا خطوة بالبطاقة — الأعلام · العائلة · نوع الأسنان · السن الزائد ·
     جلسة بلا سن وعلاج جماعي · التعديلات · كل الأحداث. شرحٌ فقط: لا نقرة تكتب ولا نافذة تُفتح. */
  function fileOn() { var p = document.getElementById('tab-file'); return !!(p && p.classList.contains('active')); }
  var D_CARD = [
    { chap: 'd', demo: true, id: 'dk-flags', ico: '🚩', need: fileOn, prep: function () { return closeAll() + goTab('file'); }, sel: function () { var f = $('#pFlags'); return f && shown(f) ? f : null; },
      title: { ar: 'أعلام المريض', en: 'Patient flags' },
      body: { ar: '<b>🚩 أعلام</b>: وسمٌ إداري ملوَّن تختاره للمريض بضغطة. يظهر على بطاقته، وبجانب اسمه في <b>قائمة المرضى</b>، وعلى <b>مواعيده في التقويم</b> — فيراه كل من يتعامل معه.', en: '<b>🚩 Flags</b>: a coloured administrative tag you pick for the patient with one tap. It shows on the card, beside the name in the <b>patients list</b> and on <b>their appointments in the calendar</b> — so everyone dealing with them sees it.' },
      tip: { ar: 'الأعلام إدارية؛ التحذيرات الطبية (حساسية، أمراض) لها سطرها الأحمر أعلى الملف.', en: 'Flags are administrative; medical warnings (allergy, conditions) have their own red line at the top of the file.' } },
    { chap: 'd', demo: true, id: 'dk-fam', ico: '👨‍👩‍👧', need: fileOn, prep: function () { return goTab('file'); }, sel: function () { return $('#familyCard'); },
      title: { ar: 'العائلة', en: 'The family' },
      body: { ar: '<b>＋ ربط مريض</b> يجمع أفراد الأسرة: تنتقل بين بطاقاتهم بضغطة، ويظهرون معاً عند حجز موعدٍ لأحدهم لتحجز لهم <b>مواعيد متتابعة</b>.', en: '<b>＋ Link a patient</b> groups the family members: you move between their cards with one tap, and they show together when you book for one of them, so you book them <b>back-to-back appointments</b>.' },
      tip: { ar: 'الربط للتنقّل والحجز فقط: <b>حساب كل مريضٍ يبقى مستقلاً</b>.', en: 'Linking is for navigation and booking only: <b>each patient\'s account stays separate</b>.' } },
    { chap: 'd', demo: true, id: 'dk-dent', reveal: true, ico: '🧒', need: fileOn, prep: function () { return goTab('file'); }, sel: function () { return firstShown([$('#dentSeg'), $('#dentSegShow')]); },
      title: { ar: 'دائمة، مختلطة، لبنية', en: 'Permanent, mixed, primary' },
      body: { ar: 'المخطط يُفتح بحسب <b>عمر المريض</b>: <b>لبنية</b> للطفل، <b>مختلطة</b> لعمر التبديل، <b>دائمة</b> للبالغ. وفي «مختلطة» تضغط <b>رقم السن</b> لتبدّله بين دائم ولبني.', en: 'The chart opens by the <b>patient\'s age</b>: <b>Primary</b> for a child, <b>Mixed</b> for the changing years, <b>Permanent</b> for an adult. In «Mixed», tap the <b>tooth number</b> to switch it between permanent and primary.' },
      tip: { ar: 'للبالغ تُخفى هذه الخيارات خلف زرٍّ صغير — لحالةٍ نادرة كسنٍّ لبني محتجَز.', en: 'For an adult these options sit behind a small button — for a rare case such as a retained primary tooth.' } },
    { chap: 'd', demo: true, id: 'dk-sup', center: true, ico: '➕', prep: function () { return closeAll() + goTab('file'); },
      title: { ar: 'السن الزائد', en: 'A supernumerary tooth' },
      body: { ar: 'من نافذة أي سن: <b>➕ سن زائد</b> — تحدّد مكانه (بين سنّين، وراء آخر سن، أو دهليزي/حنكي)، فيُرسم في مكانه على المخطط <b>سنّاً مستقلاً</b> تسجّل عليه علاجاته وقلعه كأي سن.', en: 'From any tooth\'s window: <b>➕ Supernumerary tooth</b> — you set where it is (between two teeth, behind the last tooth, or buccal/palatal), and it is drawn in place on the chart as <b>a tooth of its own</b>, with its treatments and extraction recorded like any tooth.' } },
    { chap: 'd', demo: true, id: 'dk-nse', ico: '🧭', need: fileOn, prep: function () { return goTab('file'); }, sel: function () { return $('.sd-page-head__actions [onclick="openNewSessionEntry()"]'); },
      title: { ar: 'جلسة بلا سن، وعلاج جماعي', en: 'A session with no tooth, and group treatment' },
      body: { ar: 'تحت شبكة الأسنان في «جلسة جديدة»: <b>جلسة بلا سن</b> لما لا يخصّ سنّاً (استشارة، أشعة، أخرى) — تختار العلاج والسعر فقط. و<b>علاج جماعي</b> لعلاجٍ واحد على <b>ربعٍ أو فكٍّ أو الفم كله أو جهازٍ متحرك</b> بسطرٍ واحد وتكلفةٍ واحدة.', en: 'Under the tooth grid in «New session»: <b>Session with no tooth</b> for what belongs to no tooth (consultation, X-ray, other) — you pick only the treatment and price. <b>Group treatment</b> is one treatment over a <b>quadrant, an arch, the whole mouth or a denture</b> in one line with one cost.' } },
    { chap: 'd', demo: true, id: 'dk-audit', reveal: true, ico: '🕵️', need: function () { return true; }, prep: function () { return closeAll() + goTab('audit'); }, sel: function () { return tabBtn('audit'); },
      title: { ar: 'تبويب «التعديلات»', en: 'The «Changes» tab' },
      body: { ar: '<b>سجل النشاطات على هذا المريض</b>: من أضاف أو عدّل أو حذف جلسةً أو دفعةً أو موعداً، ومتى، وما القيمة قبل التعديل وبعده — آخر 100 عملية.', en: '<b>The activity log for this patient</b>: who added, changed or deleted a session, payment or appointment, when, and the value before and after — the last 100 actions.' },
      tip: { ar: 'سجلّ العيادة كلها في صفحة «سجل النشاطات» من القائمة الجانبية.', en: 'The whole clinic\'s log is on the «Activity log» page in the side menu.' } },
    { chap: 'd', demo: true, id: 'dk-end', final: true, chapEnd: true, reveal: true, ico: '🧾', prep: function () { return closeAll() + goTab('timeline'); }, sel: function () { return tabBtn('timeline'); },
      title: { ar: 'تبويب «كل الأحداث»', en: 'The «All events» tab' },
      body: { ar: '<b>السجل الكامل للمريض</b> بخطٍّ زمني واحد من الأحدث للأقدم: الجلسات والدفعات والمواعيد وما سواها — وشرائح <b>النوع</b> تُبقي ما تريد رؤيته فقط.', en: '<b>The patient\'s full record</b> on one timeline, newest first: sessions, payments, appointments and the rest — and the <b>type</b> chips keep only what you want to see.' } }
  ];

  /* ④ المخبر: الفصل التفاعلي نفسه من جولة الملف */
  var D_LAB = PATIENT.filter(function (s) { return s.chap === 2 && s.demo === true; }).concat([
    { chap: 'd', demo: true, final: true, chapEnd: true, center: true, ico: '🎉', prep: function () { return closeAll() + goTab('labs'); },
      title: { ar: 'هذا هو الإرسال إلى المخبر', en: 'That\'s sending to the lab' },
      body: { ar: 'باختصار: <b>السن ← علاجٌ مخبري ← «حفظ + إرسال لمخبر» ← اربط موعد التركيب ← حفظ</b>، ثم الزرّ الأساسي خطوةً بخطوة حتى «تم التركيب».', en: 'In short: <b>tooth → lab treatment → «Save + send to lab» → link the fitting appointment → Save</b>, then the main button step by step until «Fitted».' } }
  ]);

  /* ═══ ملف التقويم · خريطة الوجه (ج5 — طلب المالك 27/12/2026: «لكل العيادات وكل الجولات») ═══
     التقويم: الفصل يفتح ملفَّ تقويمٍ «قيد الدراسة» للمريض التجريبي (توثيقٌ سريري — لا جلسة ولا رصيد) ثم يشرح تبويباته واحداً واحداً؛
     نافذةُ الزيارة تُفتح ولا تُحفظ (رسمُها الاختياري جلسةٌ بالحساب). إعادةُ الفصل: الملفُّ موجود فتُتخطّى خطواتُ فتحه وحدها.
     الوجه: الميزةُ اختيارية (الإعدادات ← تجميل الوجه) — الفصلُ يظهر لكل العيادات: شرحٌ ومكانُ التفعيل حين التبويبُ مخفيّ،
     وخطواتٌ على التبويب نفسه حين يكون ظاهراً. لا نقطةَ تُحفظ ولا جلسة. */
  function orCase() { var t = $('#orthSubtabs'); return !!(t && t.style.display !== 'none'); }
  function orPane() { var p = $('#tab-ortho'); return !!(p && p.classList.contains('active')); }
  function orIn(sel) { return firstShown($$('#orthBody ' + sel)); }
  function orBody() { var b = $('#orthBody'); return b && shown(b) ? b : $('#tab-ortho .card'); }
  function orGo(sub) {
    var w = goTab('ortho'), b = $('#orthSubtabs .orth-subtab[data-sub="' + sub + '"]');
    if (orCase() && b && !b.classList.contains('on')) { b.click(); w = Math.max(w, 200); }
    return w;
  }
  function orCaseOn() { return modalOpen('orthCaseModal'); }
  var LOST_OR = { to: 'or-end' };
  var D_ORTHO = [
    { chap: 'd', demo: true, id: 'or-start', center: true, ico: '⚓', prep: function () { return closeAll() + goTab('file'); },
      title: { ar: 'ملف التقويم', en: 'The orthodontic file' },
      body: { ar: 'لمريض التقويم ملفٌّ واحد يجمع <b>حالته وتشخيصه وخطته وزياراته وأسلاكه وصوره</b>. هو <b>توثيقٌ سريري</b>: لا يغيّر الجلسات ولا الحساب — رسومُ التقويم تبقى جلساتٍ وخطةَ أقساط كأي علاج.', en: 'An orthodontic patient has one file that gathers <b>the case, its diagnosis and plan, the visits, the wires and the photos</b>. It is <b>clinical documentation</b>: it changes neither sessions nor the account — orthodontic fees stay sessions and an installment plan like any treatment.' },
      tip: { ar: 'نجرّب هنا: نفتح ملفاً «قيد الدراسة» للمريض التجريبي ثم نمرّ على تبويباته.', en: 'Here we try: we open a file «Under assessment» for the demo patient, then go through its tabs.' } },
    { chap: 'd', demo: true, id: 'or-tab', ico: '👆', reveal: true, prep: function () { return closeAll(); }, sel: function () { return $('#tabBtnOrtho'); },
      act: { done: orPane, doIt: function (t) { t.click(); } },
      title: { ar: 'تبويب «التقويم»', en: 'The «Orthodontics» tab' },
      body: { ar: '<b>اضغط تبويب «التقويم».</b>', en: '<b>Tap the «Orthodontics» tab.</b>' } },
    { chap: 'd', demo: true, id: 'or-open', ico: '＋', need: orPane, onLost: { to: 'or-tab' }, sel: function () { return orIn('[onclick="orthCaseOpen(\'new\')"]') || orBody(); },
      act: { done: function () { return orCaseOn() || orCase(); }, doIt: function () { var b = orIn('[onclick="orthCaseOpen(\'new\')"]'); if (b) b.click(); } },
      title: { ar: 'افتح ملف تقويم', en: 'Open an orthodontic file' },
      body: { ar: 'لا ملفَّ لهذا المريض بعد. <b>اضغط «＋ فتح ملف تقويم».</b>', en: 'This patient has no file yet. <b>Tap «＋ Open an orthodontic file».</b>' } },
    { chap: 'd', demo: true, id: 'or-case', ico: '📋', need: orCaseOn, onLost: { to: 'or-sum' }, sel: function () { return $('#orthCaseModal .modal-body') || $('#orthCaseModal .modal-box'); },
      title: { ar: 'بيانات الملف', en: 'The file details' },
      body: { ar: '<b>حالة الملف</b>: «قيد الدراسة» لتسجيل التشخيص والخطة قبل البدء، أو «علاج فعّال» بتاريخ بدئه. ثم <b>الفك</b>، و<b>المدة المتوقعة</b> بالأشهر، و<b>الجهاز</b>: ثابت معدني أو خزفي، ذاتي الربط، لساني، متحرك، وظيفي، موسّع، أو شفاف.', en: 'The <b>file status</b>: «Under assessment» to record the diagnosis and the plan before starting, or «Active treatment» with its start date. Then the <b>arch</b>, the <b>expected duration</b> in months, and the <b>appliance</b>: fixed metal or ceramic, self-ligating, lingual, removable, functional, expander, or clear aligners.' } },
    { chap: 'd', demo: true, id: 'or-save', ico: '💾', need: function () { return orCaseOn() || orCase(); }, onLost: { to: 'or-open' }, sel: function () { return $('#orthCaseModal [onclick="orthCaseSave()"]'); },
      act: { done: function () { return orCase() && !orCaseOn(); },
        doIt: function () { var st = $('#orthCaseStatus'), d = $('#orthCaseStart'), b = $('#orthCaseModal [onclick="orthCaseSave()"]'); if (st && d && !d.value && st.value !== 'assessment') st.value = 'assessment'; if (b) b.click(); } },
      title: { ar: 'احفظ الملف', en: 'Save the file' },
      body: { ar: '<b>اضغط «حفظ الملف».</b> لا جلسة تُسجَّل ولا رصيد يتغيّر.', en: '<b>Tap «Save file».</b> No session is recorded and no balance changes.' } },
    { chap: 'd', demo: true, id: 'or-sum', ico: '🗂️', need: orCase, onLost: LOST_OR, prep: function () { return closeAll() + orGo('summary'); }, sel: function () { return orIn('.orth-box') || orBody(); },
      title: { ar: 'تبويب «الحالة»', en: 'The «Status» tab' },
      body: { ar: 'نظرةٌ واحدة على الملف: <b>بياناته</b> (الحالة، الجهاز، الفك، بدء العلاج) وبجانبها <b>الحالة باختصار</b> من التشخيص: تصنيف Angle، البروز الأفقي، التغطية العمودية، الازدحام.', en: 'The file at a glance: <b>its data</b> (status, appliance, arch, start) and beside it <b>Case at a glance</b> from the diagnosis: Angle class, overjet, overbite, crowding.' } },
    { chap: 'd', demo: true, id: 'or-fu', ico: '📅', need: orCase, onLost: LOST_OR, prep: function () { return orGo('summary'); }, sel: function () { return orIn('.orth-box.orth-span'); },
      title: { ar: 'المتابعة', en: 'Follow-up' },
      body: { ar: 'عدد الزيارات وآخرُها، و<b>الزيارة القادمة</b> من موعد المريض المحجوز، و<b>السلك الحالي</b> لكل فك — كلها تُحسب من الزيارات والمواعيد.', en: 'The number of visits and the last one, <b>the next visit</b> from the patient\'s booked appointment, and <b>the current wire</b> of each arch — all worked out from the visits and the appointments.' } },
    { chap: 'd', demo: true, id: 'or-cost', ico: '💰', need: orCase, onLost: LOST_OR, prep: function () { return orGo('summary'); }, sel: function () { return orIn('.orth-box.orth-cost'); },
      title: { ar: 'حساب التقويم', en: 'The orthodontic account' },
      body: { ar: 'يُقرأ من <b>سجل الجلسات وخطة الأقساط</b> ولا يُكتب هنا: جلسة التقويم، ورسوم الزيارات. و<b>«💰 خطة أقساط للتقويم»</b> تفتح خطة الأقساط بمبلغ العلاج.', en: 'It is read from <b>the sessions and the installment plan</b>, never typed here: the orthodontic session and the visit fees. <b>«💰 Instalment plan for the orthodontics»</b> opens the plan with the treatment amount.' } },
    { chap: 'd', demo: true, id: 'or-acts', ico: '🔄', need: orCase, onLost: LOST_OR, sel: function () { var a = $('#orthActions'); return a && shown(a) ? a : null; },
      title: { ar: 'أزرار الملف', en: 'The file buttons' },
      body: { ar: '<b>🔄 تغيير الحالة</b> ينقل الملف: قيد الدراسة ← علاج فعّال ← مرحلة التثبيت ← منتهٍ، أو متوقف بسببه. ومعه <b>✏️ بيانات الملف</b> و<b>📋 تعديل التشخيص</b> و<b>🖨 طباعة الملف</b>.', en: '<b>🔄 Change status</b> moves the file: under assessment → active treatment → retention → ended, or stopped with its reason. With it: <b>✏️ File details</b>, <b>📋 Edit diagnosis</b> and <b>🖨 Print file</b>.' } },
    { chap: 'd', demo: true, id: 'or-visit', ico: '＋', need: orCase, onLost: LOST_OR, prep: function () { return closeAll() + orGo('visits'); }, sel: function () { return orIn('[onclick="orthVisitOpen()"]') || orBody(); },
      act: { done: function () { return modalOpen('orthVisitModal'); }, doIt: function () { var b = orIn('[onclick="orthVisitOpen()"]'); if (b) b.click(); } },
      title: { ar: '«＋ زيارة جديدة»', en: '«＋ New visit»' },
      body: { ar: 'تبويب <b>«الزيارات»</b>: سطرٌ لكل زيارة تقويم. <b>اضغط «＋ زيارة جديدة»</b> — لن يُحفظ شيء.', en: 'The <b>«Visits»</b> tab: one line per orthodontic visit. <b>Tap «＋ New visit»</b> — nothing is saved.' } },
    { chap: 'd', demo: true, id: 'or-visitm', ico: '📝', need: function () { return modalOpen('orthVisitModal'); }, onLost: { to: 'or-wires' }, sel: function () { return $('#orthVisitModal .modal-body') || $('#orthVisitModal .modal-box'); },
      title: { ar: 'ما يُسجَّل في الزيارة', en: 'What a visit records' },
      body: { ar: '<b>السلك العلوي والسفلي</b> بعد الزيارة، و<b>المطاط</b>، وما تمّ فيها، ونظافة الفم وتعاون المريض، و<b>الزيارة القادمة بعد كم أسبوع</b> وما خُطّط لها.', en: '<b>The upper and lower wire</b> after the visit, the <b>elastics</b>, what was done, oral hygiene and the patient\'s cooperation, and <b>the next visit in how many weeks</b> with what is planned for it.' },
      tip: { ar: '«رسم الزيارة» اختياري: إن كتبته سُجّل جلسةً بالحساب. اضغط «التالي» وتُغلق النافذة دون حفظ.', en: 'The «visit fee» is optional: if you type one it is recorded as a session in the account. Press «Next» and the window closes without saving.' } },
    { chap: 'd', demo: true, id: 'or-wires', ico: '〰️', need: orCase, onLost: LOST_OR, prep: function () { return closeAll() + orGo('visits'); }, sel: function () { return orIn('.orth-tracks') || orBody(); },
      title: { ar: 'مسار الأسلاك', en: 'The wire sequence' },
      body: { ar: 'تسلسل الأسلاك لكل فك — NiTi ثم TMA ثم ستانلس — و<b>يُعلَّم عليه ما وصل إليه المريض تلقائياً</b> من زياراته.', en: 'The wire sequence of each arch — NiTi, then TMA, then stainless steel — and <b>where the patient has reached is marked on it by itself</b> from the visits.' } },
    { chap: 'd', demo: true, id: 'or-appl', ico: '🦷', need: orCase, onLost: LOST_OR, prep: function () { return closeAll() + orGo('appliance'); }, sel: function () { return orIn('.orth-app-scroll') || orBody(); },
      title: { ar: 'الجهاز على الأسنان', en: 'The appliance on the teeth' },
      body: { ar: 'تبويب <b>«الجهاز»</b>: ما على كل سن — <b>حاصرة · طوق · حاصرة ساقطة · بلا حاصرة</b>. من <b>✏️ تعديل الحاصرات</b> اضغط السن لتبديل حالته، ثم احفظ.', en: 'The <b>«Appliance»</b> tab: what each tooth carries — <b>bracket · band · debonded bracket · no bracket</b>. From <b>✏️ Edit brackets</b> tap a tooth to change it, then save.' } },
    { chap: 'd', demo: true, id: 'or-photos', ico: '📷', need: orCase, onLost: LOST_OR, prep: function () { return closeAll() + orGo('photos'); }, sel: function () { return orIn('.orth-box') || orBody(); },
      title: { ar: 'صور التقويم', en: 'Orthodontic photos' },
      body: { ar: 'تبويب <b>«الصور»</b>: اختر <b>المرحلة</b> (قبل العلاج · أثناءه · نهايته · التثبيت) و<b>اللقطة</b> (وجه أمامي، مع ابتسامة، جانبي، داخل الفم، إطباقي) ثم الصور.', en: 'The <b>«Photos»</b> tab: choose the <b>stage</b> (before · during · end of treatment · retention) and the <b>shot</b> (frontal face, smiling, profile, intraoral, occlusal), then the photos.' },
      tip: { ar: 'تُحفظ صوراً سريرية للمريض وتظهر أيضاً في تبويب «الملفات».', en: 'They are saved as the patient\'s clinical photos and also show in the «Files» tab.' } },
    { chap: 'd', demo: true, id: 'or-dx', ico: '🔬', need: orCase, onLost: LOST_OR, prep: function () { return closeAll() + orGo('dx'); }, sel: orBody,
      title: { ar: 'التشخيص التقويمي', en: 'The orthodontic diagnosis' },
      body: { ar: 'تبويب <b>«التشخيص»</b>: الشكوى، ثم <b>الهيكلي والوجهي</b> (الصنف الهيكلي، النمط العمودي، الوجه الجانبي)، و<b>العلاقات الإطباقية</b> (Angle، الأرحاء والأنياب)، والبروز والتغطية بالملم، والازدحام والفراغات، والعادات.', en: 'The <b>«Diagnosis»</b> tab: the complaint, then <b>skeletal and facial</b> (skeletal class, vertical pattern, profile), the <b>occlusal relations</b> (Angle, molars and canines), overjet and overbite in mm, crowding and spacing, and habits.' } },
    { chap: 'd', demo: true, id: 'or-plan', ico: '🧭', need: orCase, onLost: LOST_OR, prep: function () { return closeAll() + orGo('plan'); }, sel: orBody,
      title: { ar: 'الخطة والجراحة التقويمية', en: 'The plan and orthognathic surgery' },
      body: { ar: 'تبويب <b>«الخطة»</b>: نوع العلاج (بلا قلع، مع قلع، تمويه، تعديل نمو، جراحي)، الدعم التقويمي، الأسنان المقرَّر قلعها، الأهداف والمراحل وخطة التثبيت. وللحالات الجراحية تبويب <b>«الجراحة التقويمية»</b> بخطّتها.', en: 'The <b>«Plan»</b> tab: the treatment type (non-extraction, extraction, camouflage, growth modification, surgical), anchorage, the teeth to extract, the goals, the stages and the retention plan. Surgical cases have the <b>«Orthognathic surgery»</b> tab with its plan.' } },
    { chap: 'd', demo: true, id: 'or-ceph', ico: '📐', need: orCase, onLost: LOST_OR, prep: function () { return closeAll() + orGo('ceph'); }, sel: orBody,
      title: { ar: 'السيفالومتريك', en: 'Cephalometrics' },
      body: { ar: 'تحليل <b>Steiner · Downs · McNamara</b> على صورة المريض: تضع النقاط فتُحسب الزوايا والقياسات. الصورة تُرفع من تبويب <b>«الملفات»</b> بنوع «سيفالومترية».', en: '<b>Steiner · Downs · McNamara</b> analysis on the patient\'s image: you place the landmarks and the angles and measurements are worked out. The image is uploaded from the <b>«Files»</b> tab with the type «Cephalometric».' },
      tip: { ar: 'و<b>«✨ اقتراح النقاط»</b> يقترح مواضعها على جهازك — الصورة لا تغادره — ولا تدخل الحساب حتى تثبّتها أنت.', en: '<b>«✨ Suggest points»</b> proposes their positions on your own device — the image never leaves it — and none counts until you confirm it.' } },
    { chap: 'd', demo: true, id: 'or-end', final: true, chapEnd: true, ico: '⚓', prep: function () { return closeAll() + orGo('summary'); }, sel: function () { var t = $('#orthSubtabs'); return orCase() && t && shown(t) ? t : $('#tabBtnOrtho'); },
      title: { ar: 'ملفٌّ واحد من الدراسة إلى التثبيت', en: 'One file, from study to retention' },
      body: { ar: 'الملف يرافق المريض بمراحله كلها: <b>التشخيص والخطة</b> قبل البدء، ثم <b>زيارةٌ بسلكها</b> كل مرة، ثم التثبيت. والحساب في مكانه: جلسة التقويم وأقساطها من «الجلسات» و«المدفوعات».', en: 'The file follows the patient through every stage: <b>diagnosis and plan</b> before starting, then <b>a visit with its wire</b> each time, then retention. The account stays where it is: the orthodontic session and its installments are in «Sessions» and «Payments».' } }
  ];

  function fcBtn() { var b = $('#tabBtnFace'); return b && shown(b) ? b : null; }
  function fcVis() { return !!fcBtn(); }
  function fcHid() { return !fcVis(); }
  function fcProds() { return fcVis() && (window.FACE_TREATMENTS || []).some(function (t) { return t && t.is_active !== false; }); }
  function fcNoProds() { return fcVis() && !fcProds(); }
  function fcOn() { var p = $('#tab-face'); return !!(p && p.classList.contains('active')); }
  function fcIn(sel) { return firstShown($$('#tab-face ' + sel)); }
  var LOST_FC = { to: 'fc-more' };
  var D_FACE = [
    { chap: 'd', demo: true, id: 'fc-start', center: true, ico: '💉', prep: function () { return closeAll() + goTab('file'); },
      title: { ar: 'خريطة الوجه', en: 'The face map' },
      body: { ar: 'لحقن التجميل — <b>بوتوكس · فيلر · ميزوثيرابي · بلازما</b>: تسجّل <b>نقاط الحقن وكمياتها</b> على وجهٍ مرسوم أو على صورة المريض، وتُحفظ <b>جلسةً عادية</b> بتكلفتها ودفعاتها.', en: 'For aesthetic injections — <b>botox · filler · mesotherapy · PRP</b>: you record <b>the injection points and their amounts</b> on a drawn face or on the patient\'s photo, and it is saved as <b>an ordinary session</b> with its cost and payments.' } },
    { chap: 'd', demo: true, id: 'fc-off', center: true, ico: '⚙️', when: fcHid,
      title: { ar: 'ميزةٌ تفعّلها العيادة', en: 'A feature the clinic turns on' },
      body: { ar: 'التبويب مخفيٌّ حتى تفعّله: <b>الإعدادات ← «💉 تجميل الوجه (بوتوكس · فيلر)» ← «تفعيل تجميل الوجه»</b>. عندها يظهر تبويب <b>«خريطة الوجه»</b> ببطاقة كل مريض، وتُضاف علاجاتٌ جاهزة بسعر صفر لتسعّرها من قائمة العلاجات.', en: 'The tab stays hidden until you turn it on: <b>Settings → «💉 Facial aesthetics (botulinum toxin · filler)» → «Turn on facial aesthetics»</b>. The <b>«Face map»</b> tab then appears on every patient card, and ready-made treatments are added at zero price for you to price from the treatment list.' },
      tip: { ar: 'إطفاؤها لاحقاً يُخفي التبويب فقط — الجلسات المسجَّلة تبقى كما هي.', en: 'Turning it off later only hides the tab — recorded sessions stay as they are.' } },
    { chap: 'd', demo: true, id: 'fc-how', center: true, ico: '📍', when: fcHid,
      title: { ar: 'كيف تُسجَّل الجلسة', en: 'How a session is recorded' },
      body: { ar: 'تختار <b>المنتج</b>، ثم تضغط <b>منطقة الحقن</b> على الوجه وتكتب <b>الكمية</b> — وحدات للبوتوكس ومل للفيلر. النقاط تُجمع لكل منتج، ثم <b>«💾 حفظ الجلسة»</b> منجزةً أو مخطّطة.', en: 'You choose the <b>product</b>, then tap the <b>injection zone</b> on the face and type the <b>amount</b> — units for botox, ml for filler. The points are totalled per product, then <b>«💾 Save session»</b> as done or planned.' } },
    { chap: 'd', demo: true, id: 'fc-tab', ico: '👆', when: fcVis, reveal: true, prep: function () { return closeAll(); }, sel: fcBtn,
      act: { done: fcOn, doIt: function (t) { t.click(); } },
      title: { ar: 'تبويب «خريطة الوجه»', en: 'The «Face map» tab' },
      body: { ar: '<b>اضغط تبويب «خريطة الوجه».</b>', en: '<b>Tap the «Face map» tab.</b>' } },
    { chap: 'd', demo: true, id: 'fc-noprod', ico: '🧴', when: fcNoProds, need: fcOn, onLost: LOST_FC, sel: function () { return fcIn('.face-note') || $('#tab-face .card'); },
      title: { ar: 'علاجات التجميل أولاً', en: 'The aesthetic treatments first' },
      body: { ar: 'لا علاجات لتجميل الوجه في قائمتك بعد. أضفها من <b>قائمة العلاجات</b> بوحدتها (وحدة أو مل) وسعرها — فتظهر هنا منتجاتٍ تختار منها.', en: 'Your list has no facial aesthetic treatments yet. Add them from the <b>treatment list</b> with their unit (units or ml) and price — they then show here as products to choose from.' } },
    { chap: 'd', demo: true, id: 'fc-prod', ico: '🧴', when: fcProds, need: fcOn, onLost: LOST_FC, sel: function () { return fcIn('.face-prods'); },
      title: { ar: 'اختر المنتج', en: 'Choose the product' },
      body: { ar: 'كل علاج تجميلٍ في قائمتك <b>منتجٌ بلونه ووحدته</b>. اختر المنتج أولاً — النقاط التي تضعها بعده تُحسب له.', en: 'Each aesthetic treatment on your list is <b>a product with its colour and unit</b>. Choose the product first — the points you place after it count for it.' } },
    { chap: 'd', demo: true, id: 'fc-face', ico: '📍', when: fcProds, need: fcOn, onLost: LOST_FC, sel: function () { return fcIn('#faceCanvas'); },
      title: { ar: 'نقاط الحقن', en: 'The injection points' },
      body: { ar: '<b>اضغط المنطقة على الوجه</b> فتُضاف نقطة، واكتب كميتها. و<b>«📍 نقطة حرة»</b> لأي موضعٍ آخر، و<b>«＋ صورة»</b> لترسم على صورة المريض نفسه بدل المخطط.', en: '<b>Tap the zone on the face</b> to add a point, and type its amount. <b>«📍 Free point»</b> is for any other spot, and <b>«＋ Photo»</b> lets you draw on the patient\'s own photo instead of the diagram.' } },
    { chap: 'd', demo: true, id: 'fc-pts', ico: '🧮', when: fcProds, need: fcOn, onLost: LOST_FC, sel: function () { return fcIn('.face-side-panel'); },
      title: { ar: 'نقاط هذه الجلسة', en: 'Points of this session' },
      body: { ar: 'النقاط مجموعةً <b>لكل منتج بإجمالي كميته</b>. اضغط أي نقطة لتعدّل كميتها أو منطقتها أو تحذفها — ولا شيء يُحفظ قبل «حفظ الجلسة».', en: 'The points grouped <b>per product with its total amount</b>. Tap any point to change its amount or zone, or to delete it — nothing is saved before «Save session».' } },
    { chap: 'd', demo: true, id: 'fc-save', ico: '💾', when: fcProds, need: fcOn, onLost: LOST_FC, sel: function () { return fcIn('#faceSaveBtn') || $('#tab-face .card-head'); },
      title: { ar: '«💾 حفظ الجلسة»', en: '«💾 Save session»' },
      body: { ar: 'يحفظ النقاط <b>جلسةً بتاريخها وطبيبها</b>، منجزةً أو مخطّطة — فتدخل «الجلسات» والحساب كأي جلسة، وتبقى خريطتها هنا للعرض والطباعة.', en: 'It saves the points as <b>a session with its date and doctor</b>, done or planned — so it enters «Sessions» and the account like any session, and its map stays here to view and print.' } },
    { chap: 'd', demo: true, id: 'fc-more', center: true, ico: '🔁',
      title: { ar: 'التكرار وصور قبل / بعد', en: 'Repeat, and before / after photos' },
      body: { ar: '<b>«🔁 تكرار آخر جلسة»</b> ينسخ نقاطها مسودةً جديدة تعدّلها. ولكل جلسةٍ محفوظة صور <b>قبل</b> و<b>بعد</b> مع <b>«↔ مقارنة قبل / بعد»</b>، و<b>🖨 طباعة</b> خريطتها.', en: '<b>«🔁 Repeat the last session»</b> copies its points into a new draft you adjust. Each saved session has <b>before</b> and <b>after</b> photos with <b>«↔ Compare before / after»</b>, and <b>🖨 Print</b> for its map.' } },
    { chap: 'd', demo: true, id: 'fc-end', final: true, chapEnd: true, center: true, ico: '💉', prep: function () { return closeAll() + goTab('sessions'); },
      title: { ar: 'جلسةٌ كأي جلسة', en: 'A session like any other' },
      body: { ar: 'جلسة التجميل <b>سطرٌ في «الجلسات»</b> بتكلفته ودفعاته وتقاريره، وخريطتُها في تبويب «خريطة الوجه». لا حسابَ منفصلاً ولا ملفَّ آخر.', en: 'An aesthetic session is <b>a line in «Sessions»</b> with its cost, payments and reports, and its map lives in the «Face map» tab. No separate account and no other file.' } }
  ];

  /* ═══ الوثائق (ج6 — طلب المالك 27/12/2026): الملفات والأشعة · الوصفات · التعليمات · موافقات العلاج ═══
     الفصل يفتح التبويبات الثلاثة ونافذتَي «روشتة جديدة» و«تعليمات جديدة» ولا يحفظ شيئاً: الرفعُ غير متاح بالبطاقة التجريبية،
     والنافذتان تُغلقان بلا حفظ عند الانتقال. موافقاتُ العلاج شرحٌ (تتولّد من الخطة المعتمدة ويوقّعها المريض من بوابته). */
  function dcPane(n) { var p = document.getElementById('tab-' + n); return !!(p && p.classList.contains('active')); }
  function dcFiles() { return dcPane('files'); }
  function dcRx() { return dcPane('rx'); }
  function dcPost() { return dcPane('postop'); }
  function dcRxOn() { return modalOpen('rxModal'); }
  function dcPostOn() { return modalOpen('postOpModal'); }
  var D_DOCS = [
    { chap: 'd', demo: true, id: 'dc-start', center: true, ico: '🗂️', prep: function () { return closeAll() + goTab('file'); },
      title: { ar: 'وثائق المريض', en: 'The patient\'s documents' },
      body: { ar: 'مجموعة <b>«الوثائق»</b> في بطاقة المريض ثلاثة تبويبات: <b>الملفات</b> (الأشعة والصور والمستندات)، <b>الوصفات</b>، و<b>التعليمات</b> قبل العلاج وبعده — ومعها <b>موافقات العلاج</b> التي يوقّعها المريض.', en: 'The <b>«Documents»</b> group on the patient card has three tabs: <b>Files</b> (X-rays, photos and documents), <b>Prescriptions</b>, and <b>Instructions</b> before and after treatment — plus the <b>treatment consents</b> the patient signs.' },
      tip: { ar: 'نفتح هنا النوافذ لنراها — ولا يُحفظ شيء.', en: 'Here we open the windows to look at them — nothing is saved.' } },
    { chap: 'd', demo: true, id: 'dc-files', ico: '👆', reveal: true, prep: function () { return closeAll(); }, sel: function () { return tabBtn('files'); },
      act: { done: dcFiles, doIt: function (t) { t.click(); } },
      title: { ar: 'تبويب «الملفات»', en: 'The «Files» tab' },
      body: { ar: '<b>اضغط تبويب «الملفات».</b>', en: '<b>Tap the «Files» tab.</b>' } },
    { chap: 'd', demo: true, id: 'dc-type', ico: '🏷️', need: dcFiles, onLost: { to: 'dc-view' }, sel: function () { return $('#pfUploadCategory'); },
      title: { ar: 'النوع أولاً، ثم السن', en: 'The type first, then the tooth' },
      body: { ar: 'اختر <b>نوع الملف قبل رفعه</b>: أشعة ذروية، مجنّحة، بانوراما، سيفالومترية، صورة سريرية، مستند، أو إيصال. وبجانبه <b>السن</b> إن كان الملف يخصّ سناً بعينه — فتفلتر به لاحقاً.', en: 'Choose <b>the file type before uploading</b>: periapical, bitewing, panoramic or cephalometric X-ray, clinical photo, document, or receipt. Beside it is the <b>tooth</b>, if the file belongs to one tooth — you can filter by it later.' } },
    { chap: 'd', demo: true, id: 'dc-drop', ico: '📎', need: dcFiles, onLost: { to: 'dc-view' }, sel: function () { return $('#pfDropZone'); },
      title: { ar: 'الرفع', en: 'Uploading' },
      body: { ar: '<b>اسحب الملفات، أو الصقها، أو انقر للاختيار</b>: صور و PDF وأشعة DICOM. وتحته <b>📷 تصوير بالكاميرا</b> من الهاتف، و<b>📸 كاميرا الفم</b> لالتقاطٍ مباشر من كاميرا موصولة.', en: '<b>Drag the files, paste them, or click to choose</b>: images, PDF and DICOM X-rays. Below it: <b>📷 Take a photo</b> from the phone, and <b>📸 Intraoral camera</b> to capture straight from a connected camera.' },
      tip: { ar: 'الرفع غير متاح في البطاقة التجريبية — جرّبه على مريضٍ حقيقي.', en: 'Uploading is not available on the demo card — try it on a real patient.' } },
    { chap: 'd', demo: true, id: 'dc-view', center: true, ico: '🩻', prep: function () { return closeAll(); },
      title: { ar: 'عارض الأشعة', en: 'The X-ray viewer' },
      body: { ar: 'نقرُ أي صورةٍ يفتحها في العارض: <b>تكبير وتحريك</b>، <b>سطوع وتباين وعكس</b>، و<b>قياسٌ بالمليمتر</b> بعد معايرة، و<b>تعليقات مرسومة</b> (سهم · دائرة · نص · مسطرة) تُحفظ مع الصورة — والأصل لا يُمسّ.', en: 'Tapping any image opens it in the viewer: <b>zoom and pan</b>, <b>brightness, contrast and invert</b>, <b>measuring in millimetres</b> after calibration, and <b>drawn annotations</b> (arrow · circle · text · ruler) saved with the image — the original is never touched.' },
      tip: { ar: 'وأشعة المرضى كلهم في «أرشيف الأشعة» من القائمة الجانبية.', en: 'Every patient\'s X-rays are in «X-ray archive» in the side menu.' } },
    { chap: 'd', demo: true, id: 'dc-rx', ico: '👆', reveal: true, prep: function () { return closeAll(); }, sel: function () { return tabBtn('rx'); },
      act: { done: dcRx, doIt: function (t) { t.click(); } },
      title: { ar: 'تبويب «الوصفات»', en: 'The «Prescriptions» tab' },
      body: { ar: '<b>اضغط تبويب «الوصفات».</b>', en: '<b>Tap the «Prescriptions» tab.</b>' } },
    { chap: 'd', demo: true, id: 'dc-rxnew', ico: '💊', need: dcRx, onLost: { to: 'dc-rx' }, sel: function () { return $('#tab-rx [onclick="openRxModal()"]'); },
      act: { done: dcRxOn, doIt: function (t) { t.click(); } },
      title: { ar: '«روشتة جديدة»', en: '«New prescription»' },
      body: { ar: '<b>اضغط «روشتة جديدة»</b> — لن يُحفظ شيء.', en: '<b>Tap «New prescription»</b> — nothing is saved.' } },
    { chap: 'd', demo: true, id: 'dc-rxm', ico: '📝', need: dcRxOn, onLost: { to: 'dc-post' }, sel: function () { return $('#rxModal .modal-body') || $('#rxModal .modal-box'); },
      title: { ar: 'الدواء وجرعته', en: 'The drug and its dose' },
      body: { ar: 'لكل دواء: <b>اسمه وشكله وعياره</b>، ثم <b>الكمية كل مرة والتكرار والمدة</b>، وتعليماته (بعد الأكل مثلاً). و<b>«📁 تعبئة من قالب»</b> يملأ وصفةً تتكرّر عندك، ويمكن ربطها بموعد.', en: 'For each drug: <b>its name, form and strength</b>, then <b>the amount each time, the frequency and the duration</b>, and its instructions (after meals, say). <b>«📁 Fill from a template»</b> fills a prescription you repeat, and it can be linked to an appointment.' },
      tip: { ar: 'بعد الحفظ: <b>📋 نسخ</b> و<b>🖨️ طباعة</b> بترويسة العيادة. اضغط «التالي» وتُغلق النافذة دون حفظ.', en: 'After saving: <b>📋 Copy</b> and <b>🖨️ Print</b> with the clinic header. Press «Next» and the window closes without saving.' } },
    { chap: 'd', demo: true, id: 'dc-post', ico: '👆', reveal: true, prep: function () { return closeAll(); }, sel: function () { return tabBtn('postop'); },
      act: { done: dcPost, doIt: function (t) { t.click(); } },
      title: { ar: 'تبويب «التعليمات»', en: 'The «Instructions» tab' },
      body: { ar: '<b>اضغط تبويب «التعليمات».</b>', en: '<b>Tap the «Instructions» tab.</b>' } },
    { chap: 'd', demo: true, id: 'dc-postnew', ico: '📄', need: dcPost, onLost: { to: 'dc-post' }, sel: function () { return $('#tab-postop [onclick="openPostOpModal()"]'); },
      act: { done: dcPostOn, doIt: function (t) { t.click(); } },
      title: { ar: '«تعليمات جديدة»', en: '«New instructions»' },
      body: { ar: '<b>اضغط «تعليمات جديدة»</b> — لن يُحفظ شيء.', en: '<b>Tap «New instructions»</b> — nothing is saved.' } },
    { chap: 'd', demo: true, id: 'dc-postm', ico: '📚', need: dcPostOn, onLost: { to: 'dc-consent' }, sel: function () { return $('#postOpModal .modal-body') || $('#postOpModal .modal-box'); },
      title: { ar: 'من مكتبةٍ جاهزة أو من قوالبك', en: 'From a ready library or your own templates' },
      body: { ar: '<b>«📚 مكتبة SyDent الجاهزة»</b> فيها تعليمات أشيع العلاجات — اخترها وعدّل النص كما تشاء. و<b>«📁 قوالبي الخاصة»</b> لما تكتبه أنت. اربطها بنوع علاج، وحدّد <b>قبل العلاج أو بعده</b>.', en: '<b>«📚 SyDent ready-made library»</b> holds instructions for the most common treatments — pick one and edit the text as you like. <b>«📁 My templates»</b> are the ones you write. Link them to a treatment type, and set <b>before or after treatment</b>.' },
      tip: { ar: 'النص يُطبع أو يُرسل للمريض كما هو — راجعه قبل الحفظ. اضغط «التالي» وتُغلق النافذة دون حفظ.', en: 'The text is printed or sent to the patient as it is — review it before saving. Press «Next» and the window closes without saving.' } },
    { chap: 'd', demo: true, id: 'dc-consent', center: true, ico: '✍️', prep: function () { return closeAll(); },
      title: { ar: 'موافقات العلاج', en: 'Treatment consents' },
      body: { ar: 'علاجٌ له <b>نصُّ موافقة</b> (من قائمة العلاجات) يدخل الخطة <b>مخطّطاً</b> ⇒ تتولّد للمريض موافقة يوقّعها <b>من بوابته</b> — على جهاز العيادة الآن، أو برابطٍ يُرسل إليه. الموقَّعة تظهر في بيانات المريض بسطر <b>«موافقات العلاج»</b> للعرض والطباعة.', en: 'A treatment that has a <b>consent text</b> (from the treatment list) enters the plan as <b>planned</b> ⇒ a consent is created for the patient to sign <b>from the patient portal</b> — on the clinic device now, or through a link sent to them. Once signed it shows in the patient details, in the <b>«Treatment consents»</b> row, to view and print.' },
      tip: { ar: 'الموافقة تُوقَّع قبل التنفيذ: المخطّط وحده يولّدها.', en: 'A consent is signed before the work: only a planned treatment creates one.' } },
    { chap: 'd', demo: true, id: 'dc-end', final: true, chapEnd: true, reveal: true, ico: '🗂️', prep: function () { return closeAll() + goTab('files'); }, sel: function () { return $('.pp-tabgroup[aria-label="الوثائق"]'); },
      title: { ar: 'كل ورقةٍ في مكانها', en: 'Every paper in its place' },
      body: { ar: 'الأشعة والصور في <b>«الملفات»</b>، والأدوية في <b>«الوصفات»</b>، وما يُقال للمريض في <b>«التعليمات»</b> — وكلها تبقى في ملف المريض، تُطبع له أو تُنسخ متى احتجت.', en: 'X-rays and photos in <b>«Files»</b>, drugs in <b>«Prescriptions»</b>, and what the patient is told in <b>«Instructions»</b> — all kept in the patient file, to print or copy whenever you need.' } }
  ];

  /* عناوينُ مجموعات قائمة الفصول (28/12/2026): القائمةُ تجاوزت العشرة — كلُّ فصلٍ يحمل مجموعتَه (g) والعنوانُ يُكتب عند تبدّلها */
  var CH_GROUPS = { basic: { ar: 'الأساسيات', en: 'Basics' }, dx: { ar: 'التشخيص والخطة', en: 'Diagnosis and the plan' }, pros: { ar: 'المخبر والتعويضات', en: 'Lab and prosthetics' }, spec: { ar: 'التقويم والتجميل', en: 'Orthodontics and aesthetics' }, docs: { ar: 'الوثائق', en: 'Documents' }, acct: { ar: 'الحساب والمواعيد', en: 'Account and appointments' }, file: { ar: 'الملف والسجل', en: 'The file and its history' } };
  var CHAPTERS = [
    { k: 'd-sess', ico: '🗂️', t: { ar: 'الجلسة: الأساس', en: 'Session basics' }, s: { ar: 'جلسة جديدة · منجز أم مخطّط · المتابعة · الطبيب والتكلفة والملاحظات · تعديل الجلسة', en: 'New session · done or planned · follow-ups · dentist, cost and notes · editing a session' }, g: 'basic' },
    { k: 'd-fill', ico: '🦷', t: { ar: 'الحشوة والأسطح', en: 'Fillings and surfaces' }, s: { ar: 'نقر السطح في المخطط · حشوةٌ على عدة أسطح بسطرٍ واحد', en: 'Tapping a surface · one filling over several surfaces in one line' }, g: 'basic' },
    { k: 'd-endo', ico: '🌱', t: { ar: 'المعالجة اللبية والجذور', en: 'Root canals and roots' }, s: { ar: 'نقر الجذر · جذرٌ أو أكثر أو كل الجذور · الزيارات المتعدّدة · أطوال الأقنية', en: 'Tapping a root · one, several or all roots · multiple visits · canal lengths' }, g: 'basic' },
    { k: 'd-fu', ico: '🔁', t: { ar: 'جلسات المتابعة', en: 'Follow-up sessions' }, s: { ar: '＋ متابعة · زيارة تمّت وخطوتها · الزيارة التالية · الربط بالموعد · المتابعات تحت علاجها · اكتمل أو توقّف', en: '＋ Follow-up · a visit done and its step · the next visit · linking the appointment · follow-ups under their treatment · complete or stopped' }, g: 'basic' },
    { k: 'd-dx', init: function () { DX_T = freeTooth(DX_POOL); }, ico: '🔬', t: { ar: 'التشخيص ← العلاج', en: 'Diagnosis → treatment' }, s: { ar: 'صفّ التشخيص · العلاج المقترح أو علاجٌ آخر · مخطط أو منجز · الربط بموعد', en: 'The diagnosis row · a suggested or another treatment · planned or done · linking an appointment' }, g: 'dx' },
    { k: 'd-dxroot', init: function () { DR_T = freeTooth(DR_POOL); }, ico: '📍', t: { ar: 'تشخيص اللب والجذور', en: 'Pulpal and root diagnoses' }, s: { ar: 'اللبّي على الجذر · الخراج على جذرٍ أو أكثر · ملخّص السن · علاجٌ واحد للتشخيصين', en: 'Pulpal on the root · abscess on one or more roots · tooth summary · one treatment for both diagnoses' }, g: 'dx' },
    { k: 'd-cond', init: function () { DC_T = freeTooth(DC_POOL); EX_T = freeTooth(EX_POOL); }, ico: '🩺', t: { ar: 'الحالات السريرية والفحص الأولي', en: 'Clinical findings and the initial exam' }, s: { ar: 'توثيقٌ بلا تكلفة · أين تُسجَّل كل حالة · الفحص الأولي · التحديد المتعدد', en: 'Recorded with no cost · where each finding goes · initial exam · multi-select' }, g: 'dx' },
    { k: 'd-plan', init: function () { PL_T = freeTooth(PL_POOL); plSavedAt = 0; }, ico: '🧭', t: { ar: 'خطة العلاج والبدائل', en: 'The plan and its alternatives' }, s: { ar: 'بديلان على سنٍّ واحد · أ / ب تلقائياً · الموصى به · الاعتماد · المرفوض · زيارات الخطة', en: 'Two alternatives on one tooth · A / B by themselves · recommended · adopting · declined · plan visits' }, g: 'dx' },
    { k: 'd-perio', ico: '🦷', t: { ar: 'فحص اللثة', en: 'The perio exam' }, s: { ar: 'فحص جديد · العمق والنزف والانحسار · الألوان و CAL · ملخّص الفحص · المقارنة بالسابق · الحفظ', en: 'A new exam · depth, bleeding and recession · colours and CAL · the exam summary · comparing with the previous · saving' }, g: 'dx' },
    { k: 'd-lab', ico: '🧪', t: { ar: 'الإرسال إلى المخبر', en: 'Sending to the lab' }, s: { ar: 'من السن إلى طلبٍ مربوط بموعد التركيب', en: 'From the tooth to an order linked to the fitting appointment' }, g: 'pros' },
    { k: 'd-fixed', init: function () { fxWas = { fresh: fxFresh() }; }, ico: '🌉', t: { ar: 'الجسر والتعويضات الثابتة', en: 'Bridges and fixed prosthetics' }, s: { ar: 'الجسر من مكان الفراغ · الدعامات · سطرٌ وطلبُ مخبرٍ واحد · إعادة الإلصاق · الفينير و Inlay / Onlay', en: 'A bridge from the gap · abutments · one line and one lab order · re-cementation · veneers and Inlay / Onlay' }, g: 'pros' },
    { k: 'd-impl', init: function () { imWas = { fresh: imFresh() }; }, ico: '🔩', t: { ar: 'الزرع', en: 'Implants' }, s: { ar: 'زرعةٌ على موقع السن المفقود · تبويب «الزرع» · المرحلة والمحطّات · خدمات الموقع · سجل الزرعة', en: 'An implant on the missing tooth\'s site · the «Implants» tab · stage and milestones · site services · the implant record' }, g: 'pros' },
    { k: 'd-dent', init: function () { dnWas = { fresh: dnFresh(), tx: dnHasTx() }; }, ico: '🧩', t: { ar: 'الدرد والأجهزة المتحركة', en: 'Missing teeth and dentures' }, s: { ar: 'درد كامل أو جزئي · الجهاز على ما يعوّضه · الضمّات · مراحل المخبر · خدمات الجهاز', en: 'Complete or partial edentulism · the denture on what it replaces · clasps · lab stages · denture services' }, g: 'pros' },
    { k: 'd-ortho', ico: '⚓', t: { ar: 'ملف التقويم', en: 'The orthodontic file' }, s: { ar: 'فتح الملف · الحالة والمتابعة · الزيارات ومسار الأسلاك · الجهاز · الصور · التشخيص والخطة · السيفالومتريك', en: 'Opening the file · case and follow-up · visits and the wire sequence · appliance · photos · diagnosis and plan · cephalometrics' }, g: 'spec' },
    { k: 'd-face', ico: '💉', t: { ar: 'خريطة الوجه', en: 'The face map' }, s: { ar: 'بوتوكس وفيلر · التفعيل · المنتج ونقاط الحقن وكمياتها · حفظ الجلسة · التكرار وصور قبل / بعد', en: 'Botox and filler · turning it on · product, injection points and amounts · saving the session · repeat and before / after photos' }, g: 'spec' },
    { k: 'd-docs', ico: '🗂️', t: { ar: 'الوثائق', en: 'Documents' }, s: { ar: 'الملفات والأشعة وعارضها · روشتة بدوائها وجرعته · تعليمات من مكتبةٍ جاهزة · موافقات العلاج', en: 'Files, X-rays and the viewer · a prescription with its drug and dose · instructions from a ready library · treatment consents' }, g: 'docs' },
    { k: 'd-pay', ico: '💳', t: { ar: 'الدفعات والحساب', en: 'Payments and the account' }, s: { ar: 'الرصيد · تسجيل دفعة · ذمة سابقة · الخصم ومَن يتحمّله · الإعدام والاسترداد · الأقساط', en: 'Balance · recording a payment · earlier balance · a discount and who bears it · write-off and refund · installments' }, g: 'acct' },
    { k: 'd-appt', ico: '📅', t: { ar: 'المواعيد', en: 'Appointments' }, s: { ar: 'موعد جديد أو مخطّط · ربط العلاجات المخطّطة · تبويب «المواعيد»: القادم والتذكير · ما حضره وما فاته · يوم الموعد · الربط مع المخبر', en: 'New or planned appointment · linking planned treatments · the «Appointments» tab: next one and reminder · attended and missed · the appointment day · the lab link' }, g: 'acct' },
    { k: 'd-card', ico: '🗃️', t: { ar: 'الملف والسجل', en: 'The file and its history' }, s: { ar: 'أعلام المريض · العائلة · دائمة ومختلطة ولبنية · السن الزائد · جلسة بلا سن وعلاج جماعي · التعديلات · كل الأحداث', en: 'Patient flags · the family · permanent, mixed and primary · a supernumerary tooth · a session with no tooth and group treatment · changes · all events' }, g: 'file' }
  ];

  var TOURS = { dashboard: DASH, patient: PATIENT, labs: LABS, inventory: INVENTORY,
    'd-sess': D_SESS, 'd-fill': D_FILL, 'd-endo': D_ENDO, 'd-fu': D_FU, 'd-dx': D_DX, 'd-dxroot': D_DXR, 'd-cond': D_COND, 'd-plan': D_PLAN, 'd-perio': D_PERIO, 'd-lab': D_LAB, 'd-fixed': D_FIXED, 'd-impl': D_IMPL, 'd-dent': D_DENT, 'd-ortho': D_ORTHO, 'd-face': D_FACE, 'd-docs': D_DOCS, 'd-pay': D_PAY, 'd-appt': D_APPT, 'd-card': D_CARD };

  /* ═══════════════ الحالة ═══════════════ */
  function load(p) { try { return JSON.parse(localStorage.getItem(KEY + p) || 'null') || {}; } catch (e) { return {}; } }
  function save(p, s) { try { localStorage.setItem(KEY + p, JSON.stringify(s)); } catch (e) {} }

  /* ═══════════════ الواجهة ═══════════════ */
  var css = '' +
    '.sd-tour-btn{margin-inline-start:6px}' +
    '.sd-tour-btn .sdt-n{font-size:10.5px;background:var(--green);color:var(--on-accent);border-radius:999px;padding:0 6px;margin-inline-start:4px}' +
    '.sdt-blk{position:fixed;z-index:100500;background:transparent}' +
    '.sdt-scrim{position:fixed;inset:0;z-index:100501;background:rgba(9,18,31,.55);pointer-events:none;opacity:0;transition:opacity .25s}' +
    '.sdt-scrim.on{opacity:1}' +
    '.sdt-spot{position:fixed;z-index:100502;pointer-events:none;border-radius:12px;box-shadow:0 0 0 3px var(--green),0 0 0 9999px rgba(9,18,31,.55);opacity:0;' +
      'transition:top .35s cubic-bezier(.2,.8,.2,1),left .35s cubic-bezier(.2,.8,.2,1),width .35s cubic-bezier(.2,.8,.2,1),height .35s cubic-bezier(.2,.8,.2,1),opacity .2s}' +
    '.sdt-spot.on{opacity:1}' +
    '.sdt-spot.act::after{content:"";position:absolute;inset:-3px;border-radius:14px;animation:sdtPulse 1.6s ease-out infinite}' +
    '@keyframes sdtPulse{0%{box-shadow:0 0 0 0 rgba(var(--green-rgb),.6)}100%{box-shadow:0 0 0 14px rgba(var(--green-rgb),0)}}' +
    '.sdt-card{position:fixed;z-index:100503;width:330px;max-width:calc(100vw - 24px);max-height:calc(100vh - 24px);overflow-y:auto;background:var(--bg2);color:var(--text);border:1px solid var(--border);border-radius:16px;' +
      'box-shadow:var(--shadow-modal);padding:16px 16px 12px;outline:none;font-family:inherit;opacity:0;transform:scale(.97);transition:top .35s cubic-bezier(.2,.8,.2,1),left .35s cubic-bezier(.2,.8,.2,1),opacity .2s,transform .2s}' +
    '.sdt-card.on{opacity:1;transform:none}' +
    '.sdt-card:focus,.sdt-card:focus-visible{outline:none!important;box-shadow:var(--shadow-modal)!important}' +
    '.sdt-card.center{width:390px}' +
    '.sdt-arrow{position:absolute;width:14px;height:14px;background:var(--bg2);border:1px solid var(--border);transform:rotate(45deg)}' +
    '.sdt-arrow[hidden]{display:none}' +
    '.sdt-arrow[data-side="L"]{right:-8px;border-left:0;border-bottom:0}' +
    '.sdt-arrow[data-side="R"]{left:-8px;border-right:0;border-top:0}' +
    '.sdt-arrow[data-side="B"]{top:-8px;border-bottom:0;border-right:0}' +
    '.sdt-arrow[data-side="T"]{bottom:-8px;border-top:0;border-left:0}' +
    '.sdt-head{display:flex;align-items:flex-start;gap:10px}' +
    '.sdt-ico{width:38px;height:38px;border-radius:11px;background:rgba(var(--green-rgb),.12);color:var(--green);display:flex;align-items:center;justify-content:center;flex-shrink:0;font-size:19px}' +
    '.sdt-tt{flex:1;min-width:0}' +
    '.sdt-chap{font-size:11px;font-weight:700;color:var(--green);margin-bottom:1px}' +
    '.sdt-ttl{font-size:16px;font-weight:800;margin:2px 0 0;line-height:1.5;color:var(--text)}' +
    '.sdt-x{width:30px;height:30px;border-radius:8px;border:0;background:transparent;color:var(--text2);cursor:pointer;font-size:19px;line-height:1;flex-shrink:0;font-family:inherit}' +
    '.sdt-x:hover{background:var(--bg3);color:var(--text)}' +
    '.sdt-body{font-size:13.5px;line-height:1.85;color:var(--text2);margin:8px 0 4px}' +
    '.sdt-body b,.sdt-tip b{color:var(--text)}' +
    '.sdt-tip{font-size:12px;line-height:1.7;margin:8px 0 0;padding:7px 10px;border-radius:10px;background:var(--bg4);border:1px solid var(--border);color:var(--text2)}' +
    '.sdt-tip[hidden],.sdt-chap[hidden],.sdt-wait[hidden],.sdt-b[hidden]{display:none}' +
    '.sdt-wait{font-size:12px;font-weight:700;color:var(--green);margin-top:8px;display:flex;align-items:center;gap:6px}' +
    '.sdt-wait::before{content:"";width:8px;height:8px;border-radius:50%;background:var(--green);animation:sdtBlink 1s ease-in-out infinite}' +
    '@keyframes sdtBlink{50%{opacity:.25}}' +
    '.sdt-prog{display:flex;align-items:center;gap:10px;margin:12px 0 10px}' +
    '.sdt-bar{flex:1;height:5px;border-radius:999px;background:var(--bg3);overflow:hidden}' +
    '.sdt-bar i{display:block;height:100%;background:var(--green);border-radius:999px;transition:width .35s}' +
    '.sdt-count{font-size:11.5px;color:var(--text3);font-weight:700;white-space:nowrap}' +
    '.sdt-foot{display:flex;align-items:center;gap:8px;flex-wrap:wrap}' +
    '.sdt-foot .sdt-sp{flex:1}' +
    '.sdt-b{height:36px;padding:0 14px;border-radius:10px;font-size:13px;font-weight:700;cursor:pointer;border:1px solid var(--border2);background:var(--bg2);color:var(--text);white-space:nowrap;font-family:inherit}' +
    '.sdt-b:hover{background:var(--bg3)}' +
    '.sdt-b:active{transform:scale(.97)}' +
    '.sdt-b:focus-visible,.sdt-x:focus-visible{outline:2px solid var(--green);outline-offset:2px}' +
    '.sdt-next{background:var(--green);border-color:var(--green);color:var(--on-accent);min-width:92px}' +
    '.sdt-next:hover{background:var(--green2)}' +
    '.sdt-ghost{border-color:transparent;background:transparent;color:var(--text2);padding:0 8px}' +
    '.sdt-ghost:hover{color:var(--text);background:var(--bg3)}' +
    '.sdt-keys{font-size:11px;color:var(--text3);margin-top:8px;text-align:center}' +
    '.sdt-keys kbd{font-family:inherit;border:1px solid var(--border2);border-bottom-width:2px;border-radius:5px;padding:0 5px;background:var(--bg4);font-size:10.5px}' +
    '.sdt-toast{position:fixed;z-index:100504;left:50%;bottom:22px;transform:translate(-50%,20px);opacity:0;pointer-events:none;background:var(--text);color:var(--bg2);padding:10px 16px;border-radius:12px;font-size:13px;font-weight:700;transition:.25s;box-shadow:var(--shadow-modal);max-width:calc(100vw - 32px);text-align:center;font-family:inherit}' +
    '.sdt-toast.on{opacity:1;transform:translate(-50%,0)}' +
    'body.sdt-on .sb-nav{padding-bottom:45vh}' +
    'body.sdt-on #sbMainContent{padding-bottom:55vh}' +
    '@media (max-width:820px){' +
      '.sdt-card.sheet{left:10px!important;right:10px;width:auto!important;max-width:none;top:auto!important;bottom:calc(10px + env(safe-area-inset-bottom));border-radius:18px;max-height:46vh}' +
      '.sdt-card.sheet.top{top:calc(10px + env(safe-area-inset-top))!important;bottom:auto}' +
      '.sdt-keys{display:none}' +
      '.sdt-pick-box{max-height:calc(100vh - 16px)!important}' +
      'body.sdt-on .sb-nav{padding-bottom:60vh}' +
      'body.sdt-on #sbMainContent,body.sdt-on .modal-overlay.open .modal{padding-bottom:58vh}' +
    '}' +
    '.sd-tour-detail{margin-inline-start:6px}' +
    '.sdt-cend{display:flex;flex-wrap:wrap;gap:8px;margin-top:10px}' +
    '.sdt-cend[hidden]{display:none}' +
    '.sdt-cend .sdt-b{flex:1 1 auto}' +
    '.sdt-pick{position:fixed;inset:0;z-index:100505;background:rgba(9,18,31,.55);display:flex;align-items:center;justify-content:center;padding:12px}' +
    '.sdt-pick[hidden]{display:none}' +
    '.sdt-pick-box{width:520px;max-width:100%;max-height:calc(100vh - 24px);overflow-y:auto;background:var(--bg2);color:var(--text);border:1px solid var(--border);border-radius:16px;box-shadow:var(--shadow-modal);padding:16px 18px}' +
    '.sdt-pick-h{display:flex;align-items:center;gap:8px;margin-bottom:10px}' +
    '.sdt-pick-h h2{flex:1;margin:0;font-size:16px;font-weight:800}' +
    '.sdt-pick-note{font-size:12.5px;line-height:1.7;background:var(--purple-soft,#f5f3ff);border:1px solid var(--purple-bd,#ddd6fe);border-radius:10px;padding:9px 12px;margin-bottom:12px}' +
    '.sdt-chs{display:grid;gap:8px}' +
    '.sdt-chg{font-size:11.5px;font-weight:800;color:var(--text2);margin:6px 2px -2px;letter-spacing:.2px}' +
    '.sdt-chg:first-child{margin-top:0}' +
    '.sdt-ch{display:flex;align-items:center;gap:12px;width:100%;padding:11px 12px;border:1.5px solid var(--border);border-radius:13px;background:var(--bg2);color:var(--text);cursor:pointer;font-family:inherit;text-align:start}' +
    '.sdt-ch:hover,.sdt-ch:focus-visible{border-color:var(--green)}' +
    '.sdt-ch-i{width:38px;height:38px;flex:none;border-radius:11px;background:var(--bg3);display:grid;place-items:center;font-size:19px}' +
    '.sdt-ch-t{flex:1;min-width:0}' +
    '.sdt-ch-t b{display:block;font-size:14px}' +
    '.sdt-ch-t small{display:block;font-size:12px;color:var(--text2);line-height:1.6;margin-top:2px}' +
    '.sdt-ch-n{font-size:11.5px;color:var(--text2);white-space:nowrap}' +
    '.sdt-ch.done .sdt-ch-n{color:var(--green);font-weight:700}' +
    '.sdt-pick-f{display:flex;justify-content:center;margin-top:10px}' +
    '.sdt-pick-f[hidden]{display:none}' +
    '@media (prefers-reduced-motion:reduce){.sdt-spot,.sdt-card,.sdt-bar i{transition:none!important}.sdt-spot.act::after,.sdt-wait::before{animation:none}}' +
    '@media print{.sd-tour-btn,.sdt-card,.sdt-spot,.sdt-scrim,.sdt-blk{display:none!important}}';

  var UI = {
    next: { ar: 'التالي', en: 'Next' }, prev: { ar: 'السابق', en: 'Back' }, later: { ar: 'تأجيل', en: 'Later' }, laterFirst: { ar: 'لاحقاً', en: 'Not now' },
    start: { ar: 'ابدأ الجولة', en: 'Start the tour' }, done: { ar: 'تمّ', en: 'Done' }, doIt: { ar: 'نفّذ عنّي', en: 'Do it for me' },
    wait: { ar: 'بانتظار نقرتك…', en: 'Waiting for your tap…' }, opening: { ar: 'لحظة…', en: 'One moment…' }, of: { ar: ' من ', en: ' of ' }, close: { ar: 'إغلاق الجولة', en: 'Close the tour' },
    btn: { ar: 'جولة تعريفية', en: 'Guided tour' }, resume: { ar: 'تابع الجولة', en: 'Continue the tour' },
    snoozed: { ar: 'تأجّلت الجولة — أكملها من زر 🧭 في رأس الصفحة', en: 'Tour paused — continue it from the 🧭 button in the page header' },
    finished: { ar: 'انتهت الجولة ✓', en: 'Tour complete ✓' },
    detail: { ar: 'جولة مفصّلة', en: 'Detailed tour' },
    pickTitle: { ar: '🧭 جولة مفصّلة — اختر ما تريد تعلّمه', en: '🧭 Detailed tour — pick what to learn' },
    pickNote: { ar: 'تجري على <b>البطاقة التجريبية</b>: تجرّب كل خطوةٍ بنفسك، ولا يُحفظ شيء ولا يُمسّ أي مريضٍ حقيقي.', en: 'It runs on the <b>demo card</b>: try every step yourself; nothing is saved and no real patient is touched.' },
    steps: { ar: ' خطوات', en: ' steps' }, steps11: { ar: ' خطوة', en: ' steps' }, chDone: { ar: '✓ تمّ', en: '✓ Done' },
    nextChap: { ar: 'الفصل التالي', en: 'Next chapter' }, allChaps: { ar: 'كل الفصول', en: 'All chapters' }, backPt: { ar: 'ارجع لبطاقة المريض', en: 'Back to the patient' },
    fresh: { ar: 'نفتح بطاقةً تجريبية جديدة لتبدأ الجولة عليها…', en: 'Opening a fresh demo card to start the tour on…' },
    stuck: { ar: 'تعذّر إكمال هذه الخطوة — قد لا يكون علاجُها في قائمة علاجات عيادتك', en: 'This step could not be completed — its treatment may not be on your clinic\'s treatment list' },
    chapDone: { ar: 'انتهى الفصل ✓', en: 'Chapter complete ✓' },
    chap1: { ar: '① أقسام الملف', en: '① Sections of the file' }, chap2: { ar: '② الإرسال إلى المخبر', en: '② Sending to the lab' },
    keys: { ar: '<kbd>←</kbd> التالي · <kbd>→</kbd> السابق · <kbd>Esc</kbd> تأجيل', en: '<kbd>→</kbd> Next · <kbd>←</kbd> Back · <kbd>Esc</kbd> Later' }
  };

  var el = {}, P = null, steps = [], idx = 0, active = false, seq = 0, poll = null, lastFocus = null, busy = false, lostAt = 0, shownAt = 0, loops = {};

  function mk(tag, cls) { var n = document.createElement(tag); if (cls) n.className = cls; return n; }
  function q(s) { return el.card.querySelector(s); }
  function build() {
    if (el.card) return;
    var st = mk('style'); st.id = 'sdtStyle'; st.textContent = css; document.head.appendChild(st);
    el.blk = [0, 1, 2, 3].map(function () { var b = mk('div', 'sdt-blk'); b.addEventListener('click', function () { el.card.focus(); }); return b; });
    el.scrim = mk('div', 'sdt-scrim'); el.spot = mk('div', 'sdt-spot'); el.card = mk('div', 'sdt-card');
    el.card.setAttribute('role', 'dialog'); el.card.setAttribute('aria-modal', 'true'); el.card.setAttribute('aria-labelledby', 'sdtTtl');
    el.card.tabIndex = -1; el.card.dir = EN ? 'ltr' : 'rtl';
    el.card.innerHTML = '<div class="sdt-arrow"></div><div class="sdt-head"><div class="sdt-ico"></div><div class="sdt-tt"><div class="sdt-chap"></div><h2 class="sdt-ttl" id="sdtTtl"></h2></div>' +
      '<button type="button" class="sdt-x">×</button></div><div class="sdt-body" aria-live="polite"></div><div class="sdt-tip"></div><div class="sdt-wait"></div>' +
      '<div class="sdt-prog"><div class="sdt-bar"><i></i></div><span class="sdt-count"></span></div>' +
      '<div class="sdt-foot"><button type="button" class="sdt-b sdt-ghost sdt-later"></button><span class="sdt-sp"></span><button type="button" class="sdt-b sdt-prev"></button>' +
      '<button type="button" class="sdt-b sdt-cta" hidden></button><button type="button" class="sdt-b sdt-next"></button></div>' +
      '<div class="sdt-cend" hidden><button type="button" class="sdt-b sdt-next sdt-nchap"></button><button type="button" class="sdt-b sdt-ghost sdt-all"></button><button type="button" class="sdt-b sdt-ghost sdt-back"></button></div><div class="sdt-keys"></div>';
    el.toast = mk('div', 'sdt-toast'); el.toast.setAttribute('role', 'status'); el.toast.dir = EN ? 'ltr' : 'rtl';
    el.blk.forEach(function (b) { document.body.appendChild(b); });
    [el.scrim, el.spot, el.card, el.toast].forEach(function (n) { document.body.appendChild(n); });
    q('.sdt-x').setAttribute('aria-label', T(UI.close)); q('.sdt-x').title = T(UI.close) + ' (Esc)';
    q('.sdt-keys').innerHTML = T(UI.keys);
    q('.sdt-next').addEventListener('click', onNext);
    q('.sdt-prev').addEventListener('click', prev);
    q('.sdt-later').addEventListener('click', later);
    q('.sdt-x').addEventListener('click', later);
    q('.sdt-cta').addEventListener('click', function () { var s = steps[idx]; if (s && s.cta) { finish(true); location.href = s.cta.href; } });
    q('.sdt-nchap').textContent = T(UI.nextChap) + (EN ? ' →' : ' ←'); q('.sdt-all').textContent = T(UI.allChaps); q('.sdt-back').textContent = T(UI.backPt);
    q('.sdt-nchap').addEventListener('click', function () { var n = chapAfter(P); finish(true); if (n) start(n.k, 0); });
    q('.sdt-all').addEventListener('click', function () { finish(true); openPicker(); });
    q('.sdt-back').addEventListener('click', function () { finish(true); goBack(); });
    /* اختيار الفصل */
    el.pick = mk('div', 'sdt-pick'); el.pick.hidden = true; el.pick.dir = EN ? 'ltr' : 'rtl';
    el.pick.setAttribute('role', 'dialog'); el.pick.setAttribute('aria-modal', 'true'); el.pick.setAttribute('aria-labelledby', 'sdtPickTtl');
    el.pick.innerHTML = '<div class="sdt-pick-box"><div class="sdt-pick-h"><h2 id="sdtPickTtl"></h2><button type="button" class="sdt-x sdt-pick-x">×</button></div><div class="sdt-pick-note"></div><div class="sdt-chs"></div><div class="sdt-pick-f"><button type="button" class="sdt-b sdt-ghost sdt-pick-back"></button></div></div>';
    document.body.appendChild(el.pick);
    el.pick.querySelector('#sdtPickTtl').textContent = T(UI.pickTitle);
    el.pick.querySelector('.sdt-pick-note').innerHTML = T(UI.pickNote);
    el.pick.querySelector('.sdt-pick-x').setAttribute('aria-label', T(UI.close));
    el.pick.querySelector('.sdt-pick-x').addEventListener('click', closePicker);
    el.pick.querySelector('.sdt-pick-back').textContent = T(UI.backPt);
    el.pick.querySelector('.sdt-pick-back').addEventListener('click', function () { closePicker(); goBack(); });
    el.pick.addEventListener('click', function (e) {
      if (e.target === el.pick) { closePicker(); return; }
      var b = e.target.closest && e.target.closest('.sdt-ch'); if (!b) return;
      var ck = b.getAttribute('data-k'); closePicker(); if (!needFresh(ck)) start(ck, 0);
    });
    el.pick.addEventListener('keydown', function (e) { if (e.key === 'Escape') { e.preventDefault(); closePicker(); } });
    hideAll();
  }
  function hideAll() { el.blk.concat([el.scrim, el.spot, el.card]).forEach(function (n) { n.hidden = true; }); }
  function chapOf(k) { for (var i = 0; i < CHAPTERS.length; i++) if (CHAPTERS[i].k === k) return i; return -1; }
  function chapAfter(k) { var i = chapOf(k); return i > -1 ? CHAPTERS[i + 1] || null : null; }
  function fromId() { var m = /[?&]from=([\w-]{1,64})(&|$)/.exec(location.search); return m ? m[1] : ''; }
  function goBack() { var f = fromId(); location.href = f ? 'patient-profile.html?id=' + f : 'patients.html'; }
  /* بلاغ المالك 28/12/2026 («بالضغطة الخامسة بيرجع يعيد من الأول»): البطاقة التجريبية تحفظ بالذاكرة ما جُرّب عليها قبل الجولة
     (قلع، زرعات…) فيغيب ما يبني عليه الفصل — سنُّ الفصل مزروعة ⇒ لا «ترميمي» في نافذتها. فصلٌ يُختار من القائمة (وجولةُ الملف من
     زرّها) على بطاقةٍ كُتب عليها شيء ⇒ تُفتح بطاقةٌ تجريبية جديدة ويبدأ عليها وحده. «الفصل التالي» يكمل على البطاقة نفسها. */
  function needFresh(k) {
    if (!isDemo() || window.__demoTouched !== true) return false;
    toast(T(UI.fresh)); var f = fromId();
    location.href = 'patient-profile.html?id=demo&tour=' + (chapOf(k) > -1 ? 'detail&ch=' + k : 'file') + (f ? '&from=' + f : '');
    return true;
  }
  /* وصولٌ من needFresh: يُنتظر المخطط وبياناتُ البطاقة ثم يبدأ — والعنوان يُنظَّف فلا يعيد تحديثُ الصفحة بدءَ الفصل */
  function startFresh(k, at) {
    build(); toast(T(UI.fresh)); var f = fromId(), tr = 0;
    try { history.replaceState(history.state, '', 'patient-profile.html?id=demo' + (chapOf(k) > -1 ? '&tour=detail' : '') + (f ? '&from=' + f : '')); } catch (e) {}
    (function w() {
      if (active) return;
      var ready = $('#jawWrap') && shown($('#jawWrap')) && !!tm(26).CROWN_FULL && (window.sessions || []).length > 2 && document.readyState === 'complete';
      if (!ready && tr++ < 60) { setTimeout(w, 300); return; }
      setTimeout(function () { if (!active) start(k, at || 0); }, 500);
    })();
  }
  function openPicker() {
    build();
    if (!isDemo()) { var id = (/[?&]id=([\w-]{1,64})(&|$)/.exec(location.search) || [])[1] || ''; location.href = 'patient-profile.html?id=demo&tour=detail' + (id ? '&from=' + id : ''); return; }
    el.pick.querySelector('.sdt-chs').innerHTML = CHAPTERS.map(function (c, i) {
      var d = load(c.k).done, n = TOURS[c.k].filter(eligible).filter(function (x) { return !x.when || x.when(); }).length;
      var gh = (c.g && CH_GROUPS[c.g] && (i === 0 || CHAPTERS[i - 1].g !== c.g)) ? '<div class="sdt-chg">' + T(CH_GROUPS[c.g]) + '</div>' : '';
      return gh + '<button type="button" class="sdt-ch' + (d ? ' done' : '') + '" data-k="' + c.k + '"><span class="sdt-ch-i">' + c.ico + '</span><span class="sdt-ch-t"><b>' + (i + 1) + '. ' + T(c.t) + '</b><small>' + T(c.s) + '</small></span><span class="sdt-ch-n">' + (d ? T(UI.chDone) : n + T(n > 10 ? UI.steps11 : UI.steps)) + '</span></button>';
    }).join('');   /* نصوصٌ ثابتة من هذا الملف — لا مدخلات مستخدم */
    el.pick.querySelector('.sdt-pick-f').hidden = !fromId();
    el.pick.hidden = false;
    try { el.pick.querySelector('.sdt-ch').focus(); } catch (e) {}
  }
  function closePicker() { if (el.pick) el.pick.hidden = true; }

  function eligible(s) {
    if (s.demo === true && !isDemo()) return false;
    if (s.demo === false && isDemo()) return false;
    return true;
  }
  function toast(m) { if (!el.toast) build(); el.toast.textContent = m; el.toast.classList.add('on'); clearTimeout(el.tt); el.tt = setTimeout(function () { el.toast.classList.remove('on'); }, 3000); }

  function start(p, at) {
    if (!TOURS[p]) return;
    build(); closePicker(); pendUntil = 0; if (chapOf(p) > -1) { closeAll(); var ci0 = CHAPTERS[chapOf(p)]; if (ci0.init) { try { ci0.init(); } catch (e) {} } } P = p; steps = TOURS[p].filter(eligible).filter(function (s) {
      if (s.when && !s.when()) return false;   /* شرطٌ يُعرف قبل البدء (مثلاً: لا أطباء مسجّلون ⇒ لا خطوة «الطبيب المعالج») */
      /* ما لا وجود له لهذا المستخدم الآن (قسمٌ محجوب، لا مخابر بعد…) لا يُعدّ — إلا خطوات الفصل التفاعلي التي تظهر عناصرها أثناءه */
      if (!s.sel || s.act || s.need || s.final || s.id === 'lab-tab' || s.chap === 2) return true;
      var x = s.sel(); return !!(x && x.isConnected);
    });
    idx = Math.max(0, Math.min(at || 0, steps.length - 1));
    active = true; loops = {}; lastFocus = document.activeElement;
    document.body.classList.add('sdt-on');
    el.blk.concat([el.scrim, el.spot, el.card]).forEach(function (n) { n.hidden = false; });
    document.addEventListener('keydown', onKey, true);
    document.addEventListener('click', onDocClick, true);
    window.addEventListener('resize', reflow); window.addEventListener('scroll', reflow, true);
    poll = setInterval(tick, 300);
    show(1);
  }
  function stop() {
    active = false; busy = false; seq++; clearInterval(poll); poll = null;
    document.body.classList.remove('sdt-on');
    el.card.classList.remove('on'); el.spot.classList.remove('on'); el.scrim.classList.remove('on');
    setTimeout(function () { if (!active) hideAll(); }, 220);
    document.removeEventListener('keydown', onKey, true);
    document.removeEventListener('click', onDocClick, true);
    window.removeEventListener('resize', reflow); window.removeEventListener('scroll', reflow, true);
    if (isMobile()) drawer(false);
    if (lastFocus && lastFocus.focus) { try { lastFocus.focus({ preventScroll: true }); } catch (e) {} }
    syncBtn();
  }
  function later() {
    if (chapOf(P) > -1) { stop(); closeAll(); openPicker(); return; }   /* إغلاق الفصل يعيد إلى قائمة الفصول — والفصل يُعاد من أوله: خطواته التفاعلية تحتاج شاشتها */
    save(P, { snoozed: true, at: idx }); stop(); toast(T(UI.snoozed));
  }
  function finish(silent) { save(P, { done: true }); stop(); if (!silent) toast(T(chapOf(P) > -1 ? UI.chapDone : UI.finished)); }
  function onNext() {
    if (busy) return;   /* نقرٌ أثناء الانتقال (جهازٌ بطيء أو نقرٌ مزدوج) لا يُحسب مرتين */
    if (Date.now() - shownAt < 350) return;   /* خطوةٌ ظهرت للتوّ (قفزةٌ تلقائية بعد فتح نافذة): نقرةٌ قُصد بها ما قبلها لا تتخطّاها */
    var s = steps[idx];
    if (s && s.act && !s.act.done()) { if (pending() && !(s.need && s.need())) return;   /* نقرةٌ سابقة ما زالت تفتح نافذتها: لا تُكرَّر (نافذتان بوضعين مختلفين) — أمّا إن بقيت الشاشة (حفظٌ رُفض) فالتنفيذ متاح */
      var t = s.sel(); if (t && s.act.doIt) { try { s.act.doIt(t); } catch (e) {} } return; }
    next();
  }
  function next() { if (idx >= steps.length - 1) return finish(); idx++; save(P, { at: idx }); show(1); }
  function prev() {
    if (busy) return;
    var j = idx - 1;
    /* لا رجوعَ إلى خطوة تنفيذٍ تمّت ولا إلى شاشةٍ أُغلقت — نعود لآخر شرحٍ صالح قبلها */
    while (j > 0 && (steps[j].act || (steps[j].need && !steps[j].need()))) j--;
    if (j >= 0 && j !== idx) { idx = j; save(P, { at: idx }); show(-1); }
  }
  function jumpTo(id) { pendUntil = 0; for (var i = 0; i < steps.length; i++) if (steps[i].id === id) { idx = i; save(P, { at: idx }); show(1); return true; } return false; }
  function onKey(e) {
    if (!active) return;
    var fwd = EN ? 'ArrowRight' : 'ArrowLeft', back = EN ? 'ArrowLeft' : 'ArrowRight';
    var inCard = el.card.contains(document.activeElement);
    if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); later(); }
    else if (inCard && (e.key === fwd || (e.key === 'Enter' && document.activeElement === el.card))) { e.preventDefault(); onNext(); }
    else if (inCard && e.key === back) { e.preventDefault(); prev(); }
  }

  /* ── القائمة الجانبية على الموبايل ── */
  function drawer(open) {
    var sb = document.getElementById('sbSidebar'); if (!sb) return 0;
    var isOpen = sb.classList.contains('open');
    if (open && !isOpen && window._sbBtn) { window._sbBtn.click(); return 320; }
    if (!open && isOpen) { var ov = document.getElementById('sbOverlay'); if (ov) ov.click(); return 300; }
    return 0;
  }

  function show(dir) {
    var my = ++seq, s = steps[idx];
    busy = true; lostAt = 0;
    if (!s) return finish();
    if (dir >= 0 && s.ahead && s.ahead.when() && jumpTo(s.ahead.to)) return;
    if (s.need && !s.need()) {   /* الشاشة التي تحتاجها الخطوة أُغلقت (مثلاً أُغلقت نافذة الطلب) */
      if (!pending() && s.onLost) {
        /* الشاشة لم تأتِ أصلاً والرجوعُ إلى الوراء للمرة الثانية من الخطوة نفسها ⇒ حلقة: يتوقّف الفصل ويقول ذلك بدل أن يدور */
        var bk = steps.map(function (x) { return x.id; }).indexOf(s.onLost.to);
        if (dir >= 0 && bk > -1 && bk < idx && (loops[idx] = (loops[idx] || 0) + 1) > 1) { later(); toast(T(UI.stuck)); return; }
        if (jumpTo(s.onLost.to)) return;
      }
    }
    var wait = s.prep ? (s.prep() || 0) : 0;
    if (!s.need && !s.act && !s.prep) wait += closeOpenModals();   /* خطوةٌ لا تحتاج نافذة: لا تُترك نافذةٌ مفتوحة تحتها */
    el.card.classList.remove('on');
    setTimeout(function () {
      if (!active || my !== seq) return;
      var t = s.sel ? s.sel() : null;
      if (s.sel && s.final && !(t && shown(t))) t = null;   /* خطوةُ الختام لا تُتخطّى: المخطط يُعاد رسمه بعد الحفظ — البطاقة في الوسط حتى يظهر عنصرها */
      else if (s.sel && !(t && (shown(t) || (s.act && t.isConnected)))) {   /* عنصرٌ غير موجود لهذا المستخدم أو هذه البطاقة: تخطٍّ */
        if (dir < 0 && idx > 0) { idx--; return show(-1); }
        if (idx < steps.length - 1) { idx++; return show(1); }
        return finish();
      }
      var w2 = 0, inNav = t && t.closest('.sb-nav');
      if (inNav) {
        var g = t.closest('.sb-group');
        if (g && !g.classList.contains('open')) { var hb = g.querySelector('.sb-section'); if (hb && typeof window.sbToggleGroup === 'function') { window.sbToggleGroup(hb); w2 = 360; } }
        if (isMobile()) w2 = Math.max(w2, drawer(true));
      } else if (isMobile()) w2 = drawer(false);
      setTimeout(function () {
        if (!active || my !== seq) return;
        render(s);
        if (t) reveal(t, s, inNav);
        setTimeout(function () {
          if (!active || my !== seq) return;
          place(t, s); el.card.classList.add('on'); busy = false; shownAt = Date.now();
          try { el.card.focus({ preventScroll: true }); } catch (e) {}
        }, t ? 120 : 0);
      }, w2);
    }, wait);
  }
  function render(s) {
    var n = steps.length;
    q('.sdt-ico').textContent = s.ico || '';
    var ch = q('.sdt-chap'), ci = chapOf(P); ch.hidden = !s.chap && ci < 0;
    ch.textContent = ci > -1 ? (ci + 1) + '. ' + T(CHAPTERS[ci].t) : s.chap === 1 ? T(UI.chap1) : s.chap === 2 ? T(UI.chap2) : '';
    var ce = q('.sdt-cend'); ce.hidden = !s.chapEnd; q('.sdt-nchap').hidden = !chapAfter(P); q('.sdt-back').hidden = !fromId();
    q('.sdt-ttl').textContent = T(s.title);
    q('.sdt-body').innerHTML = T(typeof s.body === 'function' ? s.body() : s.body);
    var tip = q('.sdt-tip'); tip.hidden = !s.tip; tip.innerHTML = T(typeof s.tip === 'function' ? s.tip() : s.tip);   /* تلميحٌ يسمّي السنَّ المختار (tn) دالّة */
    var w = q('.sdt-wait'); w.hidden = !s.act; w.textContent = T(UI.wait);
    q('.sdt-bar i').style.width = ((idx + 1) / n * 100) + '%';
    q('.sdt-count').textContent = (idx + 1) + T(UI.of) + n;
    q('.sdt-prev').textContent = T(UI.prev); q('.sdt-prev').hidden = idx === 0;
    var lt = q('.sdt-later'); lt.hidden = !!s.final; lt.textContent = T(idx === 0 ? UI.laterFirst : UI.later);
    var cta = q('.sdt-cta'); cta.hidden = !(s.cta && !(isDemo() && /id=demo/.test(s.cta.href))); cta.textContent = s.cta ? T(s.cta.label) : '';
    var nx = q('.sdt-next');
    nx.textContent = s.act ? T(UI.doIt) : s.final ? T(UI.done) : idx === 0 ? T(UI.start) : T(UI.next);
    nx.classList.toggle('sdt-next', true);
  }
  function tick() {
    if (!active || busy || !el.card.classList.contains('on')) return;
    var s = steps[idx];
    if (s.act && s.act.done()) { pendUntil = 0; next(); return; }   /* تحقّق ما انتظرناه */
    if (s.ahead && s.ahead.when()) { jumpTo(s.ahead.to); return; }
    /* الشاشة غابت: مهلةٌ قصيرة قبل الرجوع — بين إغلاق نافذة السن وفتح نافذة الطلب لحظةٌ لا تكون فيها أيٌّ منهما */
    if (s.need && !s.need() && s.onLost) {
      if (pending()) { lostAt = 0; place(null, s); syncWait(s); return; }   /* نافذةٌ في الطريق: لا رجوع */
      if (!lostAt) lostAt = Date.now(); else if (Date.now() - lostAt > 1500) jumpTo(s.onLost.to);
      return;
    }
    lostAt = 0; syncWait(s);
    var t = s.sel ? s.sel() : null;
    /* العنصر ظهر بعد عرض الخطوة وكان غائباً أو مخفياً حين رُسمت (مثلاً المخطط يُعاد رسمه بعد الحفظ على جهازٍ بطيء):
       يُعرض كما يُعرض عند الانتقال إليه — لا يُضاء وهو خارج الشاشة. مرةً واحدة: بعدها يُرسم الإطار عليه ظاهراً */
    if (t && !placedVis && shown(t) && !(t.closest && t.closest('.sb-nav'))) reveal(t, s, false);
    /* المحتوى فوق العنصر تغيّر ارتفاعُه بعد عرض الخطوة (مثلاً المخطط يُعاد رسمه بعد الحفظ) والتمريرُ لم يتحرّك:
       العنصر انزاح بعيداً — نعيده إلى الشاشة. تمريرُ الطبيب بنفسه يغيّر التمرير فلا يُعاد. */
    if (t && placedSig !== null && shown(t) && !(t.closest && t.closest('.sb-nav')) && scrollSig(t) === placedSig &&
        Math.abs(t.getBoundingClientRect().top - placedTop) > 40) bring(t, false);
    place(placeable(t, s), s);
  }
  function syncWait(s) { var w = q('.sdt-wait'); if (s.act && w) { var tx = T(pending() ? UI.opening : UI.wait); if (w.textContent !== tx) w.textContent = tx; } }
  function onDocClick(e) {
    var t = e.target;
    if (!t || !t.closest || t.closest('.sdt-card, .sdt-pick')) return;
    if (t.closest('#toothLabBtn')) labWaitUntil = Date.now() + 15000;
    else if (t.closest(PEND_SEL)) pendUntil = Date.now() + 8000;
  }
  /* ما يُرسم عليه الإطار: أثناء انتظار نافذة الطلب البطاقةُ وحدها (لا إطارَ على عنصرٍ غاب)، وخطوةُ الختام في الوسط حتى يظهر عنصرها — كما في show() */
  function placeable(t, s) { return t && (shown(t) || (!pending() && !s.final)) ? t : null; }
  function reflow() { if (active && el.card && el.card.classList.contains('on')) { var s = steps[idx]; place(placeable(s.sel ? s.sel() : null, s), s); } }

  function scrollParent(n) {
    for (var p = n.parentElement; p && p !== document.body && p !== document.documentElement; p = p.parentElement) {
      var cs = getComputedStyle(p);
      if (/(auto|scroll)/.test(cs.overflowY) && p.scrollHeight > p.clientHeight + 2) return p;
    }
    return null;
  }
  function reveal(t, s, inNav) {
    if (s && s.reveal) { try { t.scrollIntoView({ block: 'nearest', inline: 'center' }); } catch (e) {} }   /* المخطط على الموبايل يُمرَّر أفقياً: السن المقصود إلى الوسط */
    bring(t, inNav);
  }
  function bring(t, inNav) {
    var r = t.getBoundingClientRect(), vh = innerHeight, mob = isMobile(), sp = scrollParent(t);
    if (inNav) {
      var nv = t.closest('.sb-nav'), nr = nv.getBoundingClientRect(), lim = mob ? nr.top + nr.height * 0.45 : nr.bottom - 10;
      if (r.bottom > lim || r.top < nr.top) nv.scrollTop += r.top - nr.top - (mob ? 20 : nr.height / 3);
      return;
    }
    var top = Math.max(mob ? vh * 0.10 : 70, topInset() + 14), bottom = mob ? vh * 0.50 : vh - 40;
    if (sp) { var pr = sp.getBoundingClientRect(); top = Math.max(top, pr.top + 14); bottom = Math.min(bottom, pr.bottom - 10); }
    var wide = !mob && r.width > innerWidth - 380 - sideW();
    var ch = (el.card && el.card.offsetHeight) || 300;   /* البطاقة مرسومةٌ قبل التمرير — نعرف ارتفاعها الفعلي */
    if (wide && r.height + ch + 40 <= vh - top) { if (r.top >= top && r.bottom + ch + 28 <= vh) return; var d2 = r.top - top; if (sp) sp.scrollTop += d2; else window.scrollBy(0, d2); return; }
    if (r.top >= top && r.bottom <= bottom) return;
    var delta = r.top - (mob ? top : Math.max(top, top + (bottom - top - r.height) / 2));
    if (sp) sp.scrollTop += delta; else window.scrollBy(0, delta);
  }
  /* رؤوسٌ لاصقة أعلى الصفحة (رأس الصفحة · شريط البطاقة التجريبية · التحذير الطبي) — الهدف يُمرَّر إلى ما تحتها */
  function topInset() {
    var y = 0;
    $$('.sd-page-head, .topbar, #demoBanner, .pp-med-alert, .sb-mobile-bar').forEach(function (e) {
      if (!shown(e)) return;
      var cs = getComputedStyle(e); if (cs.position !== 'sticky' && cs.position !== 'fixed') return;
      /* اللاصق يُحسب بموضعه بعد الالتصاق (قيمة top + ارتفاعه) لا بموضعه الآن — قبل التمرير يكون تحت مكانه */
      var r = e.getBoundingClientRect(), stuck = cs.position === 'sticky' ? (parseFloat(cs.top) || 0) + r.height : r.bottom;
      if ((cs.position === 'sticky' || r.top <= 8) && stuck > y && stuck < innerHeight / 2) y = stuck;
    });
    return y;
  }
  function sideW() { var sb = document.getElementById('sbSidebar'); if (!sb || isMobile()) return 0; return sb.getBoundingClientRect().width || 0; }
  function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
  function setBlk(hole) {   /* حاجزٌ من أربع قطعٍ حول الفتحة: النقر داخل الفتحة يصل للعنصر (خطوات التنفيذ) وحدها */
    var vw = innerWidth, vh = innerHeight;
    var R = hole ? [[0, 0, vw, hole.t], [0, hole.b, vw, vh - hole.b], [0, hole.t, hole.l, hole.b - hole.t], [hole.r, hole.t, vw - hole.r, hole.b - hole.t]] : [[0, 0, vw, vh], [0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0]];
    el.blk.forEach(function (b, i) { var x = R[i]; b.style.left = x[0] + 'px'; b.style.top = x[1] + 'px'; b.style.width = Math.max(0, x[2]) + 'px'; b.style.height = Math.max(0, x[3]) + 'px'; });
  }
  var curT = null, placedTop = 0, placedSig = null, placedVis = false;   /* placedVis: هل كان العنصر ظاهراً حين رُسم الإطار آخر مرة */
  function scrollSig(t) { var sp = scrollParent(t); return Math.round(window.scrollY) + '|' + (sp ? Math.round(sp.scrollTop) : 0); }
  function place(t, s) {
    curT = t; placedSig = null; placedVis = false;
    var c = el.card, a = q('.sdt-arrow'), vw = innerWidth, vh = innerHeight, M = 12, G = 16;
    c.classList.remove('center', 'sheet', 'top');
    if (!t || !t.isConnected) {
      el.spot.classList.remove('on', 'act'); el.scrim.classList.add('on'); c.classList.add('center'); a.hidden = true; setBlk(null);
      var w = Math.min(390, vw - 24); c.style.width = w + 'px'; c.style.left = ((vw - w) / 2) + 'px'; c.style.top = Math.max(M, (vh - c.offsetHeight) / 2) + 'px';
      return;
    }
    c.style.width = '';
    var r = t.getBoundingClientRect(), Pd = 5;
    placedTop = r.top; placedSig = scrollSig(t);
    placedVis = shown(t);
    var top = Math.max(r.top - Pd, 4), bot = Math.min(r.bottom + Pd, vh - 4);
    el.scrim.classList.remove('on'); el.spot.classList.add('on'); el.spot.classList.toggle('act', !!(s && s.act));
    if (isMobile()) {
      c.classList.add('sheet'); c.classList.toggle('top', r.top > vh * 0.5); a.hidden = true;
      var cr = c.getBoundingClientRect();
      if (c.classList.contains('top')) top = Math.max(top, cr.bottom + 8); else bot = Math.min(bot, cr.top - 8);
    }
    el.spot.style.top = top + 'px'; el.spot.style.left = (r.left - Pd) + 'px'; el.spot.style.width = (r.width + Pd * 2) + 'px'; el.spot.style.height = Math.max(0, bot - top) + 'px';
    setBlk(s && s.act ? { t: top, b: bot, l: r.left - Pd, r: r.right + Pd } : null);
    if (isMobile()) return;
    a.hidden = false;
    var cw = c.offsetWidth, chh = c.offsetHeight, side, x, y;
    if (r.left - G - cw >= M) side = 'L'; else if (r.right + G + cw <= vw - M) side = 'R'; else if (r.bottom + G + chh <= vh - M) side = 'B'; else if (r.top - G - chh >= M) side = 'T'; else side = 'O';
    if (side === 'L' || side === 'R') {
      x = side === 'L' ? r.left - G - cw : r.right + G;
      y = clamp(r.top + r.height / 2 - chh / 2, M, vh - chh - M);
      a.style.top = clamp(r.top + r.height / 2 - y - 7, 14, chh - 28) + 'px';
      if (side === 'L') { a.style.right = '-8px'; a.style.left = 'auto'; } else { a.style.left = '-8px'; a.style.right = 'auto'; }
    } else if (side === 'O') {
      /* هدفٌ كبير لا يتّسع بجانبه شيء: البطاقة أسفل منطقة المحتوى (أو أعلاها) والإطار يقف عند حافتها — كالموبايل */
      a.hidden = true;
      var sw = sideW(), L0 = EN ? sw : 0, R0 = EN ? vw : vw - sw;
      x = clamp((L0 + R0 - cw) / 2, M, vw - cw - M);
      var under = r.top + 60 > vh - chh - M;
      y = under ? M : vh - chh - M;
      if (under) top = Math.max(top, y + chh + 8); else bot = Math.min(bot, y - 8);
      el.spot.style.top = top + 'px'; el.spot.style.height = Math.max(0, bot - top) + 'px';
      setBlk(s && s.act ? { t: top, b: bot, l: r.left - Pd, r: r.right + Pd } : null);
    } else {
      y = side === 'B' ? r.bottom + G : r.top - G - chh;
      x = clamp(r.left + r.width / 2 - cw / 2, M, vw - cw - M);
      a.style.left = clamp(r.left + r.width / 2 - x - 7, 14, cw - 28) + 'px'; a.style.right = 'auto'; a.style.top = '';
    }
    a.setAttribute('data-side', side); c.style.left = x + 'px'; c.style.top = y + 'px';
  }

  /* ── زرّ الرأس ── */
  var btn = null, HOME = null;
  function syncBtn() {
    if (!btn || !HOME) return;
    var s = load(HOME), n = TOURS[HOME].filter(eligible).length;
    btn.textContent = '🧭 ';
    if (s.snoozed && !s.done && s.at > 0) {
      btn.appendChild(document.createTextNode(T(UI.resume)));
      var sp = mk('span', 'sdt-n'); sp.textContent = (s.at + 1) + '/' + n; btn.appendChild(sp);
    } else btn.appendChild(document.createTextNode(T(UI.btn)));
  }
  function slot() {
    var g = $('.sd-guide-btn'); if (g && g.parentNode) return { host: g.parentNode, after: g };
    var t = $('.sd-page-head__text') || $('.page-header > div');
    if (t) return { host: t, after: null };
    var d = $('.header-title'); return d ? { host: d.parentNode, after: null } : null;
  }
  function mount() {
    var p = page();
    if (!p || !TOURS[p]) return;
    P = p; HOME = p;
    build();
    if (!document.querySelector('.sd-tour-btn')) {
      var sl = slot(); if (!sl) return;
      btn = mk('button', 'sd-guide-btn sd-tour-btn'); btn.type = 'button';
      btn.addEventListener('click', function () { if (active) return; closePicker(); if (needFresh(HOME)) return; var s = load(HOME); start(HOME, s.snoozed && !s.done ? s.at : 0); });
      if (sl.after && sl.after.nextSibling) sl.host.insertBefore(btn, sl.after.nextSibling); else sl.host.appendChild(btn);
      /* بطاقة المريض: «🧭 جولة مفصّلة» — على البطاقة الحقيقية يفتح البطاقة التجريبية بفصولها */
      if (p === 'patient') {
        var db = mk('button', 'sd-guide-btn sd-tour-detail'); db.type = 'button'; db.textContent = '🧭 ' + T(UI.detail);
        db.addEventListener('click', function () { if (!active) openPicker(); });
        btn.parentNode.insertBefore(db, btn.nextSibling);
      }
    }
    syncBtn();
    /* وصولٌ من «جولة مفصّلة» على بطاقةٍ حقيقية: قائمة الفصول بدل جولة الملف */
    if (p === 'patient' && isDemo()) {
      var fc = (/[?&]ch=([\w-]{1,20})(&|$)/.exec(location.search) || [])[1];
      if (fc && chapOf(fc) > -1) { startFresh(fc, 0); return; }
      if (/[?&]tour=file(&|$)/.test(location.search)) { var fs = load(HOME); startFresh(HOME, fs.snoozed && !fs.done ? fs.at : 0); return; }
    }
    if (p === 'patient' && isDemo() && /[?&]tour=detail(&|$)/.test(location.search)) {
      var tr = 0;
      (function w() { if (active) return; var ready = $('#jawWrap') && shown($('#jawWrap')); if (!ready && tr++ < 40) { setTimeout(w, 400); return; } openPicker(); })();
      return;
    }
    /* أول زيارة: تبدأ وحدها مرةً واحدة — بعد استقرار القائمة (فلترة الخطة والدور) وبلا نافذةٍ مفتوحة */
    var st = load(p);
    /* متصفحٌ تقوده أداة (اختبارات E2E وغيرها): لا بدءَ ذاتي يحجب النقرات — إلا إن طلبه الاختبار صراحةً (sydent.tour.autostart) */
    var automated = false;
    try { automated = !!navigator.webdriver && localStorage.getItem('sydent.tour.autostart') !== '1'; } catch (e) {}
    if (!st.done && !st.snoozed && !automated) {
      var tries = 0;
      (function wait() {
        if (active) return;
        var busy = $$('.modal-overlay.open, .modal-overlay.show').filter(shown).length > 0;
        var ready = p !== 'patient' || ($('#jawWrap') && shown($('#jawWrap')));
        if ((busy || !ready) && tries++ < 40) { setTimeout(wait, 500); return; }
        if (!busy && ready) start(p, st.at || 0);
      })();
    }
  }

  window.SyDentTour = { mount: function () { setTimeout(mount, 1200); }, start: start, stop: function () { if (active) stop(); }, tours: TOURS, page: page, target: function () { return active ? curT : null; } };
})();
