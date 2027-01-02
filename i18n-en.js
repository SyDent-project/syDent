/* i18n-en.js — the English dictionary for SyI18n (engine in theme.js). Loaded only when the
   viewer picked English. Keys are the Arabic text exactly as it shows on screen (whitespace
   collapsed); a leading/trailing symbol run (❌ · ✓ · ← · emoji) is kept and only the Arabic core
   is looked up. PATTERNS cover text built from numbers at runtime. Patient-facing output
   (WhatsApp, prescriptions, prints, booking page, patient portal) stays Arabic by design.
   Phase 1: landing, sign-in/sign-up, pending, reset password, install prompt. */
window.SyI18nDict = {
  /* ── shared ── */
  'إدارة عيادة الأسنان': 'Dental clinic management',
  'نظام إدارة العيادة': 'Clinic management system',
  'تبديل الوضع': 'Toggle theme',
  'تبديل الوضع الفاتح/الداكن': 'Toggle light/dark mode',
  'الوضع': 'Theme',
  'العودة للصفحة الرئيسية': 'Back to the home page',
  'تسجيل الدخول': 'Sign in',
  'إغلاق': 'Close',
  'إلغاء': 'Cancel',
  'اسحب للتحديث': 'Pull to refresh',
  'أفلت للتحديث': 'Release to refresh',
  'جارٍ التحديث…': 'Refreshing…',
  'تم التحديث': 'Refreshed',
  'اضغط لمحاولة المزامنة الآن': 'Tap to sync now',
  'ل.س': 'SYP',
  'ليرة سورية': 'Syrian pound',
  'دولار أمريكي': 'US dollar',
  'تم تحديث SyDent للإصدار الأحدث': 'SyDent has been updated to the latest version',
  'وصل إصدار أحدث من هذه الصفحة — يظهر عند فتحها من جديد': 'A newer version of this page arrived — it shows the next time you open it',
  'تم تثبيت SyDent كتطبيق': 'SyDent is installed as an app',
  'افتحه بلمسة واحدة من الشاشة الرئيسية لجهازك مثل أي تطبيق، بشاشة كاملة ودون شريط المتصفح.': 'Open it with one tap from your home screen like any app, full screen and without the browser bar.',
  'تثبيت SyDent كتطبيق': 'Install SyDent as an app',
  'ثبّت SyDent عبر Chrome': 'Install SyDent with Chrome',
  'ثبّت SyDent كتطبيق على جهازك': 'Install SyDent as an app on your device',
  'افتح في Chrome': 'Open in Chrome',
  'لاحقاً': 'Later',
  'ثبّت الآن': 'Install now',
  'حسناً': 'OK',
  'يمكنك التثبيت في أي وقت من زرّ «📲 ثبّت التطبيق» في القائمة الجانبية.': 'You can install it any time from the «📲 Install the app» button in the side menu.',
  'اضغط زرّ المشاركة': 'Tap the Share button',
  'في شريط سفاري، ثم اختر': 'in the Safari bar, then choose',
  '«إضافة إلى الشاشة الرئيسية»': '«Add to Home Screen»',
  'افتح قائمة المتصفح': 'Open the browser menu',
  '، ثم اختر': ', then choose',
  '«تثبيت التطبيق»': '«Install app»',
  'أو': 'or',
  'متصفح سامسونج يثبّت نسخةً يحظرها Google Play Protect. افتح SyDent في': 'Samsung Internet installs a copy that Google Play Protect blocks. Open SyDent in',
  'وثبّته من هناك.': 'and install it from there.',

  /* ── landing: nav + hero ── */
  'الأسعار': 'Pricing',
  'جرّب مجاناً': 'Try it free',
  'مخصّص للسوق السوري': 'Built for the Syrian market',
  'إدارة عيادتك': 'Run your clinic',
  'بكل سهولة': 'with ease',
  'نظام متكامل لإدارة مرضاك، مواعيدك، وجلساتك — من أي جهاز، في أي وقت.': 'One complete system for your patients, appointments and sessions — from any device, at any time.',
  'أرسل طلب التجربة المجانية': 'Request your free trial',
  /* landing: app mock-ups */
  'SyDent — لوحة التحكم': 'SyDent — Dashboard',
  'SyDent — ملف المريض': 'SyDent — Patient file',
  'الرئيسية': 'Home',
  'لوحة التحكم': 'Dashboard',
  'المرضى': 'Patients',
  'المواعيد': 'Appointments',
  'الإدارة': 'Management',
  'قائمة العلاجات': 'Treatments',
  'أطباء العيادة': 'Clinic doctors',
  'الموظفون': 'Staff',
  'الرواتب والدفعات': 'Payroll & payouts',
  'المصاريف': 'Expenses',
  'المخزون': 'Inventory',
  'المخابر': 'Labs',
  'تحليل': 'Analysis',
  'المحاسبة': 'Accounting',
  'التقارير': 'Reports',
  'سجل النشاطات': 'Activity log',
  'النظام': 'System',
  'الاشتراك': 'Subscription',
  'الإعدادات': 'Settings',
  'تسجيل خروج': 'Sign out',
  'مواعيد اليوم': "Today's appointments",
  '3 قادمة': '3 upcoming',
  'إيراد اليوم': "Today's revenue",
  'إجمالي المرضى': 'Total patients',
  '+12 هذا الشهر': '+12 this month',
  'مستحقات': 'Receivables',
  '5 مرضى': '5 patients',
  'نبض اليوم': "Today's pulse",
  '7 مواعيد': '7 appointments',
  'مكتمل': 'Done',
  'جاري الآن': 'In progress',
  'مؤكد': 'Confirmed',
  'بانتظار': 'Waiting',
  'موعد سريع': 'Quick appointment',
  'إدارة القوالب': 'Manage templates',
  'اضغط قالباً لفتح موعد جديد بكل الحقول جاهزة — فقط اكتب اسم المريض.': 'Tap a template to open a new appointment with every field filled in — just type the patient name.',
  '⚡ حشوة · 30د': '⚡ Filling · 30m',
  '⚡ تاج · 45د': '⚡ Crown · 45m',
  '⚡ تنظيف · 20د': '⚡ Cleaning · 20m',
  '⚡ زراعة · 60د': '⚡ Implant · 60m',
  'عرض الكل': 'View all',
  'أحمد محمد علي': 'Ahmad Mohammad Ali',
  '09:00 — حشو عصبي': '09:00 — Root canal',
  'سارة الأحمد': 'Sara Al-Ahmad',
  '10:30 — تنظيف': '10:30 — Cleaning',
  'محمود خالد': 'Mahmoud Khaled',
  '12:00 — خلع': '12:00 — Extraction',
  'في غرفة الانتظار': 'In the waiting room',
  'إدارة المواعيد': 'Manage appointments',
  'ليلى حسن': 'Layla Hasan',
  'وصلت 10:15': 'Arrived 10:15',
  'عمر السيد': 'Omar Al-Sayed',
  'وصل 10:40': 'Arrived 10:40',
  'طلبات المخابر': 'Lab orders',
  /* v1189: طريقة عرض طلبات المخابر */
  '☰ قائمة': '☰ List',
  '▦ بطاقات': '▦ Cards',
  'طريقة عرض الطلبات': 'Orders view',
  'الطلبات فوق بعض، طلب بكل سطر': 'Orders stacked, one per row',
  'الطلبات بطاقات متجاورة': 'Orders as side-by-side cards',
  /* v1192: طريقة عرض العلاجات */
  'طريقة عرض العلاجات': 'Treatments view',
  'العلاجات فوق بعض، علاج بكل سطر': 'Treatments stacked, one per row',
  'العلاجات بطاقات متجاورة': 'Treatments as side-by-side cards',
  'تاج زركون — سن 16': 'Zirconia crown — tooth 16',
  'مخبر الشام': 'Al-Sham lab',
  'قيد التنفيذ': 'In progress',
  'جسر معدني': 'Metal bridge',
  'مخبر النور': 'Al-Nour lab',
  'جاهز': 'Ready',
  'مخطط الأسنان في SyDent — لقطة من التطبيق: المنظر الدهليزي والإطباقي مع العلاجات المسجَّلة': 'The SyDent dental chart — a screenshot from the app: buccal and occlusal views with recorded treatments',
  /* landing: overview */
  'نظرة عامة': 'Overview',
  'إدارة متكاملة… بخطوات بسيطة': 'Complete management… in simple steps',
  'يواجه طبيب الأسنان يومياً تفاصيل لا تنتهي؛ يتولّاها SyDent نيابةً عنه.': 'A dentist faces endless details every day; SyDent takes care of them for you.',
  'جلسات ودفعات ومواعيد': 'Sessions, payments and appointments',
  'ضمن ملف واحد منظّم': 'in one organised file',
  'أعمال وفواتير': 'Work and invoices',
  'تُتابَع أولاً بأول': 'tracked as they happen',
  'مصاريف العيادة': 'Clinic expenses',
  'مسجَّلة ومصنَّفة': 'recorded and categorised',
  'بدقّة': 'precisely',
  'رواتب ومستحقات': 'Salaries and dues',
  'تُحتسب تلقائياً': 'calculated automatically',
  'تتحكّم بذلك كلّه ببساطة عبر': 'You control all of it simply with',
  '، وبمساعدة الذكاء الاصطناعي أصبح العمل أكثر احترافية.': ', and with AI assistance the work becomes even more professional.',
  /* landing: features */
  'المميزات': 'Features',
  'كل ما تحتاجه في مكان واحد': 'Everything you need in one place',
  'صُمّم خصيصاً لعيادات الأسنان في السوق السوري': 'Designed specifically for dental clinics in the Syrian market',
  'مدعوم بالذكاء الاصطناعي في كل خطوة': 'AI-powered at every step',
  'يتقن العربية ويعمل داخل المنصة: يلخّص ملف المريض قبل الجلوس على الكرسي، ويشرح خطة العلاج بلغة المريض، ويصيغ رسائل الاستدعاء والتعليمات، ويلخّص حسابات عيادتك — وميزات أخرى تكتشفها مع أول أسبوع استخدام. كل مخرجاته قابلة للتعديل، واسم المريض لا يغادر متصفّحك، والقرار النهائي لك.': "Fluent in Arabic and built into the platform: it summarises the patient file before the patient sits in the chair, explains the treatment plan in the patient's language, drafts recall messages and instructions, and summarises your clinic's accounts — plus more you will discover in your first week. Everything it writes can be edited, the patient's name never leaves your browser, and the final decision is always yours.",
  'بوابة المريض': 'Patient portal',
  'رابط شخصي لكل مريض يفتحه من هاتفه بلا حساب ولا كلمة سر: يرى مواعيده القادمة ويؤكّدها، ويطلب إلغاءها أو تغيير وقتها، ويتابع خطة علاجه ورصيده وأقساطه، وتعليماتك وروشتاته، وصور الأشعة التي تختار مشاركتها، ويملأ استمارة التاريخ الطبي قبل زيارته. وأنت تحدّد ما يظهر له.': 'A personal link for each patient, opened from their phone with no account or password: they see and confirm upcoming appointments, ask to cancel or reschedule, follow their treatment plan, balance and instalments, your instructions and prescriptions, the X-rays you choose to share, and fill in the medical history form before their visit. You decide what they see.',
  'محاسبة عيادة احترافية': 'Professional clinic accounting',
  'يفصل الإنتاج عن التحصيل عن صافي الربح كما يفعل المحاسب المحترف: ذمم كل مريض، مستحقات كل طبيب، المصاريف وتكاليف المخبر، والدفعة المقدّمة تبقى أمانة حتى يكتمل العلاج. وإن كنت تعمل بالليرة والدولار، فلكل عملة حسابها المستقلّ بلا خلط. كل ليرة لها مصدر ومسار — بلا Excel جانبي.': "Separates production, collections and net profit the way a professional accountant does: each patient's balance, each doctor's dues, expenses and lab costs, and a down payment stays held until the treatment is complete. If you work in both pounds and dollars, each currency keeps its own separate account with no mixing. Every pound has a source and a trail — no side spreadsheet.",
  'إدارة المرضى': 'Patient management',
  'سجلات كاملة لكل مريض — مخطط أسنان تفاعلي، مخطط لثة، خطة علاج مرحلية، وتاريخ علاجي موثّق. لديك مرضاك في ملف Excel؟ ارفعه بضغطة — وصدِّرهم بضغطة متى شئت. بياناتك تبقى ملكك.': 'Complete records for every patient — an interactive dental chart, a periodontal chart, a phased treatment plan and a documented treatment history. Have your patients in an Excel file? Upload it in one click — and export them in one click whenever you like. Your data stays yours.',
  'تقويم المواعيد': 'Appointment calendar',
  'عرض يومي وأسبوعي وشهري مع إشعارات تلقائية. المريض طلب التأجيل؟ اسحب موعده إلى وقته الجديد — بلا إعادة إدخال ولا نوافذ، والتغيير يُسجَّل تلقائياً.': 'Day, week and month views with automatic notifications. A patient asked to reschedule? Drag the appointment to its new time — no re-entry, no pop-ups, and the change is logged automatically.',
  'بوابة حجز إلكترونية': 'Online booking page',
  'رابط خاص بعيادتك يحجز منه مرضاك بأنفسهم — وتصلك الطلبات مرتّبة لتأكيدها بنقرة واحدة.': 'A link for your clinic where patients book themselves — requests reach you neatly, ready to confirm in one click.',
  'تذكيرات واتساب': 'WhatsApp reminders',
  'تذكير بالمواعيد، استدعاء للمراجعة الدورية، وتهنئة بأعياد الميلاد — بقوالب جاهزة قابلة للتخصيص.': 'Appointment reminders, recall for check-ups and birthday greetings — with ready templates you can customise.',
  'مخبر ومخزون': 'Lab and inventory',
  'تتبّع طلبات المخبر وتكاليفها لكل طبيب، ومخزون بالمواد والدفعات مع تنبيهات النقص والانتهاء.': 'Track lab orders and their cost per doctor, and an inventory of materials and batches with low-stock and expiry alerts.',
  'سحابي بالكامل': 'Fully in the cloud',
  'لا حاجة للتثبيت — افتحه من الهاتف أو الحاسوب في أي مكان وأي وقت.': 'Nothing to install — open it from your phone or computer anywhere, any time.',
  'أمان وخصوصية': 'Security and privacy',
  'كل طبيب يرى بيانات مرضاه فقط — عزل تام بين الحسابات.': 'Each doctor sees only their own patients — full isolation between accounts.',
  'إحصائيات فورية': 'Live statistics',
  'لوحة تحكم ذكية تعطيك صورة واضحة عن أداء عيادتك يومياً وشهرياً.': "A smart dashboard that gives you a clear picture of your clinic's performance, day by day and month by month.",
  /* landing: steps */
  'البدء': 'Getting started',
  'ابدأ في 3 خطوات': 'Start in 3 steps',
  'لا تحتاج إلى خبرة تقنية — النظام بسيط وسهل': 'No technical experience needed — the system is simple and easy',
  'سجّل حسابك': 'Create your account',
  'سجّل ببياناتك وكلمة مرورك — يكفي رقم هاتف أو بريد إلكتروني.': 'Sign up with your details and a password — a phone number or email is enough.',
  'أضف مرضاك': 'Add your patients',
  'سجّل بياناتك ومرضاك بدقائق — واجهة بسيطة بالعربية.': 'Enter your details and patients in minutes — a simple interface.',
  'ابدأ الإدارة': 'Start managing',
  'جدوّل المواعيد، سجّل الجلسات، وتابع المدفوعات من أي جهاز.': 'Schedule appointments, record sessions and follow payments from any device.',
  /* landing: pricing */
  'خطط مرنة تناسب عيادتك': 'Flexible plans for your clinic',
  'ابدأ مجاناً ثم اختر ما يناسبك. لا التزامات، لا رسوم خفية.': 'Start free, then choose what suits you. No commitments, no hidden fees.',
  'لا توجد خطط متاحة حالياً.': 'No plans are available right now.',
  'تواصل معنا': 'Contact us',
  'لمعرفة المزيد.': 'to learn more.',
  'جارٍ تحميل الخطط...': 'Loading plans...',
  'تعذّر تحميل الأسعار حالياً.': "Couldn't load prices right now.",
  'يرجى المحاولة لاحقاً.': 'Please try again later.',
  'للاستفسار:': 'For enquiries:',
  'سجّل اهتمامك': 'Register your interest',
  'وسنتواصل معك.': "and we'll get back to you.",
  'سنوي': 'Yearly',
  'ربع سنوي': 'Quarterly',
  'شهري': 'Monthly',
  'دولار $': 'Dollar $',
  'ليرة ل.س': 'Pound SYP',
  'مجاناً': 'Free',
  'يُدفع شهرياً': 'Billed monthly',
  'بلا موظفين إضافيين': 'No additional staff',
  'موظفون بلا حدود': 'Unlimited staff',
  'مرضى بلا حدود': 'Unlimited patients',
  'ابدأ تجربتك المجانية': 'Start your free trial',
  'الأكثر شعبية': 'Most popular',
  'فشل تحميل مكتبة الاتصال.': 'The connection library failed to load.',
  /* pricing: plan content stored in the database */
  'تجريبي': 'Trial',
  'دعم فني': 'Technical support',
  'نسخ احتياطي يومي': 'Daily backups',
  'مدعوم بالذكاء الاصطناعي': 'AI-powered',
  'مثالية لطبيب مستقل': 'Ideal for an independent dentist',
  'كل الميزات': 'All features',
  'حتى 200 مريض': 'Up to 200 patients',
  'بدون التزام': 'No commitment',
  'مخزون و تقارير متقدمة': 'Inventory and advanced reports',
  'أطباء و موظفين بلا حدود': 'Unlimited doctors and staff',
  'أولوية الدعم الفني': 'Priority technical support',
  'دفعة شهرية مرنة. أوقف متى شئت.': 'Flexible monthly payment. Stop whenever you like.',
  'دفعة شهرية مرنة, اوقف متى شئت.': 'Flexible monthly payment. Stop whenever you like.',
  'وفر شهرين بدفعة سنوية واحدة.': 'Save two months with a single yearly payment.',
  'وفر اكثر بدفعة كل ثلاثة اشهر.': 'Save more by paying every three months.',
  'جرّب كل الميزات مجانا و بدون اي التزام.': 'Try every feature for free, with no commitment.',
  'لمدة 30 يوم': 'for 30 days',
  'الأنسب للعيادات الكبيرة.': 'Best for large clinics.',
  'وفر اكثر من شهرين بدفعة سنوية واحدة.': 'Save more than two months with a single yearly payment.',
  'شهرياً': 'monthly',
  'سنوياً': 'yearly',
  /* landing: FAQ + footer */
  'أسئلة شائعة': 'FAQ',
  'كل ما تريد معرفته': 'Everything you want to know',
  'وإن كان لديك سؤال آخر، تواصل معنا وسنجيبك بسرعة': "If you have another question, contact us and we'll answer quickly",
  'هل بياناتي وبيانات مرضاي آمنة؟': "Is my data and my patients' data safe?",
  'نعم. كل عيادة معزولة تماماً عن غيرها على مستوى قاعدة البيانات — لا يمكن لأي حساب الاطلاع على بيانات حساب آخر. البيانات مستضافة على بنية سحابية عالمية مع نسخ احتياطي يومي تلقائي.': "Yes. Every clinic is fully isolated from the others at the database level — no account can see another account's data. The data is hosted on global cloud infrastructure with automatic daily backups.",
  'هل أحتاج تثبيت برنامج أو خبرة تقنية؟': 'Do I need to install software or have technical skills?',
  'لا شيء إطلاقاً. SyDent يعمل من المتصفح على أي جهاز — هاتف، جهاز لوحي، أو حاسوب — بلا أي تثبيت أو خبرة تقنية. وإن أحببت، ثبّته بضغطة واحدة كتطبيق على جهازك. سجّل حسابك وابدأ خلال دقائق، والواجهة عربية بالكامل ومصمّمة لتكون بديهية.': "Nothing at all. SyDent runs in the browser on any device — phone, tablet or computer — with no installation or technical skills. If you like, install it as an app on your device in one tap. Create your account and start within minutes; the interface is designed to be intuitive and is available in Arabic and English.",
  'هل يعمل SyDent عند انقطاع الإنترنت؟': 'Does SyDent work when the internet is down?',
  'نعم — صُمّم SyDent خصيصاً ليتحمّل انقطاعات الإنترنت والكهرباء المتكرّرة. عند انقطاع الاتصال يتابع النظام عمله بشكل طبيعي: تتصفح ملفات مرضاك، وتدير مواعيدك، وتسجّل دفعات المرضى — كل ذلك بلا اتصال. وفور عودة الإنترنت، يتزامن كل شيء تلقائياً دون أن تفقد أي معلومة أو تحتاج لإعادة إدخالها.': "Yes — SyDent is built to withstand frequent internet and power cuts. When the connection drops, the system keeps working normally: you browse patient files, manage appointments and record payments — all offline. As soon as the internet is back, everything syncs automatically without losing anything or re-entering it.",
  'كيف تعمل بوابة الحجز الإلكترونية؟': 'How does the online booking page work?',
  'لكل عيادة رابط حجز خاص تشاركه مع مرضاك (واتساب، إنستغرام، بطاقة العيادة…). المريض يختار اليوم والوقت المناسبين، ويصلك الطلب داخل النظام لتأكيده أو تعديله بنقرة واحدة.': 'Every clinic has its own booking link to share with patients (WhatsApp, Instagram, the clinic card…). The patient picks a day and time, and the request reaches you in the system to confirm or adjust in one click.',
  'ما هي بوابة المريض؟': 'What is the patient portal?',
  'صفحة خاصة بكل مريض تُرسلها له برابط عبر واتساب، فيفتحها من هاتفه دون تسجيل دخول. فيها مواعيده مع زر تأكيد الحضور وطلب الإلغاء أو التغيير، وخطة علاجه، ورصيده وأقساطه، وتعليمات ما بعد العلاج والروشتات، وصور الأشعة التي تشاركها معه، واستمارة التاريخ الطبي. تختار من الإعدادات ما يظهر للمريض وهل يُسمح له بالإلغاء والتغيير، وكل ما يرسله يظهر لك أعلى صفحة المواعيد.': 'A page of their own that you send each patient as a WhatsApp link; they open it from their phone without signing in. It shows their appointments with buttons to confirm attendance or ask to cancel or reschedule, their treatment plan, balance and instalments, post-treatment instructions and prescriptions, the X-rays you share with them, and the medical history form. In settings you choose what the patient sees and whether they may cancel or reschedule, and everything they send appears at the top of your appointments page.',
  'هل يمكن لأكثر من طبيب العمل على نفس الحساب؟': 'Can more than one doctor work on the same account?',
  'نعم — أضف أطباءك وموظفيك ضمن حساب العيادة، وخصّص المواعيد والجلسات لكل طبيب، واحصل على تقارير مستحقات منفصلة لكل واحد منهم.': 'Yes — add your doctors and staff to the clinic account, assign appointments and sessions to each doctor, and get a separate dues report for each of them.',
  'هل هناك تجربة مجانية؟ وماذا بعد انتهائها؟': 'Is there a free trial? What happens after it ends?',
  'نعم، تجربة مجانية كاملة الميزات وبلا بطاقة ائتمان. وبعدها القرار لك وحدك: تكمل بالخطة التي تناسب حجم عيادتك، أو تتوقّف بلا أي التزام. وبياناتك تبقى بياناتك — تُصدِّر قائمة مرضاك إلى Excel بضغطة، وبقية بياناتك متاحة لك عند الطلب.': "Yes, a full-featured free trial with no credit card. After that the decision is yours: continue with the plan that fits your clinic, or stop with no commitment. Your data stays yours — export your patient list to Excel in one click, and the rest of your data is available on request.",
  'ماذا يحدث لبياناتي إذا أوقفت الاشتراك؟': 'What happens to my data if I stop my subscription?',
  'بياناتك تبقى محفوظة ولا تُحذف تلقائياً — بمجرد تجديد الاشتراك تعود إلى عيادتك كما تركتها. وإذا رغبت بحذف حسابك نهائياً، الخيار متاح لك من الإعدادات في أي وقت.': "Your data stays saved and is never deleted automatically — as soon as you renew, you return to your clinic as you left it. If you want to delete your account permanently, the option is in settings at any time.",
  'جاهز لتنظيم عيادتك؟': 'Ready to organise your clinic?',
  'انضم إلى أطباء الأسنان الذين بدؤوا يديرون عياداتهم بذكاء — التجربة مجانية ولا تحتاج إلى بطاقة ائتمان.': 'Join the dentists who already run their clinics smartly — the trial is free and needs no credit card.',
  '© 2026 SyDent — جميع الحقوق محفوظة': '© 2026 SyDent — All rights reserved',
  'الخصوصية والشروط': 'Privacy & terms',
  'الدعم': 'Support',
  'SyDent — نظام إدارة عيادة الأسنان': 'SyDent — Dental clinic management system',

  /* ── auth ── */
  'SyDent — تسجيل الدخول': 'SyDent — Sign in',
  'تسجيل دخول': 'Sign in',
  'حساب جديد': 'New account',
  'البريد الإلكتروني / رقم الموبايل': 'Email / mobile number',
  'كلمة المرور': 'Password',
  'نسيت كلمة المرور؟': 'Forgot your password?',
  'دخول': 'Sign in',
  'الاسم الكامل': 'Full name',
  'د.': 'Dr.',
  'أ.د.': 'Prof. Dr.',
  'اللقب': 'Title',
  'اللقب يُختار من القائمة — اكتب اسمك مجرّداً بلا «د.».': 'Pick the title from the list — type your name without «Dr.».',
  'مثال: رامي يوسف': 'e.g. Rami Youssef',
  'رقم الموبايل': 'Mobile number',
  '(واتساب —': '(',
  'البريد الإلكتروني': 'Email',
  'استخدم بريد Gmail حقيقياً، فهو الطريقة الوحيدة لاستعادة كلمة المرور.': "Use a real Gmail address — it's the only way to recover your password.",
  'فرع النقابة': 'Syndicate branch',
  'اختر الفرع': 'Choose the branch',
  'دمشق': 'Damascus',
  'ريف دمشق': 'Rif Dimashq',
  'حلب': 'Aleppo',
  'حمص': 'Homs',
  'حماة': 'Hama',
  'اللاذقية': 'Latakia',
  'طرطوس': 'Tartus',
  'إدلب': 'Idlib',
  'دير الزور': 'Deir ez-Zor',
  'الحسكة': 'Al-Hasakah',
  'الرقة': 'Raqqa',
  'درعا': 'Daraa',
  'السويداء': 'As-Suwayda',
  'القنيطرة': 'Quneitra',
  'أخرى': 'Other',
  'نقابة أطباء الأسنان في سورية — الفرع المسجَّل فيه.': 'The Syrian Dental Syndicate — the branch you are registered with.',
  'الرقم النقابي': 'Syndicate number',
  '(اختياري)': '(optional)',
  'للتحقق من هويتك المهنية عند تفعيل الحساب.': 'To verify your professional identity when the account is activated.',
  'العملة الافتراضية للعيادة': "The clinic's default currency",
  'عملة العيادة': 'Clinic currency',
  'العملة التي تظهر تلقائياً بكل مبلغ. تبقى قابلة للتبديل عند التسجيل إن فعّلت تعدد العملات.': 'The currency shown with every amount by default. It can still be switched when recording if you enable multiple currencies.',
  'ملاحظات': 'Notes',
  'أي معلومات إضافية...': 'Any additional information...',
  '(8 أحرف على الأقل)': '(at least 8 characters)',
  'إنشاء حساب التجربة': 'Create the trial account',
  'بإنشائك الحساب فأنت توافق على': 'By creating an account you agree to the',
  'سياسة الخصوصية وشروط الاستخدام': 'privacy policy and terms of use',
  'إعادة تعيين كلمة المرور': 'Reset your password',
  'أدخل بريدك الإلكتروني أو رقم موبايلك، وسنرسل رابط إعادة التعيين على بريدك المسجَّل.': "Enter your email or mobile number and we'll send a reset link to your registered email.",
  'البريد الإلكتروني أو رقم الموبايل': 'Email or mobile number',
  'إرسال الرابط': 'Send the link',
  'لم يصلك الرابط؟ تحقّق من spam أو تواصل مع الدعم.': "Didn't get the link? Check spam or contact support.",
  'doctor@example.com أو 09xxxxxxxx': 'doctor@example.com or 09xxxxxxxx',
  'لم يكتمل التحقق «أنا إنسان» بعد. أكمل المربع أعلى الزر إن ظهر، ثم أعد المحاولة. إن كان لديك VPN مفعّل فأطفئه أولاً، فهو يُفشل التحقق غالباً': 'The «I am human» check is not finished yet. Complete the box above the button if it shows, then try again. If a VPN is on, turn it off first — it often makes the check fail',
  'تم رفض طلب التجربة. تواصل مع الدعم.': 'Your trial request was declined. Contact support.',
  'تم رفض طلب التجربة. تواصل مع الدعم للتفاصيل.': 'Your trial request was declined. Contact support for details.',
  'حسابك موقوف حالياً. تواصل مع الدعم لإعادة التفعيل.': 'Your account is currently suspended. Contact support to reactivate it.',
  'حسابك غير مكتمل التسجيل (رقمك أو بريدك مسجَّل بحسابٍ آخر). تواصل مع الدعم.': 'Your registration is incomplete (your number or email belongs to another account). Contact support.',
  'تم تحديث كلمة المرور بنجاح. سجّل دخولك بكلمة المرور الجديدة.': 'Your password was updated. Sign in with the new password.',
  'يرجى إدخال بريدك الإلكتروني أو رقم موبايلك.': 'Please enter your email or mobile number.',
  'يرجى إدخال بريد إلكتروني صحيح أو رقم موبايل.': 'Please enter a valid email or mobile number.',
  'جارٍ الإرسال': 'Sending',
  'هذا الحساب مسجَّل برقم هاتف فقط. تواصل مع الدعم لاستعادة الحساب.': 'This account is registered with a phone number only. Contact support to recover it.',
  'إذا كان البريد مسجَّلاً، فقد أرسلنا رابط إعادة التعيين. تحقّق من بريدك (وقد يكون في spam).': "If the email is registered, we've sent a reset link. Check your inbox (it may be in spam).",
  'جارٍ التحقق': 'Checking',
  'جارٍ التحقق…': 'Checking…',
  'حسابك قيد المراجعة — جارٍ فتح صفحة الطلب...': 'Your account is under review — opening your request page...',
  'تم تسجيل الدخول، جارٍ التحويل...': 'Signed in, redirecting...',
  'فشل تسجيل الدخول': 'Sign-in failed',
  'تعذّر التحقق من الحماية، يرجى إعادة المحاولة': "The security check didn't pass, please try again",
  'هذا الحساب موقوف. تواصل مع الدعم لإعادة التفعيل': 'This account is suspended. Contact support to reactivate it',
  'البريد غير مؤكَّد بعد. تحقّق من بريدك أو تواصل مع الدعم': 'The email is not confirmed yet. Check your inbox or contact support',
  'محاولات كثيرة. انتظر بضع دقائق ثم أعد المحاولة': 'Too many attempts. Wait a few minutes and try again',
  'البريد أو كلمة المرور غير صحيحة': 'Incorrect email or password',
  'يرجى إدخال الاسم الكامل': 'Please enter your full name',
  'رقم الموبايل إلزامي': 'The mobile number is required',
  'رقم الموبايل غير صحيح': 'The mobile number is not valid',
  'رقم الموبايل قصير جداً': 'The mobile number is too short',
  'البريد الإلكتروني إلزامي — به تسجّل الدخول (مثل name@gmail.com)': 'The email is required — you sign in with it (e.g. name@gmail.com)',
  'صيغة البريد الإلكتروني غير صحيحة — مثال: name@gmail.com': 'The email format is not valid — e.g. name@gmail.com',
  'هذا النطاق محجوز للنظام. استخدم بريداً آخر.': 'This domain is reserved by the system. Use another email.',
  'الرقم النقابي طويل جداً (30 محرفاً كحدٍّ أقصى)': 'The syndicate number is too long (30 characters at most)',
  'كلمة المرور يجب أن تكون 8 أحرف على الأقل': 'The password must be at least 8 characters',
  'جارٍ الإنشاء': 'Creating',
  'هذا الرقم مسجَّل مسبقاً. إن كنت قد سجَّلت سابقاً فاستخدم تبويب «تسجيل الدخول» أو «نسيت كلمة المرور».': 'This number is already registered. If you signed up before, use the «Sign in» tab or «Forgot your password?».',
  'هذا البريد مسجَّل مسبقاً. إن كنت قد سجَّلت سابقاً فاستخدم تبويب «تسجيل الدخول» أو «نسيت كلمة المرور».': 'This email is already registered. If you signed up before, use the «Sign in» tab or «Forgot your password?».',
  'هذا الرقم مسجَّل مسبقاً. إن كنت قد سجَّلت سابقاً فاستخدم تبويب «تسجيل الدخول».': 'This number is already registered. If you signed up before, use the «Sign in» tab.',
  'هذا الرقم أو البريد مسجَّل مسبقاً. إن كنت قد سجَّلت سابقاً فاستخدم تبويب «تسجيل الدخول».': 'This number or email is already registered. If you signed up before, use the «Sign in» tab.',
  'تعذّر إنشاء الحساب': "Couldn't create the account",
  'تم إنشاء الحساب لكن فشل تسجيل طلب التجربة. تواصل مع الدعم.': 'The account was created but the trial request failed. Contact support.',
  'فشل إنشاء الحساب': 'Account creation failed',
  'كلمة المرور ضعيفة جداً': 'The password is too weak',
  'إظهار كلمة السر': 'Show password',
  'إخفاء كلمة السر': 'Hide password',

  /* ── pending ── */
  'SyDent — طلبك قيد المراجعة': 'SyDent — Your request is under review',
  'طلبك قيد المراجعة': 'Your request is under review',
  'تم استلام طلب التجربة بنجاح.': 'Your trial request has been received.',
  'سنقوم بمراجعة طلبك وتفعيل حسابك خلال 24 ساعة.': "We'll review your request and activate your account within 24 hours.",
  'رقم التواصل': 'Contact number',
  'وسيلة التواصل': 'Contact',
  'الخطوات التالية': 'Next steps',
  'سيقوم فريقنا بمراجعة طلبك والتأكد من بياناتك.': 'Our team will review your request and verify your details.',
  'بعد التفعيل، يمكنك تسجيل الدخول مباشرة باستخدام بياناتك.': 'Once activated, you can sign in directly with your details.',
  'تجربة مجانية 30 يوماً — استمتع بكافة الميزات.': 'A 30-day free trial — enjoy every feature.',
  'جرّب تسجيل الدخول': 'Try signing in',

  /* ── reset password ── */
  'SyDent — إعادة تعيين كلمة المرور': 'SyDent — Reset your password',
  'جارٍ التحقّق من رابط إعادة التعيين…': 'Checking the reset link…',
  'كلمة مرور جديدة': 'New password',
  'أدخل كلمة المرور الجديدة (8 أحرف على الأقل).': 'Enter the new password (at least 8 characters).',
  'كلمة المرور الجديدة': 'New password',
  'تأكيد كلمة المرور': 'Confirm password',
  'تحديث كلمة المرور': 'Update password',
  'الرابط غير صالح أو منتهي': 'The link is invalid or expired',
  'قد يكون رابط إعادة التعيين منتهي الصلاحية أو تم استخدامه مسبقاً. يرجى طلب رابط جديد.': 'The reset link may have expired or already been used. Please request a new one.',
  'العودة لتسجيل الدخول': 'Back to sign in',
  'كلمة المرور يجب أن تكون 8 أحرف على الأقل.': 'The password must be at least 8 characters.',
  'كلمتا المرور غير متطابقتين.': "The passwords don't match.",
  'جارٍ التحديث': 'Updating',
  'هذا الحساب مفعّل عليه التحقّق الثنائي. تواصل مع الدعم لإعادة تعيين كلمة المرور.': 'This account uses two-factor verification. Contact support to reset the password.',
  'كلمة المرور الجديدة يجب أن تختلف عن الحالية.': 'The new password must be different from the current one.',
  'كلمة المرور ضعيفة جداً. جرّب كلمة أطول وأقوى.': 'The password is too weak. Try a longer, stronger one.',
  'تعذّر تحديث كلمة المرور. حاول مرة أخرى أو اطلب رابطاً جديداً.': "Couldn't update the password. Try again or request a new link."
};

/* Text assembled from numbers at runtime. Each entry: [regex on the whitespace-collapsed text, replacement]. */
window.SyI18nPatterns = [
  [/^دفعة · (.+?) ل\.س(.*)$/, 'Payment · $1 SYP$2'],
  [/^وفّر ~(\d+)%$/, 'Save ~$1%'],
  [/^حتى (\d+) موظف$/, 'Up to $1 staff'],
  [/^حتى (\d+) مريض$/, 'Up to $1 patients'],
  [/^لمدة (\d+) يوم$/, 'for $1 days'],
  [/^(.+?) \/ شهر$/, '$1 / month'],
  [/^(.+?) \/ سنة$/, '$1 / year'],
  [/^(.+?) \/ 3 أشهر$/, '$1 / 3 months'],
  [/^≈ (.+?) \/ شهر$/, '≈ $1 / month'],
  [/^ل\.س \/ (شهر|سنة|3 أشهر)$/, function (m, u) { return 'SYP / ' + ({ 'شهر': 'month', 'سنة': 'year', '3 أشهر': '3 months' })[u]; }],
  [/^غير متاح \((.+?) · (.+?)\)$/, 'Not available ($1 · $2)'],
  [/^تُطبَّع إلى (.+)$/, 'normalised to $1']
];

/* ── Phase 2: the side menu, shared shell (banners, sync, modals, staff switch) and the dashboard ── */
Object.assign(window.SyI18nDict, {
  /* side menu */
  'السريري': 'Clinical',
  'التصوير الشعاعي': 'Imaging',
  'أرشيف الأشعة': 'X-ray archive',
  'الصور السريرية': 'Clinical photos',
  'قريباً': 'Soon',
  'قريباً — هذا القسم قيد التجهيز': 'Soon — this section is being prepared',
  'مركز التعلّم': 'Learning center',
  'المساعد الذكي': 'AI assistant',
  'ثبّت التطبيق على جهازك': 'Install the app on your device',
  'طبيب أسنان': 'Dentist',
  'دكتور': 'Doctor',
  'جارٍ التحميل…': 'Loading…',
  'جارٍ تحميل مواعيد هذه الفترة': 'Loading this period’s appointments',   /* ⏳ … تبقى حولها (السطرُ الحيّ بالمواعيد) */
  'تعذّر تحميل مواعيد هذه الفترة — تحقّق من الاتصال': 'Could not load this period’s appointments — check the connection',
  'جارٍ التحميل...': 'Loading...',
  'القائمة': 'Menu',
  'المالك': 'Owner',
  'الطبيب': 'Doctor',
  'السكرتيرة': 'Secretary',
  'الكل': 'All',
  'تواصل معنا عبر واتساب': 'Contact us on WhatsApp',
  'تم إيقاف حسابك': 'Your account has been suspended',
  'تسجيل الخروج': 'Sign out',
  'شكراً لتسجيلك في SyDent. سيتم مراجعة طلبك وتفعيل حسابك قريباً.': 'Thank you for signing up to SyDent. Your request will be reviewed and your account activated soon.',
  'للاستفسار أو تجديد الاشتراك، تواصل معنا عبر واتساب.': 'For questions or to renew your subscription, contact us on WhatsApp.',
  'للاستفسار أو تجديد الاشتراك، يُرجى مراجعة إدارة المنصة.': 'For questions or to renew your subscription, please contact the platform team.',
  'هل تريد تسجيل الخروج؟': 'Do you want to sign out?',
  'جارٍ الخروج…': 'Signing out…',
  'أزرار عائمة': 'Floating buttons',
  'تحديث الصفحة': 'Refresh the page',
  /* team messages */
  'الرسائل الداخلية': 'Team messages',
  'تأكيد الكل ✓': 'Acknowledge all ✓',
  'تأكيد الكل': 'Acknowledge all',
  'المريض التالي جاهز': 'Next patient is ready',
  'المريض وصل': 'The patient has arrived',
  'تعال للاستقبال': 'Come to reception',
  'أحتاج مساعدة': 'I need help',
  'إرسال': 'Send',
  'تم ✓': 'Done ✓',
  'تم': 'Done',
  'لا رسائل بعد — استخدم الأزرار الجاهزة أعلاه للتنسيق السريع.': 'No messages yet — use the ready buttons above for quick coordination.',
  'اكتب رسالة قصيرة…': 'Write a short message…',
  'صوت التنبيه مفعّل — انقر للكتم': 'Alert sound on — click to mute',
  'صوت التنبيه مكتوم — انقر للتفعيل': 'Alert sound muted — click to turn on',
  'هذا الحساب غير نشط — لا يمكن الإرسال': 'This account is inactive — sending is not possible',
  'المستخدم': 'User',
  'تم إرسال الرسالة': 'Message sent',
  'تعذّر إرسال الرسالة — حاول مجدداً': "Couldn't send the message — try again",
  'تعذّر التأكيد': "Couldn't acknowledge",
  'تم تأكيد': 'Acknowledged',
  'رسائل': 'messages',
  'رسالة جديدة من': 'New message from',
  /* portal & booking notices in the menu */
  'طلبات من بوابة المريض:': 'Patient portal requests:',
  'وطلبات حجز:': 'and booking requests:',
  'طلبات حجز بانتظار التأكيد:': 'Booking requests awaiting confirmation:',
  'استمارات بانتظار المراجعة — اضغط لعرضها': 'Forms awaiting review — click to view',
  'وصلت استمارة مريض جديدة — افتح بطاقته لمراجعتها': 'A new patient form arrived — open their card to review it',
  /* generic modal + shell */
  'تأكيد': 'Confirm',
  'إدخال': 'Input',
  'تنبيه': 'Notice',
  'حفظ': 'Save',
  'تعديل': 'Edit',
  'إخفاء': 'Hide',
  'تبديل المستخدم': 'Switch user',
  'تجديد الاشتراك': 'Renew subscription',
  'هذه الميزة غير متاحة في خطتك': "This feature isn't available on your plan",
  'هذه الميزة غير متاحة في خطتك الحالية.': "This feature isn't available on your current plan.",
  'للترقية والوصول لكل الميزات، تواصل معنا.': 'To upgrade and unlock every feature, contact us.',
  'العودة للوحة التحكم': 'Back to the dashboard',
  'العودة للصفحة الرئيسية': 'Back to the home page',
  'لا تملك صلاحية': "You don't have permission",
  'بدون PIN': 'No PIN',
  'تبديل الموظف': 'Switch staff member',
  'أدخل رقم سرّ الموظف:': "Enter the staff member's PIN:",
  'تبديل': 'Switch',
  'لا يوجد أطباء — أضف طبيباً من صفحة الأطباء أولاً.': 'No doctors — add a doctor from the doctors page first.',
  'أدخل PIN للتأكيد:': 'Enter the PIN to confirm:',
  'حسابك معطّل من قِبَل المالك.': 'Your account has been disabled by the owner.',
  'اختيار اللون': 'Choose a colour',
  'شبكة': 'Grid',
  'طيف': 'Spectrum',
  'شرائح': 'Sliders',
  'اختيار': 'Select',
  'التخزين:': 'Storage:',
  'امتلأت المساحة — احذف ملفات لا تحتاجها أو': "Storage is full — delete files you don't need or",
  'رقِّ الخطة': 'upgrade your plan',
  'اقتربت من سقف خطتك': "You're close to your plan's limit",
  'حُفظت الدفعة بلا اتصال — ستُرفع تلقائياً عند عودة الإنترنت': 'The payment was saved offline — it will upload automatically when the internet is back',
  'حُفظ بلا اتصال — سيُرفع تلقائياً عند عودة الإنترنت': 'Saved offline — it will upload automatically when the internet is back',
  'لا يوجد اتصال بالإنترنت — العملية تتطلب اتصالاً': 'No internet connection — this action needs a connection',
  'لا يمكن تنفيذ العملية بلا إنترنت — أعد المحاولة عند عودة الاتصال': "This can't be done offline — try again when the connection is back",
  'اشتراكك منتهٍ — الحساب للقراءة فقط. جدّد الاشتراك لتتمكّن من الإضافة والتعديل.': 'Your subscription has ended — the account is read-only. Renew to add and edit again.',
  'اشتراكك منتهٍ — الحساب للقراءة فقط. جدّد الاشتراك لتتمكّن من الإضافة والتعديل': 'Your subscription has ended — the account is read-only. Renew to add and edit again',
  'انتهت فترة التجربة — جدّد الاشتراك للمتابعة.': 'The trial has ended — renew to continue.',
  'انتهت فترة التجربة': 'The trial has ended',
  'اشتراك العيادة منتهٍ': "The clinic's subscription has ended",
  'انتهى اشتراكك': 'Your subscription has ended',
  'تواصل مع مالك العيادة لتفعيل الاشتراك والمتابعة.': 'Contact the clinic owner to activate the subscription and continue.',
  'الحساب الآن للقراءة فقط ومتاحٌ لمالك العيادة وحده. تواصل مع المالك لتجديد الاشتراك.': 'The account is now read-only and open to the clinic owner only. Contact the owner to renew.',
  'لتجديد اشتراكك والاستمرار باستخدام SyDent، اختر خطتك من صفحة الاشتراك.': 'To renew and keep using SyDent, choose your plan on the subscription page.',
  'اشتراكك منتهٍ — الحساب للقراءة فقط: التصفّح والتصدير والطباعة متاحة، والإضافة والتعديل متوقفان.': 'Your subscription has ended — the account is read-only: browsing, export and printing work; adding and editing are paused.',
  'جدّد قبلها كي': 'Renew before then so that',
  'لا يُحجب الحساب.': "the account isn't blocked.",
  'لا يتحوّل الحساب للقراءة فقط.': "the account doesn't turn read-only.",
  'خطتك الحالية:': 'Your current plan:',
  'الوضع الحالي (': 'The current role (',
  ') لا يسمح بالوصول إلى هذه الصفحة.': ") can't open this page.",
  '(معطّل)': '(disabled)',
  'موظف': 'Staff member',
  '(محذوف)': '(deleted)',
  'هذا الموظف لم يضبط رقم سر بعد. اطلب من المالك إعداده.': "This staff member hasn't set a PIN yet. Ask the owner to set one.",
  'تم تجاوز عدد المحاولات. أعد المحاولة بعد': 'Too many attempts. Try again in',
  'ثانية.': 'seconds.',
  'القفل غير مفعّل. يمكن التبديل بحرية. لتفعيل القفل، عيّن رقم سر من صفحة الموظفين.': 'The lock is off. You can switch freely. To turn it on, set a PIN on the staff page.',
  'اختر موظفاً أولاً.': 'Choose a staff member first.',
  'هذا الموظف لم يضبط رقم سر بعد.': "This staff member hasn't set a PIN yet.",
  'لم يتم تعيين رقم سر لهذا الموظف.': 'No PIN has been set for this staff member.',
  'رقم السر يجب أن يكون 4-6 أرقام.': 'The PIN must be 4–6 digits.',
  'رقم سر خاطئ. متبقّي': 'Wrong PIN. Remaining:',
  'محاولات.': 'attempts.',
  'تبديل إلى الموظف:': 'Switch to staff member:',
  /* نسيان رقم سرّ المالك — نافذة تبديل الموظف */
  'نسيت رقم سرّ المالك؟': "Forgot the owner's PIN?",
  'استعادة وضع المالك': 'Get owner mode back',
  'سجّل الخروج، ثم ادخل من جديد بكلمة مرور الحساب. بعد الدخول يعود هذا الجهاز لوضع المالك، وتُفتح نافذة تعيين رقم سرّ جديد.': "Sign out, then sign in again with the account password. After you sign in, this device goes back to owner mode and the window for setting a new PIN opens.",
  'نسيت كلمة مرور الحساب أيضاً؟ استخدم «نسيت كلمة المرور» في صفحة الدخول.': 'Forgot the account password too? Use «Forgot password» on the sign-in page.',
  'لا تُعطِ كلمة مرور الحساب لأحد من الموظفين: من يعرفها يستطيع العودة لوضع المالك.': "Don't give the account password to any staff member: whoever knows it can switch to owner mode.",
  'تسجيل الخروج والمتابعة': 'Sign out and continue',
  'لم يتم تسجيل الخروج — لم يتغيّر شيء.': "You weren't signed out — nothing changed.",
  'تعذّر بدء الاستعادة — تحقّق من الاتصال وأعد المحاولة.': "Couldn't start the recovery — check the connection and try again.",
  'عاد هذا الجهاز لوضع المالك — عيّن رقم سرّ جديداً': 'This device is back in owner mode — set a new PIN',
  'رجوع': 'Back',
  'القفل غير مفعّل (لا يوجد PIN). يمكن التبديل بحرية. لتفعيل القفل، عيّن PIN من الإعدادات.': 'The lock is off (no PIN). You can switch freely. To turn it on, set a PIN in settings.',
  'اختر طبيباً أولاً.': 'Choose a doctor first.',
  'لم يتم تعيين PIN بعد.': 'No PIN has been set yet.',
  'PIN يجب أن يكون 4-6 أرقام.': 'The PIN must be 4–6 digits.',
  'PIN خاطئ. متبقّي': 'Wrong PIN. Remaining:',
  'يمكنك تصفّح البيانات للقراءة فقط — تسجيل الجلسات والدفعات والمواعيد معطّل.': 'You can browse the data read-only — recording sessions, payments and appointments is disabled.',
  'الرجاء التواصل مع المالك لإعادة التفعيل.': 'Please contact the owner to reactivate.',
  'معطّل — حسابك غير نشط حالياً': 'Disabled — your account is currently inactive',
  'عيادة': 'Clinic',
  'إخفاء كلمة السر': 'Hide password',
  'المزامنة متوقفة حتى تجديد الاشتراك — لن يُحذف شيء مما سجّلته': "Sync is paused until you renew — nothing you recorded will be deleted",
  'بانتظار المزامنة:': 'Waiting to sync:',
  'تحتاج مراجعة': 'need review',
  'بانتظار تجديد الاشتراك': 'waiting for renewal',
  'تمت مزامنة': 'Synced',
  'عملية بنجاح': 'operations',
  'عملية لم تُرفع — اضغط شارة المزامنة للمراجعة': "operations weren't uploaded — tap the sync badge to review",
  'عمليات لم تُرفع': 'Operations not uploaded',
  'سُجّلت بلا اتصال ورفضها الخادم عند الرفع. اختر عملية لإعادة المحاولة أو لحذفها.': 'Recorded offline and rejected by the server on upload. Pick one to retry or delete it.',
  'تعديل موعد': 'Appointment edit',
  'حذف موعد': 'Appointment deletion',
  'السجل المرتبط بها حُذف من جهاز آخر': 'the record it belongs to was deleted from another device',
  'تتعارض مع سجل موجود على الخادم': 'it conflicts with a record already on the server',
  'لا صلاحية لتنفيذها': 'no permission to perform it',
  'رفض الخادم بياناتها': 'the server rejected its data',
  'تعذّر رفعها': 'it could not be uploaded',
  'سُجّلت': 'Recorded',
  'إعادة المحاولة': 'Retry',
  'تُرفع الآن من جديد': 'Uploads again now',
  'حذف العملية': 'Delete the operation',
  'تُحذف من هذا الجهاز ولا تُرفع': 'Removed from this device and never uploaded',
  'حذف هذه العملية نهائياً؟ لن تُرفع إلى الخادم.': 'Delete this operation permanently? It will not be uploaded to the server.',
  'تم رفع العملية': 'The operation was uploaded',
  'لم تُرفع العملية — ما زال الخادم يرفضها': 'Not uploaded — the server still rejects it',
  'حُذفت العملية': 'Operation deleted',
  'تعديل بطاقة مريض': 'Patient card edit',
  'عُدّلت بطاقة المريض من جهاز آخر بعد تعديلك': "the patient's card was changed from another device after your edit",
  'حُذف المريض من جهاز آخر': 'the patient was deleted from another device',
  'تبقى البطاقة كما هي على الخادم': 'The card stays as it is on the server',
  'قفل التطبيق على هذا الجهاز': 'App lock on this device',
  'يطلب رمزاً عند فتح التطبيق وبعد مدة خمول — على هذا الجهاز فقط': 'Asks for a code when the app opens and after a period of inactivity — on this device only',
  'مفعّل على هذا الجهاز': 'On for this device',
  'قفل التطبيق': 'App lock',
  'التطبيق مقفل': 'The app is locked',
  'أدخل رمز القفل للمتابعة': 'Enter the lock code to continue',
  'رمز القفل': 'Lock code',
  'فتح': 'Unlock',
  'رمز غير صحيح': 'Wrong code',
  'الرمز من 4 إلى 6 أرقام': 'The code is 4 to 6 digits',
  'محاولات كثيرة — انتظر دقيقة ثم أعد المحاولة': 'Too many attempts — wait a minute and try again',
  'نسيت الرمز؟ تسجيل الخروج': 'Forgot the code? Sign out',
  'رمز قفل جديد من 4 إلى 6 أرقام': 'New lock code, 4 to 6 digits',
  'أعد إدخال الرمز للتأكيد': 'Enter the code again to confirm',
  'الرمزان غير متطابقين': "The two codes don't match",
  'مدة الخمول قبل القفل': 'Inactivity before locking',
  'دقيقة واحدة': '1 minute',
  '5 دقائق': '5 minutes',
  '15 دقيقة': '15 minutes',
  '30 دقيقة': '30 minutes',
  'تم تفعيل قفل التطبيق على هذا الجهاز': 'App lock is on for this device',
  'تعذّر تفعيل القفل على هذا المتصفح': "The lock couldn't be turned on in this browser",
  'القفل مفعّل على هذا الجهاز': 'The lock is on for this device',
  'قفل الآن': 'Lock now',
  'تغيير مدة الخمول': 'Change the inactivity period',
  'إيقاف القفل': 'Turn the lock off',
  'يتطلب رمز القفل الحالي': 'Needs the current lock code',
  'تم حفظ مدة الخمول': 'Inactivity period saved',
  'أدخل رمز القفل الحالي': 'Enter the current lock code',
  'تم إيقاف قفل التطبيق': 'App lock turned off',
  'متابعة': 'Continue',
  'سُجّلت بلا اتصال وتُرفع تلقائياً عند عودة الإنترنت.': 'Recorded offline; they upload automatically when the internet is back.',
  'بانتظار الرفع': 'Waiting to upload',
  'عُدّل الموعد من جهاز آخر بعد تعديلك': 'the appointment was changed from another device after your edit',
  'حُذف الموعد من جهاز آخر': 'the appointment was deleted from another device',
  'تطبيق تعديلي': 'Apply my edit',
  'يُكتب فوق ما عُدّل من الجهاز الآخر': 'Overwrites what the other device changed',
  'يبقى الموعد كما هو على الخادم': 'The appointment stays as it is on the server',
  'مضى أكثر من 14 يوماً بلا اتصال — اتصل بالإنترنت لعرض البيانات': 'More than 14 days without a connection — connect to the internet to view the data',
  'الشبكة بطيئة — ما زال الحفظ جارياً': 'The network is slow — still saving',
  'الشبكة لا تستجيب — لم يتأكد الحفظ، أعد المحاولة': 'The network is not responding — the save was not confirmed, try again',
  'عمليات لم تُرفع بعد': 'Operations not uploaded yet',
  'لديك عمليات سُجّلت بلا اتصال ولم تُرفع إلى الخادم بعد.': "You have operations recorded offline that haven't been uploaded to the server yet.",
  'الخروج لا يحذفها: تبقى محفوظة على هذا الجهاز وتُرفع تلقائياً عند دخولك بهذا الحساب من جديد.': 'Signing out does not delete them: they stay saved on this device and upload automatically when you sign in to this account again.',
  'البقاء': 'Stay',
  'خروج': 'Sign out',
  'تمت مزامنة الدفعات — يكتمل التوزيع عند فتح ملف المريض': 'Payments synced — allocation completes when the patient file is opened',
  'يوم واحد': '1 day',
  'يومين': '2 days',
  'أيام': 'days',
  'يوماً': 'days',
  'يوم': 'day',
  'ثانية': 'seconds',
  'دقيقة': 'minute',
  'أصفر': 'Yellow', 'برتقالي': 'Orange', 'أحمر': 'Red', 'بنفسجي': 'Purple', 'أزرق': 'Blue', 'سماوي': 'Cyan', 'أخضر': 'Green', 'ليموني': 'Lime', 'رمادي': 'Grey',
  'يتأخّر عن مواعيده': 'Often late',
  'عناية خاصة': 'Special care',
  'دليل هذا القسم': 'Guide to this section',
  /* dashboard: header + onboarding */
  'SyDent — نظام إدارة عيادات الأسنان': 'SyDent — Dental clinic management system',
  'تواصل معنا للتجديد': 'Contact us to renew',
  'جدّد فوراً': 'Renew now',
  'جدّد الآن': 'Renew now',
  'نسخة احتياطية': 'Backup',
  'مريض جديد': 'New patient',
  'إعدادات العيادة': 'Clinic settings',
  'الأطباء': 'Dentists',
  'الكراسي': 'Chairs',
  'أنواع المواعيد': 'Appointment types',
  'كتالوج العلاجات': 'Treatment catalogue',
  'حزم العلاجات': 'Treatment bundles',
  'سجل الأسعار': 'Price history',
  'ترقيم المرضى': 'Patient numbering',
  'استمارات المرضى': 'Patient forms',
  'روابط بوابة المريض': 'Patient portal links',
  'قوالب الموافقات': 'Consent templates',
  'موافقات المرضى': 'Patient consents',
  'حجوزات الجدول': 'Schedule blocks',
  'إجازات الموظفين': 'Staff leaves',
  'طلبات الحجز': 'Booking requests',
  'طلبات البوابة': 'Portal requests',
  'الجلسات': 'Sessions',
  'الدفعات': 'Payments',
  'توزيع الدفعات': 'Payment allocation',
  'خطط التقسيط': 'Instalment plans',
  'تسويات الحسابات': 'Account adjustments',
  'حالة الأسنان': 'Teeth status',
  'سجل الأسنان': 'Teeth history',
  'فحوص اللثة': 'Perio exams',
  'قياسات اللثة': 'Perio measurements',
  'قوالب الملاحظات': 'Note templates',
  'قوالب الوصفات': 'Prescription templates',
  'الوصفات': 'Prescriptions',
  'بنود الوصفات': 'Prescription items',
  'قوالب ما بعد العلاج': 'Post-treatment templates',
  'تعليمات ما بعد العلاج': 'Post-treatment instructions',
  'قوالب الزرعات': 'Implant templates',
  'سجل الزرعات': 'Implant log',
  'الاستدعاءات': 'Recalls',
  'رسائل المرضى': 'Patient messages',
  'ملفات المرضى': 'Patient files',
  'قوالب واتساب': 'WhatsApp templates',
  'رسائل الفريق': 'Team messages',
  'قوالب طلبات المخابر': 'Lab order templates',
  'إعادات المخابر': 'Lab redos',
  'دفعات المخابر': 'Lab payments',
  'فئات المصاريف': 'Expense categories',
  'مستحقات الأطباء': 'Dentist payouts',
  'إغلاقات اليوم': 'Day closings',
  'الموردون': 'Suppliers',
  'أصناف المخزون': 'Inventory items',
  'دفعات المخزون': 'Inventory batches',
  'حركات المخزون': 'Inventory movements',
  'طلبيات المخزون': 'Inventory orders',
  'بنود الطلبيات': 'Order lines',
  'استلامات المخزون': 'Inventory receipts',
  'بنود الاستلامات': 'Receipt lines',
  'جرد المخزون': 'Stock counts',
  'بنود الجرد': 'Count lines',
  'مواد العلاجات': 'Treatment materials',
  'النسخة الاحتياطية': 'Backup',
  'نسخة احتياطية من بيانات العيادة: تنزيل ملف Excel جديد أو فحص ملف سابق': "Backup of the clinic's data: download a new Excel file or check an earlier one",
  'الملف يحوي بيانات العيادة بلا الصور والأشعة. استرجاع البيانات من ملف يتم عن طريق الدعم.': "The file holds the clinic's data without photos and X-rays. Restoring data from a file is done through support.",
  'تنزيل نسخة جديدة': 'Download a new backup',
  'ملف Excel يُحفظ على هذا الجهاز': 'An Excel file saved to this device',
  'فحص ملف نسخة': 'Check a backup file',
  'يعرض تاريخه ومحتواه وما ينقص منه الآن — بلا أي تعديل': 'Shows its date, what it holds and what is missing now — changes nothing',
  'هذا الملف ليس نسخة احتياطية من SyDent.': "This file isn't a SyDent backup.",
  'اختر الملف الذي نزّلته من زر «نسخة احتياطية» (sydent-backup-….xlsx).': 'Choose the file you downloaded from the «Backup» button (sydent-backup-….xlsx).',
  'هذا الملف نسخة من حساب عيادة أخرى، فلا يُقارَن ببيانات هذا الحساب.': "This file is a backup of another clinic's account, so it can't be compared with this account's data.",
  'نتيجة فحص الملف': 'File check result',
  'الملف معدَّل أو تالف: محتواه لا يطابق ورقة الملاحظات': "The file was edited or is damaged: its content doesn't match its notes sheet",
  'تعذّرت المقارنة مع المنصة': "Couldn't compare with the platform",
  'كل صفوف الملف موجودة الآن بالمنصة': 'Every row in the file is on the platform now',
  'لاسترجاع الناقص تواصل مع الدعم وأرسل لهم هذا الملف.': 'To restore what is missing, contact support and send them this file.',
  'الفحص للقراءة فقط — لم يتغيّر شيء.': 'The check is read-only — nothing was changed.',
  'تعذّر فحص الملف — تحقق من الاتصال وحاول مجدداً': "Couldn't check the file — check your connection and try again",
  'نزّلت النسخة الاحتياطية — احفظ الملف بمكان آمن': 'Backup downloaded — keep the file somewhere safe',
  'تعذّر إنشاء النسخة الاحتياطية — حاول مجدداً': "Couldn't create the backup — try again",
  'الملف الذي نزل ليس نسخة احتياطية صالحة — احذفه وحاول مجدداً': "The file that downloaded isn't a valid backup — delete it and try again",
  'الملف يحوي بيانات العيادة بلا الصور والأشعة. «فحص ملف نسخة» يبيّن ما ينقص الآن، ومنه تسترجع الناقص.': "The file holds the clinic's data without photos and X-rays. «Check a backup file» shows what is missing now, and lets you restore it.",
  'يعرض تاريخه ومحتواه وما ينقص منه الآن، ثم تختار هل تسترجع الناقص': 'Shows its date, what it holds and what is missing now, then you choose whether to restore it',
  'استرجاع الناقص': 'Restore what is missing',
  'تختار ما يُسترجع — لا يُحذف ولا يُعدَّل أي شيءٍ موجود': 'You choose what comes back — nothing that exists is deleted or changed',
  'لا يُحذف ولا يُعدَّل أي شيءٍ موجود — يُضاف الناقص فقط.': 'Nothing that exists is deleted or changed — only what is missing is added.',
  'نتيجة الاسترجاع': 'Restore result',
  'الاشتراك للقراءة فقط، فلا يُسترجع الناقص الآن — جدِّد الاشتراك ثم أعد الفحص.': 'The subscription is read-only, so nothing can be restored now — renew it, then check the file again.',
  'ما الذي يُسترجع؟': 'What should come back?',
  'الأرقام عددُ الصفوف الناقصة الآن. الجلسات والدفعات وتوزيعها والتقسيط والتسويات تُسترجع معاً.': 'The numbers are the rows missing now. Sessions, payments, their allocation, instalments and adjustments come back together.',
  'لم يُسترجع أي صف': 'No rows were restored',
  'لم يُحذف ولم يُعدَّل أي شيءٍ موجود.': 'Nothing that exists was deleted or changed.',
  'الملف مختومٌ ولم يُعدَّل — تستطيع استرجاع الناقص منه بزر «↩️ استرجاع الناقص».': 'The file is sealed and unedited — you can restore what is missing with «↩️ Restore what is missing».',
  'الملف غير مختوم (أقدم من ختم الحماية أو معدَّل)، فلا يُسترجع منه هنا. لاسترجاع الناقص تواصل مع الدعم وأرسل لهم هذا الملف.': "The file isn't sealed (older than the protection seal, or edited), so it can't be restored from here. To restore what is missing, contact support and send them this file.",
  'نزّلت النسخة الاحتياطية، لكن تعذّر ختمها — الاسترجاع منها يكون عن طريق الدعم': "Backup downloaded, but it couldn't be sealed — restoring from it goes through support",
  'توقف الاسترجاع قبل نهايته لأن الاشتراك للقراءة فقط — ما استُرجع بقي.': 'The restore stopped before the end because the subscription is read-only — what was restored stays.',
  'توقف الاسترجاع قبل نهايته (تعذّر الاتصال) — ما استُرجع بقي، وإعادة المحاولة آمنة.': "The restore stopped before the end (couldn't connect) — what was restored stays, and trying again is safe.",
  'بحث عن مريض…': 'Search for a patient…',
  'بحث عن مريض': 'Search for a patient',
  'اسم عيادتك حالياً:': 'Your clinic is currently named:',
  '. هل هذا صحيح؟': '. Is that right?',
  'نعم، احتفظ': 'Yes, keep it',
  'تأكيد اسم العيادة': 'Confirm the clinic name',
  'أهلاً بك في SyDent!': 'Welcome to SyDent!',
  'أنت على بُعد دقائق من إدارة عيادتك بسهولة. دعنا نُجهّز كل شيء:': "You're minutes away from running your clinic with ease. Let's set everything up:",
  'أضف اسم عيادتك': 'Add your clinic name',
  'أضف أول مريض': 'Add your first patient',
  '30 ثانية': '30 seconds',
  'احجز أول موعد': 'Book your first appointment',
  'سجّل أول جلسة وفاتورة': 'Record your first session and invoice',
  'قائمة الإعداد الترحيبية': 'Welcome setup checklist',
  /* dashboard: cards */
  'اليوم في العيادة': 'Today at the clinic',
  'المستحقات على المرضى': 'Patient balances due',
  'لا توجد مستحقات': 'No balances due',
  'لا توجد بيانات': 'No data',
  'أضف مريضاً': 'Add a patient',
  'مسدّد': 'Paid',
  'متبقي': 'Remaining',
  'دفع مقدم': 'Prepaid',
  'هذا الشهر': 'this month',
  'نبض اليوم': "Today's pulse",
  'بغرفة الانتظار': 'In the waiting room',
  'غير مؤكد': 'Unconfirmed',
  'المواعيد والمرضى': 'Appointments & patients',
  'اليوم': 'Today',
  'غداً': 'Tomorrow',
  'أمس': 'Yesterday',
  'المرضى الأكثر نشاطاً': 'Most active patients',
  'ملخّص أمس': "Yesterday's summary",
  'الإنتاج مقابل الهدف': 'Production vs goal',
  'يحتاج إلى متابعة': 'Needs follow-up',
  'تنبيهات تحتاج انتباهك': 'Alerts that need your attention',
  'لا توجد طلبات مخابر نشطة': 'No active lab orders',
  'إضافة طلب': 'Add an order',
  'تعذّر تحميل ملخّص أمس': "Couldn't load yesterday's summary",
  'تعذّر تحميل الإنتاج مقابل الهدف': "Couldn't load production vs goal",
  'تعذّر تحميل الفجوات': "Couldn't load the gaps",
  'تم التذكير': 'Reminded',
  'أرسل تذكير': 'Send a reminder',
  'الكل مؤكد': 'All confirmed',
  'الموعد مؤكَّد': 'The appointment is confirmed',
  'لم يؤكّد المريضُ موعده بعد — اتصل به أو أرسل تذكيراً': "The patient hasn't confirmed yet — call them or send a reminder",
  'موعد اليوم بدون تذكير': "Today's appointment has no reminder",
  'فتح الموعد': 'Open the appointment',
  'آخر تذكير:': 'Last reminder:',
  'لا توجد مواعيد اليوم': 'No appointments today',
  'لا مواعيد': 'No appointments',
  'متبقية': 'remaining',
  'وصل': 'Arrived',
  'جلس': 'Seated',
  'خرج': 'Left',
  'لا أحد ينتظر حالياً': 'Nobody is waiting right now',
  'المواعيد القادمة': 'Upcoming appointments',
  'تعذّر تسجيل الوقت — تحقّق من الاتصال وأعد المحاولة': "Couldn't record the time — check the connection and try again",
  'تعذّر تسجيل الوقت — يلزم تحديث قاعدة البيانات (Gap 6)': "Couldn't record the time — a database update is needed (Gap 6)",
  'إنهاء الموعد': 'End the appointment',
  'طلب مخبر': 'Lab order',
  'طلب آخر': 'Another order',
  'طلبات المخبر': 'Lab orders',
  'تم تسليم': 'Delivered',
  'تعذّر تحديث': "Couldn't update",
  'طلب': 'order',
  '(وتأكّد الموعد)': '(and the appointment is confirmed)',
  'تم التسليم للمخبر': 'Sent to the lab',
  'تم الاستلام من المخبر': 'Received from the lab',
  'تم الفحص': 'Checked',
  'إعادة': 'Redo',
  'متأخر': 'Late',
  'استحقاق:': 'Due:',
  'لم تُسلَّم للمخبر بعد': 'Not handed to the lab yet', 'سُجّل:': 'Registered:', 'عرضها': 'View',   /* v1176: الطلباتُ غير المُرسَلة بلوحة التحكم */
  '[غرفة]': '[room]',
  '[غرفة محذوفة]': '[deleted room]',
  'علاج': 'treatment',
  'علاج آخر': 'other treatment',
  'لا جلسات': 'no sessions',
  'جلسة واحدة': '1 session',
  'جلستان': '2 sessions',
  'جلسات': 'sessions',
  'جلسة': 'session',
  'موعد واحد': '1 appointment',
  'موعدان': '2 appointments',
  'مواعيد': 'appointments',
  'موعداً': 'appointments',
  'موعد': 'appointment',
  'مريض': 'patient',
  'مريضاً': 'patients',
  'مرضى': 'patients',
  'تحت العلاج': 'Under treatment',
  'جديد': 'New',
  'اليوم أو يوم العمل القادم': 'Today or the next working day',
  'فجوات قابلة للتعبئة': 'Gaps you can fill',
  'حدّد ساعات العمل بالإعدادات (قسم الحجز) لحساب الفجوات —': 'Set working hours in settings (booking section) to find gaps —',
  'الإعدادات ←': 'Settings →',
  'ينتظرون موعداً أبكر': 'Waiting for an earlier slot',
  'علاج معتمد بلا موعد': 'Approved treatment with no appointment',
  'لا أحد بقائمة الانتظار ولا علاجاتٍ معتمدة بلا موعد': 'Nobody on the waiting list and no approved treatment without an appointment',
  'احجز موعداً جديداً بهذا الوقت': 'Book a new appointment at this time',
  'اليوم — بقية الدوام': 'Today — rest of the day',
  'يوم العمل القادم': 'Next working day',
  'لا فجوات ببقية اليوم': 'No gaps for the rest of the day',
  'اليوم ممتلئ': 'Today is full',
  'احجز': 'Book',
  'قدّمه لـ': 'Move it to',
  'بند': 'item',
  'إشغال': 'Occupancy',
  'اسحب لعرض اليوم كامل': 'drag to see the whole day',
  'طلب مخبر متأخر': 'Late lab order',
  'افتح المخابر لمتابعة الطلبات': 'Open labs to follow up the orders',
  'صنف منخفض أو نافد': 'item low or out of stock',
  'غيره': 'others',
  'استمارة مريض بانتظار المراجعة': 'patient form awaiting review',
  '— افتح البطاقة واعتمدها': '— open the card and approve it',
  'اشتراكك ينتهي خلال': 'Your subscription ends in',
  '. جدّد الآن لتجنّب أي انقطاع —': '. Renew now to avoid any interruption —',
  'تفاصيل الاشتراك': 'Subscription details',
  'تنتهي تجربتك خلال': 'Your trial ends in',
  'اشتراكك السنوي ينتهي خلال': 'Your yearly subscription ends in',
  'اشتراكك الربعي ينتهي خلال': 'Your quarterly subscription ends in',
  'اشتراكك الشهري ينتهي خلال': 'Your monthly subscription ends in',
  /* yesterday */
  'لا نشاط مسجّل — لا جلسات ولا دفعات ولا مواعيد': 'No activity recorded — no sessions, payments or appointments',
  'كشف ذلك اليوم كاملاً': 'Full statement for that day',
  'آخر يوم عمل —': 'Last working day —',
  'أمس —': 'Yesterday —',
  'الإنتاج': 'Production',
  'جلسة منجزة': 'completed session',
  'المقبوضات': 'Collections',
  'دفعة': 'payment',
  'الخارج': 'Outflow',
  'مصروفات · مخابر · رواتب · استردادات': 'Expenses · labs · salaries · refunds',
  'الصندوق': 'Cash drawer',
  'ذلك اليوم': 'that day',
  'غير مُقفَل': 'not closed',
  '— أقفله': '— close it',
  'دخل مالٌ': 'Money came in',
  'الصندوق مُقفَل — مطابق': 'Drawer closed — matches',
  'الصندوق مُقفَل — فرق': 'Drawer closed — difference',
  'المعدود': 'Counted',
  'لا جلسات منجزة ولا دفعات': 'No completed sessions or payments',
  'أُنجز': 'done',
  'غاب': 'no-show',
  'أُلغي': 'cancelled',
  'لم تُختم': 'not closed out',
  'مواعيدُ لم يُسجَّل لها حضورٌ ولا خروج ولا غياب': 'Appointments with no arrival, departure or no-show recorded',
  'المواعيد': 'Appointments',
  'مرضى جدد': 'New patients',
  /* goal */
  'حدّد هدفاً شهرياً': 'Set a monthly goal',
  'المقبوض اليوم': 'Collected today',
  'قيمة متوقّعة — تقديرية من أسعار العلاجات، ليست مقبوضاً': 'Expected value — estimated from treatment prices, not collected',
  'لا مواعيد مسعَّرة بهذه العملة': 'No priced appointments in this currency',
  'على الوتيرة': 'On pace',
  'دون الوتيرة': 'Behind pace',
  'يوم عمل': 'working day',
  'بلا تسعير': 'unpriced',
  'اليوم · الشهر': 'Today · Month',
  'لا مواعيدَ مسعَّرة اليوم ولا إنتاجَ بالشهر بعد —': 'No priced appointments today and no production this month yet —',
  /* huddle flags */
  'سكري': 'Diabetes', 'ضغط دم': 'Hypertension', 'أمراض قلب': 'Heart disease', 'مميعات دم': 'Blood thinners', 'حمل / إرضاع': 'Pregnancy / nursing', 'ربو': 'Asthma',
  'أدوية هشاشة العظام (بيسفوسفونات)': 'Osteoporosis drugs (bisphosphonates)', 'نزيف يصعب إيقافه': 'Bleeding that is hard to stop', 'مرض معدٍ (التهاب كبد وغيره)': 'Infectious disease (hepatitis and others)',
  'صرع': 'Epilepsy', 'غدة درقية': 'Thyroid', 'أمراض كلى / كبد': 'Kidney / liver disease', 'مدخّن': 'Smoker',
  'بنسلين': 'Penicillin', 'لاتكس': 'Latex', 'مخدر موضعي': 'Local anaesthetic', 'أسبرين / مسكنات': 'Aspirin / painkillers', 'لا يوجد': 'None',
  'تحذير طبي': 'Medical warning',
  'حساسية': 'Allergy',
  'بند مخطّط': 'planned item', 'بندان مخطّطان': '2 planned items', 'بنود مخطّطة': 'planned items', 'بنداً مخطّطاً': 'planned items',
  'رصيدٌ مستحق على المريض — حصّله قبل أن يجلس على الكرسي': 'The patient has a balance due — collect it before they sit in the chair',
  'غير مجدول': 'Not scheduled',
  'من خطته المعتمدة بلا موعد — اعرض عليه حجزها اليوم': 'of their approved plan has no appointment — offer to book it today',
  'خيارات لم تُعتمد': 'Options not approved',
  'خطةُ العلاج بخياراتٍ بديلة (أ/ب/ج) لم يُعتمد منها شيء بعد': 'The treatment plan has alternatives (A/B/C) and none is approved yet',
  'أول زيارة: لا جلساتَ مسجّلة ولا مواعيدَ منتهية بآخر 12 شهراً': 'First visit: no sessions recorded and no completed appointments in the last 12 months',
  'عيد ميلاده اليوم': 'Birthday today',
  'هنّئه — عيدُ ميلاد المريض اليوم': "Congratulate them — it's the patient's birthday today",
  'فحص دوري مستحق': 'Check-up due',
  'آخر جلسة مكتملة': 'Last completed session',
  'مراقبة مستحقة': 'Watch due',
  'مراقبة': 'Watch',
  'أسنان تحت المراقبة — أعد فحصها اليوم:': 'Teeth under watch — re-examine them today:',
  'رصيد': 'Balance',
  'بلا موعد': 'no appointment',
  'الأسرة': 'Family',
  'أفرادُ أسرته:': 'Family members:',
  'رسم عدم الحضور': 'No-show fee',
  'عدم حضور': 'No-show',
  'إلغاء بلا بديل': 'Cancelled without rebooking',
  'التزام المريض:': 'Patient reliability:',
  '— يُستحسن تأكيدٌ مسبق أو عربون.': '— a prior confirmation or a deposit is advisable.',
  /* sched blocks */
  'استراحة': 'Break', 'إجازة': 'Leave', 'اجتماع': 'Meeting', 'انقطاع كهرباء': 'Power cut', 'محجوز لنوع': 'Reserved for a type', 'يومٌ كامل': 'Full day',
  /* weekdays + months */
  'الأحد': 'Sunday', 'الاثنين': 'Monday', 'الثلاثاء': 'Tuesday', 'الأربعاء': 'Wednesday', 'الخميس': 'Thursday', 'الجمعة': 'Friday', 'السبت': 'Saturday',
  'كانون الثاني': 'January', 'شباط': 'February', 'آذار': 'March', 'نيسان': 'April', 'أيار': 'May', 'حزيران': 'June', 'تموز': 'July', 'آب': 'August', 'أيلول': 'September', 'تشرين الأول': 'October', 'تشرين الثاني': 'November', 'كانون الأول': 'December',
  /* AI hub */
  'ملخّص اليوم': "Today's summary",
  'اسأل بياناتك': 'Ask your data',
  'منشور توعوي': 'Awareness post',
  'قراءة سريعة لليوم من نفس أرقام اللوحة حرفياً — الأرقام تُحسب هنا لا عند الذكاء الاصطناعي.': "A quick read of today from the dashboard's own numbers — the numbers are calculated here, not by the AI.",
  'توليد ملخّص اليوم': "Generate today's summary",
  'قراءة سريعة من نفس أرقام اللوحة حرفياً — لا تُحتسب من جديد. تُرسَل أرقام مجمّعة فقط بلا أي اسم مريض، والملخّص للعرض فقط ولا يُحفَظ.': "A quick read from the dashboard's own numbers — nothing is recalculated. Only aggregate numbers are sent, with no patient name, and the summary is shown only, never saved.",
  'اسأل بالعربية عن أرقام عيادتك؛ الجواب يُحسب من محرّكات الشاشات نفسها لا من الذكاء الاصطناعي، وأسماء المرضى لا تغادر متصفحك.': "Ask in Arabic about your clinic's numbers; the answer is calculated by the screens' own engines, not the AI, and patient names never leave your browser. Questions and answers are in Arabic.",
  'اسأل': 'Ask',
  'ماذا أستطيع أن أجيب؟': 'What can I answer?',
  'اكتب سؤالك — مثال: كم موعداً لديّ يوم الخميس؟': 'Type your question in Arabic — e.g. «how many appointments do I have on Thursday?»',
  'منشور جاهز لصفحة العيادة — لا يُرسَل منه أي بيان عن المرضى، والنتيجة مسودّة تراجعها وتعدّلها قبل النشر.': "A ready post for the clinic's page — no patient data is sent, and the result is a draft you review and edit before posting. The post is written in Arabic for your patients.",
  'الموضوع': 'Topic',
  'تسوّس أسنان الأطفال': "Children's tooth decay", 'تحسّس الأسنان': 'Tooth sensitivity', 'نزف اللثة': 'Bleeding gums', 'تبييض الأسنان': 'Teeth whitening', 'تقويم الأسنان': 'Orthodontics',
  'زراعة الأسنان': 'Dental implants', 'التنظيف الدوري': 'Regular cleaning', 'رائحة الفم': 'Bad breath', 'العناية بعد القلع': 'Care after extraction', 'صحة الفم بالحمل': 'Oral health in pregnancy',
  'الفرشاة والخيط': 'Brushing and flossing', 'طوارئ الأسنان': 'Dental emergencies', 'موضوع آخر…': 'Another topic…',
  'المنصة': 'Platform', 'واتساب حالة': 'WhatsApp status', 'فيسبوك': 'Facebook', 'انستغرام': 'Instagram',
  'النبرة': 'Tone', 'ودّية': 'Friendly', 'مهنية': 'Professional', 'تعليمية مبسّطة': 'Simple and educational',
  'توليد المنشور': 'Generate the post',
  '— قوالبي —': '— My templates —',
  'المنشور المولَّد — قابل للتعديل قبل النسخ أو المشاركة': 'The generated post — editable before you copy or share it',
  'نسخ المنشور': 'Copy the post',
  'مشاركة واتساب': 'Share on WhatsApp',
  'اكتب موضوعك التوعوي…': 'Write your awareness topic…',
  'حفظ كقالب': 'Save as a template',
  'حذف القالب المختار': 'Delete the selected template',
  'المنشور المولَّد سيظهر هنا…': 'The generated post will appear here…',
  'طيّ أو فتح': 'Collapse or expand',
  'جارٍ القراءة…': 'Reading…',
  'تعذّر توليد الملخّص الآن — حاول بعد قليل.': "Couldn't generate the summary now — try again shortly.",
  'تعذّر الاتصال بالمساعد — تحقّق من الإنترنت.': "Couldn't reach the assistant — check the internet.",
  'اكتب موضوع المنشور أولاً': 'Write the post topic first',
  'جارٍ التوليد…': 'Generating…',
  'لم يصل ناتج — حاول مجدداً': 'No result came back — try again',
  'جهز المنشور — راجعه وعدّله قبل النشر': 'The post is ready — review and edit it before posting',
  'تعذّر التوليد — حاول مجدداً': "Couldn't generate — try again",
  'لا يوجد منشور — ولّده أولاً': 'No post yet — generate it first',
  'تم نسخ المنشور': 'Post copied',
  'تعذّر النسخ': "Couldn't copy",
  'النسخ غير مدعوم بهذا المتصفح': "Copying isn't supported in this browser",
  'جارٍ الحفظ…': 'Saving…',
  'اختر موضوعاً أو ولّد منشوراً أولاً': 'Choose a topic or generate a post first',
  'اسم القالب': 'Template name',
  'اكتب اسماً للقالب': 'Type a name for the template',
  'الاسم مطلوب': 'The name is required',
  'تعذّر الحفظ — أعد تحميل الصفحة': "Couldn't save — reload the page",
  'تعذّر الحفظ': "Couldn't save",
  'جارٍ الحذف…': 'Deleting…',
  'اختر قالباً أولاً': 'Choose a template first',
  'تعذّر الحذف': "Couldn't delete",
  'حُذف القالب': 'Template deleted',
  'فعّل مساعد الذكاء الاصطناعي من الإعدادات أولاً': 'Turn on the AI assistant in settings first',
  'مساعد الذكاء الاصطناعي غير متاح في خطتك الحالية': "The AI assistant isn't available on your current plan",
  'مساعد الذكاء الاصطناعي موقوف لهذا الحساب من إدارة المنصة': 'The AI assistant is suspended for this account by the platform team',
  'الحساب غير مفعّل حالياً — تواصل مع إدارة المنصة': 'The account is not active right now — contact the platform team',
  'انتهى اشتراك العيادة — جدّد الاشتراك لاستخدام مساعد الذكاء الاصطناعي': "The clinic's subscription has ended — renew to use the AI assistant",
  'بلغت الحد الشهري لمساعد الذكاء الاصطناعي — يتجدّد مطلع الشهر': "You've reached the AI assistant's monthly limit — it renews at the start of the month",
  'طلبات متتالية سريعة — انتظر دقيقة ثم حاول مجدداً': 'Too many requests in a row — wait a minute and try again',
  'المساعد غير مهيّأ بعد (مفتاح الخدمة مفقود)': "The assistant isn't set up yet (the service key is missing)",
  'تعذّر الوصول لخدمة الذكاء الاصطناعي — حاول بعد قليل': "Couldn't reach the AI service — try again shortly"
});
window.SyI18nPatterns.push(
  [/^رمز لا يعمل في «(.+?)»: (.+)$/, 'This placeholder does not work in “$1”: $2'],
  [/^تاريخ النسخة: (.+)$/, 'Backup date: $1'],
  [/^الجداول: (\d+) · الصفوف: (\d+)$/, 'Tables: $1 · Rows: $2'],
  [/^جداول لم تُقرأ وقت النسخ: (\d+) — هذه النسخة ناقصة$/, 'Tables not read when the backup was made: $1 — this backup is incomplete'],
  [/^صفوف بالملف غير موجودة الآن: (\d+)$/, 'Rows in the file that are not there now: $1'],
  [/^• (.+): (\d+) من (\d+)$/, '• $1: $2 of $3'],
  [/^و (\d+) جداول أخرى$/, 'and $1 more tables'],
  [/^أُضيف بعد تاريخ النسخة: (\d+) صفاً$/, 'Added after the backup date: $1 rows'],
  [/^جداول لم تُقارَن: (\d+)$/, 'Tables not compared: $1'],
  [/^سيُسترجع حتى (\d+) صفاً من نسخة (.+)\.$/, 'Up to $1 rows will be restored from the backup of $2.'],
  [/^نسخة: (.+)$/, 'Backup: $1'],
  [/^استُرجع: (\d+) صفاً$/, 'Restored: $1 rows'],
  [/^لم يُسترجع بسبب حد الخطة: (\d+) — رقِّ الخطة ثم أعد الاسترجاع$/, 'Not restored because of the plan limit: $1 — upgrade the plan, then restore again'],
  [/^موجودٌ أصلاً فبقي كما هو: (\d+)$/, 'Already there, left as is: $1'],
  [/^لم يُسترجع: (\d+) — يرتبط بشيءٍ غير موجود الآن \(لم تختره\) أو لم يعد يتوافق مع شكل الجدول$/, "Not restored: $1 — linked to something that isn't there now (not chosen) or no longer fits the table"],
  [/^• (.+): (\d+)$/, '• $1: $2'],
  [/^النسخة ناقصة — تعذّرت قراءة (\d+) من (\d+) جدولاً\. احذف الملف وحاول مجدداً$/, 'The backup is incomplete — $1 of $2 tables could not be read. Delete the file and try again'],
  [/^لديك اليوم (\d+) (?:موعداً|مواعيد|موعد)$/, 'You have $1 appointments today'],
  [/^لديك اليوم موعد واحد$/, 'You have 1 appointment today'],
  [/^لديك اليوم موعدان$/, 'You have 2 appointments today'],
  [/^(\d+) متبقية$/, '$1 remaining'],
  [/^↑ (\d+) هذا الشهر$/, '↑ $1 this month'],
  [/^إشغال (\d+)% · (\d+) (?:موعد|مواعيد|موعداً)$/, 'Occupancy $1% · $2 appointments'],
  [/^(\d+) (?:صنف|أصناف|صنفاً) منخفض أو نافد$/, '$1 item(s) low or out of stock'],
  [/^(\d+) متأخر$/, '$1 late'],
  [/^(.+?) — · لا جلسات$/, '$1 — · no sessions'],
  [/^(الأحد|الاثنين|الثلاثاء|الأربعاء|الخميس|الجمعة|السبت)، (\d+\/\d+\/\d+)$/, function (m, d, dt) { return ({ 'الأحد': 'Sunday', 'الاثنين': 'Monday', 'الثلاثاء': 'Tuesday', 'الأربعاء': 'Wednesday', 'الخميس': 'Thursday', 'الجمعة': 'Friday', 'السبت': 'Saturday' })[d] + ', ' + dt; }],
  [/^أمس — (الأحد|الاثنين|الثلاثاء|الأربعاء|الخميس|الجمعة|السبت) (\d+\/\d+\/\d+)$/, function (m, d, dt) { return 'Yesterday — ' + ({ 'الأحد': 'Sunday', 'الاثنين': 'Monday', 'الثلاثاء': 'Tuesday', 'الأربعاء': 'Wednesday', 'الخميس': 'Thursday', 'الجمعة': 'Friday', 'السبت': 'Saturday' })[d] + ' ' + dt; }],
  [/^عدم حضور (\d+) — من ⁦(\d+)⁩ مواعيد منتهية بآخر 12 شهراً$/, 'No-shows $1 — of $2 completed appointments in the last 12 months'],
  [/^⚪ (\d+) د$/, '⚪ $1 min'],
  [/^(\d+) د$/, '$1 min'],
  [/^خلال (\d+) (?:يوم|أيام|يوماً)$/, 'in $1 days']
);

/* ── Phase 3: patients list, filters, add/edit patient, import/export, follow-up (recall · birthdays · instalments · no-shows) ──
   Messages that go to the patient (WhatsApp texts and templates) stay Arabic by design. */
Object.assign(window.SyI18nDict, {
  'سجلّ مرضى العيادة. ابحث عن مريض لفتح بطاقته، أو أضف مريضاً جديداً.': "The clinic's patient register. Search for a patient to open their card, or add a new patient.",
  'متابعة المرضى': 'Patient follow-up',
  'مرضى يحين استدعاؤهم، وأعياد الميلاد، والأقساط المستحقة، ومن غابوا عن مواعيدهم': 'Patients due for recall, birthdays, instalments due, and missed appointments',
  'أدوات': 'Tools',
  'استيراد مرضى من Excel': 'Import patients from Excel',
  'إضافة مجموعة مرضى من ملف دفعة واحدة': 'Add many patients from one file at once',
  'تصدير القائمة إلى Excel': 'Export the list to Excel',
  'القائمة الظاهرة حالياً، مع البحث والفلاتر إن وُجدت': 'The list as shown now, with any search and filters',
  'مصادر المرضى': 'Patient sources',
  'كيف سمع المرضى عن العيادة': 'How patients heard about the clinic',
  'مرضى جدد هذا الشهر': 'New patients this month',
  'تصفية متقدمة': 'Advanced filters',
  'عليهم مستحقات': 'Owe a balance',
  'جدد هذا الشهر': 'New this month',
  'استمارات': 'Forms',
  'حالة العلاج': 'Treatment status',
  'الوضع المالي': 'Financial status',
  'مسدّد بالكامل': 'Fully paid',
  'لهم دفعة مقدّمة': 'Have a prepayment',
  'بلا حركة مالية': 'No financial activity',
  'آخر زيارة': 'Last visit',
  'آخر زيارة:': 'Last visit:',
  'خلال آخر 30 يوماً': 'In the last 30 days',
  'خلال آخر 3 أشهر': 'In the last 3 months',
  'منذ أكثر من 6 أشهر': 'More than 6 months ago',
  'لم يزوروا بعد': 'Not visited yet',
  'الجنس': 'Sex', 'ذكر': 'Male', 'أنثى': 'Female',
  'العمر (بالسنوات)': 'Age (years)',
  'تاريخ التسجيل': 'Registration date',
  'كيف سمع عن العيادة': 'How they heard about the clinic',
  'علامة المريض': 'Patient tag',
  'المعلومات الطبية': 'Medical information',
  'لديهم حساسية': 'Have an allergy',
  'لديهم تحذير طبي': 'Have a medical warning',
  'ترتيب النتائج': 'Sort results',
  'الأقدم تسجيلاً أولاً': 'Oldest registration first',
  'الأحدث تسجيلاً أولاً': 'Newest registration first',
  'الاسم أبجدياً': 'Name A–Z',
  'الأحدث زيارةً أولاً': 'Most recent visit first',
  'الأصغر سناً أولاً': 'Youngest first',
  'مسح كل الفلاتر': 'Clear all filters',
  'قائمة المرضى': 'Patient list',
  'المريض': 'Patient',
  'رقم الهاتف': 'Phone number',
  'حالة الدفع': 'Payment status',
  'الحالة': 'Status',
  'إجراءات': 'Actions',
  'لم تضف أي مريض بعد': "You haven't added any patients yet",
  'ابدأ بإضافة أول مريض الآن — لا يستغرق سوى 30 ثانية.': 'Add your first patient now — it takes only 30 seconds.',
  'إضافة أول مريض': 'Add the first patient',
  'مريض تجريبي': 'Demo patient',
  'مخبر تجريبي': 'Demo lab',
  'تركيب تاج': 'Crown fitting',
  '· رقم: 0': '· No. 0',
  'حذف': 'Delete',
  'بطاقة جاهزة للتجربة: مخطط أسنان معبّأ، جلسات، ومدفوعات — جرّب كل شيء بحرّية، لا شيء فيها يُحفظ أو يدخل في تقاريرك.': "A ready card to try things out: a filled dental chart, sessions and payments — try anything freely; nothing in it is saved or counted in your reports.",
  'فتح البطاقة التجريبية': 'Open the demo card',
  'حذف البطاقة التجريبية': 'Delete the demo card',
  'تم إخفاء البطاقة التجريبية': 'The demo card is hidden',
  'تم حذف البطاقة التجريبية': 'The demo card is deleted',
  'الاستحقاق بعد الموعد': 'Due after the appointment',
  '⏰ الاستحقاق بعد الموعد': '⏰ Due after the appointment',
  'تاريخ الاستحقاق بعد يوم هذا الموعد — قد لا يصل العمل في وقته': 'The due date is after this appointment\'s day — the work may not be back in time',
  'للتجربة — لا يُحفظ شيء ولا يدخل في تقاريرك': 'For trying things out — nothing is saved or counted in your reports',
  'بطاقة للتجربة — لا شيء فيها يُحفظ أو يدخل في تقاريرك': 'A card for trying things out — nothing in it is saved or counted in your reports',
  'حذف البطاقة التجريبية؟\nلن تظهر في قائمة المرضى بعد ذلك على أيّ جهاز. لا يتأثّر أيّ مريضٍ حقيقي، وتبقى «🧭 جولة مفصّلة» في بطاقة كل مريض.': 'Delete the demo card?\nIt will no longer appear in the patients list on any device. No real patient is affected, and «🧭 Detailed tour» stays on every patient card.',
  'لا توجد نتائج': 'No results',
  'جرّب كلمة بحث مختلفة': 'Try a different search',
  'أو أضف مريضاً جديداً': 'or add a new patient',
  'عرض': 'View',
  'إضافة مريض جديد': 'Add a new patient',
  'البيانات الأساسية': 'Basic details',
  'رقم الهاتف (واتساب) *': 'Phone number (WhatsApp) *',
  'تاريخ الميلاد': 'Date of birth',
  '— اختر —': '— Choose —',
  'الحساسية': 'Allergies',
  'الحالة الصحية': 'Medical conditions',
  'تظهر هذه التحذيرات للطبيب في بطاقة المريض وعند حجز المواعيد.': "These warnings show to the doctor on the patient card and when booking appointments.",
  'الحالة والملاحظات': 'Status and notes',
  'كيف سمع المريض عن العيادة؟ (اختياري)': 'How did the patient hear about the clinic? (optional)',
  'صديق / قريب': 'Friend / relative',
  'غوغل / بحث': 'Google / search',
  'فيسبوك / إنستغرام': 'Facebook / Instagram',
  'مرور بالشارع': 'Walked past',
  'طبيب محوِّل': 'Referring doctor',
  'بوابة الحجز': 'Booking page',
  'ملاحظات (اختياري)': 'Notes (optional)',
  'حفظ المريض': 'Save the patient',
  'حفظ التعديلات': 'Save changes',
  'مثال: أحمد محمود السيد': 'e.g. Ahmad Mahmoud Al-Sayed',
  'حساسية أخرى غير المذكورة (اختياري)': 'Another allergy not listed (optional)',
  'حالة أخرى غير المذكورة (اختياري)': 'Another condition not listed (optional)',
  'أي ملاحظات إضافية…': 'Any additional notes…',
  'ابحث بالاسم أو الهاتف أو رقم المريض…': 'Search by name, phone or patient number…',
  'مسح البحث': 'Clear search',
  'تصفية المرضى': 'Filter patients',
  'من': 'From',
  'إلى': 'To',
  'العمر من': 'Age from',
  'العمر إلى': 'Age to',
  'مسجَّل من تاريخ': 'Registered from',
  'مسجَّل حتى تاريخ': 'Registered until',
  'عدد المرضى بالصفحة': 'Patients per page',
  'الصفحة السابقة': 'Previous page',
  'الصفحة التالية': 'Next page',
  'المزيد': 'More',
  'زاروا خلال 30 يوماً': 'Visited in the last 30 days',
  'زاروا خلال 3 أشهر': 'Visited in the last 3 months',
  'آخر زيارة قبل أكثر من 6 أشهر': 'Last visit more than 6 months ago',
  'النتائج:': 'Results:',
  'من أصل': 'of',
  'الحالة:': 'Status:',
  'العمر:': 'Age:',
  'التسجيل:': 'Registered:',
  'حتى': 'until',
  'المصدر:': 'Source:',
  'العلامة:': 'Tag:',
  'إزالة هذا الفلتر': 'Remove this filter',
  'مسح الكل': 'Clear all',
  'حساسية:': 'Allergy:',
  'مكتمل': 'Done',
  /* import */
  'ارفع ملف Excel (xlsx) أو CSV بالأعمدة:': 'Upload an Excel (xlsx) or CSV file with the columns:',
  'الاسم': 'Name',
  'الهاتف': 'Phone',
  '*، تاريخ الميلاد، الجنس، ملاحظات،': '*, date of birth, sex, notes,',
  'المتبقي على المريض': 'balance owed by the patient',
  'تنزيل قالب Excel فارغ': 'Download a blank Excel template',
  'تأكيد الاستيراد': 'Confirm the import',
  'تعذّر قراءة ملف Excel. تأكّد أنه ملف xlsx سليم.': "Couldn't read the Excel file. Make sure it's a valid xlsx file.",
  'تعذّر تحميل قارئ Excel (تحقّق من الإنترنت) — أو احفظ الملف بصيغة CSV وارفعه.': "Couldn't load the Excel reader (check the internet) — or save the file as CSV and upload it.",
  'تعذّر قراءة الملف. تأكّد أنه CSV صالح.': "Couldn't read the file. Make sure it's a valid CSV.",
  'تعذّر قراءة الملف.': "Couldn't read the file.",
  'صف العناوين ناقص. يجب أن يحتوي على «الاسم» و«الهاتف». نزّل القالب واستخدمه.': 'The header row is incomplete. It must contain the name and phone columns (with the Arabic headers from the template). Download the template and use it.',
  'الميلاد': 'Birth',
  'مكرَّر — سيُتخطّى افتراضياً:': 'Duplicate — skipped by default:',
  'استيراد المكرَّرات أيضاً (سيُنشأ لكل منها مريض جديد)': 'Import duplicates too (a new patient is created for each)',
  'مرفوض:': 'Rejected:',
  'اسم مفقود': 'Missing name',
  'هاتف مفقود': 'Missing phone',
  'لا يوجد صفوف صالحة للاستيراد (المكرَّرات مُتخطّاة — فعّل خيار استيرادها لو أردتها)': 'No valid rows to import (duplicates are skipped — turn on importing them if you want them)',
  'جارٍ الاستيراد…': 'Importing…',
  'فشل الاستيراد. لم تُضَف أي بيانات.': 'The import failed. No data was added.',
  'استيراد': 'Import',
  'مريض بنجاح': 'patients imported',
  'تم استيراد': 'Imported',
  'لا يوجد مرضى للتصدير': 'No patients to export',
  'جارٍ التصدير…': 'Exporting…',
  'لا يوجد مرضى ضمن الفلاتر الحالية للتصدير': 'No patients match the current filters to export',
  'تم تصدير': 'Exported',
  '(حسب الفلاتر الحالية)': '(by the current filters)',
  /* sources */
  'مصادر المرضى — كيف سمعوا عنّا؟': 'Patient sources — how did they hear about us?',
  'لا مرضى بعد.': 'No patients yet.',
  'لم يُسجَّل مصدر لأي مريض بعد.': 'No source recorded for any patient yet.',
  'اختر «كيف سمع عنّا؟» عند إضافة المرضى الجدد لتتكوّن الصورة.': 'Choose «How did they hear about us?» when adding new patients to build the picture.',
  /* follow-up */
  'الاستدعاء الدوري': 'Periodic recall',
  'أعياد الميلاد': 'Birthdays',
  'الأقساط': 'Instalments',
  'غابوا': 'Missed',
  'استمارة بانتظار المراجعة': 'Form awaiting review',
  'موعد جديد': 'New appointment',
  'تسجيل دفعة': 'Record a payment',
  'حذف المريض': 'Delete the patient',
  'واتساب': 'WhatsApp',
  'نسخ': 'Copy',
  'تم التواصل': 'Contacted',
  '— اختر قالباً —': '— Choose a template —',
  'لا أقساط مستحقة حالياً. الخطط تُنشأ من بطاقة المريض ← المدفوعات.': 'No instalments due right now. Plans are created from the patient card → Payments.',
  'مستحق اليوم': 'Due today',
  'تحرير': 'Edit',
  'فتح البطاقة': 'Open the card',
  'بلا رقم': 'No number',
  'عنده موعد قادم محجوز ✓': 'Has an upcoming appointment ✓',
  'عنده موعد قادم محجوز': 'Has an upcoming appointment',
  '(من عنده موعد قادم محجوز يُستثنى من الاستدعاء الدوري؛ أصحاب المراقبات يظهرون مع موعدهم 📅)': '(patients with an upcoming appointment are left out of the recall; those with watched teeth show with their appointment 📅)',
  'مراقبة قادمة:': 'Upcoming watch:',
  'مراقبة مستحقّة:': 'Watch due:',
  'مراقبات قادمة': 'Upcoming watches',
  '— تُنقل للاستدعاء تلقائياً عند استحقاقها': '— moved to the recall automatically when due',
  'لا أعياد ميلاد خلال الأيام السبعة القادمة.': 'No birthdays in the next seven days.',
  'فتح WhatsApp وإرسال': 'Open WhatsApp and send',
  'تحرير الرسالة · القوالب المحفوظة · النسخ · الصياغة الذكية': 'Edit the message · saved templates · copy · smart wording',
  'ألغى': 'cancelled',
  'لم يحضر': 'no-show',
  'مراجعة مستحقّة:': 'Review due:',
  'مراجعة قادمة:': 'Upcoming review:',
  '— بتاريخ': '— on',
  'لا زيارات مكتملة بعد': 'No completed visits yet',
  'عيد الميلاد:': 'Birthday:',
  'تم تسجيل الاستدعاء ✓': 'Recall recorded ✓',
  'أُلغي التسجيل وعاد المريض إلى القائمة': 'Undone — the patient is back on the list',
  'تعذّر التراجع — ما زال الاستدعاء مسجّلاً': "Couldn't undo — the recall is still recorded",
  'تراجع عن تسجيل الاستدعاء': 'Recall undone',
  'غاب عن موعده': 'Missed the appointment',
  'أُلغي موعده ولم يحجز بعده': 'Cancelled, not rebooked',
  'رسالة الغياب عن الموعد': 'Missed appointment message',
  'تعذّر تسجيل الاستدعاء — حاول مجدداً': "Couldn't record the recall — try again",
  'مريض واحد متأخر عن المراجعة لكنه مستثنى': 'One patient is overdue for a check-up but excluded',
  'مرضى متأخرون عن المراجعة لكنهم مستثنون': 'patients are overdue for a check-up but excluded',
  'قسط': 'instalment',
  'قسط · المتبقي': 'instalment · remaining',
  '— استحقاق': '— due',
  'تذكير بالقسط — راجعه وعدّله قبل الإرسال': 'Instalment reminder — review and edit it before sending',
  'تذكير المريض بقسطه المستحق بلطف مع شكره على التزامه': 'A gentle reminder of the instalment due, thanking the patient for their commitment',
  'رقم غير صالح — للأرقام غير السورية أضف رمز الدولة (مثال +90…)': 'Invalid number — for non-Syrian numbers add the country code (e.g. +90…)',
  'تم نسخ الرسالة ✓': 'Message copied ✓',
  'طُبّق القالب — راجعه قبل الإرسال': 'Template applied — review it before sending',
  'اكتب نص الرسالة أولاً ثم احفظها كقالب': 'Write the message first, then save it as a template',
  'اختر قالباً من القائمة أولاً': 'Choose a template from the list first',
  'جارٍ الصياغة…': 'Writing…',
  'عناصر غير مدعومة بقيت كما هي:': 'Unsupported placeholders were left as they are:',
  'تم — راجع الرسالة وعدّلها قبل الإرسال': 'Done — review and edit the message before sending',
  'رمز بلا قيمة:': 'Placeholder with no value:',
  'اكتب القيمة مكانه أو احذفه ليعمل الإرسال.': 'Type the value in its place or delete it to enable sending.',
  'لا يوجد مبلغ مستحق على هذا المريض — راجع الرسالة قبل الإرسال.': 'This patient owes nothing — review the message before sending.',
  'تعذّرت قراءة رصيد المريض — تأكّد من المبلغ قبل الإرسال.': "Couldn't read the patient's balance — check the amount before sending.",
  'في الرسالة مبلغ ليس من كلامك ولا من رصيد المريض — تأكّد منه قبل الإرسال.': "The message has an amount that isn't from your words or the patient's balance — check it before sending.",
  'نُسخ النص وفيه رمز بلا قيمة — صحّحه قبل إرساله': 'Copied, but a placeholder has no value — fix it before sending',
  'للمريض رصيد مقدّم لم يُخصم بعد — تأكّد من المبلغ قبل الإرسال.': 'The patient has an advance credit not yet deducted — check the amount before sending.',
  'تعذّر الاتصال بالمساعد — تحقّق من الإنترنت': "Couldn't reach the assistant — check the internet",
  'صِغ': 'Write',
  'هذه الميزة مخصّصة لإدارة المنصة فقط': 'This feature is for the platform team only',
  'تعذّر إنشاء الرسالة — تحقّق من رصيد خدمة الذكاء الاصطناعي': "Couldn't create the message — check the AI service balance",
  'لم تصل رسالة — حاول مجدداً': 'No message came back — try again',
  'لا سياق كافٍ لهذا المريض (لا انقطاع ولا مراقبات)': 'Not enough context for this patient (no lapse and no watches)',
  'تعذّر إنشاء الرسالة — حاول مجدداً': "Couldn't create the message — try again",
  'رسالة للمريض — راجعها وعدّلها قبل الإرسال': 'Message to the patient — review and edit it before sending',
  'استدعاء للمراجعة — راجعه وعدّله قبل الإرسال': 'Recall for a check-up — review and edit it before sending',
  'المريض:': 'Patient:',
  'الهاتف:': 'Phone:',
  'اكتب فكرتك بكلمات قليلة وهو يصيغ الرسالة': 'Write your idea in a few words and it writes the message',
  'ماذا تريد أن تقول؟': 'What do you want to say?',
  'اتركه فارغاً للصياغة الافتراضية، أو مثال: تذكير ودّي مع شكر على الالتزام': 'Leave it empty for the default wording, or e.g. a friendly reminder with thanks for their commitment',
  'صِغ الرسالة بالذكاء الاصطناعي': 'Write the message with AI',
  'نص الرسالة': 'Message text (sent in Arabic)',
  '0 حرف': '0 characters',
  'حرف': 'characters',
  'قوالبي المحفوظة': 'My saved templates',
  'حفظ نص الرسالة الحالي كقالب': 'Save the current message as a template',
  'حذف القالب': 'Delete the template',
  'راجع النص وعدّله قبل الإرسال — يُفتح في WhatsApp ولا يُرسل تلقائياً.': "Review and edit the text before sending — it opens in WhatsApp and isn't sent automatically.",
  'نسخ النص': 'Copy the text',
  /* save / edit / delete toasts */
  'حسابك غير نشط — لا يمكن تسجيل بيانات جديدة': 'Your account is inactive — new data cannot be recorded',
  'خطأ في التعديل': 'Error while editing',
  'تعديل بيانات المريض:': 'Edit patient details:',
  'تم تعديل بيانات المريض': 'Patient details updated',
  'المُعرِّف يجب أن يكون من مرضاك': 'The referrer must be one of your patients',
  'خطأ في الإضافة': 'Error while adding',
  'إضافة مريض جديد:': 'Add a new patient:',
  'تمت إضافة المريض بنجاح': 'The patient was added',
  'حذف المريض متاح للمالك فقط': 'Only the owner can delete a patient',
  'هل أنت متأكد من حذف هذا المريض؟ سيتم حذف جميع بياناته.': 'Are you sure you want to delete this patient? All their data will be deleted.',
  'تعذّر حذف ملفات المريض (الأشعة والمستندات) — لم يُحذف المريض. تحقّق من الاتصال وحاول مجدداً': "Couldn't delete the patient's files (X-rays and documents) — the patient was not deleted. Check the connection and try again",
  'خطأ في الحذف': 'Error while deleting',
  'حذف المريض:': 'Delete the patient:',
  'تم حذف المريض': 'Patient deleted',
  'خطأ في تحميل المرضى': 'Error loading patients',
  'رقم المريض': 'Patient no.',
  'العمر': 'Age',
  'الرصيد': 'Balance',
  'الحساسيات': 'Allergies',
  'المصدر': 'Source',
  'ذمة سابقة': 'Previous balance',
  'رصيد سابق (قبل SyDent)': 'Previous balance (before SyDent)',
  'لغير الأرقام السورية: اكتب الرقم مع رمز الدولة، مثل \u200e+90…': 'For non-Syrian numbers: type the number with the country code, e.g. \u200e+90…',
  '*،': '*,',
  '، تاريخ الذمة. الاسم والهاتف إجباريان. رقم المريض يُولَّد تلقائياً. المتبقي (إن وُجد) يُسجَّل تلقائياً كذمة سابقة على بطاقة المريض بتاريخ الذمة (فارغ = أمس)، وأي دفعة جديدة تُسدَّد منه.': ', balance date. Name and phone are required. The patient number is generated automatically. Any remaining balance is recorded automatically as a previous balance on the patient card with the balance date (empty = yesterday), and new payments settle it.',
  'يوم/شهر/سنة': 'dd/mm/yyyy',
  'يوم/شهر/سنة — أو اضغط 📅': 'dd/mm/yyyy — or tap 📅'
});
window.SyI18nPatterns.push(
  [/^النتائج: (\d+) من أصل (\d+)$/, 'Results: $1 of $2'],
  [/^عرض (\d+)–(\d+) من (\d+)$/, 'Showing $1–$2 of $3'],
  [/^(\d+) حرف$/, '$1 characters'],
  [/^· رقم: (\d+)$/, '· No. $1'],
  [/^(\d+) (?:مريض|مرضى|مريضاً)$/, '$1 patients']
);

/* ── Phase 4: patient file (patient-profile.html) ── */
Object.assign(window.SyI18nDict, {
  "ملف المريض": "Patient file",
  "طباعة أو حفظ PDF": "Print or save as PDF",
  "ملف المريض أو كشف الحساب": "Patient file or account statement",
  "🧪 المواد ورقم الدفعة": "🧪 Materials and batch number",
  "ما استُعمل للمريض من المخزون، ورقم دفعة كل مادة": "What was used for the patient from inventory, with each material's batch number",
  "جلسة جديدة": "New session",
  "🚩 أعلام": "🚩 Flags",
  "المُنجَز": "Completed",
  "المدفوع": "Paid",
  "المتبقي ل.س": "Balance (SYP)",
  "المتبقي $": "Balance ($)",
  "العلاج": "Treatment",
  "الملف": "File",
  "فحص اللثة": "Perio exam",
  "الجلسات": "Sessions",
  "المالية": "Finance",
  "المدفوعات": "Payments",
  "الوثائق": "Documents",
  "الملفات": "Files",
  "الوصفات": "Prescriptions",
  "التعليمات": "Instructions",
  "التواصل": "Communication",
  "المراسلات": "Messages",
  "السجل": "History",
  "التعديلات": "Changes",
  "كل الأحداث": "All events",
  "معلومات المريض": "Patient information",
  "⚠️ الرقم غير صحيح": "⚠️ Invalid number",
  "تحذيرات طبية": "Medical alerts",
  "التاريخ المرضي": "Medical history",
  "استمارة المريض": "Patient form",
  "لم تُرسل بعد": "Not sent yet",
  "📝 إرسال الاستمارة": "📝 Send the form",
  "لم يُرسل بعد": "Not sent yet",
  "🔗 إرسال رابط البوابة": "🔗 Send the portal link",
  "آخر الجلسات": "Recent sessions",
  "لا توجد جلسات بعد": "No sessions yet",
  "👨‍👩‍👧 العائلة": "👨‍👩‍👧 Family",
  "فكّ الربط": "Unlink",
  "＋ ربط مريض": "＋ Link a patient",
  "غير مرتبط بعائلة — اربط الأخوة/الأهل للتنقّل السريع بينهم.": "Not linked to a family — link siblings/parents to switch between them quickly.",
  "👨‍👩‍👧 ربط مريض بالعائلة": "👨‍👩‍👧 Link a patient to the family",
  "مواعيد مخطّطة": "Planned appointments",
  "＋ موعد مخطّط جديد": "＋ New planned appointment",
  "موعد مخطّط": "Planned appointment",
  "📅 جدولة الآن": "📅 Schedule now",
  "🦴 الزرعات": "🦴 Implants",
  "مخطط الأسنان": "Dental chart",
  "اضغط على المنطقة المحددة من السن لتسجيل العلاج": "Click the area of the tooth to record a treatment",
  "طباعة": "Print",
  "دائمة": "Permanent",
  "مختلطة": "Mixed",
  "لبنية": "Primary",
  "اضغط على رقم السن لتبديله بين دائم ولبني": "Click a tooth number to switch it between permanent and primary",
  "إظهار الأسنان اللبنية والمختلطة": "Show primary and mixed dentition",
  "زاوية العرض": "View angle",
  "دهليزي": "Buccal",
  "إطباقي": "Occlusal",
  "إظهار العلاجات": "Show treatments",
  "مخطّط": "Planned",
  "منجز": "Done",
  "إخفاء الموجود مسبقاً": "Hide existing work",
  "أدوات المخطط": "Chart tools",
  "☑️ تحديد متعدد": "☑️ Multi-select",
  "🩺 فحص أولي": "🩺 Initial exam",
  "🕰️ عرض تاريخي": "🕰️ History view",
  "✏️ مسودة": "✏️ Sketch",
  "🩺 وضع الفحص الأولي — انقر السطح لوسمه، ونقرة ثانية لإزالته": "🩺 Initial exam mode — click a surface to mark it, click again to clear it",
  "وُسم:": "Marked:",
  "· أسنان:": "· Teeth:",
  "↩️ تراجع": "↩️ Undo",
  "✕ إنهاء": "✕ Finish",
  "🩺 حالة سريرية — توثيق بلا تكلفة ولا سطر بالحساب، وتُسجَّل": "🩺 Clinical finding — recorded with no cost and no account line, and logged",
  "حيث تنقر": "where you click",
  "🔬 تشخيص — يُسجَّل بلا تكلفة ويُربط بعلاجه لاحقاً من نافذة السن، ويُسجَّل": "🔬 Diagnosis — recorded with no cost and linked to its treatment later from the tooth window, and logged",
  ": التسوسُ والحساسيةُ على السطح المنقور، والكسرُ على السطح أو الجذر المنقور، وتشخيصُ اللب والجذرُ المتبقي والانطمارُ للسن كاملاً، والخراجُ والالتهابُ حول الذروي على الجذر المنقور (نقرةُ السطح ← الجذر الأول).": ": caries and sensitivity on the clicked surface; a fracture on the clicked surface or root; pulpal diagnoses, a retained root and impaction on the whole tooth; abscess and apical periodontitis on the clicked root (a surface click → the first root).",
  ": السطح المنقور للقلح والحساسية والارتداد والبقعة، والجذر المنقور للكسر، والإنسي/الوحشي للتماس المفتوح.": ": the clicked surface for calculus, sensitivity, recession and stain; the clicked root for a fracture; mesial/distal for an open contact.",
  "🩺 حالات سريرية": "🩺 Clinical findings",
  "🔬 تشخيص": "🔬 Diagnosis",
  "☑️ تحديد متعدد — اختر الحالة والعلاج ثم انقر المواضع (أسطح/جذور السن الواحد تُدمج بجلسة واحدة)": "☑️ Multi-select — choose the status and treatment, then click the sites (surfaces/roots of one tooth merge into one session)",
  "أسنان:": "Teeth:",
  "✔ تطبيق": "✔ Apply",
  "🕰️ عرض تاريخي — للقراءة فقط": "🕰️ History view — read only",
  "◀ السابق": "◀ Previous",
  "التالي ▶": "Next ▶",
  "✏️ مسودة — للشرح فقط، تُمسح عند الإغلاق": "✏️ Sketch — for explaining only, cleared on close",
  "💾 حفظ بملفات المريض": "💾 Save to the patient's files",
  "رفيع": "Thin",
  "عريض": "Thick",
  "🧽 ممحاة": "🧽 Eraser",
  "الحجم": "Size",
  "📱 دوّر الجهاز أفقياً لتكبير المخطط أثناء الشرح": "📱 Rotate the device to landscape to enlarge the chart while explaining",
  "سليم — اضغط أي منطقة": "Healthy — click any area",
  "لثوي": "Cervical",
  "إنسي": "Mesial",
  "وحشي": "Distal",
  "قاطع": "Incisal",
  "حنكي": "Palatal",
  "لساني": "Lingual",
  "سليم": "Healthy",
  "فحص": "Exam",
  "مخطط": "Planned",
  "موجود مسبقاً": "Existing",
  "محوّل": "Referred",
  "الوضع المختلط:": "Mixed dentition:",
  "انقر": "Click",
  "رقم": "the number of",
  "السن لتبديله بين لبني ودائم (المواضع 1–5؛ الأرحاء 6–8 دائمة لا تتبدّل)": "a tooth to switch it between primary and permanent (positions 1–5; molars 6–8 are permanent and don't switch)",
  "السجل الكامل للمريض": "Full patient history",
  "كل الأحداث مرتّبة من الأحدث للأقدم": "All events, newest first",
  "النوع:": "Type:",
  "دفعات": "Payments",
  "مخابر": "Labs",
  "رصيد مقدّم": "Credit",
  "تذكيرات": "Reminders",
  "التاريخ:": "Date:",
  "آخر 7 أيام": "Last 7 days",
  "آخر 30 يوم": "Last 30 days",
  "آخر 90 يوم": "Last 90 days",
  "هذه السنة": "This year",
  "السنة الماضية": "Last year",
  "مؤكّد": "Confirmed",
  "معلّق": "Pending",
  "تحميل المزيد ↓": "Load more ↓",
  "🦷 مخطط اللثة": "🦷 Perio chart",
  "🔍 مقارنة بالسابق": "🔍 Compare with previous",
  "🖨 طباعة": "🖨 Print",
  "+ فحص جديد": "+ New exam",
  "لا فحوصات لثة لهذا المريض بعد.": "No perio exams for this patient yet.",
  "+ إنشاء أول فحص": "+ Create the first exam",
  "الفك العلوي": "Upper jaw",
  "الفك السفلي": "Lower jaw",
  "العمق بالملم لكل نقطة (أنسي · وسط · وحشي). الإدخال ينتقل تلقائياً — اكتب": "Depth in mm per site (mesial · mid · distal). Input moves on automatically — type",
  "ثم رقماً ثانياً للقيم 10-19.": "then a second digit for values 10–19.",
  "· دائرة حمراء = نزف عند السبر · الحركة 0-3 · الأسنان المقلوعة معطّلة تلقائياً.": "· red circle = bleeding on probing · mobility 0–3 · extracted teeth are disabled automatically.",
  "انحسار اللثة": "Gingival recession",
  "بالملم لكل نقطة ·": "in mm per site ·",
  "يُحسب تلقائياً (عمق + انحسار — الانحسار الفارغ = 0):": "is calculated automatically (depth + recession — empty recession = 0):",
  "· التشعب على الأرحاء فقط: 1=درجة I · 2=درجة II · 3=درجة III (0 = سليم، فارغ = لم يُفحص). في وضع المقارنة:": "· Furcation on molars only: 1 = grade I · 2 = grade II · 3 = grade III (0 = healthy, empty = not examined). In compare mode:",
  "إطار أحمر": "red frame",
  "تدهور،": "worse,",
  "تحسّن (مرّر للقيمة السابقة).": "better (hover for the previous value).",
  "🦷 فحص لثة جديد": "🦷 New perio exam",
  "تاريخ الفحص": "Exam date",
  "نسخ قيم آخر فحص كنقطة بداية": "Copy the last exam's values as a starting point",
  "إنشاء": "Create",
  "الجلسات والعلاجات": "Sessions and treatments",
  "كل علاج مخطّط أو منجز لهذا المريض. العلاج المنجز وحده يدخل في الحساب.": "Every planned or completed treatment for this patient. Only completed treatment counts toward the account.",
  "＋ إضافة جلسة": "＋ Add a session",
  "لا توجد جلسات مسجّلة بعد": "No sessions recorded yet",
  "＋ إضافة أول جلسة": "＋ Add the first session",
  "ملخص الحساب": "Account summary",
  "ما أُنجز للمريض، وما دفعه، وما بقي عليه. العلاجات المخطّطة لا تدخل في الرصيد.": "What was done for the patient, what they paid and what they still owe. Planned treatments don't count toward the balance.",
  "العلاج المنجز": "Completed treatment",
  "إجمالي المدفوع": "Total paid",
  "الدفعات": "Payments",
  "كل مبلغ دفعه المريض، وطريقة دفعه.": "Every amount the patient paid, and how.",
  "لا توجد مدفوعات مسجّلة بعد": "No payments recorded yet",
  "التسويات": "Adjustments",
  "خصم من قيمة العلاج، أو إعدام دين لن يُحصَّل، أو ردّ مبلغ للمريض.": "A discount on treatment, a write-off of a debt that won't be collected, or a refund to the patient.",
  "＋ خصم / إعدام / استرداد": "＋ Discount / write-off / refund",
  "لا توجد تسويات.": "No adjustments.",
  "استخدم الزر أعلاه لإضافة خصم أو إعدام دين أو استرداد.": "Use the button above to add a discount, write-off or refund.",
  "خطة الأقساط": "Installment plan",
  "تقسيم المبلغ المتبقي على دفعات بمواعيد محدّدة، للتذكير فقط ولا تغيّر الحساب.": "Splits the remaining balance into scheduled payments — for reminders only, it doesn't change the account.",
  "＋ خطة جديدة": "＋ New plan",
  "لا توجد خطة أقساط نشطة": "No active installment plan",
  "＋ طلب جديد": "＋ New order",
  "لا توجد طلبات مخابر مسجّلة بعد": "No lab orders recorded yet",
  "＋ إضافة أول طلب": "＋ Add the first order",
  "ملفات المريض": "Patient files",
  "صورة سريرية": "Clinical photo",
  "مستند": "Document",
  "إيصال": "Receipt",
  "— عام (بلا سن) —": "— General (no tooth) —",
  "اسحب الملفات هنا أو الصقها (Ctrl+V) أو انقر للاختيار": "Drag files here, paste them (Ctrl+V) or click to choose",
  "صور (JPG / PNG / WebP) · PDF · أشعة DICOM ‎(.dcm) — الأشعة حتى 30 ميغابايت بلا ضغط، والباقي حتى 10": "Images (JPG / PNG / WebP) · PDF · DICOM X-rays ‎(.dcm) — X-rays up to 30 MB uncompressed, everything else up to 10",
  "📷 تصوير بالكاميرا": "📷 Take a photo",
  "📸 كاميرا الفم": "📸 Intraoral camera",
  "📡 التقاط من الجهاز · قريباً 🔒": "📡 Capture from the device · coming soon 🔒",
  "📡 من الجهاز · قريباً 🔒": "📡 From the device · coming soon 🔒",
  "التقاط الأشعة من الجهاز — قريباً": "Capture X-rays from the device — coming soon",
  "— ربط كمبيوتر الأشعة بالمنصة قيد التجربة، ويُفتح هنا عند جاهزيته. حتى ذلك الحين ارفع صور الأشعة من ملف المريض (تبويب الملفات).": "— linking the X-ray computer to the platform is being tested and will open here once it is ready. Until then, upload X-ray images from the patient file (Files tab).",
  "🔒 ربط أجهزة الأشعة — قريباً": "🔒 Linking X-ray devices — coming soon",
  "🔒 الالتقاط من الجهاز — قريباً": "🔒 Capture from the device — coming soon",
  "أشعة ذروية": "Periapical X-ray",
  "أشعة مجنّحة": "Bitewing X-ray",
  "أشعة بانوراما": "Panoramic X-ray",
  "أشعة سيفالومترية": "Cephalometric X-ray",
  "أشعة أخرى": "Other X-ray",
  "فلترة حسب السن:": "Filter by tooth:",
  "الروشتات الطبية": "Prescriptions",
  "روشتة جديدة": "New prescription",
  "تعليمات بعد الجلسة": "Post-session instructions",
  "تعليمات جديدة": "New instructions",
  "سجلّ المراسلات": "Message log",
  "رسالة جديدة": "New message",
  "مواعيد المريض": "Patient appointments",
  "الموعد القادم ·": "Next appointment ·",
  "📱 تذكير": "📱 Reminder",
  "🗓️ فتح بالتقويم": "🗓️ Open in the calendar",
  "القادمة": "Upcoming",
  "المخطّطة": "Planned",
  "السابقة": "Past",
  "الفائتة": "Missed",
  "نسبة الحضور": "Attendance rate",
  "الحضور": "Attendance",
  "لم يُعَد حجزه": "Not rebooked",
  "📅 إعادة حجز": "📅 Rebook",
  "من الأقرب": "Soonest first",
  "بانتظار تحديد موعد": "Waiting to be scheduled",
  "بلا تاريخ": "No date",
  "📅 جدولة": "📅 Schedule",
  "من الأحدث": "Newest first",
  "📂 فتح": "📂 Open",
  "سجل النشاطات على هذا المريض": "Activity log for this patient",
  "آخر 100 عملية": "Last 100 actions",
  "انقر التبويب لتحميل السجل…": "Click the tab to load the log…",
  "تسجيل دفعة جديدة": "Record a new payment",
  "المبلغ (": "Amount (",
  "طريقة الدفع": "Payment method",
  "نقداً": "Cash",
  "التاريخ": "Date",
  "تسجيل الدفعة": "Record the payment",
  "إضافة ذمة سابقة": "Add a previous balance",
  "سجّل هنا المبلغ المتبقي على المريض من علاجات سابقة": "Record here what the patient still owes from earlier treatments",
  "قبل استخدام SyDent": "before using SyDent",
  ". اختر تاريخاً قديماً (تاريخ آخر علاج تقريباً) كي لا يدخل المبلغ في تقارير الفترة الحالية. أي دفعة جديدة ستُسدَّد منه تلقائياً.": ". Choose an old date (roughly the last treatment) so the amount stays out of the current period's reports. Any new payment settles it automatically.",
  "💡 إذا كان للمريض رصيد مدفوع مقدّماً، سجّله كدفعة عادية بتاريخ قديم من زر «＋ تسجيل دفعة».": "💡 If the patient has prepaid credit, record it as a normal payment with an old date from the «＋ Record a payment» button.",
  "المبلغ المتبقي (": "Remaining amount (",
  "تاريخ الذمة (قديم)": "Balance date (old)",
  "ملاحظة (اختياري)": "Note (optional)",
  "حفظ الذمة": "Save the balance",
  "تسوية حساب": "Account adjustment",
  "النوع": "Type",
  "خصم (تخفيض على المريض)": "Discount (reduction for the patient)",
  "إعدام دين (مبلغ متعذّر تحصيله)": "Write-off (uncollectable amount)",
  "استرداد (إعادة مبلغ نقداً للمريض)": "Refund (cash returned to the patient)",
  "استرداد (إعادة مبلغ للمريض)": "Refund (amount returned to the patient)",
  "طريقة إعادة المبلغ": "Refund method",
  "نقد (من درج العيادة)": "Cash (from the clinic drawer)",
  "إقفال الصندوق": "Cash-drawer close",
  "«من درج العيادة» تُخصم من إقفال الصندوق بكشف اليوم؛ «من خارج الدرج» (خزنة · جيب الطبيب) تُسجَّل بالحسابات ولا تُخصم من الدرج.": "«From the clinic drawer» is deducted from the cash-drawer close on the day sheet; «outside the drawer» (safe · dentist's pocket) is recorded in the accounts but not deducted from the drawer.",
  "السبب / ملاحظة (اختياري)": "Reason / note (optional)",
  "حفظ التسوية": "Save the adjustment",
  "جلسة جديدة — اختر السن": "New session — choose the tooth",
  "انقر السن ليُفتح مودال العلاج نفسه الذي يفتحه المخطط — بالسطوح والحالة والمخبر وخصم المواد.": "Click a tooth to open the same treatment window the chart opens — with surfaces, status, lab and material deduction.",
  "عليه علاج": "Has treatment",
  "مقلوع": "Extracted",
  "مزروع": "Implant",
  "🦷 علاج جماعي (ربع / فك / فم / جهاز متحرك)": "🦷 Group treatment (quadrant / jaw / mouth / removable denture)",
  "علاج جماعي (ربع / فك / فم / جهاز متحرك)": "Group treatment (quadrant / jaw / mouth / removable denture)",
  "🦷 درد": "🦷 Edentulism",
  "يعلّم أسنان الفك القائمة مفقودةً بكبسة واحدة": "Marks the standing teeth of a jaw as missing in one tap",
  "📝 جلسة بلا سن (استشارة · أشعة · أخرى)": "📝 Session without a tooth (consultation · X-ray · other)",
  "إضافة جلسة / علاج": "Add a session / treatment",
  "نوع العلاج": "Treatment type",
  "التكلفة (": "Cost (",
  "التفاصيل": "Details",
  "الطبيب المعالج": "Treating doctor",
  "ربط بموعد (اختياري)": "Link to an appointment (optional)",
  "حالة الجلسة": "Session status",
  "📝 قالب ملاحظة": "📝 Note template",
  "اكتب كلمات مفتاحية أعلاه — ويصيغها ملاحظةً سريريةً منظّمة": "Type keywords above — it turns them into a structured clinical note",
  "مثلاً: تخدير، حفر، حشوة مؤقتة — راجع الصياغة وعدّلها قبل الحفظ.": "e.g. anesthesia, drilling, temporary filling — review and edit the wording before saving.",
  "🤖 اقترح ملاحظة بالذكاء الاصطناعي": "🤖 Suggest a note with AI",
  "حفظ الجلسة": "Save the session",
  "اختر ما تريد من المساعد — كل النتائج مسودّات تراجعها وتعدّلها بنفسك، ولا يُحفَظ منها شيء تلقائياً.": "Choose what you want from the assistant — every result is a draft you review and edit yourself, and nothing is saved automatically.",
  "ملخّص ذكي": "Smart summary",
  "قراءة سريعة لملف المريض قبل الجلسة — للاطلاع فقط": "A quick read of the patient file before the session — for reference only",
  "تقرير وإحالة": "Report and referral",
  "كتاب إحالة أو تقرير طبي رسمي قابل للتعديل والطباعة": "A referral letter or formal medical report you can edit and print",
  "اشرح الخطة للمريض": "Explain the plan to the patient",
  "شرح مبسّط لخطة العلاج المقترحة جاهز للمشاركة": "A plain explanation of the proposed treatment plan, ready to share",
  "اقتراح لتسلسل خطة العلاج": "Suggested treatment sequence",
  "ترتيب تنفيذ البنود على مراحل — اقتراح موجَّه لك كطبيب": "The order to carry out the items in phases — a suggestion for you as the dentist",
  "🤖 ملخّص ذكي للملف": "🤖 Smart file summary",
  "ملخّص مولَّد بالذكاء الاصطناعي للاطّلاع السريع —": "An AI-generated summary for a quick look —",
  "لا يغني عن مراجعة الملف الكامل.": "it doesn't replace reviewing the full file.",
  "🔀 خيارات الخطة": "🔀 Plan options",
  "لهذا المريض خيارات علاج بديلة — المساعد لا يجمعها معاً. اختر ما تريد:": "This patient has alternative treatment options — the assistant doesn't combine them. Choose one:",
  "🤖 شرح الخطة للمريض": "🤖 Explain the plan to the patient",
  "شرح مولَّد بالذكاء الاصطناعي —": "An AI-generated explanation —",
  "راجعه قبل مشاركته مع المريض.": "review it before sharing it with the patient.",
  "التكلفة تقديرية.": "The cost is an estimate.",
  "🖨️ طباعة": "🖨️ Print",
  "💬 إرسال واتساب": "💬 Send on WhatsApp",
  "🤖 تقرير طبي / كتاب إحالة": "🤖 Medical report / referral letter",
  "نوع المستند": "Document type",
  "كتاب إحالة لطبيب / أخصائي": "Referral letter to a dentist / specialist",
  "تقرير طبي للمريض": "Medical report for the patient",
  "تقرير لجهة عمل / تأمين": "Report for an employer / insurer",
  "📁 قوالب سبب الكتاب": "📁 Letter reason templates",
  "🦷 السن/الأسنان المعنية بالكتاب (اختياري)": "🦷 Tooth/teeth the letter concerns (optional)",
  "👨‍⚕️ الجهة/الطبيب المحوَّل إليه (اختياري)": "👨‍⚕️ Referred to (optional)",
  "🎓 اختصاص الجهة المحوَّل إليها (اختياري)": "🎓 Their specialty (optional)",
  "المطلوب من الزميل": "What you ask of the colleague",
  "تقييم ورأي فقط": "Assessment and opinion only",
  "المعالجة ثم إعادة المريض إلينا": "Treat, then return the patient to us",
  "تولّي المعالجة كاملة": "Take over the full treatment",
  "الاستعجال": "Urgency",
  "عادي": "Routine",
  "⚡ عاجل": "⚡ Urgent",
  "موضوع الكتاب — المشكلة وسبب الإحالة": "Subject — the problem and the reason for referral",
  "يولّد مسودّة التقرير من ملف المريض": "Generates a draft report from the patient file",
  "تضمين موجز العلاجات الأخيرة": "Include a summary of recent treatments",
  "تضمين التنبيهات الطبية": "Include medical alerts",
  "🤖 توليد المسودّة": "🤖 Generate the draft",
  "مسودّة مولَّدة بالذكاء الاصطناعي —": "An AI-generated draft —",
  "راجعها وعدّلها قبل اعتمادها.": "review and edit it before using it.",
  "المستند لا يُحفَظ بالنظام.": "The document isn't saved in the system.",
  "📄 نص المستند (يولَّد هنا — عدّله قبل النسخ أو الطباعة)": "📄 Document text (generated here — edit it before copying or printing)",
  "🤖 اقتراح تسلسل الخطة": "🤖 Suggest a plan sequence",
  "اقتراح ترتيب مولَّد بالذكاء الاصطناعي": "An AI-generated suggested order",
  "موجَّه لك كطبيب": "for you as the dentist",
  "— لا يضيف ولا يحذف أي علاج، ولا يُحفَظ بالنظام.": "— it doesn't add or remove any treatment, and isn't saved in the system.",
  "القرار النهائي لك وفق فحصك.": "The final decision is yours, based on your exam.",
  "موعد مخطّط (بدون تاريخ محدّد)": "Planned appointment (no set date)",
  "يُحفظ للمتابعة، يُجدول لاحقاً عند تأكيد المريض.": "Saved for follow-up; scheduled later once the patient confirms.",
  "ⓘ هذا موعد مخطّط — لا حاجة لإدخال التاريخ والوقت الآن.": "ⓘ This is a planned appointment — no need to enter the date and time now.",
  "نوع الموعد": "Appointment type",
  "المدة": "Duration",
  "ساعة": "1 hour",
  "ساعة ونصف": "1.5 hours",
  "ساعتان": "2 hours",
  "الوقت": "Time",
  "السبب / نوع العلاج المخطّط": "Reason / planned treatment",
  "ملغى": "Cancelled",
  "علاجات هذا الموعد": "Treatments for this appointment",
  "إضافة": "Add",
  "حفظ الموعد": "Save the appointment",
  "تعديل بيانات المريض": "Edit patient details",
  "تحذيرات طبية (الحالة الصحية)": "Medical alerts (health conditions)",
  "التاريخ المرضي / ملاحظات طبية": "Medical history / medical notes",
  "كيف سمع عنّا؟ (اختياري)": "How did they hear about us? (optional)",
  "اختر المنطقة": "Choose the area",
  "اختر المنطقة المراد علاجها": "Choose the area to treat",
  "المنطقة": "Area",
  "متابعة": "Continue",
  "السن": "Tooth",
  "يوجد علاج مخطّط على هذا السن:": "There is a planned treatment on this tooth:",
  "تم إنجاز العلاج المخطّط": "The planned treatment is done",
  "هذا السن مزروع — يمكنك توثيق تفاصيل الزرعة (الماركة · القياس · Lot · التواريخ):": "This tooth has an implant — you can record its details (brand · size · lot · dates):",
  "🦴 سجل الزرعة": "🦴 Implant record",
  "الأسطح المشمولة بالترميم": "Surfaces in the restoration",
  "(اضغط لإضافة/إزالة سطح)": "(click to add/remove a surface)",
  "اختر نوع العلاج:": "Choose the treatment type:",
  "إدارة العلاجات": "Manage treatments",
  "موجود — من عيادتنا": "Existing — from our clinic",
  "موجود — من عيادة أخرى": "Existing — from another clinic",
  "⏰ موعد المراجعة": "⏰ Recall",
  "3 أشهر": "3 months",
  "6 أشهر": "6 months",
  "سنة": "1 year",
  "بلا": "None",
  "عدد الوحدات": "Number of units",
  "المدة المتوقعة للتقويم (أشهر)": "Expected orthodontic duration (months)",
  "تاريخ البدء = التاريخ أعلاه.": "Start date = the date above.",
  "رجوع": "Back",
  "حفظ + إرسال لمخبر": "Save + send to a lab",
  "حفظ كجلسة": "Save as a session",
  "إضافة سجل جديد": "Add a new record",
  "تعبئة من قالب": "Fill from a template",
  "— بلا قالب —": "— No template —",
  "القوالب": "Templates",
  "الماركة / النظام": "Brand / system",
  "القطر (مم)": "Diameter (mm)",
  "الطول (مم)": "Length (mm)",
  "تاريخ الزرع": "Placement date",
  "تاريخ التحميل": "Loading date",
  "حفظ هذه المواصفات كقالب لإعادة الاستخدام": "Save these specs as a reusable template",
  "حفظ السجل": "Save the record",
  "إدارة قوالب الزرعات": "Manage implant templates",
  "قالب جديد": "New template",
  "قالب زرعة جديد": "New implant template",
  "حفظ القالب": "Save the template",
  "طلب مخبر جديد": "New lab order",
  "🧩 قالب طلب": "🧩 Order template",
  "رقم السن": "Tooth number",
  "نوع العمل": "Work type",
  "— غير مربوط بموعد —": "— Not linked to an appointment —",
  "عند الربط، التنبيهات تُوجَّه لهذا الموعد بدلاً من جميع مواعيد المريض.": "When linked, alerts go to this appointment instead of all the patient's appointments.",
  "موعد التركيب الجديد": "New fitting appointment",
  "الساعة": "Time",
  "سيُنشأ موعد جديد تلقائياً (المدة 30 دقيقة، النوع = نوع العمل) ويُربط بطلب المخبر.": "A new appointment is created automatically (30 minutes, type = work type) and linked to the lab order.",
  "— غير مُحدّد —": "— Not set —",
  "يُعبّأ تلقائياً من الجلسة أو الموعد. مطلوب لاحتساب تكلفة المخبر على الطبيب الصحيح في التقارير.": "Filled automatically from the session or appointment. Needed to charge the lab cost to the right dentist in reports.",
  "المخبر": "Lab",
  "لم تُسجَّل أي مخابر بعد. اضغط على ＋ لإضافة أول مخبر.": "No labs recorded yet. Click ＋ to add the first lab.",
  "اللون (Shade)": "Shade",
  "تاريخ الإرسال": "Sent date",
  "يُختم تلقائياً عند الضغط على «تم التسليم للمخبر». عبّئه هنا فقط إن كان العمل قد سُلّم فعلاً.": "Stamped automatically when you press «Sent to the lab». Fill it here only if the work has already been handed over.",
  "📝 حُفظ الطلب — اضغط «تم التسليم للمخبر» عند تسليمه": "📝 Order saved — press «Sent to the lab» when you hand it over",
  "تاريخ الاستحقاق": "Due date",
  "🖨️ طباعة ورقة الطلب للمخبر": "🖨️ Print the order sheet for the lab",
  "يصيغ أمر المخبر من بيانات الطلب": "Writes the lab order from the order details",
  "🤖 صياغة أمر مخبر": "🤖 Write a lab order",
  "يصيغ أمراً منظّماً من نوع العمل والسن واللون وتاريخ الاستحقاق وكلماتك بالملاحظات — راجعه وعدّله ثم انسخه أو احفظه وأرسله للمخبر بزر «حفظ + واتساب».": "Writes a structured order from the work type, tooth, shade, due date and your notes — review and edit it, then copy it or save and send it to the lab with «Save + WhatsApp».",
  "📋 نسخ الأمر": "📋 Copy the order",
  "مخبر جديد": "New lab",
  "اسم المخبر *": "Lab name *",
  "توزيع الدفعة على الجلسات": "Allocate the payment to sessions",
  "وزّع المبلغ على الجلسات:": "Allocate the amount to sessions:",
  "رجوع لـ FIFO تلقائي": "Back to automatic FIFO",
  "حفظ التوزيع": "Save the allocation",
  "إرسال تذكير عبر WhatsApp": "Send a reminder on WhatsApp",
  "الموعد:": "Appointment:",
  "مراسلة عبر WhatsApp": "Message on WhatsApp",
  "اختر ما تريد إرساله للمريض عبر WhatsApp.": "Choose what to send the patient on WhatsApp.",
  "📝 استمارة المريض": "📝 Patient form",
  "ما سيُدمج بالملف عند الاعتماد": "What will be merged into the file on approval",
  "الدمجُ يضيف فقط ولا يحذف شيئاً من الملف — ألغِ تحديد أي بند لا تريده.": "Merging only adds and never removes anything from the file — untick any item you don't want.",
  "حفظ بلا دمج": "Save without merging",
  "✅ اعتماد ودمج": "✅ Approve and merge",
  "إرسال عبر WhatsApp": "Send on WhatsApp",
  "الرد على سؤال وصلك من المريض": "Reply to a question from the patient",
  "عند لصق سؤال يصير الحقل أعلاه توجيهاً اختيارياً لمضمون الرد.": "Once you paste a question, the field above becomes optional guidance for the reply.",
  "فتح WhatsApp": "Open WhatsApp",
  "معاينة": "Preview",
  "تنزيل": "Download",
  "🩻 رفع أشعة": "🩻 Upload an X-ray",
  "📡 حدّد النوع والأسنان ثم «إرسال للجهاز»، وصوّر بالحساس خلال 15 دقيقة — تصل الصورة إلى هذا المريض تلقائياً.": "📡 Choose the type and teeth, then «Send to the device», and take the image with the sensor within 15 minutes — it reaches this patient automatically.",
  "نوع الصورة": "Image type",
  "الأسنان الظاهرة": "Teeth shown",
  "(انقر السن لاختياره)": "(click a tooth to select it)",
  "مسح": "Clear",
  "🧒 أسنان لبنية": "🧒 Primary teeth",
  "تاريخ الالتقاط": "Capture date",
  "🏠 العيادة": "🏠 Clinic",
  "🏥 مركز أشعة": "🏥 Imaging center",
  "🧊 رابط CBCT لدى المركز (اختياري)": "🧊 CBCT link at the center (optional)",
  "الصورة ثلاثية الأبعاد تبقى بعارض المركز — يُحفظ الرابط وحده ويُفتح بنقرة.": "The 3D scan stays in the center's viewer — only the link is saved and opens with a click.",
  "⬆️ رفع": "⬆️ Upload",
  "🦷 صور السن": "🦷 Tooth images",
  "📁 تبويب الملفات": "📁 Files tab",
  "📎 أضف صورة": "📎 Add an image",
  "📸 صوّر": "📸 Capture",
  "⚖️ مقارنة": "⚖️ Compare",
  "🪞 انعكاس": "🪞 Mirror",
  "📸 التقاط": "📸 Capture",
  "✓ إنهاء ووسم اللقطات": "✓ Finish and tag the shots",
  "📥 وارد الأجهزة": "📥 Device inbox",
  "صور وصلت من الحساس بلا طلب مفتوح. «📎 لهذا المريض» تنقلها إلى ملفاته (بالسن المحدّد بالتبويب إن وُجد)، ثم عدّل وسمها من «✏️ وسم».": "Images that came from the sensor with no open request. «📎 To this patient» moves them to their files (with the tooth selected in the tab, if any); then edit their tags from «✏️ Tag».",
  "طباعة سجل المريض": "Print the patient record",
  "اختر نوع النسخة — بعد فتح حوار الطباعة يمكنك اختيار «حفظ كـ PDF».": "Choose the version — once the print dialog opens you can choose «Save as PDF».",
  "🗂️ ملف المريض": "🗂️ Patient file",
  "أرشيف داخلي كامل — مع الأسعار والمدفوعات": "Full internal archive — with prices and payments",
  "📄 ملف المريض — بدون أسعار": "📄 Patient file — without prices",
  "نسخة تُسلَّم للمريض": "A copy to hand to the patient",
  "🧾 كشف حساب": "🧾 Account statement",
  "جلسات + دفعات + تسويات — لفترة محددة أو كامل السجل": "Sessions + payments + adjustments — for a set period or the whole history",
  "🦷 خطة العلاج": "🦷 Treatment plan",
  "المخطّط فقط — مجمّع بمراحل، بأسماء مبسّطة": "Planned items only — grouped into phases, with simple names",
  "📋 نسخ الخطة نصياً (واتساب)": "📋 Copy the plan as text (WhatsApp)",
  "💰 خطة أقساط جديدة": "💰 New installment plan",
  "الخطة للجدولة والتذكير فقط — الدفعات تُسجَّل من «تسجيل دفعة» كالمعتاد وتُحتسب تلقائياً (بما فيها الدفعة الأولى).": "The plan is for scheduling and reminders only — payments are recorded from «Record a payment» as usual and counted automatically (including the first one).",
  "اسم الخطة (اختياري)": "Plan name (optional)",
  "الإجمالي (": "Total (",
  "قيمة القسط (": "Installment amount (",
  "عدد الأقساط": "Number of installments",
  "التكرار": "Frequency",
  "كل أسبوعين": "Every two weeks",
  "أسبوعي": "Weekly",
  "تاريخ أول قسط": "First installment date",
  "حفظ الخطة": "Save the plan",
  "🧾 كشف حساب المريض": "🧾 Patient account statement",
  "اختر الفترة. الكشف يعرض الجلسات المنجزة والدفعات والتسويات برصيد سابق ورصيد متحرّك — عرض فقط.": "Choose the period. The statement shows completed sessions, payments and adjustments with an opening and running balance — view only.",
  "كامل السجل": "Whole history",
  "مخصص": "Custom",
  "🖨️ طباعة الكشف": "🖨️ Print the statement",
  "📋 نسخ نصياً (واتساب)": "📋 Copy as text (WhatsApp)",
  "📁 تعبئة من قالب": "📁 Fill from a template",
  "الأدوية": "Medications",
  "دواء آخر": "Another medication",
  "ملاحظات عامة (اختياري)": "General notes (optional)",
  "حفظ هذه الأدوية كقالب لإعادة الاستخدام": "Save these medications as a reusable template",
  "حفظ الروشتة": "Save the prescription",
  "إدارة قوالب الروشتات": "Manage prescription templates",
  "📚 مكتبة SyDent الجاهزة": "📚 SyDent ready-made library",
  "— اختر تعليمات جاهزة —": "— Choose ready-made instructions —",
  "تعليمات جاهزة لأشيع العلاجات — اخترها ثم عدّل النص كما تشاء قبل الحفظ.": "Ready-made instructions for the most common treatments — pick one, then edit the text as you like before saving.",
  "📁 قوالبي الخاصة": "📁 My templates",
  "مرتبط بنوع علاج (اختياري)": "Linked to a treatment type (optional)",
  "— عام (بلا ربط) —": "— General (not linked) —",
  "اختر النطاق واكتب تلميحاً — ويصيغ التعليمات": "Choose the scope and type a hint — it writes the instructions",
  "بعد العلاج": "After treatment",
  "قبل العلاج": "Before treatment",
  "🤖 اقترح تعليمات بالذكاء الاصطناعي": "🤖 Suggest instructions with AI",
  "نص التعليمات *": "Instructions text *",
  "راجع النص وعدّله قبل الحفظ — يُطبع أو يُرسل للمريض كما هو.": "Review and edit the text before saving — it's printed or sent to the patient as is.",
  "حفظ هذه التعليمات كقالب لإعادة الاستخدام مع مرضى آخرين": "Save these instructions as a template to reuse with other patients",
  "حفظ التعليمات": "Save the instructions",
  "إدارة قوالب التعليمات": "Manage instruction templates",
  "قالب تعليمات جديد": "New instructions template",
  "راجع النص وعدّله قبل الحفظ — سيُعاد استخدامه مع مرضى آخرين.": "Review and edit the text before saving — it will be reused with other patients.",
  "خصم مواد من المخزون": "Deduct materials from inventory",
  "هذا العلاج يستهلك المواد التالية. راجع الكميات (يمكن تعديلها) ثم أكّد الخصم، أو تخطَّ.": "This treatment uses the following materials. Review the quantities (you can edit them), then confirm the deduction or skip.",
  "تخطّي": "Skip",
  "تأكيد الخصم": "Confirm the deduction",
  "ملخّص للملف، وتقرير إحالة، وشرح الخطة للمريض": "File summary, referral report and plan explanation for the patient",
  "الرقم غير صحيح — للأرقام غير السورية أضف رمز الدولة": "Invalid number — for non-Syrian numbers add the country code",
  "أعلام المريض — وسمٌ إداري يظهر بالبطاقة وقائمة المرضى": "Patient flags — an admin tag shown on the card and in the patient list",
  "لا يوجد علاج منجز بعد": "No completed treatment yet",
  "أقسام ملف المريض": "Patient file sections",
  "من عدّل ماذا في ملف المريض ومتى": "Who changed what in the patient file, and when",
  "كل الجلسات والمواعيد والمدفوعات بترتيب زمني": "All sessions, appointments and payments in time order",
  "للأرقام غير السورية أضف رمز الدولة (مثال +90…) — عدّله من زر تعديل": "For non-Syrian numbers add the country code (e.g. +90…) — change it from the edit button",
  "يعرض للمريض: المواعيد · خطة العلاج · التعليمات والروشتات · العلاجات السابقة (يُضبط من الإعدادات)": "Shows the patient: appointments · treatment plan · instructions and prescriptions · past treatments (set in Settings)",
  "ابحث بالاسم أو الهاتف…": "Search by name or phone…",
  "طباعة مخطط الأسنان بترويسة العيادة": "Print the dental chart with the clinic letterhead",
  "إظهار خيارات الأسنان اللبنية/المختلطة (لحالة نادرة كسنّ لبني محتجَز عند بالغ)": "Show primary/mixed dentition options (for rare cases such as a retained primary tooth in an adult)",
  "لوحة رسم مؤقتة فوق المخطط للشرح للمريض — تُمسح عند الإغلاق": "A temporary drawing layer over the chart to explain to the patient — cleared on close",
  "لون القلم": "Pen color",
  "مساحة رسم المسودة": "Sketch drawing area",
  "العلاج المخطط (لم يُنجز بعد) — تهشيرٌ بلون العلاج": "Planned treatment (not done yet) — hatched in the treatment's color",
  "موجود مسبقاً من عيادتنا — تعبئةٌ أفتح · من عيادة أخرى — أفتح بإطارٍ متقطّع": "Existing from our clinic — lighter fill · from another clinic — lighter with a dashed border",
  "العلاج المحوّل لطبيب آخر — إطارٌ منقّط": "Treatment referred to another dentist — dotted border",
  "حالة سريرية للمتابعة فقط — بدون تكلفة": "Clinical finding for follow-up only — no cost",
  "بحث في الملاحظات، الطبيب، نوع العلاج...": "Search notes, dentist, treatment type...",
  "الفحص المقارَن به": "Exam to compare with",
  "مبلغ كان مستحقاً على المريض قبل بدء استعمال النظام": "An amount the patient owed before the clinic started using the system",
  "ربط الملف بسنّ محدد (اختياري)": "Link the file to a specific tooth (optional)",
  "كاميرا الفم أو أي كاميرا موصولة — معاينة حيّة والتقاطٌ مباشر إلى ملفات المريض": "An intraoral camera or any connected camera — live preview and direct capture into the patient's files",
  "تصفية المراسلات": "Filter messages",
  "تصفية المواعيد": "Filter appointments",
  "الحضور ÷ (الحضور + عدم الحضور) — الملغاة لا تُحسب": "Attended ÷ (attended + no-shows) — cancelled ones don't count",
  "فتح الموعد بصفحة المواعيد": "Open the appointment in the appointments page",
  "مثال: 50000": "e.g. 50000",
  "أي ملاحظات…": "Any notes…",
  "مثال: 150000": "e.g. 150000",
  "مثال: رصيد متبقٍ من تركيب تاج سابق…": "e.g. balance left from an earlier crown…",
  "مثال: 20000": "e.g. 20000",
  "مثال: خصم مجاملة، أو إعادة دفعة زائدة…": "e.g. courtesy discount, or refund of an overpayment…",
  "مثال: حشوة ضرس عقل أيسر": "e.g. filling on the left wisdom tooth",
  "حفظ نص الملاحظة الحالي كقالب قابل لإعادة الاستخدام": "Save the current note text as a reusable template",
  "حذف القالب المحدد": "Delete the selected template",
  "حفظ سبب الكتاب الحالي كقالب": "Save the current letter reason as a template",
  "مثال: السن 36 — أو: 36 و38": "e.g. tooth 36 — or: 36 and 38",
  "مثال: د. سامر الخطيب": "e.g. Dr. Samer Al-Khatib",
  "مثال: أخصائي جراحة فموية — يُكتب كما تُدخله ولا يُستنتج": "e.g. oral surgeon — written as you enter it, not inferred",
  "مثال: نزف لثوي متكرر حول تاج السن 36 رغم التقليح — إحالة لتقييم لثوي": "e.g. recurrent gingival bleeding around the crown on 36 despite scaling — referral for a periodontal assessment",
  "مثال: تركيب تلبيستين على 16 و 26…": "e.g. two crowns on 16 and 26…",
  "09XXXXXXXX — غير سوري؟ +رمز الدولة": "09XXXXXXXX — not Syrian? +country code",
  "حساسية أخرى: مثال بنسلين، لاتكس…": "Other allergy: e.g. penicillin, latex…",
  "تحذير آخر يكتبه الطبيب (اختياري)…": "Another alert written by the dentist (optional)…",
  "أمراض مزمنة، أدوية، ملاحظات…": "Chronic conditions, medications, notes…",
  "مثال: 18": "e.g. 18",
  "مثال: Straumann BLT": "e.g. Straumann BLT",
  "المعرّف الكتالوجي": "Catalog ID",
  "رقم التشغيلة": "Lot number",
  "عظم مطعّم، ISQ، مضاعفات…": "Bone graft, ISQ, complications…",
  "اسم القالب (مثال: Straumann BLT ⌀4.1×10)": "Template name (e.g. Straumann BLT ⌀4.1×10)",
  "مثال: Straumann BLT ⌀4.1×10": "e.g. Straumann BLT ⌀4.1×10",
  "ملاحظات افتراضية تُنسخ مع كل استخدام…": "Default notes copied on every use…",
  "حفظ حقول هذا الطلب كقالب قابل لإعادة الاستخدام": "Save this order's fields as a reusable template",
  "مثال: 36": "e.g. 36",
  "إضافة مخبر جديد": "Add a new lab",
  "مثال: A2": "e.g. A2",
  "مثال: 80000": "e.g. 80000",
  "تفريغ التاريخ — يُحفظ الطلب كمسودّة": "Clear the date — the order is saved as a draft",
  "أي ملاحظات للمخبر…": "Any notes for the lab…",
  "الأمر المولَّد سيظهر هنا — قابل للتعديل قبل النسخ أو الحفظ والإرسال.": "The generated order appears here — editable before copying or saving and sending.",
  "مثال: مخبر النور للأسنان": "e.g. Al-Nour Dental Lab",
  "مثال: 0934012433": "e.g. 0934012433",
  "عنوان، تخصص، أوقات العمل…": "Address, specialty, working hours…",
  "حذف التوزيع اليدوي وإعادة التوزيع تلقائياً بنظام FIFO": "Remove the manual allocation and reallocate automatically (FIFO)",
  "الرسالة...": "Message...",
  "مثال: اعتذار عن تأجيل موعد، أو تذكير بمستحقات مالية على المريض": "e.g. an apology for a rescheduled appointment, or a reminder of an outstanding balance",
  "الصق سؤال المريض هنا — مثال: ضرسي عم يوجعني بعد الحشوة، طبيعي؟": "Paste the patient's question here — e.g. my molar hurts after the filling, is that normal?",
  "اسم المركز (اختياري)": "Center name (optional)",
  "الكاميرا": "Camera",
  "مثال: تقويم": "e.g. orthodontics",
  "مثال: مراجعة بعد أسبوع، الامتناع عن المشروبات الساخنة…": "e.g. review in a week, avoid hot drinks…",
  "اسم القالب (مثال: صادّ + مسكّن بعد القلع)": "Template name (e.g. antibiotic + painkiller after extraction)",
  "نطاق التعليمات": "Instructions scope",
  "اختياري — مثال: تعليمات بعد قلع جراحي مع تأكيد على الثلج": "Optional — e.g. instructions after a surgical extraction, stressing ice",
  "اسم القالب (مثال: تعليمات بعد القلع)": "Template name (e.g. post-extraction instructions)",
  "مثال: تعليمات بعد قلع السن": "e.g. instructions after a tooth extraction",
  "اكتب نص التعليمات هنا…": "Type the instructions here…",
  "بعد يومين": "In 2 days",
  "قبل يومين": "2 days ago",
  "بعد شهر": "In a month",
  "قبل شهر": "A month ago",
  "بعد شهرين": "In 2 months",
  "قبل شهرين": "2 months ago",
  "بعد سنة": "In a year",
  "قبل سنة": "A year ago",
  "بعد سنتين": "In 2 years",
  "قبل سنتين": "2 years ago",
  "بعد يوم": "In a day",
  "قبل يوم": "A day ago",
  "📌 الحالة": "📌 Status",
  "📌 موجود مسبقاً — توثيق على المخطط فقط: بلا تكلفة ولا سطر بالحساب.": "📌 Pre-existing — charted only: no fee and no line on the account.",
  "⬆ تغيير": "⬆ Change",
  "العودة لشريط الاختيار": "Back to the selection bar",
  "⭐ المفضلة": "⭐ Favourites",
  "🔥 شائعة": "🔥 Common",
  "اختر علاجاً من الشريط": "Choose a treatment from the bar",
  "🦷 علاجات العيادة": "🦷 Clinic treatments",
  "مثال: • اعضض على الشاش نصف ساعة. • تجنّب المضمضة القوية اليوم. • مسكّن عند اللزوم. • راجع العيادة عند نزف مستمر.": "e.g. • Bite on the gauze for half an hour. • Avoid vigorous rinsing today. • A painkiller if needed. • Contact the clinic if bleeding continues.",
  "المتبقي": "Balance",
  "· جلسات:": "· Sessions:",
  "جلسات:": "Sessions:",
  "حشوة": "Filling",
  "قلع": "Extraction",
  "تنظيف": "Cleaning",
  "تلبيس (تاج)": "Crown",
  "قناة جذر": "Root canal",
  "تركيب طقم": "Denture",
  "تبييض": "Whitening",
  "زراعة": "Implant",
  "أشعة": "X-ray",
  "استشارة": "Consultation",
  "رقم الهاتف (واتساب WhatsApp)": "Phone number (WhatsApp)",
  "💬 حفظ + واتساب": "💬 Save + WhatsApp"
});
window.SyI18nPatterns.push(
  [/^(\d+) سنة$/, '$1 years'],
  [/^يعرض (\d+) من (\d+) حدث$/, 'Showing $1 of $2 events'],
  [/^(.+) — 📅 (\S+) الساعة (.+)$/, '$1 — 📅 $2 at $3'],
  [/^(.+) — 📋 موعد مخطّط \(بلا تاريخ\)$/, '$1 — 📋 Planned appointment (no date)'],
  [/^وبعده (?:موعدٌ آخر|موعدان آخران|(\d+) (?:مواعيد أخرى|موعداً آخر))$/, function (m, n) { return 'and ' + (n || (/موعدان/.test(m) ? 2 : 1)) + ' more after it'; }],
  [/^⚠️ تكرّر عدم حضور المريض (\d+) مرات — آخرها (.+)\. يُفضَّل تأكيد موعده القادم قبل يومه\.$/, '⚠️ The patient has missed $1 appointments — most recently $2. Consider confirming the next appointment beforehand.'],
  [/^(بعد|قبل) (\d+) (أيام|يوماً|أشهر|شهراً|سنوات|سنة)$/, function (m, d, n, u) { var w = /^(أيام|يوماً)$/.test(u) ? 'days' : /^(أشهر|شهراً)$/.test(u) ? 'months' : 'years'; return d === 'بعد' ? 'In ' + n + ' ' + w : n + ' ' + w + ' ago'; }],
  [/^↻ أُعيد الحجز: (.+)$/, '↻ Rebooked: $1'],
  [/^السن (\d+)$/, 'Tooth $1'],
  [/^(\d+) قادمة$/, '$1 upcoming'],
  [/^\((\d+) من (\d+)\)$/, '($1 of $2)'],   /* «نسبة الحضور 67% (2 من 3)» بتبويب المواعيد */
  [/^⚠️ تحذير طبي: (.+) — انقر لعرض النص كاملاً$/, '⚠️ Medical alert: $1 — click to see the full text']
);

/* ── Phase 5: appointments (appointments.html) ── */
Object.assign(window.SyI18nDict, {
  "جدول مواعيد العيادة، والمواعيد التي لم يُحدَّد تاريخها بعد، وطلبات الحجز الواردة.": "The clinic's appointment calendar, appointments without a date yet, and incoming booking requests.",
  "إغلاق وقت": "Block time",
  "قائمة الانتظار": "Waitlist",
  "الجدول": "Calendar",
  "طلبات الحجز": "Booking requests",
  "التذكير بالمواعيد": "Appointment reminders",
  "اختر طريقة العرض من اليسار، وتنقّل بين الفترات من اليمين. اضغط على أي موعد لفتحه.": "Choose a view, and move between periods with the arrows. Click any appointment to open it.",
  "أسبوع": "Week",
  "شهر": "Month",
  "أحد": "Sun",
  "إثنين": "Mon",
  "ثلاثاء": "Tue",
  "أربعاء": "Wed",
  "خميس": "Thu",
  "جمعة": "Fri",
  "سبت": "Sat",
  "قائمة": "List",
  "حسب الكرسي": "By chair",
  "اسم المريض *": "Patient name *",
  "موعد الزيارة": "Visit time",
  "موعد بلا تاريخ": "Appointment without a date",
  "يُحفظ من دون تاريخ أو وقت، ويُحدَّدان لاحقاً عند تأكيد المريض.": "Saved without a date or time; both are set later once the patient confirms.",
  "هذا موعد بلا تاريخ، فلا حاجة إلى إدخال التاريخ والوقت الآن. حدّدهما لاحقاً بزر «جدولة الآن».": "This appointment has no date, so there's no need to enter the date and time now. Set them later with «Schedule now».",
  "العلاج والطبيب": "Treatment and dentist",
  "قالب جاهز (اختياري)": "Preset (optional)",
  "يملأ المدة ونوع العلاج تلقائياً.": "Fills in the duration and treatment type automatically.",
  "— بدون قالب —": "— No preset —",
  "— بدون تحديد —": "— Not specified —",
  "الغرفة": "Room",
  "— بدون تخصيص —": "— Not assigned —",
  "خيارات وملاحظات": "Options and notes",
  "يرغب المريض بموعد أبكر إن توفّر (يُضاف إلى قائمة الانتظار)": "The patient wants an earlier slot if one opens up (added to the waitlist)",
  "تكرار الموعد": "Repeat",
  "للمواعيد الدورية، مثل جلسات التقويم والمراجعات.": "For recurring appointments, such as orthodontic sessions and check-ups.",
  "بلا تكرار": "No repeat",
  "أسبوعياً": "Weekly",
  "شهرياً (نفس اليوم)": "Monthly (same day)",
  "إلغاء بقية السلسلة": "Cancel the rest of the series",
  "حجز أفراد الأسرة بعده": "Book family members after it",
  "في اليوم نفسه ومع الطبيب والكرسي نفسيهما، كلٌّ منهم بعد الآخر بمقدار المدة.": "Same day, same dentist and chair, one after the other by the duration.",
  "إكمال الموعد + كل العلاجات المخطّطة": "Complete the appointment + all planned treatments",
  "المخبر — مرتبط بهذا الموعد": "Lab — linked to this appointment",
  "إدارة المخابر ←": "Manage labs →",
  "ملفات هذا الموعد": "Files for this appointment",
  "انقر أو اسحب لرفع صورة أشعة / مستند لهذا الموعد": "Click or drag to upload an X-ray / document for this appointment",
  "تطبيق رسم عدم الحضور": "Apply the no-show fee",
  "جدولة الآن": "Schedule now",
  "⚡ قائمة الانتظار — يرغبون بموعد أبكر": "⚡ Waitlist — want an earlier slot",
  "العلاجات المكتملة تستهلك المواد التالية (مجموع كل الجلسات). راجع الكميات (يمكن تعديلها) ثم أكّد الخصم، أو تخطَّ.": "The completed treatments use the following materials (total across all sessions). Review the quantities (you can edit them), then confirm the deduction or skip.",
  "إنهاء الموعد + إكمال العلاجات": "Finish the appointment + complete the treatments",
  "علاجات مخطّطة لهذا الموعد:": "Treatments planned for this appointment:",
  "طلبات مخبر مرتبطة:": "Linked lab orders:",
  "لا توجد علاجات مخطّطة لهذا الموعد. سيتم فقط تسجيل وقت الخروج.": "No treatments are planned for this appointment. Only the check-out time will be recorded.",
  "⏸️ فقط تسجيل الخروج": "⏸️ Check out only",
  "خرج + إكمال المحدد": "Check out + complete selected",
  "⏳ جارٍ الحفظ…": "⏳ Saving…",
  "⚠️ تم إكمال العلاج، وتعذّر إكمال الموعد المرتبط — أنهِه من تبويب المواعيد": "⚠️ Treatment completed, but its appointment could not be completed — end it from the Appointments tab",
  "⚠️ هذا العلاج مربوط بموعد «عدم حضور».": "⚠️ This treatment is linked to a “no show” appointment.",
  "⚠️ هذا العلاج مربوط بموعد «ملغى».": "⚠️ This treatment is linked to a “cancelled” appointment.",
  "الموعد يبقى كما هو، والعلاج يُفصل عنه.": "The appointment stays as it is, and the treatment is detached from it.",
  "✅ تم إكمال العلاج • وبقي موعده «عدم حضور»": "✅ Treatment completed • its appointment stays “no show”",
  "✅ تم إكمال العلاج • وبقي موعده «ملغى»": "✅ Treatment completed • its appointment stays “cancelled”",
  "ℹ️ هذا العلاج اكتمل من مكان آخر — حُدّثت البطاقة": "ℹ️ This treatment was completed elsewhere — the card has been refreshed",
  "⚠️ هذا العلاج حُذف من مكان آخر — حُدّثت البطاقة": "⚠️ This treatment was deleted elsewhere — the card has been refreshed",
  "✅ استُكمل حفظ إنهاء موعد انقطع بترك الصفحة": "✅ Finished saving a checkout that was cut off when the page was left",
  "⚠️ تغيّرت علاجات هذا الموعد من مكان آخر — لم يُحفظ شيء، راجعها وأعد المحاولة": "⚠️ This appointment's treatments were changed elsewhere — nothing was saved, review them and try again",
  "⚠️ الموعد حُذف أو تغيّر من مكان آخر — لم يُحفظ شيء": "⚠️ The appointment was deleted or changed elsewhere — nothing was saved",
  "📴 لا يوجد اتصال — لم يُحفظ شيء، أعد المحاولة عند عودة الإنترنت": "📴 No connection — nothing was saved, try again when the internet is back",
  "⚠️ لم يتأكد الحفظ — تحقّق من الاتصال واضغط مرة ثانية": "⚠️ Saving was not confirmed — check the connection and press again",
  "⚠️ تعذّر إنهاء الموعد — لم يُحفظ شيء، أعد المحاولة": "⚠️ Could not end the appointment — nothing was saved, try again",
  "إغلاق فترة من الجدول: استراحة أو إجازة أو اجتماع": "Block a period in the calendar: a break, leave or meeting",
  "مرضى يرغبون بموعد أبكر إن توفّر": "Patients who want an earlier slot if one opens up",
  "أقسام المواعيد": "Appointment sections",
  "الفترة السابقة": "Previous period",
  "الفترة التالية": "Next period",
  "أنت على اليوم الحالي": "You're on today",
  "طريقة العرض": "View",
  "ابحث أو اكتب الاسم…": "Search or type the name…",
  "مثال: تركيب تلبيستين على 16 و 26، أو متابعة علاج عصب…": "e.g. two crowns on 16 and 26, or a root canal follow-up…",
  "عدد المواعيد الكلي": "Total appointments",
  "الانتقال إلى اليوم": "Go to today",
  "مواعيد متّفق عليها مع المريض ولم يُحدَّد تاريخها بعد. اضغط «جدولة الآن» عند تأكيد الموعد.": "Appointments agreed with the patient that don't have a date yet. Click «Schedule now» once the appointment is confirmed.",
  "طلبات حجز وصلت من صفحة الحجز الإلكتروني، وتنتظر التأكيد أو الرفض.": "Booking requests from the online booking page, waiting to be confirmed or declined.",
  "🌐 طلبات الحجز الإلكتروني — لا طلبات بانتظار التأكيد ✅": "🌐 Online booking requests — none waiting for confirmation ✅",
  "لا طلبات حجز بعد — شارك رابط البوابة من الإعدادات": "No booking requests yet — share the portal link from Settings",
  "المواعيد القريبة التي يحين وقت تذكير أصحابها أو تأكيد حضورهم.": "Upcoming appointments whose patients are due a reminder or an attendance confirmation.",
  "قائمة الاتصالات": "Call list",
  "بحاجة إلى تأكيد": "Needs confirmation",
  "· خلال الـ48 ساعة القادمة": "· in the next 48 hours",
  "تذكير واتساب": "WhatsApp reminder",
  "نسخ رسالة التذكير": "Copy the reminder message",
  "تم التأكيد": "Confirmed",
  "✅ تم التأكيد": "✅ Confirmed",
  "بعد غد": "The day after tomorrow",
  "المدة (دقيقة)": "Duration (minutes)"
});
window.SyI18nPatterns.push(
  [/^\+(\d+) أكثر$/, '+$1 more'],
  [/^(.+) \((\d+) د\)$/, '$1 ($2 min)'],
  [/^(.+?) • (\d+)د • (.+)$/, '$1 • $2 min • $3']
);

/* ── Phase 6: treatments, doctors, labs, radiology ── */
Object.assign(window.SyI18nDict, {
  "العلاجات التي تقدّمها العيادة بأسعارها وألوانها على مخطط الأسنان. تظهر هذه القائمة عند تسجيل أي جلسة.": "The treatments the clinic offers, with their prices and colors on the dental chart. This list appears whenever a session is recorded.",
  "استعادة الافتراضي": "Restore defaults",
  "طباعة الدليل": "Print the guide",
  "＋ علاج جديد": "＋ New treatment",
  "التصنيف": "Category",
  "يطبَّق على": "Applies to",
  "تاج (سطح)": "Crown (surface)",
  "خصائص": "Properties",
  "علاج واحد": "1 treatment",
  "✕ مسح الفلاتر": "✕ Clear filters",
  "↕️ إعادة الترتيب بالسحب متوقفة أثناء الفلترة": "↕️ Drag to reorder is off while filtering",
  "🦷 سطح تاج": "🦷 Crown surface",
  "☆ مفضّل": "☆ Favorite",
  "🧰 المواد": "🧰 Materials",
  "⏸️ تعطيل": "⏸️ Disable",
  "لا توجد علاجات تطابق البحث": "No treatments match the search",
  "＋ إضافة علاج جديد": "＋ Add a new treatment",
  "الأساسيات": "Basics",
  "اسم العلاج": "Treatment name",
  "السعر (": "Price (",
  "تشخيصي (أشعة، استشارة)": "Diagnostic (X-ray, consultation)",
  "وقائي (تنظيف، فلوريد)": "Preventive (cleaning, fluoride)",
  "ترميمي (حشوات)": "Restorative (fillings)",
  "معالجة لبية (قناة جذر)": "Endodontic (root canal)",
  "جراحي (قلع، جراحة فموية)": "Surgical (extraction, oral surgery)",
  "تعويضات ثابتة (تاج، جسر)": "Fixed prosthodontics (crown, bridge)",
  "تعويضات متحركة (جهاز كامل، جزئي)": "Removable prosthodontics (complete, partial denture)",
  "تجميلي (تبييض)": "Cosmetic (whitening)",
  "تعويض تجميلي (فينير، زركون)": "Cosmetic prosthetics (veneer, zirconia)",
  "معالجة لثوية (تقليح، كحت)": "Periodontal (scaling, curettage)",
  "أطفال (لبني، حافظ مسافة)": "Pediatric (primary, space maintainer)",
  "أسعار مخصصة للأطباء": "Custom prices per dentist",
  "اختياري": "Optional",
  "اتركه فارغاً ليتبع الطبيبُ السعرَ الأساسي.": "Leave it empty for the dentist to use the base price.",
  "على مخطط الأسنان": "On the dental chart",
  "🔒 نطاق هذا العلاج ثابت — هندسته خاصة بمخطط الأسنان ولا يمكن تغييرها": "🔒 This treatment's scope is fixed — its shape is built into the dental chart and can't be changed",
  "سطح تاج": "Crown surface",
  "حشوة، ترميم": "Filling, restoration",
  "جذر السن": "Tooth root",
  "معالجة لبية": "Endodontic treatment",
  "السن كاملاً": "Whole tooth",
  "أشعة، بتر لب": "X-ray, pulpotomy",
  "التاج كامل": "Whole crown",
  "تلبيسة": "Crown",
  "جسر": "Bridge",
  "تعويض سنّ مفقود": "Replaces a missing tooth",
  "يُخفي السن": "Hides the tooth",
  "غرسة + تاج": "Implant + crown",
  "جهاز كامل": "Complete denture",
  "طقم فكٍّ كامل": "Full-arch denture",
  "جهاز جزئي": "Partial denture",
  "يعوّض أسناناً مفقودة": "Replaces missing teeth",
  "ربع": "Quadrant",
  "تقليح ربع": "Quadrant scaling",
  "فك كامل": "Full jaw",
  "تقويم، تبييض": "Orthodontics, whitening",
  "فم كامل": "Full mouth",
  "نوع الأسنان": "Dentition",
  "الكل (لبنية ودائمة)": "All (primary and permanent)",
  "لبنية فقط": "Primary only",
  "دائمة فقط": "Permanent only",
  "على أيّ أسنانٍ يظهر العلاج عند النقر على سنّ.": "Which teeth show the treatment when a tooth is clicked.",
  "اللون والمعاينة": "Color and preview",
  "هكذا سيظهر العلاج على المخطط": "This is how the treatment will look on the chart",
  "يقبل عدد وحدات": "Accepts a number of units",
  "يُظهر حقل «عدد الوحدات» بمودال العلاج فيضرب السعر (أشعة ×4، تقليح بأربعة أرباع). التكلفة المحفوظة تبقى الإجمالي.": "Shows a «Number of units» field in the treatment window that multiplies the price (X-ray ×4, scaling in four quadrants). The saved cost stays the total.",
  "يظهر عند النقر على سنّ مقلوع": "Shows when an extracted tooth is clicked",
  "لعلاجات موقع القلع (ضماد سنخ، طعم عظمي) — يبقى السن مقلوعاً.": "For extraction-site treatments (socket dressing, bone graft) — the tooth stays extracted.",
  "سير العمل": "Workflow",
  "يحتاج إرسالاً للمخبر": "Needs a lab",
  "يفتح طلبَ مخبرٍ تلقائياً عند تسجيل العلاج.": "Opens a lab order automatically when the treatment is recorded.",
  "مدّة المخبر المعتادة": "Usual lab turnaround",
  "أيام دوام · اختياري": "working days · optional",
  "يُحسب منها تاريخُ الاستحقاق تلقائياً بطلب المخبر، وتُستثنى أيامُ عطلة العيادة.": "The lab order's due date is calculated from it automatically, skipping the clinic's days off.",
  "ملاحظات افتراضية للجلسة": "Default session notes",
  "تُعبّأ تلقائياً بالجلسة المنجزة، ويمكن تعديلها في كل جلسة.": "Filled in automatically on the completed session, and editable in each session.",
  "ما يراه المريض": "What the patient sees",
  "الاسم المبسّط": "Simple name",
  "يظهر بدليل العلاجات المطبوع والإيصالات؛ إن تُرك فارغاً يُعرض اسم العلاج.": "Shown on the printed treatment guide and receipts; if empty, the treatment name is shown.",
  "المواد المستهلكة": "Materials used",
  "المواد المرتبطة هنا تُخصم تلقائياً من المخزون عند تسجيل جلسة بهذا العلاج (بعد تأكيدك).": "Materials linked here are deducted from inventory automatically when a session with this treatment is recorded (after you confirm).",
  "الكمية = ما يُستهلك بنفس وحدة الصنف في المخزون": "Quantity = what is used, in the item's inventory unit",
  "(مثال: إن كانت وحدة الكفوف «زوج»، اكتب 1 = زوج واحد لكل جلسة).": "(e.g. if gloves are counted in «pairs», type 1 = one pair per session).",
  "لا توجد أصناف في المخزون بعد. أضف أصنافاً من صفحة": "There are no inventory items yet. Add items from the",
  "أولاً.": "page first.",
  "الصنف": "Item",
  "الكمية": "Quantity",
  "الوحدة": "Unit",
  "إضافة مادة": "Add a material",
  "حفظ المواد": "Save the materials",
  "إرجاع القائمة إلى العلاجات الافتراضية للنظام": "Reset the list to the system's default treatments",
  "طباعة دليل العلاجات والألوان": "Print the treatment and color guide",
  "ابحث باسم العلاج...": "Search by treatment name...",
  "اضغط للتعديل": "Click to edit",
  "اسحب لإعادة الترتيب": "Drag to reorder",
  "غير مفضّل": "Not a favorite",
  "إضافة للمفضلة — تظهر أولاً في مخطط الأسنان": "Add to favorites — shown first on the dental chart",
  "نسخ · المواد · تعطيل · حذف": "Copy · materials · disable · delete",
  "إنشاء نسخة جديدة من هذا العلاج": "Create a copy of this treatment",
  "ربط مواد المخزون التي تُستهلك مع هذا العلاج (تُخصم تلقائياً عند الجلسة)": "Link the inventory materials this treatment uses (deducted automatically in the session)",
  "تعطيل العلاج (يخفيه من قائمة العلاجات في مخطط الأسنان)": "Disable the treatment (hides it from the dental chart's treatment list)",
  "مثال: حشوة كومبوزيت": "e.g. composite filling",
  "تغيير اللون": "Change the color",
  "مثال: 5": "e.g. 5",
  "مثال: المخدّر المستخدم، التقنية…": "e.g. the anesthetic used, the technique…",
  "مثال: حشوة بيضاء صغيرة": "e.g. small white filling",
  "الأطباء الذين يعملون في العيادة، ونسبة كل طبيب ولونه. إضافة طبيب أو حذفه تتم من صفحة الموظفين، والسعر الخاص بطبيب يُحدَّد من قائمة العلاجات.": "The dentists who work at the clinic, with each one's share and color. Dentists are added or removed from the Staff page, and a price for a specific dentist is set from the treatment list.",
  "لا يوجد أطباء بعد": "No dentists yet",
  "أضف أول طبيب من صفحة الموظفين — سيظهر هنا تلقائياً.": "Add the first dentist from the Staff page — they'll show up here automatically.",
  "＋ إضافة طبيب من صفحة الموظفين": "＋ Add a dentist from the Staff page",
  "＋ إضافة طبيب": "＋ Add a dentist",
  "التخصص / الدور": "Specialty / role",
  "اللون المميّز (يظهر في كشف الحساب)": "Color (shown on the account statement)",
  "اختر أي لون — يظهر بجانب اسم الطبيب": "Pick any color — shown next to the dentist's name",
  "نسبة الطبيب من الجلسة (%)": "Dentist's share of the session (%)",
  "ساعات العمل (أسبوعياً)": "Working hours (per week)",
  "د. أحمد محمد": "Dr. Ahmad Mohammad",
  "مثلاً: تقويم / لب وجذور / طبيب عام": "e.g. orthodontics / endodontics / general dentist",
  "مثلاً: 40": "e.g. 40",
  "مثلاً: 24": "e.g. 24",
  "أي تفاصيل إضافية...": "Any extra details...",
  "طلبات المخبر لكل مريض من الإرسال حتى التسليم، وحساب كل مخبر وما دُفع له.": "Lab orders for each patient from sending to delivery, and each lab's account and what it has been paid.",
  "قيد العمل": "In progress",
  "جاهز للتركيب": "Ready to fit",
  "طلبات هذا الشهر": "Orders this month",
  "مستحق للمخابر (": "Owed to labs (",
  "المخابر المسجّلة": "Registered labs",
  "لا توجد مخابر مسجّلة": "No registered labs",
  "ابدأ بإضافة مخبر لتتمكن من إنشاء طلبات": "Add a lab first so you can create orders",
  "⏰ قارب الموعد": "⏰ Due soon",
  "📅 بلا موعد تركيب": "📅 No fitting appointment",
  "📝 مسودّات": "📝 Drafts",
  "تم التركيب": "Fitted",
  "اللون": "Shade",
  "الإرسال": "Sent",
  "الاستحقاق": "Due",
  "التكلفة": "Cost",
  "لا توجد طلبات مخابر": "No lab orders",
  "ابدأ بإضافة أول طلب لمتابعة الأعمال التعويضية مع المخبر.": "Add the first order to track prosthetic work with the lab.",
  "لم تُسجَّل أي مخابر بعد. اضغط على ＋ بجانب حقل المخبر لإضافة أول مخبر.": "No labs recorded yet. Click ＋ next to the lab field to add the first lab.",
  "يُعبّأ تلقائياً من الموعد. مطلوب لاحتساب تكلفة المخبر على الطبيب الصحيح في التقارير.": "Filled automatically from the appointment. Needed to charge the lab cost to the right dentist in reports.",
  "كشف حساب المخبر": "Lab account statement",
  "➕ تسجيل دفعة للمخبر": "➕ Record a payment to the lab",
  "مصدر النقد": "Cash source",
  "💾 حفظ الدفعة": "💾 Save the payment",
  "ابحث باسم المريض أو المخبر…": "Search by patient or lab name…",
  "بحث في طلبات المخبر": "Search lab orders",
  "عدد الطلبات بالصفحة": "Orders per page",
  "«من خارج الدرج» (خزنة · جيب الطبيب): يُسجَّل بالحسابات ولا يُخصم من إقفال الصندوق": "«Outside the drawer» (safe · dentist's pocket): recorded in the accounts but not deducted from the cash-drawer close",
  "مثال: دفعة كشف تموز": "e.g. July statement payment",
  "العودة إلى الرئيسية": "Back to the dashboard",
  "صور الأشعة والصور السريرية لجميع مرضى العيادة في مكان واحد. تُرفع الصور من ملف المريض.": "X-rays and clinical photos for all the clinic's patients in one place. Images are uploaded from the patient file.",
  "صور سريرية": "Clinical photos",
  "إجمالي الصور": "Total images",
  "عدد المرضى": "Patients",
  "مربوطة بسن": "Linked to a tooth",
  "كل الفترات": "All periods",
  "آخر 30 يوماً": "Last 30 days",
  "آخر 3 أشهر": "Last 3 months",
  "آخر سنة": "Last year",
  "كل الأسنان": "All teeth",
  "لا توجد أشعة بعد": "No X-rays yet",
  "تُرفع الصور من ملف المريض ← تبويب «الملفات» بتصنيف «أشعة»، وتظهر هنا تلقائياً.": "Images are uploaded from the patient file → «Files» tab with the «X-ray» category, and show up here automatically.",
  "فتح الأصل": "Open the original",
  "السطوع": "Brightness",
  "التباين": "Contrast",
  "عكس الألوان": "Invert colors",
  "إعادة ضبط": "Reset",
  "🔍 بحث باسم المريض أو اسم الملف…": "🔍 Search by patient or file name…",
  "بحث": "Search",
  "الفترة": "Period",
  "عارض الصور": "Image viewer",
  "التالية": "Next",
  "تكبير": "Zoom in",
  "تصغير": "Zoom out",
  "لا توجد علاجات": "No treatments",
  "علاجان": "2 treatments",
  "فحص، تنظيف": "Exam, cleaning",
  "الهاتف (واتساب WhatsApp)": "Phone (WhatsApp)",
});
window.SyI18nPatterns.push(
  [/^(\d+) (?:علاجات|علاجاً)$/, '$1 treatments']
);

/* ── Phase 7: inventory, accounting, expenses, payouts ── */
Object.assign(window.SyI18nDict, {
  "مواد العيادة ومستلزماتها، وكمياتها، وتنبيهات النقص وانتهاء الصلاحية.": "The clinic's materials and supplies, their quantities, and low-stock and expiry alerts.",
  "＋ صنف جديد": "＋ New item",
  "🚚 الطلبيات والموردون": "🚚 Orders and suppliers",
  "معلومات صفحة المخزون مخصّصة للمتابعة والتنبيهات فقط، ولا تُحتسب ضمن أرباح أو مصاريف نظام المحاسبة.": "Inventory figures are for tracking and alerts only, and don't count toward the accounting profits or expenses.",
  "كيف أُدخل المواد؟ — دليل سريع": "How do I enter materials? — quick guide",
  "صنّف كل مادة لواحد من": "Put each material into one of",
  "3 أنواع": "3 types",
  "— النوع يحدّد طريقة إدخالها. اضغط «نسخ مثال» بجانب أي صنف ليُعبَّأ جاهزاً في نافذة الإضافة، ثم راجِعه واحفظه.": "— the type decides how it's entered. Click «Copy example» next to any item to fill it into the add window, then review and save it.",
  "النوع 1 — مواد معدودة (خصم تلقائي دقيق)": "Type 1 — counted materials (exact automatic deduction)",
  "كل استخدام يأخذ قطعة كاملة. عرّف الوحدة «قطعة» واربطها بالعلاج من زر «🧰 المواد». الكمية لكل استخدام = رقم صحيح.": "Each use takes a whole piece. Set the unit to «piece» and link it to the treatment from the «🧰 Materials» button. Quantity per use = a whole number.",
  "أمثلة: كبسولة بنج، إبرة، ماتريكس باند، إسفين، فايل، زرعة، بوست، قفازات، كمامات.": "Examples: anesthetic cartridge, needle, matrix band, wedge, file, implant, post, gloves, masks.",
  "كبسولة بنج": "Anesthetic cartridge",
  "الوحدة: كبسولة · يُربَط بالعلاج · كمية الاستخدام: 1": "Unit: cartridge · linked to the treatment · quantity per use: 1",
  "📋 نسخ مثال": "📋 Copy example",
  "النوع 2 — مواد سائبة ثمينة (الحيلة المهمة)": "Type 2 — valuable bulk materials (the key trick)",
  "لا تعرّفها بوحدة العبوة، عرّفها بـ": "Don't define them by the package unit; define them by the",
  "وحدة الاستخدام الصغيرة": "small unit of use",
  "ليطلع الخصم منطقياً بلا كسور. اربطها بالعلاج بكمية 1 لكل استخدام.": "so the deduction makes sense without fractions. Link it to the treatment with a quantity of 1 per use.",
  "الأرقام تقريبية ابتدائية — عدّلها حسب ماركتك وأسلوبك.": "The numbers are rough starting points — adjust them to your brand and technique.",
  "كمبوزيت (سيرنج 4g)": "Composite (4g syringe)",
  "عرّفه «تطبيق» · العبوة ≈ 20–30 حشوة · استخدام: 1 (كبيرة خلفية: 2)": "Define it as «application» · a package ≈ 20–30 fillings · use: 1 (large posterior: 2)",
  "كمبوزيت سائل Flow (2g)": "Flowable composite (2g)",
  "عرّفه «تطبيق» · العبوة ≈ 15–20 · استخدام: 1": "Define it as «application» · a package ≈ 15–20 · use: 1",
  "بوندينغ / أدهيزف (5ml)": "Bonding / adhesive (5ml)",
  "عرّفه «تطبيق» · العبوة ≈ 100 · استخدام: 1": "Define it as «application» · a package ≈ 100 · use: 1",
  "إتش / حمض (سيرنج 3ml)": "Etch / acid (3ml syringe)",
  "عرّفه «استخدام» · العبوة ≈ 30–40 · استخدام: 1": "Define it as «use» · a package ≈ 30–40 · use: 1",
  "سمنت زجاجي GIC (بودرة)": "Glass ionomer cement GIC (powder)",
  "عرّفه «خلطة» · العبوة ≈ 30 خلطة · استخدام: 1": "Define it as «mix» · a package ≈ 30 mixes · use: 1",
  "مادة طبعة ألجينات (كيس)": "Alginate impression material (bag)",
  "عرّفها «طبعة» · الكيس ≈ 20–24 طبعة فك · استخدام: 1 (فكين: 2)": "Define it as «impression» · a bag ≈ 20–24 single-jaw impressions · use: 1 (both jaws: 2)",
  "النوع 3 — مواد رخيصة عالية الاستهلاك (لا تُربط بعلاج)": "Type 3 — cheap, high-use materials (not linked to a treatment)",
  "ما تستاهل خصماً لكل حالة. خلّيها صنف عادي بحد إعادة طلب، و": "They aren't worth deducting per case. Keep them as a normal item with a reorder level, and",
  "آخر كل شهر": "at the end of each month",
  "اعمل جرد فيزيائي وصحّح الكمية بحركة «تعديل».": "do a physical count and correct the quantity with an «adjustment» movement.",
  "أمثلة: قطن (رول)، شاش، لعّابات، بيبية المريض، مناديل.": "Examples: cotton (roll), gauze, saliva ejectors, patient bibs, tissues.",
  "قطن (رول)": "Cotton (roll)",
  "الوحدة: رول · لا يُربَط بعلاج · جرد شهري بحركة «تعديل»": "Unit: roll · not linked to a treatment · monthly count with an «adjustment» movement",
  "نصيحة (FEFO = الأقرب انتهاءً أولاً): عند تسجيل": "Tip (FEFO = first expiring, first out): when recording a",
  "حركة شراء": "purchase",
  "حدّد «تاريخ صلاحية الشحنة» — كل شحنة تُسجَّل كدفعة مستقلّة، والبرنامج ينبّهك للدفعات القاربة/المنتهية مرتّبةً الأقرب أولاً، فتستعملها قبل غيرها وتتجنّب الهدر.": "set «Shipment expiry date» — each shipment is recorded as its own batch, and the system alerts you to batches near or past expiry, soonest first, so you use them first and avoid waste.",
  "إجمالي الأصناف": "Total items",
  "أصناف تحت حد التنبيه": "Items below the alert level",
  "دفعات قاربت/منتهية الصلاحية": "Batches near or past expiry",
  "أصناف تحتاج إعادة طلب": "Items to reorder",
  "🧾 جهّز الطلبية": "🧾 Prepare the order",
  "حد التنبيه": "Alert level",
  "يُطلب": "To order",
  "🛒 شراء": "🛒 Purchase",
  "⏳ دفعات قاربت/منتهية الصلاحية": "⏳ Batches near or past expiry",
  "الأصناف": "Items",
  "⬇️ كشف المخزون": "⬇️ Stock report",
  "🧪 تتبّع دفعة (LOT)": "🧪 Trace a batch (LOT)",
  "📋 الجرد": "📋 Stock count",
  "سعر الشراء": "Purchase price",
  "⚠️ أعد الطلب": "⚠️ Reorder",
  "🔄 حركة": "🔄 Movement",
  "صنف جديد": "New item",
  "اسم الصنف *": "Item name *",
  "الكمية الحالية": "Current quantity",
  "حد التنبيه (إعادة الطلب)": "Alert level (reorder)",
  "كمية الطلب (كل مرة)": "Order quantity (each time)",
  "سعر الشراء (": "Purchase price (",
  "تاريخ صلاحية الرصيد الافتتاحي": "Opening stock expiry date",
  "يُسجَّل كدفعة بالكمية المدخلة — لتنبيه الصلاحية (FEFO). أدخل كمية أولاً.": "Recorded as a batch with the quantity entered — for expiry alerts (FEFO). Enter a quantity first.",
  "دفعات الصلاحية المفتوحة": "Open expiry batches",
  "التاريخ فقط قابل للتصحيح هنا — الكمية تُصحَّح بحركة جرد كما هو.": "Only the date can be corrected here — the quantity is corrected with a stock-count movement as usual.",
  "ملاحظة": "Note",
  "حركة مخزون": "Stock movement",
  "نوع الحركة": "Movement type",
  "شراء / إضافة وارد": "Purchase / incoming",
  "استهلاك / صرف": "Use / issue",
  "مرتجع إلى المخزون (إضافة +)": "Return to stock (add +)",
  "مرتجع للمورّد (خصم −)": "Return to supplier (deduct −)",
  "تعديل جرد (تصحيح الكمية)": "Stock adjustment (correct the quantity)",
  "الدفعة المُرجَعة": "Returned batch",
  "تلقائي — الأقرب انتهاءً أولاً": "Automatic — soonest expiry first",
  "الكمية الصحيحة الجديدة (بعد الجرد)": "New correct quantity (after counting)",
  "سيُسجَّل الفرق تلقائياً كتعديل.": "The difference is recorded automatically as an adjustment.",
  "تاريخ صلاحية هذه الشحنة": "This shipment's expiry date",
  "رقم الدفعة LOT": "Batch number (LOT)",
  "(اختياري — للزرعات والطعوم)": "(optional — for implants and grafts)",
  "تسجيل الحركة": "Record the movement",
  "إلى (المورّد) — اختياري": "To (supplier) — optional",
  "ملاحظة — اختياري": "Note — optional",
  "💾 احفظها طلبيةً لتسجيل استلامها عند وصولها": "💾 Save it as an order to record receiving it when it arrives",
  "🧾 الطلبيات": "🧾 Orders",
  "🏪 الموردون": "🏪 Suppliers",
  "اكتب رقم الدفعة كما هو على العبوة (أو جزءاً منه) لتعرف كل مريضٍ استُعملت له — مثلاً عند سحب المورّد لدفعة.": "Type the batch number as printed on the package (or part of it) to find every patient it was used for — e.g. when a supplier recalls a batch.",
  "📋 الجرد الدوري": "📋 Periodic stock count",
  "جرد جديد": "New count",
  "الجردات السابقة": "Previous counts",
  "عِدّ الموجود فعلياً واكتبه. الصنف الذي تتركه فارغاً لا يتغيّر — يمكنك جرد قسمٍ واحد فقط. يُسجَّل الفرق حركةَ «جرد»، وتصبح الكمية هي المعدودة.": "Count what's actually there and type it in. An item you leave empty doesn't change — you can count just one section. The difference is recorded as a «count» movement, and the quantity becomes the counted amount.",
  "🖨️ ورقة عدّ فاضية": "🖨️ Blank count sheet",
  "↺ اعتبر الكل مطابق": "↺ Mark all as matching",
  "✅ اعتمد الجرد": "✅ Approve the count",
  "سجل الحركات": "Movement log",
  "تسجيل شراء لإعادة التعبئة": "Record a purchase to restock",
  "سجلّ حركات الصنف": "Item movement log",
  "مثال: قفازات لاتكس مقاس M": "e.g. latex gloves size M",
  "علبة / أنبوب / قطعة": "box / tube / piece",
  "اختياري — مثلاً 50": "Optional — e.g. 50",
  "اختياري (مثال: فاتورة المورّد رقم…)": "Optional (e.g. supplier invoice no.…)",
  "مثلاً: مستودع الشفاء": "e.g. Al-Shifa warehouse",
  "مثلاً: التوصيل قبل الخميس": "e.g. delivery before Thursday",
  "مثلاً: جرد آخر الشهر": "e.g. end-of-month count",
  "التقرير المالي للعيادة عن الفترة التي تختارها: الإيرادات، والإنتاج، والمصروفات، وصافي الربح. الصفحة للعرض فقط ولا تغيّر أي بيانات.": "The clinic's financial report for the period you choose: revenue, production, expenses and net profit. The page is view-only and doesn't change any data.",
  "فترة التقرير": "Report period",
  "يتغيّر الملخّص والجداول أدناه حسب هذه الفترة": "The summary and tables below change with this period",
  "من تاريخ": "From",
  "إلى تاريخ": "To",
  "الشهر الحالي": "This month",
  "الشهر السابق": "Last month",
  "آخر 3 شهور": "Last 3 months",
  "السنة الحالية": "This year",
  "🧾 كشف اليوم": "🧾 Day sheet",
  "صافي الدرج نقداً": "Cash drawer net",
  "لا حركة مالية": "No money movement",
  "💰 حساب الليرة السورية (ل.س)": "💰 Syrian pound account (SYP)",
  "ملخّص الفترة": "Period summary",
  "💰 الإيرادات المحصّلة": "💰 Revenue collected",
  "مدفوعات مُخصّصة للإنتاج (على أساس التحصيل النقدي)": "Payments allocated to production (cash basis)",
  "💎 الإنتاج المنجز": "💎 Production completed",
  "الجلسات المكتملة في الفترة": "Sessions completed in the period",
  "📊 معدّل التحصيل": "📊 Collection rate",
  "لا يوجد إنتاج": "No production",
  "💸 المصروفات الإجمالية": "💸 Total expenses",
  "مصاريف + مدفوعات + مخابر": "Expenses + payouts + labs",
  "🟢 صافي الربح": "🟢 Net profit",
  "الإيرادات − المصروفات": "Revenue − expenses",
  "📐 هامش الربح": "📐 Profit margin",
  "لا يوجد إيراد": "No revenue",
  "📋 تفصيل المصروفات": "📋 Expense breakdown",
  "لا توجد مصروفات في هذه الفترة": "No expenses in this period",
  "جرّب فترة أوسع أو سجّل مصاريف من صفحة المصاريف": "Try a wider period or record expenses from the Expenses page",
  "👨‍⚕️ الأداء حسب الطبيب": "👨‍⚕️ Performance by dentist",
  "لا يوجد نشاط للأطباء في هذه الفترة": "No dentist activity in this period",
  "💵 حساب الدولار ($)": "💵 Dollar account ($)",
  "🔗 الإجمالي الموحّد — بالليرة": "🔗 Combined total — in SYP",
  "للجرد فقط": "for stocktaking only",
  "تجميعٌ عرضيّ لطبقتَي الليرة والدولار بسعر صرفٍ تُدخله يدوياً.": "A display-only total of the SYP and dollar layers at an exchange rate you enter yourself.",
  "للتقارير والجرد فقط": "For reports and stocktaking only",
  "— لا يمسّ أي دفعة أو سعر أو مصروف مسجَّل، وكل طبقة أعلاه تبقى بعملتها كما هي.": "— it doesn't touch any recorded payment, price or expense, and each layer above stays in its own currency.",
  "⚠️ حسابك يحوي حركة بالليرة والدولار معاً — اضبط سعر الصرف أدناه لرؤية المجموع الموحّد.": "⚠️ Your account has activity in both SYP and dollars — set the exchange rate below to see the combined total.",
  "عملة الإجمالي": "Total currency",
  "1 دولار = كم ليرة؟": "1 dollar = how many SYP?",
  "💾 حفظ السعر": "💾 Save the rate",
  "📎 معلومات إضافية": "📎 Additional information",
  "أرقام مرجعية خارج معادلة الربح — لأن كلفتها محسوبة أصلاً: تكلفةُ المخبر تدخل المصروفات لحظة الإرسال، ومشترياتُ المواد حين تُسجَّل كمصروف. إدخالُها هنا مرةً ثانية يحسبها مرتين.": "Reference figures outside the profit calculation — their cost is already counted: lab cost enters expenses when the work is sent, and material purchases when recorded as an expense. Adding them here again would count them twice.",
  "💊 تكلفة المواد المستهلكة": "💊 Cost of materials used",
  "تقديري": "Estimate",
  "القيمة التقديرية للمواد التي استُهلكت من المخزون في هذه الفترة (كمية الاستهلاك × سعر الشراء).": "The estimated value of materials used from inventory in this period (quantity used × purchase price).",
  "معلومة مرجعية فقط": "Reference only",
  "— غير مُدرَجة في إجمالي المصروفات أو صافي الربح: مشترياتُ المواد تدخل الربح حين تُسجَّل كمصروف بصفحة المصاريف، فإدراجُ استهلاكها أيضاً يحسبها مرتين.": "— not included in total expenses or net profit: material purchases enter profit when recorded as an expense on the Expenses page, so including their use too would count them twice.",
  "🥽 ذمم المخابر": "🥽 Lab payables",
  "حتى اليوم": "as of today",
  "ذمم المخابر مسدَّدة بالكامل": "Lab payables are fully settled",
  "رقم ميزانية فقط": "Balance-sheet figure only",
  "— تكلفة المخبر محسوبة أصلاً في المصروفات لحظة الإرسال، فدفعات السداد لا تدخل صافي الربح (منعاً للازدواج).": "— lab cost is already counted in expenses when the work is sent, so settlement payments don't enter net profit (to avoid double counting).",
  "تصدير الفترة المطبَّقة إلى ملف Excel بعدّة أوراق": "Export the applied period to a multi-sheet Excel file",
  "تاريخ الكشف": "Sheet date",
  "عملة الإجمالي الموحّد": "Combined total currency",
  "مثلاً 15000": "e.g. 15000",
  "مصاريف العيادة التشغيلية (إيجار، مواد، فواتير…) مصنّفة حسب النوع. الرواتب والدفعات للأطباء والموظفين تُسجَّل في صفحتها.": "The clinic's operating expenses (rent, materials, bills…) by category. Salaries and payouts to dentists and staff are recorded on their own page.",
  "＋ مصروف جديد": "＋ New expense",
  "التصنيفات": "Categories",
  "مصاريف اليوم": "Today's expenses",
  "هذا الأسبوع": "This week",
  "قائمة المصاريف": "Expense list",
  "📦 مواد ومستلزمات": "📦 Materials and supplies",
  "الوصف": "Description",
  "المورّد": "Supplier",
  "المبلغ": "Amount",
  "لا توجد مصاريف مسجّلة بعد.": "No expenses recorded yet.",
  "سجّل أول مصروف لتتبّع نفقات العيادة.": "Record the first expense to track the clinic's spending.",
  "+ تصنيف جديد": "+ New category",
  "مواد ومستلزمات": "Materials and supplies",
  "لا توجد تصنيفات بعد.": "No categories yet.",
  "اضغط": "Click",
  "لإضافة أول تصنيف.": "to add the first category.",
  "+ مصروف جديد": "+ New expense",
  "إذا لم يكن التصنيف موجوداً، أضفه من تبويب \"التصنيفات\".": "If the category doesn't exist, add it from the \"Categories\" tab.",
  "المورّد / المتجر": "Supplier / shop",
  "نقد": "Cash",
  "تحويل بنكي": "Bank transfer",
  "شيك": "Cheque",
  "شام كاش": "Sham Cash",
  "سيريتل كاش": "Syriatel Cash",
  "MTN كاش": "MTN Cash",
  "أونلاين": "Online",
  "آخر": "Other",
  "«من خارج الدرج» (خزنة · جيب الطبيب): يُسجَّل مصروفاً بالحسابات ولا يُخصم من إقفال الصندوق.": "«Outside the drawer» (safe · dentist's pocket): recorded as an expense in the accounts but not deducted from the cash-drawer close.",
  "اسم التصنيف *": "Category name *",
  "الأيقونة": "Icon",
  "اختر أيقونة من الشبكة، أو اتركها كما هي.": "Pick an icon from the grid, or leave it as is.",
  "اللون المميّز": "Color",
  "يُستخدم في تقارير المحاسبة لتمييز التصنيف": "Used in accounting reports to tell the category apart",
  "مثلاً: 50000": "e.g. 50000",
  "مثلاً: شراء كومبوزيت 3M": "e.g. buying 3M composite",
  "مثلاً: المركز الطبي": "e.g. the medical center",
  "مثلاً: مواد سنية": "e.g. dental materials",
  "ما دفعته العيادة للأطباء والموظفين من رواتب ونسب ومكافآت. تدخل هذه الدفعات في مصروفات العيادة.": "What the clinic paid dentists and staff in salaries, commissions and bonuses. These payouts count as clinic expenses.",
  "＋ دفعة جديدة": "＋ New payout",
  "الإجمالي": "Total",
  "الموظفون النشطون": "Active staff",
  "يستلمون دفعات": "receiving payouts",
  "الموظف:": "Staff member:",
  "الطريقة:": "Method:",
  "بنك": "Bank",
  "أخر": "Other",
  "تاريخ الدفع": "Payment date",
  "الموظف": "Staff member",
  "الفترة المغطّاة": "Period covered",
  "الطريقة": "Method",
  "لا توجد دفعات": "No payouts",
  "لم يتم تسجيل أي دفعة ضمن الفلاتر الحالية.": "No payouts recorded for the current filters.",
  "دفعة جديدة": "New payout",
  "إظهار المعطّلين": "Show inactive",
  "الفترة من": "Period from",
  "الفترة إلى": "Period to",
  "افتراضي: اليوم": "Default: today",
  "وقت الدفع": "Payment time",
  "افتراضي: الآن": "Default: now",
  "💵 من درج العيادة": "💵 From the clinic drawer",
  "🏠 من خارج الدرج": "🏠 From outside the drawer",
  "تفصيل الدفعة (اختياري)": "Payout breakdown (optional)",
  "راتب أساسي": "Base salary",
  "نسبة إنتاج": "Production share",
  "مكافأة": "Bonus",
  "المجموع (يحلّ محل المبلغ):": "Total (replaces the amount):",
  "مثلاً: راتب شهر أيار، أو دفعة جزئية...": "e.g. May salary, or a partial payment...",
  "الطلبيات المفتوحة أولاً بالأحدث. اضغط على طلبية لتسجيل ما وصل منها.": "Open orders first, newest first. Click an order to record what arrived.",
  "＋ طلبية جديدة": "＋ New order",
  "بلا مورّد": "No supplier",
  "بانتظار الاستلام": "Waiting to be received",
  "وصل جزء منها": "Partly received",
  "اكتملت": "Complete",
  "اسم المورّد": "Supplier name",
  "＋ أضف المورّد": "＋ Add the supplier",
  "مثلاً: يوصل يوم الثلاثاء": "e.g. delivers on Tuesdays",
  "بالنظام": "In the system",
  "الفرق": "Difference",
  "لم تَعُدّ أي صنف بعد — اكتب المعدود بجانب كل صنف": "You haven't counted any item yet — type the counted amount next to each item",
  "✓ ضمن الطلبية": "✓ In the order",
  "جاري تحميل البيانات...": "Loading data...",
  "التصنيف:": "Category:",
  "من:": "From:",
  "إلى:": "To:",
  "الفترة:": "Period:"
});
window.SyI18nPatterns.push(
  [/^· أصناف: (\d+) · اكتمل منها (\d+)$/, '· Items: $1 · $2 complete'],
  [/^· يوصل (.+)$/, function (m, d) { var w = {'يوم الأحد':'on Sundays','يوم الإثنين':'on Mondays','يوم الثلاثاء':'on Tuesdays','يوم الأربعاء':'on Wednesdays','يوم الخميس':'on Thursdays','يوم الجمعة':'on Fridays','يوم السبت':'on Saturdays'}[d]; return w ? '· Delivers ' + w : m; }],
  [/^المعدود — (.+)$/, 'Counted — $1'],
  [/^الكمية المطلوبة — (.+)$/, 'Quantity to order — $1'],
  [/^المتوفّر (\d+) · الحد (\d+)$/, 'In stock $1 · level $2'],
  [/^💰 الكلفة التقديرية بسعر الشراء المسجّل: (.+) — للعرض هنا فقط، ولا تظهر في الطلبية$/, '💰 Estimated cost at the recorded purchase price: $1 — shown here only, not in the order'],
  [/^📭 لا حركة مالية بتاريخ (.+)\.$/, '📭 No financial activity on $1.'],
  [/^(\d+) مصروف • مجموع (.+)$/, '$1 expenses • total $2']
);

/* M257/M258: clinic and staff hours validation messages (built with the weekday name; the settings toasts carry ⚠️) */
(function () {
  var W = { 'الأحد': 'Sunday', 'الاثنين': 'Monday', 'الثلاثاء': 'Tuesday', 'الأربعاء': 'Wednesday', 'الخميس': 'Thursday', 'الجمعة': 'Friday', 'السبت': 'Saturday' };
  var DAY = '(الأحد|الاثنين|الثلاثاء|الأربعاء|الخميس|الجمعة|السبت)', PRE = '^(⚠️ )?';
  window.SyI18nPatterns.push(
    [new RegExp(PRE + 'أدخل بداية ونهاية دوام يوم ' + DAY + '\\.$'), function (m, x, d) { return (x || '') + 'Enter the opening and closing time for ' + W[d] + '.'; }],
    [new RegExp(PRE + 'يوم ' + DAY + ': النهاية يجب أن تكون بعد البداية\\.$'), function (m, x, d) { return (x || '') + W[d] + ': the end must be after the start.'; }],
    [new RegExp(PRE + 'أدخل بداية ونهاية الفترة الثانية ليوم ' + DAY + '، أو احذفها\\.$'), function (m, x, d) { return (x || '') + 'Enter the start and end of the second period for ' + W[d] + ', or remove it.'; }],
    [new RegExp(PRE + 'يوم ' + DAY + ': نهاية الفترة الثانية يجب أن تكون بعد بدايتها\\.$'), function (m, x, d) { return (x || '') + W[d] + ': the second period must end after it starts.'; }],
    [new RegExp(PRE + 'يوم ' + DAY + ': الفترة الثانية يجب أن تبدأ بعد نهاية الأولى\\.$'), function (m, x, d) { return (x || '') + W[d] + ': the second period must start after the first one ends.'; }]
  );
})();

/* ── Phase 8: settings, subscription, staff, audit log, dentist reports ── */
Object.assign(window.SyI18nDict, {
  "حسابك، وبيانات العيادة، وأوقات العمل، والمواعيد، والرسائل، والحجز الإلكتروني. اختر القسم من القائمة.": "Your account, clinic details, working hours, appointments, messages and online booking. Choose a section from the list.",
  "ثبّت SyDent كتطبيق": "Install SyDent as an app",
  "تثبيت على سطح المكتب / الشاشة الرئيسية — يعمل بلا إنترنت": "Install on the desktop / home screen — works offline",
  "👤 الحساب": "👤 Account",
  "🏥 العيادة": "🏥 Clinic",
  "⚙️ متقدّم": "⚙️ Advanced",
  "⚠️ منطقة الخطر": "⚠️ Danger zone",
  "المعلومات الشخصية": "Personal information",
  "سيظهر اسمك في الشريط الجانبي ولوحة التحكم": "Your name appears in the side menu and on the dashboard",
  "بلا لقب": "No title",
  "ℹ️ اسمك محفوظ": "ℹ️ Your name is saved",
  "، فيظهر بلا «د.» على الروشتة وكشف الحساب وخطة العلاج والشريط الجانبي. اختر لقبك من القائمة ثم اضغط «حفظ التغييرات».": ", so it shows without «Dr.» on prescriptions, the account statement, the treatment plan and the side menu. Choose your title from the list, then click «Save changes».",
  "🏥 اسم العيادة الظاهر للمرضى:": "🏥 Clinic name patients see:",
  "— غير محدَّد —": "— Not set —",
  "المسمى الوظيفي": "Job title",
  "رقم اتصال إضافي (اختياري — بدون واتساب)": "Extra contact number (optional — without WhatsApp)",
  "رقم ثانٍ للتواصل إذا كان لديك خطٌّ بلا واتساب. أمّا رقم الواتساب المستخدَم للتذكيرات وللإدارة فيُحدَّد من قسم «تذكيرات WhatsApp» أدناه.": "A second contact number if you have a line without WhatsApp. The WhatsApp number used for reminders and admin is set in the «WhatsApp reminders» section below.",
  "حفظ التغييرات": "Save changes",
  "المعلومات النقابية": "Syndicate details",
  "تُملأ تلقائياً مما أدخلته عند التسجيل، ويمكنك تعديلها.": "Filled in automatically from your sign-up details; you can edit them.",
  "رقم النقابة": "Syndicate number",
  "إظهار رقم النقابة على المطبوعات": "Show the syndicate number on printouts",
  "يشمل الروشتة وتعليمات ما بعد العلاج وخطة العلاج وكشف الحساب. عند الإطفاء يبقى الرقم محفوظاً هنا ولا يُطبع في أيٍّ منها.": "Covers prescriptions, post-treatment instructions, the treatment plan and the account statement. When off, the number stays saved here but isn't printed on any of them.",
  "معلومات الدخول": "Sign-in details",
  "الوسائل التي تدخل بها إلى حسابك": "How you sign in to your account",
  "تُسجّل الدخول به. لتغييره تواصل مع الدعم.": "You sign in with it. To change it, contact support.",
  "بعد التغيير ستصلك رسالة تحقّق إلى البريد الجديد.": "After the change you'll get a verification message at the new email.",
  "البريد الجديد": "New email",
  "تغيير البريد": "Change the email",
  "تغيير كلمة المرور": "Change the password",
  "يجب أن تكون كلمة المرور 8 أحرف على الأقل": "The password must be at least 8 characters",
  "هوية العيادة": "Clinic identity",
  "هذا هو الاسم الذي يراه مرضاك: الروشتة · تعليمات ما بعد العلاج · خطة العلاج · كشف الحساب · مخطط الأسنان · رسائل واتساب · صفحة الحجز الإلكتروني · المنشور التوعوي. اسمك الشخصي (التوقيع وقوائم الأطباء) يُعدَّل من تبويب «الحساب».": "This is the name your patients see: prescriptions · post-treatment instructions · treatment plan · account statement · dental chart · WhatsApp messages · online booking page · awareness post. Your personal name (signature and dentist lists) is edited from the «Account» tab.",
  "✅ حدّث اسم العيادة": "✅ Update the clinic name",
  "احتفظ بالاسم الحالي": "Keep the current name",
  "اسم العيادة": "Clinic name",
  "💾 حفظ اسم العيادة": "💾 Save the clinic name",
  "تعدد العملات (ل.س / $)": "Multiple currencies (SYP / $)",
  "فعّلها إذا كنت تتعامل بالليرة والدولار معاً. سيظهر مبدّل عملة عند كل مبلغ تُدخله — جلسة · دفعة · مصروف · راتب · أمر مخبر · سعر علاج. الحسابان منفصلان تماماً: لا تحويل ولا سعر صرف، وكل تقرير يعرض كل عملة على حدة.": "Turn it on if you work in both SYP and dollars. A currency switch appears on every amount you enter — session · payment · expense · salary · lab order · treatment price. The two accounts are fully separate: no conversion and no exchange rate, and every report shows each currency on its own.",
  "تفعيل تعدد العملات": "Turn on multiple currencies",
  "إطفاؤها لاحقاً يُخفي المبدّلات فقط ولا يحذف ولا يغيّر أي مبلغ مسجَّل — الأرقام المسجَّلة بالدولار تبقى بالدولار.": "Turning it off later only hides the switches; it doesn't delete or change any recorded amount — amounts recorded in dollars stay in dollars.",
  "🎯 هدف الإنتاج الشهري": "🎯 Monthly production goal",
  "هدفٌ للعيادة كلِّها. لوحة التحكم تشتقّ منه هدفَ اليوم (الشهري ÷ أيام العمل بالشهر) وتعرض الإنتاج المجدول لليوم والشهر حتى اليوم مقابله. اتركه فارغاً إن لم ترد هدفاً.": "A goal for the whole clinic. The dashboard derives today's goal from it (monthly ÷ working days in the month) and shows today's and the month-to-date scheduled production against it. Leave it empty if you don't want a goal.",
  "الهدف الشهري بالليرة (ل.س)": "Monthly goal in SYP",
  "الهدف الشهري بالدولار ($)": "Monthly goal in dollars ($)",
  "💾 حفظ الهدف": "💾 Save the goal",
  "إعدادات المواعيد": "Appointment settings",
  "رسم اختياري يُطبَّق على المريض الذي لا يحضر موعده (بدون تواصل أو بإلغاء متأخر).": "An optional fee charged to a patient who misses their appointment (no notice or a late cancellation).",
  "تفعيل": "Turn on",
  "قوالب المواعيد": "Appointment presets",
  "قوالب جاهزة لتسريع حجز المواعيد الشائعة (تنظيف، علاج عصب، إلخ). كل قالب يحدد المدة الافتراضية والعلاج المرتبط.": "Ready-made presets to book common appointments faster (cleaning, root canal, etc.). Each preset sets the default duration and the linked treatment.",
  "+ إضافة قالب جديد": "+ Add a new preset",
  "لا توجد قوالب بعد. أنشئ أول قالب لتسريع حجز المواعيد.": "No presets yet. Create the first one to book appointments faster.",
  "الغرف (الكراسي)": "Rooms (chairs)",
  "عرّف غرف/كراسي العيادة لتوزيع المواعيد عليها. اختيارية — إذا عيادتك بكرسي واحد، تجاهل هذا القسم. كل غرفة ممكن تكون لها لون مميّز وطبيب افتراضي.": "Set up the clinic's rooms/chairs to spread appointments across them. Optional — if your clinic has one chair, skip this section. Each room can have its own color and default dentist.",
  "+ إضافة غرفة جديدة": "+ Add a new room",
  "لا توجد غرف بعد.": "No rooms yet.",
  "الميزة اختيارية": "This feature is optional",
  "— العيادات الصغيرة لا تحتاجها.": "— small clinics don't need it.",
  "أعلام المريض الملوّنة": "Colored patient flags",
  "وسمٌ إداري تحدّده أنت (مثل: VIP · يتأخّر عن مواعيده) يظهر بهيدر بطاقة المريض وتحت اسمه بقائمة المرضى. حتى 8 أعلام و24 حرفاً للعلم. تُسنَد الأعلام من بطاقة المريض نفسها. حذفُ علمٍ يخفيه عن المرضى الموسومين به دون لمس بياناتهم.": "An admin tag you define (e.g. VIP · often late) shown in the patient card header and under their name in the patient list. Up to 8 flags, 24 characters each. Flags are assigned from the patient card. Deleting a flag hides it from the tagged patients without touching their data.",
  "+ علم جديد": "+ New flag",
  "حفظ الأعلام": "Save the flags",
  "قوالب WhatsApp": "WhatsApp templates",
  "أرسل تذكيرات للمرضى عبر WhatsApp قبل مواعيدهم بنقرة واحدة.": "Send patients WhatsApp reminders before their appointments in one click.",
  "مجاني تماماً": "Completely free",
  "— يفتح WhatsApp Web/Mobile مع الرسالة جاهزة.": "— opens WhatsApp Web/Mobile with the message ready.",
  "تفعيل ميزة التذكيرات": "Turn on reminders",
  "إذا عُطِّلت، لن تظهر أزرار التذكير في صفحة المواعيد": "If off, reminder buttons won't show on the appointments page",
  /* v1036: WhatsApp on a computer without the app (SyDentWA) */
  "فتح WhatsApp على هذا الكمبيوتر": "Open WhatsApp on this computer",
  "إعدادٌ لهذا الجهاز وحده ويُحفظ فوراً. اختر WhatsApp Web إن لم يكن التطبيق مثبّتاً عليه.": "A setting for this device only, saved at once. Choose WhatsApp Web if the app isn't installed on it.",
  "تطبيق WhatsApp": "WhatsApp app",
  "تم الحفظ لهذا الجهاز": "Saved for this device",
  "تطبيق WhatsApp لم يُفتح": "The WhatsApp app didn't open",
  "لم يُفتح تطبيق WhatsApp على هذا الكمبيوتر — غالباً ليس مثبّتاً عليه.": "The WhatsApp app didn't open on this computer — it's most likely not installed.",
  "تُفتح الرسالة جاهزةً في WhatsApp Web، وتذهب الرسائل التالية من هذا الجهاز إليه مباشرةً.": "The message opens ready in WhatsApp Web, and the next messages from this device go there directly.",
  "للعودة إلى التطبيق بعد تثبيته: الإعدادات ← إعدادات واتساب.": "To go back to the app after installing it: Settings → WhatsApp settings.",
  "منع المتصفح فتح WhatsApp Web تلقائياً. اضغط الزر لفتح الرسالة.": "The browser blocked WhatsApp Web from opening automatically. Press the button to open the message.",
  "فتح WhatsApp Web": "Open WhatsApp Web",
  "فتح في WhatsApp Web": "Open in WhatsApp Web",
  "تم فتح WhatsApp": "WhatsApp opened",
  "تعذّر حفظ سجل الرسالة": "Couldn't save the message log",
  "لم يُحفظ سجل الرسالة — الموعد غير مرتبط بمريض": "The message log wasn't saved — the appointment isn't linked to a patient",
  "رقم العيادة — واتساب WhatsApp (يظهر في الرسالة)": "Clinic number — WhatsApp (shown in the message)",
  "🏥 اسم العيادة الظاهر بالرسائل:": "🏥 Clinic name shown in messages:",
  "🌟 رابط تقييم غوغل (اختياري)": "🌟 Google review link (optional)",
  "يُستخدم في زر «🌟 طلب تقييم» بملف المريض (واتساب). للحصول عليه: افتح عيادتك على خرائط غوغل ← «مشاركة» ← انسخ الرابط، أو من ملفك التجاري ← «اطلب المراجعات».": "Used by the «🌟 Ask for a review» button in the patient file (WhatsApp). To get it: open your clinic on Google Maps → «Share» → copy the link, or from your Business Profile → «Ask for reviews».",
  "عدد الساعات قبل الموعد لتذكير المريض": "Hours before the appointment to remind the patient",
  "فترة الاستدعاء الدوري للمراجعة (أشهر)": "Recall interval (months)",
  "يظهر المريض في قائمة «🔔 متابعة» بصفحة المرضى إذا لم يزر منذ هذه المدة (آخر جلسة مكتملة).": "The patient appears in the «🔔 Follow-up» list on the patients page if they haven't visited in this long (last completed session).",
  "⏰ قالب رسالة التذكير": "⏰ Reminder message template",
  "استعادة كل القوالب الافتراضية (التذكير + تأكيد الحجز + الرد على طلب الحجز + تذكير الحجز المؤكّد + الاستدعاء الدوري + الغياب عن الموعد + الموعد الأبكر + عيد الميلاد + تذكير القسط + التقييم + الاستمارة + البوابة + رسالة المريض للعيادة + جاهزية المخبر)؟ ستفقد أي تعديلات على القوالب الأربعة عشر.": "Restore all default templates (reminder, booking confirmation, booking request reply, confirmed booking reminder, recall, missed appointment, earlier slot, birthday, installment reminder, review, form, portal, patient's message to the clinic, lab work ready)? You will lose any changes to the fourteen templates.",
  "🔄 تم استعادة القوالب الافتراضية الأربعة عشر (لم تُحفظ بعد)": "🔄 The fourteen default templates were restored (not saved yet)",
  "رسائل البوابة على النص الافتراضي أصلاً": "The portal messages already use the default text",
  "استعادة رسائل البوابة الست إلى نصها الافتراضي؟ ستفقد أي تعديلات عليها.": "Restore the six portal messages to their default text? You will lose any changes to them.",
  "🔄 تم استعادة رسائل البوابة الافتراضية (لم تُحفظ بعد)": "🔄 The default portal messages were restored (not saved yet)",
  "رمز غير مدعوم": "Placeholder not supported",
  "حفظ كما هو": "Save as it is",
  "رجوع للتعديل": "Back to editing",
  "سيصل للمريض كما هو مكتوب.": "It will reach the patient exactly as typed.",
  "النص الافتراضي ظاهر ولم يُحفظ بعد — اضغط «حفظ إعدادات البوابة»": "The default text is showing but not saved yet — press “Save portal settings”",
  "✅ قالب تأكيد الحجز": "✅ Booking confirmation template",
  "💡 تُرسَل بعد تأكيد طلب الحجز. إن غيّرت الوقت الذي طلبه المريض يُضاف سطر ينبّهه إلى التوقيت الجديد، ويُضاف رابط الاستمارة في آخرها إن كان مُفعّلاً.": "💡 Sent after you confirm a booking request. If you changed the time the patient asked for, a line pointing to the new time is added, and the form link is added at the end when it is on.",
  "رسالة تأكيد الحجز للمريض...": "Booking confirmation message to the patient...",
  "💬 قالب الرد على طلب الحجز": "💬 Booking request reply template",
  "💡 تظهر عند الضغط على 📱 بجانب طلب الحجز قبل تأكيده، أو إذا أُلغي موعده أو مضى، وتكتب ردّك بعدها في واتساب.": "💡 Appears when you press 📱 next to a booking request before confirming it, or when its appointment was cancelled or has passed; you type your reply after it in WhatsApp.",
  "بداية الرد على طلب الحجز...": "Start of the reply to a booking request...",
  /* M313: تذكير الحجز المؤكّد */
  "📅 قالب تذكير الحجز المؤكّد": "📅 Confirmed booking reminder template",
  "💡 تظهر عند الضغط على 📱 بجانب طلب حجز مؤكّد لم يمضِ موعده. {date} و{time} هما الموعد النهائي، حتى لو غيّرت الوقت الذي طلبه المريض.": "💡 Appears when you press 📱 next to a confirmed booking request whose appointment hasn't passed. {date} and {time} are the final appointment, even if you changed the time the patient asked for.",
  "رسالة تذكير المريض بحجزه المؤكّد...": "Message reminding the patient of a confirmed booking...",
  "تذكير الحجز المؤكّد": "Confirmed booking reminder",
  "🔁 قالب رسالة الاستدعاء الدوري (متابعة)": "🔁 Recall message template (follow-up)",
  "💡 {booking_link} رابط حجز ذاتي للمريض — يظهر فقط إذا فعّلت بوابة الحجز الإلكتروني بالأسفل، ويُحذف سطره تلقائياً إن كانت مُعطّلة.": "💡 {booking_link} a self-booking link for the patient — shown only if you turn on the online booking portal below; its line is removed automatically when it's off.",
  "🦷 إن كان على المريض مراقبات أسنان، تُذيَّل الرسالة تلقائياً بأسنانها وتواريخ مراجعتها (سطر لكل تاريخ) — تظهر عيّنة منها في المعاينة.": "🦷 If the patient has teeth under watch, the message automatically ends with those teeth and their review dates (one line per date) — a sample shows in the preview.",
  "🎂 قالب رسالة عيد الميلاد": "🎂 Birthday message template",
  "💰 قالب تذكير القسط": "💰 Installment reminder template",
  "🌟 قالب رسالة التقييم": "🌟 Review request template",
  "يظهر زر «🌟 طلب تقييم» في ملف المريض فقط عند ضبط رابط تقييم غوغل أعلاه. الرمز {review_link} يُستبدل بالرابط.": "The «🌟 Ask for a review» button shows in the patient file only once the Google review link above is set. {review_link} is replaced with the link.",
  "📝 قالب رسالة استمارة المريض": "📝 Patient form message template",
  "💡 {intake_link} رابط الاستمارة الخاص بالمريض — يُولَّد عند الإرسال من بطاقته ويُرفق تلقائياً برسالة تأكيد الحجز.": "💡 {intake_link} the patient's own form link — generated when sent from their card and attached automatically to the booking confirmation message.",
  "🔗 قالب رسالة بوابة المريض": "🔗 Patient portal message template",
  "💡 {portal_link} رابط البوابة الخاص بالمريض — يُولَّد عند الإرسال من بطاقته (صلاحيته تختارها عند الإرسال: 30 يوماً · تاريخ محدد · دائمة).": "💡 {portal_link} the patient's own portal link — generated when sent from their card (you choose how long it stays valid when sending: 30 days · a set date · permanent).",
  "💡 {portal_features} قائمة ما يجده المريض في بوابته — تُكتب تلقائياً من الأقسام المفعّلة في صفحة «بوابة المريض»، فلا تَعِد الرسالة بقسم مطفأ.": "💡 {portal_features} is the list of what the patient finds in the portal — written automatically from the sections switched on in the «Patient portal» page, so the message never promises a section that is off.",
  "حفظ الإعدادات": "Save the settings",
  "معاينة الرسائل": "Preview the messages",
  "استعادة القوالب الافتراضية": "Restore the default templates",
  "الحجز الإلكتروني": "Online booking",
  "بوابة عامة يحجز منها مرضاك بأنفسهم — يصلك الطلب في تبويب «طلبات الحجز» بصفحة المواعيد وتؤكّده بنقرة.": "A public portal where your patients book themselves — the request reaches the «Booking requests» tab on the appointments page and you confirm it in one click.",
  "بلا تسجيل وبلا تطبيقات للمريض.": "No sign-up and no apps for the patient.",
  "يلزم تطبيق": "You need to apply",
  "على قاعدة البيانات لتفعيل هذا القسم.": "to the database to turn on this section.",
  "تفعيل بوابة الحجز الإلكتروني": "Turn on the online booking portal",
  "أيام الدوام": "Working days",
  "بداية الدوام": "Opening time",
  "نهاية الدوام": "Closing time",
  "مدة الموعد على البوابة": "Appointment length on the portal",
  "أقصى مدى للحجز (أيام)": "How far ahead patients can book (days)",
  "ملاحظة تظهر للمريض على البوابة (اختياري)": "Note shown to the patient on the portal (optional)",
  "رابط بوابة الحجز — شاركه على واتساب وفيسبوك العيادة": "Booking portal link — share it on the clinic's WhatsApp and Facebook",
  "الأوقات المغلقة — استراحات · إجازات · انقطاع كهرباء (لا تُعرض للمرضى على البوابة ولا تُحجز)": "Blocked times — breaks · leave · power cuts (not shown to patients on the portal and can't be booked)",
  "⛔ إغلاق وقت في الجدول": "⛔ Block time in the calendar",
  "حفظ إعدادات الحجز": "Save the booking settings",
  /* M257: clinic working hours card + patient booking window */
  "🕘 دوام العيادة": "🕘 Clinic working hours",
  "دوام العيادة": "the clinic's working hours",
  "أيام العمل وساعات كل يوم، مع فترة ثانية لمن يداوم على فترتين (صباحية ومسائية). ما خارج الدوام يُظلَّل في صفحة المواعيد، وعليه تُحسب فجوات اليوم ومدة المخبر وأيام الإجازات، ولا يُعرض للمرضى في الحجز الإلكتروني.": "Working days and each day's hours, with a second period for clinics that work two shifts (morning and evening). Time outside the hours is shaded on the appointments page; today's gaps, lab turnaround and leave days are counted on it, and it is never offered to patients in online booking.",
  "＋ فترة ثانية": "＋ Second period",
  "ثم من": "then from",
  "عطلة": "Day off",
  "بداية الفترة الثانية": "Second period start",
  "نهاية الفترة الثانية": "Second period end",
  "حذف الفترة الثانية": "Remove the second period",
  "📋 تطبيق ساعات أول يوم على كل الأيام": "📋 Apply the first day's hours to every day",
  "⛔ إغلاق وقت في الجدول (استراحة · عطلة)": "⛔ Block time in the calendar (break · holiday)",
  "💾 حفظ الدوام": "💾 Save the hours",
  "جارٍ الحفظ…": "Saving…",
  "أيام وساعات الحجز": "Booking days and hours",
  "تتبع": "They follow",
  "أعلاه — لا تُعرض للمرضى إلا الأوقات داخل الدوام.": "above — patients are only offered times inside the working hours.",
  "حصر حجز المرضى بساعات محدّدة من الدوام": "Limit patient booking to set hours within the working day",
  "الحجز من الساعة": "Booking from",
  "حتى الساعة": "Until",
  "⚠️ أدخل ساعة بداية أو نهاية لحجز المرضى، أو أطفئ الحصر": "⚠️ Enter a start or end time for patient booking, or turn the limit off",
  "⚠️ ساعات حجز المرضى — النهاية يجب أن تكون بعد البداية": "⚠️ Patient booking hours — the end must be after the start",
  "⚠️ ساعات حجز المرضى خارج دوام العيادة — لن يظهر أي وقت على البوابة": "⚠️ The patient booking hours are outside the clinic's working hours — no time would show on the portal",
  "⚠️ فعّل يوماً وحدّد ساعاته أولاً": "⚠️ Turn a day on and set its hours first",
  "📋 نُسخت الساعات — اضغط «حفظ الدوام» للتثبيت": "📋 Hours copied — press «Save the hours» to keep them",
  "⚠️ يلزم تطبيق Migration 257 أولاً": "⚠️ Migration 257 must be applied first",
  "✅ حُفظ دوام العيادة": "✅ Clinic working hours saved",
  "⚠️ اختر يوم دوام واحداً على الأقل.": "⚠️ Pick at least one working day.",
  /* M259: dated / one-day clinic hours */
  "دوام مؤقت أو ليوم واحد": "Temporary hours, or one day",
  "دوام رمضان أو موسم بمدّة محدّدة، أو يوم واحد بدوام مختلف (حتى لو كان يوم عطلة). يحلّ محلّ الدوام الأسبوعي في تلك الأيام ثم يعود الأسبوعي تلقائياً. لإغلاق العيادة يوماً استعمل «إغلاق وقت في الجدول».": "Ramadan or seasonal hours for a set period, or a single day with different hours (even a day that is normally off). They replace the weekly hours on those days, then the weekly hours come back on their own. To close the clinic for a day, use «Block time in the calendar».",
  "＋ إضافة دوام مؤقت": "＋ Add temporary hours",
  "الاسم (اختياري)": "Name (optional)",
  "مثال: دوام رمضان": "e.g. Ramadan hours",
  "من تاريخ": "From date",
  "إلى تاريخ (اتركه فارغاً ليوم واحد)": "To date (leave empty for one day)",
  "ساعات الدوام في هذه المدّة": "Working hours in this period",
  "أيام الدوام ضمن المدّة (غير المحدَّد عطلة)": "Working days within the period (unticked days are off)",
  "💾 حفظ الدوام المؤقت": "💾 Save the temporary hours",
  "يوم واحد": "One day",
  "دوام مؤقت": "Temporary hours",
  "منتهٍ": "Ended",
  "سارٍ الآن": "In force now",
  "قادم": "Upcoming",
  "حذف الدوام المؤقت": "Delete the temporary hours",
  "يعود الدوام الأسبوعي لهذه الأيام. متابعة؟": "The weekly hours come back for these days. Continue?",
  "⚠️ اختر تاريخ البداية": "⚠️ Pick the start date",
  "⚠️ تاريخ النهاية يجب أن يكون بعد البداية": "⚠️ The end date must be after the start",
  "⚠️ هذه المدّة انتهت — اختر تاريخاً قادماً": "⚠️ This period is already over — pick a coming date",
  "⚠️ المدّة القصوى سنة واحدة": "⚠️ The longest period is one year",
  "⚠️ بلغت الحدّ الأقصى للدوامات المؤقتة — احذف ما انتهى منها": "⚠️ You have reached the limit of temporary hours — delete the ended ones",
  "⚠️ يلزم تطبيق Migration 259 أولاً": "⚠️ Migration 259 must be applied first",
  "✅ حُفظ الدوام المؤقت": "✅ Temporary hours saved",
  "🗑️ حُذف الدوام المؤقت": "🗑️ Temporary hours deleted",
  "يعبّي المريض تاريخه الطبي وحساسيته وأدويته من هاتفه قبل الزيارة عبر رابطٍ خاص به — تصلك الاستمارة إلى بطاقته وتعتمدها بنقرة فتُغذّي تحذيرات السلامة. الرابط يُرسل من بطاقة المريض، ويُرفق تلقائياً برسالة تأكيد الحجز الإلكتروني.": "The patient fills in their medical history, allergies and medications on their phone before the visit through their own link — the form reaches their card and you approve it in one click, which feeds the safety alerts. The link is sent from the patient card, and attached automatically to the online booking confirmation.",
  "إرفاق رابط الاستمارة برسالة تأكيد الحجز الإلكتروني": "Attach the form link to the online booking confirmation",
  "إظهار حقل التوقيع للمريض (اختياري له — لا يمنع الإرسال)": "Show the signature field to the patient (optional for them — doesn't block sending)",
  "ملاحظة تظهر للمريض أعلى الاستمارة (اختياري)": "Note shown to the patient at the top of the form (optional)",
  "حفظ إعدادات الاستمارة": "Save the form settings",
  "صفحة خاصة بكل مريض يفتحها من هاتفه برابطٍ يُرسل من بطاقته: يقرأ مواعيده وخطة علاجه المعتمدة وتعليماته وروشتاته — ويؤكّد موعده، ويلغيه أو يطلب تغييره إن فعّلت ذلك أدناه. اختر ما يراه المريض.": "A private page for each patient, opened on their phone with a link sent from their card: they see their appointments, approved treatment plan, instructions and prescriptions — and confirm their appointment, or cancel or ask to change it if you turn that on below. Choose what the patient sees.",
  "📅 المواعيد القادمة والسابقة (مع التأكيد وطلب التعديل)": "📅 Upcoming and past appointments (with confirm and change requests)",
  "🦷 خطة العلاج المعتمدة (البنود · المراحل · الإجمالي)": "🦷 Approved treatment plan (items · phases · total)",
  "💰 الرصيد (إجمالي · مدفوع · متبقٍّ · القسط القادم) — مطفأ افتراضياً": "💰 Balance (total · paid · remaining · next installment) — off by default",
  "📋 تعليمات ما بعد العلاج والروشتات": "📋 Post-treatment instructions and prescriptions",
  "🗂️ العلاجات المنجزة سابقاً (آخر سنتين — المبالغ تظهر فقط إن كان الرصيد مفعّلاً)": "🗂️ Past completed treatments (last two years — amounts show only if the balance is on)",
  "🩻 صور الأشعة التي تشاركها مع المريض — مطفأ افتراضياً · لا يظهر إلا ما تضغط عليه «مشاركة مع المريض» بتبويب الملفات صورةً صورة (الأصل فقط، بلا تعليقاتك)": "🩻 X-rays you share with the patient — off by default · only images you mark «Share with the patient» in the Files tab, one by one, are shown (the original only, without your notes)",
  "🔁 إلغاء الموعد وطلب تغييره من البوابة": "🔁 Cancel or change appointments from the portal",
  "السماح للمريض بإلغاء موعده أو طلب تغييره — مطفأ افتراضياً (يتطلّب تفعيل المواعيد أعلاه)": "Let the patient cancel or ask to change their appointment — off by default (needs appointments turned on above)",
  "الإلغاء من البوابة": "Cancelling from the portal",
  "يُلغى الموعد فوراً (وتصلك تنبيهة باسم المريض)": "The appointment is cancelled right away (and you get an alert with the patient's name)",
  "يصل كطلب — أنت تقرّر الإلغاء": "Arrives as a request — you decide on the cancellation",
  "أقلّ مهلة قبل الموعد": "Minimum notice before the appointment",
  "طلب التغيير يصل دائماً كطلب ويبقى الموعد قائماً حتى تعيد جدولته — يُغلق الطلب تلقائياً حين تنقل الموعد أو تلغيه. الحدّ: 3 إجراءات للمريض كل 24 ساعة.": "A change request always arrives as a request and the appointment stays until you reschedule it — the request closes automatically when you move or cancel the appointment. Limit: 3 actions per patient every 24 hours.",
  "رسائل تظهر للمريض": "Messages shown to the patient",
  "بعد الإلغاء": "After cancelling",
  "بعد إرسال طلب (تغيير، أو إلغاء بوضع «كطلب»)": "After sending a request (a change, or a cancellation in «as a request» mode)",
  "حين يفوت وقت الإلغاء": "When the cancellation window has passed",
  "حين ترفض طلبه (يظهر على موعده في البوابة لمدة 7 أيام)": "When you decline their request (shown on their appointment in the portal for 7 days)",
  "واتساب للمريض بعد اعتمادك الوقت الذي طلبه": "WhatsApp to the patient after you approve the time they asked for",
  "واتساب للمريض بعد اعتمادك طلب إلغائه (وضع «كطلب»)": "WhatsApp to the patient after you approve their cancellation («as a request» mode)",
  "↺ استعادة الرسائل الافتراضية": "↺ Restore the default messages",
  "حفظ إعدادات البوابة": "Save the portal settings",
  "🩻 الأجهزة — SyDent Bridge": "🩻 Devices — SyDent Bridge",
  "برنامج صغير على كمبيوتر العيادة الموصول بحساس الأشعة أو جهاز البانوراما: تختار المريض والسن بالمنصة وتضغط «التقاط من الجهاز»، فتصل الصورة إلى ملفه خلال ثوانٍ. الاقتران مرة واحدة برمزٍ يصلح 10 دقائق، ويمكن إيقاف أي جهاز بزر.": "A small program on the clinic computer connected to the X-ray sensor or panoramic unit: you pick the patient and tooth in the platform and click «Capture from the device», and the image reaches their file within seconds. Pairing is done once with a code valid for 10 minutes, and any device can be switched off with a button.",
  "لا أجهزة مقترنة بعد.": "No paired devices yet.",
  "ربط كمبيوتر العيادة بخطوتين": "Connect the clinic computer in two steps",
  "من كمبيوتر العيادة الموصول بالحساس: نزّل البرنامج وافتح الملف مرة واحدة. يثبّت نفسه ويعمل تلقائياً مع كل تشغيل للكمبيوتر.": "On the clinic computer connected to the sensor: download the program and open the file once. It installs itself and runs automatically every time the computer starts.",
  "تُفتح هذه الصفحة وحدها ويُربط الكمبيوتر بعيادتك تلقائياً. إن لم يحدث ذلك، اضغط «ربط هذا الكمبيوتر الآن».": "This page opens by itself and the computer is linked to your clinic automatically. If that doesn't happen, click «Connect this computer now».",
  "⬇️ تنزيل SyDent Bridge لويندوز": "⬇️ Download SyDent Bridge for Windows",
  "🔗 ربط هذا الكمبيوتر الآن": "🔗 Connect this computer now",
  "ربط يدوي برمز (لكمبيوتر آخر)": "Manual pairing with a code (for another computer)",
  "➕ رمز اقتران جديد": "➕ New pairing code",
  "أدخل هذا الرمز في برنامج SyDent Bridge على الكمبيوتر خلال": "Enter this code in SyDent Bridge on the computer within",
  ". يصلح لمرة واحدة، وطلب رمز جديد يلغي السابق.": ". It works once, and requesting a new code cancels the previous one.",
  "صفحة البرنامج على كمبيوتر العيادة:": "The program's page on the clinic computer:",
  "— منها تُدخل الرمز يدوياً وتختار مجلدات الصور.": "— there you enter the code manually and choose the image folders.",
  "بعد الربط يبحث البرنامج وحده عن مجلدات برامج الأشعة، ويمكن تعديلها من صفحته على": "After linking, the program finds the X-ray software folders by itself; you can change them from its page at",
  ". عند أول تشغيل قد يحذّر ويندوز «ناشر غير معروف»: اختر «مزيد من المعلومات» ثم «تشغيل على أي حال». الصور التي تصل بلا طلب مفتوح تنتظر في «📥 وارد الأجهزة» بتبويب الملفات لأي مريض.": ". On first run Windows may warn «Unknown publisher»: choose «More info», then «Run anyway». Images that arrive with no open request wait in «📥 Device inbox» in any patient's Files tab.",
  "الحساس بلا برنامج الشركة (TWAIN):": "Sensor without the vendor's software (TWAIN):",
  "في صفحة البرنامج اضغط «اكتشاف الأجهزة» واختر الحساس وفعّل «تسليح تلقائياً»، فيصير «التقاط من الجهاز» هنا يسلّح الحساس مباشرةً.": "on the program's page click «Detect devices», choose the sensor and turn on «Auto-arm», so «Capture from the device» here arms the sensor directly.",
  "للبانوراما وCBCT عبر الشبكة:": "For panoramic and CBCT over the network:",
  "فعّل «استقبال DICOM» بصفحة البرنامج، ثم أدخل في إعدادات جهاز الأشعة عنوان IP الكمبيوتر والمنفذ 4242 وعنوان AE «SYDENT».": "turn on «Receive DICOM» on the program's page, then enter the computer's IP address, port 4242 and AE title «SYDENT» in the X-ray unit's settings.",
  "الرسائل الداخلية — الأزرار الجاهزة": "Internal messages — quick buttons",
  "الأزرار السريعة في نافذة الرسائل الداخلية (زر 💬 أسفل الشاشة). سطر لكل زر — حتى 6 أزرار و60 حرفاً للزر. اترك الحقل فارغاً واحفظ للعودة للأزرار الافتراضية.": "The quick buttons in the internal messages window (the 💬 button at the bottom of the screen). One line per button — up to 6 buttons and 60 characters each. Leave the field empty and save to go back to the default buttons.",
  "حفظ الأزرار": "Save the buttons",
  "مساعد الذكاء الاصطناعي 🤖": "AI assistant 🤖",
  "يساعدك على صياغة ملاحظات الجلسة، وشرح خطة العلاج للمريض، ورسائل الاستدعاء ومسودّات الواتساب، وتعليمات ما بعد العلاج، وكتابة التقارير الطبية وكتب الإحالة، وتلخيص ملف المريض وأرقام لوحة المحاسبة، والاستعلام عن أرقام عيادتك بسؤال حرّ بالعربي — يقترح مسودّة تعدّلها وتؤكّدها قبل الحفظ.": "It helps you write session notes, explain the treatment plan to the patient, recall messages and WhatsApp drafts, post-treatment instructions, medical reports and referral letters, summarize the patient file and the accounting figures, and ask about your clinic's numbers in plain Arabic — it suggests a draft you edit and confirm before saving.",
  "تبقى المسودّة تحت مراجعتك دائماً.": "The draft always stays under your review.",
  "الخصوصية:": "Privacy:",
  "عند التفعيل، يُرسَل سياق العلاج فقط لمعالجة نصّية عبر مزوّد ذكاء اصطناعي —": "When on, only the treatment context is sent for text processing to an AI provider —",
  "بلا اسم مريض أو رقم أو أي معرّف شخصي": "with no patient name, number or any personal identifier",
  ". الميزة اختيارية بالكامل ويمكنك إيقافها في أي وقت.": ". The feature is fully optional and you can turn it off at any time.",
  "تفعيل مساعد الذكاء الاصطناعي والموافقة على ما ورد أعلاه": "Turn on the AI assistant and agree to the above",
  "حفظ إعدادات المساعد": "Save the assistant settings",
  "أدوات المساعد — ملخّص اليوم · اسأل بياناتك · منشور توعوي — تجدها مجتمعةً في بطاقة «المساعد الذكي» بـ": "The assistant's tools — daily summary · ask your data · awareness post — are together in the «Smart assistant» card on the",
  "بعد التفعيل. صياغة أمر المخبر والاستدعاء وملاحظات الجلسة تبقى في مواضعها ببطاقة المريض والمخابر والمرضى.": "once it's on. Lab orders, recalls and session notes stay where they are in the patient card, labs and patients.",
  "صيانة البيانات": "Data maintenance",
  "أدوات لمعالجة بيانات قديمة قد تحتاج إعادة معالجة.": "Tools for old data that may need reprocessing.",
  "توزيع الدفعات القديمة": "Allocate old payments",
  "✓ كل الدفعات موزّعة بشكل صحيح": "✓ All payments are allocated correctly",
  "📊 الدفعات بدون توزيع:": "📊 Unallocated payments:",
  "👥 المرضى المتأثرين:": "👥 Affected patients:",
  "توزيع الدفعات تلقائياً": "Allocate payments automatically",
  "حذف الحساب": "Delete the account",
  "حذف الحساب نهائي — لا يمكن استرجاع البيانات بعد الحذف": "Deleting the account is permanent — the data can't be recovered afterwards",
  "حذف حسابي نهائياً": "Delete my account permanently",
  "إضافة قالب جديد": "Add a new preset",
  "العلاج الافتراضي": "Default treatment",
  "— بدون علاج افتراضي —": "— No default treatment —",
  "اختياري — يستخدم لتحديد اللون والسعر تلقائياً": "Optional — used to set the color and price automatically",
  "الطبيب الافتراضي": "Default dentist",
  "— بدون طبيب افتراضي —": "— No default dentist —",
  "اختياري — يحدد الطبيب تلقائياً عند اختيار القالب": "Optional — sets the dentist automatically when the preset is chosen",
  "الغرفة الافتراضية": "Default room",
  "— بدون غرفة —": "— No room —",
  "اختياري — للعيادات متعددة الكراسي/الغرف": "Optional — for clinics with several chairs/rooms",
  "ملاحظات افتراضية": "Default notes",
  "اختياري — تُضاف تلقائياً إلى حقل ملاحظات الموعد عند اختيار هذا القالب (500 حرف كحد أقصى)": "Optional — added automatically to the appointment notes when this preset is chosen (500 characters max)",
  "إضافة غرفة جديدة": "Add a new room",
  "اسم الغرفة *": "Room name *",
  "لون مميّز": "Color",
  "يُستخدم لاحقاً في عرض جدول الغرف": "Used later in the rooms calendar view",
  "اختياري — يحدد الطبيب تلقائياً عند اختيار الغرفة (إذا لم يُحدِّده القالب)": "Optional — sets the dentist automatically when the room is chosen (if the preset doesn't)",
  "الغرفة نشطة": "Room is active",
  "إذا عُطِّلت، لا تظهر في قائمة اختيار الغرف عند الحجز (لكن المواعيد السابقة تبقى مرتبطة).": "If off, it doesn't show in the room list when booking (past appointments stay linked).",
  "تأكيد حذف الحساب": "Confirm account deletion",
  "هذا الإجراء": "This action is",
  "نهائي ولا يمكن التراجع عنه": "permanent and can't be undone",
  ". سيتم حذف:": ". This deletes:",
  "جميع المرضى وملفاتهم": "All patients and their files",
  "جميع المواعيد": "All appointments",
  "جميع الجلسات والمدفوعات": "All sessions and payments",
  "حالات الأسنان": "Tooth records",
  "حسابك بالكامل": "Your whole account",
  "اكتب": "Type",
  "للتأكيد": "to confirm",
  "كلمة المرور الحالية": "Current password",
  "حذف نهائياً": "Delete permanently",
  "اسم عيادتك": "Your clinic name",
  "معاينة الرسالة": "Message preview",
  "هذه معاينة برسالة عيّنة (بيانات تجريبية)": "This is a preview with a sample message (demo data)",
  "أقسام الإعدادات": "Settings sections",
  "أحمد محمد": "Ahmad Mohammad",
  "مثال: 011 1234567": "e.g. 011 1234567",
  "مثال: 12345": "e.g. 12345",
  "عيادة د. أحمد لطب الأسنان": "Dr. Ahmad's Dental Clinic",
  "مثال: 30000000": "e.g. 30000000",
  "مثال: 3000": "e.g. 3000",
  "اسم العلم": "Flag name",
  "لون العلم": "Flag color",
  "حذف العلم": "Delete the flag",
  "اكتب قالب الرسالة هنا...": "Type the message template here...",
  "رسالة استدعاء المريض للمراجعة الدورية...": "Message recalling the patient for a check-up...",
  "رسالة تهنئة بعيد الميلاد...": "Birthday greeting...",
  "رسالة تذكير باستحقاق القسط...": "Installment due reminder...",
  "رسالة طلب تقييم غوغل من المريض...": "Message asking the patient for a Google review...",
  "رسالة دعوة المريض لتعبئة الاستمارة...": "Message inviting the patient to fill in the form...",
  "رسالة إرسال رابط بوابة المريض...": "Message sending the patient portal link...",
  "مثال: العنوان — شارع الجلاء، بناء رقم 12. الحجز للكشف فقط.": "e.g. Address — Al-Jalaa Street, building 12. Booking is for check-ups only.",
  "مثال: نرجو إحضار الأدوية التي تتناولها معك.": "e.g. Please bring the medications you take with you.",
  "اسم الكمبيوتر (مثلاً: غرفة 1)": "Computer name (e.g. Room 1)",
  "فحص الدفعات بدون توزيع": "Check for unallocated payments",
  "مثال: تنظيف أسنان": "e.g. dental cleaning",
  "مثال: تأكد من جاهزية المخبر قبل الموعد بيومين": "e.g. make sure the lab work is ready two days before",
  "مثال: غرفة 1، الكرسي الرئيسي": "e.g. Room 1, main chair",
  "اشتراك دائم": "Lifetime subscription",
  "المتبقّي": "Remaining",
  "بدون انتهاء": "No expiry",
  "تاريخ الانتهاء": "Expiry date",
  "الخطط المتاحة": "Available plans",
  "بحاجة لمساعدة؟": "Need help?",
  "فريق الدعم جاهز لمساعدتك في الاشتراك والدفع والتفعيل.": "The support team is ready to help with subscription, payment and activation.",
  "💬 تواصل عبر واتساب": "💬 Contact us on WhatsApp",
  "✉️ راسلنا بالإيميل": "✉️ Email us",
  "🗑 حذف الحساب نهائياً": "🗑 Delete the account permanently",
  "لا تريد المتابعة؟ يمكنك حذف حسابك وكل بيانات عيادتك من المنصة.": "Don't want to continue? You can delete your account and all your clinic's data from the platform.",
  "طلب اشتراك": "Subscription request",
  "حوّل إلى حساب شام كاش:": "Transfer to the Sham Cash account:",
  "رقم العملية": "Transaction number",
  "صورة الإيصال": "Receipt image",
  "📎 اختر صورة أو PDF (حتى 5MB)": "📎 Choose an image or PDF (up to 5MB)",
  "أدخل رقم العملية أو أرفق صورة الإيصال — واحدٌ منهما على الأقل.": "Enter the transaction number or attach the receipt image — at least one of them.",
  "تعليمات الدفع": "Payment instructions",
  "إرسال الطلب وفتح واتساب": "Send the request and open WhatsApp",
  "نسخ الإيميل": "Copy the email",
  "مثلاً 4829173650": "e.g. 4829173650",
  "أي تفاصيل تودّ إضافتها…": "Any details you'd like to add…",
  "كل من يعمل في العيادة من أطباء وموظفين، ودور كل منهم، ورقمه السري للدخول إلى النظام.": "Everyone who works at the clinic, dentists and staff, each one's role, and their PIN to sign in to the system.",
  "＋ إضافة موظف": "＋ Add a staff member",
  "زر \"": "The \"",
  "تعطيل الحساب": "Disable account",
  "\" يمنع جهاز هذا الموظف من تسجيل بيانات جديدة (الجهاز يصبح للقراءة فقط).": "\" button stops this staff member's device from recording new data (the device becomes read-only).",
  "لا يوجد موظفون بعد": "No staff yet",
  "ابدأ بإضافة سكرتيرة أو طبيب من زر \"إضافة موظف\" بالأعلى.": "Start by adding a secretary or dentist with the \"Add a staff member\" button above.",
  "الدور *": "Role *",
  "متدرب/مساعد": "Trainee/assistant",
  "مساعدة كرسي": "Chair assistant",
  "سكرتيرة": "Secretary",
  "آخر (محاسب/عامل/إلخ)": "Other (accountant/worker/etc.)",
  "آخر (عامل/إلخ)": "Other (worker/etc.)",
  "موظف آخر (عامل/إلخ)": "Other staff (worker/etc.)",
  "المالك (Owner) لا يمكن إضافته يدوياً — حساب الـ Owner محفوظ تلقائياً.": "The owner can't be added manually — the owner account is kept automatically.",
  "نموذج التعويض": "Pay model",
  "% من الإنتاج (طبيب مع نسبة)": "% of production (dentist on commission)",
  "راتب ثابت شهري": "Fixed monthly salary",
  "راتب ثابت + نسبة من الإنتاج": "Fixed salary + share of production",
  "بدون تعويض من هذا الجدول": "No pay from this table",
  "سيُستخدم في صفحة الرواتب القادمة لحساب المستحقات.": "Used on the payroll page to work out what's owed.",
  "النسبة المئوية من قيمة الجلسة التي يستحقها هذا المزوّد.": "The percentage of the session value this provider earns.",
  "تسري النسبة الجديدة من": "The new rate applies from",
  "الجلسات قبل هذا التاريخ تُحسب بالنسبة السابقة. لتصحيح خطأ إدخال اختر تاريخاً سابقاً.": "Sessions before this date use the previous rate. To fix an entry mistake, choose an earlier date.",
  "الراتب الشهري (": "Monthly salary (",
  "المبلغ الثابت الذي يستحقه هذا المزوّد شهرياً.": "The fixed amount this provider earns each month.",
  "اللون المميّز (يظهر بجانب الاسم)": "Color (shown next to the name)",
  "اختر أي لون — يظهر بجانب الاسم": "Pick any color — shown next to the name",
  "هذا الموظف يحتاج وصولاً للبرنامج": "This staff member needs access to the system",
  "مفعّل:": "On:",
  "الموظف يحصل على رقم سر ويظهر في شاشة القفل (سكرتيرة، طبيب يستخدم النظام).": "the staff member gets a PIN and shows on the lock screen (secretary, dentist who uses the system).",
  "غير مفعّل:": "Off:",
  "موظف لتتبع الرواتب والتقارير فقط (مساعد كرسي، ابن صاحب العيادة، إلخ).": "a staff member for payroll and reports only (chair assistant, the owner's son, etc.).",
  "رقم السر (PIN) — 4 إلى 6 أرقام *": "PIN — 4 to 6 digits *",
  "سيستخدم هذا الرقم للدخول من شاشة القفل. لا يمكن تركه فارغاً.": "This number is used to sign in from the lock screen. It can't be left empty.",
  "تأكيد رقم السر *": "Confirm the PIN *",
  "تغيير رقم سرّك (كمالك)": "Change your PIN (as owner)",
  "رقم السر الجديد *": "New PIN *",
  "تعطيل قفل العيادة": "Turn off the clinic lock",
  "مثلاً: فاطمة الأحمد": "e.g. Fatima Al-Ahmad",
  "مثلاً: 500000": "e.g. 500000",
  "من عدّل ماذا ومتى: كل عملية حساسة في النظام، مع تنبيهات عند أي نشاط غير معتاد.": "Who changed what, and when: every sensitive action in the system, with alerts on any unusual activity.",
  "أرشفة القديم": "Archive old entries",
  "تصدير Excel": "Export to Excel",
  "تنبيهات ذكية": "Smart alerts",
  "إجمالي السجلات": "Total entries",
  "تنبيهات نشطة": "Active alerts",
  "كل الأوقات": "All time",
  "كل الموظفين": "All staff",
  "نوع الإجراء": "Action type",
  "كل الإجراءات": "All actions",
  "خطط الأقساط": "Installment plans",
  "الأطباء": "Dentists",
  "الغرف": "Rooms",
  "القفل والتبديل": "Lock and switching",
  "تنبيهات فقط": "Alerts only",
  "كل السجلات": "All entries",
  "العرض": "Show",
  "النشطة": "Active",
  "المؤرشفة": "Archived",
  "لا توجد سجلات": "No entries",
  "جرّب تغيير الفلاتر أو نفّذ بعض العمليات لظهور السجلات.": "Try changing the filters, or perform some actions for entries to appear.",
  "عرض المزيد": "Show more",
  "أرشفة السجلات القديمة": "Archive old entries",
  "السجلات الأقدم من التاريخ الذي تختاره ستُعتبر \"مؤرشفة\" ولن تظهر في العرض الافتراضي. البيانات لا تُحذف من قاعدة البيانات — فقط تُخفى لتسريع العرض.": "Entries older than the date you choose are treated as \"archived\" and won't show in the default view. The data isn't deleted from the database — it's only hidden to speed up the view.",
  "أرشف السجلات الأقدم من:": "Archive entries older than:",
  "أرشفة": "Archive",
  "نقل السجلات القديمة إلى الأرشيف": "Move old entries to the archive",
  "إخفاء حتى ظهور تنبيه جديد": "Hide until a new alert appears",
  "إخفاء التنبيهات": "Hide alerts",
  "إنتاج وتحصيلات ومستحقات كل طبيب في العيادة": "Each dentist's production, collections and earnings at the clinic",
  "⬇️ تصدير Excel": "⬇️ Export to Excel",
  "تحديث": "Refresh",
  "👨‍⚕️ الأطباء والمستحقات": "👨‍⚕️ Dentists and earnings",
  "🦷 العلاجات": "🦷 Treatments",
  "🆕 المرضى الجدد": "🆕 New patients",
  "📅 الحضور والغياب": "📅 Attendance and no-shows",
  "🔁 الاحتفاظ": "🔁 Retention",
  "🧪 المواد": "🧪 Materials",
  "الشهر الماضي": "Last month",
  "هذا الربع": "This quarter",
  "الربع الماضي": "Last quarter",
  "آخر 6 أشهر": "Last 6 months",
  "آخر 12 شهراً": "Last 12 months",
  "كل الأطباء النشطين": "All active dentists",
  "نوع المزوّد": "Provider type",
  "شامل": "All",
  "أطباء فقط": "Dentists only",
  "متدرّبون/مساعدون فقط": "Trainees/assistants only",
  "مساعدات كرسي فقط": "Chair assistants only",
  "سكرتيرات فقط": "Secretaries only",
  "موظفون آخرون فقط": "Other staff only",
  "حالة الجلسات": "Session status",
  "المنجزة فقط": "Completed only",
  "المنجزة + المخططة": "Completed + planned",
  "الأطباء المعطلون": "Inactive dentists",
  "إظهار (مع تاريخهم)": "Show (with their history)",
  "الصافي (بعد المخبر)": "Net (after lab)",
  "التحصيل": "Collections",
  "التحصيل (بعد المخبر)": "Collections (after lab)",
  "= ما قُبض فعلاً من المرضى ناقص تكلفة المخبر. ما يُقبض عن جلسةٍ لها مخبر يسدّ المخبرَ أولاً، ثم يأخذ الطبيب نسبتَه من الباقي — فيُخصم المخبرُ كاملاً مهما كان الخصم على المريض، ولا يُخصم قبل أن يدفع المريض عن الجلسة. والمخبرُ غير المربوط بجلسة يُخصم بتاريخ إرساله.": "= what was actually collected from patients minus the lab cost. Money collected for a session with lab work covers the lab first, then the dentist takes their share of the rest — so the full lab cost is taken off whatever discount the patient got, and nothing is taken off before the patient pays for that session. Lab work not linked to a session is taken off on the date it was sent.",
  "مستحق الطبيب = نسبته × (المقبوض − المخبر)": "Dentist's earnings = their share × (collected − lab)",
  "= مجموع أسعار جلسات الطبيب في الفترة. نسبتُه تُحسب من هذا الرقم كما هو، بلا خصم تكلفة المخبر وبغضّ النظر عمّا قبضه المريض فعلاً.": "= the total price of the dentist's sessions in the period. Their share is calculated from this figure as is, without deducting lab cost and regardless of what the patient actually paid.",
  "مستحق الطبيب = نسبته × الإنتاج": "Dentist's earnings = their share × production",
  "أضف أطباء العيادة من صفحة \"أطباء العيادة\" أولاً.": "Add the clinic's dentists from the \"Clinic doctors\" page first.",
  "تفاصيل الجلسات": "Session details",
  "📒 كشف حساب": "📒 Account statement",
  "تسجيل دفعة للطبيب": "Record a payment to the dentist",
  "من فترة": "Period from",
  "إلى فترة": "Period to",
  "سجل الدفعات السابقة": "Previous payments",
  "الصفحة الكاملة": "Full page",
  "حفظ الدفعة": "Save the payment",
  "تصدير التبويب الحالي للفترة الحالية إلى ملف Excel": "Export the current tab for the current period to an Excel file",
  "أقسام التقارير": "Report sections",
  "مثال: 250000": "e.g. 250000",
  "مثل: دفعة شهر أيار...": "e.g. May payment...",
  "المريض التالي جاهز المريض وصل تعال للاستقبال": "Next patient is ready\nThe patient has arrived\nCome to reception",
  "المرضى الجدد: عددهم ومصادرهم ومن استقبلهم وإنتاجهم — ومن سُجّل ولم يبدأ العلاج": "New patients: how many, where they came from, who saw them and their production — and who registered but hasn't started treatment",
  "أوّلُ علاجٍ منجز لهم بهذه الفترة": "Their first completed treatment in this period",
  "إنتاجهم بالفترة": "Their production in the period",
  "سُجّلوا بالفترة": "Registered in the period",
  "أكثر مصدر": "Top source",
  "لا مصدرَ محدداً": "No source set",
  "من أين جاؤوا؟": "Where did they come from?",
  "«كيف سمع عنّا؟» بملف المريض": "«How did they hear about us?» in the patient file",
  "سُجّلوا ولم يبدؤوا العلاج": "Registered but haven't started treatment",
  "الحضور والغياب: كم موعداً ضاع، ولدى أيّ طبيب، وفي أيّ يوم وساعة — ومن يتكرّر غيابهم": "Attendance: how many appointments were lost, with which dentist, on which day and hour — and who keeps missing",
  "من المنتهية": "of finished ones",
  "وقت كرسي ضائع": "Chair time lost",
  "مدّةُ مواعيد الغياب والإلغاء": "Length of no-show and cancelled appointments",
  "حسب يوم الأسبوع": "By day of the week",
  "غياب/إلغاء": "No-show/cancelled",
  "عيّنة صغيرة": "Small sample",
  "حسب ساعة الموعد": "By appointment hour",
  "الاحتفاظ: كم مريضاً نشطاً لدينا، وهل يزداد العدد أم يتناقص — ومن فقدنا، ومن غادر بلا موعد قادم": "Retention: how many active patients we have, whether that's growing or shrinking — who we lost, and who left without a next appointment",
  "لا زيارات بآخر 12 شهراً لهذا النطاق": "No visits in the last 12 months for this scope",
  "المريضُ النشط مَن له علاجٌ منجز خلال آخر 12 شهراً.": "An active patient is one with a completed treatment in the last 12 months.",
  "المواد المستهلكة: كلفتُها التقديرية بسعر الشراء — حسب المادة أو الشهر أو العلاج أو الطبيب": "Materials used: their estimated cost at purchase price — by material, month, treatment or dentist",
  "🧪 كلفة المواد المستهلكة — تقديري": "🧪 Cost of materials used — estimate",
  "المادة": "Material",
  "الشهر": "Month",
  "الكلفة (ل.س)": "Cost (SYP)",
  "الكلفة ($)": "Cost ($)",
  "المجموع": "Total",
  "الكلفة = الكمية المستهلكة × سعر الشراء المسجّل للمادة، بعملة المادة.": "Cost = quantity used × the material's recorded purchase price, in the material's currency.",
  "معلومةٌ مرجعية": "Reference figure",
  "— لا تدخل المصاريف ولا صافي الربح (المشتريات تدخلها حين تُسجَّل مصروفاً). الرقمُ نفسُه الذي تعرضه صفحة المحاسبة للفترة.": "— it doesn't enter expenses or net profit (purchases do when recorded as an expense). It's the same figure the accounting page shows for the period.",
  "التفصيل حسب": "Break down by",
  "= إنتاج الطبيب ناقص تكلفة مخابره. تُطرح التكلفة أولاً ثم تُحسب نسبتُه من الباقي، فيتقاسم مع العيادة كلفةَ المخبر.": "= the dentist's production minus their lab cost. The cost is taken off first, then their share is calculated on the rest, so they share the lab cost with the clinic.",
  "الأعدل للعيادة.": "The fairest for the clinic.",
  "مستحق الطبيب = نسبته × (الإنتاج − تكلفة المخبر)": "Dentist's earnings = their share × (production − lab cost)",
  "= ما قُبض فعلاً من المرضى مقابل جلسات هذا الطبيب. نسبتُه تُحسب على المقبوض لا على المسجَّل، فلا يأخذ حصّةً عن مبلغٍ لم يدخل الصندوق بعد.": "= what was actually collected from patients for this dentist's sessions. Their share is on what was collected, not what was recorded, so they don't take a share of money that hasn't come in yet.",
  "مستحق الطبيب = نسبته × المقبوض": "Dentist's earnings = their share × collected",
  "ملخّص الفترة: صفحةٌ واحدة مقابل السابقة ونفس الفترة من السنة الماضية — للطباعة أو الواتساب": "Period summary: one page against the previous period and the same period last year — to print or send on WhatsApp",
  "ملخّص العيادة": "Clinic summary",
  "📋 نصٌّ للواتساب": "📋 Text for WhatsApp",
  "💰 المال": "💰 Money",
  "كلُّ المدفوعات بالفترة": "All payments in the period",
  "عدد الجلسات": "Sessions",
  "متوسط الجلسة": "Average session",
  "أوّلُ علاجٍ منجز لهم": "Their first completed treatment",
  "المرضى النشطون": "Active patients",
  "علاجٌ خلال 12 شهراً حتى نهاية النافذة": "Treated within 12 months up to the end of the window",
  "فقدناهم": "Lost",
  "من المواعيد المنتهية": "of finished appointments",
  "▲ من صفر": "▲ from zero",
  "جديد": "New",
  "العلاجات المُجراة: عددها وإنتاجها ونصيبها — للعيادة كلها أو لطبيب": "Treatments performed: how many, their production and share — for the whole clinic or one dentist",
  "لا جلسات بهذه الفترة": "No sessions in this period",
  "غيّر الفترة أو الطبيب من الفلاتر أعلاه.": "Change the period or dentist with the filters above.",
  "لا مواعيد": "No appointments",
  "موعد واحد": "1 appointment",
  "موعدان": "2 appointments",
  "لا أحد": "No one",
  "مريض واحد": "1 patient",
  "مريضان": "2 patients",
  "الإثنين": "Monday",
  "لم يتم الفحص بعد": "Not checked yet",
  "من 1 إلى 50 حرف": "1 to 50 characters",
  "https://g.page/r/… أو https://maps.app.goo.gl/…": "https://g.page/r/… or https://maps.app.goo.gl/…",
  "جارٍ تحميل الخطط…": "Loading plans…",
  "ملاحظة:": "Note:"
});
window.SyI18nPatterns.push(
  [/^مقابل الفترة السابقة \((\d+)\)$/, 'vs the previous period ($1)'],
  [/^بدأ العلاج منهم (\d+) \($/, '$1 of them started treatment ('],
  [/^(لا أحد|مريض واحد|مريضان|(\d+) (?:مرضى|مريضاً)) بلا أي علاجٍ منجز لليوم$/, function (m, w, n) { return (n ? n + ' patients' : w === 'مريض واحد' ? '1 patient' : w === 'مريضان' ? '2 patients' : 'No one') + ' with no completed treatment yet'; }],
  [/^حضر (\d+) من (?:موعد واحد|موعدان|(\d+) (?:مواعيد|موعداً)) منتهية$/, function (m, a, n) { var k = n || (/موعدان/.test(m) ? 2 : 1); return 'Attended ' + a + ' of ' + k + ' finished appointment' + (+k === 1 ? '' : 's'); }],
  [/^📆 (.+) — لا تدخل النسب\.$/, function (m, body) { return '📆 ' + body.replace(/(?:موعد واحد|موعدان|(\d+) (?:مواعيد|موعداً))/g, function (w, n) { var k = n || (/موعدان/.test(w) ? 2 : 1); return k + ' appointment' + (+k === 1 ? '' : 's'); }).replace(' اليوم بلا نتيجة بعد', ' today with no outcome yet').replace(' قادم', ' upcoming') + ' — not counted in the rates.'; }],
  [/^أُنشئ من SyDent — (.+)$/, 'Generated by SyDent — $1']
);

/* ── Phase 9: user guide and privacy ── */
Object.assign(window.SyI18nDict, {
  "العودة للرئيسية": "Back to home",
  "آخر تحديث: 15 تموز 2026": "Last updated: 15 July 2026",
  "أولاً — سياسة الخصوصية": "Part one — Privacy policy",
  "1. نطاق هذه السياسة": "1. Scope of this policy",
  "SyDent منصة سحابية لإدارة عيادات الأسنان. تشرح هذه السياسة أي بيانات نجمعها، وأين تُخزَّن، ومن يمكنه الوصول إليها، وما حقوقك تجاهها. باستخدامك المنصة — كعيادة مشتركة أو كمريض يحجز عبر بوابة الحجز — فأنت توافق على ما ورد هنا.": "SyDent is a cloud platform for managing dental clinics. This policy explains what data we collect, where it is stored, who can access it, and what rights you have over it. By using the platform — as a subscribing clinic or as a patient booking through the booking portal — you agree to what is set out here.",
  "2. البيانات التي نجمعها": "2. The data we collect",
  "بيانات حساب العيادة:": "Clinic account data:",
  "اسم العيادة، اسم صاحب الحساب، البريد الإلكتروني، رقم الهاتف، وبيانات الاشتراك.": "the clinic name, the account holder's name, email, phone number and subscription details.",
  "بيانات المرضى التي تُدخلها العيادة:": "Patient data entered by the clinic:",
  "الأسماء، أرقام الهواتف، السجلات السريرية (مخطط الأسنان، الجلسات، الوصفات)، الملفات والصور الطبية، والبيانات المالية الخاصة بالعلاج. هذه البيانات ملك للعيادة وتُدخلها العيادة على مسؤوليتها.": "names, phone numbers, clinical records (dental chart, sessions, prescriptions), medical files and images, and treatment-related financial data. This data belongs to the clinic, which enters it under its own responsibility.",
  "بيانات بوابة الحجز العامة:": "Public booking portal data:",
  "عند حجز موعد عبر رابط عيادة، نجمع الاسم ورقم الهاتف والملاحظة التي تكتبها، وتُسلَّم مباشرة للعيادة المعنية فقط لغرض تنسيق الموعد.": "when you book through a clinic's link, we collect your name, phone number and the note you write, and pass them directly to that clinic only, to arrange the appointment.",
  "بيانات تشغيلية:": "Operational data:",
  "سجلات أخطاء تقنية مجهولة الهوية لتحسين استقرار المنصة.": "anonymous technical error logs to improve the platform's stability.",
  "3. أين تُخزَّن البيانات": "3. Where the data is stored",
  "تُخزَّن البيانات على بنية تحتية سحابية موثوقة ضمن الاتحاد الأوروبي، مع نسخ احتياطية يومية مشفَّرة. جميع الاتصالات بين جهازك والمنصة مشفَّرة (HTTPS).": "Data is stored on trusted cloud infrastructure in the European Union, with encrypted daily backups. All connections between your device and the platform are encrypted (HTTPS).",
  "4. من يمكنه الوصول للبيانات": "4. Who can access the data",
  "العيادة نفسها فقط:": "Only the clinic itself:",
  "بيانات كل عيادة معزولة تقنياً عن بقية العيادات على مستوى قاعدة البيانات — لا يمكن لأي عيادة الاطلاع على بيانات عيادة أخرى.": "each clinic's data is technically isolated from other clinics at the database level — no clinic can see another clinic's data.",
  "مشغّل المنصة:": "The platform operator:",
  "وصول تقني محدود لأغراض الدعم والصيانة والنسخ الاحتياطي فقط، دون استخدام البيانات لأي غرض آخر.": "limited technical access for support, maintenance and backups only, without using the data for any other purpose.",
  "لا نبيع البيانات ولا نشاركها مع أي طرف ثالث لأغراض تسويقية، إطلاقاً.": "We never sell data or share it with any third party for marketing.",
  "5. مسؤولية العيادة تجاه مرضاها": "5. The clinic's responsibility to its patients",
  "العيادة المشتركة هي": "The subscribing clinic is the",
  "المتحكّم بالبيانات": "data controller",
  "تجاه مرضاها: هي المسؤولة عن قانونية جمع بيانات المرضى، ودقّتها، والحصول على موافقتهم عند اللزوم. تعمل منصة SyDent بصفة": "for its patients: it is responsible for collecting patient data lawfully, keeping it accurate, and getting their consent where needed. SyDent acts as a",
  "معالج بيانات": "data processor",
  "يوفّر البنية التقنية لتخزينها وإدارتها بأمان.": "that provides the technical infrastructure to store and manage it securely.",
  "6. حقوق المريض": "6. Patient rights",
  "إذا كنت مريضاً وترغب بالاطلاع على بياناتك أو تصحيحها أو حذفها، فتواصل مباشرة مع عيادتك — فهي الجهة المسؤولة عن سجلّك. وإذا تعذّر ذلك، يمكنك مراسلتنا وسنوجّه طلبك للعيادة المعنية.": "If you are a patient and want to see, correct or delete your data, contact your clinic directly — it is responsible for your record. If that isn't possible, you can write to us and we will pass your request to the clinic.",
  "7. الاحتفاظ بالبيانات وحذفها": "7. Data retention and deletion",
  "عند إغلاق حساب العيادة نهائياً، تُحذف بياناتها من الأنظمة التشغيلية خلال": "When a clinic account is closed permanently, its data is deleted from the operational systems within",
  "، وتزول من النسخ الاحتياطية تباعاً وفق دورتها الطبيعية. يمكن للعيادة طلب تصدير بياناتها قبل الإغلاق.": ", and disappears from backups over their normal cycle. The clinic can ask to export its data before closing.",
  "8. الأمان": "8. Security",
  "نطبّق عزلاً صارماً بين العيادات على مستوى قاعدة البيانات، وتشفيراً أثناء النقل، وسجلّ تدقيق داخلي للعمليات الحسّاسة، ونسخاً احتياطية يومية، وحماية من الإرسال الآلي على النماذج العامة.": "We apply strict isolation between clinics at the database level, encryption in transit, an internal audit log of sensitive actions, daily backups, and protection against automated submissions on public forms.",
  "ثانياً — شروط الاستخدام": "Part two — Terms of use",
  "1. طبيعة الخدمة": "1. The service",
  "SyDent خدمة برمجية بالاشتراك (SaaS) لإدارة عيادات الأسنان. الاشتراك يمنح العيادة حق استخدام المنصة طوال مدة الاشتراك الفعّالة، ولا يمنح أي ملكية للبرمجيات.": "SyDent is subscription software (SaaS) for managing dental clinics. A subscription gives the clinic the right to use the platform for as long as the subscription is active, and grants no ownership of the software.",
  "2. الدفع والاشتراك": "2. Payment and subscription",
  "يتم الدفع بالتنسيق المباشر مع إدارة المنصة (تحويل يدوي)، ويُفعَّل الاشتراك أو يُجدَّد بعد تأكيد الدفعة. عند انتهاء الاشتراك دون تجديد، قد يُقيَّد الوصول لبعض الميزات مع بقاء البيانات محفوظة وفق سياسة الاحتفاظ أعلاه.": "Payment is arranged directly with the platform's management (manual transfer), and the subscription is activated or renewed once payment is confirmed. If a subscription ends without renewal, access to some features may be restricted while the data is kept according to the retention policy above.",
  "3. مسؤوليات العيادة": "3. The clinic's responsibilities",
  "الحفاظ على سرّية بيانات الدخول ورموز PIN الخاصة بالموظفين.": "Keep sign-in details and staff PINs confidential.",
  "دقّة وقانونية البيانات المُدخلة، خصوصاً بيانات المرضى الطبية.": "The accuracy and lawfulness of the data entered, especially patients' medical data.",
  "عدم استخدام المنصة لأي غرض غير مشروع أو محاولة الإضرار بها أو ببيانات عيادات أخرى.": "Not using the platform for any unlawful purpose or trying to harm it or other clinics' data.",
  "4. حدود المسؤولية": "4. Limitation of liability",
  "نبذل جهداً مستمراً لضمان توفّر المنصة وسلامة البيانات (مراقبة على مدار الساعة ونسخ احتياطية يومية)، لكن الخدمة تُقدَّم «كما هي» ولا نضمن خلوّها التام من الانقطاع. القرارات الطبية والسريرية مسؤولية العيادة وطبيبها حصراً — المنصة أداة إدارية ولا تقدّم مشورة طبية.": "We work continuously to keep the platform available and the data safe (round-the-clock monitoring and daily backups), but the service is provided «as is» and we don't guarantee it will never be interrupted. Medical and clinical decisions are solely the responsibility of the clinic and its dentist — the platform is an administrative tool and doesn't give medical advice.",
  "5. التعليق والإنهاء": "5. Suspension and termination",
  "يحق لإدارة المنصة تعليق أو إنهاء حساب يخالف هذه الشروط أو يسيء استخدام الخدمة، مع إشعار العيادة وإتاحة تصدير بياناتها وفق سياسة الاحتفاظ.": "The platform's management may suspend or close an account that breaks these terms or misuses the service, after notifying the clinic and letting it export its data according to the retention policy.",
  "6. تعديل الشروط": "6. Changes to the terms",
  "قد نحدّث هذه الصفحة عند الحاجة، ويُعتمد تاريخ «آخر تحديث» أعلاه. استمرارك باستخدام المنصة بعد التحديث يعني موافقتك عليه.": "We may update this page when needed, and the «Last updated» date above applies. Continuing to use the platform after an update means you accept it.",
  "لأي استفسار حول الخصوصية أو الشروط:": "For any question about privacy or the terms:",
  "© 2026 SyDent — جميع الحقوق محفوظة ·": "© 2026 SyDent — all rights reserved ·",
  "/ دليل الاستخدام": "/ User guide",
  "دليل مكتوب لكل قسم من SyDent: ما الذي تجده فيه، وكيف تستعمله خطوة بخطوة. اضغط على أي قسم لفتح دليله. ستُضاف شروحات الفيديو أسفل الصفحة فور جاهزيتها.": "A written guide to every section of SyDent: what you'll find there and how to use it step by step. Click any section to open its guide. Video walkthroughs will be added at the bottom of the page as soon as they're ready.",
  "📖 أدلة الأقسام": "📖 Section guides",
  "البداية مع SyDent": "Getting started with SyDent",
  "خطوات قليلة تجهّز عيادتك للعمل في أول يوم.": "A few steps to get your clinic working on day one.",
  "افتح": "Open",
  "وأكمل": "and complete",
  "(الاسم، والهاتف، والعنوان، والشعار) — تظهر في الطباعة والرسائل.": "(name, phone, address and logo) — shown on printouts and messages.",
  "حدّد": "Set",
  "أوقات العمل": "working hours",
  "و": "and ",
  "(مدة الموعد الافتراضية) والعملة المستعملة (ل.س أو $ أو كلتاهما).": "(default appointment length) and the currency you use (SYP, $ or both).",
  "أضف الأطباء والموظفين من": "Add dentists and staff from",
  "، ولكلٍّ منهم دوره ورقمه السري للدخول.": ", each with their role and their PIN to sign in.",
  "راجع": "Review",
  ": الأسعار والألوان التي تظهر على مخطط الأسنان.": ": the prices and colors shown on the dental chart.",
  "أضف أول مريض من": "Add the first patient from",
  "، أو استورد قائمة مرضاك من ملف Excel.": ", or import your patient list from an Excel file.",
  "احجز أول موعد من": "Book the first appointment from",
  "، ثم سجّل الجلسة من ملف المريض بعد انتهائها.": ", then record the session from the patient file once it's over.",
  "💡 نصائح": "💡 Tips",
  "في رأس كل صفحة زرّ": "At the top of every page there's a",
  "يشرح الصفحة التي أنت فيها.": "button that explains the page you're on.",
  "الوضع الليلي من الزرّ أسفل القائمة الجانبية.": "Dark mode is the button at the bottom of the side menu.",
  "نظرة سريعة على يوم العيادة: المواعيد، والإيراد، والمرضى الذين يحتاجون إلى متابعة.": "A quick look at the clinic's day: appointments, revenue, and patients who need follow-up.",
  ": مواعيد اليوم، وإيراد اليوم، وإجمالي المرضى، والمستحقات على المرضى.": ": today's appointments, today's revenue, total patients, and what patients owe.",
  ": شريط زمني لمواعيد اليوم حسب الساعة؛ اضغط أي موعد لفتحه.": ": a timeline of today's appointments by hour; click any appointment to open it.",
  ": تنبيهات تحتاج انتباهك، وطلبات المخابر المتأخرة.": ": alerts that need your attention, and late lab orders.",
  "ابحث عن أي مريض من خانة": "Find any patient from the",
  "أعلى الصفحة، أو أضف مريضاً جديداً مباشرة.": "field at the top of the page, or add a new patient directly.",
  ": اكتب سؤالاً عادياً مثل «كم إيراد هذا الشهر؟» لتحصل على الجواب من بيانات عيادتك.": ": type a plain question such as «What's this month's revenue?» to get the answer from your clinic's data.",
  "الأرقام المالية تُعرض لكل عملة على حدة، ولا تُجمع الليرة مع الدولار.": "Financial figures are shown per currency; SYP and dollars are never added together.",
  "قائمة الترحيب في الأعلى تختفي عند إكمال خطوات البداية، ويمكنك إغلاقها متى شئت.": "The welcome list at the top disappears once you finish the getting-started steps, and you can close it whenever you like.",
  "جدول مواعيد العيادة وطلبات الحجز وتذكير المرضى.": "The clinic's appointment calendar, booking requests and patient reminders.",
  ": اختر المريض (أو أنشئه)، والتاريخ والساعة، والعلاج والطبيب، ثم احفظ.": ": choose the patient (or create one), the date and time, the treatment and dentist, then save.",
  "غيّر طريقة العرض (يوم، أسبوع، شهر) والفترة من شريط التقويم، واسحب الموعد لتغيير وقته.": "Change the view (day, week, month) and the period from the calendar bar, and drag an appointment to change its time.",
  "تبويب": "Tab",
  ": مواعيد اتُّفق عليها دون تحديد يوم بعد — حدّد لها موعداً عند الاتفاق.": ": appointments agreed without a day yet — schedule them once agreed.",
  ": الطلبات الواردة من صفحة الحجز الإلكتروني؛ اقبلها لتصبح مواعيد.": ": requests from the online booking page; accept them to turn them into appointments.",
  ": أرسل تذكير واتساب للمرضى قبل مواعيدهم.": ": send patients a WhatsApp reminder before their appointments.",
  ": احجز فترة لا تُستقبل فيها مواعيد (اجتماع، عطلة، صيانة).": ": block a period with no appointments (meeting, holiday, maintenance).",
  "عند انتهاء الموعد سجّل الحضور أو الغياب ليظهر صحيحاً في تقرير الحضور والغياب.": "When an appointment ends, record attendance or a no-show so the attendance report is correct.",
  "المواعيد المتكررة (جلسات تقويم مثلاً) تُنشأ دفعة واحدة من نافذة الموعد.": "Recurring appointments (orthodontic sessions, for example) are created in one go from the appointment window.",
  "سجلّ مرضى العيادة والبحث عنهم ومتابعتهم.": "The clinic's patient register, search and follow-up.",
  "واملأ البيانات الأساسية، ثم المعلومات الطبية (الحساسية والأمراض) إن وُجدت.": "and fill in the basic details, then the medical information (allergies and conditions) if any.",
  "ابحث بالاسم أو الهاتف من شريط البحث، واضغط اسم المريض لفتح ملفه.": "Search by name or phone from the search bar, and click a patient's name to open their file.",
  "التصفية المتقدمة": "Advanced filters",
  ": حسب حالة العلاج، والوضع المالي، وآخر زيارة، والعمر، والمصدر وغيرها؛ كل فلتر يظهر شريحة تُزال بنقرة.": ": by treatment status, balance, last visit, age, source and more; each filter shows a chip you remove with a click.",
  ": من يحين استدعاؤهم، وأعياد الميلاد، والأقساط المستحقة، ومن غابوا.": ": who's due a recall, birthdays, installments due, and no-shows.",
  "من قائمة": "From the",
  ": استيراد مرضى من Excel، وتصدير القائمة الظاهرة، ومصادر المرضى.": "menu: import patients from Excel, export the list shown, and patient sources.",
  "التصدير يأخذ القائمة كما تظهر بعد البحث والفلاتر.": "Export takes the list as shown after search and filters.",
  "سجّل «كيف سمع عنّا؟» لكل مريض جديد لتعرف أي مصدر يجلب أكثر المرضى في التقارير.": "Record «How did they hear about us?» for each new patient to see which source brings the most patients in the reports.",
  "كل ما يخص المريض في مكان واحد: المخطط، والجلسات، والمالية، والوثائق، والتواصل.": "Everything about the patient in one place: chart, sessions, finance, documents and communication.",
  ": مخطط الأسنان أولاً — اختر العلاج من الأدوات ثم اضغط على السن أو السطح لتسجيله مخططاً أو منجزاً.": ": the dental chart first — choose the treatment from the tools, then click the tooth or surface to record it as planned or done.",
  ": سجّل ما أُنجز في كل زيارة وسعره والطبيب المعالج؛ هذا ما يُحسب منه الإنتاج.": ": record what was done at each visit, its price and the treating dentist; production is calculated from this.",
  ": ملخص الحساب (المنجز، والمدفوع، والباقي)، وتسجيل الدفعات والتسويات وخطة الأقساط.": ": the account summary (completed, paid, remaining), and recording payments, adjustments and the installment plan.",
  ": طلبات المخبر الخاصة بالمريض وحالتها.": ": the patient's lab orders and their status.",
  ": صور الأشعة والوثائق، والوصفات الطبية، وتعليمات ما بعد الجلسة للطباعة أو الإرسال.": ": X-rays and documents, prescriptions, and post-session instructions to print or send.",
  ": مواعيد المريض، ورسائل الواتساب، وسجلّ زمني لكل ما جرى.": ": the patient's appointments, WhatsApp messages, and a timeline of everything that happened.",
  ": الطباعة (المخطط، وخطة العلاج، وكشف الحساب)، والمساعد الذكي، و«🧪 المواد ورقم الدفعة».": ": printing (chart, treatment plan, account statement), the smart assistant, and «🧪 Materials and batch number».",
  "التحذيرات الطبية (الحساسية مثلاً) تظهر في شريط أعلى الملف كلما فُتح.": "Medical alerts (allergies, for example) show in a bar at the top of the file whenever it's opened.",
  "العلاجات التي تقدّمها العيادة، بأسعارها وألوانها على مخطط الأسنان.": "The treatments the clinic offers, with their prices and colors on the dental chart.",
  ": الاسم، والسعر، والجزء الذي يُطبَّق عليه (تاج، جذر، سن كامل…)، واللون على المخطط.": ": the name, price, the part it applies to (crown, root, whole tooth…), and the color on the chart.",
  "فعّل «يحتاج مخبراً» للعلاجات التي تُرسل إلى المخبر (تيجان، جسور…).": "Turn on «Needs a lab» for treatments sent to the lab (crowns, bridges…).",
  "اربط كل علاج بالمواد التي يستهلكها من زر": "Link each treatment to the materials it uses with the",
  "ليُخصم المخزون تلقائياً عند الإنجاز.": "button, so inventory is deducted automatically when it's done.",
  ": ورقة بألوان العلاجات ورموزها لتعليقها في العيادة.": ": a sheet of treatment colors and symbols to hang in the clinic.",
  "تغيير السعر هنا لا يغيّر أسعار الجلسات المسجّلة سابقاً.": "Changing a price here doesn't change the prices of sessions already recorded.",
  "تعيد القائمة الأصلية — استعملها بحذر.": "brings back the original list — use it carefully.",
  "الأطباء الذين يعملون في العيادة وألوانهم وأسعارهم الخاصة.": "The dentists who work at the clinic, their colors and their own prices.",
  "اختر لوناً لكل طبيب ليظهر به في جدول المواعيد.": "Choose a color for each dentist to show in the appointment calendar.",
  "حدّد أسعاراً خاصة لطبيب معيّن إذا اختلفت عن قائمة العلاجات.": "Set special prices for a dentist if they differ from the treatment list.",
  "إضافة طبيب أو حذفه تتم من صفحة": "Dentists are added or removed from the",
  "نسبة الطبيب ومستحقاته تظهر في": "The dentist's share and earnings show in",
  "التقارير ← الأطباء والمستحقات": "Reports → Dentists and earnings",
  "طلبات المخبر من الإرسال حتى التركيب، وحساب كل مخبر.": "Lab orders from sending to fitting, and each lab's account.",
  ": المريض، والمخبر، ونوع العمل، والأسنان، والكلفة، وموعد التسليم المتوقع.": ": the patient, lab, work type, teeth, cost and expected delivery date.",
  "تابع حالة الطلب: مسودة ← تم التسليم للمخبر ← تم الاستلام من المخبر ← تم الفحص ← تم التركيب.": "Track the order status: draft → sent to the lab → received from the lab → checked → fitted.",
  "إذا احتاج العمل إلى إعادة، اختر": "If the work needs a redo, choose",
  "واكتب السبب؛ تُسجَّل كل دورة إعادة على حدة.": "and type the reason; each redo round is recorded separately.",
  "أرسل ورقة الطلب للمخبر بالواتساب أو اطبعها.": "Send the order sheet to the lab on WhatsApp or print it.",
  "راجع حساب كل مخبر: ما عليه من أعمال، وما دُفع له، والمتبقي.": "Review each lab's account: the work it has done, what it's been paid, and what remains.",
  "الطلب الذي ما زال مسودة لا يُحسب في ذمم المخابر لأنه لم يصل إلى المخبر بعد.": "An order that's still a draft isn't counted in lab payables because it hasn't reached the lab yet.",
  "أرشيف الأشعة والصور السريرية لجميع المرضى.": "The archive of X-rays and clinical photos for all patients.",
  "تُرفع الصور من ملف المريض (تبويب": "Images are uploaded from the patient file (the",
  ")، وتظهر هنا مجمّعة.": "tab), and show here together.",
  "بدّل بين": "Switch between",
  "، وابحث باسم المريض أو اسم الملف، وصفِّ حسب الفترة أو السن.": ", search by patient or file name, and filter by period or tooth.",
  "افتح أي صورة في العارض: تكبير، وسطوع، وتباين، وعكس الألوان.": "Open any image in the viewer: zoom, brightness, contrast and invert colors.",
  "تعديلات العارض للعرض فقط، ولا تغيّر الصورة الأصلية.": "Viewer adjustments are for display only and don't change the original image.",
  "التقرير المالي للعيادة عن أي فترة: الإيراد، والإنتاج، والمصروفات، وصافي الربح. الصفحة للعرض فقط.": "The clinic's financial report for any period: revenue, production, expenses and net profit. The page is view-only.",
  "اختر": "Choose",
  "من شريط التاريخ (اليوم، الشهر، أو فترة مخصّصة).": "from the date bar (today, the month, or a custom period).",
  ": الإيراد والإنتاج والتحصيل، ثم المصروفات والصافي والهامش.": ": revenue, production and collections, then expenses, net and margin.",
  "راجع التفاصيل: تفصيل المصروفات، وتكلفة المواد المستهلكة، وذمم المخابر، والأداء حسب الطبيب، والاتجاه الشهري.": "Review the details: expense breakdown, cost of materials used, lab payables, performance by dentist, and the monthly trend.",
  "الأرقام تُسجَّل من صفحاتها (الجلسات والمدفوعات من ملف المريض، والمصاريف، والرواتب)؛ المحاسبة تجمعها فقط.": "Figures are recorded on their own pages (sessions and payments in the patient file, expenses, payroll); accounting only adds them up.",
  "كل عملة تُعرض في طبقة مستقلة؛ الإجمالي الموحّد يظهر فقط عند تحديد سعر صرف.": "Each currency is shown in its own layer; the combined total shows only once an exchange rate is set.",
  "تكلفة المواد تقديرية للعرض ولا تدخل صافي الربح — المشتريات تدخله عند تسجيلها مصروفاً.": "Materials cost is an estimate for display and doesn't enter net profit — purchases do when recorded as an expense.",
  "مصاريف العيادة التشغيلية مصنّفة حسب النوع.": "The clinic's operating expenses by category.",
  ": المبلغ، والعملة، والتصنيف، والتاريخ، وملاحظة.": ": the amount, currency, category, date and a note.",
  ": أضف تصنيفات تناسب عيادتك (إيجار، مواد، كهرباء…) بلون وأيقونة.": ": add categories that suit your clinic (rent, materials, electricity…) with a color and icon.",
  "فواتير الموردين من المخزون تُسجَّل مصروفاً بزر «💸 سجّلها مصروفاً» في الطلبية، فيُعبَّأ النموذج تلقائياً.": "Supplier invoices from inventory are recorded as an expense with the «💸 Record as an expense» button on the order, which fills in the form automatically.",
  "الرواتب ودفعات الأطباء لا تُسجَّل هنا بل في صفحة": "Salaries and dentist payouts aren't recorded here but on the",
  "ما تدفعه العيادة للأطباء والموظفين من رواتب ونسب ومكافآت.": "What the clinic pays dentists and staff in salaries, commissions and bonuses.",
  ": الشخص، والمبلغ والعملة، والتاريخ، وملاحظة.": ": the person, amount and currency, date and a note.",
  "يُحسب لكل شخص ما يستحقه حسب طريقة أجره (راتب، أو نسبة من الإنتاج، أو كلاهما)، وما دُفع له في الفترة.": "For each person, what they've earned is worked out from their pay model (salary, a share of production, or both), along with what they were paid in the period.",
  "قارن بمستحقات الطبيب في": "Compare with the dentist's earnings in",
  "قبل الدفع.": "before paying.",
  "هذه الدفعات تدخل مصروفات العيادة في المحاسبة تلقائياً.": "These payouts enter the clinic's expenses in accounting automatically.",
  "تقارير الأداء للعيادة وكل طبيب عن أي فترة.": "Performance reports for the clinic and each dentist for any period.",
  ": الإنتاج والتحصيل والمرضى مقارنة بالفترة السابقة.": ": production, collections and patients compared with the previous period.",
  ": إنتاج كل طبيب وتحصيله ونسبته وما يستحقه، مع طباعة كشف لكل طبيب.": ": each dentist's production, collections, share and earnings, with a printable statement for each.",
  ": عددهم، ومن أين جاؤوا، ومن عرّفهم على العيادة، وكم أنتجوا.": ": how many, where they came from, who referred them, and how much they produced.",
  ": المواعيد الضائعة حسب الطبيب واليوم والساعة، والمرضى المتكرر غيابهم.": ": missed appointments by dentist, day and hour, and patients who keep missing.",
  ": المرضى النشطون، ومن فقدتهم العيادة، ومن غادر بلا موعد قادم لتتواصل معهم.": ": active patients, who the clinic lost, and who left without a next appointment so you can contact them.",
  ": أكثر العلاجات إنتاجاً، وكلفة المواد حسب الصنف والشهر والعلاج والطبيب.": ": the most productive treatments, and materials cost by item, month, treatment and dentist.",
  "كل تبويب يمكن تصديره إلى Excel.": "Every tab can be exported to Excel.",
  "مواد العيادة وكمياتها، وتنبيهات النقص وانتهاء الصلاحية، والطلبيات من الموردين.": "The clinic's materials and quantities, low-stock and expiry alerts, and supplier orders.",
  ": الاسم، والوحدة، والكمية، والحد الأدنى للتنبيه، وسعر الشراء.": ": the name, unit, quantity, alert level and purchase price.",
  "سجّل الشراء أو الاستهلاك اليدوي من حركة الصنف؛ ويمكن إدخال الصلاحية ورقم الدفعة (LOT).": "Record purchases or manual use from the item's movement; you can enter the expiry and batch number (LOT).",
  ": قائمة بالأصناف الناقصة، تُرسل للمورد بالواتساب أو تُحفظ طلبية.": ": a list of low items, sent to the supplier on WhatsApp or saved as an order.",
  ": أضف الموردين، وتابع الطلبيات، واستلمها كلياً أو جزئياً فتزيد الكميات تلقائياً.": ": add suppliers, track orders, and receive them fully or partly so quantities go up automatically.",
  ": عُدّ الموجود فعلياً؛ الفرق يُسجَّل حركة «جرد».": ": count what's actually there; the difference is recorded as a «count» movement.",
  ": اعرف أي مريض استُعملت له دفعة معيّنة، و": ": find which patient a batch was used for, and",
  "يصدّر الكميات إلى Excel.": "exports the quantities to Excel.",
  "عند ربط العلاجات بالمواد (من قائمة العلاجات) يُخصم المخزون تلقائياً عند إنجاز العلاج.": "Once treatments are linked to materials (from the treatment list), inventory is deducted automatically when the treatment is done.",
  "«كيف أُدخل المواد؟ — دليل سريع» أعلى الصفحة يشرح كيف تُدخل كل نوع من المواد.": "«How do I enter materials? — quick guide» at the top of the page explains how to enter each kind of material.",
  "كل من يعمل في العيادة ودوره وصلاحياته.": "Everyone who works at the clinic, their role and permissions.",
  ": الاسم، والدور (طبيب، سكرتيرة…)، والهاتف.": ": the name, role (dentist, secretary…) and phone.",
  "حدّد لكل شخص": "Give each person a",
  "رقماً سرياً": "PIN",
  "يدخل به إلى النظام من جهاز العيادة.": "to sign in to the system on the clinic's device.",
  "الدور يحدّد الصفحات والصلاحيات المتاحة لكل شخص.": "The role decides which pages and permissions each person has.",
  "لكل طبيب لون يظهر به في المواعيد، ونسبة تُحسب منها مستحقاته.": "Each dentist has a color shown in appointments, and a share their earnings are calculated from.",
  "إيقاف حساب موظف يمنعه من الدخول مع بقاء سجلّه وأعماله السابقة.": "Disabling a staff account stops them signing in while keeping their record and past work.",
  "حسابك وبيانات العيادة وطريقة عمل النظام. اختر القسم من القائمة الجانبية للصفحة.": "Your account, clinic details and how the system works. Choose a section from the page's side list.",
  ": الاسم والشعار والهاتف والعنوان — تظهر في الطباعة والرسائل.": ": the name, logo, phone and address — shown on printouts and messages.",
  "تعدد العملات": "Multiple currencies",
  "هدف الإنتاج الشهري": "Monthly production goal",
  "تذكيرات WhatsApp للمواعيد": "WhatsApp appointment reminders",
  ": رابط تشاركه مع المرضى ليحجزوا بأنفسهم.": ": a link you share with patients so they can book themselves.",
  "مساعد الذكاء الاصطناعي": "AI assistant",
  "التغييرات تُحفظ لكل قسم بزر الحفظ الخاص به.": "Changes are saved per section with its own save button.",
  "من عدّل ماذا ومتى في النظام.": "Who changed what in the system, and when.",
  "صفِّ السجل حسب التاريخ أو الموظف أو نوع العملية أو التنبيهات.": "Filter the log by date, staff member, action type or alerts.",
  "افتح أي عملية لترى القيمة قبل التعديل وبعده.": "Open any action to see the value before and after the change.",
  "انتبه للتنبيهات: تظهر عند نشاط غير معتاد (حذف كثير، تعديل مالي…).": "Watch the alerts: they appear on unusual activity (many deletions, financial edits…).",
  "السجل للقراءة فقط ولا يمكن تعديله أو حذفه.": "The log is read-only and can't be edited or deleted.",
  "🎬 شروحات الفيديو": "🎬 Video walkthroughs",
  "البداية": "Getting started",
  "المرضى ومخطط الأسنان": "Patients and the dental chart",
  "الفوترة والمحاسبة": "Billing and accounting",
  "الفيديوهات قيد التحضير": "Videos are being prepared",
  "نعمل على تجهيز شروحات فيديو لكل قسم من SyDent. ستظهر هنا فور جاهزيتها.": "We're preparing video walkthroughs for every section of SyDent. They'll appear here as soon as they're ready.",
  "واتساب:": "WhatsApp:"
});

/* ── M301: sign-up requirements set by the platform admin + syndicate card photo (auth.html · pending.html) ── */
Object.assign(window.SyI18nDict, {
  'صورة البطاقة النقابية': 'Syndicate card photo',
  '📷 التقط صورة أو اختر من المعرض': '📷 Take a photo or choose one from the gallery',
  'معاينة صورة البطاقة النقابية': 'Preview of the syndicate card photo',
  '✓ الصورة جاهزة للإرسال': '✓ Photo ready to send',
  'إزالة': 'Remove',
  'صورة واضحة لوجه البطاقة يظهر فيها اسمك ورقمك النقابي. تُحفظ بسرّية ولا يطّلع عليها إلا فريق SyDent للتحقق من أنك طبيب أسنان.': 'A clear photo of the front of the card showing your name and syndicate number. It is kept confidential and seen only by the SyDent team, to verify that you are a dentist.',
  'جارٍ تجهيز الصورة…': 'Preparing the photo…',
  '❌ الملف ليس صورة مدعومة — اختر صورة بصيغة JPG أو PNG': '❌ This file is not a supported image — choose a JPG or PNG photo',
  '❌ الصورة كبيرة جداً — اختر صورة أصغر من 25 ميغابايت': '❌ The photo is too large — choose one smaller than 25 MB',
  '❌ الصورة كبيرة جداً — التقط صورة جديدة للبطاقة ثم أعد المحاولة': '❌ The photo is too large — take a new photo of the card, then try again',
  '❌ تعذّرت قراءة الصورة — جرّب صورة أخرى بصيغة JPG أو PNG': '❌ The photo could not be read — try another JPG or PNG photo',
  '❌ تعذّر تحميل متطلبات التسجيل — تحقّق من اتصالك ثم أعد المحاولة': '❌ The sign-up form could not be loaded — check your connection, then try again',
  '❌ الرقم النقابي إلزامي — اكتبه كما هو على بطاقتك النقابية': '❌ The syndicate number is required — enter it as it appears on your syndicate card',
  '❌ صورة البطاقة قيد التجهيز — انتظر لحظة ثم أعد المحاولة': '❌ The card photo is still being prepared — wait a moment, then try again',
  '❌ صورة البطاقة النقابية إلزامية — التقط صورة لبطاقتك أو اخترها من المعرض': '❌ The syndicate card photo is required — take a photo of your card or choose one from the gallery',
});
/* ── M303: the owner of a pending request uploads or replaces the syndicate card photo from the pending page (pending.html · auth.html) ── */
Object.assign(window.SyI18nDict, {
  'لم تُرفع صورة البطاقة النقابية بسبب ضعف الاتصال. طلبك مسجَّل — سجّل الدخول بحسابك لرفعها وإكمال الطلب.': 'Your syndicate card photo was not uploaded because of a weak connection. Your request is saved — sign in to your account to upload it and complete the request.',
  '✓ صورة البطاقة النقابية مرفوعة': '✓ Syndicate card photo uploaded',
  'صورة البطاقة النقابية ناقصة': 'The syndicate card photo is missing',
  'صورة البطاقة النقابية (اختيارية)': 'Syndicate card photo (optional)',
  'إن كانت الصورة غير واضحة يمكنك رفع صورة أخرى مكانها.': 'If the photo is unclear, you can upload another one in its place.',
  'ارفع صورة واضحة لبطاقتك النقابية لنكمل مراجعة طلبك.': 'Upload a clear photo of your syndicate card so we can finish reviewing your request.',
  'إضافة صورة بطاقتك النقابية تسرّع مراجعة طلبك.': 'Adding a photo of your syndicate card speeds up the review of your request.',
  'تغيير الصورة': 'Change the photo',
  'جارٍ رفع الصورة…': 'Uploading the photo…',
  'لم تكتمل الصفحة بسبب ضعف الاتصال — أعد تحميلها ثم اختر الصورة.': 'The page did not load completely because of a weak connection — reload it, then choose the photo.',
  '❌ لم تكتمل الصفحة بسبب ضعف الاتصال — أعد تحميلها ثم اختر الصورة': '❌ The page did not load completely because of a weak connection — reload it, then choose the photo',
  'الملف ليس صورة مدعومة — اختر صورة بصيغة JPG أو PNG.': 'This file is not a supported image — choose a JPG or PNG photo.',
  'الصورة كبيرة جداً — اختر صورة أصغر من 25 ميغابايت.': 'The photo is too large — choose one smaller than 25 MB.',
  'الصورة كبيرة جداً — التقط صورة جديدة للبطاقة ثم أعد المحاولة.': 'The photo is too large — take a new photo of the card, then try again.',
  'تعذّرت قراءة الصورة — جرّب صورة أخرى بصيغة JPG أو PNG.': 'The photo could not be read — try another JPG or PNG photo.',
  'تعذّر رفع الصورة — تحقّق من الاتصال ثم أعد المحاولة.': 'The photo could not be uploaded — check your connection, then try again.',
  'رُفعت الصورة ولم تُربط بطلبك — تحقّق من الاتصال ثم أعد المحاولة.': 'The photo was uploaded but not linked to your request — check your connection, then try again.',
  '✓ تم رفع الصورة. سنراجع طلبك ونفعّل حسابك.': "✓ Photo uploaded. We'll review your request and activate your account.",
  'تحديث حالة الطلب': 'Refresh the request status',
  'ما زال طلبك قيد المراجعة.': 'Your request is still under review.',
  'تم تفعيل حسابك. إن لم يفتح التطبيق تلقائياً فاضغط «تحديث حالة الطلب».': 'Your account has been activated. If the app does not open by itself, press «Refresh the request status».',
  '❌ هذه الصيغة (HEIC) لا يقرؤها متصفحك — التقط صورة البطاقة بالكاميرا مباشرة أو اختر صورة JPG': '❌ Your browser cannot read this format (HEIC) — take the photo of the card with the camera directly, or choose a JPG photo',
  'هذه الصيغة (HEIC) لا يقرؤها متصفحك — التقط صورة البطاقة بالكاميرا مباشرة أو اختر صورة JPG.': 'Your browser cannot read this format (HEIC) — take the photo of the card with the camera directly, or choose a JPG photo.'
});
/* ── Sign-up: syndicate branch required, Turnstile error code in the pending message ── */
Object.assign(window.SyI18nDict, {
  "❌ فرع النقابة إلزامي — اختر الفرع المسجَّل فيه": "❌ The syndicate branch is required — choose the branch you're registered with"
});
window.SyI18nPatterns.push(
  [/^(❌ )?(.+) \(رمز: ([\w-]+)\)$/, function (m, x, msg, code) { var D = window.SyI18nDict, t = D[msg]; return t ? (x || '') + t + ' (code: ' + code + ')' : m; }]
);

/* ── Expenses: protected «dental materials» category + supplier picked from the inventory suppliers (M201) ── */
Object.assign(window.SyI18nDict, {
  "اختيار المورّد": "Choose the supplier",
  "— بدون مورّد —": "— No supplier —",
  "✏️ مورّد آخر (اكتب الاسم)": "✏️ Another supplier (type the name)",
  "القائمة من مورّدي المخزون.": "The list comes from the inventory suppliers.",
  "سجّل مورّديك في المخزون («الطلبيات والموردون») لتختارهم من قائمة.": "Add your suppliers in Inventory («Orders and suppliers») to pick them from a list.",
  "🔒 أساسي": "🔒 Built-in",
  "تصنيف أساسي يرتبط به مورّدو المخزون — لا يمكن حذفه": "A built-in category the inventory suppliers are linked to — it can't be deleted",
  "🔒 هذا تصنيف أساسي لا يمكن حذفه — يمكنك تعديله أو تعطيله": "🔒 This is a built-in category and can't be deleted — you can edit or deactivate it",
  "طلبيات الشراء من المورّدين، وقائمة المورّدين وأرقامهم": "Purchase orders from suppliers, and the list of suppliers with their numbers",
  "تصنيف «مواد سنية» أساسي لا يُحذف؛ ومعه تختار المورّد من مورّدي المخزون المسجّلين.": "The «dental materials» category is built-in and can't be deleted; with it you pick the supplier from the suppliers registered in Inventory."
});

/* ── Runtime text: the «Production vs goal» card (dash-goal.js) ──
   Built by code at render time, so prove-i18n (static page text) never sees it; scripts/prove-i18n-render.js
   renders the card in every state through the engine and requires that no Arabic is left. Numbers reach the
   page wrapped in direction isolates (U+2066 … U+2069), hence the optional \u2066 / \u2069 around each. */
Object.assign(window.SyI18nDict, {
  'قيمة مواعيد اليوم (متوقّع)': 'Scheduled today (expected)',
  'الشهر حتى اليوم': 'Month to date',
  'من هدف اليوم': "of today's goal",
  'من هدف الشهر': "of the month's goal",
  'لا مواعيدَ مسعَّرة اليوم ولا إنتاجَ بالشهر بعد': 'No priced appointments today and no production this month yet'
});
(function () {
  var N = '\\u2066?(\\d+)\\u2069?', COUNT = '(موعد واحد|موعدان|' + N + ' (?:مواعيد|موعداً))';
  /* «موعد واحد» · «موعدان» · «3 مواعيد» · «11 موعداً» ⇒ 1 appointment · 2 appointments · n appointments */
  function appts(word, num) { var n = num != null ? +num : (word === 'موعدان' ? 2 : 1); return n + (n === 1 ? ' appointment' : ' appointments'); }
  window.SyI18nPatterns.push(
  [new RegExp('^(· )?' + COUNT + ' · من بنود الخطة$'), function (m, dot, w, n) { return (dot || '') + appts(w, n) + ' · from plan items'; }],
  [new RegExp('^(· )?' + COUNT + ' · تقديري من سعر العلاج$'), function (m, dot, w, n) { return (dot || '') + appts(w, n) + ' · estimated from the treatment price'; }],
  [new RegExp('^(· )?' + COUNT + ' \\(' + N + ' بخطة · ' + N + ' تقديري من سعر العلاج\\)$'), function (m, dot, w, n, ex, es) { return (dot || '') + appts(w, n) + ' (' + ex + ' from the plan · ' + es + ' estimated from the treatment price)'; }],
  [/^(?:· )?(✅ على الوتيرة|⚠️ دون الوتيرة) \(المتوقّع حتى اليوم \u2066?([\d.,]+) (ل\.س|\$)\u2069?\)$/, function (m, pace, amt, cur) { return (m.charAt(0) === '·' ? '· ' : '') + (pace.charAt(0) === '✅' ? '✅ On pace' : '⚠️ Behind pace') + ' (expected by today: ' + amt + ' ' + (cur === '$' ? '$' : 'SYP') + ')'; }],
  [new RegExp('^' + COUNT + ' اليوم(?: · ' + N + ' بلا تسعير)?$'), function (m, w, n, un) { return appts(w, n) + ' today' + (un != null ? ' · ' + un + ' unpriced' : ''); }],
  [/^يوم عمل \u2066?(\d+\/\d+)\u2069?$/, 'Working day $1'],
  [/^حدّد هدفاً شهرياً (ل\.س|\$) ←$/, function (m, cur) { return 'Set a monthly goal in ' + (cur === '$' ? '$' : 'SYP') + ' →'; }]
  );
})();

/* ── v716: نافذةُ «تطبيق» ورسائلُ الحفظ بالتحديد المتعدد (#110–#113) — عنوانٌ ورسالةٌ يحملان اسمَ العلاج (بياناتُ العيادة)
   فلا يطابقهما القاموس؛ هذه الأنماط تترجم الجملة وتُبقي الاسمَ كما هو إن لم يُعرف. المواضعُ («16 إطباقي، 26 جذر 1»)
   تُترجَم كلمةً كلمة ما عُرفت كلُّ كلماتها، وإلا يبقى الموضعُ كما هو. ── */
(function () {
  var D = function () { return window.SyI18nDict || {}; };
  var X = { 'تاج': 'crown', 'كامل': 'whole', 'جذر': 'root' };
  function word(w) { var d = D(); return d[w] != null ? d[w] : (X[w] != null ? X[w] : null); }
  function pos(p) {
    var ws = p.split(' '), out = [];
    for (var i = 0; i < ws.length; i++) { if (!/[\u0600-\u06FF]/.test(ws[i])) { out.push(ws[i]); continue; } var v = word(ws[i]); if (v == null) return p; out.push(v); }
    return out.join(' ');
  }
  function list(s) { return s.split('، ').map(pos).join(', '); }
  function name(s) { var d = D(); return d[s] != null ? d[s] : s; }
  function cnt(n, one, many) { return n + ' ' + (+n === 1 ? one : many); }
  /* v718: أسبابُ عدم الأهلية كما يبنيها batchAllowed/txDentitionMsg — جدولٌ مغلق؛ سببٌ مجهول ⇒ تبقى الرسالةُ كلُّها عربية (لا نصفُ ترجمة) */
  var WHY = {
    'مزروع': 'has an implant', 'فجوة جسر': 'bridge gap', 'دعامة جسر': 'bridge abutment',
    'يعوّضه جهاز متحرك': 'replaced by a removable denture', 'مقلوع': 'extracted', 'لبني مقلوع': 'extracted primary tooth',
    'قلعه مخطّط أصلاً': 'extraction already planned', 'لبني': 'primary tooth', 'من نافذة السن': 'use the tooth window',
    'سن قائم — الزراعة تُخطَّط على موقع مقلوع (سجّل القلع أولاً ولو مخططاً)': 'standing tooth — an implant is planned on an extraction site (record the extraction first, even as planned)',
    'عليه حافظ مسافة': 'has a space maintainer', 'علاجٌ للأسنان اللبنية فقط': 'treatment for primary teeth only',
    'علاجٌ للأسنان الدائمة فقط': 'treatment for permanent teeth only'
  };
  function why(r) { return WHY[r] != null ? WHY[r] : null; }
  /* السببُ يُطابَق بالنمط نفسه من الجدول — سببٌ مجهول لا يطابق أصلاً، فتمضي الرسالةُ لمسار المحرّك العادي كما قبل v717
     (إرجاعُ الأصل من دالة النمط لا يكفي: المحرّك يترجم بقايا الكلمات المعروفة فيه فيخرج نصفُ ترجمة) */
  var WHY_RE = '(' + Object.keys(WHY).map(function (k) { return k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }).join('|') + ')';
  var BAD_RE = '(\\d+ \\(' + WHY_RE + '\\)(?:، \\d+ \\(' + WHY_RE + '\\))*)';
  /* «16 (مقلوع)، 26 (دعامة جسر)» ⇒ «16 (extracted), 26 (bridge abutment)» — أو null إن جُهل سبب */
  function badList(s) {
    var parts = s.split('، '), out = [];
    for (var i = 0; i < parts.length; i++) {
      var m = parts[i].match(/^(\d+) \((.+)\)$/); if (!m) return null;
      var w = why(m[2]); if (w == null) return null; out.push(m[1] + ' (' + w + ')');
    }
    return out.join(', ');
  }
  window.SyI18nPatterns.push(
    [/^🦷 (.+?) — (\d+) (?:جلسة|جلسات) \((.+)\)$/, function (m, t, n, l) { return '🦷 ' + name(t) + ' — ' + cnt(n, 'session', 'sessions') + ' (' + list(l) + ')'; }],
    [/^📌 (.+?) — موجود مسبقاً على (\d+) (?:موضع|مواضع) · توثيق بلا تكلفة \((.+)\)$/, function (m, t, n, l) { return '📌 ' + name(t) + ' — already existing on ' + cnt(n, 'position', 'positions') + ' · documentation, no charge (' + list(l) + ')'; }],
    [/^✅ تم تسجيل (.+?) لـ(\d+) أسنان \(جلسة لكل سن\)$/, function (m, t, n) { return '✅ ' + name(t) + ' recorded for ' + cnt(n, 'tooth', 'teeth') + ' (one session per tooth)'; }],
    [/^📌 وُثّق (.+?) كموجودٍ مسبقاً على (\d+) (?:موضع|مواضع) — بلا تكلفة$/, function (m, t, n) { return '📌 ' + name(t) + ' documented as already existing on ' + cnt(n, 'position', 'positions') + ' — no charge'; }],
    [/^⚠️ توقفت الدفعة — سُجلت (\d+) من (\d+) جلسات$/, function (m, a, b) { return '⚠️ Batch stopped — ' + a + ' of ' + b + ' sessions recorded'; }],
    [/^⚠️ توقفت الدفعة — وُثّق (\d+) من (\d+) مواضع$/, function (m, a, b) { return '⚠️ Batch stopped — ' + a + ' of ' + b + ' positions documented'; }],
    /* v718: رسائلُ الخطأ لسنٍّ معيّن بالتحديد المتعدد — السببُ من جدولٍ مغلق، ونصُّ الخطأ التقني (من الخادم) يبقى كما ورد */
    [new RegExp('^⚠️ السن (\\d+) لم يعد مؤهلاً \\(' + WHY_RE + '\\) — توقفت الدفعة$'), function (m, n, r) { return '⚠️ Tooth ' + n + ' is no longer eligible (' + why(r) + ') — batch stopped'; }],
    [new RegExp('^⚠️ السن (\\d+): ' + WHY_RE + '$'), function (m, n, r) { return '⚠️ Tooth ' + n + ': ' + why(r); }],
    [new RegExp('^⚠️ أسنان غير مؤهلة لهذا العلاج: ' + BAD_RE + '$'), function (m, l) { return '⚠️ Teeth not eligible for this treatment: ' + badList(l); }],
    [/^🔩 قلعُ السن (\d+) ما زال مخطّطاً — الزرعة عليه تُضاف كعلاجٍ مخطّط — توقفت الدفعة$/, '🔩 The extraction of tooth $1 is still planned — an implant on it is added as a planned treatment — batch stopped'],
    [/^⚠️ خطأ بالسن (\d+): ([\s\S]+)$/, '⚠️ Error on tooth $1: $2'],
    [/^⚠️ خطأ حفظ السن (\d+): ([\s\S]+)$/, '⚠️ Error saving tooth $1: $2'],
    [/^⚠️ تسجيل جلسة السن (\d+) فشل: ([\s\S]+)$/, '⚠️ Recording the session for tooth $1 failed: $2'],
    [/^↩️ أُلغي تحديد السن (\d+) \((.+)\)$/, function (m, n, p) { return '↩️ Tooth ' + n + ' deselected (' + pos(p) + ')'; }]
  );
  /* v718: رسائلُ التحديد المتعدد الثابتة */
  Object.assign(window.SyI18nDict, {
    '☑️ أنهِ وضع التحديد المتعدد أولاً': '☑️ Finish multi-select first',
    '☑️ العلاج الجماعي (ربع/فك/فم) له مساره — أنهِ وضع التحديد المتعدد أولاً': '☑️ Group treatment (quadrant/arch/mouth) has its own path — finish multi-select first',
    '☑️ وضع التحديد المتعدد — اختر علاجاً ثم انقر المواضع على المخطط': '☑️ Multi-select — choose a treatment, then click positions on the chart',
    'لا شيء للتراجع عنه': 'Nothing to undo',
    '🩺 السنُّ الزائد خارج التحديد المتعدد — انقره بالوضع العادي': '🩺 Supernumerary teeth are outside multi-select — click it in normal mode',
    '👆 اختر علاجاً من شريط التحديد أولاً': '👆 Choose a treatment from the selection bar first',
    '⚠️ العلاج المختار غير موجود': '⚠️ The selected treatment no longer exists',
    '☑️ تغيّر العلاج — أُلغي التحديد السابق': '☑️ Treatment changed — previous selection cleared',
    '👆 اختر علاجاً من الشريط أولاً': '👆 Choose a treatment from the bar first',
    '👆 انقر موضعاً واحداً على الأقل من المخطط': '👆 Click at least one position on the chart',
    '✏️ أغلق المسودة أولاً': '✏️ Close the draft first',
    '🕰️ أنهِ العرض التاريخي أولاً': '🕰️ Finish the historical view first',
    '🩺 أنهِ وضع الفحص الأولي أولاً': '🩺 Finish the initial exam first',
    '🔒 حسابك غير نشط — لا يمكن تسجيل علاجات': '🔒 Your account is inactive — treatments cannot be recorded'
  });
})();

/* ── v722: removable prosthetics (pp-denture.js and its hooks in pp-dental.js / pp-modules.js) ──
   Treatment names are clinic data and stay as written; everything around them is translated.
   Areas («الفك العلوي — الأسنان 14، 15»), counts, statuses, plan options and tooth-state reasons come from
   closed tables: an unknown value does not match, so the line stays fully Arabic (never half-translated). */
(function () {
  var ARCH = { 'الفك العلوي': 'Upper jaw', 'الفك السفلي': 'Lower jaw' };
  var A1 = '(?:الفك العلوي|الفك السفلي) — (?:كامل|السن \\d+|الأسنان \\d+(?:، \\d+)*)';
  var AREA = '(' + A1 + '(?: · ' + A1 + ')*)';
  var ARCHES = '((?:الفك العلوي|الفك السفلي)(?: و(?:الفك العلوي|الفك السفلي))?)';
  var NUMS = '(\\d+(?:، \\d+)*)';
  function nums(s) { return s.replace(/،\s*/g, ', '); }
  function area1(s) {
    var m = s.match(/^(الفك العلوي|الفك السفلي) — (?:(كامل)|السن (\d+)|الأسنان (.+))$/);
    return ARCH[m[1]] + ' — ' + (m[2] ? 'complete' : (m[3] ? 'tooth ' + m[3] : 'teeth ' + nums(m[4])));
  }
  function area(s) { return s.split(' · ').map(area1).join(' · '); }
  function arches(s) { return s.split(' و').map(function (a) { return ARCH[a]; }).join(' and '); }
  var CNT = '(كامل|سن واحد|سنّان|\\d+ (?:أسنان|سناً))';
  function cnt(s) { return s === 'كامل' ? 'complete' : (s === 'سن واحد' ? '1 tooth' : (s === 'سنّان' ? '2 teeth' : s.replace(/ (?:أسنان|سناً)$/, ' teeth'))); }
  var ST = { 'مخطط': 'planned', 'من عيادة أخرى': 'from another clinic', 'من عيادتنا': 'from our clinic', 'محوّل': 'referred' };
  var ST_RE = '(مخطط|من عيادة أخرى|من عيادتنا|محوّل)';
  var OPT = { 'أ': 'A', 'ب': 'B', 'ج': 'C' };
  function opt(o) { return o ? ' [option ' + OPT[o] + ']' : ''; }
  var OPT_RE = '(?: \\[خيار ([أبج])\\])?';
  var WHY = {
    'مكانه سن لبني': 'a primary tooth is in its place',
    'مفقود': 'missing', 'مزروع': 'has an implant', 'ضمن جسر': 'part of a bridge', 'عليه حافظ مسافة': 'has a space maintainer',
    'قلعه مخطّط — أنجز القلع أولاً': 'extraction planned — complete the extraction first',
    'قلعه مخطّط — جهاز فوري (يُسجَّل مخطّطاً)': 'extraction planned — immediate denture (recorded as planned)',
    'سن قائم — سجّل قلعه أولاً': 'standing tooth — record its extraction first',
    'عليه جهاز متحرك مسجّل': 'already has a recorded denture',
    'عليه جهاز مسجّل — الجديد بديل أو تبديل': 'has a recorded denture — the new one is an alternative or a replacement',
    'زرعة مخطّطة — الجهاز فوقها أو بديل عنها': 'planned implant — the denture sits on it or replaces it',
    'زرعة — انقرها ليركب الجهاز فوقها (بلا تاج)': 'implant — click it for the denture to sit over it (no crown)',
    'زرعة — الجهاز يركب فوقها (بلا تاج)، انقرها لاستبعادها': 'implant — the denture sits over it (no crown), click it to leave it out',
    'زرعة دعامة جسر — سنٌّ قائم لا يعوّضه الجهاز': 'the implant is a bridge abutment — a standing tooth the denture does not replace',
    'زرعة عليها تاج — سنٌّ قائم لا يعوّضه الجهاز': 'the implant has a crown — a standing tooth the denture does not replace',
    'زرعة — يُضاف سنّ الجهاز فوقها (بلا تاج)': 'implant — the denture tooth is added over it (no crown)',
    'دمية جسر مخطّط — الجهاز بديل': 'planned bridge pontic — the denture is an alternative',
    'لا يقبل التعويض': 'cannot be replaced'
  };
  var esc = function (k) { return k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); };
  var WHY_RE = '(' + Object.keys(WHY).map(esc).join('|') + ')';
  var BAD_RE = '(\\d+ \\(' + WHY_RE + '\\)(?:، \\d+ \\(' + WHY_RE + '\\))*)';
  function badList(s) {
    return s.split(/، (?=\d+ \()/).map(function (p) { var m = p.match(/^(\d+) \((.+)\)$/); return m[1] + ' (' + WHY[m[2]] + ')'; }).join(', ');
  }
  function teethOn(n, list, one, many) { return n ? 'Tooth ' + n + ' ' + one : 'Teeth ' + nums(list) + ' ' + many; }
  var P = window.SyI18nPatterns, R = function (src) { return new RegExp(src); };
  var T1 = '(?:السن (\\d+)|الأسنان ' + NUMS + ')';
  function t1(one, many) { return one ? 'Tooth ' + one : 'Teeth ' + nums(many); }
  function GONE(g) { return g ? ' (its drawing was removed — no teeth left)' : ''; }

  /* tooth states: grid titles, the «why» toast and the lists inside notes */
  P.push(
    /* a reason standing alone (a tooth's title in the picker) — a pattern, not dictionary words: the dictionary's own
       «مزروع» keeps its meaning, and no other page's closed reason table is widened through the word-by-word path */
    [R('^' + WHY_RE + '$'), function (m, r) { return WHY[r].charAt(0).toUpperCase() + WHY[r].slice(1); }],
    [R('^🦷 السن (\\d+): ' + WHY_RE + '$'), function (m, n, r) { return '🦷 Tooth ' + n + ': ' + WHY[r]; }],
    [R('^⚠️ تغيّر المخطط — السن (\\d+): ' + WHY_RE + '$'), function (m, n, r) { return '⚠️ The chart changed — tooth ' + n + ': ' + WHY[r]; }],
    [/^⚠️ تغيّر المخطط — السن (\d+) قائم — أعد اختيار الأسنان$/, '⚠️ The chart changed — tooth $1 is standing — pick the teeth again'],

    /* step-2 title, banner chips, tips */
    [R('^🦷 (.+?) — ' + AREA + '( — جلسة لكل فك بالسعر المدخل)?$'), function (m, n, a, per) { return '🦷 ' + n + ' — ' + area(a) + (per ? ' — one session per jaw at the entered price' : ''); }],
    [R('^(.+?) · (الفك العلوي|الفك السفلي) · ' + CNT + '(?: · ' + ST_RE + ')?( · فوري)?' + OPT_RE + '$'), function (m, n, a, c, st, imm, o) { return n + ' · ' + ARCH[a] + ' · ' + cnt(c) + (st ? ' · ' + ST[st] : '') + (imm ? ' · immediate' : '') + opt(o); }],
    [R('^(.+?) · (الفك العلوي|الفك السفلي) · ' + CNT + ' · مخطط — (بديل|تبديل عند الإنجاز)' + OPT_RE + '$'), function (m, n, a, c, k, o) { return n + ' · ' + ARCH[a] + ' · ' + cnt(c) + ' · planned — ' + (k === 'بديل' ? 'alternative' : 'replaces on completion') + opt(o); }],
    [/^\[خيار ([أبج])\]$/, function (m, o) { return '[option ' + OPT[o] + ']'; }],
    [/^جهاز مخطّط \((بديل|تبديل عند الإنجاز)\):$/, function (m, k) { return 'Planned denture (' + (k === 'بديل' ? 'alternative' : 'replaces on completion') + '):'; }],
    [/^السن (\d+) — زراعة(?: — (مخطط|من عيادة أخرى|من عيادتنا|محوّل))? · جهاز متحرك: (.+)$/, function (m, n, st, nm) { return 'Tooth ' + n + ' — implant' + (st ? ' — ' + ST[st] : '') + ' · removable denture: ' + nm; }],
    [/^(\d+) (?:أسنان|سناً)$/, '$1 teeth'],

    /* picker notes */
    [R('^أسنان قائمة بالمخطط \\((\\d+)\\): ' + NUMS + ' — يُسأل عن تعليمها «مفقودة مسبقاً» عند المتابعة\\.$'), function (m, n, l) { return 'Standing teeth on the chart (' + n + '): ' + nums(l) + ' — you will be asked to mark them «already missing» when you continue.'; }],
    [R('^لا يقبل جهازاً كاملاً — ' + BAD_RE + '\\. سجّله جهازاً جزئياً على الأسنان المفقودة\\.$'), function (m, l) { return 'Cannot take a complete denture — ' + badList(l) + '. Record it as a partial denture on the missing teeth.'; }],
    [R('^جهاز فوق الزرعات — (?:الزرعة (\\d+)|الزرعات ' + NUMS + ') تبقى كما هي تحت الجهاز\\.$'), function (m, one, many) { return 'Implant overdenture — ' + (one ? 'implant ' + one + ' stays' : 'implants ' + nums(many) + ' stay') + ' as recorded under the denture.'; }],
    /* ج4 (28/12/2026): الجزئيُّ فوق زرعاتٍ منجزة */
    [R('^جهاز فوق الزرعات — (?:الزرعة (\\d+)|الزرعات ' + NUMS + '): سنّ الجهاز فوقها بلا تاج، وسجلّ الزرعة لا يتغيّر\\. (?:انقرها|انقر الزرعة) لاستبعادها\\.$'), function (m, one, many) { return 'Implant overdenture — ' + (one ? 'implant ' + one : 'implants ' + nums(many)) + ': the denture tooth sits over ' + (one ? 'it' : 'them') + ' with no crown, and the implant record is not changed. Click ' + (one ? 'it' : 'an implant') + ' to leave it out.'; }],
    [R('^(?:الزرعة (\\d+)|الزرعات ' + NUMS + ') — انقرها إن كان الجهاز يركب فوقها\\.$'), function (m, one, many) { return (one ? 'Implant ' + one + ' — click it' : 'Implants ' + nums(many) + ' — click them') + ' if the denture sits over ' + (one ? 'it' : 'them') + '.'; }],
    [R('^(?:السن (\\d+) عليه|الأسنان ' + NUMS + ' عليها) زرعة أو جسر مخطّط — (?:انقره ليدخل|انقرها لتدخل) بالجهاز\\.$'), function (m, one, many) { return teethOn(one, many, 'has', 'have') + ' a planned implant or bridge — click ' + (one ? 'it' : 'them') + ' to include ' + (one ? 'it' : 'them') + ' in the denture.'; }],
    [R('^(?:السن (\\d+) عليه|الأسنان ' + NUMS + ' عليها) زرعة أو جسر مخطّط — تدخل بالجهاز وخطتها تبقى\\.$'), function (m, one, many) { return teethOn(one, many, 'has', 'have') + ' a planned implant or bridge — included in the denture, and the plan stays.'; }],
    /* immediate denture (2c): a tooth whose extraction is still planned */
    [R('^(?:السن (\\d+) قلعه|الأسنان ' + NUMS + ' قلعها) مخطّط — (?:انقره ليدخل|انقرها لتدخل) بالجهاز \\(جهاز فوري: يُسجَّل مخطّطاً ويُرسم سنُّه بعد القلع\\)\\.$'), function (m, one, many) { return (one ? 'Tooth ' + one + ' has a planned extraction' : 'Teeth ' + nums(many) + ' have planned extractions') + ' — click ' + (one ? 'it' : 'them') + ' to include ' + (one ? 'it' : 'them') + ' in the denture (immediate denture: recorded as planned, and its tooth is drawn after the extraction).'; }],
    [R('^(?:السن (\\d+) قلعه|الأسنان ' + NUMS + ' قلعها) مخطّط — جهاز فوري: يُسجَّل مخطّطاً ويُرسم سنُّه بعد القلع\\.$'), function (m, one, many) { return (one ? 'Tooth ' + one + ' has a planned extraction' : 'Teeth ' + nums(many) + ' have planned extractions') + ' — immediate denture: recorded as planned, and its tooth is drawn after the extraction.'; }],
    [R('^🦷 (?:السن (\\d+) قلعه|الأسنان ' + NUMS + ' قلعها) مخطّط — الجهاز الفوري يُسجَّل «مخطّط»؛ أنجز القلع أولاً لتسجيله بحالةٍ أخرى$'), function (m, one, many) { return '🦷 ' + (one ? 'Tooth ' + one + ' has a planned extraction' : 'Teeth ' + nums(many) + ' have planned extractions') + ' — an immediate denture is recorded as «Planned»; complete the extraction first to record it with another status'; }],
    [/^🦷 قلع السن (\d+) مخطّط وعليه جهاز فوري — أزل الجهاز أولاً$/, '🦷 The extraction of tooth $1 is planned and an immediate denture sits on it — remove the denture first'],
    [R('^✅ تم إكمال العلاج( • وأُكمل الموعد المرتبط تلقائياً)?(?: • ⚠️ قلع (?:السن (\\d+)|الأسنان ' + NUMS + ') ما زال مخطّطاً — أنجزه ليظهر سنُّ الجهاز)?$'), function (m, appt, one, many) {
      return '✅ Treatment completed' + (appt ? ' • and the linked appointment was completed automatically' : '')
        + ((one || many) ? ' • ⚠️ the extraction of ' + (one ? 'tooth ' + one : 'teeth ' + nums(many)) + ' is still planned — complete it to show the denture tooth' : '');
    }],
    [R('^(?:السن (\\d+) عليه|الأسنان ' + NUMS + ' عليها) جهاز مسجّل — (?:انقره|انقرها) ليُسجَّل الجديد بديلاً عنه \\(مخطّط\\) أو تبديلاً له\\.$'), function (m, one, many) { return teethOn(one, many, 'has', 'have') + ' a recorded denture — click ' + (one ? 'it' : 'them') + ' to record the new one as its alternative (planned) or its replacement.'; }],
    [/^عليه (.+) — الجديد يُسجَّل بديلاً عنه \(مخطّط\) أو تبديلاً له\.$/, function (m, n) { return 'Has ' + n.replace(/» و«/g, '» and «') + ' — the new one is recorded as its alternative (planned) or its replacement.'; }],
    [R('^الأسنان القائمة \\((\\d+)\\) تُعلَّم مفقودة: ' + NUMS + '\\.(?: يبقى كما هو: ' + BAD_RE + '\\.)?$'), function (m, n, l, keep) { return 'Standing teeth (' + n + ') are marked missing: ' + nums(l) + '.' + (keep ? ' Left as is: ' + badList(keep) + '.' : ''); }],
    [R('^لا أسنان قائمة تُعلَّم — يبقى كما هو: ' + BAD_RE + '\\.$'), function (m, keep) { return 'No standing teeth to mark — left as is: ' + badList(keep) + '.'; }],

    [R('^قائمة بالمخطط وتُعلَّم «مفقودة مسبقاً» عند الحفظ: ' + NUMS + '\\.$'), function (m, l) { return 'Standing on the chart, marked «already missing» on save: ' + nums(l) + '.'; }],
    /* edentulism line under the chart */
    [R('^المفقود: ' + NUMS + '$'), function (m, l) { return 'Missing: ' + nums(l); }],
    [R('^زرعات: ' + NUMS + '$'), function (m, l) { return 'Implants: ' + nums(l); }],

    /* dialogs (one line per text node) */
    [/^الجهاز الجزئي يعوّض أسناناً مفقودة، وبين المحدَّد أسنان قائمة \((\d+)\):$/, 'A partial denture replaces missing teeth, and the selection includes standing teeth ($1):'],
    [/^الأسنان المحدَّدة \((\d+)\) تُعلَّم مفقودة:$/, 'The selected teeth ($1) are marked missing:'],
    [/^الجهاز الكامل يُسجَّل على فكٍّ بلا أسنان، وعلى المخطط أسنان قائمة \((\d+)\):$/, 'A complete denture is recorded on a jaw with no teeth, and the chart has standing teeth ($1):'],
    [R('^' + NUMS + '$'), function (m, l) { return nums(l); }],
    [R('^⚠️ على (?:السن (\\d+)|الأسنان ' + NUMS + ') علاجاتٌ مرسومة تُزال عن المخطط \\(جلساتُها تبقى بالسجل\\)\\.$'), function (m, one, many) { return '⚠️ ' + (one ? 'Tooth ' + one + ' has' : 'Teeth ' + nums(many) + ' have') + ' charted treatments that will be removed from the chart (their sessions stay in the ledger).'; }],
    [R('^' + ARCHES + ' — الأسنان القائمة \\((\\d+)\\) تُعلَّم مفقودة:$'), function (m, a, n) { return arches(a) + ' — standing teeth (' + n + ') are marked missing:'; }],
    [R('^إزالة «(.+)» \\(' + AREA + '\\)؟$'), function (m, n, a) { return 'Remove «' + n + '» (' + area(a) + ')?'; }],
    [R('^• «(.+)» \\(' + AREA + '\\)$'), function (m, n, a) { return '• «' + n + '» (' + area(a) + ')'; }],
    [/^يُزال رسمه ويُرسم «(.+)» مكانه\. جلسة الجهاز القديم تبقى بالسجل\.$/, 'Its drawing is removed and «$1» is drawn in its place. The old denture\'s session stays in the ledger.'],
    [/^على (?:السن (\d+) زرعة مخطّطة|الأسنان (\d+(?:، \d+)*) زرعات مخطّطة)\.$/, function (m, one, many) { return one ? 'Tooth ' + one + ' has a planned implant.' : 'Teeth ' + nums(many) + ' have planned implants.'; }],
    [/^• «يركب عليها»: «(.+)» والزرعة خطة واحدة \(جهاز فوق الزرعات\)\.$/, '• «Sits on it»: «$1» and the implant are one plan (implant overdenture).'],
    [R('^– (.+) / ' + AREA + '(?: — ([\\d/.-]+))? — ([\\d.,]+) (ل\\.س|\\$)(?: \\(مدفوع عليها ([\\d.,]+)\\))?' + OPT_RE + '$'), function (m, n, a, dt, c, cur, paid, o) { return '– ' + n + ' / ' + area(a) + (dt ? ' — ' + dt : '') + ' — ' + c + ' ' + (cur === '$' ? '$' : 'SYP') + (paid ? ' (' + paid + ' paid on it)' : '') + opt(o); }],

    /* toasts */
    [R('^✅ تم تسجيل (.+?) — ' + AREA + '( \\(جلسة لكل فك\\)| — أكمل بيانات المخبر)?( — جهاز فوري: سنُّه يُرسم بعد إنجاز القلع)?$'), function (m, n, a, tail, imm) { return '✅ ' + n + ' recorded — ' + area(a) + (tail ? (tail.indexOf('جلسة') > -1 ? ' (one session per jaw)' : ' — complete the lab details') : '') + (imm ? ' — immediate denture: its tooth is drawn once the extraction is completed' : ''); }],
    [R('^✅ سُجّل (.+) \\(' + ST_RE + '\\) — ' + AREA + '$'), function (m, n, st, a) { return '✅ ' + n + ' recorded (' + ST[st] + ') — ' + area(a); }],
    [R('^🔀 أُضيف «(.+)» بديلاً بالخطة' + OPT_RE + ' — ' + AREA + ' \\(المرسوم يبقى حتى اعتماد أحد الخيارين\\)$'), function (m, n, o, a) { return '🔀 «' + n + '» added as a plan alternative' + opt(o) + ' — ' + area(a) + ' (the drawn one stays until an option is adopted)'; }],
    [R('^🔁 أُضيف «(.+)» مخطّطاً — ' + AREA + ' \\(يأخذ مكان الجهاز الحالي على المخطط عند إنجازه\\)$'), function (m, n, a) { return '🔁 «' + n + '» added as planned — ' + area(a) + ' (it takes the current denture\'s place on the chart when completed)'; }],
    [R('^⚠️ حُفظ ' + AREA + ' فقط — ([\\s\\S]+)$'), function (m, a, why) { return '⚠️ Saved only: ' + area(a) + ' — ' + why; }],
    [/^⚠️ تعذّر حفظ الجهاز على المخطط \(([\s\S]+?)\)( — «تراجع» يعيد الأسنان)?$/, function (m, e, undo) { return '⚠️ Could not save the denture on the chart (' + e + ')' + (undo ? ' — «Undo» restores the teeth' : ''); }],
    [/^⚠️ تعذّر تعليم الأسنان مفقودة \(([\s\S]+?)\)( — «تراجع» يعيد ما تغيّر)?$/, function (m, e, undo) { return '⚠️ Could not mark the teeth missing (' + e + ')' + (undo ? ' — «Undo» restores what changed' : ''); }],
    [/^⚠️ تسجيل الجلسة فشل(?:: ([\s\S]+))?$/, function (m, e) { return '⚠️ Recording the session failed' + (e ? ': ' + e : ''); }],
    [R('^⚠️ ' + '(الفك العلوي|الفك السفلي) لا يقبل جهازاً كاملاً \\(السن (\\d+): ' + WHY_RE + '\\) — سجّله جهازاً جزئياً$'), function (m, a, n, r) { return '⚠️ ' + ARCH[a] + ' cannot take a complete denture (tooth ' + n + ': ' + WHY[r] + ') — record it as a partial denture'; }],
    [/^🦷 على الأسنان (.+) — «موجود مسبقاً» و«محوّل» لا يُسجَّلان فوق جهازٍ آخر؛ أزل القديم أولاً$/, function (m, n) { return '🦷 The teeth already have ' + n.replace(/» و«/g, '» and «') + ' — «Existing» and «Referred» cannot be recorded over another denture; remove the old one first'; }],
    [/^🦷 على الأسنان جهاز مخطّط «(.+)» — أنجزه أو أزله أولاً، أو سجّل الجديد «مخطّط» ليكون بديلاً$/, '🦷 The teeth already have a planned denture «$1» — complete or remove it first, or record the new one as «Planned» to make it an alternative'],
    [/^🦷 السن (\d+) يعوّضه جهاز متحرك — أزل الجهاز أولاً$/, '🦷 Tooth $1 is replaced by a removable denture — remove the denture first'],
    [/^🦷 السن (\d+) يعوّضه جهاز متحرك — أزل الزرعة من زرّ «إزالة الزراعة»$/, '🦷 Tooth $1 is replaced by a removable denture — remove the implant with the «Remove implant» button'],
    [/^🦷 إزالة «(.+)»$/, '🦷 Remove «$1»'],
    [R('^✓ (.+?) — ' + AREA + ' — «تراجع» يلغيه$'), function (m, n, a) { return '✓ ' + n + ' — ' + area(a) + ' — «Undo» removes it'; }],
    [R('^✓ عُلّمت مفقودة \\((\\d+)\\): ' + NUMS + ' — «تراجع» يعيدها$'), function (m, n, l) { return '✓ Marked missing (' + n + '): ' + nums(l) + ' — «Undo» restores them'; }],
    [R('^✓ ' + ARCHES + ': عُلّمت الأسنان القائمة مفقودة \\((\\d+)\\) — «تراجع» يعيدها$'), function (m, a, n) { return '✓ ' + arches(a) + ': standing teeth marked missing (' + n + ') — «Undo» restores them'; }],

    /* 27/12/2026: a bridge, an implant or an implant crown over a tooth of a partial denture */
    [R('^' + T1 + ' ضمن «(.+)»\\.$'), function (m, one, many, n) { return t1(one, many) + ' — part of «' + n + '».'; }],
    [R('^' + T1 + ' ضمن («.+» و«.+»)\\.$'), function (m, one, many, n) { return t1(one, many) + ' — part of ' + n.replace(/» و«/g, '» and «') + '.'; }],
    [R('^• الجهاز يبقى كما هو الآن، وعند إنجاز الجسر يخرج منه: ' + T1 + '\\.$'), function (m, one, many) { return '• The denture stays as it is for now; when the bridge is completed, these leave it: ' + t1(one, many).toLowerCase() + '.'; }],
    [R('^• يخرج من رسم الجهاز: ' + T1 + '\\.$'), function (m, one, many) { return '• Leaves the denture drawing: ' + t1(one, many).toLowerCase() + '.'; }],
    [R('^(🦷 )?(?:يخرج|خرج) من الجهاز المتحرك: ' + T1 + '( \\(أُزيل رسم الجهاز — لم يبقَ له أسنان\\))?$'), function (m, i, one, many, gone) { return (i || '') + 'Taken out of the denture: ' + t1(one, many).toLowerCase() + GONE(gone); }],
    [R('^✅ تمت إضافة (.+) — خرج من الجهاز المتحرك: ' + T1 + '( \\(أُزيل رسم الجهاز — لم يبقَ له أسنان\\))?$'), function (m, l, one, many, gone) { return '✅ ' + l + ' added — taken out of the denture: ' + t1(one, many).toLowerCase() + GONE(gone); }],
    [R('^⚠️ (?:تمت إضافة (.+) — )?تعذّر إخراج ' + T1 + ' من الجهاز المتحرك، أخرجه من نافذة السن$'), function (m, l, one, many) { return '⚠️ ' + (l ? l + ' added — ' : '') + 'Could not take ' + t1(one, many).toLowerCase() + ' out of the denture — do it from the tooth window'; }],
    [R('^✅ تم إكمال العلاج( • وأُكمل الموعد المرتبط تلقائياً)? • (?:🦷 خرج من الجهاز المتحرك: ' + T1 + '( \\(أُزيل رسم الجهاز — لم يبقَ له أسنان\\))?|⚠️ تعذّر إخراج ' + T1 + ' من الجهاز المتحرك، أخرجه من نافذة السن)$'), function (m, appt, o1, m1, gone, o2, m2) {
      return '✅ Treatment completed' + (appt ? ' • and the linked appointment was completed automatically' : '')
        + ((o1 || m1) ? ' • 🦷 Taken out of the denture: ' + t1(o1, m1).toLowerCase() + GONE(gone) : ' • ⚠️ Could not take ' + t1(o2, m2).toLowerCase() + ' out of the denture — do it from the tooth window');
    }],
    [/^خدمة «(.+)»$/, 'Service «$1»'], [/^➕ إضافة السن (\d+) للجهاز$/, '➕ Add tooth $1 to the denture'], [/^إضافة السن (\d+) للجهاز$/, 'Add tooth $1 to the denture'],
    [/^✓ أُضيف السن (\d+) لرسم الجهاز — بلا جلسة$/, '✓ Tooth $1 added to the denture drawing — no session'],
    [/^⚠️ تغيّر المخطط — السن (\d+) لا يقبل الإضافة للجهاز الآن$/, '⚠️ The chart changed — tooth $1 cannot be added to the denture now'],
    [/^الفك (العلوي|السفلي) — جهازان جزئيان أو أكثر\.$/, function (m, a) { return (a === 'العلوي' ? 'Upper' : 'Lower') + ' jaw — two or more partial dentures.'; }],
    [R('^🦷 إخراج ' + T1 + ' من الجهاز$'), function (m, one, many) { return '🦷 Take ' + t1(one, many).toLowerCase() + ' out of the denture'; }],
    [R('^إخراج ' + T1 + ' من الجهاز المتحرك؟$'), function (m, one, many) { return 'Take ' + t1(one, many).toLowerCase() + ' out of the denture?'; }],
    [/^🦷 السن (\d+) ضمن جهاز متحرك — سجّل الجسر من نافذة السن ليخرج من الجهاز$/, '🦷 Tooth $1 is part of a removable denture — record the bridge from the tooth window so it leaves the denture'],
    [/^🦷 مكان الجسر ضمن «(.+)» — أزل الجهاز أولاً$/, '🦷 The bridge site is part of «$1» — remove the denture first'],
    /* ج7 (29/12/2026): الثابتُ المنجز والجهاز */
    [/^🦷 زرعة السن (\d+) ضمن «(.+)» — أزل الجهاز أولاً ثم أنجز التاج$/, '🦷 The implant at tooth $1 is part of «$2» — remove the denture first, then complete the crown'],
    [/^🦷 (?:السن|الأسنان) (\d+(?:، \d+)*): عليه تاج أو جسر منجز — لا يُنجز جهاز كامل فوقه، سجّله جهازاً جزئياً$/, function (m, l) { return '🦷 Tooth ' + l.replace(/، /g, ', ') + ' has a completed crown or bridge — a complete denture cannot be completed over it, record a partial denture'; }],
    [/^🦷 لا يدخل بالجهاز: (?:السن|الأسنان) (\d+(?:، \d+)*) — عليه تاج أو جسر منجز$/, function (m, l) { return '🦷 Not part of the denture: tooth ' + l.replace(/، /g, ', ') + ' — it has a completed crown or bridge'; }],
    [/^🦷 كل أسنان هذا الجهاز عليها تاج أو جسر منجز — احذف البند المخطّط$/, '🦷 Every tooth of this denture has a completed crown or bridge — delete the planned item'],
    [/^🦷 مكان الجسر ضمن «(.+)» — أزل الجهاز أولاً ثم أنجز الجسر$/, '🦷 The bridge site is part of «$1» — remove the denture first, then complete the bridge'],
    [/^🦷 على مكان الجسر جهاز مخطّط «(.+)» — أنجزه أو أزله أولاً، أو سجّل الجسر «مخطّط» ليكون بديلاً$/, '🦷 The bridge site has a planned denture «$1» — complete or remove it first, or record the bridge as «Planned» to make it an alternative'],
    [/^السن (\d+) ضمن جهاز متحرك جزئي\.$/, 'Tooth $1 is part of a partial denture.'],
    [/^✅ تمت إضافة (.+) للسن (\d+) \((السن كاملاً|التاج كامل)\)$/, function (m, l, n, w) { return '✅ ' + (window.SyI18nDict[l] || l) + ' added to tooth ' + n + (w === 'السن كاملاً' ? ' (whole tooth)' : ' (full crown)'); }]
  );
  Object.assign(window.SyI18nDict, {
    'الجسر فوق جهاز متحرك': 'Bridge over a removable denture', 'سجّل الجسر مخطّطاً': 'Record the bridge as planned', 'سجّله بديلاً': 'Record it as an alternative',
    '• الجهاز مخطّط أيضاً: يُسجَّلان خيارين بخطة العلاج (أ/ب)، واعتماد أحدهما يحذف الآخر.': '• The denture is planned too: both are recorded as treatment-plan options (A/B), and adopting one deletes the other.',
    'الجسر يحل محل أسنان الجهاز': 'The bridge replaces denture teeth', 'سجّل الجسر وأخرجها من الجهاز': 'Record the bridge and take them out',
    '• لا يبقى للجهاز أسنان، فيُزال رسمه.': '• The denture has no teeth left, so its drawing is removed.', '• باقي أسنان الجهاز تبقى كما هي.': '• The other denture teeth stay as they are.',
    '• جلسة الجهاز تبقى بالسجل.': '• The denture session stays in the ledger.',
    'الزرعة والجهاز المتحرك': 'The implant and the denture', 'يخرج من الجهاز': 'Leaves the denture', 'يبقى فوقها': 'Stays over it',
    '• «يبقى فوقها»: الجهاز يُلبس فوق الزرعة (مؤقتاً حتى التاج، أو جهاز فوق الزرعات).': '• «Stays over it»: the denture is worn over the implant (until the crown, or as an implant overdenture).',
    '• «يخرج من الجهاز»: الزرعة بديل عن سن الجهاز، فيُزال من رسمه.': '• «Leaves the denture»: the implant replaces the denture tooth, which is removed from the drawing.',
    'التاج يحل محل سن الجهاز': 'The crown replaces a denture tooth', 'التاج الثابت يأخذ مكانه، فيخرج السن من رسم الجهاز.': 'The fixed crown takes its place, so the tooth leaves the denture drawing.',
    'سجّل التاج وأخرجه من الجهاز': 'Record the crown and take it out', 'جهاز آخر (بديل أو تبديل)': 'Another denture (alternative or replacement)',
    'يُزال من رسم الجهاز وحده — الجسر أو الزرعة والجلسات تبقى كما هي': 'Removed from the denture drawing only — the bridge or implant and the sessions stay as they are',
    'يُزال من رسم الجهاز وحده — السن يبقى مفقوداً والجلسات تبقى كما هي': 'Removed from the denture drawing only — the tooth stays missing and the sessions stay as they are',
    'يُزال من رسم الجهاز وحده — السن يبقى مفقوداً والجلسات تبقى كما هي.': 'Removed from the denture drawing only — the tooth stays missing and the sessions stay as they are.',
    /* ج6 (29/12/2026): «➕ إضافة السن للجهاز» بنافذة السن */
    'تصحيح رسم الجهاز بلا جلسة، أو خدمة «إضافة سن» بتكلفتها': 'Correct the denture drawing with no session, or record the «add a tooth» service with its cost',
    'إلى أي جهاز؟': 'Which denture?', 'تصحيح الرسم': 'Correct the drawing',
    'السن موجود بالجهاز ونقص من الرسم — بلا جلسة ولا تكلفة': 'The tooth is already on the denture but missing from the drawing — no session, no cost',
    'عمل جديد على الجهاز — جلسة بتكلفتها': 'New work on the denture — a session with its cost',
    '❌ تعذّر إضافة السن لرسم الجهاز — تحقّق من الاتصال وأعد المحاولة': '❌ Could not add the tooth to the denture drawing — check the connection and try again',
    'يُزال من رسم الجهاز وحده — الجسر أو الزرعة والجلسات تبقى كما هي.': 'Removed from the denture drawing only — the bridge or implant and the sessions stay as they are.',
    '🦷 على مكان الجسر جهاز متحرك — سجّل الجسر «مخطّط» أو «منجز»': '🦷 The bridge site has a removable denture — record the bridge as «Planned» or «Completed»'
  });
  /* removal: the shared closing toast (removalToast) and what followed the removal */
  var PARTS_T = [
    [/^حُذف العلاج المخطّط$/, 'the planned treatment was deleted'],
    [/^حُذف (\d+) علاجات مخطّطة$/, '$1 planned treatments were deleted'],
    [/^حُذف (\d+) مخطّط وتعذّر حذف الباقي$/, '$1 planned deleted, the rest could not be deleted'],
    [/^تعذّر حذف العلاج المخطّط$/, 'the planned treatment could not be deleted'],
    [/^بقيت الجلسة المنجزة بالسجل — حذفها يحتاج صلاحية المالك$/, 'the completed session stays in the ledger — deleting it needs the owner'],
    [/^حُذف العلاج المنجز من السجل$/, 'the completed treatment was deleted from the ledger'],
    [/^حُذف (\d+) علاجات منجزة من السجل$/, '$1 completed treatments were deleted from the ledger'],
    [/^حُذف (\d+) منجز وتعذّر حذف الباقي$/, '$1 completed deleted, the rest could not be deleted'],
    [/^تعذّر حذف العلاج المنجز$/, 'the completed treatment could not be deleted'],
    /* ج3 (M283): إزالةُ زرعةٍ بسببها — السببُ حُفظ بسجل الزرعة أو تعذّر */
    [/^حُفظ السبب: (لم تندمج بالعظم|التهاب حول الزرعة|كسر الزرعة أو أحد مكوّناتها|وضعية لا تصلح للتعويض|ألم أو خدر مستمر|طلب المريض|سبب آخر)$/, function (m, r) { return 'reason saved: ' + String((window.SyI18nDict && window.SyI18nDict[r]) || r).toLowerCase(); }],
    [/^تعذّر حفظ سبب الإزالة بسجل الزرعة$/, 'the removal reason could not be saved to the implant record']
  ];
  var PART_RE = '(?:' + PARTS_T.map(function (x) { return x[0].source.slice(1, -1).replace(/\((?!\?)/g, '(?:'); }).join('|') + ')';   /* no capture groups inside: the callers count theirs */
  var TAIL = '(?: — (' + PART_RE + '(?: · ' + PART_RE + ')*))?( — تحقّق من الاتصال وأعد المحاولة)?$';
  function parts(s) {
    return s.split(' · ').map(function (p) { for (var i = 0; i < PARTS_T.length; i++) if (PARTS_T[i][0].test(p)) return p.replace(PARTS_T[i][0], PARTS_T[i][1]); return p; }).join(' · ');
  }
  function tail(p, w) { return (p ? ' — ' + parts(p) : '') + (w ? ' — check the connection and try again' : ''); }
  P.push(
    [R('^(✅|⚠️) تمت إزالة حافظ المسافة' + TAIL), function (m, ic, p, w) { return ic + ' Space maintainer removed' + tail(p, w); }],
    [R('^(✅|⚠️) تمت إزالة علاج موقع القلع' + TAIL), function (m, ic, p, w) { return ic + ' Extraction-site treatment removed' + tail(p, w); }],
    /* v831: وتد الجذر — «تمت إزالة وتد فايبر عن الجذر الحنكي للسن 26»؛ قبل النمط العام أدناه (كان سيُبقي الجذرَ والسنَّ عربيَّين). اسمُ العلاج بياناتُ العيادة فيبقى كما هو */
    [R('^(✅|⚠️) تمت إزالة (.+) عن ((?:الجذر[^·—]*?|كل الجذور)) للسن (\\S+)' + TAIL), function (m, ic, n, a, t, p, w) { var D = window.SyI18nDict; return ic + ' ' + n + ' removed from ' + a.split(' + ').map(function (x) { return String(D[x] || x).replace(/^[A-Z]/, function (c) { return c.toLowerCase(); }); }).join(' + ') + ' of tooth ' + t + tail(p, w); }],
    [R('^(✅|⚠️) تمت إزالة الزراعة — السن (\\d+) (مقلوع|قلعه مخطّط)' + TAIL), function (m, ic, n, st, p, w) { return ic + ' Implant removed — tooth ' + n + (st === 'مقلوع' ? ' is extracted' : ' has a planned extraction') + tail(p, w); }],
    [R('^(✅|⚠️) تمت إعادة السن (\\d+)' + TAIL), function (m, ic, n, p, w) { return ic + ' Tooth ' + n + ' restored' + tail(p, w); }],
    [R('^(✅|⚠️) تمت إزالة الجسر( \\(مع دعامة معلّقة\\))?(?: وحذف (?:(جلسته المخطّطة)|(\\d+) من جلساته المخطّطة))?( — وتعذّر حذف الباقي| — لكن تعذّر حذف الجلسة)?( · الزرعةُ البديلة رُسمت مكانه)?(?: — (' + PART_RE + '(?: · ' + PART_RE + ')*))?$'),
      function (m, ic, orphan, one, many, fail, imp, p) {
        return ic + ' Bridge removed' + (orphan ? ' (with a dangling abutment)' : '') + (one ? ' and its planned session deleted' : (many ? ' and ' + many + ' of its planned sessions deleted' : ''))
          + (fail ? (fail.indexOf('الباقي') > -1 ? ' — but the rest could not be deleted' : ' — but the session could not be deleted') : '')
          + (imp ? ' · the alternative implant was drawn in its place' : '') + tail(p, false);
      }],
    /* M287: الفينير — «تمت إزالة فينير غير مباشر (مخبري) عن السن 11»؛ قبل النمط العام (كان سيُبقي «عن السن 11» عربياً). الاسمُ بياناتُ العيادة */
    [R('^(✅|⚠️) تمت إزالة (.+) عن السن (\\S+)' + TAIL), function (m, ic, n, t, p, w) { return ic + ' ' + n + ' removed from tooth ' + t + tail(p, w); }],
    [R('^(✅|⚠️) تمت إزالة (?!الجسر|الزراعة|حافظ المسافة|علاج موقع القلع)(.+?)' + TAIL), function (m, ic, n, p, w) { return ic + ' ' + n + ' removed' + tail(p, w); }],
    [/^إزالة الزراعة من السن (\d+)؟$/, 'Remove the implant from tooth $1?'],
    [/^هل تريد حذف العلاجات المنجزة \((\d+)\) من السجل أيضاً؟$/, 'Do you also want to delete the completed treatments ($1) from the ledger?'],
    /* the jaw chooser shared with the other per-jaw treatments */
    [/^✅ تم تسجيل (.+?) لـ (الفك العلوي|الفك السفلي)( — أكمل بيانات المخبر)?$/, function (m, n, a, lab) { return '✅ ' + n + ' recorded for the ' + ARCH[a].toLowerCase() + (lab ? ' — complete the lab details' : ''); }],
    [/^✅ تم تسجيل (.+?) للفكين \(جلسة لكل فك\)$/, '✅ $1 recorded for both jaws (one session per jaw)'],
    [/^اختر الفك — (.+)$/, 'Choose the jaw — $1'],
    /* a denture session named by its location in lists (2c: timeline title · plan card) — the name stays, the location is translated */
    /* 3b: the location alone — the tooth cell of a denture lab order (labs page · patient lab tab) — and the plain tooth
       badge beside it («سن 14»: a whole node of the word and an FDI number, so no other sentence is touched) */
    [R('^(' + A1 + ')$'), function (m, a) { return area(a); }],
    [/^سن ([1-8][1-8])$/, 'Tooth $1'],
    [R('^(.+?) — (' + A1 + ')$'), function (m, n, a) { return n + ' — ' + area(a); }],
    [R('^(.+) \\((' + A1 + ')\\)( ×\\d+)?$'), function (m, n, a, x) { return n + ' (' + area(a) + ')' + (x || ''); }],
    /* a bare name with its option — last, so the fuller lines above are tried first */
    [/^([^·—]+) \[خيار ([أبج])\]$/, function (m, n, o) { return n + ' [option ' + OPT[o] + ']'; }]
  );
  Object.assign(window.SyI18nDict, {
    /* picker */
    'اختر الفك — الجهاز الكامل يعوّض أسنان الفك من 7 إلى 7': 'Choose the jaw — a complete denture replaces the jaw\'s teeth from 7 to 7',
    'اختر الفك ثم الأسنان التي يعوّضها الجهاز — المفقود والزرعات بلا تاج محدَّدة مسبقاً، والقائم يُعلَّم مفقوداً بنقره': 'Choose the jaw, then the teeth the denture replaces — missing teeth and implants without a crown are preselected, and tapping a standing tooth marks it missing',
    'اختر الفك — أسنانه القائمة تُعلَّم «مفقودة» بكبسة واحدة (بلا جلسة ولا تكلفة)': 'Choose the jaw — its standing teeth are marked «missing» in one tap (no session, no charge)',
    'الفكان معاً': 'Both jaws', 'إلغاء الكل': 'Clear all',
    'لا أسنان مفقودة مسجّلة بهذا الفك — انقر الأسنان المفقودة فعلاً لتُعلَّم وتدخل بالجهاز.': 'No missing teeth are recorded in this jaw — tap the teeth that are in fact missing to mark them and include them in the denture.',
    'المحدَّد': 'Selected', 'لا شيء': 'none', 'سن واحد': '1 tooth', 'سنّان': '2 teeth',
    '— انقر السن لإضافته أو استبعاده. الباهتُ لا يقبل التعويض (انقره لمعرفة السبب).': '— click a tooth to add or exclude it. Faded teeth cannot be replaced (click one to see why).',
    'اختر فكاً واحداً على الأقل': 'Choose at least one jaw',
    'كلُّ أسنانه مفقودة ✓': 'All its teeth are missing ✓',
    'لا أسنان قائمة تُعلَّم — كلُّ أسنانه مفقودة ✓': 'No standing teeth to mark — all its teeth are missing ✓',
    /* dialogs */
    'أسنان قائمة بالمخطط': 'Standing teeth on the chart',
    'علّمها مفقودة وتابع': 'Mark them missing and continue', 'علّمها مفقودة': 'Mark them missing',
    'إن كانت مفقودةً فعلاً تُعلَّم «مفقودة مسبقاً» عند الحفظ (بلا جلسة ولا تكلفة).': 'If they are in fact missing, they are marked «already missing» on save (no session, no charge).',
    'وإن كانت ستُقلع فارجع وسجّل قلعها أولاً — ولو مخطّطاً (جهاز فوري).': 'If they are going to be extracted, go back and record their extraction first — even as planned (immediate denture).',
    'فوري — بعد القلع': 'Immediate — after the extraction',
    'درد كامل': 'Complete edentulism', 'درد جزئي': 'Partial edentulism', 'نوع الدرد': 'Type of edentulism',
    'درد كامل علوي': 'Upper: complete edentulism', 'درد كامل سفلي': 'Lower: complete edentulism', 'درد جزئي علوي': 'Upper: partial edentulism', 'درد جزئي سفلي': 'Lower: partial edentulism',
    'درد كامل أو جزئي — تحديد الأسنان المفقودة دفعةً واحدة': 'Complete or partial edentulism — mark the missing teeth in one go',
    'انقر الأسنان المفقودة بالفكّين — تُعلَّم «مفقودة» (بلا جلسة ولا تكلفة)': 'Tap the missing teeth in both jaws — they are marked «missing» (no session, no charge)',
    'المشطوب مفقود أصلاً، والباهت يبقى كما هو (انقره لمعرفة السبب).': 'Crossed-out teeth are already missing, and faded ones stay as they are (tap one to see why).',
    'يعيد الأسنان التي عُلّمت مفقودة كما كانت': 'Restores the teeth that were marked missing',
    'سن قائم — انقره إن كان مفقوداً فعلاً': 'Standing tooth — tap it if it is in fact missing',
    '🦷 تغيّرت الأسنان بعد هذه الخطوة — عدّلها من نافذة السن': '🦷 The teeth changed after this step — edit them from the tooth window',
    '🦷 الدرد يُسجَّل على الأسنان الدائمة — المخطط الآن «لبنية»': '🦷 Edentulism is recorded on permanent teeth — the chart is now set to «Primary»',
    'بلا جلسة ولا تكلفة. زرُّ «تراجع» بشريط الفحص يعيدها كما كانت.': 'No session, no charge. The «Undo» button on the exam bar restores them as they were.',
    'بلا جلسة ولا تكلفة. زرُّ «تراجع» تحت المخطط يعيدها كما كانت.': 'No session, no charge. The «Undo» button under the chart restores them as they were.',
    'لن يتغيّر شيء آخر — الأسنان تبقى مفقودة كما هي.': 'Nothing else changes — the teeth stay missing as they are.',
    'أُزيل الجهاز. هل تريد حذف جلسته المخطّطة من السجل أيضاً؟': 'The denture was removed. Do you also want to delete its planned session from the ledger?',
    'تبديل الجهاز': 'Replace the denture', 'بدّل الجهاز': 'Replace it', 'على الأسنان جهاز مسجّل:': 'The teeth already have a recorded denture:',
    'الجهاز والزرعة المخطّطة': 'The denture and the planned implant', 'بديل عنها': 'An alternative to it', 'يركب عليها': 'Sits on it',
    '• «بديل عنها»: يُسجَّلان خيارين بخطة العلاج (أ/ب)، واعتماد أحدهما يحذف الآخر.': '• «An alternative to it»: both are recorded as treatment-plan options (A/B), and adopting one deletes the other.',
    /* tips, buttons */
    'جهاز متحرك:': 'Removable denture:', 'من عيادة أخرى': 'From another clinic', 'من عيادتنا': 'From our clinic',
    'يزيل الجهاز عن كل أسنانه — الأسنان وقلعُها المخطّط تبقى كما هي': 'Removes the denture from all its teeth — the teeth and their planned extraction stay as they are',
    'لن يتغيّر شيء آخر — الأسنان وقلعُها المخطّط تبقى كما هي.': 'Nothing else changes — the teeth and their planned extraction stay as they are.',
    'يزيل الجهاز عن كل أسنانه — الأسنان تبقى مفقودة': 'Removes the denture from all its teeth — the teeth stay missing',
    /* toasts */
    '🩺 «مراقبة» لا تُسجَّل لجهازٍ متحرك — اختر منجز أو مخطّط أو موجود مسبقاً': '🩺 «Watch» cannot be recorded for a removable denture — choose Done, Planned or Existing',
    '🩺 اختر «موجود» من شريط الفحص لتسجيل جهازٍ قائم': '🩺 Choose «Existing» on the exam bar to record a denture already in place',
    '🦷 الجهاز المتحرك يُسجَّل من زرّه بشريط الفحص — لا بالنقر على سن': '🦷 A removable denture is recorded from its button on the exam bar — not by clicking a tooth',
    '🕰️ عرض تاريخي للقراءة فقط — أنهِ العرض للتعديل': '🕰️ Historical view is read-only — end it to edit',
    '⚠️ اختر سناً واحداً على الأقل': '⚠️ Choose at least one tooth',
    '🦷 لا أسنان قائمة تُعلَّم بالفك المختار': '🦷 No standing teeth to mark in the chosen jaw',
    '⚠️ تعذّر قراءة حالة الأسنان — لم يتغيّر شيء، أعد المحاولة': '⚠️ Could not read the teeth\'s state — nothing changed, try again',
    '⚠️ لم تُحفظ الإزالة — تحقّق من الاتصال وأعد المحاولة': '⚠️ The removal was not saved — check the connection and try again',
    '⚠️ تعذّر رسم الجهاز على المخطط — لم يُنجَز العلاج. تحقّق من الاتصال وأعد المحاولة': '⚠️ The denture could not be drawn on the chart — the treatment was not completed. Check the connection and try again',   /* v737 */
    '⚠️ لم يُحفظ الجهاز': '⚠️ The denture was not saved',
    '↩️ أُلغي تسجيل الجهاز': '↩️ The denture record was undone',
    '↩️ أُلغي تسجيل الدرد — عادت الأسنان كما كانت': '↩️ The edentulism record was undone — the teeth are back as they were',
    /* removal dialogs shared by every removal path */
    'اضغط موافق لإزالة الزراعة (السن سيعود مقلوعاً)': 'Press OK to remove the implant (the tooth goes back to extracted)',
    'اضغط إلغاء للخروج بدون تغيير': 'Press Cancel to leave without changes',
    'إزالة الجسر فقط؟ (الأسنان المقلوعة ستبقى مقلوعة)': 'Remove the bridge only? (extracted teeth stay extracted)',
    '(بعد الإزالة نسألك عن حذف العلاجات المخطّطة ثم الجلسات المنجزة من السجل)': '(after the removal we ask you about deleting the planned treatments, then the completed sessions, from the ledger)',
    '(بعد الإزالة نسألك عن حذف العلاجات المخطّطة من السجل — المنجزة تبقى في كشف الحساب)': '(after the removal we ask you about deleting the planned treatments from the ledger — completed ones stay on the statement)',
    '(بعد الإزالة نسألك إن كنت تريد حذف الجلسة المنجزة من السجل أيضاً)': '(after the removal we ask whether you also want to delete the completed session from the ledger)',
    '(لن تُحذف الجلسة المسجلة في كشف الحساب)': '(the session recorded on the statement is not deleted)',
    'العلاجات المخطّطة': 'Planned treatments', 'الجلسات المنجزة': 'Completed sessions', 'احذفها': 'Delete', 'أبقِها': 'Keep',
    'إن اخترت «أبقِها» تبقى الجلسة بالسجل بلا رسمٍ على المخطط.': 'If you choose «Keep», the session stays in the ledger with no drawing on the chart.',
    'إن اخترت «أبقِها» يبقى العلاج المنجز بالسجل بلا رسمٍ على المخطط.': 'If you choose «Keep», the completed treatment stays in the ledger with no drawing on the chart.',
    '⚠️ منها ما هو مربوط بموعد — الموعد يبقى بالتقويم بلا هذا البند.': '⚠️ Some are linked to an appointment — the appointment stays on the calendar without this item.',
    'هل تريد حذف العلاج المنجز من السجل أيضاً؟': 'Do you also want to delete the completed treatment from the ledger?',
    'هذا قرارٌ ماليّ: تُحذف القيمة من كشف الحساب والإنتاج.': 'This is a financial decision: the amount is removed from the statement and from production.',
    'هذا قرارٌ ماليّ: تُحذف القيمة من كشف الحساب والإنتاج، وما دُفع عليها لا يضيع — يُعاد توزيعه على جلسات المريض الأخرى أو يصير رصيداً مقدّماً له.': 'This is a financial decision: the amount is removed from the statement and from production, and what was paid on it is not lost — it is redistributed to the patient\'s other sessions or becomes advance credit.',
    /* the jaw chooser */
    'يمكن اختيار الفكين معاً — تُسجَّل جلسة لكل فك بالسعر المدخل.': 'You can choose both jaws — one session is recorded per jaw at the entered price.',
    'تم اقتراح الفك تلقائياً من السن الذي اخترته. يمكن اختيار الفكين معاً — تُسجَّل جلسة لكل فك بالسعر المدخل.': 'The jaw was suggested from the tooth you picked. You can choose both jaws — one session is recorded per jaw at the entered price.',
    '✓ زراعة — للتراجع عنها استخدم الوضع العادي': '✓ Implant — to undo it, use normal mode'
  });
})();

/* ── ج3-أ: مراحلُ طلب المخبر (lab-stages.js وخطّافاتُه بـlabs.html / pp-clinical.js) ──
   أسماءُ المراحل المبنيّة تُترجَم؛ اسمُ مرحلةٍ كتبه الطبيب بياناتُ عيادة يبقى كما كُتب، وكلُّ ما حوله يُترجَم. */
(function () {
  var D = window.SyI18nDict, P = window.SyI18nPatterns;
  var STAGE = {
    'طبعة نهائية': 'Final impression', 'تسجيل العضة': 'Bite registration', 'تجربة الهيكل': 'Framework try-in',
    'تجربة الأسنان': 'Teeth try-in', 'تجربة': 'Try-in', 'تسليم': 'Fit'
  };
  /* داخل الأنماط وحدها — لا كلماتِ قاموسٍ عامة: «تجربة» و«تسليم» لهما معانٍ أخرى بصفحاتٍ أخرى (خطةُ «تجربة»)،
     والشرائحُ نفسها تعرضها lab-stages.js بالإنجليزية من مفتاح المرحلة */
  function nm(s) { return STAGE[s] != null ? STAGE[s] : s; }
  P.push(
    [/^📤 للمخبر: (.+)$/, function (m, n) { return '📤 To lab: ' + nm(n); }],
    [/^📤 أُرسلت مرحلة «(.+)» للمخبر$/, function (m, n) { return '📤 Stage «' + nm(n) + '» sent to the lab'; }],
    [/^↩️ عاد الطلب إلى مرحلة «(.+)»$/, function (m, n) { return '↩️ The order is back on stage «' + nm(n) + '»'; }],
    [/^التراجع عن إرسال مرحلة «(.+)»؟$/, function (m, n) { return 'Undo sending stage «' + nm(n) + '»?'; }],
    [/^يعود الطلب إلى مرحلة «(.+)» مستلَماً كما كان\.$/, function (m, n) { return 'The order goes back to stage «' + nm(n) + '», received as it was.'; }],
    /* عنوانُ سطر المراحل: «1) اسم — أُرسلت d · استُلمت d 2) …» (الأسطرُ تُطوى مسافاتٍ بالمحرّك) */
    [/^(?:\d+\) .+?(?: — أُرسلت [\d\/]+)?(?: · استُلمت [\d\/]+)?(?: |$))+$/, function (m) {
      return m.split(/ (?=\d+\) )/).map(function (seg) {
        var x = seg.match(/^(\d+\)) (.+?)( — أُرسلت ([\d\/]+))?( · استُلمت ([\d\/]+))?$/);
        if (!x) return seg;
        return x[1] + ' ' + nm(x[2]) + (x[3] ? ' — sent ' + x[4] : '') + (x[5] ? ' · received ' + x[6] : '');
      }).join(' ');
    }]
  );
  Object.assign(D, {
    /* سطرُ المراحل */
    'عند المخبر': 'at the lab', 'جاهزة': 'ready', 'لم تُرسل': 'not sent',
    '↩️ تراجع عن المرحلة': '↩️ Undo stage', 'يعيد الطلب إلى المرحلة السابقة كما كانت': 'Puts the order back on the previous stage as it was',
    /* منتقي المراحل بنافذة الطلب */
    'مراحل العمل': 'Work stages', 'بلا مراحل — رحلة واحدة للمخبر': 'No stages — one trip to the lab',
    'جهاز جزئي معدني': 'Metal partial denture', 'جهاز جزئي أكريل': 'Acrylic partial denture', 'جهاز فوري': 'Immediate denture',
    'تاج / جسر مع تجربة': 'Crown / bridge with try-in', 'مخصّص': 'Custom',
    'مرحلة أخرى (مثلاً: تجربة ثانية)': 'Other stage, e.g. extra try-in', 'حذف المرحلة': 'Remove stage',
    'كل مرحلة = زيارة يعود لها العمل من المخبر. الكلفة تُحسب مرة واحدة بتاريخ الإرسال الأول.': 'Each stage = a visit the work comes back from the lab for. The cost is counted once, on the first send date.',
    '⚠️ العمل بمراحل يحتاج مرحلتين على الأقل — أو اختر «بلا مراحل»': '⚠️ Staged work needs at least two stages — or choose «No stages»',
    '⚠️ ثماني مراحل على الأكثر': '⚠️ Eight stages at most',
    '⚠️ لا تُحذف المراحل بعد إنجاز أولاها': '⚠️ Stages cannot be removed once the first one is done',
    /* حوارُ المرحلة التالية */
    'إرسال المرحلة التالية للمخبر': 'Send the next stage to the lab', 'المرحلة التالية': 'Next stage',
    'موعد المريض لهذه المرحلة': 'The patient\'s visit for this stage', '— بلا موعد بعد —': '— No appointment yet —',
    'موعد الاستلام من المخبر': 'Due back from the lab', 'إرسال للمخبر': 'Send to lab',
    'تبقى تكلفة الطلب محسوبة مرة واحدة بتاريخ إرساله الأول.': 'The order\'s cost stays counted once, on its first send date.',
    'موعد الاستلام لا يكون بتاريخٍ مضى.': 'The due date cannot be in the past.',
    'موعد الاستلام من المخبر لا يكون بعد موعد المريض.': 'The lab due date cannot be after the patient\'s visit.',
    /* التراجع والأخطاء */
    'تراجع عن المرحلة': 'Undo stage', 'تراجع': 'Undo',
    '⚠️ الموعد المختار لا يعود لهذا المريض': '⚠️ The chosen appointment does not belong to this patient',
    '⚠️ حالة الطلب تغيّرت — حدّث الصفحة وأعد المحاولة': '⚠️ The order has changed — refresh the page and try again',
    '⚠️ فشل إرسال المرحلة التالية — حاول مجدداً': '⚠️ Sending the next stage failed — try again',
    '⚠️ فشل التراجع — حاول مجدداً': '⚠️ Undo failed — try again',
    '📤 مرحلة مخبر': '📤 Lab stage'
  });

  /* ── M207: حالةُ الطلب من نافذته (lab-status.js) + دليلُ الألوان (lab-shade.js) ── */
  Object.assign(D, {
    'حالة الطلب': 'Order status', 'مسودة — لم تُرسل': 'Draft — not sent', 'سبب الإلغاء (اختياري)': 'Reason for cancelling (optional)',
    'الطلب الملغى يبقى بسجله ولا تُحتسب كلفته على العيادة ولا يدخل ذمة المخبر. إن كان المخبر سيحاسبك عليه فلا تُلغِه.': 'A cancelled order stays on record, its cost is not counted for the clinic and it is not owed to the lab. If the lab will charge you for it, do not cancel it.',
    'يعود الطلب كما كان قبل الإلغاء، وتعود كلفته للحساب.': 'The order goes back to how it was before cancelling, and its cost is counted again.',
    'رجوع عن خطوة: يُمسح تاريخ ما بعدها.': 'Stepping back: the dates of the later steps are cleared.',
    'يُسجَّل تاريخ اليوم للخطوات التي لم تُسجَّل.': 'Today is recorded for the steps that were not recorded.',
    '⚠️ «تم التركيب» للمرحلة الأخيرة فقط': '⚠️ «Fitted» is for the last stage only',
    '⚠️ فشل تغيير حالة الطلب — حاول مجدداً': '⚠️ Changing the order status failed — try again',
    '⚠️ الطلب صار مسودة — حالته يحددها تاريخ الإرسال': '⚠️ The order is now a draft — its status follows the send date',
    '🚫 أُلغي الطلب — لا تُحتسب كلفته': '🚫 Order cancelled — its cost is not counted',
    '🔁 حالة طلب مخبر': '🔁 Lab order status',
    'دليل الألوان': 'Shade guide', 'اختيار اللون من دليل الألوان': 'Pick the shade from the shade guide', 'بلا لون': 'No shade',
    'ألوان الشاشة تقريبية — اعتمد دليل الألوان الفعلي تحت ضوء النهار.': 'Screen colours are approximate — rely on the physical shade guide in daylight.'
  });
  /* الحالاتُ جدولٌ مغلق: حالةٌ مجهولة لا تطابق، فيبقى السطرُ عربياً كاملاً */
  var LST = ['مسودة — لم تُرسل', 'تم التسليم للمخبر', 'تم الاستلام من المخبر', 'تم الفحص', 'تم التركيب', 'إعادة', 'ملغى'].filter(function (k) { return D[k] != null; });
  P.push(
    [new RegExp('^✅ تم تحديث الحالة إلى: (' + LST.join('|') + ')$'), function (m, s) { return '✅ Status updated to: ' + D[s]; }],
    /* سطرُ الطلب الملغى وتلميحُ نافذته: التاريخُ يبقى، والسببُ نصُّ الطبيب كما كتبه */
    [/^🚫 أُلغي(?: ([\d\/]+))?(?: — (.+))?$/, function (m, d, why) { return '🚫 Cancelled' + (d ? ' ' + d : '') + (why ? ' — ' + why : ''); }],
    [/^أُلغي(?: ([\d\/]+))?(?: — (.+?))?\. لا تُحتسب كلفته على العيادة\.$/, function (m, d, why) { return 'Cancelled' + (d ? ' ' + d : '') + (why ? ' — ' + why : '') + '. Its cost is not counted for the clinic.'; }]
  );

  /* ── ج3-ب: تنبيهُ المخبر على الموعد (getApptLabBadge) — العنوانُ ثابت، وقد يلحقه اسمُ المرحلة («… — تجربة الأسنان، تسليم») ── */
  var BADGE = {
    'تنبيه: المخبر لم يصل قبل هذا الموعد (مرتبط مباشرة)': 'Warning: the lab work has not arrived before this appointment (linked directly)',
    'تنبيه: طلب مخبر لم يصل قبل الموعد': 'Warning: a lab order has not arrived before the appointment',
    'شغل المخبر جاهز للتركيب في هذا الموعد': 'Lab work is ready to fit at this appointment',
    'يوجد شغل جاهز للتركيب من المخبر': 'Lab work is ready to fit',
    'شغل المخبر جاهز لهذا الموعد': 'Lab work is ready for this appointment',
    'يوجد شغل جاهز من المخبر': 'Lab work is ready',
    'طلب مخبر مرتبط بهذا الموعد': 'Lab order linked to this appointment',
    'طلب مخبر نشط': 'Active lab order',
    /* v1181: طلبٌ مربوطٌ بالموعد لم يُسلَّم للمخبر بعد */
    'طلب المخبر المرتبط بهذا الموعد لم يُسلَّم للمخبر بعد': 'The lab order linked to this appointment has not been handed to the lab yet',
    'لم يُسلَّم للمخبر: طلب المخبر المرتبط بهذا الموعد لم يُسجَّل تسليمه، وحلّ يوم الموعد': 'Not handed to the lab: the lab order linked to this appointment was never marked as sent, and the appointment day has come',
    'أُنجز الموعد وطلب المخبر المرتبط به لم يُسجَّل تسليمه للمخبر — سجّله من صفحة المخابر': 'The appointment is done but its linked lab order was never marked as sent — record it on the Labs page',
    /* بلاغ المالك (19 تشرين الثاني): «متأخر» بقاعدة صفحة المخابر، و«الاستحقاق بعد الموعد» تنبيهٌ برتقالي */
    'متأخر: عمل المخبر المرتبط بهذا الموعد لم يصل، وفات تاريخ استحقاقه أو حلّ يوم الموعد': 'Late: the lab work linked to this appointment is not back, and its due date has passed or the appointment day has come',
    'متأخر: طلب مخبر للمريض لم يصل وفات تاريخ استحقاقه': 'Late: a lab order for this patient is not back and its due date has passed',
    'الاستحقاق بعد الموعد: تاريخ استحقاق طلب المخبر بعد يوم هذا الموعد — قد لا يصل العمل في وقته': 'Due after the appointment: the lab order is due after this appointment\'s day — the work may not be back in time'
  };
  Object.keys(BADGE).forEach(function (k) { if (D[k] == null) D[k] = BADGE[k]; });
  var BADGE_RE = Object.keys(BADGE).map(function (k) { return k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }).join('|');
  P.push([new RegExp('^((?:⚠️|🥽|⏰) )?(' + BADGE_RE + ') — (.+)$'), function (m, ic, base, names) {
    return (ic || '') + BADGE[base] + ' — ' + names.split('، ').map(nm).join(', ');
  }]);
})();

/* ── ج4-أ (M208): خدماتُ ما بعد تسليم الجهاز (pp-denture-svc.js · حقلُ الخدمة بصفحة العلاجات) ──
   اسمُ العلاج واسمُ الجهاز بياناتُ عيادة تبقى كما كُتبت؛ الموضعُ والحالةُ وأسبابُ الرفض جداولُ مغلقة — قيمةٌ مجهولة لا تطابق
   فيبقى السطرُ عربياً كاملاً. كتلةٌ مستقلة بجداولها: لا تُوسَّع جداولُ كتلة v722 ولا تتغيّر ترجمةُ نصٍّ قائم. */
(function () {
  var D = window.SyI18nDict, P = window.SyI18nPatterns;
  var ARCH = { 'الفك العلوي': 'Upper jaw', 'الفك السفلي': 'Lower jaw' };
  var A1 = '(?:الفك العلوي|الفك السفلي) — (?:كامل|السن \\d+|الأسنان \\d+(?:، \\d+)*)';
  var TP = '(السن \\d+|الأسنان \\d+(?:، \\d+)*)';
  function nums(x) { return x.replace(/،\s*/g, ', '); }
  function area1(x) {
    var m = x.match(/^(الفك العلوي|الفك السفلي) — (?:(كامل)|السن (\d+)|الأسنان (.+))$/);
    return ARCH[m[1]] + ' — ' + (m[2] ? 'complete' : (m[3] ? 'tooth ' + m[3] : 'teeth ' + nums(m[4])));
  }
  function tp(x) { var m = x.match(/^(?:السن (\d+)|الأسنان (.+))$/); return m[1] ? 'tooth ' + m[1] : 'teeth ' + nums(m[2]); }
  function cap(x) { return x.charAt(0).toUpperCase() + x.slice(1); }
  var ST = { 'مخطط': 'planned', 'من عيادة أخرى': 'from another clinic', 'من عيادتنا': 'from our clinic', 'محوّل': 'referred' };
  var esc = function (k) { return k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); };
  /* لماذا لا تُسجَّل الخدمة على الجهاز */
  var UWHY = {
    'الجهاز لم يعد على المخطط': 'the denture is no longer on the chart',
    'الجهاز ما زال مخطّطاً — أنجزه أولاً': 'the denture is still planned — complete it first',
    'الجهاز الكامل يعوّض كل أسنان الفك — إضافة السن للجهاز الجزئي': 'a complete denture replaces every tooth of the jaw — adding a tooth is for a partial denture',
    'الخدمة لم تعد بقائمة العلاجات': 'the service is no longer in the treatments list',
    'غير متاح لهذا الجهاز': 'not available for this denture',
    'لا جهاز متحرك على المخطط — سجّل الجهاز أولاً (ولو «موجود مسبقاً»)': 'no denture on the chart — record the denture first (even as «Existing»)',
    /* v745: خدمةُ الضمّة على جهازٍ كامل */
    'الجهاز الكامل بلا ضمّات — الضمّة للجهاز الجزئي': 'a complete denture has no clasps — clasps are for a partial denture'
  };
  var UWHY_RE = '(' + Object.keys(UWHY).map(esc).join('|') + ')';
  /* حالةُ السن أمام «إضافة سن» — الأسبابُ التي تمرّ من فحص الجهاز (مزروع · ضمن جسر…) تترجمها كتلةُ v722 */
  var SWHY = {
    'ضمن الجهاز': 'part of the denture', 'يعوّضه جهاز آخر': 'replaced by another denture',
    'قلعه مخطّط — يُضاف مخطّطاً': 'extraction planned — added as planned',
    'عليه زرعة أو جسر مخطّط': 'has a planned implant or bridge', 'لا يقبل الإضافة': 'cannot be added',
    /* v739 (M209): سنٌّ لا يحمل ضمّة */
    'لا يحمل ضمّة (مفقود أو مزروع أو قلعه مخطّط)': 'cannot carry a clasp (missing, implant or planned extraction)'
  };
  var SWHY_RE = '(' + Object.keys(SWHY).map(esc).join('|') + ')';
  var R = function (src) { return new RegExp(src); };

  Object.assign(D, {
    '🛠 خدمات الجهاز': '🛠 Denture services', 'خدمة جديدة': 'New service', 'سجل الخدمات': 'Service history',
    'لا خدمات مسجّلة لهذا الجهاز بعد.': 'No services recorded for this denture yet.',
    'لا خدمات جهاز بقائمة علاجاتك — أضفها من صفحة العلاجات بزر «الافتراضي»، أو أنشئ علاجاً واختر له «خدمة جهاز».':
      'No denture services in your treatments list — add them from the Treatments page with the «Defaults» button, or create a treatment and choose «Denture service» for it.',
    'خدمة جهاز': 'Denture service',
    '— الملوَّن ضمن الجهاز، والباهت لا يقبل الإضافة (انقره لمعرفة السبب).': '— coloured teeth are part of the denture; faded ones cannot be added (click one to see why).',
    'لا أسنان مفقودة بهذا الفك تُضاف للجهاز — سجّل القلع على المخطط أولاً.': 'No missing teeth in this jaw can be added to the denture — record the extraction on the chart first.',
    'خدمات الجهاز: تبطين · إصلاح · إضافة سن': 'Denture services: reline · repair · add a tooth',
    '📋 تعليمات للمريض': '📋 Patient instructions',
    'تبطين · إصلاح · إضافة سن — وسجلُّ خدمات الجهاز': 'Reline · repair · add a tooth — and the denture\'s service history',
    '🦷 الجهاز لم يعد على المخطط': '🦷 The denture is no longer on the chart',
    '🛠 خدمة الجهاز تُسجَّل «منجز» أو «مخطّط» فقط': '🛠 A denture service is recorded as «Done» or «Planned» only',
    '⚠️ خدمات الجهاز تحتاج تحديث قاعدة البيانات — حدّث الصفحة وأعد المحاولة': '⚠️ Denture services need a database update — refresh the page and try again',
    /* بوّابةُ الحساب غير النشط (نصُّ «جلسة جديدة» نفسه — كان بلا ترجمة) */
    '🔒 حسابك غير نشط — لا يمكن تسجيل جلسات جديدة': '🔒 Your account is inactive — new sessions cannot be recorded',
    /* صفحةُ العلاجات: بلاطتا «يطبَّق على» وشريحتا الفلتر وشارةُ البطاقة */
    'إضافة سن لجهاز': 'Add tooth to denture', 'تبطين · إصلاح · تعديل': 'Reline · repair · adjustment', 'للجهاز الجزئي فقط': 'Partial dentures only',
    '🦷 خدمة جهاز': '🦷 Denture service', '🦷 إضافة سن لجهاز': '🦷 Add tooth to denture',
    /* v739 (M209): الضمّات — شريحةُ الجهاز · تلميحُ السن الداعم · قسمُها بنافذة الجهاز */
    'الضمّات': 'Clasps', 'ضمّة:': 'Clasp:',
    'مقترحة تلقائياً على السن الإنسي لكل فراغ — انقر السن لإضافة ضمّة أو إلغائها.': 'Suggested automatically on the mesial tooth of each gap — click a tooth to add or remove a clasp.',
    'قائمة الطبيب — انقر السن لإضافة ضمّة أو إلغائها.': 'The dentist\'s own list — click a tooth to add or remove a clasp.',
    '↺ الاقتراح التلقائي': '↺ Automatic suggestion',
    'الضمّات وخدمات الجهاز: تبطين · إصلاح · إضافة سن': 'Clasps and denture services: reline · repair · add a tooth',
    /* v745: منتقي سنّ الضمّة — مفتاحُ الألوان · عملُ كلِّ سنٍّ محدَّد · رابطُ تعديل الرسم · زرُّ الضمّة بنافذة السن */
    'عليه ضمّة': 'Has a clasp', 'محدَّد': 'Selected', 'ضمّة جديدة:': 'New clasp:', 'إصلاح:': 'Repair:',
    'إلغاء أو إضافة ضمّة على الرسم (بلا جلسة)': 'Remove or add a clasp on the drawing (no session)',
    'خدمات الجهاز': 'Denture services',   /* v749: فاصلُ قائمة العلاجات */
    '✕ إلغاء الضمّة': '✕ Remove the clasp', '＋ ضمّة على الرسم': '＋ Clasp on the drawing',
    'يزيل ضمّة هذا السن عن رسم الجهاز — بلا جلسة': 'Removes this tooth\'s clasp from the denture drawing — no session',
    'يرسم ضمّةً للجهاز على هذا السن — بلا جلسة': 'Draws a denture clasp on this tooth — no session',
    /* v752: ضمّةٌ من قائمة الطبيب سقطت عن الرسم — تلميحُ الشريحة وزرُّ نافذة الجهاز */
    'السنُّ لم يعد يحمل ضمّة — أضف بديلةً أو أزلها من نافذة الجهاز': 'The tooth can no longer carry a clasp — add a replacement or remove it in the denture window',
    'إزالتها من القائمة': 'Remove from the list'
  });
  /* v741: سنُّ الضمّة كما يُكتب بوصف جلستها وموضعها («الفك العلوي — ضمّة على السن 13») */
  var CL = '(ضمّة على السن \\d+|ضمّات على الأسنان \\d+(?:، \\d+)*)';
  var C1 = '(الفك العلوي|الفك السفلي) — ' + CL;
  function cl(x) { var m = x.match(/^(?:ضمّة على السن (\d+)|ضمّات على الأسنان (.+))$/); return m[1] ? 'clasp on tooth ' + m[1] : 'clasps on teeth ' + nums(m[2]); }

  P.push(
    [R('^' + UWHY_RE + '$'), function (m, r) { return cap(UWHY[r]); }],
    [R('^🛠 ' + UWHY_RE + '$'), function (m, r) { return '🛠 ' + cap(UWHY[r]); }],
    [R('^⚠️ تغيّر المخطط — ' + UWHY_RE + '$'), function (m, r) { return '⚠️ The chart changed — ' + UWHY[r]; }],
    [R('^' + SWHY_RE + '$'), function (m, r) { return cap(SWHY[r]); }],
    [R('^🦷 السن (\\d+): ' + SWHY_RE + '$'), function (m, n, r) { return '🦷 Tooth ' + n + ': ' + SWHY[r]; }],
    [R('^⚠️ تغيّر المخطط — السن (\\d+): ' + SWHY_RE + '$'), function (m, n, r) { return '⚠️ The chart changed — tooth ' + n + ': ' + SWHY[r]; }],
    /* سطرُ الجهاز بنافذته وبقائمة «أيُّ جهاز؟»: الاسمُ يبقى، والموضعُ والحالةُ يُترجمان */
    [R('^(.+) — (' + A1 + ')(?: · (مخطط|من عيادة أخرى|من عيادتنا|محوّل))?$'), function (m, n, a, st) { return n + ' — ' + area1(a) + (st ? ' · ' + ST[st] : ''); }],
    [/^اختر الجهاز الذي تخصّه «(.+)»:$/, 'Choose the denture «$1» is for:'],
    [/^«(.+)»: اختر السن الذي يُضاف للجهاز — المفقود يقبل الإضافة، والزرعة يُضاف سنّ الجهاز فوقها\.$/, '«$1»: choose the tooth to add to the denture — a missing tooth can be added, and on an implant the denture tooth is added over it.'],
    /* السنُّ المضاف بسطر السجل */
    [R('^' + TP + '$'), function (m, t) { return cap(tp(t)); }],
    /* v739 (M209): أسنانُ الضمّات بشريحة الجهاز (عقدةُ نصٍّ مستقلة) ورسالةُ تعذّر الحفظ */
    [/^(ضمّة|ضمّات): (\d+(?:، \d+)*)$/, function (m, k, l) { return (k === 'ضمّة' ? 'Clasp: ' : 'Clasps: ') + nums(l); }],
    [/^❌ تعذّر حفظ الضمّات: ([\s\S]+)$/, function (m, e) { return '❌ Could not save the clasps: ' + (e === 'خطأ بالاتصال' ? 'connection error' : e); }],
    /* v741: خدمةُ الضمّة بسنّها — المنتقي · العنوان · الموضع بالقوائم · رسائلُ الحفظ */
    [/^«(.+)»: اختر السن الذي تُركَّب عليه الضمّة أو تُصلَّح\.$/, '«$1»: choose the tooth the clasp is fitted on or repaired.'],
    /* v745: لا جهازَ جزئياً بفك السن · إلغاءُ الضمّة ورسمُها من نافذة السن */
    [/^🛠 لا جهاز جزئي ب(الفك العلوي|الفك السفلي) — الضمّة للجهاز الجزئي$/, function (m, a) { return '🛠 No partial denture in the ' + ARCH[a].toLowerCase() + ' — clasps are for a partial denture'; }],
    [/^✓ أُلغيت ضمّة السن (\d+)$/, '✓ Clasp removed from tooth $1'],
    /* v752: ضمّةٌ من القائمة لم تعد على الرسم (شريحةُ الجهاز ونافذتُه) · خدمةُ ضمّة سُجّلت اليوم على السن نفسه */
    [/^⚠️ (?:ضمّة السن (\d+)|ضمّات الأسنان (\d+(?:، \d+)+)) لم تعد على الرسم( — سنُّها لم يعد يحملها\. أضف بديلةً إن لزم\.| — أسنانُها لم تعد تحملها\. أضف بدائلَ إن لزم\.)?$/, function (m, one, many, tail) {
      return '⚠️ ' + (one ? 'The clasp on tooth ' + one + ' is' : 'The clasps on teeth ' + nums(many) + ' are') + ' no longer drawn'
        + (tail ? (one ? ' — the tooth can no longer carry it' : ' — the teeth can no longer carry them') + '. Add a replacement if needed.' : '');
    }],
    [R('^⚠️ سُجّلت اليوم خدمةُ ضمّة على ' + TP + ' — تأكّد أنها ليست مكرّرة\\.$'), function (m, t) { return '⚠️ A clasp service was already recorded today on ' + tp(t) + ' — make sure this is not a duplicate.'; }],
    [/^✓ رُسمت ضمّة على السن (\d+)$/, '✓ Clasp drawn on tooth $1'],
    [R('^🛠 (.+) — (.+) \\((' + A1 + ')\\) — ' + CL + '$'), function (m, l, n, a, c) { return '🛠 ' + l + ' — ' + n + ' (' + area1(a) + ') — ' + cl(c); }],
    [R('^' + C1 + '$'), function (m, a, c) { return ARCH[a] + ' — ' + cl(c); }],
    [R('^✅ تم تسجيل (.+?) — ' + C1 + ' — أكمل بيانات المخبر$'), function (m, l, a, c) { return '✅ ' + l + ' recorded — ' + ARCH[a] + ' — ' + cl(c) + ' — complete the lab details'; }],
    [R('^✅ تم تسجيل (.+) مخطّطاً — ' + CL + '( — تُرسم عند الإنجاز)?$'), function (m, l, c, later) {   /* v749: الإنجازُ يرسمها */
      return '✅ ' + l + ' recorded as planned — ' + cl(c) + (later ? ' — drawn on completion' : '');
    }],
    [R('^✅ تم تسجيل (.+) — ' + CL + '( — أُضيفت لرسم الجهاز)?$'), function (m, l, c, drew) { return '✅ ' + l + ' recorded — ' + cl(c) + (drew ? ' — added to the denture drawing' : ''); }],
    [R('^⚠️ تم تسجيل (.+) — ' + CL + ' — تعذّر تحديث رسم الجهاز، أضفها من قسم «الضمّات»$'), function (m, l, c) {
      return '⚠️ ' + l + ' recorded — ' + cl(c) + ' — the denture drawing could not be updated; add it from the «Clasps» section';
    }],
    /* سطرُ جلستها بقائمة «إزالة الجهاز» (مرآةُ سطر كتلة v722 بموضع الضمّة) */
    [R('^– (.+) / ' + C1 + '(?: — ([\\d/.-]+))? — ([\\d.,]+) (ل\\.س|\\$)(?: \\(مدفوع عليها ([\\d.,]+)\\))?(?: \\[خيار ([أبج])\\])?$'), function (m, n, a, c, dt, v, cur, paid, o) {
      return '– ' + n + ' / ' + ARCH[a] + ' — ' + cl(c) + (dt ? ' — ' + dt : '') + ' — ' + v + ' ' + (cur === '$' ? '$' : 'SYP') + (paid ? ' (' + paid + ' paid on it)' : '') + (o ? ' [option ' + { 'أ': 'A', 'ب': 'B', 'ج': 'C' }[o] + ']' : '');
    }],
    [R('^(.+?) — ' + C1 + '$'), function (m, n, a, c) { return n + ' — ' + ARCH[a] + ' — ' + cl(c); }],
    [R('^(.+) \\(' + C1 + '\\)( ×\\d+)?$'), function (m, n, a, c, x) { return n + ' (' + ARCH[a] + ' — ' + cl(c) + ')' + (x || ''); }],
    /* عنوانُ خطوة التكلفة */
    [R('^🛠 (.+) — (.+) \\((' + A1 + ')\\)(?: — إضافة ' + TP + ')?$'), function (m, l, n, a, t) { return '🛠 ' + l + ' — ' + n + ' (' + area1(a) + ')' + (t ? ' — adding ' + tp(t) : ''); }],
    /* رسائلُ الحفظ */
    [R('^✅ تم تسجيل (.+) — أُضيف ' + TP + ' لرسم الجهاز$'), function (m, l, t) { return '✅ ' + l + ' recorded — ' + tp(t) + ' added to the denture drawing'; }],
    [R('^✅ تم تسجيل (.+) مخطّطاً — ' + TP + ' يُضاف لرسم الجهاز عند الإنجاز$'), function (m, l, t) { return '✅ ' + l + ' recorded as planned — ' + tp(t) + ' joins the denture drawing on completion'; }],
    [/^✅ تم تسجيل (.+) — (.+) \((الفك العلوي|الفك السفلي)\)$/, function (m, l, n, a) { return '✅ ' + l + ' recorded — ' + n + ' (' + ARCH[a].toLowerCase() + ')'; }],
    [R('^🦷 (?:السن (\\d+) قلعه|الأسنان (\\d+(?:، \\d+)*) قلعها) مخطّط — سجّل الإضافة «مخطّط»، أو أنجز القلع أولاً$'), function (m, one, many) {
      return '🦷 The extraction of ' + (one ? 'tooth ' + one : 'teeth ' + nums(many)) + ' is planned — record the addition as «Planned», or complete the extraction first';
    }],
    [/^⚠️ تعذّر إضافة السن لرسم الجهاز \(([\s\S]+)\) — لم تُحفظ الجلسة$/, '⚠️ Could not add the tooth to the denture drawing ($1) — the session was not saved'],
    /* نموذجُ التعليمات (v736): عدّادُ المكتبة وحالةُ «لا قوالب خاصة» — نصّان يُبنيان بعدد قوالب المكتبة وكانا بلا ترجمة */
    [/^\((\d+) قالباً\)$/, '($1 templates)'],
    [/^لا قوالب خاصة بعد\. مكتبة SyDent الجاهزة \((\d+) قالباً\) متاحة بأعلى نافذة «تعليمات جديدة» — ولتخصيص أحدها: اختره، عدّل النص، وفعّل «حفظ هذه التعليمات كقالب»\.$/,
      'No templates of your own yet. The SyDent ready-made library ($1 templates) is at the top of the «New instructions» window — to customise one: pick it, edit the text, and tick «Save these instructions as a template».'],
    /* v737: تعذّر رسمُ الجهاز وتعذّر التراجعُ عن الإنجاز معه (تلحق رسالةَ الإنجاز) */
    [R('^✅ تم إكمال العلاج( • وأُكمل الموعد المرتبط تلقائياً)? • ⚠️ تعذّر رسم الجهاز على المخطط — حدّث الصفحة وراجع المخطط$'), function (m, appt) {
      return '✅ Treatment completed' + (appt ? ' • and the linked appointment was completed automatically' : '')
        + ' • ⚠️ the denture could not be drawn on the chart — refresh the page and review the chart';
    }],
    /* ملاحظةُ إنجاز «إضافة سن» (تلحق رسالةَ الإنجاز) */
    [R('^✅ تم إكمال العلاج( • وأُكمل الموعد المرتبط تلقائياً)? • ⚠️ ' + TP + ' لم يُضف لرسم الجهاز — (السن لا يقبل الإضافة الآن|الجهاز لم يعد على المخطط)$'), function (m, appt, t, why) {
      return '✅ Treatment completed' + (appt ? ' • and the linked appointment was completed automatically' : '')
        + ' • ⚠️ ' + tp(t) + ' was not added to the denture drawing — ' + (why === 'الجهاز لم يعد على المخطط' ? 'the denture is no longer on the chart' : 'the tooth cannot be added now');
    }]
  );
})();

/* ═══ M210 — جلساتُ المتابعة (pp-followup.js · نافذتاها وصفوفُها بـpatient-profile.html) ═══
   «متابعة» وحدها بالقاموس = Continue (زرُّ المتابعة بالنوافذ)، فالزرُّ والوسمُ القصير يحملان data-en، والمرقَّم بنمط. */
(function () {
  var D = window.SyI18nDict, P = window.SyI18nPatterns;
  /* ج2-ب-2: موضعُ العلاج داخل نصٍّ مركّب — «سن N» والفكّان والأرباع؛ غيرُه (اسمُ العلاج) يبقى كما كتبته العيادة */
  /* ج2-ج: أسماءُ مراحل المخبر الجاهزة داخل جملة (مرآةُ EN بـlab-stages.js) — لا تدخل القاموس المشترك («تجربة» اسمُ باقة · «تسليم» ملتبسة) */
  var FU_LAB = { 'طبعة نهائية': 'Final impression', 'تسجيل العضة': 'Bite registration', 'تجربة الهيكل': 'Framework try-in', 'تجربة الأسنان': 'Teeth try-in', 'تجربة': 'Try-in', 'تسليم': 'Fit' };
  function fuStage(x) { return FU_LAB[x] || x; }
  function fuW(x) {
    return String(x).replace(/^مرحلة المخبر: ([^·]+?)(?= · |$)/, function (m, n) { return 'Lab stage: ' + fuStage(n); })
      .replace(/سن (\d+)/g, 'tooth $1').replace(/موقع الزرعة (\d\d)/g, 'implant site $1').replace(/الفك (العلوي|السفلي)|الربع (العلوي|السفلي) (الأيمن|الأيسر)/g, function (p) { return D[p] || p; });
  }
  Object.assign(D, {
    'جلسة متابعة': 'Follow-up session',
    'جلسة متابعة — اختر العلاج': 'Follow-up session — choose the treatment',
    '🔗 جلسة متابعة (استكمال علاج سابق — بلا تكلفة)': '🔗 Follow-up session (continues an earlier treatment — no charge)',
    'ما تمّ في هذه الجلسة': 'What was done in this session',
    'مثال: غسل أقنية وضماد دوائي': 'Example: canal irrigation and medicated dressing',
    'أي ملاحظات سريرية…': 'Any clinical notes…',
    'آخر جلسة — اكتمل العلاج': 'Last session — the treatment is complete',
    'جلسة المتابعة بلا تكلفة — حساب العلاج على جلسته الأساسية.': 'A follow-up session has no charge — the treatment is billed on its base session.',
    'جلسة المتابعة بلا تكلفة — حساب العلاج على جلسته الأساسية': 'A follow-up session has no charge — the treatment is billed on its base session',
    'حفظ جلسة المتابعة': 'Save follow-up session',
    'اختر العلاج الذي تكمله هذه الجلسة — العلاجات قيد الإنجاز أولاً.': 'Choose the treatment this session continues — treatments in progress come first.',
    'ضمن الأساسية': 'In the base session',
    'أول جلسة متابعة لهذا العلاج': 'First follow-up session for this treatment',
    'تسجيل جلسة متابعة لهذا العلاج — بلا تكلفة': 'Record a follow-up session for this treatment — no charge',
    'عرض جلسات المتابعة': 'Show the follow-up sessions', 'إخفاء جلسات المتابعة': 'Hide the follow-up sessions',
    /* M211 (ج2-أ): «يحتاج جلسات متابعة» */
    '🔁 يحتاج جلسات متابعة': '🔁 Needs follow-up sessions',
    'يحتاج جلسات متابعة': 'Needs follow-up sessions',   /* treatments.html */
    '🔁 علاجٌ متعدد الجلسات — سيُسجَّل «قيد الإنجاز».': '🔁 A multi-visit treatment — it will be recorded «In progress».',   /* «إكمال» بجدول الجلسات */
    '🔁 علاجٌ متعدد الجلسات سيُسجَّل «قيد الإنجاز».': '🔁 One multi-visit treatment will be recorded «In progress».',   /* «إكمال الموعد» */
    'علاجٌ يمتدّ على أكثر من زيارة: يُسجَّل «قيد الإنجاز»، وتُضاف زياراته اللاحقة من «＋ متابعة» بلا تكلفة.': 'A treatment that takes more than one visit: it is recorded «In progress», and its later visits are added from «＋ Follow-up» at no charge.',
    '🔁 متعدد الجلسات': '🔁 Multi-visit',
    'يُسجَّل «قيد الإنجاز»، وتُضاف زياراته اللاحقة من «＋ متابعة» بلا تكلفة': 'Recorded as «In progress»; its later visits are added from «＋ Follow-up» at no charge',
    'العلاج يحتاج جلسات متابعة — اضغط إن لم يعد يحتاجها': 'The treatment needs follow-up sessions — click if it no longer does',
    'قيد الإنجاز': 'In progress',
    'لا يحتاج متابعة': 'No follow-up needed',
    'إلغاء «قيد الإنجاز» عن هذا العلاج؟ يبقى مسجّلاً كجلسةٍ منجزة عادية، ويمكن إضافة متابعةٍ له لاحقاً.': 'Remove «In progress» from this treatment? It stays recorded as a plain completed session, and a follow-up can still be added later.',
    '✅ العلاج لا يحتاج متابعة': '✅ The treatment needs no follow-up',
    '🔁 العلاج قيد الإنجاز — سجّل زياراته اللاحقة من «＋ متابعة»': '🔁 The treatment is in progress — record its later visits from «＋ Follow-up»',
    '⚠️ حُفظت الجلسة، وتعذّر تعليمها «قيد الإنجاز» — علّمها من «＋ متابعة»': '⚠️ The session was saved, but could not be marked «In progress» — mark it from «＋ Follow-up»',
    'علاجٌ يمتدّ على زيارات (غسل أقنية، أو تحضير ثم تركيب)؟ اضغط «＋ متابعة» بجانب جلسته في تبويب الجلسات — تُسجَّل مربوطةً به وبلا تكلفة جديدة.': 'A treatment that takes several visits (canal irrigation, or preparation then fitting)? Click “＋ Follow-up” next to its session in the Sessions tab — it is recorded linked to it, with no new charge.',   /* guides.js — دليل ملف المريض */
    'العلاج قيد الإنجاز — اضغط عند اكتماله': 'The treatment is in progress — click when it is complete',
    'اكتمل العلاج — اضغط لإعادة فتحه': 'The treatment is complete — click to reopen it',
    /* شرائحُ الخطوة — الكلمةُ المفردة الملتبسة (طبعة · تجربة · تسليم · ضماد · مراجعة) لا تدخل القاموس المشترك («تجربة» اسمُ خطةٍ أيضاً):
       شريحتُها تحمل data-en من FU_STEP_EN بـpp-followup.js */
    'غسل أقنية': 'Canal irrigation', 'ضماد دوائي': 'Medicated dressing', 'تحضير أقنية': 'Canal preparation', 'حشو أقنية': 'Canal obturation',
    'ترميم نهائي': 'Final restoration', 'تعديل الإطباق': 'Occlusal adjustment', 'إلصاق نهائي': 'Final cementation',
    'طبعة نهائية': 'Final impression', 'تسجيل العضة': 'Bite registration', 'تجربة الأسنان': 'Teeth try-in', 'تعديل بعد التسليم': 'Post-fit adjustment',
    'فك القطب': 'Suture removal', 'كشف الزرعة': 'Implant uncovering', 'تركيب التاج': 'Crown placement', 'إزالة غشاء': 'Membrane removal', 'مشكّل لثة': 'Healing abutment', 'تركيب الدعامة': 'Abutment placement', 'تبديل السلك': 'Wire change', 'تفعيل الجهاز': 'Appliance activation',
    'إعادة إلصاق حاصرة': 'Bracket rebonding', 'مراجعة دورية': 'Periodic review', 'مراجعة الشفاء': 'Healing review',
    'جلسة تالية': 'Next session', 'إعادة تقييم': 'Re-evaluation', 'استكمال العلاج': 'Continuing the treatment',
    /* الرسائل */
    '⚠️ هذه الجلسة لا تقبل متابعة': '⚠️ This session cannot take a follow-up',
    '⚠️ وصف الجلسة طويل — اختصره': '⚠️ The session description is too long — shorten it',
    '⚠️ الجلسة الأساسية لم تعد متاحة — أغلق النافذة وأعد المحاولة': '⚠️ The base session is no longer available — close the window and try again',
    '⚠️ اختر التاريخ': '⚠️ Choose the date',
    '⚠️ تاريخ المتابعة قبل تاريخ الجلسة الأساسية': '⚠️ The follow-up date is before the base session date',
    '⚠️ تاريخ المتابعة في المستقبل — سجّلها يوم إجرائها': '⚠️ The follow-up date is in the future — record it on the day it is done',
    '⚠️ اكتب ما تمّ في هذه الجلسة': '⚠️ Write what was done in this session',
    '⚠️ النص طويل — اختصره': '⚠️ The text is too long — shorten it',
    '⚠️ تاريخ المتابعة غير صالح': '⚠️ The follow-up date is not valid',
    '⚠️ الجلسة الأساسية لم تعد تقبل متابعة — حدّث الصفحة': '⚠️ The base session no longer takes a follow-up — refresh the page',
    '⚠️ جلسات المتابعة تحتاج تحديث قاعدة البيانات — حدّث الصفحة وأعد المحاولة': '⚠️ Follow-up sessions need a database update — refresh the page and try again',
    '⚠️ فشل حفظ جلسة المتابعة': '⚠️ Could not save the follow-up session',
    '✅ سُجّلت جلسة المتابعة واكتمل العلاج': '✅ Follow-up session recorded and the treatment is complete',
    '✅ سُجّلت جلسة المتابعة': '✅ Follow-up session recorded',
    '⚠️ تعذّر تغيير حالة العلاج': '⚠️ Could not change the treatment status',
    '✅ اكتمل العلاج': '✅ The treatment is complete',
    '✅ أُعيد فتح العلاج': '✅ The treatment was reopened',
    '⚠️ لا علاج منجز لهذا المريض بعد — سجّل الجلسة الأساسية أولاً': '⚠️ No completed treatment for this patient yet — record the base session first',
    /* الحوارات */
    'اكتمال العلاج': 'Treatment complete', 'إعادة فتح العلاج': 'Reopen the treatment', 'اكتمل العلاج': 'Treatment complete', 'إعادة فتح': 'Reopen',
    'تأكيد اكتمال هذا العلاج؟ يمكن إعادة فتحه لاحقاً وتسجيل متابعة جديدة.': 'Confirm that this treatment is complete? It can be reopened later to record a new follow-up.',
    'إعادة هذا العلاج إلى «قيد الإنجاز»؟': 'Return this treatment to «In progress»?',
    'حذف هذه الجلسة؟': 'Delete this session?',
    /* M213 (ج2-ب): «الزيارة التالية» */
    '✅ زيارة تمّت': '✅ Visit done', '📅 الزيارة التالية': '📅 Next visit', 'الزيارة التالية': 'Next visit',
    'تاريخ الزيارة': 'Visit date', 'ما سيتم في الزيارة التالية': 'What will be done at the next visit',
    '📅 حفظ واحجز الموعد': '📅 Save and book the appointment',
    /* 15/12/2026: الزيارةُ التالية تُربط بموعدٍ محجوز */
    '🔗 حفظ واربط بالموعد': '🔗 Save and link to the appointment', '🔗 ربط بالموعد': '🔗 Link to the appointment', '📅 احجز موعداً جديداً': '📅 Book a new appointment',
    'الموعد': 'Appointment', '➕ موعد جديد': '➕ New appointment', '📅 غير مجدول': '📅 Not scheduled', 'موعد الزيارة التالية': 'Next visit appointment',
    'الزيارة التالية مخطّطة بلا موعد — اربطها بموعدٍ محجوز للمريض أو احجز لها موعداً جديداً.': 'The next visit is planned without an appointment — link it to one of the patient\'s booked appointments or book a new one.',
    'زيارةٌ مخطّطة بلا تكلفة تُربط بهذا الموعد — تصير جلسةَ متابعة حين يُكمَل.': 'A planned visit with no charge, linked to this appointment — it becomes a follow-up session when the appointment is completed.',
    '⚠️ الزيارة التالية محفوظة ولم تُربط بالموعد — اربطها من «غير محجوزة» بصفّها': '⚠️ The next visit was saved but not linked to the appointment — link it from «Not booked» on its row',
    '✅ الزيارة التالية مربوطة بالموعد': '✅ The next visit is linked to the appointment',
    '⚠️ الموعد لم يعد متاحاً للربط — اختر غيره': '⚠️ That appointment can no longer be linked — choose another',
    '⚠️ هذه الزيارة لم تعد بلا موعد — حدّث الصفحة': '⚠️ This visit is no longer without an appointment — refresh the page',
    '📅 غير محجوزة': '📅 Not booked', 'الزيارة التالية بلا موعد — اضغط لربطها بموعدٍ محجوز أو حجز موعدٍ جديد': 'The next visit has no appointment — click to link it to a booked appointment or book a new one',
    'زيارةٌ مخطّطة بلا تكلفة، مربوطةٌ بالعلاج — تصير جلسةَ متابعة حين يُكمَل موعدُها.': 'A planned visit with no charge, linked to the treatment — it becomes a follow-up session when its appointment is completed.',
    'العلاج قيد الإنجاز — زيارتُه التالية مخطّطة': 'The treatment is in progress — its next visit is planned',
    'مخطّطة': 'Planned',
    '⚠️ تاريخ الزيارة التالية في الماضي': '⚠️ The next visit date is in the past',
    '⚠️ تاريخ الزيارة التالية بعيد جداً — حتى سنتين': '⚠️ The next visit date is too far ahead — up to two years',
    '⚠️ تاريخ الزيارة التالية غير صالح': '⚠️ The next visit date is not valid',
    '⚠️ الزيارة التالية تحتاج تحديث قاعدة البيانات — حدّث الصفحة وأعد المحاولة': '⚠️ The next visit needs a database update — refresh the page and try again',
    '⚠️ فشل حفظ الزيارة التالية': '⚠️ Could not save the next visit',
    '📅 الزيارة التالية مخطّطة — احجز موعدها من «موعد جديد»': '📅 The next visit is planned — book its appointment from «New appointment»',
    '📅 الزيارة التالية مخطّطة — اختر الوقت واحفظ الموعد': '📅 The next visit is planned — choose the time and save the appointment',
    /* 21/12: سؤالُ الزيارة القادمة بعد «زيارة تمّت» (fuNextAskText) */
    '✅ حُفظت زيارة اليوم': '✅ Today\'s visit is saved',
    'تحجز موعد الزيارة القادمة الآن؟': 'Book the next visit now?',
    '📅 احجز الزيارة القادمة': '📅 Book the next visit',
    'حذف الجلسة': 'Delete the session',
    /* ج2-ب-2: زيارةٌ انتهت بلا علاجٍ مربوط ⇒ متابعةٌ لعلاجٍ قيد الإنجاز؟ (appt-followup.js) */
    'زيارة متابعة؟': 'A follow-up visit?',
    'هل كانت هذه الزيارة متابعةً له؟ تُسجَّل جلسةَ متابعة بلا تكلفة.': 'Was this visit a follow-up of it? It is recorded as a follow-up session at no charge.',
    'للمريض أكثر من علاجٍ قيد الإنجاز — هل كانت هذه الزيارة متابعةً لأحدها؟ تُسجَّل جلسةَ متابعة بلا تكلفة.': 'The patient has more than one treatment in progress — was this visit a follow-up of one of them? It is recorded as a follow-up session at no charge.',
    '🔁 سجّلها متابعة': '🔁 Record as a follow-up',
    'لا': 'No',
    'ليست متابعة': 'Not a follow-up',
    'اكتمل العلاج؟': 'Treatment complete?', 'هل اكتمل العلاج؟': 'Is the treatment complete?', 'لا، ما زال قيد الإنجاز': 'No, still in progress',   /* آخر مرحلة مخبر */
    '⚠️ تعذّر تسجيل جلسة المتابعة — سجّلها من ملف المريض («＋ متابعة»)': '⚠️ Could not record the follow-up session — record it from the patient file («＋ Follow-up»)',
    'الربع العلوي الأيمن': 'Upper right quadrant', 'الربع العلوي الأيسر': 'Upper left quadrant', 'الربع السفلي الأيسر': 'Lower left quadrant', 'الربع السفلي الأيمن': 'Lower right quadrant',
    /* ج3-ب: عدّادُ زيارات المتابعة بتقارير الأطباء (provider-reports.html) */
    'زيارات المتابعة': 'Follow-up visits', 'زيارات المتابعة:': 'Follow-up visits:',
    'ضمن علاجاتها بلا تكلفة — خارج عدد الجلسات ومتوسّطها': 'Part of their treatments at no charge — outside the session count and its average',
    'ضمن العلاج': 'Part of the treatment',
    /* ج3-ج: «علاجٌ قيد الإنجاز بلا موعد قادم» — تنبيهُ اللوحة ورقاقةُ الهدل (fu-unbooked.js) */
    'علاج قيد الإنجاز بلا موعد قادم': 'Treatment in progress, no upcoming appointment',
    'احجز الزيارة التالية': 'Book the next visit',
    'الأبعدُ عن آخر زيارةٍ بالأعلى — افتح ملفَّ كلٍّ منهم واحجز زيارته التالية': 'Longest since the last visit first — open each patient\'s file and book the next visit',
    /* (هـ) 16/12/2026: تنبيهُ اللوحة «موعد مضى بلا نتيجة» (index.html renderDashAlerts) */
    'موعد مضى بلا نتيجة': 'Past appointment with no outcome',
    'افتح الموعد وحدّد نتيجته: حضر أو عدم حضور': 'Open the appointment and set its outcome: attended or no-show',
    'اضغط لفتح التالي — كل موعد تحدّد نتيجته يختفي من هنا': 'Click to open the next one — each appointment leaves this list once its outcome is set',
    /* M273 (17/12/2026): عدمُ حضورٍ تلقائي — تنبيهُ اللوحة «غاب — رسم عدم الحضور؟» وزرُّ «بدون رسم» بمودال الموعد */
    'غاب — رسم عدم الحضور؟': 'No-show — charge the no-show fee?',
    'حُوّل تلقائياً لعدم حضور — افتح الموعد: تطبيق الرسم أو بدون رسم': 'Marked no-show automatically — open the appointment: apply the fee or no fee',
    'اضغط لفتح التالي — كل موعد تقرّر رسمه يختفي من هنا': 'Click to open the next one — each appointment leaves this list once the fee is decided',
    'بدون رسم': 'No fee',
    '✓ بدون رسم عدم حضور': '✓ No no-show fee',
    /* M241 (4/12/2026): «توقّف العلاج» · الإنهاءُ يلغي الزيارةَ المخطّطة · سؤالُ القلع */
    'حالة العلاج': 'Treatment status',
    'انتهت زياراته — يمكن إعادة فتحه لاحقاً': 'Its visits are over — it can be reopened later',
    'يبقى جلسةً منجزة عادية': 'It stays an ordinary completed session',
    '⏹ توقّف العلاج': '⏹ Treatment stopped',
    'بدأ ولم يكتمل — يُسجَّل سببه': 'Started but not completed — the reason is recorded',
    'سبب توقّف العلاج': 'Why the treatment stopped',
    'قُلع السن': 'The tooth was extracted',
    'لم يعد المريض لإكمال العلاج': 'The patient did not return to complete it',
    'تغيّرت خطة العلاج': 'The treatment plan changed',
    'سبب آخر…': 'Another reason…',
    'اكتب السبب (اختياري)…': 'Write the reason (optional)…',
    '⚠️ «توقّف العلاج» يحتاج تحديث قاعدة البيانات — حدّث الصفحة وأعد المحاولة': '⚠️ «Treatment stopped» needs a database update — refresh the page and try again',
    '⏹ سُجّل توقّف العلاج': '⏹ The treatment was recorded as stopped',
    '⚠️ تعذّر تسجيل توقّف العلاج — سجّله من ملف المريض': '⚠️ Could not record the treatment as stopped — record it from the patient file',
    'علاج قيد الإنجاز على السن المقلوع': 'Treatment in progress on the extracted tooth',
    'يبقى قيد الإنجاز': 'Keep it in progress',
    'توقّف': 'Stopped',
    'العلاج قيد الإنجاز — زيارتُه التالية مخطّطة · اضغط إن توقّف العلاج': 'The treatment is in progress — its next visit is planned · click if the treatment has stopped',
    'العلاج يحتاج جلسات متابعة — اضغط لتغيير حالته': 'The treatment needs follow-up sessions — click to change its status',
    'العلاج قيد الإنجاز — اضغط عند اكتماله أو توقّفه': 'The treatment is in progress — click when it is complete or has stopped',
    'العلاج مكتمل — أزل علامة «آخر جلسة» إن عاد قيد الإنجاز.': 'The treatment is complete — untick «Last session» if it is in progress again.',
    'العلاج متوقّف — تسجيل جلسةٍ يعيده قيد الإنجاز.': 'The treatment is stopped — recording a session returns it to in progress.',
    'هذه آخر جلسة — يكتمل بها العلاج.': 'This is the last session — it completes the treatment.',
    'هذا العلاج متوقّف.': 'This treatment is stopped.',
  });
  P.push(
    [/^متابعة — (.+)$/, function (m, x) { return 'Follow-up — ' + (D[x] || x); }],
    /* ج2-ب-2: «اسم العلاج — موضعه» داخل رسائل appt-followup.js — الاسمُ بيانات العيادة، والموضعُ يُترجم */
    [/^للمريض علاجٌ قيد الإنجاز: «(.+)»\.$/, function (m, x) { return 'The patient has a treatment in progress: «' + fuW(x) + '».'; }],
    [/^مرحلة المخبر «(.+?)» لعلاج «(.+)»\.$/, function (m, n, x) { return 'Lab stage «' + fuStage(n) + '» of the treatment «' + fuW(x) + '».'; }],   /* ج2-ج */
    [/^✅ سُجّلت جلسة متابعة لـ «(.+)»$/, function (m, x) { return '✅ Follow-up session recorded for «' + fuW(x) + '»'; }],
    [/^✅ سُجّلت جلسة متابعة لـ «(.+)» واكتمل العلاج$/, function (m, x) { return '✅ Follow-up session recorded for «' + fuW(x) + '» and the treatment is complete'; }],
    [/^هذه آخر مرحلة مخبر \(«(.+?)»\) لعلاج «(.+)»\.$/, function (m, n, x) { return 'This is the last lab stage («' + fuStage(n) + '») of the treatment «' + fuW(x) + '».'; }],
    [/^و(\d+) غيرهم بعلاجٍ قيد الإنجاز بلا موعد قادم$/, '$1 more with a treatment in progress and no upcoming appointment'],   /* ج3-ج */
    [/^و(\d+) غيرهم غابوا بانتظار قرار الرسم$/, function (m, n) { return n + ' more no-show' + (+n === 1 ? '' : 's') + ' awaiting a fee decision'; }],   /* M273 */
    [/^و(\d+) غيرها أقدم بلا نتيجة$/, function (m, n) { return n + ' older appointment' + (+n === 1 ? '' : 's') + ' with no outcome'; }],   /* (هـ) 16/12 */
    [/^علاجٌ قيد الإنجاز بلا موعدٍ بعد هذه الزيارة: (.+) — احجز زيارته التالية قبل أن يغادر$/, function (m, x) { return 'A treatment in progress with no appointment after this visit: ' + fuW(x) + ' — book its next visit before the patient leaves'; }],   /* ج3-ج: رقاقةُ الهدل */
    [/^(?:(.+?) · )?منذ (\d{2}\/\d{2}\/\d{4})$/, function (m, w, d) { return (w ? fuW(w) + ' · ' : '') + 'since ' + d; }],
    [/^مرحلة المخبر: (.+)$/, function (m, x) { return fuW(m); }],   /* ج2-ج: سطرُ الخيار بلا تاريخ */   /* M213: اسمُ صفّ المتابعة بنافذة الموعد وصفحة المواعيد */
    [/^متابعة (\d+)$/, 'Follow-up $1'],
    [/^المتابعات \((\d+)\)$/, 'Follow-ups ($1)'],
    [/^🔁 (\d+) علاجات متعددة الجلسات ستُسجَّل «قيد الإنجاز»\.$/, '🔁 $1 multi-visit treatments will be recorded «In progress».'],   /* «إكمال الموعد» */
    [/^قيد الإنجاز · (\d+)$/, 'In progress · $1'],
    [/^اكتمل · (\d+)$/, 'Complete · $1'],
    /* تلميحُ وسم المتابعة: اسمُ العلاج يبقى، وموضعُه (سن · سن زائد) يُترجم — الفكّ والربع كلماتُ قاموس يلتقطها المحرّك */
    [/^جلسة متابعة لـ (.+)$/, function (m, x) { return 'Follow-up session for ' + x.replace(/سن زائد لـ (\d+)/, 'supernumerary of $1').replace(/سن (\d+)/, 'tooth $1'); }],
    [/^جلسات المتابعة المرتبطة بها \((\d+)\) تُحذف معها$/, 'Its follow-up sessions ($1) are deleted with it'],
    /* M241 */
    [/^توقّف العلاج(?: — السبب: (.+?))? — اضغط لإعادة فتحه$/, function (m, r) { return 'Treatment stopped' + (r ? ' — reason: ' + (D[r] || r) : '') + ' — click to reopen'; }],
    [/^هذا العلاج متوقّف \(السبب: (.+)\)\.$/, function (m, r) { return 'This treatment is stopped (reason: ' + (D[r] || r) + ').'; }],
    [/^العلاج: «(.+)»$/, function (m, x) { return 'Treatment: «' + fuW(x) + '»'; }],
    [/^زيارته المخطّطة \((\d{1,2}\/\d{1,2}\/\d{4})\) تُلغى، وموعدها يبقى في المواعيد\.$/, 'Its planned visit ($1) is cancelled; its appointment stays on the schedule.'],
    [/^زياراته المخطّطة \((\d+)\) تُلغى، ومواعيدها تبقى في المواعيد\.$/, 'Its planned visits ($1) are cancelled; their appointments stay on the schedule.'],
    [/^للسن المقلوع علاجٌ قيد الإنجاز: «(.+)»\.$/, function (m, x) { return 'The extracted tooth has a treatment in progress: «' + fuW(x) + '».'; }],
    [/^هل يُسجَّل «توقّف العلاج» بسبب «(.+)»؟$/, function (m, r) { return 'Record «Treatment stopped» with the reason «' + (D[r] || r) + '»?'; }],
    /* مراجعة 4/12: تنبيهُ اللوحة — كم مضى على آخر زيارةٍ للعلاج */
    [/^(?:(.+?) · )?آخر زيارة (اليوم|أمس|منذ يومين|منذ (\d+) (?:أيام|يوماً))$/, function (m, w, a, n) {
      return (w ? fuW(w) + ' · ' : '') + 'last visit ' + (a === 'اليوم' ? 'today' : a === 'أمس' ? 'yesterday' : a === 'منذ يومين' ? '2 days ago' : n + ' days ago');
    }]
  );
})();
/* ═══ مراجعة صفحة العلاجات (18/11/2026) — حمايةُ العلاج المستعمَل · مدّةُ المخبر بالعدد والمعدود · نوعُ الأسنان للمتحرك ═══ */
(function () {
  var D = window.SyI18nDict, P = window.SyI18nPatterns;
  Object.assign(D, {
    '🔒 جارٍ التحقق من استعمال العلاج…': '🔒 Checking whether the treatment is in use…',
    '🔒 «يطبَّق على» ثابت — العلاج مستعمَل بسجلات المرضى، وتغييرُه يغيّر رسمها. لنطاقٍ آخر: «نسخ» ثم عدّل النسخة.': '🔒 «Applies to» is fixed — the treatment is used in patient records, and changing it would change how they are drawn. For another scope: «Copy», then edit the copy.',
    '🔒 تعذّر التحقق من استعمال العلاج — «يطبَّق على» يبقى ثابتاً. أعد فتح النموذج للمحاولة.': '🔒 Could not check whether the treatment is in use — «Applies to» stays fixed. Reopen the form to try again.',
    'لا يمكن حذف علاجٍ مستعمَل': 'A treatment in use cannot be deleted',
    'تعطيله': 'Deactivate it',
    'استعادة': 'Restore',
    '⚠️ تعذّر التحقق من استعمال العلاج — لم يُحذف. حاول مجدداً': '⚠️ Could not check whether the treatment is in use — it was not deleted. Try again',
    '⚠️ اكتب السعر (0 إذا كان العلاج بلا سعر)': '⚠️ Enter the price (0 if the treatment has no price)',
    '🦷 «نوع الأسنان: دائمة فقط» تلقائياً حسب التصنيف — يمكنك تغييره': '🦷 «Teeth: permanent only» set from the category — you can change it',
    'يومان': '2 days',
    /* 18/11: لوحةُ الفلاتر على الموبايل · الترتيبُ باللمس */
    'فلترة': 'Filter',
    '⏳ جارٍ حفظ الترتيب السابق — أعد المحاولة بعد لحظة': '⏳ Saving the previous order — try again in a moment',
    'إظهار الفلاتر': 'Show filters',
    '↕️ للترتيب: اضغط مطوّلاً على البطاقة ثم اسحبها': '↕️ To reorder: press and hold a card, then drag it'
  });
  P.push(
    [/^🥽 مخبر · (\d+) (?:أيام|يوماً)$/, '🥽 Lab · $1 days'],
    [/^🥽 مخبر · يوم واحد$/, '🥽 Lab · 1 day'],
    [/^🥽 مخبر · يومان$/, '🥽 Lab · 2 days'],
    [/^فلاتر فعّالة: (\d+)$/, 'Active filters: $1']
  );
})();

/* ═══ تقارير الأطباء — النصُّ المبنيّ وقت التشغيل (provider-reports.html · rpt-treat · rpt-newpt · rpt-att · rpt-ret · rpt-sum · mat-cost · ref-pick)
   البطاقات · التفاصيل · كشف الحساب · نافذة الدفعة · التبويبات. الكشوفُ المطبوعة وملفاتُ Excel ونصُّ الواتساب تبقى عربية (بالتصميم).
   مفتاحٌ موجودٌ مسبقاً لا يُستبدل (لا يتغيّر معنى كلمةٍ مشتركة بصفحةٍ أخرى). الأرقامُ والأسماءُ (بيانات) تمرّ كما هي. ═══ */
(function () {
  var D = window.SyI18nDict, P = window.SyI18nPatterns;
  function add(o) { Object.keys(o).forEach(function (k) { if (D[k] == null) D[k] = o[k]; }); }
  function tr(x) { x = String(x == null ? '' : x).trim(); return D[x] != null ? D[x] : x; }
  /* «مبلغ ل.س · مبلغ $» وغيرها داخل جملة */
  function money(x) { return String(x).replace(/ل\.س/g, 'SYP'); }
  function fwd(x) { return String(x).replace(/←/g, '→'); }
  function cnt(n, one, many) { n = +n; return n + ' ' + (n === 1 ? one : many); }
  /* صيغُ العدّ العربية (مفرد · مثنى · جمع · تمييز) ⇒ إنجليزي */
  function word(x, one, many, forms) {
    x = String(x).trim();
    if (x === forms[0]) return 'none';
    if (x === forms[1]) return '1 ' + one;
    if (x === forms[2]) return '2 ' + many;
    var m = x.match(/^(\d+) /); return m ? cnt(m[1], one, many) : x;
  }
  var PT = '(?:لا أحد|مريض واحد|مريضان|\\d+ مرضى|\\d+ مريضاً)', SESS = '(?:جلسة واحدة|جلستان|\\d+ جلسات|\\d+ جلسة)', APPT = '(?:لا مواعيد|موعد واحد|موعدان|\\d+ مواعيد|\\d+ موعداً)';
  function pt(x) { return word(x, 'patient', 'patients', ['لا أحد', 'مريض واحد', 'مريضان']); }
  function sess(x) { return word(x, 'session', 'sessions', ['', 'جلسة واحدة', 'جلستان']); }
  function appt(x) { return word(x, 'appointment', 'appointments', ['لا مواعيد', 'موعد واحد', 'موعدان']); }
  var BASIS = { 'الإنتاج': 'Production', 'الصافي': 'Net', 'الصافي بعد المخبر': 'Net after lab', 'التحصيل': 'Collections', 'التحصيل بعد المخبر': 'Collections after lab' };
  var STATE = { 'لا حركات قبل الفترة': 'No movements before the period', 'مستحق للطبيب': 'Owed to the doctor', 'مقدَّم لصالح العيادة': 'Advance in the clinic\'s favour',
    'مسدَّد — لا مستحق': 'Settled — nothing owed', 'رصيد مقدَّم لصالح العيادة': 'Advance balance in the clinic\'s favour', 'غير متاح': 'unavailable' };
  function rate(x) {
    x = String(x).trim();
    if (x === '100% (افتراضي)') return '100% (default)';
    if (x === '— لم تُحدد —') return '— not set —';
    var m = x.match(/^(.+) \(متغيّرة بالفترة\)$/); return m ? fwd(m[1]) + ' (varies in the period)' : x;
  }
  add(STATE);
  add({
    /* تحميلٌ وأخطاء */
    'يجب تشغيل تحديث قاعدة البيانات أولاً': 'The database update must be run first',
    'شغّل SQL الخاص بالأطباء المتعددين في Supabase أولاً.': 'Run the multi-doctor SQL in Supabase first.',
    '⚠️ فشل تحميل الأطباء': '⚠️ Could not load the doctors',
    'كل الأطباء': 'All doctors', 'كل الأطباء النشطين': 'All active doctors',
    '⚠️ تعذّر تحميل الجلسات — الأرقام غير متاحة الآن': '⚠️ Could not load the sessions — the figures are unavailable for now',
    '⚠️ تعذّر تحميل المدفوعات — أرقام التحصيل قد تكون ناقصة': '⚠️ Could not load the payments — collection figures may be incomplete',
    '⚠️ تعذّر تحميل توزيعات الدفعات — التحصيل يُقدَّر من الدفعات الخام (المقدّمات ضمنه)': '⚠️ Could not load the payment splits — collections are estimated from raw payments (advances included)',
    '⚠️ تعذّر تحميل طلبات المخابر — أرقام المخبر قد تكون ناقصة': '⚠️ Could not load the lab orders — lab figures may be incomplete',
    '⚠️ تعذّر تحميل دفعات الأطباء — الأرصدة قد تكون ناقصة': '⚠️ Could not load the doctor payouts — balances may be incomplete',
    '⚠️ تعذّر حساب الرصيد السابق — تُعرض أرقام الفترة وحدها': '⚠️ Could not work out the earlier balance — showing the period figures only',
    'تعذّر تحميل التقرير — حدّث الصفحة': 'Could not load the report — refresh the page',
    'حدّث الصفحة.': 'Refresh the page.',
    /* ملخّصُ العيادة */
    'حساب الدولار ($)': 'US dollar account ($)', 'حساب الليرة السورية (ل.س)': 'Syrian pound account (SYP)',
    '— لا سابق للمقارنة': '— nothing earlier to compare', 'مقابل الفترة السابقة': 'vs the previous period',
    'في الفترة المحددة': 'In the selected period', 'إجمالي الإنتاج': 'Total production', 'قيمة كل ما سُجّل': 'Value of everything recorded',
    'إجمالي المخبر': 'Total lab', 'من طلبات lab_orders': 'From lab orders', 'إجمالي التحصيل': 'Total collections', 'المدفوعات في الفترة': 'Payments in the period',
    'مستحق الأطباء': 'Due to doctors', 'حسب الأساس المُختار': 'By the chosen basis',
    /* التحصيل بعد المخبر */
    'خصم المخبر من المقبوض': 'Lab deducted from what was collected',
    'المقبوض عن كل جلسة يسدّ مخبرَها أولاً · وغيرُ المربوط بجلسة بتاريخ إرساله': 'Money collected for each session covers its lab first · unlinked lab work on its sent date',
    'تعذّر ربط المخابر بجلساتها — خُصم كلُّ مخبرٍ بتاريخ إرساله': 'Could not link lab work to its sessions — each lab cost was taken off on its sent date',
    '⚠️ تعذّر ربط المخابر بجلساتها — خُصم كلُّ مخبرٍ بتاريخ إرساله': '⚠️ Could not link lab work to its sessions — each lab cost was taken off on its sent date',
    'أضف أطباء العيادة من صفحة "أطباء العيادة" أولاً.': 'Add the clinic\'s doctors from the «Clinic doctors» page first.',
    /* بطاقةُ الطبيب */
    'المدفوع للطبيب بالفترة': 'Paid to the doctor in the period', 'بتاريخ التسديد — حصّة الإنتاج من الدفعات': 'By payment date — the production share of the payouts',
    '💼 راتب ثابت': '💼 Fixed salary', '💼 راتب ثابت (إضافةً للنسبة)': '💼 Fixed salary (on top of the share)',
    'لا يدخل بالرصيد أدناه': 'Not in the balance below', '— يُحسب ويُسجَّل من صفحة الرواتب': '— calculated and recorded on the Payroll page',
    'لم يُحدَّد': 'Not set', 'التعويض': 'Compensation', 'بدون': 'None', 'معطل': 'Inactive',
    'بلا حساب تلقائي — يُدخَل يدوياً من صفحة الرواتب ولا يُخصم من الحصّة': 'No automatic calculation — entered by hand on the Payroll page, not deducted from the share',
    'متوسط قيمة الجلسة': 'Average session value', 'تكلفة المخبر': 'Lab cost', 'الصافي بعد المخبر': 'Net after lab', 'الصافي': 'Net',
    'التحصيل النقدي بالفترة': 'Cash collected in the period', 'ما قُبض بالفترة لجلساته المكتملة — بأي تاريخ': 'Collected in the period for his completed sessions — whatever their date',
    'مستحق الفترة': 'Due for the period', '💵 مستحق الطبيب': '💵 Due to the doctor',
    '📋 التفاصيل': '📋 Details', '🖨️ طباعة كشف': '🖨️ Print statement', '📒 كشف حساب': '📒 Account statement',
    'بنود بدون طبيب محدد': 'Items without a doctor', 'جلسات/مخابر قديمة أو أُدخلت قبل تحديد الطبيب': 'Older sessions/labs, or entered before a doctor was set',
    '💡 افتح كل بند منها وحدّد له طبيباً من بطاقة المريض أو من صفحة المخابر': '💡 Open each item and set its doctor from the patient card or the Labs page',
    'علوي يمين': 'Upper right', 'علوي يسار': 'Upper left', 'سفلي يسار': 'Lower left', 'سفلي يمين': 'Lower right',
    /* التفاصيل */
    'لا توجد جلسات في هذه الفترة': 'No sessions in this period', 'مخططة': 'Planned', 'السعر': 'Price', 'نصيب الطبيب': 'Doctor\'s share',
    '💡 على أساس "التحصيل": لا يمكن تقسيم المدفوعات على جلسات فردية لأنها تُسجّل على مستوى المريض. النصيب من التحصيل يُحسب فقط على مستوى الإجمالي.':
      '💡 On a «Collections» basis payments can\'t be split per session, because they are recorded per patient. The share of collections is worked out on the total only.',
    /* كشفُ الحساب */
    '⚠️ الرصيد السابق غير متاح — الكشف يبدأ من صفر.': '⚠️ The earlier balance is unavailable — the statement starts from zero.',
    '— يزيد مستحقَّ الطبيب (حصّته من علاج)': '— raises what the doctor is owed (his share of a treatment)',
    '— ينقصه (خصمُ مخبر · دفعةٌ استلمها)': '— lowers it (a lab deduction · a payout he received)',
    '— المتبقّي للطبيب بعد كل حركة (تراكميّ)': '— what is left for the doctor after each movement (running)',
    'البيان': 'Description', 'الحركة': 'Movement', '+ له / − عليه': '+ to him / − from him', 'الرصيد بعدها': 'Balance after', 'المتبقّي للطبيب': 'Left for the doctor',
    'المدفوع بالفترة': 'Paid in the period', 'دفعات بلا توزيع (تخصيص نسبي)': 'Payments without a split (proportional share)',
    'تسوية': 'Adjustment', 'تسوية — الصافي السالب يُقصّ عند الصفر': 'Adjustment — a negative net is cut at zero', 'ليتطابق مع مستحق الفترة': 'to match the due for the period',
    'دفعة للطبيب': 'Payout to the doctor', 'حصّة الإنتاج من دفعة للطبيب': 'Production share of a payout to the doctor',
    /* نافذةُ الدفعة */
    'هذا الإجراء متاح للمالك فقط': 'Only the owner can do this', 'المالك هو الدافع لا المستفيد — أرباحك ليست دفعة': 'The owner pays, he isn\'t paid — your profit isn\'t a payout',
    'بلا طريقة مسجَّلة': 'No method recorded', 'لا توجد دفعات سابقة': 'No earlier payouts', 'حذف الدفعة': 'Delete the payout', '🗑️ حذف': '🗑️ Delete',
    '⚠️ اختر الفترة': '⚠️ Choose the period', '⚠️ أدخل مبلغاً صحيحاً': '⚠️ Enter a valid amount', '⚙️ يجب تشغيل SQL أولاً (جدول provider_payouts)': '⚙️ The SQL must be run first (provider_payouts table)',
    '✅ تم تسجيل الدفعة': '✅ Payout recorded', 'حذف هذه الدفعة؟': 'Delete this payout?', '🗑️ تم الحذف': '🗑️ Deleted',
    'من درج العيادة': 'From the clinic drawer', 'من خارج الدرج (خزنة · جيب الطبيب)': 'From outside the drawer (safe · doctor\'s pocket)', 'من الدرج': 'From the drawer', 'من خارج الدرج': 'From outside the drawer',
    /* التصدير */
    'لا يوجد أطباء للتصدير': 'No doctors to export', '⬇️ تم تصدير ملف Excel': '⬇️ Excel file exported', '⬇️ تعذّر Excel — صُدّر ملف TSV بديل': '⬇️ Excel failed — a TSV file was exported instead',
    '⚠️ تعذّر التصدير': '⚠️ Could not export', 'لا جلسات للتصدير بهذه الفترة': 'No sessions to export for this period', 'لا مرضى جدد للتصدير بهذه الفترة': 'No new patients to export for this period',
    'لا مواعيد منتهية للتصدير بهذه الفترة': 'No finished appointments to export for this period', 'لا مواعيد منتهية بعد': 'No finished appointments yet', 'لا بيانات للتصدير بعد': 'No data to export yet',
    /* تبويبُ العلاجات */
    'المنجزة': 'Completed', 'المنجزة + المخططة': 'Completed + planned', 'كل العيادة': 'whole clinic', 'بلا طبيب محدد': 'No doctor set',
    '⚠️ تعذّر تحميل قائمة العلاجات — الأرقامُ كاملة، لكن التصنيفَ غير متاح الآن.': '⚠️ Could not load the treatment list — the figures are complete, but categories are unavailable for now.',
    'تشخيصي': 'Diagnostic', 'وقائي': 'Preventive', 'ترميمي': 'Restorative', 'جراحي': 'Surgical', 'تعويضات ثابتة': 'Fixed prosthodontics', 'تعويضات متحركة': 'Removable prosthodontics',
    'تجميلي': 'Cosmetic', 'تعويض تجميلي': 'Cosmetic prosthetics', 'تقويم': 'Orthodontics', 'معالجة لثوية': 'Periodontics', 'أطفال': 'Pediatric',
    'غير مرتبط بصفحة العلاجات': 'Not linked to the Treatments page', 'رسوم وأرصدة سابقة': 'Fees and earlier balances', 'غير مسمّى': 'Unnamed',
    'مجموعُ أسعار الجلسات': 'Sum of session prices', 'أنواع العلاج': 'Treatment types',
    'حسب التصنيف': 'By category', 'حسب العلاج': 'By treatment', 'ترتيب العلاجات': 'Sort treatments', 'حسب الإنتاج': 'By production', 'حسب العدد': 'By count',
    'العدد': 'Count', 'النسبة': 'Share', 'المتوسط': 'Average', 'مقابل السابقة': 'vs previous', 'لم يكن': 'none before',
    'راجع صفحة العلاجات': 'check the Treatments page', 'لم يُجرَ بهذه الفترة وكان بالسابقة:': 'Not done this period but done in the previous one:',
    'لا جلسات بهذه الفترة': 'No sessions in this period', 'غيّر الفترة أو الطبيب من الفلاتر أعلاه.': 'Change the period or the doctor in the filters above.',
    /* تبويبُ المرضى الجدد */
    'غير محدد': 'Not set', 'لا تسجيلات': 'No registrations', 'لا مصدرَ محدداً': 'No source set', 'لا أحد بهذه الفترة': 'Nobody in this period',
    '⚠️ تعذّر تحميل أسماء المرضى ومصادرهم — الأعدادُ صحيحة لكن المصادرَ تظهر «غير محدد» الآن.': '⚠️ Could not load the patients\' names and sources — the counts are right, but sources show «Not set» for now.',
    'تعذّر تحميل تاريخ المرضى قبل الفترة': 'Could not load the patient history before the period',
    'بلا هذا التاريخ لا يُعرف مَن هو الجديد فعلاً — حدّث الصفحة.': 'Without it, who is really new is unknown — refresh the page.',
    'أوّلُ علاجٍ منجز لهم بهذه الفترة': 'Their first completed treatment is in this period',
    '⚠️ تعذّر تحميل المسجَّلين بالفترة — أرقامُ المرضى الجدد كاملة، وخانةُ «سُجّلوا بالفترة» غيرُ متاحة الآن.': '⚠️ Could not load those registered in the period — new-patient figures are complete, but «Registered in the period» is unavailable for now.',
    'لا مرضى جدد بهذه الفترة': 'No new patients in this period',
    'المريضُ الجديد يُعدّ عند أول علاجٍ منجز له — غيّر الفترة من الفلاتر أعلاه.': 'A patient counts as new at their first completed treatment — change the period in the filters above.',
    'من أين جاؤوا؟': 'Where did they come from?', '«كيف سمع عنّا؟» بملف المريض': '«How did they hear about us?» in the patient file',
    'من «كيف سمع عنّا؟» بملف المريض': 'From «How did they hear about us?» in the patient file', 'صفحة المرضى': 'Patients page',
    'مرضى عرّفوا غيرهم': 'Patients who referred others', 'أطباء حوّلوا': 'Referring doctors', 'أسماء أخرى': 'Other names', 'من عرّفهم بنا؟': 'Who referred them?',
    'من استقبلهم أولاً؟': 'Who saw them first?', 'حسب الشهر': 'By month', 'المرضى الجدد': 'New patients', 'أول علاج': 'First treatment', 'إنتاجه بالفترة': 'Production in the period',
    'سُجّلوا ولم يبدؤوا العلاج': 'Registered but not started', 'طبيب محوِّل': 'Referring doctor', 'بوابة الحجز': 'Booking page', 'مرور بالشارع': 'Walked by', 'فيسبوك / إنستغرام': 'Facebook / Instagram',
    /* تبويبُ الحضور */
    'بلا نوع': 'No type', '= كالسابقة': '= same as before', 'نقاط': 'pp', 'نقطة': 'pp', 'غياب/إلغاء': 'no-show/cancel', 'عيّنة صغيرة': 'small sample',
    'لا مواعيد بهذه الفترة': 'No appointments in this period', 'غاب': 'No-show', 'ألغى': 'Cancelled', 'مدّةُ مواعيد الغياب والإلغاء': 'Length of missed and cancelled appointments',
    'حسب الطبيب': 'By doctor', 'حسب يوم الأسبوع': 'By weekday', 'حسب ساعة الموعد': 'By appointment hour', 'حسب نوع الموعد': 'By appointment type',
    'غابوا أو ألغوا أكثر من مرّة': 'Missed or cancelled more than once', 'بهذه الفترة — يُستحسن تأكيدٌ مسبق أو عربون': 'in this period — a confirmation or deposit beforehand helps',
    'تعذّر تحميل المواعيد': 'Could not load the appointments', 'تحقّق من الاتصال ثم اضغط «تحديث».': 'Check the connection, then press «Refresh».',
    'المواعيد': 'Appointments', 'لتصير الأرقام أدق.': 'so the figures get more accurate.',
    /* تبويبُ الاحتفاظ */
    'لا زيارات بآخر 12 شهراً لهذا النطاق': 'No visits in the last 12 months for this scope',
    'المريضُ النشط مَن له علاجٌ منجز خلال آخر 12 شهراً.': 'An active patient has a completed treatment within the last 12 months.',
    'زاروا بالفترة': 'Visited in the period', 'صافي النمو': 'Net growth', 'حجزوا الخطوة التالية': 'Booked the next step', 'لا زيارات بالفترة': 'No visits in the period',
    'قاعدةُ المرضى النشطين': 'Active patient base', 'بنهاية كل شهر': 'at the end of each month', 'زاروا وغادروا بلا موعد قادم': 'Visited and left with no upcoming appointment',
    'فقدناهم بهذه الفترة': 'Lost in this period', 'مرّ على آخر علاجٍ لهم 12 شهراً': '12 months since their last treatment',
    '↩️ رسائلُ الاسترجاع جاهزةٌ من': '↩️ Win-back messages are ready in the', 'قائمة الاستدعاء': 'recall list', 'بصفحة المرضى.': 'on the Patients page.',
    'تعذّر تحميل تاريخ الزيارات قبل الفترة': 'Could not load the visit history before the period',
    'بلا هذا التاريخ لا يُعرف مَن كان نشطاً — حدّث الصفحة.': 'Without it, who was active is unknown — refresh the page.',
    '⚠️ تعذّر تحميل المواعيد — «حجزوا الخطوة التالية» وقائمةُ «بلا موعد قادم» غيرُ دقيقتين الآن.': '⚠️ Could not load the appointments — «Booked the next step» and the «no upcoming appointment» list are not accurate for now.',
    /* الملخّص */
    'بعملتين': 'two currencies', '▲ من صفر': '▲ from zero', 'أكثر العلاجات إجراءً بالفترة': 'Most performed treatments in the period',
    '🖨️ طباعة / PDF': '🖨️ Print / PDF', '📋 نصٌّ للواتساب': '📋 Text for WhatsApp', '📋 نُسخ الملخّص — الصقه بالواتساب': '📋 Summary copied — paste it in WhatsApp',
    'المنسوبُ للأطباء المختارين': 'Attributed to the selected doctors', 'أوّلُ علاجٍ منجز لهم': 'Their first completed treatment',
    'علاجٌ خلال 12 شهراً حتى نهاية النافذة': 'A treatment within 12 months up to the end of the window', '👥 المرضى': '👥 Patients', '📅 المواعيد': '📅 Appointments',
    '⚠️ تعذّر تحميل السنة الماضية — عمودُها «—».': '⚠️ Could not load last year — its column shows «—».', '⚠️ تعذّر تحميل المواعيد — قسمُ المواعيد «—».': '⚠️ Could not load the appointments — the appointments section shows «—».',
    'تعذّر تحميل تاريخ العيادة قبل الفترة': 'Could not load the clinic history before the period',
    /* المواد */
    'لا يوجد استهلاكُ موادٍّ من المخزون في هذه الفترة': 'No stock materials were used in this period', 'عدد الحركات': 'Movements', 'الكلفة (ل.س)': 'Cost (SYP)', 'الكلفة ($)': 'Cost ($)',
    'بلا جلسة (استهلاك يدوي)': 'No session (manual use)', 'بلا طبيب': 'No doctor', 'تعذّر تحميل حركات المخزون — أعد المحاولة': 'Could not load the stock movements — try again',
    '🧪 كلفة المواد المستهلكة — تقديري': '🧪 Cost of materials used — an estimate', 'التفصيل حسب': 'Breakdown by', 'صفحة المخزون': 'Inventory page',
    'الكلفة = الكمية المستهلكة × سعر الشراء المسجّل للمادة، بعملة المادة.': 'Cost = quantity used × the material\'s recorded purchase price, in the material\'s currency.',
    'معلومةٌ مرجعية': 'For reference',
    '— لا تدخل المصاريف ولا صافي الربح (المشتريات تدخلها حين تُسجَّل مصروفاً). الرقمُ نفسُه الذي تعرضه صفحة المحاسبة للفترة.': '— not part of expenses or net profit (purchases enter when recorded as an expense). The same figure the Accounting page shows for the period.',
    /* الدخول ووضعُ الطبيب */
    'تقارير الأطباء غير متاحة': 'Doctor reports are unavailable', 'حسابك معطّل من قِبَل صاحب العيادة.': 'Your account has been deactivated by the clinic owner.',
    'الرجاء التواصل معه لإعادة التفعيل.': 'Please contact them to reactivate it.',
    'حسابك معطّل من قِبَل صاحب العيادة. الرجاء التواصل معه لإعادة التفعيل.': 'Your account has been deactivated by the clinic owner. Please contact them to reactivate it.',
    '↩ العودة للصفحة الرئيسية': '↩ Back to the home page', 'مُقفَل في وضع الطبيب': 'Locked in doctor mode', 'الفلتر مُقفَل على إنتاجك في وضع الطبيب': 'The filter is locked to your production in doctor mode',
    'حسابك معطّل — لا تظهر بيانات': 'Your account is deactivated — no data shown', 'حسابك غير نشط — تواصل مع المالك': 'Your account is inactive — contact the owner',
    /* ref-pick */
    'إلغاء الاختيار': 'Clear the choice', 'من عرّفه علينا؟ (اختياري)': 'Who referred them? (optional)', 'اكتب اسم مريضٍ من مرضاك أو أي اسم': 'Type one of your patients\' names, or any name',
    'اختيارُ مريضٍ من القائمة يربطه به في تقرير المرضى الجدد.': 'Choosing a patient from the list links them in the new-patients report.', 'اسم الطبيب المحوِّل (اختياري)': 'Referring doctor\'s name (optional)'
  });
  P.push(
    /* البطاقات */
    [/^(.+) \(معطل\)$/, '$1 (inactive)'],
    [/^الفترة السابقة (\S+) ← (\S+)$/, 'Previous period $1 → $2'],
    [/^(?:(.+?) • )?نسبة: (.+)$/, function (m, r, x) { return (r ? tr(r) + ' • ' : '') + 'Share: ' + rate(x); }],
    [/^(.+?) × (الإنتاج|الصافي بعد المخبر|الصافي|التحصيل بعد المخبر|التحصيل)$/, function (m, x, b) { return rate(x) + ' × ' + BASIS[b]; }],
    [/^أساس الحساب \((الإنتاج|الصافي بعد المخبر|الصافي|التحصيل بعد المخبر|التحصيل)\)$/, function (m, b) { return 'Calculation basis (' + BASIS[b] + ')'; }],
    [/^رصيد سابق قبل (\S+)$/, 'Balance before $1'],
    [/^💵 الرصيد حتى (\S+)( — حصّة الإنتاج فقط)?$/, function (m, d, p) { return '💵 Balance to ' + d + (p ? ' — production share only' : ''); }],
    [/^(.+?) · سابق \+ مستحق الفترة − مدفوع( · الراتبُ الثابت يُسوّى من صفحة الرواتب| · الراتبُ الثابت خارجَه)?$/, function (m, s, t) {
      return tr(s) + ' · earlier + due for the period − paid' + (t ? (/يُسوّى/.test(t) ? ' · the fixed salary is settled on the Payroll page' : ' · the fixed salary is separate') : ''); }],
    [/^([\d,.]+ (?:ل\.س|\$)) \/ شهر$/, function (m, a) { return money(a) + ' / month'; }],
    /* التفاصيل وكشفُ الحساب */
    [/^📋 جلسات (.+)$/, '📋 Sessions: $1'],
    [/^📒 كشف حساب — (.+) · (\S+) ← (\S+)$/, '📒 Account statement — $1 · $2 → $3'],
    [/^الأساس: (الإنتاج|الصافي بعد المخبر|الصافي|التحصيل بعد المخبر|التحصيل) · النسبة (\S+) · الدفعات بتاريخ تسديدها$/, function (m, b, p) { return 'Basis: ' + BASIS[b] + ' · share ' + p + ' · payouts by their payment date'; }],
    [/^رصيد سابق · (.+)$/, function (m, s) { return 'Earlier balance · ' + tr(s); }],
    [/^رصيد سابق — (.+)$/, function (m, s) { return 'Earlier balance — ' + tr(s); }],
    [/^الرصيد الحالي · (.+)$/, function (m, s) { return 'Current balance · ' + tr(s); }],
    [/^الرصيد الحالي — (.+)$/, function (m, s) { return 'Current balance — ' + tr(s); }],
    [/^مستحق الفترة \((\S+) × (الإنتاج|الصافي بعد المخبر|الصافي|التحصيل بعد المخبر|التحصيل)\)$/, function (m, p, b) { return 'Due for the period (' + p + ' × ' + BASIS[b] + ')'; }],
    [/^تحصيل(?: — (.+))?$/, function (m, n) { return 'Collection' + (n ? ' — ' + n : ''); }],
    [/^خصم مخبر(?: — (.+?))?(?: · سن (\d+))?$/, function (m, n, t) { return 'Lab deduction' + (n ? ' — ' + n : '') + (t ? ' · tooth ' + t : ''); }],
    /* M286 ج2–ج3: خصوماتُ المرضى على حصّة الطبيب — البطاقة · كشفُ الحساب · التفاصيل */
    [/^مشترك ×(\d+)$/, 'shared ×$1'],
    [/^على الطبيب كاملاً ×(\d+)$/, 'on the doctor in full ×$1'],
    [/^على العيادة \(تعويض نسبته\) ×(\d+)$/, 'on the clinic (their share made up) ×$1'],
    [/^خصم على العيادة — تعويض حصته(?: — (.+))?$/, function (m, n) { return 'Discount on the clinic — share made up' + (n ? ' — ' + n : ''); }],
    [/^خصم مشترك — نسبته منه(?: — (.+))?$/, function (m, n) { return 'Shared discount — their share of it' + (n ? ' — ' + n : ''); }],
    [/^خصم على الطبيب كاملاً(?: — (.+))?$/, function (m, n) { return 'Discount on the doctor in full' + (n ? ' — ' + n : ''); }],
    [/^(\d+(?:\.\d+)?%) × ([\d,.]+ (?:ل\.س|\$)) — لم يُقبض بسبب الخصم$/, function (m, p, a) { return p + ' × ' + money(a) + ' — not collected because of the discount'; }],
    [/^\(100% − (\d+(?:\.\d+)?%)\) × ([\d,.]+ (?:ل\.س|\$)) — نسبتُه منه لم تُقبض أصلاً$/, function (m, p, a) { return '(100% − ' + p + ') × ' + money(a) + ' — their share of it was never collected'; }],
    [/^كامل الخصم ([\d,.]+ (?:ل\.س|\$))$/, function (m, a) { return 'the whole discount ' + money(a); }],
    [/^(حصّة الإنتاج من دفعة للطبيب|دفعة للطبيب) — (.+)$/, function (m, k, n) { return D[k] + ' — ' + n; }],
    [/^(\d+(?:\.\d+)?%) × \(([\d,.]+ (?:ل\.س|\$)) − مخبر ([\d,.]+ (?:ل\.س|\$))\)$/, function (m, p, a, l) { return p + ' × (' + money(a) + ' − lab ' + money(l) + ')'; }],
    [/^(\d+(?:\.\d+)?%) × ([\d,.]+ (?:ل\.س|\$))((?: · سن \d+)?)((?: · مخططة)?)$/, function (m, p, a, t, pl) {
      return p + ' × ' + money(a) + (t ? ' · tooth ' + t.replace(/\D/g, '') : '') + (pl ? ' · planned' : ''); }],
    [/^(?:عن (\S+) ← (\S+))?(?:(?: · )?إجمالي الدفعة ([\d,.]+ (?:ل\.س|\$)) \(الباقي راتب\/مكافأة\))?$/, function (m, a, b, f) {
      return (a ? 'for ' + a + ' → ' + b : '') + (f ? (a ? ' · ' : '') + 'payout total ' + money(f) + ' (the rest is salary/bonus)' : ''); }],
    [/^المقترح: (.+)$/, function (m, a) { return 'Suggested: ' + money(a); }],
    [/^⚠️ فشل الحفظ: (.+)$/, '⚠️ Saving failed: $1'],
    [/^⚠️ فشل الحذف: (.+)$/, '⚠️ Deleting failed: $1'],
    /* العلاجات */
    [/^(المنجزة|المنجزة \+ المخططة) · (.+)$/, function (m, s, x) { return D[s] + ' · ' + tr(x); }],
    [/^بـ(\d+) (?:تصنيف|تصنيفات)$/, function (m, n) { return 'in ' + cnt(n, 'category', 'categories'); }],
    [new RegExp('^(' + SESS + ') · (\\d+) (?:نوع|أنواع)(?: ·)?$'), function (m, s, k) { return sess(s) + ' · ' + cnt(k, 'type', 'types') + (/·$/.test(m) ? ' ·' : ''); }],
    [new RegExp('^❔ (' + SESS + ') بأسماءٍ غير موجودة بصفحة العلاجات فلا يُعرف تصنيفها —$'), function (m, s) { return '❔ ' + sess(s) + ' with names not on the Treatments page, so their category is unknown —'; }],
    [/^سابقاً (\d+)$/, 'previously $1'],
    [/^\((\d+)\) · و(\d+) غيرها$/, '($1) · and $2 more'],
    /* المرضى الجدد */
    [/^بالمتوسط (.+) للمريض$/, function (m, a) { return 'On average ' + money(a) + ' per patient'; }],
    [/^تعادل بين (\d+) مصادر$/, 'A tie between $1 sources'],
    [new RegExp('^(' + PT + ') ·$'), function (m, x) { return pt(x) + ' ·'; }],
    [new RegExp('^(' + PT + ')$'), function (m, x) { return pt(x); }],
    [/^إنتاجهم (.+?)( ·)?$/, function (m, a, t) { return 'Their production ' + money(a) + (t || ''); }],
    [/^لا أحد بهذه الفترة( ·)?$/, function (m, t) { return 'Nobody in this period' + (t || ''); }],
    [new RegExp('^❔ (' + PT + ') بلا مصدر — يُحدَّد من «كيف سمع عنّا؟» بملف المريض أو عند إضافته من$'), function (m, x) {
      return '❔ ' + pt(x) + ' without a source — set it from «How did they hear about us?» in the patient file or when adding them from the'; }],
    [new RegExp('^عرّف (مريضاً واحداً|' + PT + ') · إنتاجهم (.+)$'), function (m, x, a) { return 'Referred ' + (x === 'مريضاً واحداً' ? '1 patient' : pt(x)) + ' · their production ' + money(a); }],
    [new RegExp('^… و(' + PT + '|' + APPT + '|\\d+) غيرهم — القائمةُ كاملةً بملف Excel\\.$'), function (m, x) {
      return '… and ' + (/^\d+$/.test(x) ? x : (/موعد|مواعيد/.test(x) ? appt(x) : pt(x))) + ' more — the full list is in the Excel file.'; }],
    [new RegExp('^… و(' + PT + ') غيرهم\\.$'), function (m, x) { return '… and ' + pt(x) + ' more.'; }],
    [/^(\d{1,2}\/\d{1,2}\/\d{4}) · (صديق \/ قريب|غوغل \/ بحث|فيسبوك \/ إنستغرام|مرور بالشارع|طبيب محوِّل|بوابة الحجز|أخرى|غير محدد)$/, function (m, d, s) { return d + ' · ' + tr(s); }],   /* سطرُ «سُجّلوا ولم يبدؤوا»: التاريخ · المصدر */
    /* الحضور */
    [/^(\d+) دقيقة$/, '$1 min'],
    [/^(ساعة|ساعتان|\d+ ساعات|\d+ ساعة)(?: و(\d+) د)?$/, function (m, h, mi) {
      var n = h === 'ساعة' ? 1 : (h === 'ساعتان' ? 2 : +h.match(/\d+/)[0]); return cnt(n, 'hour', 'hours') + (mi ? ' ' + mi + ' min' : ''); }],
    [/^من المنتهية(?: · وأُعيد جدولةُ (\d+) بنفس اليوم)?$/, function (m, r) { return 'of finished ones' + (r ? ' · ' + r + ' rescheduled the same day' : ''); }],
    [new RegExp('^مدّةُ مواعيد الغياب والإلغاء · (' + APPT + ') بلا مدّة$'), function (m, a) { return 'Length of missed and cancelled appointments · ' + appt(a) + ' without a length'; }],
    [new RegExp('^⚠️ (' + APPT + ') مضى بلا نتيجة مسجّلة \\(لا حضور ولا غياب\\) — خارج النسب\\. سجّلها من$'), function (m, a) {
      return '⚠️ ' + appt(a) + ' passed with no outcome recorded (neither attended nor missed) — left out of the rates. Record them in'; }],
    [/^💳 رُسّم عدمُ الحضور (\d+) مرة بهذه الفترة: (.+)\.$/, function (m, n, t) { return '💳 A no-show fee was charged ' + cnt(n, 'time', 'times') + ' in this period: ' + money(t) + '.'; }],
    [/^((?:غاب \d+|ألغى \d+)(?: · (?:غاب \d+|ألغى \d+))?) · آخرها (.+)$/, function (m, p, d) {
      return p.replace(/غاب (\d+)/, 'no-show $1').replace(/ألغى (\d+)/, 'cancelled $1') + ' · last ' + d; }],
    /* الاحتفاظ */
    [/^لهم علاجٌ منجز خلال آخر 12 شهراً حتى (.+)$/, 'With a completed treatment in the last 12 months up to $1'],
    [/^منذ بداية الفترة \((\d+)\)$/, 'since the start of the period ($1)'],
    [/^جدد (\d+) · راجعون (\d+)$/, 'New $1 · returning $2'],
    [/^جدد (\d+) − فقدناهم (\d+)$/, 'New $1 − lost $2'],
    [/^جدد (\d+) · فقدنا (\d+)$/, 'New $1 · lost $2'],
    [new RegExp('^(\\d+) من (' + PT + ') لهم موعدٌ بعد آخر زيارة$'), function (m, n, x) { return n + ' of ' + pt(x) + ' have an appointment after their last visit'; }],
    [new RegExp('^(' + PT + ') — الأسهلُ استرجاعاً$'), function (m, x) { return pt(x) + ' — the easiest to win back'; }],
    [/^آخر زيارة (\S+)( · جديد)?$/, function (m, d, n) { return 'Last visit ' + d + (n ? ' · new' : ''); }],
    [/^آخر علاج (\S+)$/, 'Last treatment $1'],
    /* الملخّص */
    [/^ملخّص (.+?)(?: — (.+))?$/, function (m, c, s) { return 'Summary — ' + (c === 'العيادة' ? 'the clinic' : c) + (s ? ' — ' + tr(s) : ''); }],
    [/^الفترة (\S+) ← (\S+)(?: · السابقة (\S+) ← (\S+))?(?: · السنة الماضية (\S+) ← (\S+))?$/, function (m, a, b, c, d, e, f) {
      return 'Period ' + a + ' → ' + b + (c ? ' · previous ' + c + ' → ' + d : '') + (e ? ' · last year ' + e + ' → ' + f : ''); }],
    /* المواد · ref-pick */
    [/^⚠️ (\d+) مادة بلا سعر شراء — كلفتُها لا تظهر هنا\. حدّد سعرها من$/, function (m, n) { return '⚠️ ' + cnt(n, 'material has', 'materials have') + ' no purchase price — not costed here. Set the price on the'; }],
    [/^✓ مريضٌ بالعيادة: (.+)$/, '✓ A clinic patient: $1']
  );
})();

/* ── Section guides (guides.js) — review of 20 Nov 2026: text matched to the pages as they are now.
      Fragments are the text nodes between the <b> labels; the labels themselves use the pages' own entries. ── */
Object.assign(window.SyI18nDict, {
  /* the guide window's own buttons — they had no entry and stayed Arabic in English */
  'كل الأدلة في مركز التعلّم': 'All guides in the Learning center',
  'فهمت': 'Got it',
  /* start */
  'واكتب اسم عيادتك في': 'and enter your clinic name under',
  '(تبويب «العيادة») — يظهر في الطباعة والرسائل وصفحة الحجز الإلكتروني.': '(the «Clinic» tab) — it appears on printouts, messages and the online booking page.',
  'في التبويب نفسه: فعّل': 'In the same tab: turn on',
  'إن كنت تتعامل بالعملتين، وأضف': 'if you work in both currencies, add',
  'لمواعيدك الشائعة بمدّتها، وحدّد أيام الدوام وساعاته في': 'for your common appointments with their length, and set the working days and hours under',
  'لمواعيدك الشائعة بمدّتها، وحدّد أيام الدوام وساعات كل يوم في': 'for your common appointments with their length, and set the working days and each day\'s hours under',
  ': أيام العمل وساعات كل يوم (وفترة ثانية إن لزم)، و': ': working days and each day\'s hours (with a second period if needed), and ',
  ': لكلٍّ منهم دوره، ومن يحتاج إلى الدخول إلى البرنامج يأخذ رقم سر (PIN).': ': each has a role, and whoever needs to sign in to the program gets a PIN.',
  ': تأتي جاهزةً بأسعار صفر — ضع أسعارك، وعدّل الألوان التي تظهر على مخطط الأسنان.': ': it comes ready with prices at zero — set your prices, and adjust the colors shown on the dental chart.',
  'جولة تعريفية': 'Guided tour',
  ': زرّ في رأس لوحة التحكم وملف المريض والمخابر والمخزون يمشي معك خطوةً خطوة على الصفحة نفسها.': ': a button at the top of the Dashboard, the patient file, Labs and Inventory that walks you through the page itself, step by step.',
  ': بطاقة في صفحة المرضى تجرّب عليها كل شيء بحرّية، فلا يُحفظ منها شيء.': ': a card on the Patients page where you can try everything freely; nothing in it is saved.',
  /* dashboard */
  ': ما جرى أمس، وموقعك من هدف الشهر، والأوقات الفارغة في الجدول.': ": what happened yesterday, where you stand against the month's goal, and the empty times in the schedule.",
  ': شريط زمني لمواعيد اليوم حسب الساعة؛ اضغط أي موعد لفتح ملف مريضه.': ": a timeline of today's appointments by hour; click any appointment to open its patient's file.",
  '(لصاحب العيادة، بعد تفعيله من الإعدادات): ملخّص اليوم، واسأل بياناتك، ومنشور توعوي — في «اسأل بياناتك» اكتب سؤالاً عادياً مثل «كم إيراد هذا الشهر؟».': "(for the clinic owner, once turned on in Settings): Today's summary, Ask your data, and an awareness post — in «Ask your data», type a plain question such as «What's this month's revenue?».",
  /* appointments */
  ': اكتب اسم المريض واختره من الاقتراحات ليرتبط الموعد بملفه، ثم التاريخ والوقت، ونوع العلاج والطبيب، واحفظ.': ": type the patient's name and pick them from the suggestions so the appointment is linked to their file, then the date and time, the treatment type and dentist, and save.",
  'غيّر طريقة العرض (يوم، أسبوع، شهر، القادمة) من شريط التقويم، واسحب الموعد لتغيير وقته.': 'Change the view (Day, Week, Month, Upcoming) from the calendar bar, and drag an appointment to change its time.',
  ': المرضى الذين يرغبون بموعد أبكر إن توفّر.': ': patients who would like an earlier appointment if one opens up.',
  'على الموعد المربوط بطلب مخبر تظهر حال الطلب: ⚠️ «متأخر» إذا فات تاريخ استحقاقه أو حلّ يوم الموعد والعمل ما زال عند المخبر، و⏰ «الاستحقاق بعد الموعد» إذا كان استحقاقه بعد يوم الموعد.': "An appointment linked to a lab order shows the order's state: ⚠️ «Late» when its due date has passed, or the appointment day has come and the work is still at the lab; ⏰ «Due after the appointment» when its due date falls after the appointment day.",
  /* patients */
  'ابحث بالاسم أو الهاتف أو رقم المريض من شريط البحث، واضغط سطر المريض لفتح ملفه.': "Search by name, phone or patient number from the search bar, and click the patient's row to open their file.",
  'سجّل «كيف سمع المريض عن العيادة؟» لكل مريض جديد لتعرف من التقارير أي مصدر يجلب أكثر المرضى.': 'Record «How did the patient hear about the clinic?» for every new patient, so the reports show which source brings the most patients.',
  'أعلى القائمة بطاقة للتجربة: لا رقم لها ولا تُعدّ بين مرضاك، وتبقى حتى تحذفها بزرّ «✕ حذف».': 'at the top of the list is a card for trying things out: it has no number, is not counted among your patients, and stays until you delete it with «✕ Delete».',
  /* patient file */
  ': بيانات المريض وتحذيراته الطبية، ثم مخطط الأسنان — اضغط السن (أو سطحه أو جذره) فتفتح نافذة تختار فيها العلاج وحالته: منجز أو مخطط أو موجود.': ": the patient's details and medical alerts, then the dental chart — click a tooth (or its surface or root) and a window opens where you pick the treatment and its status: Done, Planned or Existing.",
  ': كل ما سُجّل للمريض بسعره وطبيبه المعالج، ومنه يُحسب الإنتاج. تُسجَّل الجلسة من المخطط أو من زرّ «جلسة جديدة» أعلى الصفحة.': ': everything recorded for the patient, with its price and treating dentist — production is calculated from it. A session is recorded from the chart or from the «New session» button at the top of the page.',
  ': مخطط اللثة ومقارنته بالفحص السابق.': ': the perio chart, and comparing it with the previous exam.',
  ': الصور السريرية والمستندات، والوصفات الطبية، وتعليمات ما بعد الجلسة للطباعة أو الإرسال.': ': clinical photos and documents, prescriptions, and post-session instructions to print or send.',
  ': الأشعة والصور السريرية والمستندات، والوصفات الطبية، وتعليمات ما بعد الجلسة للطباعة أو الإرسال.': ': X-rays, clinical photos and documents, prescriptions, and post-session instructions to print or send.',
  ': الطباعة أو الحفظ PDF (ملف المريض بالأسعار أو بدونها، وكشف الحساب، وخطة العلاج)، و«🧪 المواد ورقم الدفعة».': ' menu: print or save as PDF (the patient file with or without prices, the account statement, and the treatment plan), and «🧪 Materials and batch number».',
  'زرٌّ مستقل أعلى الصفحة: ملخّص للملف، وتقرير إحالة، وشرح الخطة للمريض.': 'is a separate button at the top of the page: a summary of the file, a referral report, and an explanation of the plan for the patient.',
  'جولة مفصّلة': 'Detailed tour',
  'أعلى الصفحة تفتح البطاقة التجريبية وتشرح بالتجربة: الجلسة، والحشوة والأسطح، والمعالجة اللبية والجذور، والإرسال إلى المخبر، والدفعات، والموعد.': 'at the top of the page opens the demo card and teaches by doing: sessions, fillings and surfaces, root canals and roots, sending to the lab, payments, and appointments.',
  'الأشعة من تبويب': 'X-rays are in the',
  ': اختر نوعها من القائمة (أشعة ذروية، أو مجنّحة، أو بانوراما، أو سيفالومترية) وارفع الصورة — وملف DICOM أيضاً، حتى 30 ميغابايت بلا ضغط — واربطها بأسنانها. تُفتح في عارض فيه التكبير والقياس بالمليمتر، ومن شارة 🩻 على السن تقارن صورتين قبل وبعد.': ' tab: choose its type in the list (periapical, bitewing, panoramic or cephalometric X-ray) and upload the image — a DICOM file too, up to 30 MB, uncompressed — and link it to its teeth. It opens in a viewer with zoom and measurement in millimetres, and from the 🩻 badge on a tooth you compare two images, before and after.',
  /* treatments */
  ': الاسم، والسعر، والتصنيف، والجزء الذي يُطبَّق عليه (سطح تاج، جذر، السن كاملاً…)، واللون على المخطط.': ': the name, price, category, the part it applies to (crown surface, root, whole tooth…), and its color on the chart.',
  ': فعّله للعلاجات التي تُرسل إلى المخبر (تيجان، جسور…)، و': ': turn it on for treatments that go to the lab (crowns, bridges…), and ',
  'لما يمتدّ على أكثر من زيارة.': 'for treatments that take more than one visit.',
  'في بطاقة العلاج اضغط': 'on the treatment card, click',
  'لتربطه بالمواد التي يستهلكها؛ فتُعرض للخصم من المخزون عند تسجيل جلسة منجزة به، بعد تأكيدك.': 'to link it to the materials it uses; they are then offered for deduction from inventory when a done session with it is recorded, after you confirm.',
  ': ورقة بالعلاجات وألوانها ورموزها وأسعارها.': ': a sheet of the treatments with their colors, codes and prices.',
  'تضيف العلاجات الافتراضية الناقصة فقط، ولا تحذف أو تعدّل أي علاج موجود.': 'only adds the default treatments that are missing; it does not delete or change any existing treatment.',
  'السعر الخاص بطبيب معيّن يُكتب في نافذة العلاج، في خانة «أسعار مخصصة للأطباء».': "A price for a specific dentist is entered in the treatment's window, under «Custom prices per dentist».",
  /* dentists */
  'الأطباء الذين يعملون في العيادة، ونسبة كل منهم ولونه.': "The dentists who work at the clinic, with each one's share and color.",
  'في بطاقة الطبيب لتغيير تخصصه وهاتفه ونسبته من الجلسة ولونه المميّز الذي يظهر بجانب اسمه.': "on the dentist's card to change their specialty, phone, share of the session, and the color shown next to their name.",
  'معالج افتراضي': 'Default dentist',
  ': الطبيب الذي يُختار تلقائياً عند تسجيلك للجلسات.': ': the dentist selected automatically when you record sessions.',
  'السعر الخاص بطبيب معيّن يُحدَّد من': 'A price for a specific dentist is set from',
  '، في نافذة العلاج نفسه.': ", in the treatment's own window.",
  /* labs */
  'سجّل مخابرك أولاً من': 'First register your labs from',
  ': الاسم ورقم الهاتف.': ': the name and phone number.',
  ': المريض، والسن، ونوع العمل، والمخبر، واللون، والتكلفة، وتاريخ الإرسال وتاريخ الاستحقاق — واربطه بموعد التركيب إن وُجد.': ': the patient, tooth, work type, lab, shade, cost, sent date and due date — and link it to the fitting appointment if there is one.',
  'يُعدّ الطلب متأخراً إذا فات تاريخ استحقاقه، أو حلّ يوم موعده المربوط والعمل ما زال عند المخبر.': 'An order counts as late when its due date has passed, or the day of its linked appointment has come and the work is still at the lab.',
  'عند تسجيل علاج يحتاج إرسالاً للمخبر في ملف المريض يُفتح طلب المخبر من هناك مباشرة.': 'When you record a treatment that needs a lab in the patient file, the lab order opens right there.',
  /* radiology */
  'أرشيف الأشعة والصور السريرية لجميع مرضى العيادة في مكان واحد — تُرفع الصور من ملف المريض وتُستعرض هنا.': "The archive of X-rays and clinical photos for all of the clinic's patients in one place — images are uploaded from the patient file and browsed here.",
  'أعلى الصفحة؛ وتحتها إجمالي الصور، وصور هذا الشهر، وعدد المرضى، والصور المربوطة بسن.': 'at the top of the page; below them: total images, images this month, number of patients, and images linked to a tooth.',
  'ابحث باسم المريض أو اسم الملف، وصفِّ النتائج بالفترة أو بالسن.': 'Search by patient name or file name, and filter the results by period or by tooth.',
  'اضغط الصورة ليفتح العارض: التكبير والسحب، والسطوع والتباين، وعكس الألوان، والتنقل بين الصور — ومنه': 'Press an image to open the viewer: zoom and drag, brightness and contrast, invert colours, and moving between images — and from it',
  'ارفع الأشعة من ملف المريض (تبويب': 'Upload X-rays from the patient file (the',
  ')؛ القياس بالمليمتر والتعليقات والمقارنة قبل وبعد في عارض ملف المريض.': " tab); measuring in millimetres, annotations and before/after comparison are in the patient file's viewer.",
  /* accounting */
  ': الشهر الحالي، أو الشهر السابق، أو آخر 3 شهور، أو السنة الحالية، أو من تاريخ إلى تاريخ، ثم اضغط «تطبيق».': ': This month, Last month, Last 3 months, This year, or from one date to another — then press «Apply».',
  ': ما دخل الصندوق في يوم واحد حسب طريقة الدفع، وما خرج منه، وما يجب أن يكون في الدرج نقداً.': ': what came into the till on one day by payment method, what went out, and how much cash should be in the drawer.',
  'راجع التفاصيل: تفصيل المصروفات، وتكلفة المواد المستهلكة، وذمم المخابر، وتقادم ذمم المرضى، والأداء حسب الطبيب، والاتجاه الشهري.': 'Review the details: expense breakdown, cost of materials used, lab payables, patient receivables aging, performance by dentist, and the monthly trend.',
  'كل عملة تُعرض في طبقة مستقلة؛ وبطاقة «الإجمالي الموحّد» تظهر عند العمل بالعملتين، وتجمعهما بسعر صرف تكتبه أنت.': 'Each currency is shown in its own layer; the «Combined total» card appears when you work in both currencies, and adds them up at an exchange rate you enter.',
  /* expenses */
  ': التصنيفات الأساسية جاهزة (إيجار، كهرباء، صيانة…)؛ عدّلها أو أضف ما يناسب عيادتك بلون وأيقونة.': ': the basic categories come ready (rent, electricity, maintenance…); edit them or add what suits your clinic, with a color and an icon.',
  ': التاريخ، والمبلغ والعملة، والتصنيف، والوصف، وطريقة الدفع.': ': the date, amount and currency, category, description, and payment method.',
  /* payouts */
  ': الموظف، والفترة التي تغطّيها الدفعة (من – إلى)، والمبلغ والعملة، وطريقة الدفع.': ': the staff member, the period the payout covers (from – to), the amount and currency, and the payment method.',
  'بعد اختيار الموظف والفترة يقترح النظام المبلغ المستحق حسب طريقة أجره (راتب، أو نسبة من الإنتاج، أو كلاهما)، مخصوماً منه ما دُفع له عنها.': 'Once you pick the staff member and the period, the system suggests the amount due by their pay model (salary, a share of production, or both), less what was already paid for it.',
  /* reports */
  ': كل علاج، وكم مرة أُجري، وكم أنتج.': ': each treatment, how many times it was done, and how much it produced.',
  ': كلفة المواد حسب الصنف والشهر والعلاج والطبيب.': ': material cost by item, month, treatment and dentist.',
  /* inventory */
  ': الاسم، والوحدة، والكمية، وحدّ التنبيه، وكمية الطلب، وسعر الشراء.': ': the name, unit, quantity, alert level, order quantity, and purchase price.',
  ': عُدّ الموجود فعلياً واكتبه؛ وعند اعتماد الجرد يُسجَّل الفرق وتصبح الكمية هي المعدودة.': ': count what is actually there and enter it; when you approve the count, the difference is recorded and the quantity becomes the counted one.',
  'عند ربط العلاجات بالمواد (من قائمة العلاجات) تظهر نافذة «خصم مواد من المخزون» مع كل جلسة منجزة: أكّد الخصم أو تخطَّه.': 'Once treatments are linked to materials (from the Treatment list), the «Deduct materials from inventory» window appears with every done session: confirm the deduction or skip it.',
  'المخزون للمتابعة والتنبيهات، ولا يدخل المحاسبة منه إلا ما تسجّله مصروفاً عند استلام طلبية.': 'Inventory is for tracking and alerts; none of it enters accounting except what you record as an expense when receiving an order.',
  /* staff */
  ': الاسم، والدور (طبيب أسنان، سكرتيرة…)، والهاتف، ونموذج التعويض (نسبة من الإنتاج، أو راتب شهري، أو كلاهما).': ': the name, the role (Dentist, Secretary…), the phone, and the pay model (a share of production, a monthly salary, or both).',
  ': فعّله لمن سيستعمل النظام، وحدّد له رقم سر (PIN) من 4 إلى 6 أرقام يدخل به من شاشة القفل. ومن دونه يبقى الموظف للرواتب والتقارير فقط.': ': turn it on for anyone who will use the system, and set them a PIN of 4 to 6 digits to sign in from the lock screen. Without it, the staff member is kept for payroll and reports only.',
  'لكل شخص لون مميّز يظهر بجانب اسمه، وللطبيب نسبة تُحسب منها مستحقاته.': 'Each person has a color shown next to their name, and a dentist has a share from which their dues are calculated.',
  'يجعل جهاز الموظف للقراءة فقط فلا يسجّل بيانات جديدة، ويبقى سجلّه وأعماله السابقة.': "makes the staff member's device read-only, so they can't record new data; their record and past work remain.",
  /* settings */
  'حسابك وبيانات العيادة وطريقة عمل النظام، موزّعة على قائمة جانبية من مجموعات: الحساب، والعيادة، والمواعيد، والمرضى، والرسائل، ومتقدّم.': "Your account, the clinic's details and how the system works, split into a side menu of groups: Account, Clinic, Appointments, Patients, Messages, and Advanced.",
  ': معلوماتك الشخصية والنقابية، ومعلومات الدخول، وتغيير كلمة المرور.': ': your personal and syndicate details, sign-in details, and changing the password.',
  ': اسم العيادة الذي يراه المرضى في الطباعة والرسائل وصفحة الحجز.': ': the clinic name patients see on printouts, messages and the booking page.',
  ': تذكير المواعيد ورقم واتساب العيادة، و': ": appointment reminders and the clinic's WhatsApp number, and ",
  ': رابط تشاركه مع المرضى ليحجزوا بأنفسهم، ومعه أيام الدوام وساعاته.': ': a link you share with patients so they can book themselves, along with the working days and hours.',
  ': رابط يملأ منه المريض تاريخه الطبي قبل الزيارة، وصفحة خاصة يقرأ فيها مواعيده وخطته وتعليماته.': ': a link where the patient fills in their medical history before the visit, and a private page where they read their appointments, plan and instructions.',
  'في مجموعة «متقدّم».': 'in the «Advanced» group.',
  /* activity log */
  'انتبه للتنبيهات: تظهر عندما يحذف موظف دفعة أو جلسة، أو يغيّر سعر جلسة تغييراً كبيراً، أو يكثر التعديل على ملف مريض واحد في اليوم.': "Watch the alerts: they appear when a staff member deletes a payment or a session, changes a session price by a large amount, or makes many edits to one patient's file in a day.",
  'كل سطر يبيّن الوقت، والموظف ودوره، ووصف ما جرى، ورابطاً إلى ملف المريض إن تعلّق بمريض.': 'Each row shows the time, the staff member and their role, a description of what happened, and a link to the patient file when it concerns a patient.',
  'تخفي السجلات القديمة من العرض دون حذفها، ويمكن استرجاعها.': 'hides old records from view without deleting them, and they can be restored.',
  'ينزّل السجل في ملف.': 'downloads the log as a file.'
});

/* ── M219: treatment consent (treatments page) — the consent text itself stays Arabic by design ── */
Object.assign(window.SyI18nDict, {
  'موافقة المريض': 'Patient consent',
  'عند وضع هذا العلاج في خطة مريض تُنشأ له موافقةٌ بهذا النص، يقرؤها ويوقّعها من بوابة المريض. الموافقة الموقَّعة تحتفظ بنصّها كما وُقّع حتى لو عدّلته هنا لاحقاً.': 'When this treatment is added to a patient\'s plan, a consent with this text is created for them to read and sign from the patient portal. A signed consent keeps its text as signed, even if you edit it here later.',
  'يحتاج موافقة المريض': 'Needs the patient\'s consent',
  'أوقفه لإلغاء الموافقة عن هذا العلاج؛ الموافقات الموقَّعة سابقاً تبقى محفوظة.': 'Turn it off to remove consent from this treatment; consents already signed are kept.',
  'عنوان الموافقة': 'Consent title',
  'نصّ الموافقة': 'Consent text',
  'استعادة النص الجاهز': 'Restore the ready-made text',
  'النص الجاهز صياغةٌ عامة: راجعه وعدّله بما يوافق ممارستك قبل اعتماده.': 'The ready-made text is a general wording: review and adjust it to your practice before using it.',
  '✍️ موافقة': '✍️ Consent',
  '✍️ الموافقة': '✍️ Consent',
  'يحتاج موافقة المريض قبل العلاج': 'Needs the patient\'s consent before treatment',
  'نصّ الموافقة الذي يوقّعه المريض من بوابته قبل هذا العلاج': 'The consent text the patient signs from their portal before this treatment',
  'تم حفظ نصّ الموافقة ✓': 'Consent text saved ✓',
  'أُلغيت موافقة هذا العلاج ✓': 'Consent removed from this treatment ✓',
  'لا تغيير': 'No change',
  'اكتب عنوان الموافقة.': 'Enter the consent title.',
  'العنوان أطول من 120 حرفاً.': 'The title is longer than 120 characters.',
  'اكتب نصّ الموافقة.': 'Enter the consent text.',
  'النص أطول من 6000 حرف.': 'The text is longer than 6000 characters.',
  'الموافقات غير متاحة بعد على هذا الحساب.': 'Consents are not available on this account yet.',
  'تعذّر الحفظ — تحقّق من الاتصال وحاول ثانيةً.': 'Could not save — check the connection and try again.',
  '⚠️ الموافقات غير متاحة بعد — حدّث الصفحة وحاول ثانيةً': '⚠️ Consents are not available yet — refresh the page and try again',
  '⚠️ احفظ العلاج أولاً ثم أضف موافقته': '⚠️ Save the treatment first, then add its consent'
});

/* ── M219 (step 2): treatment consents on the patient card ── */
Object.assign(window.SyI18nDict, {
  'موافقات العلاج': 'Treatment consents',
  '✍️ موافقات العلاج': '✍️ Treatment consents',
  'تُنشأ الموافقة تلقائياً عند وضع علاجٍ له نصّ موافقة في الخطة المعتمدة، ويوقّعها المريض من بوابته. الموقَّعة تبقى بنصّها كما وُقّع.': 'A consent is created automatically when a treatment that has a consent text enters the adopted plan, and the patient signs it from their portal. A signed consent keeps its text as signed.',
  '🔗 إرسال البوابة للتوقيع': '🔗 Send the portal for signing',
  'عرض الموافقات': 'View consents',
  'يوقّع المريض موافقاته المعلَّقة من بوابته': 'The patient signs their pending consents from their portal',
  'لا موافقات لهذا المريض.': 'No consents for this patient.',
  '✅ موقَّعة': '✅ Signed',
  'ملغاة': 'Cancelled',
  '✍️ بانتظار التوقيع': '✍️ Awaiting signature',
  'نصّ الموافقة': 'Consent text',
  '🖨️ طباعة': '🖨️ Print',
  'إلغاء هذه الموافقة المعلَّقة — لن تظهر للمريض': 'Cancel this pending consent — it will no longer show to the patient',
  'إلغاء الموافقة': 'Cancel the consent',
  'تراجع': 'Back',
  'أُلغيت الموافقة ✓': 'Consent cancelled ✓',
  '⚠️ بوابة المريض غير متاحة على هذا الحساب': '⚠️ The patient portal is not available on this account',
  '⚠️ حسابك بوضع القراءة — لا يمكن الإلغاء': '⚠️ Your account is read-only — cannot cancel',
  '⚠️ تعذّر الإلغاء — تحقّق من الاتصال وحاول ثانيةً': '⚠️ Could not cancel — check the connection and try again'
});
if (window.SyI18nPatterns) window.SyI18nPatterns.push(
  [/^✍️ بانتظار التوقيع: (\d+)$/, '✍️ Awaiting signature: $1'],
  [/^✅ موقَّعة: (\d+)$/, '✅ Signed: $1']
);
/* ── M220: the consent switch in the portal settings card ── */
Object.assign(window.SyI18nDict, {
  '✍️ موافقات العلاج وتوقيعها (للعلاجات التي لها نصّ موافقة في صفحة العلاجات)': '✍️ Treatment consents and signing (for treatments that have a consent text on the Treatments page)',
  'موافقات بانتظار التوقيع': 'consents awaiting signature'
});
if (window.SyI18nPatterns) window.SyI18nPatterns.push(
  [/^✍️ وقّع (.+) موافقة «(.*)» من بوابته$/, '✍️ $1 signed the consent «$2» from their portal']
);
/* ── M219 step 4: missing-consent alerts ── */
Object.assign(window.SyI18nDict, {
  '✍️ موافقة بانتظار التوقيع': '✍️ Consent awaiting signature',
  '✍️ للمريض موافقة علاج بانتظار توقيعه — أرسل له رابط البوابة أو افتحها له على جهاز العيادة': '✍️ The patient has a treatment consent awaiting signature — send them the portal link or open it for them on the clinic device'
});
if (window.SyI18nPatterns) window.SyI18nPatterns.push(
  [/^✍️ للمريض (\d+) موافقات علاج بانتظار توقيعه — أرسل له رابط البوابة أو افتحها له على جهاز العيادة$/, '✍️ The patient has $1 treatment consents awaiting signature — send them the portal link or open it for them on the clinic device'],
  [/^⚠️ أُنجز العلاج وموافقته «(.*)» لم تُوقَّع بعد$/, '⚠️ The treatment was completed and its consent «$1» is not signed yet']
);

/* ── M222: working hours & leave (employees page · payout form) ── */
Object.assign(window.SyI18nDict, {
  '🕘 الدوام والإجازات': '🕘 Hours & leave',
  '🕘 الدوام': '🕘 Working hours',
  '🏖 الإجازات والغياب': '🏖 Leave & absence',
  'دوام خاص بهذا الشخص': 'Own working hours for this person',
  'يتبع دوام العيادة المحدَّد في الإعدادات.': 'Follows the clinic hours set in Settings.',
  'دوام الطبيب: تنبيه عند حجز موعد له خارجه، ويحترمه الحجز الإلكتروني وبوابة المريض.': 'A dentist\'s hours: a warning when booking them outside those hours, and online booking and the patient portal respect them.',
  'حفظ الدوام': 'Save hours',
  'الرصيد السنوي (أيام)': 'Annual allowance (days)',
  'إجازة مدفوعة': 'Paid leave',
  'إجازة غير مدفوعة': 'Unpaid leave',
  'إجازة مرضية': 'Sick leave',
  'غياب': 'Absence',
  'مثلاً: سفر': 'e.g. travel',
  'إجازة الطبيب تُغلق تقويمه تلقائياً بحجز مغلق باسمه، ومواعيده ضمنها تبقى لتراجعها.': 'A dentist\'s leave closes their calendar automatically with a closed block in their name; their appointments inside it stay for you to review.',
  'تسجيل': 'Record',
  'تم حفظ الدوام ✓': 'Hours saved ✓',
  'صار يتبع دوام العيادة ✓': 'Now follows the clinic hours ✓',
  'اختر يوم دوام واحداً على الأقل، أو أوقف «دوام خاص» ليتبع دوام العيادة.': 'Pick at least one working day, or turn off «Own working hours» to follow the clinic hours.',
  'الدوام غير متاح بعد على هذا الحساب.': 'Working hours are not available on this account yet.',
  '⚠️ الدوام والإجازات غير متاحة بعد على هذا الحساب': '⚠️ Hours and leave are not available on this account yet',
  '⚠️ تعذّر التحميل — تحقّق من الاتصال وحاول ثانيةً': '⚠️ Could not load — check the connection and try again',
  'تُعدّ أيام الدوام فقط.': 'Only working days are counted.',
  'تُعدّ الأيام التقويمية (لا دوام محدَّد).': 'Calendar days are counted (no working hours set).',
  'لا إجازات ولا غيابات مسجَّلة.': 'No leave or absences recorded.',
  '📅 مغلق على التقويم': '📅 Closed on the calendar',
  'حجزٌ مغلق باسم الطبيب على التقويم': 'A closed block in the dentist\'s name on the calendar',
  'اختر نوع الإجازة.': 'Choose the leave type.',
  'أدخل تاريخ البداية والنهاية.': 'Enter the start and end dates.',
  'تاريخ النهاية قبل البداية.': 'The end date is before the start.',
  'المدّة أطول من سنة.': 'The period is longer than a year.',
  'لهذا الشخص إجازةٌ أو غيابٌ مسجَّل ضمن هذه الفترة.': 'This person already has leave or an absence recorded within this period.',
  'الإجازات غير متاحة بعد على هذا الحساب.': 'Leave is not available on this account yet.',
  'حذف الإجازة': 'Delete the leave',
  '⚠️ حُذفت الإجازة لكن الحجز المغلق بقي على التقويم — احذفه من صفحة المواعيد': '⚠️ The leave was deleted but the closed block is still on the calendar — delete it from the Appointments page',
  'تم حذف الإجازة ✓': 'Leave deleted ✓',
  '⚠️ تعذّر الحذف — تحقّق من الاتصال وحاول ثانيةً': '⚠️ Could not delete — check the connection and try again',
  '⚠️ الرصيد السنوي رقمٌ بين 0 و365': '⚠️ The annual allowance is a number between 0 and 365',
  'تم حفظ الرصيد السنوي ✓': 'Annual allowance saved ✓',
  '⚠️ تعذّر حفظ الرصيد — حاول ثانيةً': '⚠️ Could not save the allowance — try again',
  'الخصم مطبَّق على هذه الدفعة': 'The deduction is already applied to this payout',
  '⚠️ أدخل «راتب أساسي» بالتفصيل أولاً ليُخصم منه': '⚠️ Enter «Base salary» in the breakdown first so it can be deducted from',
  '⚠️ الخصم محسوب بعملة الراتب — عملة الدفعة مختلفة': '⚠️ The deduction is in the salary currency — the payout currency is different',
  /* 25/12/2026: the remainder from before the chosen period — its own line under the suggestion */
  'الباقي مضاف إلى هذه الدفعة': 'The remainder is already added to this payout',
  '⚠️ الباقي محسوب بعملة غير عملة الدفعة': '⚠️ The remainder is in a different currency from the payout',
  '⚠️ افتح «التفصيل» أولاً ليُضاف الباقي إلى بنوده': '⚠️ Open the breakdown first so the remainder goes under its own lines'
});
if (window.SyI18nPatterns) window.SyI18nPatterns.push(
  [/^🕘 الدوام والإجازات: (.*)$/, '🕘 Hours & leave: $1'],
  [/^أدخل وقت البداية والنهاية ليوم (.+)$/, 'Enter the start and end time for $1'],
  [/^نهاية دوام (.+) يجب أن تكون بعد بدايته\.$/, 'The end of $1 must be after its start.'],
  [/^المأخوذ هذه السنة: (\d+) (?:يوم|أيام) إجازة مدفوعة$/, 'Taken this year: $1 paid-leave days'],
  [/^المأخوذ هذه السنة: (\d+) · الباقي: (-?\d+) من (\d+)$/, 'Taken this year: $1 · Left: $2 of $3'],
  [/^(\d\d\/\d\d\/\d{4}) · (\d+) (?:يوم|أيام)$/, '$1 · $2 days'],
  [/^(\d\d\/\d\d\/\d{4}) ← (\d\d\/\d\d\/\d{4}) · (\d+) (?:يوم|أيام)$/, '$1 → $2 · $3 days'],
  [/^تم تسجيل (.+) ✓$/, '$1 recorded ✓'],
  [/^⚠️ سُجّلت الإجازة — للطبيب (\d+) موعد ضمنها: راجعها من صفحة المواعيد$/, '⚠️ Leave recorded — the dentist has $1 appointments inside it: review them on the Appointments page'],
  [/^سيُحذف سجلّ «(.*)» \((\d\d\/\d\d\/\d{4}) ← (\d\d\/\d\d\/\d{4})\) ويُفتح تقويم الطبيب في هذه الفترة\. متابعة؟$/, 'The «$1» record ($2 → $3) will be deleted and the dentist\'s calendar reopened for this period. Continue?'],
  [/^سيُحذف سجلّ «(.*)» \((\d\d\/\d\d\/\d{4}) ← (\d\d\/\d\d\/\d{4})\)\. متابعة؟$/, 'The «$1» record ($2 → $3) will be deleted. Continue?'],
  [/^تم خصم ([\d,.]+) (.+) من الراتب — راجع المبلغ قبل الحفظ$/, '$1 $2 deducted from the salary — review the amount before saving'],
  /* M295 · 25/12/2026: the payout suggestion of an employee whose salary account is open — the period's own figure, then each part it was made of */
  [/^💡 الاقتراح: ([\d,.]+) (\S+)(?: — اضغط لتطبيقه \((راتب الفترة − ما دُفع عنها|راتب \+ نسبة − ما دُفع منهما)\)| \((تم سداد كامل الفترة سابقاً|لا راتب مستحق عن هذه الفترة|لا يوجد إنتاج وتم سداد كامل الفترة)\)) (راتب الفترة من \d\d\/\d\d\/\d{4}: .+)$/, function (m, amt, cur, note, zero, rest) {
    var K = [['راتب الفترة من', 'Salary for the period from'], ['− دفعت عنها:', '− Paid for it:'], ['− غياب وإجازة غير مدفوعة:', '− Absence and unpaid leave:'], ['− خصومات:', '− Deductions:'],
             ['− مدفوع مقدّماً من قبل:', '− Paid ahead before it:'], ['− دُفع زيادةً عن فترة لاحقة:', '− Overpaid on a later period:'],
             ['مدفوع مقدّماً بعد نهاية هذه الفترة:', 'Paid ahead, past the end of this period:'],
             ['مدفوع عن فترة لاحقة ولم يُحسم هنا:', 'Paid for a later period, not taken off here:'], ['المستحقّ حتى اليوم:', 'Due as of today:'],
             ['⚠️ تعذّر تحميل الغياب أو الخصومات — الاقتراح لا يشملها، راجعه قبل الحفظ', '⚠️ Absences or deductions could not be loaded — the suggestion leaves them out, review it before saving']];
    var Z = { 'تم سداد كامل الفترة سابقاً': 'the period is already fully paid', 'لا راتب مستحق عن هذه الفترة': 'no salary is due for this period', 'لا يوجد إنتاج وتم سداد كامل الفترة': 'no work, and the period is fully paid' };
    rest = K.reduce(function (t, k) { return t.replace(k[0], k[1]); }, rest)
      .replace(/⚠️ دُفع من الراتب بـ(\S+) \(([\d,.]+) \S+\) ولم يُحسم هنا — عملته غير عملة الراتب/, '⚠️ $2 $1 of the salary was paid in another currency and is not taken off here');
    rest = rest.replace(/⚠️ باقٍ له من راتب سابق: ([\d,.]+) (\S+) — لم يدخل هنا، سجّله دفعة مستقلة ببند «راتب أساسي»/, '⚠️ Left from an earlier salary: $1 $2 — not included here, record it as a separate payment under “Base salary”')
      .replace(/نسبة الفترة ([\d,.-]+) (\S+) − مدفوع سابقاً ([\d,.]+) (\S+)/, 'Share for the period $1 $2 − already paid $3 $4')
      .replace(/حُسم منه ما دُفع له عن فترة لاحقة: /, 'Taken off the share: already paid for a later period ')
      .replace(/النسبة تغيّرت داخل الفترة \((.+?)\) — كل جلسة بنسبة تاريخها/, function (x, r) { return 'The share changed within the period (' + r.replace(/←/g, '→') + ') — each session at its own date\'s share'; });
    return '💡 Suggested: ' + amt + ' ' + cur + (zero ? ' (' + Z[zero] + ')' : ' — tap to apply it (' + (note.indexOf('+') > 0 ? 'salary + share − what was paid of them' : 'the period\'s salary − what was paid for it') + ')') + '\n' + rest.replace(/ (− |Paid ahead, past|Paid for a later|Due as of today|⚠️|Share for the period|Taken off the share|The share changed)/g, '\n$1');
  }],
  [/^➕ باقٍ له من قبل هذه الفترة: ([\d,.]+) (\S+) \(راتب ([\d,.]+) \+ نسبة ([\d,.]+)\) — اضغط لإضافته إلى المبلغ$/, '➕ Left from before this period: $1 $2 (salary $3 + share $4) — tap to add it to the amount'],
  [/^➕ باقٍ له من قبل هذه الفترة: ([\d,.]+) (\S+) — اضغط لإضافته إلى المبلغ$/, '➕ Left from before this period: $1 $2 — tap to add it to the amount'],
  [/^✓ أضيف الباقي من قبل هذه الفترة: ([\d,.]+) (\S+)$/, '✓ Added what was left from before this period: $1 $2'],
  [/^المبلغ أكبر من المستحق له حتى نهاية الفترة بـ ([\d,.]+) (\S+) — الزيادة تُسجَّل سلفة وتُحسم من دفعاته القادمة\. متابعة؟$/, 'The amount is $1 $2 more than what is owed to the end of the period — the extra is recorded as an advance and taken off the coming payouts. Continue?'],
  /* the leave line under the payout suggestion: day counts per kind, then (optionally) the suggested deduction */
  [/^🏖 أيام ضمن الفترة: (.+?)( — الغياب محسوم من الاقتراح)?(?: 💡 خصم مقترح: ([\d,.]+) (\S+) \((\d+)(?: من (\d+) يوم دوام بالشهر| (?:يوم|أيام))\) — اضغط لخصمه من الراتب)?$/, function (m, list, off, amt, cur, days, base) {
    var K = [['إجازة غير مدفوعة', 'unpaid leave'], ['إجازة مدفوعة', 'paid leave'], ['إجازة مرضية', 'sick leave'], ['غياب', 'absence']];
    var out = '🏖 Days within the period: ' + K.reduce(function (t, k) { return t.replace(k[0], k[1]); }, list);
    if (off) out += ' — the absence is already taken off the suggestion';
    if (amt) out += ' 💡 Suggested deduction: ' + amt + ' ' + cur + ' (' + days + (base ? ' of ' + base + ' working days in the month' : ' days') + ') — click to deduct it from the salary';
    return out;
  }],
  [/^خصم غياب\/إجازة غير مدفوعة: (\d+) (?:يوم|أيام) \(−([\d,.]+) (\S+)\)$/, 'Absence / unpaid-leave deduction: $1 days (−$2 $3)']
);

/* ── M225: the consent dialog on the patient card · sign on this device ── */
Object.assign(window.SyI18nDict, {
  '✍️ موافقة المريض مطلوبة': '✍️ Patient consent required',
  '✍️ التوقيع الآن على هذا الجهاز': '✍️ Sign now on this device',
  'تُفتح الموافقة ليقرأها المريض ويوقّعها هنا': 'The consent opens for the patient to read and sign here',
  '📱 إرسال رابط البوابة للمريض': '📱 Send the portal link to the patient',
  'يوقّعها من هاتفه': 'They sign it from their phone',
  '✍️ توقيع على هذا الجهاز': '✍️ Sign on this device',
  'تُفتح بوابة المريض على هذا الجهاز ليوقّع': 'Opens the patient portal on this device to sign',
  '⚠️ سُجّل العلاج منجزاً بلا موافقة موقَّعة — الموافقة تُوقَّع قبل التنفيذ: سجّله «مخطط» أولاً': '⚠️ The treatment was recorded as done with no signed consent — consent is signed before treatment: record it as «planned» first',
  '⚠️ المتصفح منع فتح النافذة — اسمح بالنوافذ المنبثقة لهذا الموقع، أو أرسل الرابط للمريض': '⚠️ The browser blocked the new tab — allow pop-ups for this site, or send the link to the patient',
  '❌ تعذّر فتح بوابة المريض': '❌ Could not open the patient portal'
});
if (window.SyI18nPatterns) window.SyI18nPatterns.push(
  [/^علاج «(.*)» \(السن ([^)]*)\) يحتاج موافقة المريض قبل التنفيذ\.$/, 'Treatment «$1» (tooth $2) needs the patient\'s consent before it is carried out.'],
  [/^علاج «(.*)» يحتاج موافقة المريض قبل التنفيذ\.$/, 'Treatment «$1» needs the patient\'s consent before it is carried out.'],
  [/^(\d+) علاجات تحتاج موافقة المريض قبل التنفيذ: (.*)\.$/, function (m, n, list) { return n + ' treatments need the patient\'s consent before they are carried out: ' + list.replace(/\(السن /g, '(tooth ').replace(/،/g, ',') + '.'; }],
  [/^ستُلغى الموافقة المعلَّقة «(.*)» ولن تظهر للمريض، ولا تُنشأ من جديد لهذا العلاج\. متابعة؟$/, 'The pending consent «$1» will be cancelled, will no longer show to the patient, and will not be created again for this treatment. Continue?']
);

/* ── ج1 (M226): السنُّ الزائد كسنٍّ مستقل — اسمُه بمكانه (بين سنّين · وحشي · دهليزي · حنكي/لساني)، منتقي المكان،
   إزالتُه ورسائلُها. المكانُ يُترجم بدالةٍ واحدة تقرؤها كلُّ الأنماط. ── */
(function () {
  var PL = '(بين \\d+ و\\d+|(?:وحشي|دهليزي|حنكي|لساني) \\d+)';
  function place(p) {
    var m = /^بين (\d+) و(\d+)$/.exec(p); if (m) return 'between ' + m[1] + ' and ' + m[2];
    m = /^(وحشي|دهليزي|حنكي|لساني) (\d+)$/.exec(p);
    return m ? ({ 'وحشي': 'distal to ', 'دهليزي': 'buccal to ', 'حنكي': 'palatal to ', 'لساني': 'lingual to ' })[m[1]] + m[2] : p;
  }
  function sup(p) { return 'supernumerary tooth ' + place(p); }
  function cap(s) { return s.charAt(0).toUpperCase() + s.slice(1); }
  Object.assign(window.SyI18nDict, {
    'سن زائد': 'Supernumerary tooth',
    'إزالة السن الزائد': 'Remove the supernumerary tooth',
    'رجوع للعلاجات': 'Back to treatments',
    'موجودٌ هنا': 'Already here',
    'قُلع — اضغط لإعادته': 'Extracted — tap to restore it',
    'سنٌّ زائد بين سنّين أو وراء آخر سن أو دهليزي/حنكي لهذا السن': 'A supernumerary tooth between two teeth, behind the last tooth, or buccal/palatal to this tooth',
    '🩺 السنُّ الزائد خارج الفحص الأولي — انقره بالوضع العادي': '🩺 Supernumerary teeth are outside the initial exam — click it in normal mode',
    /* ج2: أسبابُ رفض علاجٍ على السن الزائد (supTxRefusal — نافذةُ السن والفحصُ الأولي والتحديدُ المتعدد) */
    'السن الزائد لا يقبل جسراً ولا زرعة': 'a supernumerary tooth takes no bridge or implant',
    'السن الزائد لا يقبل علاجات موقع القلع': 'a supernumerary tooth takes no extraction-site treatment',
    'السن الزائد خارج الجهاز المتحرك': 'a supernumerary tooth is outside the removable denture',
    'التماس المفتوح بين سنَّين بالقوس': 'an open contact is between two arch teeth',
    'السن الزائد مقلوع': 'the supernumerary tooth is extracted',
    /* ج2: الاسمُ داخل نصٍّ مركّب («قلع • السن الزائد بين 12 و13/O») — كلُّ قطعةٍ عربية تُترجم وحدها */
    'السن الزائد بين': 'supernumerary tooth between', 'سن زائد بين': 'supernumerary tooth between', 'زائد بين': 'supernumerary between',
    'الزائد بين': 'supernumerary between', 'الزائد وحشي': 'supernumerary distal to', 'الزائد دهليزي': 'supernumerary buccal to', 'الزائد حنكي': 'supernumerary palatal to', 'الزائد لساني': 'supernumerary lingual to',
    'السن الزائد وحشي': 'supernumerary tooth distal to', 'سن زائد وحشي': 'supernumerary tooth distal to', 'زائد وحشي': 'supernumerary distal to',
    'السن الزائد دهليزي': 'supernumerary tooth buccal to', 'سن زائد دهليزي': 'supernumerary tooth buccal to', 'زائد دهليزي': 'supernumerary buccal to',
    'السن الزائد حنكي': 'supernumerary tooth palatal to', 'سن زائد حنكي': 'supernumerary tooth palatal to', 'زائد حنكي': 'supernumerary palatal to',
    'السن الزائد لساني': 'supernumerary tooth lingual to', 'سن زائد لساني': 'supernumerary tooth lingual to', 'زائد لساني': 'supernumerary lingual to',
    /* ج3 (M227): صندوقُ «أسنان زائدة» بفحص اللثة */
    '🦷 أسنان زائدة': '🦷 Supernumerary teeth', 'أسنان زائدة': 'Supernumerary teeth',
    'السن الزائد لا يدخل جدول القياسات — اكتب ملاحظتك عليه هنا (جيب، نزف، حركة…)': 'A supernumerary tooth is not in the measurement table — write your note on it here (pocket, bleeding, mobility…)',
    'لم يعد موجوداً': 'no longer present', 'ملاحظة…': 'Note…'
  });
  var R = function (s) { return new RegExp(s); };
  window.SyI18nPatterns.push(
    [R('^سن زائد ' + PL + '$'), function (m, p) { return cap(sup(p)); }],
    [R('^السن الزائد ' + PL + '$'), function (m, p) { return cap(sup(p)); }],
    [/^مكان السن الزائد حول السن (\d+)$/, 'Where is the supernumerary tooth around tooth $1'],
    /* ج3: حقلُ الملاحظة وسطرُ الفحص المقارَن به */
    [R('^ملاحظة سن زائد ' + PL + '$'), function (m, p) { return 'Note on the ' + sup(p); }],
    [/^كان \((.+)\):$/, 'Was ($1):'],
    /* ج2: ملخّصُ أسنان الأشعة «الأسنان: 12، زائد بين 12 و13» */
    [R('^الأسنان: ((?:\\d+|زائد ' + PL + ')(?:، (?:\\d+|زائد ' + PL + '))*)$'), function (m, list) { return 'Teeth: ' + list.split('، ').map(function (x) { var k = /^زائد (.+)$/.exec(x); return k ? 'supernumerary ' + place(k[1]) : x; }).join(', '); }],
    [R('^⚠️ السن الزائد ' + PL + ': (.+)$'), function (m, p, r) { var D = window.SyI18nDict; return '⚠️ ' + cap(sup(p)) + ': ' + (D[r] != null ? D[r] : r); }],
    [R('^🦷 (السن الزائد (?:لا يقبل جسراً ولا زرعة|لا يقبل علاجات موقع القلع|خارج الجهاز المتحرك|مقلوع)|التماس المفتوح بين سنَّين بالقوس)$'), function (m, r) { var D = window.SyI18nDict; return '🦷 ' + cap(D[r] || r); }],
    [R('^↩️ أُلغي تحديد السن الزائد ' + PL + ' \\((.+)\\)$'), function (m, p, q) { var D = window.SyI18nDict; return '↩️ ' + cap(sup(p)) + ' deselected (' + (D[q] != null ? D[q] : q) + ')'; }],
    [R('^✅ أُضيف سن زائد ' + PL + ' — انقره لتسجيل علاجاته$'), function (m, p) { return '✅ Added a ' + sup(p) + ' — click it to record its treatments'; }],
    [R('^✅ أُزيل سن زائد ' + PL + '$'), function (m, p) { return '✅ Removed the ' + sup(p); }],
    [R('^⚠️ يوجد سن زائد ' + PL + ' — واحدٌ بكل مكان$'), function (m, p) { return '⚠️ There is already a ' + sup(p) + ' — one per place'; }],
    [/^⚠️ لا يوجد هذا المكان حول السن (\d+)$/, '⚠️ This place does not exist around tooth $1'],
    [R('^إزالة سن زائد ' + PL + ' من المخطط؟(?: ويُزال معه ما وُثّق عليه من حالات \\((\\d+)\\)\\.)?$'), function (m, p, n) { return 'Remove the ' + sup(p) + ' from the chart?' + (n ? ' What was documented on it (' + n + ') is removed with it.' : ''); }],
    [R('^على سن زائد ' + PL + ' علاجاتٌ مسجّلة \\((\\d+)\\)\\. أزلها أولاً من نافذته، ثم أزل السن الزائد\\.$'), function (m, p, n) { return 'The ' + sup(p) + ' has recorded treatments (' + n + '). Remove them from its window first, then remove the supernumerary tooth.'; }]
  );
})();

/* ── مخطط اللثة (البيريو): الجدول · المؤشّرات · المقارنة · الإشعارات · الطباعة — كانت عربيةً بالواجهة الإنكليزية ── */
(function () {
  var D = window.SyI18nDict;
  function was(x) { return x ? ' (was ' + x + ')' : ''; }
  var DT = '(\\d{1,2}/\\d{1,2}/\\d{4}|\\d{4}-\\d{2}-\\d{2})', R = function (s) { return new RegExp(s); };   /* تاريخُ fmtD — لا يلتقط نصّاً عربياً آخر يبدأ بـ«مقابل» */
  Object.assign(D, {
    'عمق — دهليزي': 'Depth — Buccal', 'عمق — حنكي': 'Depth — Palatal', 'عمق — لساني': 'Depth — Lingual',
    'نزف — دهليزي': 'BOP — Buccal', 'نزف — حنكي': 'BOP — Palatal', 'نزف — لساني': 'BOP — Lingual',
    'انحسار — دهليزي': 'Recession — Buccal', 'انحسار — حنكي': 'Recession — Palatal', 'انحسار — لساني': 'Recession — Lingual',
    'تشعب (1-3) — أرحاء': 'Furcation (1-3) — Molars', 'الحركة (0-3)': 'Mobility (0-3)', 'التشعب': 'Furcation',
    '✕ إنهاء المقارنة': '✕ End comparison', 'لم يُقَس سابقاً': 'not measured before', 'جديد (لم يُقَس سابقاً)': 'New (not measured before)',
    'نزف جديد (لم يكن ينزف)': 'New bleeding (was not bleeding)', 'توقف النزف (كان ينزف)': 'Bleeding stopped (was bleeding)',
    'لا يوجد فحص أسبق للمقارنة': 'No earlier exam to compare with', '⚠️ حدّد تاريخ الفحص': '⚠️ Set the exam date',
    '✅ أُنشئ فحص اللثة': '✅ Perio exam created', '🗑 حُذف الفحص': '🗑 Exam deleted',
    'تعديلات غير محفوظة': 'Unsaved changes', 'لديك تعديلات غير محفوظة — تجاهلها والانتقال؟': 'You have unsaved changes — discard them and switch?',
    'تجاهل وانتقال': 'Discard and switch', 'لديك تعديلات غير محفوظة — المتابعة بدونها؟': 'You have unsaved changes — continue without them?', 'متابعة بدونها': 'Continue without them',
    '⚠️ يلزم تطبيق Migration 77 (مخطط اللثة)': '⚠️ Migration 77 (perio chart) must be applied',
    '⚠️ حُفظ الجسّ فقط — يلزم تطبيق Migration 93 لحفظ الانحسار والتشعب': '⚠️ Only probing was saved — Migration 93 must be applied to save recession and furcation',
    'حالة اللثة مستقرة مقارنة بالفحص السابق.': 'Gum condition is stable compared with the previous exam.',
    'نزف عند السبر (٪)': 'Bleeding on probing (%)', 'مواقع 4–5 مم': 'Sites 4–5 mm', 'مواقع ≥6 مم': 'Sites ≥6 mm', 'CAL ≥5 مم': 'CAL ≥5 mm',
    'في الجداول:': 'In the tables:', 'تحسّن (عمقٌ أقل) ·': 'improved (shallower) ·',
    '● نزف عند السبر · × سن مقلوع · القيم بالملم (أنسي · وسط · وحشي) · CAL = العمق + الانحسار (الانحسار الفارغ = 0) · التشعب على الأرحاء: 1=I · 2=II · 3=III · — لا ينطبق':
      '● bleeding on probing · × extracted tooth · values in mm (mesial · mid · distal) · CAL = depth + recession (empty recession = 0) · furcation on molars: 1=I · 2=II · 3=III · — not applicable'
  });
  window.SyI18nPatterns.push(
    /* المؤشّرات (وفي المقارنة «(كان …)») */
    [/^أسنان مفحوصة: (\d+)$/, 'Teeth examined: $1'],
    [/^نزف BOP: (\d+)٪(?: \(كان (\d+)٪\))?$/, function (m, a, b) { return 'BOP: ' + a + '%' + was(b ? b + '%' : ''); }],
    [/^مواقع ≥(\d)مم: (\d+)(?: \(كان (\d+)\))?$/, function (m, k, a, b) { return 'Sites ≥' + k + ' mm: ' + a + was(b); }],
    [/^CAL ≥5مم: (\d+)(?: \(كان (\d+)\))?$/, function (m, a, b) { return 'CAL ≥5 mm: ' + a + was(b); }],
    [R('^مقابل ' + DT + ':$'), 'vs $1:'],
    [R('^مقابل ' + DT + '( — .+)?$'), function (m, d, n) { return 'vs ' + d + (n || ''); }],
    [/^▼ تحسّن (\d+)$/, '▼ improved $1'],
    [/^▲ تراجع (\d+)$/, '▲ worse $1'],
    [/^· ثبات (\d+)(?: · نزف: توقّف (\d+) \/ جديد (\d+))?$/, function (m, s, a, b) { return '· same ' + s + (a != null ? ' · bleeding: stopped ' + a + ' / new ' + b : ''); }],
    [/^كان: (\d+)$/, 'Was: $1'],
    [/^كان: (\d+) — الآن فارغ$/, 'Was: $1 — now empty'],
    [/^كان (\d+)$/, 'was $1'],
    /* الإشعاراتُ والحوارات */
    [/^🔍 مقارنة بفحص (.+)$/, '🔍 Comparing with the exam of $1'],
    [/^حذف فحص (.+) نهائياً مع كل قياساته؟$/, 'Delete the exam of $1 permanently with all its measurements?'],
    [/^💾 حُفظ فحص اللثة \((\d+) سناً\)$/, function (m, n) { return '💾 Perio exam saved (' + n + (n === '1' ? ' tooth)' : ' teeth)'); }],
    [/^⚠️ تعذّر نسخ القيم: (.+)$/, '⚠️ Could not copy the values: $1'],
    /* طباعةُ المقارنة */
    [R('^مقارنة: ' + DT + ' ← ' + DT + '$'), 'Comparison: $1 → $2'],
    [/^تحسّنت حالة اللثة: نقص عمق الجيب في (\d+) موقعاً(?:، وزاد في (\d+))?\.$/, function (m, a, b) { return 'Gums improved: pocket depth decreased at ' + a + ' site(s)' + (b ? ', and increased at ' + b : '') + '.'; }],
    [/^تحتاج اللثة متابعة: زاد عمق الجيب في (\d+) موقعاً(?:، ونقص في (\d+))?\.$/, function (m, a, b) { return 'Gums need follow-up: pocket depth increased at ' + a + ' site(s)' + (b ? ', and decreased at ' + b : '') + '.'; }],
    [/^تراجع \(عمقٌ أكبر\) — مقابل فحص (.+)$/, 'worse (deeper) — vs the exam of $1']
  );
})();

/* ── بطاقة المريض: حالاتٌ فارغة بقيت عربية بالواجهة الإنكليزية (وجدها مسحُ البيريو 25/11) ── */
Object.assign(window.SyI18nDict, {
  'مراسلة المريض عبر WhatsApp': 'Message the patient on WhatsApp',
  'لا يوجد موعد قادم': 'No upcoming appointment', 'لم يُحجز له أي موعد بعد': 'No appointment booked yet', '📅 حجز موعد': '📅 Book an appointment',
  'لا توجد مواعيد لهذا المريض بعد': 'No appointments for this patient yet',
  'الجلسات المسجّلة بلا موعد تظهر بتبويب الجلسات.': 'Sessions recorded without an appointment appear in the Sessions tab.',
  'لا توجد أحداث بعد لهذا المريض': 'No events for this patient yet',
  'ابدأ بتسجيل جلسة، موعد، أو دفعة من التبويبات الأخرى': 'Start by recording a session, an appointment or a payment from the other tabs'
});

/* ── 25/11 (بند 15): تعديلُ ملاحظة الجلسة من بطاقة المريض — ويعمل بلا اتصال ── */
Object.assign(window.SyI18nDict, {
  'ملاحظة الجلسة': 'Session note', 'اكتب ملاحظة الجلسة…': 'Write the session note…', 'تعديل الملاحظة': 'Edit the note',
  '🔒 حسابك غير نشط — لا يمكن تعديل الجلسات': '🔒 Your account is inactive — sessions cannot be edited',
  '✅ حُفظت ملاحظة الجلسة': '✅ Session note saved', '✅ حُذفت ملاحظة الجلسة': '✅ Session note removed', '⚠️ تعذّر حفظ الملاحظة': '⚠️ Could not save the note',
  'تعديل ملاحظة جلسة': 'Session note edit', 'عُدّلت ملاحظة الجلسة من جهاز آخر بعد تعديلك': 'The session note was edited on another device after your edit',
  'حُذفت الجلسة من جهاز آخر': 'The session was deleted on another device', 'تعديل جلسة': 'Edit session'
});
window.SyI18nDict['تبقى ملاحظة الجلسة كما هي على الخادم'] = 'The session note stays as it is on the server';

/* ── M228: per-employee permissions (employees page) ── */
Object.assign(window.SyI18nDict, {
  'الصلاحيات': 'Permissions',
  'طبيب': 'Dentist',
  'موظف آخر': 'Other staff',
  'مخصّص': 'Custom',
  'للمالك فقط': 'Owner only',
  'إجراءات حساسة': 'Sensitive actions',
  'أرشيف الأشعة والصور السريرية': 'X-ray archive and clinical photos',
  'حذف مريض': 'Delete a patient',
  'الصفحة المُطفأة تختفي من القائمة الجانبية على جهاز الموظف، وإن فُتح رابطها مباشرةً تظهر شاشة 🔒. يصل التغيير فوراً ويُسجَّل في سجل النشاطات.': 'A page switched off disappears from the side menu on the staff member\'s device, and opening its link directly shows the 🔒 screen. The change applies right away and is recorded in the activity log.',
  'صلاحية واحدة مخصّصة عن الدور': 'One permission customised from the role',
  'الصلاحيات غير متاحة بعد على هذا الحساب': 'Permissions are not available on this account yet',
  'الصلاحيات غير متاحة بعد على هذا الحساب.': 'Permissions are not available on this account yet.',
  'تعذّر الحفظ — تحقّق من الاتصال وحاول ثانيةً.': 'Could not save — check the connection and try again.',
  'تعرض هذه الصفحة دفعاتك أنت فقط.': 'This page shows only your own payouts.',
  /* M230: the accountant employee type */
  'محاسب': 'Accountant', 'المحاسب': 'Accountant', 'للمالك والمحاسب': 'Owner and accountant only',
  'إيراد اليوم وملخّص أمس': "Today's revenue and yesterday's summary"
});
if (window.SyI18nPatterns) window.SyI18nPatterns.push(
  [/^🛡️ الصلاحيات: (.*)$/, '🛡️ Permissions: $1'],
  [/^✓ حُفظت صلاحيات (.*)$/, '✓ Permissions saved for $1'],
  [/^🛡️ (\d+) صلاحيات مخصّصة عن الدور$/, '🛡️ $1 permissions customised from the role'],
  [/^تبدأ من صلاحيات الدور \((.+?)\) — صلاحية واحدة مخصّصة$/, 'Starts from the role\'s permissions ($1) — one customised'],
  [/^تبدأ من صلاحيات الدور \((.+?)\) — (\d+) صلاحيات مخصّصة$/, 'Starts from the role\'s permissions ($1) — $2 customised'],
  [/^تبدأ من صلاحيات الدور \((.+?)\)$/, 'Starts from the role\'s permissions ($1)']
);

/* ── 25/11: بطاقة المريض بالإنجليزية — خطةُ العلاج وجدولُ الجلسات والمدفوعات والسجلّ وأقسامُها الفارغة
   (وجدها مسحُ البطاقة بالمتصفح · SyI18n.missing). أسماءُ العلاجات والمخابر والأطباء بياناتُ العيادة: تبقى كما هي. ── */
(function () {
  var D = window.SyI18nDict, R = function (s) { return new RegExp(s); };
  function cnt(n, one, many) { return n + ' ' + (String(n) === '1' ? one : many); }
  var L3 = { 'أ': 'A', 'ب': 'B', 'ج': 'C' };
  Object.assign(D, {
    /* خطةُ العلاج: الزيارات والمراحل والبدائل */
    '🗓️ زيارات الخطة': '🗓️ Plan visits', 'بلا زيارة بعد': 'No visit yet', '➕ زيارة': '➕ Visit', '🔗 موعد قائم': '🔗 Existing appointment',
    'ربط بنود هذه المجموعة بموعدٍ قائم للمريض': "Link this group's items to one of the patient's existing appointments",
    'المرحلة الأولى': 'Stage 1', 'المرحلة الثانية': 'Stage 2', 'المرحلة الثالثة': 'Stage 3', 'بلا مرحلة': 'No stage', 'غير مصنّفة': 'Unsorted',
    'ترتيب / بديل': 'Order / alternative', 'المرحلة (ترتيب التنفيذ) والبديل (خيار للمريض) — اضغط للتعديل': "Stage (order of work) and alternative (the patient's choice) — tap to edit",
    /* جدولُ الجلسات */
    '🥽 مخبر': '🥽 Lab', 'غير مدفوع': 'Unpaid', 'لهذه الجلسة طلب مخبر مرتبط': 'This session has a linked lab order',
    'إكمال هذا العلاج (تحويل من مخطّط إلى منجز)': 'Complete this treatment (planned → done)',
    'لم يُوزَّع على هذه الجلسة أي مبلغ بعد': 'No amount has been allocated to this session yet',
    'طلب المخبر أُنشئ ولم يُرسل بعد': 'The lab order was created but not sent yet', '📝 مسودّة مخبر': '📝 Lab draft',
    'الموعد المرتبط أُلغي أو فات أو انتهى دون إنجاز هذا البند — البند بلا زيارة ويُجدوَل من جديد': 'The linked appointment was cancelled, missed or ended without this item being done — the item has no visit and is scheduled again',
    '📅 موعد منتهٍ': '📅 Appointment ended', 'غير مُرسَل': 'Not sent', '(سجل الجلسات)': '(sessions log)',
    /* المدفوعاتُ ورأسُ البطاقة */
    'مخطط (لم يُنجز)': 'Planned (not done)', 'غير محتسب ضمن الرصيد': 'Not counted in the balance', '⚠️ على المريض': '⚠️ Owed by the patient', 'على المريض': 'Owed by the patient',
    '⚠️ على المريض ل.س': '⚠️ Owed by the patient (SYP)', '⚠️ على المريض $': '⚠️ Owed by the patient ($)',
    'مبلغ الجلسات المخططة التي لم تُنجز بعد — تقدير لا يدخل ضمن رصيد المريض': "The value of planned sessions not done yet — an estimate, not part of the patient's balance",
    'المبلغ المستحق على المريض من قيمة العلاجات التي تمت': 'What the patient owes for the treatments done',
    'المبلغ المستحق على المريض من قيمة العلاجات': 'What the patient owes for treatments',
    'توزيع هذه الدفعة على الجلسات': 'Allocate this payment to sessions', '✏️ توزيع': '✏️ Allocate',
    'حسابان بعملتين منفصلتين — لا يُجمعان. التفصيل بتبويب المدفوعات.': 'Two accounts in two separate currencies — not added together. Details in the Payments tab.',
    /* الأقسامُ الفارغة */
    '🩻 الأشعة': '🩻 X-rays', '📄 مستندات': '📄 Documents',
    'لا توجد ملفات بعد — ارفع أول صورة أشعة أو مستند.': 'No files yet — upload the first X-ray or document.',
    'لا توجد روشتات بعد — أنشئ أول روشتة لهذا المريض.': 'No prescriptions yet — create the first one for this patient.',
    'لا تعليمات لهذا المريض بعد — أنشئ أول تعليمات.': 'No instructions for this patient yet — create the first ones.',
    'لا مراسلات بعد — كل ما تُرسله لهذا المريض من زر «واتساب» (روشتة · تعليمات · خطة · تذكير…) يُسجَّل هنا بتاريخه ونصّه.': 'No messages yet — everything you send this patient with the «WhatsApp» button (prescription · instructions · plan · reminder…) is logged here with its date and text.',
    'لا توجد عمليات مسجَّلة على هذا المريض بعد': 'No actions logged for this patient yet',
    /* نافذةُ «ترتيب / بديل» */
    /* «المرحلة» · «بديل» · حرفُ الخيار كلماتٌ مفردة ملتبسة: إنجليزيتُها بـdata-en بموضعها (pp-plan.js) لا هنا */
    /* شريطُ «خيارات الخطة» */
    '🔀 خيارات الخطة': '🔀 Plan options', '⏳ بانتظار قرار المريض': "⏳ Waiting for the patient's decision",
    'بدائلُ يختار المريض واحداً منها — اضغط «اعتماد» على ما وافق عليه': 'Alternatives the patient chooses one of — press «Adopt» on the one they agreed to',
    '١ ضع البدائل (شريحة «بديل» بصفّ البند) · ٢ اعتمد ما اختاره المريض · ٣ رتّب المعتمد بالمراحل وجدوِله بالزيارات': "1 set the alternatives (the «Alternative» chip on the item's row) · 2 adopt the patient's choice · 3 order what was adopted in stages and schedule it in visits",
    '١ بدائل ← ٢ اعتماد ← ٣ ترتيب وزيارات': '1 Alternatives → 2 Adopt → 3 Order & visits',
    'المشترك + بنود هذا الخيار': "The shared items + this option's items", 'اعتماد هذا الخيار وحذف بنود الخيارات الأخرى المخطّطة': "Adopt this option and delete the other options' planned items",
    'مشترك': 'Shared', 'مع كل الخيارات — يُنفَّذ أيّاً كان المعتمد': 'With every option — done whichever is adopted', 'الإجمالي': 'Total',
    'إجمالي كل خيار = البنود المشتركة + بنوده · البنود البديلة لا تُجدوَل ولا تدخل الزيارات قبل الاعتماد · لنقل بندٍ بين الخيارات: شريحة «ترتيب / بديل» بصفّه.': "Each option's total = the shared items + its own · alternative items are not scheduled or added to visits before adoption · to move an item between options: the «Order / alternative» chip on its row.",
    'بنود مشتركة بكل الخيارات — تُنفَّذ أيّاً كان الخيار المعتمد': 'Items shared by every option — done whichever option is adopted',
    'الرقم أعلاه يجمع كل البدائل؛ الفعلي = إجمالي الخيار المعتمد': 'The figure above adds up every alternative; the real one = the adopted option\'s total',
    'بديلٌ ضمن خيارات الخطة': 'An alternative within the plan options', 'الخيار أ': 'Option A', 'الخيار ب': 'Option B', 'الخيار ج': 'Option C',
    'مشترك بكل الخيارات': 'Shared by all options',
    'ترتيب التنفيذ داخل الخطة — المرحلة الأولى تُنفَّذ أولاً': 'Order of work within the plan — stage 1 is done first',
    'خيارٌ بديل يختار المريض واحداً منها — «—» = بند مشترك بكل الخيارات': 'Alternatives the patient chooses one of — «—» = an item shared by all options',
    /* نافذةُ زيارة الخطة */
    'ⓘ اختر العلاجات المخطّطة لربطها بالموعد. الربط يحدث تلقائياً عند الضغط على "حفظ الموعد".': 'ⓘ Choose the planned treatments to link to the appointment. They are linked when you press "Save appointment".',
    'سيُربط': 'Will be linked', 'إزالة من القائمة': 'Remove from the list',
    /* تأكيدُ إكمال العلاج */
    'تأكيد إكمال العلاج': 'Confirm completing the treatment',
    'سيتم تحويل الحالة من "مخطّط" إلى "منجز".': 'The status will change from "planned" to "done".',
    /* محرّرُ توزيع الدفعة */
    '💵 إجمالي الدفعة': '💵 Payment total', '📊 الإجمالي الموزّع:': '📊 Total allocated:', '💼 سيغطّي علاجاً منجَزاً:': '💼 Will cover completed treatment:', '💵 المجموع الكلي:': '💵 Grand total:',
    '✓ مسددة بالكامل من دفعات أخرى': '✓ Fully paid by other payments', 'العلاجات': 'Treatments',
    'لا تستقبل توزيعاً — الفائض يُحفَظ رصيداً مقدّماً وينتقل إليها تلقائياً عند الإكمال': 'Takes no allocation — any surplus is kept as credit and moves to it automatically when it is completed'
  });
  window.SyI18nPatterns.push(
    [/^م([1-9])$/, 'S$1'],                                   /* شارةُ المرحلة بصفّ الجلسة */
    [/^(🗓️ )?زيارة (\d+)$/, function (m, e, n) { return (e || '') + 'Visit ' + n; }],
    [/^(\d+) بند · ([\d,.]+) (ل\.س|\$)$/, function (m, n, a, c) { return cnt(n, 'item', 'items') + ' · ' + a + ' ' + (c === '$' ? '$' : 'SYP'); }],
    [/^↩︎ (\d+) بند كان مربوطاً بموعدٍ أُلغي أو فات أو انتهى دون إنجازه — عاد «بلا زيارة» ليُجدوَل من جديد\.$/, function (m, n) { return '↩︎ ' + cnt(n, 'item was', 'items were') + ' linked to an appointment that was cancelled, missed or ended without it — back to «No visit» to be scheduled again.'; }],
    [/^🔬 (\d+) طلب مخبر مفتوح — اضغط للعرض$/, function (m, n) { return '🔬 ' + cnt(n, 'open lab order', 'open lab orders') + ' — tap to view'; }],
    [/^دفعة: ([\d,.]+) (ل\.س|\$)$/, function (m, a, c) { return 'Payment: ' + a + ' ' + (c === '$' ? '$' : 'SYP'); }],
    /* سطرُ السجلّ «العلاج — السن N»: اسمُ العلاج بيانٌ يبقى، والسنُّ يُترجم */
    [/^(.+) — (?:السن|سن) (\d+)$/, '$1 — tooth $2'],
    [/^(.+) \(س (\d+)\)$/, '$1 (t. $2)'],
    [/^(.+) • (?:السن|سن) (\d+)(?: \((.+)\))?$/, function (m, t, n, sf) { return t + ' • tooth ' + n + (sf ? ' (' + (D[sf] != null ? D[sf] : sf) + ')' : ''); }],
    [/^(.+) • سن زائد (بين (\d+) و(\d+)|(وحشي|دهليزي|حنكي|لساني) (\d+))(?: \((.+)\))?$/, function (m, t, pl, a, b, w, h, sf) {
      var where = a ? 'between ' + a + ' and ' + b : ({ 'وحشي': 'distal to ', 'دهليزي': 'buccal to ', 'حنكي': 'palatal to ', 'لساني': 'lingual to ' })[w] + h;
      return t + ' • supernumerary tooth ' + where + (sf ? ' (' + (D[sf] != null ? D[sf] : sf) + ')' : ''); }],
    [/^🗓️ زيارة جديدة — (المرحلة الأولى|المرحلة الثانية|المرحلة الثالثة|بلا مرحلة)$/, function (m, ph) { return '🗓️ New visit — ' + D[ph]; }],
    [/^للمريض موعدٌ قادم: (.+)$/, 'The patient has an upcoming appointment: $1'],
    [/^(\d+) علاج سيُربط • ([\d,.]+) (ل\.س|\$)$/, function (m, n, a, c) { return cnt(n, 'treatment', 'treatments') + ' to link • ' + a + ' ' + (c === '$' ? '$' : 'SYP'); }],
    [/^العلاج: (.+)$/, 'Treatment: $1'],
    [/^خيار ([أبج])$/, function (m, o) { return 'Option ' + ({ 'أ': 'A', 'ب': 'B', 'ج': 'C' })[o]; }],
    [/^(✓ )?اعتماد (?:الخيار )?([أبج](?: أو [أبج])*)$/, function (m, c, o) { return (c || '') + 'Adopt option ' + o.replace(/ أو /g, ' or ').replace(/[أبج]/g, function (x) { return L3[x]; }); }],   /* مراجعة ج2: «اعتماد أ أو ب» للقلع المشترك */
    [/^(\d+) (بند|بنود)$/, function (m, n) { return cnt(n, 'item', 'items'); }],
    [/^\+ (\d+) (?:بند مشترك|بنود مشتركة) \(أدناه\)$/, function (m, n) { return '+ ' + cnt(n, 'shared item', 'shared items') + ' (below)'; }],
    [/^🔀 (\d+) بند ضمن خيارات بديلة لم يُعتمد أيٌّ منها بعد — لا يُجدوَل إلا المعتمد: اضغط «اعتماد» على الخيار الذي وافق عليه المريض أعلاه فتنتقل بنوده إلى هنا\.$/, function (m, n) { return '🔀 ' + cnt(n, 'item is', 'items are') + ' in alternative options none of which is adopted yet — only the adopted one is scheduled: press «Adopt» above on the option the patient agreed to and its items move here.'; }],
    [/^🔀 يضمّ بدائل — (.+)$/, function (m, rest) { return '🔀 Includes alternatives — ' + rest.replace(/^الفعلي من ([\d,.]+) إلى ([\d,.]+)$/, 'actual $1 to $2').replace(/^الفعلي ([\d,.]+)$/, 'actual $1').replace(/([أبج]):/g, function (x, o) { return L3[o] + ':'; }); }],   /* ج2: «الفعلي من … إلى …» */
    [/^🔀 هذا البند من «الخيار ([أبج])» — إنجازُه يعني اعتماد هذا الخيار\.$/, function (m, o) { return '🔀 This item belongs to «Option ' + L3[o] + '» — completing it adopts that option.'; }],
    [/^سيُحذف (\d+) بند مخطّط من الخيارات الأخرى:$/, function (m, n) { return cnt(n, 'planned item', 'planned items') + ' from the other options will be deleted:'; }],
    [/^– (.+) \((?:سن|السن) (\d+)\) \[([أبج])\]$/, function (m, t, n, o) { return '– ' + t + ' (tooth ' + n + ') [' + L3[o] + ']'; }],
    [/^أُنجز بندٌ من «الخيار ([أبج](?: أو [أبج])*)» من صفحة المواعيد والبدائل ما زالت مخطّطة — اعتمد الخيار لإزالتها وتحديث المخطط\.$/, function (m, o) { return 'An item of «Option ' + o.replace(/ أو /g, ' or ').replace(/[أبج]/g, function (x) { return L3[x]; }) + '» was completed from the appointments page while the alternatives are still planned — adopt the option to remove them and update the chart.'; }],
    [/^أُنجزت بنودٌ من خيارين مختلفين \((.+)\) — راجع الخطة واعتمد الخيار الصحيح\.$/, function (m, l) { return 'Items of two different options were completed (' + l.replace(/[أبج]/g, function (o) { return L3[o]; }).replace(/ و/g, ' and ') + ') — review the plan and adopt the right option.'; }],
    [/^بندٌ بديل — لا يُجدوَل ولا يدخل الزيارات قبل اعتماد الخيار ([أبج])$/, function (m, o) { return 'An alternative item — not scheduled and not in visits until option ' + ({ 'أ': 'A', 'ب': 'B', 'ج': 'C' })[o] + ' is adopted'; }],
    [/^التكلفة: ([\d,.]+) (ل\.س|\$)$/, function (m, a, c) { return 'Cost: ' + a + ' ' + (c === '$' ? '$' : 'SYP'); }],
    [/^(\d{1,2}\/\d{1,2}\/\d{4}) • متبقي على الجلسة:$/, '$1 • left on the session:'],
    [/^([\d,.]+) من ([\d,.]+) (ل\.س|\$)$/, function (m, a, b, c) { return a + ' of ' + b + ' ' + (c === '$' ? '$' : 'SYP'); }]
  );
})();

/* ── 27/11/2026 · M229: صفُّ «بوابة المريض» بالبطاقة وصلاحيتُه (30 يوماً · تاريخ · دائمة) + طلبُ الموعد من البوابة بصفحة المواعيد ── */
Object.assign(window.SyI18nDict, {
  'نشط حتى': 'Active until',
  'نشط — دائم': 'Active — permanent',
  'إعادة الإرسال': 'Resend',
  'نسخ الرابط': 'Copy link',
  'تجديد': 'Renew',
  'إيقاف': 'Stop',
  'رابط جديد': 'New link',
  'تجديد وإرسال': 'Renew and send',
  'انتهت صلاحية الرابط': 'Link expired',
  'أُوقف الرابط': 'Link stopped',
  'إيقاف الرابط فوراً — لن يفتح عند المريض': 'Stop the link now — it will no longer open for the patient',
  'تغيير الصلاحية: 30 يوماً · تاريخ محدد · دائمة': 'Change validity: 30 days · a set date · permanent',
  'تم نسخ رابط البوابة': 'Portal link copied',
  'تم نسخ رسالة البوابة': 'Portal message copied', 'نسخ رابط البوابة': 'Copy the portal link', 'ماذا تريد أن تنسخ؟': 'What do you want to copy?',
  'الرسالة كاملة': 'The full message', 'التعريف بالعيادة وما يجده المريض في بوابته، ثم الرابط': 'Who the clinic is and what the patient finds in the portal, then the link',
  'الرابط وحده': 'The link only', 'بلا أي شرح': 'With no explanation',
  'صلاحية رابط البوابة': 'Portal link validity',
  'إلى متى يبقى الرابط يعمل عند المريض؟ تستطيع إيقافه بأي وقت.': 'How long should the link keep working for the patient? You can stop it any time.',
  '30 يوماً': '30 days',
  'حتى تاريخ أختاره': 'Until a date I choose',
  'يعمل حتى نهاية اليوم الذي تحدّده': 'Works until the end of the day you set',
  'لا تنتهي — حتى توقفها أنت': 'Never expires — until you stop it',
  'آخر يوم يعمل فيه الرابط': 'Last day the link works',
  'اختر التاريخ — يبقى الرابط صالحاً حتى نهاية ذلك اليوم.': 'Pick the date — the link stays valid until the end of that day.',
  'اختر تاريخاً صحيحاً بعد اليوم': 'Pick a valid date after today',
  'جُدّد الرابط حتى': 'Link renewed until',
  'صار الرابط دائماً — حتى توقفه': 'The link is now permanent — until you stop it',
  'من البوابة': 'From the portal',
  'طلب من بوابة المريض — مربوط ببطاقته': 'Request from the patient portal — linked to their card'
});
window.SyI18nPatterns.push(
  [/^🔐 من بوابة المريض — سيُربط الموعد ببطاقته: (.+)$/, '🔐 From the patient portal — the appointment will be linked to their card: $1']
);

/* ═══ 27/11 — «التشخيص ← العلاج» (نافذة السن · بطاقة ملخّص السن · الفحص الأولي · سطر التشخيص بالجلسات).
   أسماءُ مكتبة التشخيصات والحالات تُترجَم هنا (كانت تبقى عربية)، والأسطرُ المركّبة «اسم — موضع» بأنماط.
   مفتاحٌ موجودٌ مسبقاً لا يُستبدل. أسماءُ علاجات العيادة بياناتٌ تمرّ كما هي. ═══ */
(function () {
  var D = window.SyI18nDict, P = window.SyI18nPatterns;
  function add(o) { Object.keys(o).forEach(function (k) { if (D[k] == null) D[k] = o[k]; }); }
  function tr(x) { x = String(x == null ? '' : x).trim(); return D[x] != null ? D[x] : x; }
  var NAMES = {
      "كسر": "Fracture",
      "حساسية عاجية": "Dentin hypersensitivity",
      "قلح": "Calculus",
      "انحسار لثوي": "Gingival recession",
      "خراج": "Abscess",
      "جذر متبقٍّ (بقايا جذر)": "Retained root",
      "انطمار": "Impaction",
      "بقعة بيضاء (إزالة تمعدن)": "White spot (demineralisation)",
      "تماس مفتوح (فراغ بين سنّين)": "Open contact (gap between teeth)",
      "غير بازغ": "Unerupted",
      "تسوس (نخر)": "Caries (decay)",
      "التهاب لب ردود (عكوس)": "Reversible pulpitis",
      "التهاب لب غير ردود": "Irreversible pulpitis",
      "تموّت لب": "Pulp necrosis",
      "التهاب حول ذروي": "Apical periodontitis",
      "إصابة مفترق الجذور (درجة I)": "Furcation involvement (grade I)",
      "إصابة مفترق الجذور (درجة II)": "Furcation involvement (grade II)",
      "إصابة مفترق الجذور (درجة III)": "Furcation involvement (grade III)",
      "تآكل (سحل / تآكل حمضي)": "Wear (attrition / erosion)",
      "انزياح / ميلان": "Drift / tipping"
  };
  add(NAMES);
  add({
      "تشخيص · علاج · كلفة": "Diagnosis · treatment · cost",
      "التشخيص": "Diagnosis",
      "التشخيص:": "Diagnosis:",
      "الكلفة": "Cost",
      "لم يُحدَّد بعد": "Not chosen yet",
      "بلا تشخيص مسجَّل": "No diagnosis recorded",
      "عولج": "Treated",
      "＋ اختر علاج هذا التشخيص": "＋ Choose a treatment for this diagnosis",
      "🔬 التشخيص:": "🔬 Diagnosis:",
      "تشخيص السن (سبب العلاج)": "Tooth diagnosis (the reason for treatment)",
      "🩺 حالة سريرية:": "🩺 Clinical finding:",
      "حالة سريرية:": "Clinical finding:",
      "حالة سريرية": "Clinical finding",
      "حالات سريرية (توثيق بلا تكلفة)": "Clinical findings (recorded with no cost)",
      "إلغاء الربط": "Unlink",
      "تشخيصٌ آخر على السن:": "Another diagnosis on this tooth:",
      "🔬 هل هذا علاجٌ لتشخيصٍ مسجَّل؟": "🔬 Is this the treatment for a recorded diagnosis?",
      "💡 العلاج المناسب لهذا التشخيص": "💡 Suitable treatment for this diagnosis",
      "📍 موضع التشخيص": "📍 Diagnosis site",
      "حفظ التشخيص": "Save diagnosis",
      "حفظ التشخيص ومتابعة العلاج ←": "Save diagnosis and continue to treatment →",
      "متابعة إلى العلاج ←": "Continue to treatment →",
      "اختر الحالة (موجود / مراقبة)": "Choose the status (existing / watch)",
      "اختر العلاج أو التشخيص أو الحالة السريرية": "Choose the treatment, diagnosis or clinical finding",
      "انقر الأسطح على المخطط": "Click the surfaces on the chart",
      "— توثيقٌ على المخطط فقط: بلا علاجٍ ولا كلفة ولا سطرٍ بالحساب.": "— recorded on the chart only: no treatment, no cost and no account line.",
      "حالةٌ سريرية للتوثيق فقط — بلا علاجٍ ولا تكلفة ولا سطرٍ بالحساب.": "A clinical finding is for the record only — no treatment, no cost and no account line.",
      "تُسجَّل": "It is recorded",
      "حيث نقرت": "where you clicked",
      ": القلحُ والانحسارُ والبقعةُ والتآكلُ على السطح المنقور، و«التماس المفتوح» على الإنسي أو الوحشي، و«غير بازغ» للسن كاملاً.": ": calculus, recession, white spot and wear on the clicked surface, «open contact» on the mesial or distal, and «unerupted» for the whole tooth.",
      "التشخيص هو سببُ العلاج.": "The diagnosis is the reason for the treatment.",
      "سجّله ثم اختر علاجه، فيظهران معاً على السن وبخطة العلاج مع الكلفة.": "Record it, then choose its treatment — both show together on the tooth and in the treatment plan with the cost.",
      "التسوّسُ والكسرُ والحساسيةُ على": "Caries, fracture and sensitivity go on",
      "السطح المنقور": "the clicked surface",
      "· تشخيصُ اللب": "· a pulpal diagnosis",
      "للسن كاملاً": "on the whole tooth",
      "· الخراجُ والالتهابُ حول الذروي": "· abscess and apical periodontitis",
      "على الجذر المنقور": "on the clicked root",
      "— ويُسجَّل اللبّي وحول الذروي معاً للسن نفسه.": "— a pulpal and an apical diagnosis are recorded together for the same tooth.",
      "اختر علاجاً لتنتقل إلى تخطيطه مباشرةً مربوطاً بهذا التشخيص — أو احفظ التشخيص وحده وحدّد علاجه لاحقاً.": "Choose a treatment to go straight to planning it, linked to this diagnosis — or save the diagnosis alone and choose its treatment later.",
      "اختر علاجاً لتنتقل إلى تخطيطه مباشرةً مربوطاً بهذا التشخيص.": "Choose a treatment to go straight to planning it, linked to this diagnosis.",
      "لا علاجَ مقترحاً متاحاً على هذا السن — اختر العلاج من قائمة العلاجات واربطه بالتشخيص.": "No suggested treatment is available on this tooth — choose the treatment from the treatments list and link it to the diagnosis.",
      "لا علاجَ مقترحاً متاحاً على هذا السن — احفظ التشخيص ثم اختر العلاج من قائمة العلاجات.": "No suggested treatment is available on this tooth — save the diagnosis, then choose the treatment from the treatments list.",
      "تشخيص — يُربط بعلاجه": "Diagnosis — linked to its treatment",
      "🔬 تشخيص — يُسجَّل بلا تكلفة، وتكلفتُه على علاجه": "🔬 Diagnosis — recorded with no cost; the cost is on its treatment",
      "يزيل هذا التشخيص وحدَه — لا يمسّ العلاجات ولا غيرَه": "Removes this diagnosis only — treatments and everything else stay",
      "الجذر": "Root",
      "الجذر الإنسي": "Mesial root",
      "الجذر الوحشي": "Distal root",
      "الجذر الدهليزي": "Buccal root",
      "الجذر الحنكي": "Palatal root",
      "الجذر الدهليزي الإنسي": "Mesiobuccal root",
      "الجذر الدهليزي الوحشي": "Distobuccal root",
      "كل الجذور": "All roots",
      "بين الجذور": "Between the roots",
      "🔬 إصابة مفترق الجذور تُسجَّل على سنٍّ متعدّد الجذور (الأرحاء والضاحك الأول العلوي)": "🔬 Furcation involvement is recorded on a multi-rooted tooth (molars and the upper first premolar)"
  });
  function esc(s) { return s.replace(/[.*+?^${}()|[\]\\\/]/g, '\\$&'); }
  var N = '(?:' + Object.keys(NAMES).sort(function (a, b) { return b.length - a.length; }).map(esc).join('|') + ')';
  var ONE = N + '(?: — [^·«»()0-9]+?)?';
  function one(x) {
    var m = new RegExp('^(' + N + ')(?: — (.+))?$').exec(String(x).trim());
    if (!m) return x;
    return NAMES[m[1]] + (m[2] ? ' — ' + m[2].split(' + ').map(tr).join(' + ') : '');
  }
  function list(x) { return String(x).split(' · ').map(one).join(' · '); }
  function words(x) { return String(x).replace(/[\u0600-\u06FF][\u0600-\u06FF\s]*[\u0600-\u06FF]|[\u0600-\u06FF]/g, function (m) { return tr(m); }); }
  function area(a) {
    var m = /^السطح (.+)$/.exec(a);
    if (m) return words(m[1]) + ' surface';
    if (a === 'تشخيص — السن كاملاً') return 'diagnosis — whole tooth';
    if (a === 'حالة سريرية — السن كاملاً') return 'clinical finding — whole tooth';
    return words(a);
  }
  P.push(
    /* عنوانُ الخطوة الثانية لتشخيصٍ أو حالة: «كسر — السن 36 (السطح إطباقي)» — كاملاً لا خليطاً */
    [new RegExp('^(' + N + ') — السن (.+?) \\((.+)\\)$'), function (m, n, t, a) { return NAMES[n] + ' — Tooth ' + t + ' (' + area(a) + ')'; }],
    /* «تسوس (نخر) — إطباقي» · «تموّت لب — السن كاملاً · التهاب حول ذروي — الجذر الإنسي» (بطاقة السن · اللافتة · سطر الجلسة) */
    [new RegExp('^' + ONE + '(?: · ' + ONE + ')*$'), function (m) { return list(m); }],
    [new RegExp('^🔬 إزالة تشخيص «(' + N + ')» — (.+)$'), function (m, n, s) { return '🔬 Remove diagnosis «' + NAMES[n] + '» — ' + tr(s); }],
    [new RegExp('^🩺 إزالة «(' + N + ')» — (.+)$'), function (m, n, s) { return '🩺 Remove «' + NAMES[n] + '» — ' + tr(s); }],
    [/^⚠️ «(.+)» غير متاح على هذا السن — اختر علاجاً آخر من القائمة$/, '⚠️ «$1» is not available on this tooth — choose another treatment from the list'],
    /* 28/11: التشخيص على الجذر · ربط العلاج المخطّط بموعد */
    [/^⚠️ لم يُسجَّل التشخيص على (.+) — الجذرُ يحمل علاجاً أو تشخيصاً آخر$/, function (m, r) { return '⚠️ The diagnosis was not recorded on ' + r.split(' + ').map(tr).join(' + ') + ' — that root already carries a treatment or another diagnosis'; }]
  );
  add({
    '📍 جذر التشخيص': '📍 Diagnosis root',
    '＋ علاج آخر من القائمة': '＋ Another treatment from the list',
    'حفظ التشخيص واختيار العلاج ←': 'Save diagnosis and choose the treatment →',
    'اختيار العلاج من القائمة ←': 'Choose the treatment from the list →',
    'لا علاجَ مقترحاً متاحاً على هذا السن — اختر «علاج آخر من القائمة» لتحديد علاجه.': 'No suggested treatment is available on this tooth — choose «Another treatment from the list» to set its treatment.',
    'لا علاجَ مقترحاً متاحاً على هذا السن — اختر «علاج آخر من القائمة» لتحديد علاجه، أو احفظ التشخيص وحده.': 'No suggested treatment is available on this tooth — choose «Another treatment from the list» to set its treatment, or save the diagnosis alone.',
    '🔬 اختر من القائمة علاجَ:': '🔬 Choose from the list the treatment for:',
    'يُفتح العلاجُ مخطّطاً ومربوطاً بهذا التشخيص.': 'The treatment opens as planned, linked to this diagnosis.',
    '(جذرٌ أو أكثر)': '(one root or more)',
    '— بلا موعد —': '— No appointment —',
    '＋ موعد جديد…': '＋ New appointment…',
    'العلاج المخطّط يُحفظ مربوطاً بالموعد ويظهر ضمنه.': 'The planned treatment is saved linked to the appointment and shows inside it.',
    '📅 أكمل بيانات الموعد — العلاج المخطّط مربوطٌ به': '📅 Complete the appointment details — the planned treatment is linked to it',
    '📅 حُفظ العلاج المخطّط مربوطاً بالموعد': '📅 The planned treatment was saved linked to the appointment',
    '❌ حُفظ العلاج المخطّط لكن تعذّر ربطه بالموعد — اربطه من نافذة الموعد': '❌ The planned treatment was saved but could not be linked to the appointment — link it from the appointment window'
  });
})();

/* ── وتد الجذر: فايبر · برغي (v831 · M233) — نافذة السن (شرائح الجذر · زرّ الإزالة وتأكيدُه) وصفحة العلاجات (بلاطتا «يطبَّق على») ──
   اسمُ العلاج («وتد فايبر» · «وتد برغي» أو ما سمّاه الطبيب) بياناتُ العيادة: يبقى كما هو داخل «» والجملةُ حوله تُترجَم (القاعدة #787). */
(function () {
  var D = window.SyI18nDict, P = window.SyI18nPatterns;
  function add(o) { Object.keys(o).forEach(function (k) { if (D[k] == null) D[k] = o[k]; }); }
  function tr(x) { x = String(x == null ? '' : x).trim(); return D[x] != null ? D[x] : x; }
  function roots(a) { return D[a] != null ? D[a] : String(a).split(' + ').map(tr).join(' + '); }
  function lc(x) { return String(x).replace(/^[A-Z]/, function (c) { return c.toLowerCase(); }); }
  function rootsLc(a) { return String(a).split(' + ').map(function (x) { return lc(tr(x)); }).join(' + '); }
  add({
    'الجذر الذي يحمل الوتد': 'Root that carries the post',
    '(اضغط لإضافة/إزالة جذر)': '(tap to add or remove a root)',
    'يزيل الوتد وحده — المعالجة اللبية وباقي ما على السن لا يتغيّر': 'Removes the post only — the root canal treatment and everything else on the tooth stay as they are',
    'الوتد وحده يُزال — المعالجة اللبية وباقي ما على السن لا يتغيّر.': 'Only the post is removed — the root canal treatment and everything else on the tooth stay as they are.',
    '⚠️ لا وتد على هذا الجذر': '⚠️ There is no post on this root',
    'أُزيل الوتد. هل تريد حذف جلسته المخطّطة من السجل أيضاً؟': 'The post was removed. Do you also want to delete its planned session from the ledger?',
    'وتد جذر (فايبر)': 'Root post (fibre)',
    'وتد جذر (برغي)': 'Root post (screw)',
    'قضيب أملس داخل القناة': 'Smooth rod inside the canal',
    'معدني مسنَّن برأس': 'Threaded metal with a head',
    /* M235: بتر اللب يُرسم حجرةَ اللب */
    'حجرة اللب': 'Pulp chamber',
    'حجرة اللب (بتر لب)': 'Pulp chamber (pulpotomy)',
    'حجرة اللب وحدها بلا قنوات': 'The pulp chamber alone, no canals',
    'أشعة، استشارة': 'X-ray, consultation'
  });
  P.push(
    [/^🔩 إزالة «(.+)» — (.+)$/, function (m, n, a) { return '🔩 Remove «' + n + '» — ' + roots(a); }],
    [/^إزالة «(.+)» عن ((?:الجذر[^؟]*?|كل الجذور)) للسن (\S+)؟$/, function (m, n, a, t) { return 'Remove «' + n + '» from ' + rootsLc(a) + ' of tooth ' + t + '?'; }],
    [/^أُزيل الوتد\. هل تريد حذف جلساته المخطّطة \((\d+)\) من السجل أيضاً؟$/, 'The post was removed. Do you also want to delete its planned sessions ($1) from the ledger?']
  );
})();

/* ── الفينير: مباشر · غير مباشر (M287 · 21/12/2026) — سطحُه بكل قائمة · رفضُه على غير الأمامية والضواحك · زرُّ الإزالة وتأكيدُه ·
   بلاطةُ «يطبَّق على» بصفحة العلاجات · اسما العلاجين الافتراضيين. اسمُ العلاج بالأزرار والتأكيد بياناتُ العيادة (القاعدة #787). */
(function () {
  var D = window.SyI18nDict, P = window.SyI18nPatterns;
  function add(o) { Object.keys(o).forEach(function (k) { if (D[k] == null) D[k] = o[k]; }); }
  add({
    'الوجه الدهليزي كاملاً': 'Whole facial surface',
    'فينير': 'Veneer',
    'الفينير للأسنان الأمامية والضواحك الدائمة فقط': 'Veneers are for permanent front teeth and premolars only',
    '🦷 الفينير للأسنان الأمامية والضواحك الدائمة فقط': '🦷 Veneers are for permanent front teeth and premolars only',
    'على السن تاجٌ كامل — الفينير لا يوضع فوقه': 'The tooth has a full crown — a veneer does not go over it',
    '🦷 على السن تاجٌ كامل — الفينير لا يوضع فوقه': '🦷 The tooth has a full crown — a veneer does not go over it',
    'السن دعامة جسر — الفينير لا يوضع عليه': 'The tooth is a bridge abutment — a veneer does not go on it',
    '🦷 السن دعامة جسر — الفينير لا يوضع عليه': '🦷 The tooth is a bridge abutment — a veneer does not go on it',
    'يزيل الفينير وحده — باقي ما على السن لا يتغيّر': 'Removes the veneer only — everything else on the tooth stays as it is',
    'الفينير وحده يُزال — باقي ما على السن لا يتغيّر.': 'Only the veneer is removed — everything else on the tooth stays as it is.',
    '⚠️ لا فينير على هذا السن': '⚠️ There is no veneer on this tooth',
    'أُزيل الفينير. هل تريد حذف جلسته المخطّطة من السجل أيضاً؟': 'The veneer was removed. Do you also want to delete its planned session from the ledger?',
    /* صفحة العلاجات: البلاطة · الاسمان الافتراضيان ووصفاهما للمريض */
    'فينير (الوجه الدهليزي)': 'Veneer (facial surface)',
    'يلوّن وجه السن كاملاً': 'Colours the whole face of the tooth',
    'فينير غير مباشر (مخبري)': 'Indirect veneer (lab)',
    'فينير مباشر (كومبوزيت)': 'Direct veneer (composite)',
    'قشرة تجميلية من المخبر على وجه السن': 'A lab-made cosmetic shell on the front of the tooth',
    'قشرة تجميلية بالحشوة على وجه السن': 'A cosmetic layer of filling material on the front of the tooth',
    'الوجه الدهليزي كاملاً (فينير)': 'Whole facial surface (veneer)'
  });
  P.push(
    [/^إزالة «(.+)» عن السن (\S+)؟$/, 'Remove «$1» from tooth $2?'],
    [/^أُزيل الفينير\. هل تريد حذف جلساته المخطّطة \((\d+)\) من السجل أيضاً؟$/, 'The veneer was removed. Do you also want to delete its planned sessions ($1) from the ledger?']
  );
})();

/* ── المتابعةُ الجماعية (M290 · 21/12/2026) — زيارةٌ واحدة لعدّة علاجات بنافذة المتابعة (pp-followup.js) · سؤالُ «اكتملت علاجات
   هذه الزيارة؟» عند إكمال موعدها (appt-followup.js closeAfterMany). أسماءُ العلاجات بالشرائح والقائمة بياناتُ العيادة (القاعدة #787). */
(function () {
  var D = window.SyI18nDict, P = window.SyI18nPatterns;
  function add(o) { Object.keys(o).forEach(function (k) { if (D[k] == null) D[k] = o[k]; }); }
  add({
    '🔗 نفس الزيارة لعلاجات أخرى': '🔗 The same visit for other treatments',
    'نفس العلاج بنفس اليوم': 'Same treatment, same day',
    'علاجات أخرى بحاجة متابعة': 'Other treatments that need follow-up',
    '⚠️ تاريخ المتابعة قبل تاريخ أحد العلاجات المحدّدة': '⚠️ The follow-up date is before one of the selected treatments',
    'هذه آخر جلسة — تكتمل بها العلاجات المحدّدة.': 'This is the last session — it completes the selected treatments.',
    '⚠️ أحد العلاجات المحدّدة لم يعد يقبل متابعة — لم يُحفظ شيء، حدّث الصفحة': '⚠️ One of the selected treatments no longer accepts a follow-up — nothing was saved, refresh the page',
    '⚠️ العلاجات المحدّدة لا تصلح لزيارة واحدة — حدّث الصفحة': '⚠️ The selected treatments cannot share one visit — refresh the page',
    'تحجز موعد الزيارة القادمة لها معاً الآن؟': 'Book their next visit together now?',
    'هل اكتملت علاجات هذه الزيارة؟': 'Are the treatments of this visit complete?',
    '✅ اكتملت كلها': '✅ All complete',
    '🔀 كل علاج لحاله': '🔀 Each treatment on its own',
    'لا، تبقى قيد الإنجاز': 'No, they stay in progress'
  });
  P.push(
    [/^المتابعة (?:لـ (\d+) (?:علاجات|علاجاً)|ل(علاجين))$/, function (m, n, two) { return 'Follow-up for ' + (two ? 2 : n) + ' treatments'; }],
    [/^⚠️ حتى (\d+) علاجاً بزيارة واحدة$/, '⚠️ Up to $1 treatments in one visit'],
    [/^✅ سُجّلت الزيارة (?:لـ (\d+) (?:علاجات|علاجاً)|ل(علاجين))( واكتملت)?$/, function (m, n, two, done) { return '✅ The visit is recorded for ' + (two ? 2 : n) + ' treatments' + (done ? ' and they are complete' : ''); }],
    [/^لم يكتمل بعد (\d+) من العلاجات التي سُجّلت لها الزيارة\.$/, '$1 of the treatments recorded in this visit are not complete yet.'],
    [/^✅ الزيارة التالية (?:لـ (\d+) (?:علاجات|علاجاً)|ل(علاجين)) مربوطة بالموعد$/, function (m, n, two) { return '✅ The next visit for ' + (two ? 2 : n) + ' treatments is linked to the appointment'; }]
  );
})();

/* ── المتابعةُ من المخطط (بند ٢ · 21/12/2026) — «🔁 متابعة» بنافذة السن وبشريط التحديد المتعدد (pp-dental.js · pp-modules.js · pp-followup.js).
   أسماءُ العلاجات بالزرّ والملخّص بياناتُ العيادة (القاعدة #787). */
(function () {
  var D = window.SyI18nDict, P = window.SyI18nPatterns;
  function add(o) { Object.keys(o).forEach(function (k) { if (D[k] == null) D[k] = o[k]; }); }
  add({
    '🔁 متابعة': '🔁 Follow-up',
    '🔁 تسجيل زيارة متابعة': '🔁 Record a follow-up visit',
    '🔁 إعادة إلصاق': '🔁 Re-cement',
    'إعادة إلصاق': 'Re-cementation',
    '⚠️ لا علاج مكتمل على هذا السن يقبل إعادة إلصاق': '⚠️ No completed treatment on this tooth can be re-cemented',
    'زيارة متابعة لعدّة أسنان — انقر الأسنان المُبرَزة ثم «تطبيق»': 'A follow-up visit for several teeth — click the highlighted teeth, then «Apply»',
    'تسجيل زيارة متابعة لعلاجات هذا السن — بلا تكلفة': 'Record a follow-up visit for this tooth\'s treatments — no cost',
    '⚠️ لا علاج على هذا السن بحاجة متابعة': '⚠️ No treatment on this tooth needs a follow-up',
    '⚠️ لا علاج على المخطط بحاجة متابعة': '⚠️ No treatment on the chart needs a follow-up',
    '🔁 انقر الأسنان التي تمّت لها الزيارة ثم «تطبيق»': '🔁 Click the teeth seen in this visit, then «Apply»',
    '🔁 أُلغي التحديد السابق — انقر الأسنان التي تمّت لها الزيارة ثم «تطبيق»': '🔁 The previous selection was cleared — click the teeth seen in this visit, then «Apply»',
    '👆 انقر سناً عليه علاج بحاجة متابعة': '👆 Click a tooth with a treatment that needs follow-up',
    '⚠️ الأسنان المحدّدة ما عليها علاج بحاجة متابعة': '⚠️ The selected teeth have no treatment that needs follow-up',
    'انقر الأسنان المُبرَزة': 'Click the highlighted teeth',
    'اضغط «تطبيق»': 'Press «Apply»'
  });
  P.push(
    [/^⚠️ السن (.+) ما عليه علاج بحاجة متابعة$/, '⚠️ Tooth $1 has no treatment that needs follow-up'],
    [/^بحاجة متابعة: ([\s\S]+)$/, 'Needs follow-up: $1'],
    [/^مكتمل: ([\s\S]+)$/, 'Completed: $1'],
    [/^علاجات: (\d+)$/, 'Treatments: $1'],
    [/^المتابعة (?:لـ (\d+) (?:علاجات|علاجاً)|ل(علاجين)): ([\s\S]+)$/, function (m, n, two, rest) { return 'Follow-up for ' + (two ? 2 : n) + ' treatments: ' + rest; }]
  );
})();

/* ── Inlay و Onlay (M289 · 21/12/2026) — رفضُهما على غير الضواحك والأرحاء · حدبةُ الـOnlay · بلاطتا «يطبَّق على» بصفحة العلاجات ·
   اسما العلاجين الافتراضيين ووصفاهما للمريض. الأسماءُ تبدأ بـInlay/Onlay أصلاً فلا تُترجم إلا أقواسُها. */
(function () {
  var D = window.SyI18nDict;
  function add(o) { Object.keys(o).forEach(function (k) { if (D[k] == null) D[k] = o[k]; }); }
  add({
    'الـ Inlay والـ Onlay للضواحك والأرحاء الدائمة فقط': 'Inlays and onlays are for permanent premolars and molars only',
    '🦷 الـ Onlay يغطي حدبة واحدة على الأقل (دهليزي أو لساني)': '🦷 An onlay covers at least one cusp (buccal or lingual)',
    /* صفحة العلاجات: البلاطتان · الاسمان الافتراضيان ووصفاهما للمريض */
    'Inlay (داخل التاج)': 'Inlay (within the crown)',
    'ترميم مخبري بين الحدبات': 'A lab restoration between the cusps',
    'Onlay (مع تغطية حدبة)': 'Onlay (covers a cusp)',
    'ترميم مخبري يغطي حدبة أو أكثر': 'A lab restoration covering one or more cusps',
    'Inlay (حشوة مخبرية داخلية)': 'Inlay (lab filling within the tooth)',
    'Onlay (حشوة مخبرية مغطية)': 'Onlay (lab filling over a cusp)',
    'حشوة من المخبر داخل السن': 'A lab-made filling inside the tooth',
    'حشوة من المخبر تغطي حدبة السن': 'A lab-made filling that covers a cusp of the tooth',
    'أسطح التاج (Inlay)': 'Crown surfaces (inlay)',
    'أسطح التاج مع حدبة (Onlay)': 'Crown surfaces with a cusp (onlay)'
  });
})();

/* v838: أسماءُ مواضع الجلسة بالمواعيد ولوحة التحكم (SyTooth.surf) — بقيتُها معرَّفةٌ أصلاً (السطوح · الجذور · «كل الجذور» · «التاج كامل») */
Object.assign(window.SyI18nDict, { 'سن وهمي': 'Pontic', 'حافظ مسافة': 'Space maintainer', 'موقع القلع': 'Extraction site' });
/* ── v840: plan-option letters on alternatives (bridge / implant / denture) ── */
Object.assign(window.SyI18nDict, {
  'اكتملت الخيارات الثلاثة (أ/ب/ج) لهذا الجسر.': 'All three options (A/B/C) are used for this bridge.',
  'سن وهمي (جسر)': 'Pontic (bridge)',
  'سن وهمي (جسر):': 'Pontic (bridge):',
  'جسر بديل': 'Alternative bridge',
  'الجسر المرسوم': 'Drawn bridge'
});
(function () {
  var L = { 'أ': 'A', 'ب': 'B', 'ج': 'C' };
  if (window.SyI18nPatterns) window.SyI18nPatterns.push(
    [/^⚠️ اكتملت الخيارات الثلاثة \(أ\/ب\/ج\) على هذه الأسنان — «(.*)» بقي بلا خيار، حدّده من شريحة «ترتيب \/ بديل»$/, '⚠️ All three options (A/B/C) are used on these teeth — «$1» was left without an option; set it from the «Order / alternative» chip'],
    [/^🔀 أُضيف «(.+)» كـ«الخيار ([أبج])» — بديلٌ للجسر (.+)$/, function (m, n, o, u) { return '🔀 «' + n + '» added as «Option ' + L[o] + '» — an alternative to the bridge ' + u.replace(/،/g, ','); }],
    [/^🔀 أُضيف «(.+)» كـ«الخيار ([أبج])» — زرعةٌ بديلة للجسر مكان السن (.+)$/, function (m, n, o, t) { return '🔀 «' + n + '» added as «Option ' + L[o] + '» — an implant alternative to the bridge in place of tooth ' + t; }],
    [/^🔀 أُضيف «(.+)» كـ«الخيار ([أبج])» — بديلٌ للزرعة المخطّطة \(الجسر مرسوم، والزرعة خيارٌ بتلميح السن\)$/, function (m, n, o) { return '🔀 «' + n + '» added as «Option ' + L[o] + '» — an alternative to the planned implant (the bridge is drawn; the implant is an option in the tooth tooltip)'; }]
  );
})();
/* ── v842: automatic option letters on one tooth (extraction vs keeping the tooth · two crowns) · ج1 (M237): option groups ── */
Object.assign(window.SyI18nDict, { '🗑️ تم حذف الجلسة — لم يبقَ إلا خيارٌ واحد فصار جزءاً ثابتاً من الخطة': '🗑️ Session deleted — only one option was left, so it is now a fixed part of the plan' });
(function () {
  var D = window.SyI18nDict, L = { 'أ': 'A', 'ب': 'B', 'ج': 'C' };
  function nm(x) { x = String(x).trim(); return D[x] != null ? D[x] : x; }
  function ls(x) { return String(x).replace(/ أو /g, ' or ').replace(/[أبج]/g, function (o) { return L[o]; }); }   /* «ب/ج» · «ب أو ج» */
  function rivals(r) {
    return r.split(' و«').map(function (p, i) {
      var m = (i ? '«' + p : p).match(/^«(.+)»( …)? \(([أبج](?:\/[أبج])*)\)$/);
      return m ? '«' + nm(m[1]) + '»' + (m[2] ? ' …' : '') + ' (' + ls(m[3]) + ')' : p;
    }).join(' and ');
  }
  if (window.SyI18nPatterns) window.SyI18nPatterns.push(
    [/^🔀 أُضيف «(.+?)» كـ«الخيار ([أبج](?:\/[أبج])*)» — بديلٌ لـ(«.+) على السن (\S+) · اعتمد أحدها من خطة العلاج( — أكمل بيانات المخبر \(مسودّة\))?$/, function (m, n, o, r, t, lab) { return '🔀 «' + nm(n) + '» added as «Option ' + ls(o) + '» — an alternative to ' + rivals(r) + ' on tooth ' + t + ' · adopt one of them from the treatment plan' + (lab ? ' — complete the lab details (draft)' : ''); }],
    [/^⚠️ اكتملت الخيارات الثلاثة \(أ\/ب\/ج\) على السن (\S+) — حدّد خيار البديل الجديد من شريحة «ترتيب \/ بديل»$/, '⚠️ All three options (A/B/C) are used on tooth $1 — set the new alternative\'s option from the «Order / alternative» chip'],
    [/^✅ تم تسجيل (.+?) لـ(\d+) أسنان \(جلسة لكل سن\) · 🔀 صار بديلاً بالخطة على (\d+) (?:سن|أسنان) \(أ\/ب\) — اعتمد أحدها من خطة العلاج$/, function (m, t, n, k) { return '✅ ' + nm(t) + ' recorded for ' + n + ' teeth (one session per tooth) · 🔀 now a plan alternative on ' + k + (k === '1' ? ' tooth' : ' teeth') + ' (A/B) — adopt one of them from the treatment plan'; }],
    /* ج1 (M237): الاعتمادُ لمجموعةٍ وحروفُ البند المشترك بين خيارين («ب/ج» · «ب أو ج») — والصيغُ المفردة التي لم تكن مترجمة */
    [/^خيار ([أبج](?:\/[أبج])+)$/, function (m, o) { return 'Option ' + ls(o); }],
    [/^اعتماد الخيار ([أبج](?: أو [أبج])*)؟$/, function (m, o) { return 'Adopt option ' + ls(o) + '?'; }],
    [/^✓ اعتُمد الخيار ([أبج](?: أو [أبج])*)$/, function (m, o) { return '✓ Option ' + ls(o) + ' adopted'; }],
    [/^• بنود الخيار ([أبج](?: أو [أبج])*) \((\d+)\) تصير جزءاً ثابتاً من الخطة\.$/, function (m, o, n) { return '• The items of option ' + ls(o) + ' (' + n + ') become a fixed part of the plan.'; }],
    [/^• ما أُنجز من الخيار ([أبج](?: أو [أبج])*) يبقى كما هو، ولا بنود مخطّطة باقية منه\.$/, function (m, o) { return '• What was completed from option ' + ls(o) + ' stays as it is; no planned items of it remain.'; }],
    [/^– (.+) \((?:سن|السن) (\d+)\) \[([أبج](?:\/[أبج])+)\]$/, function (m, t, n, o) { return '– ' + nm(t) + ' (tooth ' + n + ') [' + ls(o) + ']'; }],
    [/^🔀 هذا البند من «الخيار ([أبج](?:\/[أبج])+)» — إنجازُه يعني اعتماد هذا الخيار\.$/, function (m, o) { return '🔀 This item belongs to «Option ' + ls(o) + '» — completing it adopts that option.'; }],
    [/^بندٌ بديل — لا يُجدوَل ولا يدخل الزيارات قبل اعتماد الخيار ([أبج](?: أو [أبج])+)$/, function (m, o) { return 'An alternative item — not scheduled and not in visits until option ' + ls(o) + ' is adopted'; }],
    [/^⚠️ (\d+) بند من خيار غير معتمد \(([أبج\/، ]+)\) — اعتمد الخيار أو فكّ البند من الموعد\.$/, function (m, n, o) { return '⚠️ ' + n + (n === '1' ? ' item' : ' items') + ' from an option not adopted yet (' + ls(o).replace(/،/g, ',') + ') — adopt the option or unlink the item from the appointment.'; }]
  );
})();

/* ── ج2: plan options shown group by group (tooth · bridge unit · denture), fixed items once, total as a range ── */
Object.assign(window.SyI18nDict, {
  'يُختار واحد': 'Choose one',
  'ثابت': 'Fixed',
  'الخطة كاملة': 'Whole plan',
  '💰 الإجمالي التقديري': '💰 Estimated total',
  'بنود هذا الخيار': "This option's items",
  'اعتماد هذا الخيار وحذف بدائله بهذه المجموعة': "Adopt this option and delete its alternatives in this group",
  'الرقم أعلاه يجمع كل البدائل؛ الفعلي = الثابت + الخيار المعتمد من كل مجموعة': 'The figure above adds up every alternative; the actual = the fixed items + the adopted option of each group',
  'الإجمالي = البنود الثابتة + الخيار المعتمد من كل مجموعة (من الأرخص إلى الأغلى) · البنود البديلة لا تُجدوَل ولا تدخل الزيارات قبل الاعتماد · لنقل بندٍ بين الخيارات: شريحة «ترتيب / بديل» بصفّه.': 'Total = the fixed items + the adopted option of each group (cheapest to most expensive) · alternative items are not scheduled or added to visits before adoption · to move an item between options: the «Order / alternative» chip on its row.',
  'شرح هذا الخيار مع البنود الثابتة كخطة نهائية': 'Explain this option with the fixed items as the final plan',
  'ترتيب بنود هذا الخيار مع البنود الثابتة': "Order this option's items with the fixed items"
});
(function () {
  var L = { 'أ': 'A', 'ب': 'B', 'ج': 'C' };
  function money(x) { return String(x).replace(/من ([\d,.]+) إلى /g, '$1 to ').replace(/ل\.س/g, 'SYP'); }
  function where(w) {
    if (w === 'الخطة كاملة') return 'Whole plan';
    var m = w.match(/^السن (.+)$/); if (m) return 'Tooth ' + m[1];
    m = w.match(/^الأسنان (.+)$/); if (m) return 'Teeth ' + m[1].replace(/،/g, ',');
    return w;
  }
  var MONEY = '(?:من [\\d,.]+ إلى )?[\\d,.]+ (?:ل\\.س|\\$)';
  if (window.SyI18nPatterns) window.SyI18nPatterns.push(
    [new RegExp('^' + MONEY + '(?: · ' + MONEY + ')*$'), function (m) { return money(m); }],
    [/^🦷 الأسنان (.+)$/, function (m, t) { return '🦷 Teeth ' + t.replace(/،/g, ','); }],
    [/^(الخطة كاملة|السن .+?|الأسنان .+?) · الخيار ([أبج])( ⭐)?(?: · (.+?))? — (.+)$/, function (m, w, o, st, nm, mo) { return where(w) + ' · Option ' + L[o] + (st || '') + (nm ? ' · ' + nm : '') + ' — ' + money(mo); }]   /* M238: « ⭐» = الموصى به */
  );
})();

/* ── M238: the recommended option per group (⭐) and the record of declined alternatives ── */
Object.assign(window.SyI18nDict, {
  '☆ توصية': '☆ Recommend',
  'البدائل المرفوضة': 'Declined plan alternatives',
  '⭐ موصى به': '⭐ Recommended',
  'إلغاء التوصية بهذا الخيار': 'Remove the recommendation of this option',
  'اجعله الخيار الموصى به بهذه المجموعة': 'Make it the recommended option of this group',
  'ما عُرض على المريض ولم يُختر — للتاريخ فقط، لا يدخل الخطة ولا الحساب.': 'What was offered to the patient and not chosen — history only, not part of the plan or the account.',
  '⚠️ يلزم تطبيق Migration 238 (عمود plan_rec)': '⚠️ Migration 238 (plan_rec column) must be applied'
});
(function () {
  var L = { 'أ': 'A', 'ب': 'B', 'ج': 'C' };
  function ls(x) { return String(x).replace(/ أو /g, ' or ').replace(/[أبج]/g, function (o) { return L[o]; }); }
  function where(w) {
    if (w === 'الخطة كاملة') return 'Whole plan';
    var m = w.match(/^السن (.+)$/); if (m) return 'Tooth ' + m[1];
    m = w.match(/^الأسنان (.+)$/); if (m) return 'Teeth ' + m[1].replace(/،/g, ',');
    return w;
  }
  if (window.SyI18nPatterns) window.SyI18nPatterns.push(
    [/^🗂️ البدائل المرفوضة \((\d+)\)$/, '🗂️ Declined alternatives ($1)'],
    [/^(?:· (.+?) )?— اعتُمد الخيار ([أبج](?: أو [أبج])*)(?: · ⭐ (?:(كان الموصى به)|الموصى به كان ([أبج])))?$/, function (m, w, a, was, r) {
      return (w ? '· ' + where(w) + ' ' : '') + '— option ' + ls(a) + ' adopted' + (was ? ' · ⭐ it was the recommended one' : (r ? ' · ⭐ the recommended one was ' + L[r] : '')); }],
    [/^✕ الخيار ([أبج](?: أو [أبج])*)$/, function (m, o) { return '✕ Option ' + ls(o); }],
    [/^أُلغيت التوصية — (.+)$/, function (m, w) { return 'Recommendation removed — ' + where(w); }]
  );
  /* أمام النمط العامّ «… — السن N» الذي كان يسبقه */
  if (window.SyI18nPatterns) window.SyI18nPatterns.unshift(
    [/^⭐ الخيار ([أبج]) موصى به — (.+)$/, function (m, o, w) { return '⭐ Option ' + L[o] + ' is recommended — ' + where(w); }]
  );
})();

/* ── ج3 (M239): the appointment «complete» dialog names an item's alternatives (a shared one carries both letters) ── */
Object.assign(window.SyI18nDict, {
  '🔀 بعض هذه البنود من خيارات خطة بديلة — بعد الإكمال افتح ملف المريض واعتمد الخيار لإزالة البدائل وتحديث المخطط.': '🔀 Some of these items belong to plan alternatives — after completing, open the patient card and adopt the option to remove the alternatives and update the chart.',
  '🔀 بعض هذه البنود من خيارات خطة بديلة — بعد الإكمال افتح ملف المريض واعتمد الخيار لإزالة البدائل.': '🔀 Some of these items belong to plan alternatives — after completing, open the patient card and adopt the option to remove the alternatives.'
});
if (window.SyI18nPatterns) window.SyI18nPatterns.push(
  [/^🔀 خيار ([أبج](?:\/[أبج])*)$/, function (m, o) { var L = { 'أ': 'A', 'ب': 'B', 'ج': 'C' }; return '🔀 Option ' + o.replace(/[أبج]/g, function (x) { return L[x]; }); }]
);

/* ── Turnstile failure help under the «أنا إنسان» box (shared helper: sign-in · settings · subscription) ── */
Object.assign(window.SyI18nDict, {
  'تعذّر إكمال فحص الحماية': "The security check couldn't be completed",
  'لم يكتمل فحص الحماية بعد': "The security check hasn't finished yet",
  'إن ظهر مربع اختيار في الصندوق أعلاه فاضغط عليه': 'If a checkbox shows in the box above, tick it',
  'إن كان لديك VPN مفعّل فأطفئه': 'If you have a VPN on, turn it off',
  'انتظر دقيقة ثم اضغط «إعادة المحاولة»': 'Wait a minute, then press «Retry»',
  'لا حاجة لفتح رابط Cloudflare، فالمشكلة مؤقتة غالباً': "You don't need to open the Cloudflare link — the problem is usually temporary",
  'رمز الخطأ:': 'Error code:',
  'إن استمرت المشكلة فتواصل مع الدعم واذكر رمز الخطأ': 'If the problem continues, contact support and mention the error code',
  'واتساب الدعم': 'Support on WhatsApp'
});

/* ═══ M243 — خريطةُ الوجه: حقنُ التجميل (pp-face.js · face-core.js · نافذتُها وتبويبُها بـpatient-profile.html ·
   بلاطةُ «الوجه» وحقلاها بـtreatments.html · مفتاحُها بـsettings.html) ═══
   أسماءُ المناطق والوحدات تحمل data-en من face-core.js (ZONES · UNITS)؛ وصفُ الجلسة المخزَّن بيانات (data-i18n-skip). */
(function () {
  var D = window.SyI18nDict, P = window.SyI18nPatterns;
  if (!D) return;
  function add(o) { for (var k in o) if (D[k] == null) D[k] = o[k]; }   /* لا يدوس ترجمةً قائمة للكلمات المشتركة */
  add({
    /* patient-profile.html */
    'خريطة الوجه': 'Face map',
    '💉 خريطة الوجه': '💉 Face map',
    /* guides.js — دليل «ملف المريض» */
    'للعيادات التي تقدّم حقن التجميل: فعّل «تجميل الوجه» من الإعدادات فيظهر تبويب': 'For clinics that offer aesthetic injections: turn on «Facial aesthetics» in Settings and you get the tab',
    '— اختر المنتج، واضغط المنطقة على الوجه واكتب الكمية، ثم احفظها جلسةً بتكلفتها.': '— choose the product, tap the area on the face and enter the amount, then save it as a session with its cost.',
    'نقاط حقن التجميل (بوتوكس · فيلر) وكمياتها': 'Aesthetic injection points (botulinum toxin · filler) and their amounts',
    '📍 نقطة حرة': '📍 Free point',
    'أضف نقطة بأي موضع على الوجه': 'Add a point anywhere on the face',
    'مسح النقاط': 'Clear points',
    '💾 حفظ الجلسة': '💾 Save session',
    'حفظ الجلسة': 'Save session',
    'حفظ جلسة تجميل الوجه': 'Save facial aesthetics session',
    'تاريخ الجلسة': 'Session date',
    'الطبيب المعالج': 'Treating doctor',
    'المنتج المستعمل، التمديد، ملاحظات سريرية…': 'Product used, dilution, clinical notes…',
    /* pp-face.js */
    'المنتج': 'Product',
    'الكمية': 'Amount',
    'إنقاص الكمية': 'Decrease the amount',
    'زيادة الكمية': 'Increase the amount',
    'حذف النقطة': 'Delete point',
    'الجلسات السابقة': 'Previous sessions',
    'حذف الجلسة': 'Delete the session',
    'عرض جلسة': 'Viewing session',
    'رجوع للتسجيل': 'Back to recording',
    'تجميل الوجه غير مفعّل لهذه العيادة — تُعرض الجلسات السابقة للقراءة.': 'Facial aesthetics is turned off for this clinic — earlier sessions are shown read-only.',
    'لا توجد علاجات لتجميل الوجه بعد.': 'No facial aesthetics treatments yet.',
    'أضفها من صفحة العلاجات': 'Add them on the Treatments page',
    'اختر المنتج، ثم اضغط المنطقة على الوجه واكتب الكمية.': 'Choose the product, then tap the area on the face and enter the amount.',
    'نقاط الجلسة': 'Session points',
    'نقاط هذه الجلسة': 'Points of this session',
    'لم تُسجَّل نقاط بعد.': 'No points recorded yet.',
    'لا توجد جلسات تجميل لهذا المريض.': 'No aesthetics sessions for this patient.',
    'التكلفة': 'Cost',
    'سعر الوحدة': 'Price per unit',
    'سعر المل × الكمية': 'Price per ml × amount',
    'سعر الوحدة × عدد الوحدات': 'Price per unit × units',
    'على خريطة الوجه': 'On the face map',
    'هكذا ستظهر نقاطُه على خريطة الوجه': 'This is how its points will look on the face map',
    'بعد هذه المدة من آخر جلسة منجزة يظهر المريض في قائمة الاستدعاء. اتركه فارغاً لإلغاء التذكير.': 'After this many months from the last completed session the patient appears on the recall list. Leave empty for no reminder.',
    'سعر ثابت للجلسة': 'Fixed price per session',
    '💉 الوجه': '💉 Face',
    'عرض نقاط الحقن على خريطة الوجه': 'Show the injection points on the face map',
    '📍 وضع النقطة الحرة: اضغط أي موضع على الوجه لإضافة نقطة.': '📍 Free-point mode: tap anywhere on the face to add a point.',
    '⚠️ أضف نقطة واحدة على الأقل': '⚠️ Add at least one point',
    '⚠️ نقاط غير صالحة — راجع الكميات': '⚠️ Invalid points — check the amounts',
    '⚠️ اختر تاريخ الجلسة': '⚠️ Choose the session date',
    '⚠️ تاريخ الجلسة المنجزة لا يكون في المستقبل': '⚠️ A completed session cannot be dated in the future',
    '⚠️ تغيّرت العلاجات — أعد فتح نافذة الحفظ': '⚠️ The treatments changed — open the save window again',
    'مسح كل النقاط غير المحفوظة؟': 'Clear all unsaved points?',
    'مسح': 'Clear',
    /* treatments.html */
    'الوجه': 'Face',
    'بوتوكس، فيلر': 'Botulinum toxin, filler',
    'تجميل الوجه (بوتوكس، فيلر)': 'Facial aesthetics (botulinum toxin, filler)',
    '💉 تجميل الوجه': '💉 Facial aesthetics',
    'وحدة القياس': 'Unit of measure',
    'وحدة (بوتوكس)': 'Unit (botulinum toxin)',
    'مل (فيلر)': 'ml (filler)',
    'الوحدة التي تُكتب بها كمية كل نقطة حقن على خريطة الوجه.': 'The unit each injection point is entered in on the face map.',
    'السعر للوحدة': 'Price is per unit',
    'تُقترح تكلفة الجلسة = السعر × مجموع الكميات. بدونه السعر ثابت للجلسة. يمكن تعديل التكلفة عند الحفظ دائماً.': 'The session cost is suggested as price × total amount. Without it the price is fixed per session. The cost can always be edited when saving.',
    '⚠️ علاج الوجه غير متاح بعد': '⚠️ Face treatments are not available yet',
    '⚠️ تصنيف «تجميل الوجه» يُطبَّق على «الوجه» فقط — اختر بلاطة «الوجه» أو تصنيفاً آخر': '⚠️ The «Facial aesthetics» category applies to «Face» only — choose the «Face» tile or another category',
    /* settings.html */
    '💉 تجميل الوجه (بوتوكس · فيلر)': '💉 Facial aesthetics (botulinum toxin · filler)',
    'فعّلها إذا كانت العيادة تقدّم حقن التجميل. يظهر تبويب «خريطة الوجه» ببطاقة المريض لتسجيل نقاط الحقن وكمياتها، وتُحفظ جلسةً عادية بتكلفتها ودفعاتها. تُضاف عند التفعيل علاجات جاهزة (بوتوكس · فيلر · ميزوثيرابي · بلازما) بسعر صفر لتسعّرها من صفحة العلاجات.': 'Turn it on if the clinic offers aesthetic injections. A «Face map» tab appears on the patient card to record injection points and amounts, saved as an ordinary session with its cost and payments. Turning it on adds ready-made treatments (botulinum toxin · filler · mesotherapy · PRP) at zero price for you to price on the Treatments page.',
    'تفعيل تجميل الوجه': 'Turn on facial aesthetics',
    'إطفاؤها لاحقاً يُخفي التبويب فقط — الجلسات المسجَّلة وعلاجاتها تبقى كما هي.': 'Turning it off later only hides the tab — recorded sessions and their treatments stay as they are.',
    '✅ تم الإطفاء — الجلسات المسجَّلة كما هي': '✅ Turned off — recorded sessions are unchanged',
    '✅ تم التفعيل — تعذّرت إضافة العلاجات الجاهزة، أضفها من «استعادة الافتراضي» بصفحة العلاجات': '✅ Turned on — the ready-made treatments could not be added; add them with «Restore defaults» on the Treatments page',
    '✅ تم التفعيل — تبويب «خريطة الوجه» يظهر ببطاقة المريض': '✅ Turned on — the «Face map» tab now shows on the patient card',
    /* ── M244 (ج2): الحالة · التكرار · الطباعة · تذكير إعادة الحقن ── */
    '🔁 تكرار آخر جلسة': '🔁 Repeat the last session',
    'انسخ نقاط آخر جلسة إلى مسودة جديدة': 'Copy the points of the last session into a new draft',
    'نسخ نقاط هذه الجلسة إلى جلسة جديدة': 'Copy the points of this session into a new session',
    'تكرار': 'Repeat',
    'منجزة': 'Completed',
    'إضافة إلى الخطة': 'Add to the plan',
    'تُضاف إلى خطة العلاج دون إنجاز، وتُكمَل لاحقاً من زر «إكمال» في جدول الجلسات.': 'Added to the treatment plan without being completed; complete it later with the «Complete» button in the sessions table.',
    'استبدال': 'Replace',
    '⚠️ تاريخ إضافة الخطة لا يكون في المستقبل — الموعد يُحدَّد من المواعيد': '⚠️ The plan date cannot be in the future — the visit itself is booked from Appointments',
    '⚠️ تاريخ الجلسة المنجزة لا يكون في المستقبل': '⚠️ A completed session cannot be dated in the future',
    '⚠️ علاج هذه الجلسة لم يعد ضمن علاجات الوجه المعروضة': '⚠️ The treatment of this session is no longer among the face treatments on offer',
    'العيادة': 'Clinic',
    'يمين المريض': 'Patient\u2019s right',
    'يسار المريض': 'Patient\u2019s left',
    'خريطة الحقن': 'Injection map',
    'توقيع الطبيب': 'Doctor\u2019s signature',
    /* treatments.html */
    'تذكير إعادة الحقن (بالأشهر)': 'Re-injection reminder (months)',
    'بلا تذكير': 'No reminder',
    'بعد هذه المدة من آخر جلسة منجزة يظهر المريض في قائمة الاستدعاء بصفحة المرضى. اتركه فارغاً لإلغاء التذكير.': 'After this long since the last completed session, the patient shows in the recall list on the Patients page. Leave it empty for no reminder.',
    '⚠️ تذكير إعادة الحقن: عدد صحيح من 1 إلى 36 شهراً، أو اتركه فارغاً': '⚠️ Re-injection reminder: a whole number from 1 to 36 months, or leave it empty',
    /* patients.html — قائمة الاستدعاء */
    'إعادة حقن مستحقّة:': 'Re-injection due:',
    /* ── M246 (ج3): الرسم على صورة المريض · قبل/بعد · البوابة ── */
    'الرسم على:': 'Plot on:',
    'المخطط': 'Diagram',
    '＋ صورة': '＋ Photo',
    'الرسم على هذه الصورة': 'Plot on this photo',
    'رفع صورة للمريض والرسم عليها': 'Upload a photo of the patient and plot on it',
    'صورة المريض': 'Patient photo',
    'اختر المنتج، ثم اضغط موضع الحقن على الصورة واكتب الكمية.': 'Choose the product, then tap the injection site on the photo and enter the amount.',
    'تغيير الخلفية يمسح نقاط المسودة الحالية — المتابعة؟': 'Changing the background clears the points of the current draft — continue?',
    'تغيير ومسح': 'Change and clear',
    'الجهة': 'Side',
    'صور الجلسة': 'Session photos',
    'قبل': 'Before',
    'بعد': 'After',
    'عرض الصورة': 'View the photo',
    'إضافة صورة': 'Add a photo',
    '↔ مقارنة قبل / بعد': '↔ Compare before / after',
    '⚠️ رفع الصور غير متاح الآن': '⚠️ Photo upload is not available right now',
    '✓ رُفعت الصورة': '✓ Photo uploaded',
    /* settings.html — بوابة المريض */
    '💉 خرائط جلسات تجميل الوجه المنجزة (التاريخ والمنتج والكميات — بلا مبالغ ولا ملاحظات) — مطفأ افتراضياً': '💉 Maps of completed facial aesthetics sessions (date, product and amounts — no prices, no notes) — off by default',
    'خرائط جلسات تجميل الوجه': 'facial aesthetics session maps',
    /* ── M252: بيانات المنتج لكل جلسة ── */
    'بيانات المنتج': 'Product details',
    'صفحة العلاجات': 'Treatments page',
    'إبرة': 'Needle',
    'كانيولا': 'Cannula',
    'إبرة وكانيولا': 'Needle and cannula',
    '(اختياري — للتتبّع)': '(optional — for traceability)',
    'من دفعات المخزون': 'From stock batches',
    'رقم الدفعة (LOT)': 'Batch number (LOT)',
    'تاريخ الصلاحية': 'Expiry date',
    'التمديد: المحلول (مل)': 'Dilution: diluent (ml)',
    'على عبوة من (وحدة)': 'For a vial of (units)',
    'طريقة الحقن': 'Technique',
    'كل 0.1 مل': 'Each 0.1 ml',
    'الصلاحية منتهية قبل تاريخ الجلسة': 'Expired before the session date',
    'منتهية قبل تاريخ الجلسة': 'expired before the session date',
    'لم تُسجَّل الدفعة ولا التمديد لهذه الجلسة.': 'No batch or dilution was recorded for this session.',
    'خُصم من المخزون': 'Taken from stock',
    '✏️ تعديل بيانات المنتج': '✏️ Edit product details',
    'الدفعة (LOT)': 'Batch (LOT)',
    'الصلاحية': 'Expiry',
    'التمديد': 'Dilution',
    'حفظ رغم ذلك': 'Save anyway',
    '✅ حُفظت بيانات المنتج': '✅ Product details saved',
    '⚠️ الجلسة لم تعد موجودة': '⚠️ The session no longer exists',
    'ملاحظات سريرية، مضاعفات أو عدمها…': 'Clinical notes, complications or none…',
    'سمِّ كل منتج باسمه التجاري (مثل Botox أو Dysport أو Juvéderm Voluma) من': 'Name each product by its brand (such as Botox, Dysport or Juvéderm Voluma) on the',
    '، أو أضف لكل ماركة علاجاً مستقلاً — وحدات التوكسين لا تتساوى بين الماركات.': ', or add a separate treatment for each brand — toxin units are not interchangeable between brands.',
    'رقم الدفعة: حتى 60 حرفاً': 'Batch number: up to 60 characters',
    'تاريخ الصلاحية غير صحيح': 'The expiry date is not valid',
    'التمديد: كمية المحلول من 0.1 إلى 20 مل': 'Dilution: diluent from 0.1 to 20 ml',
    'التمديد: وحدات العبوة عدد صحيح من 1 إلى 1000': 'Dilution: vial units a whole number from 1 to 1000',
    'طريقة الحقن غير معروفة': 'Unknown technique'
  });
  if (P) P.push(
    [/^⚠️ بلغت النقاط الحدّ الأقصى \((\d+)\)$/, '⚠️ The points reached the maximum ($1)'],
    [/^⚠️ تكلفة «(.+)» غير صحيحة$/, '⚠️ The cost of «$1» is not valid'],
    [/^⚠️ نقاط «(.+)» غير صالحة$/, '⚠️ The points of «$1» are not valid'],
    [/^✅ سُجّلت جلسة الوجه: (.+)$/, '✅ Face session recorded: $1'],
    [/^✅ أُضيفت إلى الخطة: (.+)$/, '✅ Added to the plan: $1'],
    [/^✓ رُفعت (\d+) صور$/, '✓ $1 photos uploaded'],
    [/^⚠️ «(.+)» — (رقم الدفعة: حتى 60 حرفاً|تاريخ الصلاحية غير صحيح|التمديد: كمية المحلول من 0\.1 إلى 20 مل|التمديد: وحدات العبوة عدد صحيح من 1 إلى 1000|طريقة الحقن غير معروفة)$/, function (m, n, why) {
      var W = { 'رقم الدفعة: حتى 60 حرفاً': 'Batch number: up to 60 characters', 'تاريخ الصلاحية غير صحيح': 'The expiry date is not valid', 'التمديد: كمية المحلول من 0.1 إلى 20 مل': 'Dilution: diluent from 0.1 to 20 ml', 'التمديد: وحدات العبوة عدد صحيح من 1 إلى 1000': 'Dilution: vial units a whole number from 1 to 1000', 'طريقة الحقن غير معروفة': 'Unknown technique' };
      return '⚠️ «' + n + '» — ' + W[why]; }],
    [/^⚠️ صلاحية (.+) منتهية قبل تاريخ الجلسة\. المتابعة بالحفظ؟$/, '⚠️ $1 expired before the session date. Save anyway?'],
    [/^⚠️ الصلاحية \((.+)\) منتهية قبل تاريخ الجلسة\. المتابعة بالحفظ؟$/, '⚠️ The expiry ($1) is before the session date. Save anyway?'],
    [/^⚠️ لم تُحفظ بيانات المنتج — (.+)$/, '⚠️ Product details were not saved — $1'],
    [/^(\d+(?:\.\d+)?) مل \/ (\d+) (?:وحدة|وحدات) — (\d+(?:\.\d+)?) (?:وحدة|وحدات) لكل 0\.1 مل$/, '$1 ml / $2 units — $3 units per 0.1 ml'],
    [/^(?:✓ رُفعت (\d+) — )?⚠️ تعذّر رفع الصورة: (.+)$/, function (m, n, why) { return (n ? '✓ ' + n + ' uploaded — ' : '') + '⚠️ Could not upload the photo: ' + why; }],
    [/^🔁 نُسخت (\d+) نقطة — راجع الكميات ثم احفظ$/, '🔁 $1 points copied — review the amounts, then save'],
    [/^🔁 نُسخت (\d+) نقطة — وتُرك (\d+) علاج لم يعد معروضاً$/, '🔁 $1 points copied — $2 treatments no longer on offer were left out'],
    [/^في المسودة نقاط لـ«(.+)» — استبدالها بنقاط الجلسة السابقة؟$/, 'The draft has points for «$1» — replace them with the points of the previous session?'],
    [/^⚠️ لم تُحفظ الجلسة — الميزة بانتظار تحديث قاعدة البيانات$/, '⚠️ The session was not saved — the feature is waiting for a database update'],
    [/^⚠️ لم تُحفظ الجلسة — (.+)$/, '⚠️ The session was not saved — $1'],
    [/^⚠️ حُفظ (.+) فقط — (.+)$/, '⚠️ Only $1 was saved — $2'],
    [/^✅ تم التفعيل — أُضيفت (\d+) علاجات جاهزة، سعّرها من صفحة العلاجات$/, '✅ Turned on — $1 ready-made treatments were added; price them on the Treatments page']
  );
})();

/* ═══ M245 — ملفُّ التقويم (pp-ortho.js · تبويبُه ونوافذُه بـpatient-profile.html) ═══
   «التقويم» وحدها تحتمل معنى الروزنامة، فزرُّ التبويب يحمل data-en؛ «شهر» و«من» بالقاموس المشترك = Month · From، فموضعاهما هنا يحملان data-en. */
(function () {
  Object.assign(window.SyI18nDict, {
    'ملف التقويم': 'Orthodontic file',
    'سيفالومتريك': 'Cephalometric',
    'قيد الدراسة': 'Under assessment',
    'علاج فعّال': 'Active treatment',
    'مرحلة التثبيت': 'Retention',
    'منتهٍ': 'Finished',
    'متوقف': 'Stopped',
    'تقويم ثابت معدني': 'Fixed metal braces',
    'تقويم ثابت خزفي': 'Fixed ceramic braces',
    'تقويم ذاتي الربط': 'Self-ligating braces',
    'تقويم لساني': 'Lingual braces',
    'جهاز متحرك': 'Removable appliance',
    'جهاز وظيفي': 'Functional appliance',
    'موسّع فك': 'Expander',
    'تقويم شفاف': 'Clear aligners',
    'جهاز آخر': 'Other appliance',
    'الفكان': 'Both arches',
    'صنف I': 'Class I',
    'صنف II': 'Class II',
    'صنف III': 'Class III',
    'صنف II قسم 1': 'Class II div 1',
    'صنف II قسم 2': 'Class II div 2',
    'حدبة لحدبة': 'End-on',
    'صنف I هيكلي': 'Skeletal Class I',
    'صنف II هيكلي': 'Skeletal Class II',
    'صنف III هيكلي': 'Skeletal Class III',
    'زاوية منخفضة': 'Low angle',
    'نمط طبيعي': 'Normal pattern',
    'زاوية مرتفعة': 'High angle',
    'محدّب': 'Convex',
    'مستقيم': 'Straight',
    'مقعّر': 'Concave',
    'الجانب الأيمن': 'Right side',
    'الجانب الأيسر': 'Left side',
    'ثنائية الجانب': 'Bilateral',
    'أمامية': 'Anterior',
    'خلفية': 'Posterior',
    'أمامية وخلفية': 'Anterior and posterior',
    'جيدة': 'Good',
    'متوسطة': 'Fair',
    'ضعيفة': 'Poor',
    'مص الإصبع': 'Thumb sucking',
    'دفع اللسان': 'Tongue thrust',
    'التنفس الفموي': 'Mouth breathing',
    'صرير الأسنان': 'Bruxism',
    'قضم الأظافر': 'Nail biting',
    'عادات الشفة': 'Lip habits',
    'خفيف': 'Mild',
    'متوسط': 'Moderate',
    'شديد': 'Severe',
    'ملم': 'mm',
    'منطبق': 'Coincident',
    'نحو اليمين': 'to the right',
    'نحو اليسار': 'to the left',
    'نعم': 'Yes',
    'بيانات الملف': 'File details',
    'حالة الملف': 'File status',
    'الجهاز': 'Appliance',
    'الفك': 'Arch',
    'بدء العلاج': 'Treatment start',
    'فك الجهاز وبدء التثبيت': 'Appliance removed, retention started',
    'تاريخ التوقف': 'Stop date',
    'نهاية العلاج': 'Treatment end',
    'سبب التوقف': 'Reason for stopping',
    'المدة المتوقعة': 'Expected duration',
    'مدة العلاج': 'Treatment time',
    'تجاوز العلاج المدة المتوقعة': 'Treatment has passed its expected duration',
    'الحالة باختصار': 'Case at a glance',
    'تصنيف Angle': 'Angle class',
    'البروز الأفقي (Overjet)': 'Overjet',
    'التغطية العمودية (Overbite)': 'Overbite',
    'الازدحام العلوي': 'Upper crowding',
    'الازدحام السفلي': 'Lower crowding',
    'الفراغات العلوية': 'Upper spacing',
    'الفراغات السفلية': 'Lower spacing',
    'الخط المتوسط العلوي': 'Upper midline',
    'الخط المتوسط السفلي': 'Lower midline',
    'لم يُسجَّل التشخيص بعد — سجّله من تبويب «التشخيص».': 'No diagnosis recorded yet — record it from the «Diagnosis» tab.',
    'جلسة التقويم في سجل الجلسات:': 'Orthodontic session in the sessions log:',
    '— الحساب والدفعات من سجل الجلسات كما هي.': '— billing and payments stay in the sessions log as they are.',
    'لم يُسجَّل التشخيص التقويمي بعد': 'No orthodontic diagnosis recorded yet',
    'تسجيل التشخيص': 'Record the diagnosis',
    'عام': 'General',
    'هيكلي ووجهي': 'Skeletal and facial',
    'العلاقات الإطباقية': 'Occlusal relationships',
    'الأقواس والخط المتوسط': 'Arches and midline',
    'تاريخ التشخيص': 'Diagnosis date',
    'الشكوى الرئيسية': 'Chief complaint',
    'العادات الفموية': 'Oral habits',
    'صحة الفم': 'Oral hygiene',
    'المفصل الفكي الصدغي': 'TMJ',
    'الصنف الهيكلي': 'Skeletal class',
    'النمط العمودي': 'Vertical pattern',
    'الوجه الجانبي': 'Profile',
    'الأرحاء — يمين': 'Molars — right',
    'الأرحاء — يسار': 'Molars — left',
    'الأنياب — يمين': 'Canines — right',
    'الأنياب — يسار': 'Canines — left',
    'عضة معكوسة أمامية': 'Anterior crossbite',
    'عضة معكوسة خلفية': 'Posterior crossbite',
    'عضة مفتوحة': 'Open bite',
    'خلاصة التشخيص': 'Diagnosis summary',
    'ملفات المريض التقويمية': 'The patient\'s orthodontic files',
    'ملف التقويم يحتاج تحديث قاعدة البيانات — حدّث الصفحة وأعد المحاولة': 'The orthodontic file needs a database update — refresh the page and try again',
    'لا يوجد ملف تقويم لهذا المريض': 'This patient has no orthodontic file',
    'للمريض جلسة تقويم مسجّلة — تُقترح بيانات الملف منها.': 'The patient has a recorded orthodontic session — the file details are suggested from it.',
    'افتح ملفاً لتسجيل التشخيص التقويمي ومتابعة مراحل العلاج.': 'Open a file to record the orthodontic diagnosis and follow the treatment stages.',
    'لا يغيّر الملف شيئاً في الجلسات أو الحساب.': 'The file changes nothing in the sessions or the account.',
    'فتح ملف تقويم': 'Open an orthodontic file',
    'تغيير الحالة': 'Change status',
    'تعديل التشخيص': 'Edit diagnosis',
    'ملف جديد': 'New file',
    'حذف الملف': 'Delete the file',
    'تحليل السيفالومتريك': 'Cephalometric analysis',
    'قريباً — يُضاف هنا تحليل صورة السيفالومتريك وربطه بملف التقويم.': 'Coming soon — cephalometric image analysis will be added here and linked to the orthodontic file.',
    'بيانات ملف التقويم': 'Orthodontic file details',
    'تاريخ بدء العلاج': 'Treatment start date',
    'المدة المتوقعة (بالأشهر)': 'Expected duration (months)',
    'تفاصيل الجهاز (اختياري)': 'Appliance details (optional)',
    'مثال: MBT 0.022': 'Example: MBT 0.022',
    'ملف التقويم توثيق سريري — لا يغيّر الجلسات ولا الحساب.': 'The orthodontic file is clinical documentation — it changes neither the sessions nor the account.',
    'حفظ الملف': 'Save file',
    'حالة ملف التقويم': 'Orthodontic file status',
    'سبب التوقف (اختياري)': 'Reason for stopping (optional)',
    'مثال: لم يعد المريض لإكمال العلاج': 'Example: the patient did not return to complete treatment',
    'حفظ الحالة': 'Save status',
    'تاريخ فك الجهاز': 'Appliance removal date',
    'تاريخ نهاية العلاج': 'Treatment end date',
    'الملف قيد الدراسة: يُسجَّل التشخيص والخطة قبل بدء العلاج.': 'The file is under assessment: the diagnosis and plan are recorded before treatment starts.',
    'الجهاز في الفم والعلاج جارٍ — يظهر السلك على المخطط.': 'The appliance is in the mouth and treatment is under way — the wire shows on the chart.',
    'فُكّ الجهاز وبدأت مرحلة التثبيت — يختفي السلك عن المخطط.': 'The appliance is off and retention has begun — the wire leaves the chart.',
    'اكتمل العلاج والتثبيت — يُغلق الملف ويبقى في تاريخ المريض.': 'Treatment and retention are complete — the file closes and stays in the patient\'s history.',
    'توقف العلاج قبل اكتماله — يُغلق الملف ويبقى في تاريخ المريض.': 'Treatment stopped before completion — the file closes and stays in the patient\'s history.',
    'التشخيص التقويمي': 'Orthodontic diagnosis',
    'مثال: بروز الأسنان الأمامية': 'Example: protruding front teeth',
    'البروز الأفقي Overjet (ملم)': 'Overjet (mm)',
    'التغطية العمودية Overbite (ملم)': 'Overbite (mm)',
    'القيمة السالبة في Overjet تعني عضة معكوسة أمامية، وفي Overbite تعني عضة مفتوحة.': 'A negative Overjet means an anterior crossbite; a negative Overbite means an open bite.',
    'الازدحام العلوي (ملم)': 'Upper crowding (mm)',
    'الازدحام السفلي (ملم)': 'Lower crowding (mm)',
    'الفراغات العلوية (ملم)': 'Upper spacing (mm)',
    'الفراغات السفلية (ملم)': 'Lower spacing (mm)',
    'انحراف الخط المتوسط العلوي (ملم)': 'Upper midline shift (mm)',
    'انحراف الخط المتوسط السفلي (ملم)': 'Lower midline shift (mm)',
    'اتجاه انحراف الخط المتوسط العلوي': 'Direction of the upper midline shift',
    'اتجاه انحراف الخط المتوسط السفلي': 'Direction of the lower midline shift',
    'مثال: طقطقة في الجانب الأيمن': 'Example: clicking on the right side',
    'مثال: صنف II قسم 1 مع ازدحام متوسط في القوس السفلي': 'Example: Class II div 1 with moderate lower crowding',
    'عرض تاريخي للقراءة فقط — أنهِ العرض للتعديل': 'Historical view, read-only — end it to edit',
    'حسابك غير نشط — لا يمكن تعديل ملف التقويم': 'Your account is inactive — the orthodontic file cannot be edited',
    'للمريض ملف تقويم مفتوح — أغلقه قبل فتح ملف آخر': 'The patient has an open orthodontic file — close it before opening another',
    'قيمة غير مقبولة — راجع التواريخ والقياسات': 'Value not accepted — check the dates and measurements',
    'المدة المتوقعة بين 1 و120 شهراً': 'The expected duration is between 1 and 120 months',
    'النص طويل — اختصره': 'The text is too long — shorten it',
    'اختر تاريخ بدء العلاج': 'Choose the treatment start date',
    'تاريخ بدء العلاج في المستقبل': 'The treatment start date is in the future',
    'فشل حفظ ملف التقويم': 'Could not save the orthodontic file',
    'فُتح ملف التقويم': 'Orthodontic file opened',
    'حُفظت بيانات الملف': 'File details saved',
    'التاريخ في المستقبل': 'The date is in the future',
    'اختر التاريخ': 'Choose the date',
    'سجّل بدء العلاج أولاً (علاج فعّال) قبل مرحلة التثبيت': 'Record the treatment start first (Active treatment) before retention',
    'التاريخ قبل بدء العلاج': 'The date is before the treatment start',
    'التاريخ قبل فك الجهاز': 'The date is before the appliance removal',
    'قيمة غير مقبولة': 'Value not accepted',
    'فشل حفظ حالة الملف': 'Could not save the file status',
    'حُفظت حالة الملف': 'File status saved',
    'قياس غير مقبول — أدخل رقماً بالمليمتر ضمن المدى': 'Measurement not accepted — enter a number in millimetres within range',
    'تاريخ التشخيص في المستقبل': 'The diagnosis date is in the future',
    'فشل حفظ التشخيص': 'Could not save the diagnosis',
    'حُفظ التشخيص': 'Diagnosis saved',
    'حذف ملف التقويم': 'Delete the orthodontic file',
    'يُحذف الملف وتشخيصه نهائياً.\nجلسات التقويم ودفعاتها في سجل الجلسات لا تتأثر.': 'The file and its diagnosis are deleted permanently.\nOrthodontic sessions and their payments in the sessions log are not affected.',
    'فشل حذف ملف التقويم': 'Could not delete the orthodontic file',
    'حُذف ملف التقويم': 'Orthodontic file deleted',
    'ملفات التقويم': 'Orthodontic files',
    'تعذّر تحميل ملف التقويم — تحقق من الاتصال ثم حدّث الصفحة': 'Could not load the orthodontic file — check the connection, then refresh the page',
    'تعذّر تحميل ملف التقويم — حدّث الصفحة وأعد المحاولة': 'Could not load the orthodontic file — refresh the page and try again',
    'يُحذف الملف وتشخيصه نهائياً.': 'The file and its diagnosis are deleted permanently.',
    'جلسات التقويم ودفعاتها في سجل الجلسات لا تتأثر.': 'Orthodontic sessions and their payments in the sessions log are not affected.'
  });
})();

/* ═══ M247 — زياراتُ التقويم (pp-ortho.js · نافذتُها بـpatient-profile.html) ═══
   «بعد» و«الحالي» و«أسبوع» كلماتٌ عامة، فمواضعُها هنا تحمل data-en (in · current · weeks). أسماءُ الأسلاك لاتينيةٌ أصلاً. */
(function () {
  Object.assign(window.SyI18nDict, {
    'الزيارات': 'Visits',
    'نيكل تيتانيوم (NiTi)': 'Nickel titanium (NiTi)',
    'بيتا تيتانيوم (TMA)': 'Beta titanium (TMA)',
    'ستانلس ستيل (SS)': 'Stainless steel (SS)',
    'مطاط صنف II': 'Class II elastics',
    'مطاط صنف III': 'Class III elastics',
    'مطاط متصالب': 'Cross elastics',
    'مطاط صندوقي': 'Box elastics',
    'مطاط مثلثي': 'Triangle elastics',
    'مطاط عمودي': 'Vertical elastics',
    'مطاط الخط المتوسط': 'Midline elastics',
    'مطاط آخر': 'Other elastics',
    'الجانبان': 'Both sides',
    'المنطقة الأمامية': 'Anterior',
    'تبديل الأربطة': 'Ligature change',
    'سلسلة مطاطية': 'Power chain',
    'ثني السلك': 'Wire bend',
    'تطويق': 'Banding',
    'سحل بين الأسنان': 'IPR',
    'تعليمات المطاط': 'Elastics instructions',
    'فك الجهاز': 'Debond',
    'تسليم المثبّت': 'Retainer delivery',
    'مراجعة المثبّت': 'Retainer check',
    'صور وسجلات': 'Photos and records',
    'زيارة إسعافية': 'Emergency visit',
    'تعاون جيد': 'Good cooperation',
    'تعاون متوسط': 'Fair cooperation',
    'تعاون ضعيف': 'Poor cooperation',
    'نظافة جيدة': 'Good hygiene',
    'نظافة متوسطة': 'Fair hygiene',
    'نظافة ضعيفة': 'Poor hygiene',
    'ساعة يومياً': 'hours a day',
    'موعد محجوز': 'booked appointment',
    'فات موعدها — بلا موعد محجوز': 'overdue — no appointment booked',
    'متوقعة — بلا موعد محجوز': 'expected — no appointment booked',
    'المتابعة': 'Follow-up',
    'عدد الزيارات': 'Visits',
    'الزيارة القادمة': 'Next visit',
    'السلك السفلي الحالي': 'Current lower wire',
    'السلك العلوي الحالي': 'Current upper wire',
    'المطاط الحالي': 'Current elastics',
    'لم يُسجَّل سلك لهذا الفك بعد.': 'No wire recorded for this arch yet.',
    'سفلي': 'Lower',
    'علوي': 'Upper',
    'سلك جديد': 'New wire',
    'تعديل الزيارة': 'Edit the visit',
    'حذف الزيارة': 'Delete the visit',
    'من سجل الجلسات': 'From the sessions log',
    'سجل الزيارات يحتاج تحديث قاعدة البيانات — حدّث الصفحة وأعد المحاولة': 'The visit log needs a database update — refresh the page and try again',
    'زيارات التقويم': 'Orthodontic visits',
    'زيارة جديدة': 'New visit',
    'الملف مغلق — لا تُضاف إليه زيارات.': 'The file is closed — no visits can be added to it.',
    'مسار الأسلاك': 'Wire sequence',
    'لا زيارات مسجّلة بعد': 'No visits recorded yet',
    'سجّل في كل زيارة السلك والمطاط وما تمّ — يظهر مسار الأسلاك تلقائياً.': 'Record the wire, the elastics and what was done at each visit — the wire sequence appears by itself.',
    'سجّل في كل زيارة ما تمّ وموعد الزيارة القادمة.': 'Record what was done and the next appointment at each visit.',
    '— بلا سلك —': '— No wire —',
    'سلك آخر…': 'Another wire…',
    'نوع المطاط': 'Elastic type',
    'موضع المطاط': 'Elastic position',
    'قياس المطاط': 'Elastic size',
    'ساعة/يوم': 'hrs/day',
    'ساعات الارتداء يومياً': 'Hours worn a day',
    'إزالة المطاط': 'Remove the elastic',
    'الملف مغلق — لا تُضاف إليه زيارات': 'The file is closed — no visits can be added to it',
    'تعديل زيارة التقويم': 'Edit orthodontic visit',
    'زيارة تقويم جديدة': 'New orthodontic visit',
    'الزيارة لم تعد متاحة — أغلق النافذة وأعد المحاولة': 'The visit is no longer available — close the window and try again',
    'اختر تاريخ الزيارة': 'Choose the visit date',
    'تاريخ الزيارة في المستقبل — سجّلها يوم إجرائها': 'The visit date is in the future — record it on the day it happens',
    'اسم السلك طويل — اختصره': 'The wire name is too long — shorten it',
    'سطر مطاط غير مكتمل — راجع القياس وساعات الارتداء (1–24)': 'An elastics row is incomplete — check the size and the hours worn (1–24)',
    'ستة أسطر مطاط على الأكثر': 'Six elastics rows at most',
    'الزيارة القادمة بين أسبوع و52 أسبوعاً': 'The next visit is between 1 and 52 weeks away',
    'سجّل ما تمّ في الزيارة: السلك أو المطاط أو الإجراء أو ملاحظة': 'Record what was done at the visit: the wire, the elastics, the procedure or a note',
    'تاريخ الزيارة قبل بدء العلاج': 'The visit date is before the treatment start',
    'فشل حفظ الزيارة': 'Could not save the visit',
    'حُفظت الزيارة': 'Visit saved',
    'سُجّلت زيارة التقويم': 'Orthodontic visit recorded',
    'حذف زيارة التقويم': 'Delete the orthodontic visit',
    'فشل حذف الزيارة': 'Could not delete the visit',
    'حُذفت الزيارة': 'Visit deleted',
    'يُحذف الملف وتشخيصه وزياراته المسجّلة نهائياً.': 'The file, its diagnosis and its recorded visits are deleted permanently.',
    'السلك بعد الزيارة': 'Wire after the visit',
    'السلك العلوي': 'Upper wire',
    'السلك السفلي': 'Lower wire',
    'اسم السلك العلوي': 'Upper wire name',
    'اسم السلك السفلي': 'Lower wire name',
    'المطاط': 'Elastics',
    'مطاط': 'Elastics',
    'ما تمّ في الزيارة': 'Done at the visit',
    'نظافة الفم': 'Oral hygiene',
    'تعاون المريض': 'Patient cooperation',
    'بعد (بالأسابيع)': 'In (weeks)',
    'المخطط للزيارة القادمة (اختياري)': 'Planned for the next visit (optional)',
    'مثال: تبديل السلك السفلي إلى 0.016x0.022': 'Example: change the lower wire to 0.016x0.022',
    'زيارة التقويم بلا تكلفة — حساب العلاج على جلسته في سجل الجلسات.': 'An orthodontic visit has no charge — the treatment is billed on its session in the sessions log.',
    'حفظ الزيارة': 'Save visit'
  });
  window.SyI18nPatterns.push(
    [/^تُحذف الزيارة المسجّلة بتاريخ (.+) نهائياً\.$/, 'The visit recorded on $1 is deleted permanently.']
  );
})();

/* ═══ M248 — حاصراتُ ملف التقويم والمطاطُ مرسوماً (pp-ortho.js · تبويبُ «الجهاز») ═══ */
(function () {
  Object.assign(window.SyI18nDict, {
    'حاصرة': 'Bracket',
    'طوق': 'Band',
    'حاصرة ساقطة': 'Debonded bracket',
    'بلا حاصرة': 'No bracket',
    'سن مفقود': 'Missing tooth',
    'المطاط من سن': 'Elastic from tooth',
    'من سن': 'From tooth',
    'المطاط إلى سن': 'Elastic to tooth',
    'إلى سن': 'To tooth',
    '⚠️ حاصرات ساقطة تحتاج إعادة لصق:': '⚠️ Debonded brackets waiting for a rebond:',
    'مخطط الجهاز التقويمي': 'Orthodontic appliance diagram',
    'الجهاز على الأسنان': 'The appliance on the teeth',
    '💾 حفظ الحاصرات': '💾 Save brackets',
    '✏️ تعديل الحاصرات': '✏️ Edit brackets',
    /* ج1 (M308): مكوّنات الجهاز المتحرك */
    '✏️ تعديل الجهاز': '✏️ Edit appliance',
    '💾 حفظ الجهاز': '💾 Save appliance',
    '↺ الجهاز التلقائي': '↺ Default appliance',
    'ضمّة آدمز': 'Adams clasp',
    'ضمّة كروية': 'Ball clasp',
    'ضمّة C': 'C clasp',
    'نابض': 'Spring',
    'قوس شفوي علوي': 'Upper labial bow',
    'قوس شفوي سفلي': 'Lower labial bow',
    'برغي توسيع علوي': 'Upper expansion screw',
    'برغي توسيع سفلي': 'Lower expansion screw',
    'مستوى عضّ أمامي': 'Anterior bite plane',
    'رفع عضّة خلفي': 'Posterior bite blocks',
    'على السن': 'On the tooth',
    'على الجهاز': 'On the appliance',
    'صفيحة أكريلية بلا مكوّنات': 'Acrylic plate with no components',
    'اختر المكوّن ثم اضغط السن لوضعه، واضغطه ثانيةً لإزالته. لا يُحفظ شيء قبل «حفظ الجهاز».': 'Pick a component, then tap a tooth to place it; tap again to remove it. Nothing is saved before “Save appliance”.',
    'الجهاز المرسوم هو التلقائي — عدّله ليطابق جهاز المريض.': 'The appliance drawn is the default one — edit it to match the patient’s appliance.',
    'الملف في مرحلة التثبيت.': 'The file is in retention.',
    'الملف مغلق — المخطط يعرض آخر جهاز مسجّل.': 'The file is closed — the diagram shows the last appliance recorded.',
    '⚠️ فشل حفظ الجهاز': '⚠️ Could not save the appliance',
    '✅ حُفظ الجهاز': '✅ Appliance saved',
    'مكوّنات جهاز التقويم': 'Orthodontic appliance components',
    'تفعيل البرغي': 'Screw activation',
    'تفعيل النابض': 'Spring activation',
    'سحل الأكريل': 'Acrylic trimming',
    'شدّ الضمّات': 'Clasp adjustment',
    /* ج4: جهاز مختلف لكل فك */
    'جهاز الفك السفلي (إن اختلف)': 'Lower-arch appliance (if different)',
    'تفاصيل جهاز الفك السفلي (اختياري)': 'Lower-arch appliance details (optional)',
    'الأسنان اللبنية بلا حاصرة تلقائياً — أضفها من «تعديل الحاصرات».': 'Primary teeth carry no bracket by default — add one from “Edit brackets”.',
    '⚠️ المطاط يُمدّ بين الأسنان الدائمة': '⚠️ Elastics run between permanent teeth',
    'كالفك العلوي': 'Same as the upper arch',
    '✏️ تعديل الجهاز السفلي': '✏️ Edit lower appliance',
    '✏️ تعديل الجهاز العلوي': '✏️ Edit upper appliance',
    'على الجهاز السفلي': 'On the lower appliance',
    'على الجهاز العلوي': 'On the upper appliance',
    /* ج3: الزيارة السريعة من تبويب الجهاز */
    'زيارة سريعة': 'Quick visit',
    '⚡ زيارة سريعة': '⚡ Quick visit',
    '💾 حفظ الزيارة': '💾 Save visit',
    'تفاصيل أكثر': 'More details',
    'تبديل إلى': 'Change to',
    'السلك العلوي بعد الزيارة': 'Upper wire after the visit',
    'السلك السفلي بعد الزيارة': 'Lower wire after the visit',
    'لا مطاط': 'No elastics',
    'اضغط السن الثاني لمدّ المطاط من السن': 'Tap the second tooth to stretch the elastic from tooth',
    'لمدّ مطاط: اضغط سنّاً ثم السن الآخر. لإزالته: اضغط ✕ أو خطَّه على المخطط.': 'To add an elastic: tap a tooth, then the other tooth. To remove it: tap ✕ or its line on the chart.',
    'الزيارة القادمة بعد': 'Next visit in',
    'أسابيع': 'weeks',
    'تُسجَّل بتاريخ اليوم. لا يُحفظ شيء قبل «حفظ الزيارة» — الرسمُ والملاحظات من «تفاصيل أكثر».': 'Recorded with today’s date. Nothing is saved before “Save visit” — the fee and the notes are under “More details”.',
    /* ج2: الموسّع · الشفاف · الوظيفي · اللساني */
    'أتاشمنت': 'Attachment',
    'بلوكات العضّ': 'Bite blocks',
    'لا أتاشمنت مسجّلة': 'No attachments recorded',
    'لا مكوّنات مسجّلة': 'No components recorded',
    'لا أتاشمنت مسجّلة بعد — «تعديل الجهاز» لوضعها على أسنانها.': 'No attachments recorded yet — use “Edit appliance” to place them on their teeth.',
    'تقويم لساني — الحاصرات والسلك على الوجه اللساني (تظهر بالمنظر الإطباقي على المخطط).': 'Lingual braces — the brackets and the wire are on the lingual side (shown in the occlusal view of the chart).',
    'الجهاز المسجّل للملف ليس ثابتاً — لا حاصرات على الأسنان.': 'The appliance recorded for this file is not fixed — no brackets on the teeth.',
    'اضغط السن لتبديل حالته: حاصرة ← طوق ← حاصرة ساقطة ← بلا حاصرة. لا يُحفظ شيء قبل «حفظ الحاصرات».': 'Tap a tooth to change its state: bracket → band → debonded bracket → no bracket. Nothing is saved before “Save brackets”.',
    'مطاط بلا مسار معتاد لا يُرسم — حدّد سنَّيه في نافذة الزيارة ليظهر على المخطط.': 'An elastic with no usual path is not drawn — choose its two teeth in the visit window to show it on the diagram.',
    'الملف في مرحلة التثبيت — فُكّ الجهاز الثابت.': 'The file is in retention — the fixed appliance has been removed.',
    'الملف مغلق — المخطط يعرض آخر حالة مسجّلة للحاصرات.': 'The file is closed — the diagram shows the last recorded state of the brackets.',
    '⚠️ فشل حفظ الحاصرات': '⚠️ Could not save the brackets',
    'حاصرات ملف التقويم': 'Orthodontic file brackets',
    '✅ حُفظت الحاصرات': '✅ Brackets saved'
  });
})();

/* ═══ M249 — صورُ التقويم بالمراحل والمقارنة (pp-ortho.js · تبويبُ «الصور») ═══ */
(function () {
  Object.assign(window.SyI18nDict, {
    'الصور': 'Photos',
    'أثناء العلاج': 'During treatment',
    'وجه أمامي': 'Face — front',
    'وجه مع ابتسامة': 'Face — smiling',
    'وجه جانبي': 'Face — profile',
    'داخل الفم — أمامي': 'Intraoral — front',
    'داخل الفم — يمين': 'Intraoral — right',
    'داخل الفم — يسار': 'Intraoral — left',
    'إطباقي علوي': 'Upper occlusal',
    'إطباقي سفلي': 'Lower occlusal',
    'لقطة أخرى': 'Other view',
    'صور التقويم تحتاج تحديث قاعدة البيانات — حدّث الصفحة وأعد المحاولة': 'Orthodontic photos need a database update — refresh the page and try again',
    'صور التقويم تحتاج تحديث قاعدة البيانات': 'Orthodontic photos need a database update',
    'إضافة صور': 'Add photos',
    'مرحلة الصورة': 'Photo stage',
    'لقطة الصورة': 'Photo view',
    '📷 اختيار الصور': '📷 Choose photos',
    'اختر المرحلة واللقطة ثم الصور. تُحفظ صوراً سريرية للمريض وتظهر أيضاً في تبويب «الملفات».': 'Choose the stage and the view, then the photos. They are saved as the patient’s clinical photos and also appear in the “Files” tab.',
    'فتح الصورة': 'Open photo',
    'حذف الصورة': 'Delete photo',
    'لا صور لهذه المرحلة بعد.': 'No photos for this stage yet.',
    'مقارنة مرحلتين': 'Compare two stages',
    'مرحلة المقارنة الأولى': 'First comparison stage',
    'مرحلة المقارنة الثانية': 'Second comparison stage',
    'فتح المقارنة': 'Open comparison',
    'لا لقطة مشتركة بين المرحلتين — صوّر اللقطة نفسها في كل مرحلة لتظهر المقارنة.': 'No view in common between the two stages — take the same view at each stage for the comparison to appear.',
    'تعذّر فتح الصورة': 'Could not open the photo',
    'جارٍ الرفع…': 'Uploading…',
    '⚠️ اختر المرحلة واللقطة': '⚠️ Choose the stage and the view',
    '⚠️ تعذّر الرفع — حدّث الصفحة وأعد المحاولة': '⚠️ Upload failed — refresh the page and try again',
    '⚠️ اختر 12 صورة على الأكثر في المرة الواحدة': '⚠️ Choose 12 photos at most at a time',
    '⚠️ صور JPG أو PNG أو WebP فقط': '⚠️ JPG, PNG or WebP images only',
    'تعذّر حفظ مرحلة الصورة': 'Could not save the photo’s stage',
    'تعذّر الرفع': 'Upload failed',
    '— رُفع': '— uploaded',
    '✅ رُفعت الصور': '✅ Photos uploaded',
    'تُحذف الصورة نهائياً من ملف التقويم ومن ملفات المريض.': 'The photo is deleted permanently from the orthodontic file and from the patient’s files.',
    '⚠️ تعذّر الحذف — لم يُحذف شيء': '⚠️ Could not delete — nothing was deleted',
    '🗑 حُذفت الصورة': '🗑 Photo deleted'
  });
  window.SyI18nPatterns.push(
    [/^جارٍ الرفع… (\d+) \/ (\d+)$/, 'Uploading… $1 / $2'],
    [/^⚠️ (.+) — رُفع (\d+)$/, '⚠️ $1 — uploaded $2']
  );
})();

/* ═══ M250 — الخطةُ التقويمية والجراحية وطباعةُ الملف (pp-ortho.js · نافذتُها بـpatient-profile.html) ═══
   «الدعم» كلمةٌ عامة (Support) — فالتسميةُ هنا «الدعم التقويمي» (Anchorage). */
(function () {
  Object.assign(window.SyI18nDict, {
    'الخطة': 'Plan',
    'الجراحة التقويمية': 'Orthognathic surgery',
    'علاج بلا قلع': 'Non-extraction treatment',
    'علاج مع قلع': 'Extraction treatment',
    'تمويه تقويمي': 'Orthodontic camouflage',
    'تعديل نمو': 'Growth modification',
    'تقويم جراحي': 'Surgical orthodontics',
    'دعم أصغري': 'Minimum anchorage',
    'دعم متوسط': 'Moderate anchorage',
    'دعم أعظمي': 'Maximum anchorage',
    'الدعم التقويمي': 'Anchorage',
    'لوفور I للفك العلوي': 'Le Fort I (maxilla)',
    'شطر سهمي للفك السفلي (BSSO)': 'Bilateral sagittal split (BSSO)',
    'تجميل الذقن': 'Genioplasty',
    'توسيع جراحي للفك العلوي (SARPE)': 'Surgically assisted expansion (SARPE)',
    'قطع عظمي قطعي': 'Segmental osteotomy',
    'إجراء جراحي آخر': 'Another surgical procedure',
    'تحضير تقويمي قبل الجراحة': 'Pre-surgical orthodontics',
    'جاهز للجراحة': 'Ready for surgery',
    'أُجريت الجراحة': 'Surgery done',
    'تقويم بعد الجراحة': 'Post-surgical orthodontics',
    '🖨 طباعة الملف': '🖨 Print file',
    'لم تُسجَّل الخطة التقويمية بعد': 'No orthodontic plan recorded yet',
    '＋ تسجيل الخطة': '＋ Record the plan',
    'الخطة التقويمية': 'Orthodontic plan',
    '✏️ تعديل الخطة': '✏️ Edit plan',
    'نوع العلاج': 'Treatment type',
    'الأسنان المقرَّر قلعها': 'Teeth planned for extraction',
    'الأسنان المقرَّر قلعها (ترقيم FDI)': 'Teeth planned for extraction (FDI numbers)',
    'أهداف العلاج': 'Treatment goals',
    'مراحل العلاج': 'Treatment stages',
    'خطة التثبيت': 'Retention plan',
    'ملاحظات الخطة': 'Plan notes',
    'ملاحظات الخطة (اختياري)': 'Plan notes (optional)',
    'لا خطة جراحية لهذا الملف': 'No surgical plan for this file',
    'للحالات التي تحتاج جراحة فكّين مع التقويم.': 'For cases that need jaw surgery along with orthodontics.',
    '＋ خطة جراحية': '＋ Surgical plan',
    'الخطة الجراحية التقويمية': 'Surgical-orthodontic plan',
    '✏️ تعديل الخطة الجراحية': '✏️ Edit surgical plan',
    'مرحلة الجراحة': 'Surgery stage',
    'الإجراءات': 'Procedures',
    'الحركات المخطَّطة': 'Planned movements',
    'الجرّاح': 'Surgeon',
    'تاريخ الجراحة': 'Surgery date',
    'ملاحظات الجراحة': 'Surgery notes',
    'ملاحظات الجراحة (اختياري)': 'Surgery notes (optional)',
    'الحالة تحتاج جراحة تقويمية': 'The case needs orthognathic surgery',
    'إلغاء العلامة ثم الحفظ يمسح الخطة الجراحية من الملف.': 'Unticking the box and saving removes the surgical plan from the file.',
    'حفظ الخطة': 'Save plan',
    'مثال: تصحيح البروز وإغلاق الفراغات وتحقيق علاقة صنف I': 'e.g. correct the overjet, close the spaces and reach a Class I relationship',
    'مثال: رصف وتسوية ← إغلاق فراغات ← إنهاء': 'e.g. levelling and alignment → space closure → finishing',
    'مثال: مثبت ثابت 3-3 سفلي وهاولي علوي': 'e.g. lower fixed 3-3 retainer and upper Hawley',
    'مثال: تقديم الفك العلوي 4 ملم وإرجاع السفلي 3 ملم': 'e.g. maxillary advancement 4 mm and mandibular setback 3 mm',
    '⚠️ رقم سن غير صحيح — اكتب الأسنان بترقيم FDI مثل 14, 24': '⚠️ Invalid tooth number — write the teeth in FDI numbers, e.g. 14, 24',
    '⚠️ عدد الأسنان كبير — راجع الأرقام': '⚠️ Too many teeth — check the numbers',
    '⚠️ تاريخ الجراحة غير صحيح': '⚠️ Invalid surgery date',
    '⚠️ أدخل تاريخ الجراحة': '⚠️ Enter the surgery date',
    '⚠️ تاريخ جراحة أُجريت لا يكون في المستقبل': '⚠️ A surgery that was done cannot be dated in the future',
    '⚠️ راجع الخطة': '⚠️ Check the plan',
    '⚠️ فشل حفظ الخطة': '⚠️ Could not save the plan',
    '✅ حُفظت الخطة الجراحية': '✅ Surgical plan saved',
    '✅ حُفظت الخطة': '✅ Plan saved',
    'ما تمّ': 'What was done',
    'رقم النقابة': 'Syndicate number'
  });
})();

/* ═══ عارضُ الأشعة (xray-viewer.js) — لم يكن مترجماً؛ أُضيف مع M251 لأنه مدخلُ مساحة التحليل ═══ */
(function () {
  var D = window.SyI18nDict, add = {
    'الصورة السابقة': 'Previous image',
    'الصورة التالية': 'Next image',
    'ملء الشاشة': 'Full screen',
    'تنزيل الأصل': 'Download the original',
    'تحريك': 'Pan',
    'قياس': 'Measure',
    'سهم': 'Arrow',
    'دائرة': 'Circle',
    'مسح تعليق': 'Erase an annotation',
    'تراجع عن آخر تعليق': 'Undo the last annotation',
    'اللون': 'Colour',
    'لم تُحفظ التعديلات': 'The changes were not saved',
    'غير معايَرة — القياسُ بالبكسل': 'Not calibrated — measuring in pixels',
    'معايرة: ارسم خطاً فوق طولٍ معروف ثم أدخل طوله بالمليمتر': 'Calibration: draw a line over a known length, then enter its length in millimetres',
    'نص على الصورة': 'Text on the image',
    'يُحفظ فوق الصورة منفصلاً عنها — الأصلُ لا يتغيّر.': 'Saved over the image, apart from it — the original does not change.',
    'مثلاً: آفة ذروية؟': 'e.g. periapical lesion?',
    '… سيُحفظ': '… will be saved',
    'قراءة فقط — لم يُحفظ': 'Read only — not saved',
    'حُفظت التعليقات': 'Annotations saved',
    'لا اتصال': 'Offline',
    'قراءة فقط': 'Read only',
    'خطأ بالحفظ': 'Saving error',
    /* 19/12/2026: أداةُ «نص» ونوعُ الصورة بسطر العارض (ذروية · 🦷 36 · التاريخ) — كانا يبقيان عربيين بالإنجليزية */
    'نص': 'Text',
    'ذروية': 'Periapical',
    'مجنّحة': 'Bitewing',
    'بانوراما': 'Panoramic',
    'سيفالومترية': 'Cephalometric'
  };
  Object.keys(add).forEach(function (k) { if (D[k] == null) D[k] = add[k]; });   // لا يدوس ترجمةً قائمة
  window.SyI18nPatterns.push(
    [/^(-?[\d.]+) مم$/, '$1 mm'],
    [/^(\d+) بكسل$/, '$1 px'],
    [/^(?:📏 )?معايَرة \(([\d.]+) مم\/بكسل\)$/, '📏 Calibrated ($1 mm/px)'],
    [/^(?:📏 )?معايرةٌ من DICOM \(([\d.]+) مم\/بكسل\) — أعد المعايرة إن لزم$/, '📏 Calibrated from DICOM ($1 mm/px) — recalibrate if needed'],
    [/^معايرة جديدة — (?:📏 )?معايَرة \(([\d.]+) مم\/بكسل\)$/, 'New calibration — calibrated ($1 mm/px)'],
    [/^طولُ الخط المرسوم = (\d+) بكسل\.\s*أدخل طوله الحقيقي بالمليمتر \(طولُ زرعةٍ معروف، مسطرةُ الصورة، أو عرضُ تاج\)\.$/, 'The drawn line is $1 px. Enter its real length in millimetres (a known implant length, the image ruler, or a crown width).']
  );
})();

/* ═══ M251 — تحليلُ السيفالومتريك (ceph.js · ceph-core.js · زرُّه بعارض الأشعة xray-viewer.js) ═══ */
(function () {
  Object.assign(window.SyI18nDict, {
    '📐 تحليل': '📐 Analysis',
    'إغلاق (Esc)': 'Close (Esc)',
    'اعتماد': 'Approve',
    'اعتماد التحليل بنقاطه الحالية': 'Approve the analysis with its current points',
    'إعادة إلى مسودة': 'Back to draft',
    'إلغاء الاعتماد': 'Withdraw approval',
    'حذف التحليل': 'Delete the analysis',
    'التحاليل': 'Analyses',
    'معايرة': 'Calibrate',
    'معايرة: اسحب خطاً فوق طولٍ معروف (مسطرة حامل الأنف) ثم أدخل طوله بالمليمتر': 'Calibration: drag a line over a known length (the nasion-rod ruler), then enter its length in millimetres',
    'النقاط': 'Landmarks',
    'إزالة النقطة': 'Remove the point',
    'إزالة موضع هذه النقطة': 'Remove this point\'s position',
    'إعادة الضبط': 'Reset',
    'ملاءمة الشاشة': 'Fit to screen',
    'تراجع عن آخر خطوة': 'Undo the last step',
    'تحاليل السيفالومتريك': 'Cephalometric analyses',
    'الأسنان': 'Teeth',
    'تعذّر تحميل الصورة — تحقّق من الاتصال': 'Could not load the image — check the connection',
    'تعذّر فتح الصورة — تحقّق من الاتصال': 'Could not open the image — check the connection',
    '🔒 حسابك غير نشط — لا يمكن تعديل التحليل': '🔒 Your account is inactive — the analysis cannot be edited',
    '⚠️ تعذّرت قراءة التحليل — العرض للقراءة فقط حتى إعادة المحاولة': '⚠️ Could not read the analysis — view only until you retry',
    '⚠️ وُضعت النقاط على صورةٍ بمقاسٍ آخر — للعرض فقط؛ احذف التحليل وأعد رسمه': '⚠️ The points were placed on an image of another size — view only; delete the analysis and trace it again',
    'لم تُحفظ النقاط': 'The points were not saved',
    'تعذّر حفظ آخر تعديلات التحليل.\nالمغادرة تتجاهلها.': 'The latest changes to the analysis could not be saved.\nLeaving discards them.',
    'تعذّر حفظ آخر تعديلات التحليل. المغادرة تتجاهلها.': 'The latest changes to the analysis could not be saved. Leaving discards them.',
    'مغادرة بلا حفظ': 'Leave without saving',
    'حُذفت هذه الصورة': 'This image was deleted',
    'معتمد': 'Approved',
    'مسودة': 'Draft',
    'ضع كل النقاط اللازمة قبل الاعتماد': 'Place every required point before approving',
    'بلا معايرة — القياسات بالمليمتر تحتاجها': 'Not calibrated — millimetre measurements need it',
    'معايرة يدوية:': 'Manual calibration:',
    'معايرة من ملف DICOM:': 'Calibration from the DICOM file:',
    '⚠️ التحليل يحتاج تحديث قاعدة البيانات — حدّث الصفحة لاحقاً': '⚠️ The analysis needs a database update — refresh the page later',
    'معايرةُ DICOM قد تشمل تكبير الجهاز — للدقة عاير على مسطرة حامل الأنف.': 'DICOM calibration may include the machine\'s magnification — for accuracy, calibrate on the nasion-rod ruler.',
    '📏 اسحب خطاً فوق طولٍ معروف على الصورة': '📏 Drag a line over a known length on the image',
    '✓ اكتملت النقاط — اسحب أي نقطة لتصحيحها': '✓ All points placed — drag any point to correct it',
    'اسحب النقطة لتصحيحها:': 'Drag the point to correct it:',
    'انقر على الصورة لوضع:': 'Click the image to place:',
    'اختر تحليلاً واحداً على الأقل': 'Choose at least one analysis',
    '📏 معايرة القياس': '📏 Measurement calibration',
    'مثلاً 10': 'e.g. 10',
    'حفظ المعايرة': 'Save calibration',
    'قيمة غير صالحة — أدخل طولاً بين 0.1 و500 مم على خطٍّ أطول': 'Invalid value — enter a length between 0.1 and 500 mm on a longer line',
    'جارٍ حفظ المعايرة…': 'Saving the calibration…',
    '⚠️ لم تُحفظ المعايرة — تحقّق من الاتصال وأعد المحاولة': '⚠️ The calibration was not saved — check the connection and try again',
    '⚠️ حُذف التحليل من جهازٍ آخر — يُحفظ من جديد بالمحاولة التالية': '⚠️ The analysis was deleted on another device — it is saved again on the next attempt',
    '⚠️ لم يُحفظ التحليل — لا اتصال · يُعاد الحفظ عند عودة الاتصال': '⚠️ The analysis was not saved — offline · it is saved again when the connection returns',
    '⚠️ لم يُحفظ التحليل — يُعاد الحفظ عند عودة الاتصال': '⚠️ The analysis was not saved — it is saved again when the connection returns',
    'فشل اعتماد التحليل': 'Could not approve the analysis',
    '✅ اعتُمد التحليل': '✅ Analysis approved',
    'فشل حفظ التحليل': 'Could not save the analysis',
    'تُحذف نقاط هذه الصورة وتحليلها نهائياً. الصورة نفسها تبقى.': 'This image\'s points and analysis are deleted permanently. The image itself stays.',
    'فشل حذف التحليل': 'Could not delete the analysis',
    'حُذف التحليل': 'Analysis deleted',
    /* ceph-core.js: النقاط · المجموعات · التحاليل · المراحل */
    'السرج': 'Sella',
    'مركزُ السرج التركي': 'Centre of the sella turcica',
    'الناسيون': 'Nasion',
    'أقصى نقطةٍ أمامية على الدرز الجبهي الأنفي': 'Most anterior point of the frontonasal suture',
    'البوريون': 'Porion',
    'أعلى نقطةٍ على مجرى السمع الظاهر': 'Highest point of the external auditory meatus',
    'الأوربيتال': 'Orbitale',
    'أخفضُ نقطةٍ على الحافة السفلية للحجاج': 'Lowest point on the inferior margin of the orbit',
    'الباسيون': 'Basion',
    'أخفضُ نقطةٍ على الحافة الأمامية للثقبة العظمى': 'Lowest point on the anterior margin of the foramen magnum',
    'الشق الجناحي الفكي': 'Pterygomaxillary fissure',
    'أعلى وأخلفُ نقطةٍ على الشق الجناحي الفكي': 'Most posterior-superior point of the pterygomaxillary fissure',
    'الكونديليون': 'Condylion',
    'أعلى وأخلفُ نقطةٍ على لقمة الفك السفلي': 'Most posterior-superior point of the mandibular condyle',
    'الشوكة الأنفية الأمامية': 'Anterior nasal spine',
    'ذروةُ الشوكة الأنفية الأمامية': 'Tip of the anterior nasal spine',
    'النقطة A': 'Point A',
    'أعمقُ نقطةٍ على التقعّر الأمامي للفك العلوي': 'Deepest point of the anterior concavity of the maxilla',
    'ذروة جذر الثنية العلوية': 'Upper incisor apex',
    'ذروةُ جذر الثنية العلوية الأبرز': 'Root apex of the most prominent upper incisor',
    'حدّ الثنية العلوية': 'Upper incisor edge',
    'الحدُّ القاطع للثنية العلوية الأبرز': 'Incisal edge of the most prominent upper incisor',
    'الوجه الشفوي للثنية العلوية': 'Upper incisor labial surface',
    'أبرزُ نقطةٍ على الوجه الشفوي لتاج الثنية العلوية': 'Most prominent point of the labial surface of the upper incisor crown',
    'حدّ الثنية السفلية': 'Lower incisor edge',
    'الحدُّ القاطع للثنية السفلية الأبرز': 'Incisal edge of the most prominent lower incisor',
    'ذروة جذر الثنية السفلية': 'Lower incisor apex',
    'ذروةُ جذر الثنية السفلية الأبرز': 'Root apex of the most prominent lower incisor',
    'الوجه الشفوي للثنية السفلية': 'Lower incisor labial surface',
    'أبرزُ نقطةٍ على الوجه الشفوي لتاج الثنية السفلية': 'Most prominent point of the labial surface of the lower incisor crown',
    'النقطة B': 'Point B',
    'أعمقُ نقطةٍ على التقعّر الأمامي للفك السفلي': 'Deepest point of the anterior concavity of the mandible',
    'البوغونيون': 'Pogonion',
    'أبرزُ نقطةٍ أمامية على الذقن العظمي': 'Most anterior point of the bony chin',
    'الغناثيون': 'Gnathion',
    'منتصفُ محيط الذقن بين البوغونيون والمنتون': 'Midpoint of the chin outline between pogonion and menton',
    'المنتون': 'Menton',
    'أخفضُ نقطةٍ على ارتفاق الفك السفلي': 'Lowest point of the mandibular symphysis',
    'الغونيون': 'Gonion',
    'أبرزُ نقطةٍ على زاوية الفك السفلي': 'Most prominent point of the mandibular angle',
    'تراكب الأرحاء الأولى': 'First molar overlap',
    'نقطةُ تراكب حدبات الرحى الأولى العلوية والسفلية': 'Point where the cusps of the upper and lower first molars overlap',
    'القاعدة القحفية': 'Cranial base',
    'الفكّان': 'Jaws',
    'ستاينر': 'Steiner',
    'داونز': 'Downs',
    'ماكنمارا': 'McNamara',
    'أثناء العلاج': 'During treatment',
    /* ج2: القياسات */
    'القياسات': 'Measurements',
    'القيم الطبيعية للبالغين: المتوسط ± الانحراف المعياري أو المدى الطبيعي. القياسات بالمليمتر تتبع المعايرة.': 'Adult norms: mean ± standard deviation, or the normal range. Millimetre measurements follow the calibration.',
    'الصنف الهيكلي (ANB):': 'Skeletal class (ANB):',
    'مم': 'mm',
    'الطبيعي:': 'Norm:',
    'ينقص:': 'Missing:',
    'يحتاج معايرة': 'Needs calibration',
    'الخطوط والزوايا للتحليل المعروض — اسحب أي نقطة لتصحيحها': 'Lines and angles of the analysis shown — drag any point to correct it',
    'بعض النقاط ناقصة — القياسات التي تحتاجها تبقى فارغة': 'Some points are missing — the measurements that need them stay empty',
    'موقع الفك العلوي من قاعدة القحف': 'Maxilla to the cranial base',
    'موقع الفك السفلي من قاعدة القحف': 'Mandible to the cranial base',
    'العلاقة بين الفكّين': 'Maxilla to mandible',
    'زاوية المستوى الفكي السفلي': 'Mandibular plane angle',
    'ميل مستوى الإطباق': 'Occlusal plane inclination',
    'ميل الثنية العلوية': 'Upper incisor inclination',
    'بروز الثنية العلوية': 'Upper incisor protrusion',
    'ميل الثنية السفلية': 'Lower incisor inclination',
    'بروز الثنية السفلية': 'Lower incisor protrusion',
    'بروز الذقن (يُقارن ببروز الثنية السفلية)': 'Chin prominence (compared with lower incisor protrusion)',
    'الزاوية بين الثنيتين': 'Interincisal angle',
    'الزاوية الوجهية': 'Facial angle',
    'زاوية التحدّب': 'Angle of convexity',
    'مستوى A-B': 'A-B plane',
    'محور النمو (Y)': 'Growth axis (Y)',
    'الثنية السفلية على مستوى الإطباق (± عن 90°)': 'Lower incisor to occlusal plane (± from 90°)',
    'الثنية السفلية على المستوى الفكي (± عن 90°)': 'Lower incisor to mandibular plane (± from 90°)',
    'بروز الثنية العلوية عن خط A-Pog': 'Upper incisor to the A-Pog line',
    'الفك العلوي من عمود الناسيون': 'Maxilla to the nasion perpendicular',
    'الفك السفلي من عمود الناسيون': 'Mandible to the nasion perpendicular',
    'الطول الفعّال للفك العلوي': 'Effective midfacial length',
    'الطول الفعّال للفك السفلي': 'Effective mandibular length',
    'الفرق بين الفكّين': 'Maxillomandibular differential',
    'ارتفاع الوجه السفلي الأمامي': 'Lower anterior facial height',
    'زاوية المحور الوجهي': 'Facial axis angle',
    'الثنية العلوية من عمود النقطة A': 'Upper incisor to the point A vertical',
    'الثنية السفلية من خط A-Pog': 'Lower incisor to the A-Pog line',
    /* ج3: الربط · التقرير · مكانُه بملف التقويم */
    'طباعة تقرير التحليل': 'Print the analysis report',
    'بلا ربط': 'Not linked',
    'لا يوجد ملف تقويم': 'No orthodontic file',
    'تقرير تحليل السيفالومتريك': 'Cephalometric analysis report',
    'مسودة — غير معتمد': 'Draft — not approved',
    'العيادة:': 'Clinic:',
    'تاريخ الصورة:': 'Image date:',
    'المرحلة:': 'Stage:',
    'اعتُمد بتاريخ:': 'Approved on:',
    'المعايرة:': 'Calibration:',
    'يدوية': 'Manual',
    'من ملف DICOM': 'From the DICOM file',
    'بلا معايرة — القياسات بالمليمتر غير محسوبة': 'Not calibrated — millimetre measurements not computed',
    'القياس': 'Measurement',
    'القيمة': 'Value',
    'الطبيعي': 'Norm',
    'التحليل أداةٌ مساعدة للتشخيص، والقرار للطبيب.': 'The analysis is a diagnostic aid; the decision is the doctor\'s.',
    'توقيع الطبيب: ____________________': 'Doctor\'s signature: ____________________',
    'تعذّر تحميل صور السيفالومتريك': 'Could not load the cephalometric images',
    'لا توجد صورة سيفالومتريك لهذا المريض — ارفعها من تبويب «الملفات» بنوع «سيفالومترية».': 'This patient has no cephalometric image — upload one from the «Files» tab with the type «Cephalometric».',
    'مرتبط بهذا الملف': 'Linked to this file',
    'بلا تحليل': 'No analysis',
    'فتح التحليل': 'Open the analysis',
    'بدء التحليل': 'Start the analysis'
  });
  window.SyI18nPatterns.push(
    [/^طولُ الخط المرسوم = (\d+) بكسل\.\nأدخل طوله الحقيقي بالمليمتر \(مسطرة حامل الأنف بالصورة\)\.$/, 'The drawn line is $1 px.\nEnter its real length in millimetres (the nasion-rod ruler on the image).'],
    [/^طولُ الخط المرسوم = (\d+) بكسل\. أدخل طوله الحقيقي بالمليمتر \(مسطرة حامل الأنف بالصورة\)\.$/, 'The drawn line is $1 px. Enter its real length in millimetres (the nasion-rod ruler on the image).']
  );
})();

/* ═══ ج6 — الجهازُ على المخطط الرئيسي (pp-ortho.js · pp-dental.js) ═══ */
(function () {
  Object.assign(window.SyI18nDict, {
    '👁 إظهار التقويم': '👁 Show orthodontics',
    '🙈 إخفاء التقويم': '🙈 Hide orthodontics',
    '🙈 أُخفي التقويم عن المخطط — البيانات باقية': '🙈 Orthodontics hidden on the chart — the data stay',
    '👁 ظهر التقويم على المخطط': '👁 Orthodontics shown on the chart'
  });
})();

/* ═══ M253 — الزيارةُ الجديدة فارغة وحالاتُ المطاط (pp-ortho.js · نافذةُ الزيارة) ═══ */
(function () {
  Object.assign(window.SyI18nDict, {
    '— بلا تغيير —': '— No change —',
    'الحالي:': 'Current:',
    'لا مطاط حالياً': 'No elastics at present',
    'المطاط بهذه الزيارة': 'Elastics at this visit',
    'بلا تغيير': 'No change',
    'تغيير المطاط': 'Change elastics',
    'إيقاف المطاط': 'Stop elastics',
    '⚠️ أضف سطر مطاط أو اختر «إيقاف المطاط»': '⚠️ Add an elastics row or choose “Stop elastics”'
  });
})();

/* ═══ M254 — رسمُ زيارة التقويم والحساب (pp-ortho.js · نافذةُ الزيارة) ═══ */
(function () {
  Object.assign(window.SyI18nDict, {
    "⚠️ رسم الزيارة غير صحيح — مبلغٌ موجب (الليرة بلا كسور، والدولار بسنتين على الأكثر)": "⚠️ Invalid visit fee — a positive amount (whole pounds, or dollars with at most two decimals)",
    "رسم الزيارة مسجّل بجلسة:": "Visit fee recorded as a session:",
    "— يُعدَّل من سجل الجلسات.": "— edit it from the sessions log.",
    "رسم الزيارة مسجّل بجلسة — يُعدَّل من سجل الجلسات.": "Visit fee recorded as a session — edit it from the sessions log.",
    "رسم الزيارة": "Visit fee",
    "تسجيل رسم الزيارة": "Record the visit fee",
    "⚠️ الزيارة لم تعد متاحة": "⚠️ The visit is no longer available",
    "ℹ️ رسم هذه الزيارة مسجّل بجلسة — يُعدَّل من سجل الجلسات": "ℹ️ This visit’s fee is recorded as a session — edit it from the sessions log",
    "⚠️ نافذة الجلسة غير متاحة": "⚠️ The session window is not available",
    "جلسة مستقلة": "A separate session",
    "تُسجَّل بسجل الجلسات وتدخل حسابَ المريض": "Recorded in the sessions log and added to the patient’s account",
    "إضافة لخطة الأقساط": "Add to the instalment plan",
    "رسم زيارة التقويم": "Orthodontic visit fee",
    "كيف يُسجَّل رسمُ الزيارة؟": "How should the visit fee be recorded?",
    "سجّل رسمَ الزيارة بجلسة — وإن كانت للمريض خطةُ أقساط تُزاد بالمبلغ.": "Record the visit fee as a session — and if the patient has an instalment plan, it is increased by the amount.",
    "ℹ️ الزيارة محفوظة بلا رسم — سجّله لاحقاً من زر 💰 بالزيارة": "ℹ️ Visit saved without a fee — record it later with the 💰 button on the visit",
    "⚠️ الجلسة محفوظة، وربطُها بالزيارة يحتاج تحديث قاعدة البيانات": "⚠️ The session is saved; linking it to the visit needs a database update",
    "⚠️ الجلسة محفوظة بسجل الجلسات، وتعذّر ربطُها بالزيارة": "⚠️ The session is saved in the sessions log, but it could not be linked to the visit",
    "ربط رسم زيارة تقويم بجلسة": "Linked an orthodontic visit fee to a session",
    "⚠️ خطة الأقساط لم تعد نشطة — الرسم بجلسته فقط": "⚠️ The instalment plan is no longer active — the fee is in its session only",
    "⚠️ عملة الجلسة غير عملة الخطة — لم تُعدَّل الخطة": "⚠️ The session currency differs from the plan’s — the plan was not changed",
    "ℹ️ زِيد إجماليُّ الخطة برسم الزيارة — راجعها واحفظ": "ℹ️ The plan total was increased by the visit fee — review it and save",
    "الحساب": "Account",
    "جلسة التقويم": "Orthodontic session",
    "لم تُسجَّل": "Not recorded",
    "رسوم الزيارات": "Visit fees",
    "زيارات برسم": "Visits with a fee",
    "⚠️ سنّا المطاط من فكّ الجهاز فقط": "⚠️ Elastic teeth must be on the appliance arch",
    "جلسةُ رسمها تبقى بسجل الجلسات وحسابِ المريض كما هي.": "Its fee session stays in the sessions log and the patient’s account as it is.",
    "خطة الأقساط": "Instalment plan",
    "✏️ تعديل خطة الأقساط": "✏️ Edit the instalment plan",
    "💰 خطة أقساط للتقويم": "💰 Instalment plan for the orthodontics",
    "المبالغُ من سجل الجلسات وخطة الأقساط — تُعدَّل من هناك.": "Amounts come from the sessions log and the instalment plan — edit them there.",
    "رسم الزيارة (اختياري)": "Visit fee (optional)",
    "بلا رسم": "No fee",
    "إن أدخلتَ مبلغاً يُسأل بعد الحفظ: جلسةٌ مستقلة بسجل الجلسات أم إضافةٌ لخطة الأقساط.": "If you enter an amount, you will be asked after saving: a separate session in the sessions log, or an addition to the instalment plan.",
    "زيارة تقويم": "Orthodontic visit"
  });
})();

/* ═══ م2 — اقتراحُ نقاط السيفالومتريك (ceph-ai.js · ceph.js) ═══ */
(function () {
  Object.assign(window.SyI18nDict, {
    '✨ اقتراح النقاط': '✨ Suggest points',
    '✕ إزالة النقطة': '✕ Remove the point',
    'معايرة: اسحب خطاً على مسطرة حامل الأنف بين علامتين تعرف المسافة بينهما، ثم أدخل هذه المسافة بالمليمتر': 'Calibration: drag a line on the nasal-rod ruler between two marks whose distance you know, then enter that distance in millimetres',
    '📏 اسحب خطاً على مسطرة حامل الأنف بين علامتين تعرف المسافة بينهما': '📏 Drag a line on the nasal-rod ruler between two marks whose distance you know',
    'المسافة بالمليمتر': 'Distance in mm',
    'غير معقولة — القياسات بالمليمتر غير محسوبة': 'implausible — millimetre measurements not computed',
    'يقترح النموذج مواضع النقاط على الصورة — يعمل على جهازك، والصورة لا تغادره': 'The model suggests where the points go — it runs on your device and the image never leaves it',
    '✓ تثبيت الكل': '✓ Confirm all',
    'تثبيت كل النقاط المقترحة كما هي': 'Confirm every suggested point as it is',
    '✕ تجاهل': '✕ Dismiss',
    'تجاهل الاقتراحات': 'Dismiss the suggestions',
    'اقتراحٌ آلي — راجع كل نقطة واسحبها لتصحيحها قبل التثبيت. لا يدخل أي قياسٍ قبل تثبيته.': 'Automatic suggestion — check each point and drag it to correct it before confirming. Nothing enters a measurement until it is confirmed.',
    '✓ تثبيت': '✓ Confirm',
    'النموذج مدرَّب على بيانات ISBI 2015 المفتوحة · Wang وآخرون · CC BY 4.0': 'The model is trained on the open ISBI 2015 data · Wang et al. · CC BY 4.0',
    'تثبيت النقطة المقترحة في موضعها': 'Confirm the suggested point where it is',
    'جارٍ تحميل النموذج…': 'Loading the model…',
    'جارٍ التحليل…': 'Analysing…',
    '✨ موضعٌ مقترح — اسحبه لتصحيحه أو ثبّته:': '✨ Suggested position — drag it to correct it, or confirm it:',
    '⚠️ تعذّر تشغيل الاقتراح — تحقّق من الاتصال وأعد المحاولة': '⚠️ Could not run the suggestion — check the connection and try again',
    '⚠️ تعذّر تشغيل الاقتراح على هذه الصورة': '⚠️ Could not run the suggestion on this image',
    'لم يجد النموذج نقاطاً واضحة على هذه الصورة — ضعها يدوياً': 'The model found no clear points on this image — place them by hand',
    '📐 اقتراحُ نقاط السيفالومتريك على صورة الأشعة يعمل داخل متصفحك — لا تُرسَل الصورة لأي جهة.': '📐 Cephalometric point suggestion runs inside your browser — the X-ray image is not sent anywhere.'
  });
  window.SyI18nPatterns.push(
    [/^✨ (\d+) نقاط مقترحة$/, '✨ $1 suggested points'],
    [/^طولُ الخط المرسوم = (\d+) بكسل\.\s*أدخل المسافة الحقيقية بين طرفيه بالمليمتر كما تقرؤها على مسطرة حامل الأنف\.$/, 'The drawn line is $1 px.\nEnter the real distance between its ends in millimetres, as read on the nasal-rod ruler.'],
    [/^⚠️ المعايرة غير معقولة — بهذه المعايرة يصير طول S-N = (\d+) مم، والطبيعي نحو 65–80 مم\. أعد المعايرة على مسطرة حامل الأنف\.$/, '⚠️ Implausible calibration — it makes S-N $1 mm long (normal ≈ 65–80 mm). Recalibrate on the nasal-rod ruler.'],
    [/^⚠️ المعايرة غير معقولة — بهذه المعايرة يصير طول الصورة ([\d.]+) سم، وصورة الرأس نحو 20–30 سم\. أعد المعايرة على مسطرة حامل الأنف\.$/, '⚠️ Implausible calibration — it makes the image $1 cm long (a head film is ≈ 20–30 cm). Recalibrate on the nasal-rod ruler.'],
    [/^⚠️ لم تُحفظ: بهذه المعايرة يصير طول S-N = (\d+) مم، والطبيعي نحو 65–80 مم\. اسحب الخط على مسطرة حامل الأنف وأدخل طول تلك القطعة بالذات\.$/, '⚠️ Not saved: this calibration makes S-N $1 mm long (normal ≈ 65–80 mm). Drag the line on the nasal-rod ruler and enter the length of that very stretch.'],
    [/^⚠️ لم تُحفظ: بهذه المعايرة يصير طول الصورة ([\d.]+) سم، وصورة الرأس نحو 20–30 سم\. اسحب الخط على مسطرة حامل الأنف وأدخل طول تلك القطعة بالذات\.$/, '⚠️ Not saved: this calibration makes the image $1 cm long (a head film is ≈ 20–30 cm). Drag the line on the nasal-rod ruler and enter the length of that very stretch.']
  );
})();

/* ═══ اختصاصُ الطبيب قائمةً (specialty.js) ═══ */
(function () {
  Object.assign(window.SyI18nDict, {
    'طبيب أسنان عام': 'General dentist',
    'جراحة الفم والفكين': 'Oral & maxillofacial surgery',
    'مداواة لبية': 'Endodontics',
    'تعويضات': 'Prosthodontics',
    'أمراض اللثة': 'Periodontics',
    'طب أسنان الأطفال': 'Pediatric dentistry',
    'تجميل الأسنان': 'Cosmetic dentistry',
    '— اختر الاختصاص —': '— Choose the specialty —',
    'أخرى…': 'Other…',
    'اكتب الاختصاص': 'Type the specialty',
    'الاختصاص': 'Specialty'
  });
})();

/* ── Sign-in through the server function (M255): attempt lock and «busy» messages ── */
Object.assign(window.SyI18nDict, {
  'يجري التحقق من محاولة دخول أخرى لهذا الحساب. أعد المحاولة بعد لحظات': 'Another sign-in attempt for this account is being checked. Try again in a moment'
});
window.SyI18nPatterns.push(
  [/^محاولات خاطئة كثيرة\. أعد المحاولة بعد (دقيقة واحدة|دقيقتين|ساعة واحدة|ساعتين|(\d+) (دقائق|دقيقة|ساعات|ساعة))$/, function (m, w, n, u) {
    var t = w === 'دقيقة واحدة' ? '1 minute' : w === 'دقيقتين' ? '2 minutes' : w === 'ساعة واحدة' ? '1 hour' : w === 'ساعتين' ? '2 hours'
      : n + (u.charAt(0) === 'د' ? ' minutes' : ' hours');
    return 'Too many wrong attempts. Try again in ' + t;
  }]
);
/* ═══ ج1 — «الأثر على المخطط» بصفحة العلاجات (treatments.html) ═══ */
(function () {
  Object.assign(window.SyI18nDict, {
    'الأثر على المخطط': 'Chart effect',
    'ما يرسمه كل علاج على مخطط الأسنان — مراجعته وتعديله دفعةً واحدة': 'What each treatment draws on the dental chart — review and change it all at once',
    'راجع الاقتراحات': 'Review the suggestions',
    'الأثر على مخطط الأسنان': 'Effect on the dental chart',
    'ما يُرسم على السن عند تسجيل جلسة بكل علاج. ما عليه «مقترح» اقترحناه من اسم العلاج، ولا يُحفظ شيء إلا بالضغط على «حفظ». العلاج المستعمَل بسجلات المرضى يبقى ثابتاً 🔒.': 'What is drawn on the tooth when a session is recorded with each treatment. Rows marked «Suggested» were suggested from the treatment name, and nothing is saved until you press «Save». A treatment used in patient records stays fixed 🔒.',
    'مقترح': 'Suggested',
    'المقترحة فقط': 'Suggested only',
    ': ما يرسمه كل علاج على مخطط الأسنان، تراجعه وتعدّله لكل العلاجات دفعة واحدة. ما عليه «مقترح» اقترحناه من اسم العلاج، ولا يُحفظ إلا بالضغط على «حفظ».': ': what each treatment draws on the dental chart — review and change it for all treatments at once. Rows marked «Suggested» were suggested from the treatment name, and nothing is saved until you press «Save».',
    'العلاج المستعمَل بسجلات المرضى لا يتغيّر أثره على المخطط، لأن تغييره يغيّر رسم السجلات القديمة. لنطاق آخر: «نسخ» ثم عدّل النسخة.': 'The chart effect of a treatment used in patient records does not change, because changing it would redraw the old records. For another scope: «Copy», then edit the copy.',
    'سطح من التاج': 'Crown surface',
    'كان:': 'Was:',
    'معطّل': 'Disabled',
    '🔒 هندسته خاصة بمخطط الأسنان ولا يمكن تغييرها': '🔒 Its geometry is specific to the dental chart and cannot be changed',
    '🔒 علاج وجه — يُعدَّل من نافذة العلاج': '🔒 A facial treatment — change it in the treatment form',
    '🔒 يُعدَّل من نافذة العلاج': '🔒 Change it in the treatment form',
    '⏳ جارٍ التحقق من استعمال العلاج…': '⏳ Checking whether the treatment is in use…',
    '🔒 مستعمَل بسجلات المرضى — لنطاقٍ آخر: «نسخ» ثم عدّل النسخة': '🔒 Used in patient records — for another scope: «Copy», then edit the copy',
    '🔒 تعذّر التحقق من استعمال العلاج — أعد فتح النافذة للمحاولة': '🔒 Could not check whether the treatment is in use — reopen the window to try again'
  });
  var T = function (x) { var D = window.SyI18nDict || {}; return D[x] || x; };
  var lc = function (x) { return String(x).replace(/^[A-Z]/, function (c) { return c.toLowerCase(); }); };
  var NOUN = '(علاج|علاجان|علاجين|علاجات)';
  var en = function (n) { return n + (Number(n) === 1 ? ' treatment' : ' treatments'); };
  window.SyI18nPatterns.push(
    [/^المقترحة فقط \((\d+)\)$/, 'Suggested only ($1)'],
    [new RegExp('^سيُحدَّث (\\d+) ' + NOUN + '$'), function (m, n) { return en(n) + ' will be updated'; }],
    [new RegExp('^🦷 اقترحنا أثراً على مخطط الأسنان لـ (\\d+) ' + NOUN + ' حسب أسمائها — راجعه واعتمده$'), function (m, n) { return '🦷 We suggested a chart effect for ' + en(n) + ' from their names — review and approve it'; }],
    [new RegExp('^✅ حُفظت التعديلات على (\\d+) ' + NOUN + '$'), function (m, n) { return '✅ Changes saved for ' + en(n); }],
    [/^🔒 لم يُغيَّر \(مستعمَل بسجلات المرضى\): (.+)$/, '🔒 Not changed (used in patient records): $1'],
    [/^⚠️ سُجّلت الجلسة لكن رسم السن (.+) لم يُحفظ — حدّث الصفحة ثم راجعه$/, '⚠️ The session was recorded but the drawing of tooth $1 was not saved — refresh the page and check the chart'],
    /* ج7: رسالةُ إكمال الموعد مجمَّعةٌ بـ« • » — كل جزءٍ يُترجم بقاعدته */
    [/^(✅|⚠️) ((?:تم إكمال \d+|اكتمل \d+ من \d+) علاج(?: • .+)?)$/, function (m, ic, body) {
      return ic + ' ' + body.split(' • ').map(function (x, k) {
        var a;
        if ((a = /^تم إكمال (\d+) علاج$/.exec(x))) return a[1] + (a[1] === '1' ? ' treatment' : ' treatments') + ' completed';
        if ((a = /^اكتمل (\d+) من (\d+) علاج$/.exec(x))) return a[1] + ' of ' + a[2] + ' treatments completed';
        if ((a = /^(\d+) طلب مخبر$/.exec(x))) return a[1] + (a[1] === '1' ? ' lab order' : ' lab orders');
        if (x === '📝 طلب مخبر مربوط لم يُسجَّل تسليمه للمخبر — سجّله من صفحة المخابر') return '📝 a linked lab order was never marked as sent — record it on the Labs page';   /* v1181 */
        if ((a = /^تعذّر تحديث (\d+) طلب مخبر$/.exec(x))) return 'could not update ' + a[1] + (a[1] === '1' ? ' lab order' : ' lab orders');
        if ((a = /^⚠️ (?:السن|الأسنان) (\d+(?:، \d+)*) لم يُضف لرسم الجهاز — السن لا يقبل الإضافة الآن$/.exec(x))) return '⚠️ tooth ' + a[1].replace(/، /g, ', ') + ' was not added to the denture drawing — it cannot be added now';
        if ((a = /^🦷 لا يدخل بالجهاز: (?:السن|الأسنان) (\d+(?:، \d+)*) — عليه تاج أو جسر منجز$/.exec(x))) return '🦷 not part of the denture: tooth ' + a[1].replace(/، /g, ', ') + ' — it has a completed crown or bridge';
        return x;
      }).join(' • ');
    }],
    [/^⚠️ تعذّر الحفظ: (.+)$/, '⚠️ Could not save: $1'],
    [/^🎯 «يطبق على: (.+)» تلقائياً حسب اسم العلاج — يمكنك تغييره$/, function (m, x) { return '🎯 «Applies to: ' + lc(T(x)) + '» set from the treatment name — you can change it'; }],
    [/^🎯 «يطبق على: (.+)» تلقائياً حسب التصنيف — يمكنك تغييره$/, function (m, x) { return '🎯 «Applies to: ' + lc(T(x)) + '» set from the category — you can change it'; }]
  );
})();

/* ═══ ج2 (M256) — مادةُ التعويض بصفحة العلاجات ═══ */
(function () {
  Object.assign(window.SyI18nDict, {
    '— غير محددة —': '— Not set —',
    '— المادة غير محددة —': '— Material not set —',
    'خزف على معدن': 'Porcelain-fused-to-metal',
    'زركون': 'Zirconia',
    'معدن': 'Metal',
    'ذهب': 'Gold',
    'مؤقت': 'Temporary',
    'كومبوزيت مخبري': 'Lab composite',
    'تظهر على بطاقة العلاج وفي ورقة طلب المخبر، ولا تغيّر الرسم على المخطط.': 'Shown on the treatment card and on the lab order sheet; it does not change the drawing on the chart.'
  });
})();

/* ═══ Settings: the side menu (groups and pages instead of the five tabs) ═══ */
(function () {
  Object.assign(window.SyI18nDict, {
    'مجموعة': 'Group',
    'الرسائل': 'Messages',
    'الملف الشخصي': 'Profile',
    'الدخول والأمان': 'Sign-in and security',
    'العملات والأهداف': 'Currencies and goals',
    'ميزات إضافية': 'Extra features',
    'دوام العيادة والحجز': 'Working hours and booking',
    'قوالب المواعيد والغرف': 'Appointment presets and rooms',
    'أعلام المريض': 'Patient flags',
    'إعدادات واتساب': 'WhatsApp settings',
    'قوالب الرسائل': 'Message templates',
    'كل الإعدادات': 'All settings',
    'بحث في الإعدادات…': 'Search settings…',
    'لا نتائج مطابقة.': 'No matching results.'
  });
})();

/* ═══ M261 — clinic logo and address (settings · clinic identity) ═══ */
(function () {
  Object.assign(window.SyI18nDict, {
    'شعار العيادة': 'Clinic logo',
    'لا شعار': 'No logo',
    'يُطبع أعلى الروشتة وتعليمات ما بعد العلاج وخطة العلاج وكشف الحساب ومخطط الأسنان. صورة PNG أو JPG أو WebP حتى 5 ميغابايت، وتُصغَّر تلقائياً.': 'Printed at the top of the prescription, post-treatment instructions, treatment plan, account statement and dental chart. A PNG, JPG or WebP image up to 5 MB; it is resized automatically.',
    'رفع شعار': 'Upload a logo',
    'حذف الشعار': 'Delete the logo',
    'عنوان العيادة': 'Clinic address',
    'دمشق، ركن الدين، شارع برنية، بناء 12': 'Damascus, Rukn al-Din, Barniyeh St., building 12',
    'يُطبع تحت رقم العيادة في ترويسة المطبوعات. اتركه فارغاً إن لم ترد إظهاره.': "Printed under the clinic's number in the header of printouts. Leave it empty to hide it.",
    'حفظ العنوان': 'Save the address',
    'جارٍ الرفع…': 'Uploading…',
    'اختر صورة PNG أو JPG أو WebP': 'Choose a PNG, JPG or WebP image',
    'حجم الصورة أكبر من 5 ميغابايت': 'The image is larger than 5 MB',
    'تعذّرت قراءة الصورة': 'The image could not be read',
    'الصورة كبيرة حتى بعد التصغير — جرّب صورة أبسط': 'The image is still too large after resizing — try a simpler one',
    'تعذّر حفظ الشعار': 'The logo could not be saved',
    'حُفظ الشعار ولم يُفعَّل — أعد رفعه': 'The logo was saved but not switched on — upload it again',
    'تم حفظ الشعار': 'Logo saved',
    'تُطبع المطبوعات بعدها بلا شعار. متابعة؟': 'Printouts will then have no logo. Continue?',
    'تعذّر حذف الشعار': 'The logo could not be deleted',
    'تم حذف الشعار': 'Logo deleted',
    'تعذّر حفظ العنوان': 'The address could not be saved',
    'تم حفظ العنوان': 'Address saved'
  });
})();

/* ═══ M266 — bridge services (cement · remove · repair an existing bridge) ═══ */
(function () {
  Object.assign(window.SyI18nDict, {
    'خدمة على جسر': 'Bridge service',
    'إلصاق · فك · إصلاح': 'Cement · remove · repair',
    'خدمات الجسر': 'Bridge services',
    'خدمات الجسر:': 'Bridge services:',
    '🔧 خدمات الجسر': '🔧 Bridge services',
    '🔧 خدمة على الجسر': '🔧 Service on the bridge',
    'إلصاق · فك · إصلاح — وسجلُّ خدمات هذا الجسر': 'Cement · remove · repair — and this bridge\'s service history',
    'اختر الخدمة:': 'Choose the service:',
    'الخدمات السابقة:': 'Previous services:',
    'الصاق جسر': 'Bridge cementation',
    'إعادة إلصاق': 'Re-cementation',
    '🔧 خدمةُ الجسر تُسجَّل من نافذة سنٍّ من أسنان الجسر': '🔧 A bridge service is recorded from the window of one of the bridge\'s teeth',
    '🔧 خدمةُ الجسر تُسجَّل «منجز» أو «مخطّط» فقط': '🔧 A bridge service is recorded as «Completed» or «Planned» only',
    '🔧 تعذّر تحديد فكّ الجسر': '🔧 Could not tell which jaw the bridge is on',
    '⚠️ خدمات الجسر تحتاج تحديث قاعدة البيانات — حدّث الصفحة وأعد المحاولة': '⚠️ Bridge services need a database update — reload the page and try again',
    '⚠️ تسجيل الخدمة فشل — تحقّق من الاتصال وأعد المحاولة': '⚠️ Recording the service failed — check the connection and try again',
    ': لعلاجٍ يُجرى على جسرٍ موجود، مثل إلصاق الجسر أو فكّه. يُسجَّل من نافذة سنٍّ من أسنان الجسر كجلسة بكلفتها، ولا يغيّر رسم الجسر.': ': for work done on an existing bridge, such as cementing or removing it. Record it from the window of one of the bridge\'s teeth as a session with its cost; the bridge drawing does not change.'
  });
  window.SyI18nPatterns.push(
    [/^🔧 خدمة على الجسر \((\d+)\)$/, '🔧 Service on the bridge ($1)'],
    [/^(🔧|⚠️ تغيّر المخطط —) السن ليس ضمن جسر — خدمةُ الجسر تُسجَّل من سنٍّ من أسنانه$/, function (m, p) { return (p === '🔧' ? '🔧' : '⚠️ The chart changed —') + ' This tooth is not part of a bridge — record the service from one of the bridge\'s teeth'; }],
    [/^(🔧|⚠️ تغيّر المخطط —) الجسر مخطّط ولم يُركَّب بعد — الخدمةُ لجسرٍ قائم$/, function (m, p) { return (p === '🔧' ? '🔧' : '⚠️ The chart changed —') + ' The bridge is planned and not fitted yet — services are for an existing bridge'; }],
    [/^⚠️ تغيّر المخطط — تغيّرت أسنانُ الجسر — أعد فتح نافذة السن$/, '⚠️ The chart changed — the bridge\'s teeth changed — reopen the tooth window'],
    [/^🔧 (.+) — جسر الأسنان (.+)$/, '🔧 $1 — bridge on teeth $2'],
    [/^جسر الأسنان (.+)$/, function (m, l) { return 'Bridge on teeth ' + l.replace(/،/g, ','); }],
    [/^🌉 جسر الأسنان (.+)$/, function (m, l) { return '🌉 Bridge on teeth ' + l.replace(/،/g, ','); }],
    [/^✅ تم تسجيل (.+?) مخطّطاً — جسر الأسنان (.+)$/, '✅ $1 recorded as planned — bridge on teeth $2'],
    [/^✅ تم تسجيل (.+?) — جسر الأسنان (.+?) — أكمل بيانات المخبر$/, '✅ $1 recorded — bridge on teeth $2 — complete the lab details'],
    [/^✅ تم تسجيل (.+?) — جسر الأسنان (.+)$/, '✅ $1 recorded — bridge on teeth $2']
  );
})();

/* ═══ M291 — fixed-restoration service (re-cementation… on a crown, veneer, inlay/onlay, implant crown or bridge) ═══ */
(function () {
  var D = window.SyI18nDict;
  function add(o) { Object.keys(o).forEach(function (k) { if (D[k] == null) D[k] = o[k]; }); }
  add({
    'خدمة على تعويض ثابت': 'Fixed-restoration service',
    'إعادة إلصاق · فك · إصلاح — تاج · فينير · جسر': 'Re-cement · remove · repair — crown · veneer · bridge',
    'خدمات التعويض': 'Restoration services',
    'خدمات التعويض:': 'Restoration services:',
    '🔧 خدمة على التعويض': '🔧 Service on the restoration',
    'إعادة إلصاق · فك · إصلاح — وسجلُّ خدمات هذا الجسر': 'Re-cement · remove · repair — and this bridge\'s service history',
    'إعادة إلصاق · فك · إصلاح — وسجلُّ خدمات هذا التعويض': 'Re-cement · remove · repair — and this restoration\'s service history',
    '🔧 خدمةُ التعويض تُسجَّل من نافذة السن': '🔧 A restoration service is recorded from the tooth window',
    '🔧 خدمةُ التعويض تُسجَّل «منجز» أو «مخطّط» فقط': '🔧 A restoration service is recorded as «Completed» or «Planned» only',
    '🔧 تعذّر تحديد فكّ السن': '🔧 Could not tell which jaw the tooth is on',
    '⚠️ خدمات التعويض تحتاج تحديث قاعدة البيانات — حدّث الصفحة وأعد المحاولة': '⚠️ Restoration services need a database update — reload the page and try again',
    '🔁 متابعة بدون تكلفة': '🔁 Follow-up at no cost',
    'زيارة على العلاج نفسه — يبقى مكتملاً': 'A visit on the treatment itself — it stays complete',
    'جلسة بكلفتها — لا تغيّر رسم السن': 'A session with its cost — the tooth drawing does not change',
    ': لعلاجٍ يُجرى على تعويضٍ موجود (تاج، فينير، Inlay/Onlay، تاج زرعة، جسر)، مثل إعادة الإلصاق أو الفك. يُسجَّل من نافذة السن كجلسة بكلفتها، ولا يغيّر رسم السن. السنُّ من جسرٍ يأخذ الجسرَ كلَّه.': ': for work on an existing restoration (crown, veneer, inlay/onlay, implant crown, bridge), such as re-cementing or removing it. Record it from the tooth window as a session with its cost; the tooth drawing does not change. A tooth of a bridge takes the whole bridge.'
  });
  var K = { 'تاج': 'Crown', 'فينير': 'Veneer', 'Inlay': 'Inlay', 'Onlay': 'Onlay', 'تاج الزرعة': 'Implant crown', 'تعويض': 'Restoration' };
  function kind(k) { return K[k] || k; }
  window.SyI18nPatterns.push(
    [/^🔧 خدمة على التعويض \((\d+)\)$/, '🔧 Service on the restoration ($1)'],
    [/^(🔧|⚠️ تغيّر المخطط —) السن ما عليه تعويضٌ ثابت \(تاج · فينير · Inlay\/Onlay · تاج زرعة · جسر\)$/, function (m, p) { return (p === '🔧' ? '🔧' : '⚠️ The chart changed —') + ' This tooth has no fixed restoration (crown · veneer · inlay/onlay · implant crown · bridge)'; }],
    [/^(🔧|⚠️ تغيّر المخطط —) التعويض على السن مخطّط ولم يُركَّب بعد — الخدمةُ لتعويضٍ قائم$/, function (m, p) { return (p === '🔧' ? '🔧' : '⚠️ The chart changed —') + ' The restoration on this tooth is planned and not fitted yet — services are for an existing restoration'; }],
    [/^⚠️ تغيّر المخطط — تغيّرت أسنانُ التعويض — أعد فتح نافذة السن$/, '⚠️ The chart changed — the restoration\'s teeth changed — reopen the tooth window'],
    [/^(تاج الزرعة|تاج|فينير|Inlay|Onlay|تعويض) السن (\d+)\.?$/, function (m, k, n) { return kind(k) + ' on tooth ' + n; }],
    [/^🔧 (.+) — (تاج الزرعة|تاج|فينير|Inlay|Onlay|تعويض) السن (\d+)$/, function (m, l, k, n) { return '🔧 ' + l + ' — ' + kind(k) + ' on tooth ' + n; }],
    [/^✅ تم تسجيل (.+?)( مخطّطاً)? — (تاج الزرعة|تاج|فينير|Inlay|Onlay|تعويض) السن (\d+)$/, function (m, l, pl, k, n) { return '✅ ' + l + ' recorded' + (pl ? ' as planned' : '') + ' — ' + kind(k) + ' on tooth ' + n; }],
    [/^🔧 السن (\d+)$/, '🔧 Tooth $1'],
    [/^💰 (.+) — علاج بسعر$/, '💰 $1 — a priced treatment']
  );
})();

/* ═══ M281 — implant-site services (bone graft · membrane · sinus lift · soft-tissue graft · crown on an implant) ═══ */
(function () {
  Object.assign(window.SyI18nDict, {
    'خدمة على موقع زرعة': 'Implant-site service',
    'طعم · غشاء · رفع جيب · تاج': 'Graft · membrane · sinus lift · crown',
    'نوع الخدمة على موقع الزرعة': 'Kind of implant-site service',
    'طعم عظمي': 'Bone graft', 'غشاء': 'Membrane', 'رفع جيب': 'Sinus lift', 'طعم لثوي': 'Soft-tissue graft', 'تاج على زرعة': 'Crown on an implant', 'خدمة أخرى': 'Other service',
    'خدمات موقع الزرع': 'Implant-site services',
    'خدمات موقع الزرع:': 'Implant-site services:',
    '🦴 خدمات موقع الزرع': '🦴 Implant-site services',
    '🦴 خدمة على موقع الزرعة': '🦴 Service on the implant site',
    /* مراجعة ج1 (20/12/2026): الموضعُ قطعةً داخل سطرٍ مركّب («تاج على زرعة • موقع الزرعة 36» بالمواعيد) — السطرُ الكامل له نمطُه أدناه */
    'موقع الزرعة': 'Implant site',
    'تسجيلُ جلسةٍ جديدة يُبقي البند المخطّط كما هو.': 'Recording a new session leaves the planned item as it is.', '✅ أنجز المخطّطة': '✅ Complete the planned one', 'تتحوّل الجلسة المخطّطة إلى منجزة': 'The planned session becomes completed',
    '➕ سجّل جلسة جديدة': '➕ Record a new session', 'يبقى البند المخطّط بالخطة': 'The planned item stays in the plan',
    'تنجزه الآن ليظهر على المخطط؟': 'Complete it now so it shows on the chart?', '✅ أنجز التاج': '✅ Complete the crown', '🦷 سجّل التاج': '🦷 Record the crown',
    'طعم عظمي · غشاء · رفع جيب · تاج على زرعة — وسجلُّ خدمات هذا الموقع': 'Bone graft · membrane · sinus lift · crown on the implant — and this site\'s service history',
    'نوع الطعم': 'Graft type', 'نوع الغشاء': 'Membrane type', '— غير محدّد —': '— Not specified —',
    'طعم ذاتي': 'Autograft', 'طعم بشري (Allograft)': 'Allograft', 'طعم حيواني (Xenograft)': 'Xenograft', 'طعم صنعي (Alloplast)': 'Alloplast',
    'غشاء ممتص': 'Resorbable membrane', 'غشاء غير ممتص': 'Non-resorbable membrane',
    'طعم عظمي (موقع زرعة)': 'Bone graft (implant site)', 'غشاء (موقع زرعة)': 'Membrane (implant site)',
    'رفع جيب مفتوح': 'Open sinus lift', 'رفع جيب مغلق': 'Closed sinus lift', 'طعم لثوي (موقع زرعة)': 'Soft-tissue graft (implant site)',
    '🦴 خدمةُ موقع الزرع تُسجَّل من نافذة السن المزروع أو المفقود': '🦴 An implant-site service is recorded from the window of the implant or the missing tooth',
    '🦴 خدمةُ موقع الزرع تُسجَّل «منجز» أو «مخطّط» فقط': '🦴 An implant-site service is recorded as «Completed» or «Planned» only',
    '🦴 تعذّر تحديد فكّ السن': '🦴 Could not tell which jaw the tooth is on',
    '🦴 الزرعة مخطّطة ولم توضع بعد — سجّل التاج «مخطّط» أو أنجز الزرعة أولاً': '🦴 The implant is planned and not placed yet — record the crown as «Planned» or complete the implant first',
    '⚠️ خدمات موقع الزرع تحتاج تحديث قاعدة البيانات — حدّث الصفحة وأعد المحاولة': '⚠️ Implant-site services need a database update — reload the page and try again',
    ': لعلاجٍ يُجرى على موقع زرعة، مثل الطعم العظمي أو الغشاء أو رفع الجيب أو التاج على الزرعة. يُسجَّل من نافذة السن المزروع أو المفقود كجلسة بكلفتها. الزرعة تُرسم بلا تاج حتى يُسجَّل «تاج على زرعة» على موقعها (مخطّطاً أو منجزاً)، وباقي الخدمات لا تغيّر رسمها.': ': for work done on an implant site, such as a bone graft, a membrane, a sinus lift or the crown on the implant. Record it from the window of the implant or the missing tooth as a session with its cost. An implant is drawn without a crown until an «implant crown» is recorded on its site (planned or done); the other services do not change its drawing.'
  });
  var WHY = {
    'خدمةُ موقع الزرع لسنٍّ دائم': 'Implant-site services are for a permanent tooth',
    'التاجُ على زرعة يُسجَّل على سنٍّ مزروع': 'A crown on an implant is recorded on a tooth that has an implant',
    'السن قائم — خدمةُ موقع الزرع لسنٍّ مزروع أو مفقود': 'The tooth is present — implant-site services are for an implant or a missing tooth',
    'فوق الموقع جسر — خدمةُ موقع الزرع لموقعٍ مكشوف': 'A bridge covers the site — implant-site services are for an uncovered site',
    'فوق الموقع جهازٌ متحرك — خدمةُ موقع الزرع لموقعٍ مكشوف': 'A denture covers the site — implant-site services are for an uncovered site'
  };
  window.SyI18nPatterns.push(
    /* مراجعة ج1 (20/12/2026): لا تاجَ يُنجز بلا زرعة · الخدمةُ نفسها مخطّطةٌ على الموقع */
    [/^🦴 السن (.+) ليس مزروعاً — «تاج على زرعة» يُنجز على سنٍّ مزروع \(احذف البند المخطّط إن أُزيلت الزرعة\)$/, '🦴 Tooth $1 is not an implant — an «implant crown» is completed on an implanted tooth (delete the planned item if the implant was removed)'],
    [/^على موقع الزرعة (.+) «(.+)» مخطّطة بالخطة\.$/, function (m, n, t) { return 'On implant site ' + n + ', «' + ((window.SyI18nDict && window.SyI18nDict[t]) || t) + '» is already planned.'; }],
    /* اقتراحُ التاج بعد زيارة «تركيب التاج» (سطرٌ سطراً — الحوارُ يترجم كلَّ سطر) */
    [/^🦷 تاج الزرعة (.+)$/, '🦷 Implant crown $1'],
    [/^سُجّلت زيارة «تركيب التاج»، وعلى الزرعة (.+) تاجٌ مخطّط\.$/, 'A «Crown placement» visit was recorded, and implant $1 has a planned crown.'],
    [/^سُجّلت زيارة «تركيب التاج»، والزرعة (.+) ما زالت بلا تاج على المخطط\.$/, 'A «Crown placement» visit was recorded, and implant $1 still has no crown on the chart.'],
    [/^تسجّل «(.+)» الآن؟$/, function (m, n) { return 'Record «' + ((window.SyI18nDict && window.SyI18nDict[n]) || n) + '» now?'; }],
    [/^(🦴|⚠️ تغيّر المخطط —) (خدمةُ موقع الزرع لسنٍّ دائم|التاجُ على زرعة يُسجَّل على سنٍّ مزروع|السن قائم — خدمةُ موقع الزرع لسنٍّ مزروع أو مفقود|فوق الموقع جسر — خدمةُ موقع الزرع لموقعٍ مكشوف|فوق الموقع جهازٌ متحرك — خدمةُ موقع الزرع لموقعٍ مكشوف)$/,
      function (m, p, w) { return (p === '🦴' ? '🦴' : '⚠️ The chart changed —') + ' ' + WHY[w]; }],
    [/^🦴 (.+) — موقع الزرعة (.+)$/, '🦴 $1 — implant site $2'],
    [/^🦴 زرعة السن (.+?) مخطّطة ولم توضع بعد — أنجز الزرعة أولاً ثم التاج$/, '🦴 The implant on tooth $1 is planned and not placed yet — complete the implant first, then the crown'],
    [/^موقع الزرعة (.+)$/, 'Implant site $1'],
    [/^🦴 موقع الزرعة (.+)$/, '🦴 Implant site $1'],
    [/^✅ تم تسجيل (.+?) مخطّطاً — موقع الزرعة (.+)$/, '✅ $1 recorded as planned — implant site $2'],
    [/^✅ تم تسجيل (.+?) — موقع الزرعة (.+?) — أكمل بيانات المخبر$/, '✅ $1 recorded — implant site $2 — complete the lab details'],
    [/^✅ تم تسجيل (.+?) — موقع الزرعة (.+)$/, '✅ $1 recorded — implant site $2']
  );
})();

/* ═══ ج3 (M283 · 20/12/2026) — الدعامة على الزرعة · إزالةُ الزرعة بسببها · طعمُ السنخ بتلميح السن المزروع ═══ */
(function () {
  Object.assign(window.SyI18nDict, {
    'دعامة على زرعة': 'Abutment on an implant', 'نوع الدعامة': 'Abutment type',
    'دعامة جاهزة': 'Stock abutment', 'دعامة مخصّصة (مخبرية)': 'Custom abutment (lab-made)', 'دعامة Ti-Base': 'Ti-Base abutment', 'دعامة Multi-Unit': 'Multi-unit abutment', 'دعامة مؤقتة': 'Temporary abutment',
    '🦴 الزرعة مخطّطة ولم توضع بعد — سجّل الدعامة «مخطّط» أو أنجز الزرعة أولاً': '🦴 The implant is planned and not placed yet — record the abutment as «Planned» or complete the implant first',
    'طعم السنخ:': 'Socket graft:',
    /* إزالةُ الزرعة: السببُ والتاريخ */
    'السبب والتاريخ يُحفظان بسجل الزرعة ويظهران بملف الزرع.': 'The reason and the date are saved to the implant record and show in the implant file.',
    'تصحيح تسجيل': 'Recording correction', 'سُجّلت الزرعة خطأً — لا يُحفظ شيء بسجل الزرع': 'The implant was recorded by mistake — nothing is saved to the implant record',
    'لم تندمج بالعظم': 'Did not integrate with the bone', 'التهاب حول الزرعة': 'Peri-implantitis', 'كسر الزرعة أو أحد مكوّناتها': 'Fracture of the implant or one of its parts',
    'وضعية لا تصلح للتعويض': 'Position unsuitable for the restoration', 'ألم أو خدر مستمر': 'Persistent pain or numbness', 'طلب المريض': 'Patient\'s request', 'سبب آخر': 'Another reason',
    'سبب إزالة الزرعة': 'Why the implant is removed',   /* عنوانُ النافذة «… — السن N»: نمطُ «— السن N» العام يترجم الموضع، وهذا المفتاحُ يترجم العنوان */
    'تاريخ إزالة الزرعة': 'Implant removal date', 'سبب الإزالة': 'Removal reason', 'اكتب السبب باختصار (اختياري).': 'Write the reason briefly (optional).',
    '⚠️ تاريخ الإزالة غير صالح — يكون بين تاريخ الزرع واليوم. لم يتغيّر شيء': '⚠️ The removal date is not valid — it must be between the placement date and today. Nothing was changed',
    'أُزيلت': 'Removed',
    /* ملفُّ الزرع */
    'تركيب «تاج على زرعة»': 'Fitting the «Crown on an implant»',
    /* دليلُ بطاقة المريض (guides.js) — سطرُ إزالة الزرعة */
    'إزالة زرعة وُضعت تسأل عن السبب والتاريخ وتحفظهما في سجل الزرعة، وتبقى الزرعة في تبويب': 'Removing a placed implant asks for the reason and the date and saves them to the implant record; the implant stays in the tab',
    'تحت «زرعات أُزيلت». اختر «تصحيح تسجيل» إن كانت سُجّلت خطأً.': 'under «Removed implants». Choose «Recording correction» if it was recorded by mistake.',
    'زرعات أُزيلت': 'Removed implants', 'زرعة أُزيلت': 'Implant removed', 'وُضعت': 'Placed', 'إزالة الزرعة': 'Implant removal',
    'مواقع أُزيلت زرعتُها بسببٍ مسجَّل — تبقى هنا بتاريخها، وتعود للأعلى إن زُرعت من جديد.': 'Sites whose implant was removed for a recorded reason — they stay here with their history, and move back up if implanted again.'
  });
  window.SyI18nPatterns.push(
    [/^(🦴|⚠️ تغيّر المخطط —) الدعامةُ على زرعة تُسجَّل على سنٍّ مزروع$/, function (m, p) { return (p === '🦴' ? '🦴' : '⚠️ The chart changed —') + ' An abutment is recorded on a tooth that has an implant'; }],
    [/^🦴 السن (.+) ليس مزروعاً — الدعامة تُنجز على سنٍّ مزروع \(احذف البند المخطّط إن أُزيلت الزرعة\)$/, '🦴 Tooth $1 is not an implant — an abutment is completed on an implanted tooth (delete the planned item if the implant was removed)'],
    [/^🦴 زرعة السن (.+?) مخطّطة ولم توضع بعد — أنجز الزرعة أولاً ثم الدعامة$/, '🦴 The implant on tooth $1 is planned and not placed yet — complete the implant first, then the abutment'],
    /* الملفُّ المطبوع: سطرُ الزرعة المُزالة تحت صفّ سجلّها */
    [/^❌ أُزيلت: (\S+)(?: — (لم تندمج بالعظم|التهاب حول الزرعة|كسر الزرعة أو أحد مكوّناتها|وضعية لا تصلح للتعويض|ألم أو خدر مستمر|طلب المريض|سبب آخر))?( \(.+\))?$/, function (m, d, r, n) { return '❌ Removed: ' + d + (r ? ' — ' + ((window.SyI18nDict && window.SyI18nDict[r]) || r) : '') + (n || ''); }],
    [/^السن (\S+) — (لم تندمج بالعظم|التهاب حول الزرعة|كسر الزرعة أو أحد مكوّناتها|وضعية لا تصلح للتعويض|ألم أو خدر مستمر|طلب المريض|سبب آخر)$/, function (m, n, r) { return 'Tooth ' + n + ' — ' + ((window.SyI18nDict && window.SyI18nDict[r]) || r); }]
  );
})();

/* ═══ ج4-أ (M285 · 20/12/2026) — سجلُّ الزرعة الموسّع (العزم · ISQ · العظم · التوقيت · المراحل) ولوتُ خدمة الموقع. سطرُ بيانات الجراحة يحمل نصَّه بـdata-en. ═══ */
(function () {
  Object.assign(window.SyI18nDict, {
    'بيانات الجراحة': 'Surgery details', 'العزم (Ncm)': 'Torque (Ncm)', 'ISQ عند الوضع': 'ISQ at placement', 'ISQ عند الكشف': 'ISQ at uncovering',
    'نوع العظم': 'Bone type', 'توقيت الزرع': 'Placement timing', 'المراحل': 'Stages',
    'D1 — كثيف جداً': 'D1 — very dense', 'D2 — كثيف': 'D2 — dense', 'D3 — متوسط': 'D3 — medium', 'D4 — رخو': 'D4 — soft',
    'فوري (مع القلع)': 'Immediate (with the extraction)', 'مبكر (بعد أسابيع)': 'Early (after some weeks)', 'متأخر (بعد الشفاء)': 'Delayed (after healing)',
    'مرحلة واحدة (مشكّل لثة فوراً)': 'One-stage (healing abutment at once)', 'مرحلتان (زرعة مدفونة)': 'Two-stage (submerged implant)',
    'عظم مطعّم، مضاعفات…': 'Grafted bone, complications…',
    'تعديل السجل': 'Edit the record', 'إلغاء التعديل': 'Cancel editing',
    'تعديل السجل أو إكمال بياناته': 'Edit the record or complete its details',
    '⚠️ العزم بين 1 و150 Ncm': '⚠️ Torque must be between 1 and 150 Ncm', '⚠️ ISQ رقم صحيح بين 1 و100': '⚠️ ISQ is a whole number between 1 and 100',
    '✅ حُفظ التعديل': '✅ Changes saved',
    '⚠️ حُفظ التعديل بلا بيانات الجراحة — حدّث الصفحة وأعد المحاولة': '⚠️ Saved without the surgery details — reload the page and try again',
    '⚠️ حُفظ السجل بلا بيانات الجراحة — حدّث الصفحة وأعد المحاولة': '⚠️ The record was saved without the surgery details — reload the page and try again',
    'رقم تشغيلة المادة': 'The material\'s lot number',
    /* دليلُ بطاقة المريض (guides.js) */
    'سجل الزرعة': 'The implant record',
    'يحفظ مع الماركة والمقاس واللوت بيانات الجراحة: العزم، وISQ عند الوضع وعند الكشف، ونوع العظم، وتوقيت الزرع. زر «تعديل» على السجل يكمل ما يُعرف لاحقاً، مثل ISQ عند الكشف.': 'keeps, with the brand, size and lot, the surgery details: torque, ISQ at placement and at uncovering, bone type and placement timing. The «Edit» button on a record completes what is known later, such as the ISQ at uncovering.',
    '✏️ تعديل سجل زرعة': '✏️ Implant record edited'
  });
})();

/* ═══ ج4-ب (20/12/2026) — بطاقةُ الزرعة للمريض (pp-implant-file.js): الزرّان والتوست؛ حقولُ البطاقة المطبوعة تحمل نصَّها بـdata-en. ═══ */
(function () {
  Object.assign(window.SyI18nDict, {
    '🪪 بطاقة المريض': '🪪 Patient card', '📋 نسخ النص': '📋 Copy the text',
    'بطاقة للمريض فيها نظام كل زرعة ومقاسها ورقما Ref و Lot وتاريخها': 'A card for the patient with each implant\'s system, size, Ref and Lot numbers and date',
    'نسخ نص البطاقة لإرساله للمريض': 'Copy the card\'s text to send it to the patient',
    '🦴 لا زرعة موضوعة تُطبع لها بطاقة': '🦴 No placed implant to print a card for',
    'تم نسخ بطاقة الزرعات ✓': 'Implant card copied ✓',
    /* دليلُ بطاقة المريض */
    'في تبويب': 'In the tab',
    'زر «بطاقة المريض» يطبع للمريض بطاقة بزرعاته: نظام كل زرعة ومقاسها ورقما Ref و Lot وتاريخ وضعها، ليبرزها لأي طبيب لاحقاً. و«نسخ النص» يجهّزها للإرسال.': 'the «Patient card» button prints the patient a card of their implants: each implant\'s system, size, Ref and Lot numbers and placement date, to show any dentist later. «Copy the text» gets it ready to send.'
  });
})();

/* ═══ 21/12/2026 — سؤالُ الزيارة القادمة بعد «زيارة تمّت» (pp-followup.js fuNextAskText): سطرا العلاج والخطوة — الداخلُ يُترجم بـSyI18n.t ═══ */
(function () {
  function T(x) { return (window.SyI18n && window.SyI18n.t) ? window.SyI18n.t(x) : x; }
  window.SyI18nPatterns.push(
    [/^علاج «(.+)» لم يكتمل بعد\.$/, function (m, lab) { return 'The treatment «' + lab.split(' — ').map(T).join(' — ') + '» is not complete yet.'; }],
    [/^الخطوة التالية: (.+)\.$/, function (m, x) { return 'Next step: ' + T(x) + '.'; }]
  );
})();

/* ═══ ج4-د (20/12/2026) — تبويبُ «🔩 الزرعات» بالتقارير (rpt-implants.js · provider-reports.html) — نصوصُ الصفحة؛ ما يرسمه المحرّكُ يحمل data-en ═══ */
(function () {
  Object.assign(window.SyI18nDict, {
    '🔩 الزرعات': '🔩 Implants',
    'الزرعات: كم زرعةً وُضعت، بأيّ نظام ومن أيّ طبيب، وكم أُزيل ولماذا — والبحث برقم التشغيلة (Lot)': 'Implants: how many were placed, of which system and by which dentist, how many were removed and why — and a search by Lot number',
    '🔎 بحث برقم التشغيلة (Lot)': '🔎 Search by Lot number',
    'لكل مرضى العيادة وكل الزمن: سجلّاتُ الزرعات وموادُّ مواقعها (طعم · غشاء · دعامة…) — عند سحب تشغيلةٍ من الشركة.': 'All the clinic\'s patients, all time: implant records and the materials of their sites (graft · membrane · abutment…) — for when a company recalls a lot.',
    'تعذّر تحميل سجلّات الزرع — أعد المحاولة': 'Could not load the implant records — try again',
    /* دليلُ التقارير (guides.js) */
    ': الزرعات الموضوعة حسب النظام والطبيب، وما أُزيل منها (قبل التحميل أو بعده) ولماذا، والبحث برقم التشغيلة Lot لمعرفة مرضى تشغيلةٍ معيّنة.': ': implants placed by system and dentist, the ones removed (before or after loading) and why, and a search by Lot number to find the patients of a lot.'
  });
})();

/* ═══ ج4-ج (20/12/2026) — Lot الزرعة من المخزون (implant-lot.js): المنتقي وسطرُ التوست ═══ */
(function () {
  Object.assign(window.SyI18nDict, {
    '📦 من المخزون…': '📦 From stock…',
    /* دليلُ بطاقة المريض (guides.js) — «سجل الزرعة» مترجمٌ أعلاه */
    'عند خصم مواد جلسة زرعة أو طعم من المخزون يُملأ رقم Lot الفارغ تلقائياً من دفعتها: في': 'When you deduct the materials of an implant or graft session from stock, an empty Lot number is filled from its batch: in',
    'أو في الجلسة نفسها. وبجانب كل حقل Lot قائمة «📦 من المخزون» تملأ الخانة من دفعة دون أن تخصم شيئاً.': 'or in the session itself. Next to each Lot field, the «📦 From stock» list fills it from a batch without deducting anything.'
  });
  window.SyI18nPatterns.push(
    /* خيارُ المنتقي: «اسمُ الصنف — Lot X · المتبقّي N · التاريخ» — اسمُ الصنف من إدخال العيادة يبقى كما هو */
    [/^(.+) — Lot (.+?) · المتبقّي ([\d.,]+)( · [\d\/]+)?$/, function (m, it, lot, q, d) { return it + ' — Lot ' + lot + ' · Remaining ' + q + (d || ''); }],
    /* سطرُ التوست بعد الخصم: «… · 📦 Lot من المخزون: السن 36 (KX9)، السن 46 (BG-1)» */
    /* توستُ خصم المواد (inv-consume.js message) — لم تكن له إنجليزية */
    [/^تم خصم (\d+) مادة من المخزون ✓$/, function (m, n) { return n + (n === '1' ? ' material' : ' materials') + ' deducted from stock ✓'; }],
    [/^⚠️ (?:تم خصم (\d+) مادة · )?((?:«[^»]*»(?: محذوف من المخزون|: انخصم [\d.,]+ من [\d.,]+ \(لا يوجد أكثر في المخزون\))(?: · |$))+)$/, function (m, n, notes) {
      return '⚠️ ' + (n ? n + (n === '1' ? ' material' : ' materials') + ' deducted · ' : '') + notes
        .replace(/» محذوف من المخزون/g, '» was removed from stock')
        .replace(/»: انخصم ([\d.,]+) من ([\d.,]+) \(لا يوجد أكثر في المخزون\)/g, '»: $1 of $2 deducted (no more in stock)');
    }],
    [/^(.*?)(?: · )?📦 Lot من المخزون: (.+)$/, function (m, pre, rest) { if (pre && window.SyI18n && window.SyI18n.t) pre = window.SyI18n.t(pre); return (pre ? pre + ' · ' : '') + '📦 Lot from stock: ' + rest.replace(/السن (\d+)/g, 'tooth $1').replace(/، /g, ', '); }]
  );
})();

/* ═══ Settings: portal messages live on the «Message templates» page ═══ */
(function () {
  Object.assign(window.SyI18nDict, {
    'نصوص الرسائل التي تظهر للمريض عند الإلغاء وطلب التغيير صارت في صفحة': 'The texts shown to the patient on cancelling and on a change request are now on the page'
  });
})();

/* ═══ M268 — print style (settings · clinic identity) ═══ */
(function () {
  Object.assign(window.SyI18nDict, {
    'شكل المطبوعات': 'Printout style',
    'يُطبَّق على الروشتة وتعليمات ما بعد العلاج وخطة العلاج وكشف الحساب ومخطط الأسنان وملفَّي التجميل والتقويم.': 'Applies to the prescription, post-treatment instructions, treatment plan, account statement, dental chart and the aesthetics and orthodontics files.',
    'حجم الشعار': 'Logo size',
    'صغير': 'Small',
    'وسط': 'Medium',
    'كبير': 'Large',
    'لون خط الترويسة': 'Header line colour',
    'علامة مائية: الشعار باهتاً وسط الورقة': 'Watermark: the logo, faded, in the middle of the page',
    'حفظ شكل المطبوعات': 'Save printout style',
    'تعذّر حفظ شكل المطبوعات': 'The printout style could not be saved',
    'تم حفظ شكل المطبوعات': 'Printout style saved',
    'أخضر SyDent (الافتراضي)': 'SyDent green (default)',
    'أزرق': 'Blue', 'بنفسجي': 'Purple', 'أحمر': 'Red', 'بنّي': 'Brown', 'أخضر داكن': 'Dark green', 'أسود': 'Black'
  });
})();

/* ═══ Treatments page filters: the three groups (category · applies to · properties) ═══ */
(function () {
  Object.assign(window.SyI18nDict, {
    'تاج كامل': 'Full crown',
    'تاج (سطح)': 'Crown (surface)',
    'سن كامل': 'Whole tooth',
    'ربع': 'Quadrant',
    'فك': 'Jaw',
    'فم كامل': 'Whole mouth',
    '🧒 لبني': '🧒 Primary',
    '🦷 دائم': '🦷 Permanent',
    '🔒 برسم خاص': '🔒 Special drawing',
    '⏸️ معطّلة': '⏸️ Disabled'
  });
  window.SyI18nPatterns.push(
    [/^يُعرض (\d+) من (\d+) (?:علاجاً|علاجات)$/, 'Showing $1 of $2 treatments'],
    [/^يُعرض (\d+) من علاجان$/, 'Showing $1 of 2 treatments']
  );
})();

/* ═══ M271: edit a session — doctor · price · date (✏️ beside 🗑️ in the sessions table) ═══ */
(function () {
  Object.assign(window.SyI18nDict, {
    'تعديل الجلسة': 'Edit session',
    'حفظ التعديل': 'Save changes',
    'تعديل الطبيب أو السعر أو التاريخ': 'Edit the doctor, price or date',
    '— بلا طبيب —': '— No doctor —',
    'تعديل جلسة (الطبيب · السعر · التاريخ)': 'Edit a session (doctor · price · date)',
    '🔁 جلسة متابعة بلا تكلفة — حساب العلاج على جلستها الأساسية.': '🔁 A follow-up session has no cost — the treatment is billed on its base session.',
    '📅 تاريخ الجلسة المخطّطة يتبع موعدها — عدّله من الموعد.': '📅 A planned session takes its appointment\'s date — change it from the appointment.',
    '🔒 حسابك غير نشط — لا يمكن تعديل الجلسات': '🔒 Your account is inactive — sessions cannot be edited',
    '🔒 تعديل الجلسات غير مسموح لهذا الحساب': '🔒 Editing sessions is not allowed for this account',
    '📡 تعديل الجلسة يحتاج اتصالاً بالإنترنت': '📡 Editing a session needs an internet connection',
    '⚠️ أدخل سعراً صحيحاً (صفر أو أكثر)': '⚠️ Enter a valid price (zero or more)',
    '⚠️ اختر التاريخ': '⚠️ Choose the date',
    '⚠️ الجلسة المنجزة لا تكون بتاريخ مستقبلي': '⚠️ A completed session cannot have a future date',
    '⚠️ تاريخ الجلسة المخطّطة يتبع موعدها': '⚠️ A planned session takes its appointment\'s date',
    '⚠️ جلسة المتابعة بلا تكلفة': '⚠️ A follow-up session has no cost',
    '⚠️ الطبيب غير موجود بالعيادة': '⚠️ That doctor is not in the clinic',
    '⚠️ الجلسة غير موجودة — حدّث الصفحة': '⚠️ The session no longer exists — refresh the page',
    '⚠️ ميزة التعديل غير مفعّلة بعد على قاعدة البيانات': '⚠️ Session editing is not enabled on the database yet',
    '⚠️ تعذّر حفظ التعديل': '⚠️ The changes could not be saved',
    '✅ حُفظ تعديل الجلسة': '✅ Session changes saved',
    'فترة مستحقات مدفوعة': 'Paid-out period'
  });
  var CUR = function (c) { return c === '$' ? '$' : 'SYP'; };
  window.SyI18nPatterns.push(
    [/^×(\d+) — المبلغ هو إجمالي الوحدات\.$/, '×$1 — the amount is the total for all units.'],
    [/^💳 مدفوع منها ([\d.,]+) (ل\.س|\$) — إذا صار السعر أقل من المدفوع، يعود الفرق رصيداً للمريض\.$/, function (m, a, c) { return '💳 ' + a + ' ' + CUR(c) + ' already paid on it — if the price drops below that, the difference returns to the patient as credit.'; }],
    [/^⚠️ على الجلسة توزيع يدوي ([\d.,]+) (ل\.س|\$) — عدّل التوزيع أولاً أو اختر سعراً أكبر$/, function (m, a, c) { return '⚠️ ' + a + ' ' + CUR(c) + ' is manually allocated to this session — change the allocation first or choose a higher price'; }],
    /* M288: سعرُ جلسةٍ عليها خصمٌ مربوط لا ينزل تحته */
    [/^⚠️ على الجلسة خصم مربوط ([\d.,]+) (ل\.س|\$) — اختر سعراً لا يقلّ عنه أو احذف الخصم أولاً$/, function (m, a, c) { return '⚠️ This session has a linked discount of ' + a + ' ' + CUR(c) + ' — choose a price no lower than that, or delete the discount first'; }],
    [/^هذه الجلسة ضمن فترة صُرفت فيها مستحقات ([\s\S]+?)\.\nالتعديل سيغيّر تقرير تلك الفترة، والفرق لا يُصحَّح تلقائياً بالدفعة المصروفة\.\n\nمتابعة الحفظ؟$/, function (m, who) { return 'This session falls in a period already paid out to ' + who.replace(/ و/g, ' and ') + '.\nThe edit will change that period\'s report, and the difference is not corrected in the payout already made.\n\nSave anyway?'; }]
  );
})();

/* ── Lab order: link to the tooth's treatment session (lab-link.js, 15/12/2026) ── */
Object.assign(window.SyI18nDict, {
  "جلسة العلاج": "Treatment session",
  "— بلا ربط —": "— Not linked —",
  "يُسدّ هذا المخبر من دفعات المريض عن هذه الجلسة (أساس «التحصيل بعد المخبر» بالتقارير).": "This lab cost is covered by the patient's payments for this session (the «Collections after lab» basis in Reports).",
  "بلا ربط: يُخصم هذا المخبر كاملاً بتاريخ إرساله.": "Not linked: this lab cost is taken off in full on its sent date."
});
window.SyI18nPatterns.push(
  [/^(\S+) · (.+) · ([\d,.]+) (ل\.س|\$)( · مخطّطة)?$/, function (m, d, name, n, cur, pl) {
    return d + ' · ' + name + ' · ' + n + ' ' + (cur === '$' ? '$' : 'SYP') + (pl ? ' · planned' : ''); }]
);

/* ── M272: services and doctors on the online booking page (settings · booking requests, 16/12/2026) ── */
Object.assign(window.SyI18nDict, {
  "الخدمات على صفحة الحجز": "Services on the booking page",
  "🩺 إدارة الخدمات": "🩺 Manage services",
  "المريض يختار الطبيب (أو «أي طبيب متاح»)": "The patient picks the doctor (or «Any available doctor»)",
  "🌐 يظهر للمرضى بصفحة الحجز الإلكتروني": "🌐 Shown to patients on the online booking page",
  "يظهر للمرضى بصفحة الحجز الإلكتروني": "Shown to patients on the online booking page",
  "من يقدّمه على الصفحة — بلا اختيار = كلُّ أطباء الأسنان واختصاصيي التجميل النشطين:": "Who offers it on the page — none ticked = every active dentist and aesthetic practitioner:",
  "يختار المريض الخدمة ثم الطبيب أو «أي طبيب متاح»، وتُعرض له الأوقات التي تتّسع لمدة القالب كاملةً بدوام الطبيب وكراسي العيادة.": "The patient picks the service, then a doctor or «Any available doctor», and is offered only times that fit the template's full length within the doctor's hours and the clinic's chairs.",
  "⚠️ على صفحة الحجز تُقبل المدة من 10 إلى 240 دقيقة — هذا القالب لن يظهر للمرضى بمدته الحالية.": "⚠️ The booking page accepts 10 to 240 minutes — this template won't be shown to patients with its current length.",
  "لا أطباء أسنان ولا اختصاصيو تجميل نشطون بالعيادة.": "The clinic has no active dentists or aesthetic practitioners.",
  "لا خدمات — يحجز المريض وقتاً عاماً بمدة «مدة الموعد على البوابة». علّم قوالب المواعيد بـ«يظهر بصفحة الحجز» ليختار المريض الخدمة والطبيب.": "No services — the patient books a general time of the «Appointment length on the portal». Mark appointment templates «Shown on the booking page» so the patient picks the service and the doctor.",
  "🌐 بالحجز": "🌐 Online",
  "⚠️ مدته لا تُعرض": "⚠️ Its length isn't offered",
  "مدة صفحة الحجز من 10 إلى 240 دقيقة": "The booking page takes 10 to 240 minutes",
  "⚠️ حُفظ القالب — «يظهر بالحجز» يحتاج تحديث قاعدة البيانات (M272)": "⚠️ Template saved — «Shown on the booking page» needs a database update (M272)",
  "(أي طبيب)": "(any doctor)",
  "اختار المريض «أي طبيب متاح» — اختير الطبيب الأقل مواعيد بذلك اليوم": "The patient chose «Any available doctor» — the doctor with the fewest appointments that day was picked"
});
window.SyI18nPatterns.push(
  [/^(\d+) (خدمة|خدمات): (.+) — يبدأ كل موعدٍ على خطوة «مدة الموعد على البوابة» ويمتدّ بمدة خدمته\.$/, function (m, n, w, names) {
    return n + (n === '1' ? ' service: ' : ' services: ') + names.replace(/،/g, ',') + ' — each appointment starts on the «Appointment length on the portal» step and runs for its service\'s length.'; }],
  [/^🌐 بالحجز: (.+)$/, function (m, names) { return '🌐 Online: ' + names.replace(/،/g, ','); }],
  [/^🩺 (.+?) · ⏱ (\d+) د(?: · 👨‍⚕️ (.+))?$/, function (m, svc, d, doc) { return '🩺 ' + svc + ' · ⏱ ' + d + ' min' + (doc ? ' · 👨‍⚕️ ' + doc : ''); }]
);

/* ── M274: devices and chairs for services (settings · booking requests · conflict guard, 17/12/2026) ── */
Object.assign(window.SyI18nDict, {
  "الأجهزة": "Devices",
  "أجهزةٌ مشتركة تحتاجها بعض الخدمات (ليزر · جهاز تنظيف بشرة …). اربط الجهاز بقالب الموعد، فلا تُحجز خدمتان تحتاجانه بالوقت نفسه أكثر من عدد وحداته — بالحجز الإلكتروني، وتنبيهٌ عند الحجز من العيادة. اختيارية.": "Shared devices some services need (laser · skin-cleaning device …). Link a device to an appointment template, so services that need it are never booked at the same time beyond its number of units — in online booking, with a warning when booking from the clinic. Optional.",
  "+ إضافة جهاز": "+ Add a device",
  "إضافة جهاز": "Add a device",
  "تعديل جهاز": "Edit device",
  "اسم الجهاز *": "Device name *",
  "مثال: جهاز الليزر": "e.g. Laser device",
  "عدد الوحدات": "Number of units",
  "كم خدمةً تستعمله في الوقت نفسه (جهازان متماثلان = 2)": "How many services can use it at the same time (two identical devices = 2)",
  "الجهاز يعمل": "The device is in service",
  "جهازٌ متوقّف لا يُحسب — الخدمات التي تحتاجه تُحجز كأنه غير مطلوب.": "A device out of service is not counted — services that need it are booked as if it were not required.",
  "متوقّف": "Out of service",
  "لا أجهزة بعد.": "No devices yet.",
  "اختيارية": "Optional",
  "— لمراكزٍ تتشارك خدماتها جهازاً واحداً.": "— for centres whose services share one device.",
  "الأجهزة التي تحتاجها": "Devices it needs",
  "يُحجز الجهاز طوال مدة الموعد؛ إذا كانت كل وحداته مشغولة لا يظهر الوقت على صفحة الحجز، وتنبّهك المواعيد عند الحجز من العيادة.": "The device is held for the whole appointment; when all its units are busy the time is not offered on the booking page, and the appointments page warns you when booking from the clinic.",
  "الغرف/الكراسي التي تُقدَّم فيها — بلا اختيار = أي غرفة فارغة:": "Rooms/chairs where it is offered — none ticked = any free room:",
  "الأجهزة التي يحتاجها هذا القالب": "Devices this template needs",
  "الغرف التي تُقدَّم فيها على صفحة الحجز": "Rooms where it is offered on the booking page",
  "الغرفة التي حجزها النظام للطلب": "The room the system held for the request",
  "⚠️ اسم الجهاز مطلوب": "⚠️ The device name is required",
  "⚠️ اسم الجهاز طويل جداً (60 حرفاً كحد أقصى)": "⚠️ The device name is too long (60 characters at most)",
  "⚠️ عدد الوحدات من 1 إلى 20": "⚠️ Units must be 1 to 20",
  "✅ تم تعديل الجهاز": "✅ Device updated",
  "✅ تمت إضافة الجهاز": "✅ Device added",
  "✅ تم حذف الجهاز": "✅ Device deleted",
  "فشل تحميل الأجهزة": "Could not load the devices",
  "⚠️ يلزم تحديث قاعدة البيانات (M274) لتفعيل الأجهزة.": "⚠️ A database update (M274) is needed to turn on devices.",
  "⚠️ يلزم تحديث قاعدة البيانات (M274) أولاً": "⚠️ A database update (M274) is needed first",
  "هذا الوقتُ يحتاج جهازاً مشغولاً:": "This time needs a device that is busy:"
});
window.SyI18nPatterns.push(
  [/^الوحدات: (\d+) · قوالب: (\d+)$/, function (m, u, t) { return 'Units: ' + u + ' · templates: ' + t; }],
  [/^• الجهاز «(.+)» مشغول (.+?)(?: \(كل وحداته: (\d+)\))?$/, function (m, n, w, q) { return '• The device «' + n + '» is busy ' + w + (q ? ' (all ' + q + ' units)' : ''); }]
);

/* ── M275: service categories on the booking page (settings, 17/12/2026) ── */
Object.assign(window.SyI18nDict, {
  "التصنيف على الصفحة (اختياري) — تُجمع الخدمات تحته:": "Category on the page (optional) — services are grouped under it:",
  "مثال: تجميل · أسنان · جلدية": "e.g. Aesthetics · Dental · Skin",
  "التصنيف على صفحة الحجز": "Category on the booking page"
});

/* ── Booking-by-service review (17/12/2026): template/room edit titles and the template card's length line ── */
Object.assign(window.SyI18nDict, {
  "تعديل قالب": "Edit template",
  "تعديل غرفة": "Edit room"
});
window.SyI18nPatterns.push(
  [/^(\d+) د — — بدون علاج —$/, '$1 min — — No treatment —'],
  [/^(\d+) د — (.+)$/, '$1 min — $2']
);

/* ── M276 (ج4): «اختصاصي تجميل» — employees · doctors · payouts · reports (17/12/2026) ── */
Object.assign(window.SyI18nDict, {
  "اختصاصي تجميل": "Aesthetic practitioner",
  "اختصاصيو التجميل فقط": "Aesthetic practitioners only"
});

/* ── 18/12/2026: زيارةُ المتابعة بخطوتها · «مستمر / اكتمل العلاج» عند إكمال موعدها (appt-followup.js name/closeAfter · appt-time.js) ──
   الخطوةُ والعلاجُ بياناتُ العيادة: الخطوةُ الجاهزة تُترجم (الملتبسة بخريطتها — «تجربة» اسمُ باقةٍ بالقاموس المشترك)، وغيرُها كما كُتب. */
(function () {
  var D = window.SyI18nDict, P = window.SyI18nPatterns;
  var AMB = { 'طبعة': 'Impression', 'تجربة': 'Try-in', 'تسليم': 'Fit', 'ضماد': 'Dressing', 'مراجعة': 'Review', 'تجربة الهيكل': 'Framework try-in' };   /* مرآةُ FU_STEP_EN (pp-followup.js) */
  var LAB = { 'تم التسليم للمخبر': 'Sent to the lab', 'تم الاستلام من المخبر': 'Received from the lab', 'تم الفحص': 'Checked', 'إعادة': 'Redo' };   /* LAB_AR بـappt-followup.js */
  function step(x) { x = String(x).trim(); return AMB[x] || D[x] || x; }
  function tx(x) { x = String(x).trim(); return D[x] || x; }
  function tooth(x) { return String(x).replace(/سن (\d+)/g, 'tooth $1'); }
  function labs(l) {
    return String(l).split(' · ').map(function (one) {
      return one.split(' — ').map(function (p) {
        var st = /^مرحلة «(.+)»$/.exec(p);
        return st ? 'stage «' + step(st[1]) + '»' : (LAB[p] || p);
      }).join(' — ');
    }).join(' · ');
  }
  Object.assign(D, {
    '⏳ مستمر': '⏳ Ongoing',
    'حالة العلاج': 'Treatment status',
    'لا، يبقى قيد الإنجاز': 'No, keep it in progress',
    '✅ اكتمل العلاج + طلب المخبر «تم التركيب»': '✅ Treatment complete + lab order «Fitted»',
    'له زيارة مخطّطة أخرى — ستُسأل قبل إلغائها.': 'It has another planned visit — you will be asked before it is cancelled.',
    '⚠️ تعذّر تسجيل اكتمال العلاج — سجّله من ملف المريض': '⚠️ Could not record the treatment as complete — record it from the patient file',
    '⚠️ تعذّر تسجيل طلب المخبر «تم التركيب» — غيّره من صفحة المخابر': '⚠️ Could not record the lab order as «Fitted» — change it from the Labs page',
    '⚠️ تعذّرت قراءة طلبات المخبر لهذا العلاج — تحقّق منها من صفحة المخابر.': '⚠️ Could not read this treatment\'s lab orders — check them on the Labs page.'
  });
  P.push(
    [/^متابعة: (.+?) — (.+)$/, function (m, s, b) { return 'Follow-up: ' + step(s) + ' — ' + tx(b); }],
    [/^زيارة متابعة — (.+)$/, function (m, b) { return 'Follow-up visit — ' + tx(b); }],
    [/^له (\d+) زيارات مخطّطة أخرى — ستُسأل قبل إلغائها\.$/, 'It has $1 other planned visits — you will be asked before they are cancelled.'],
    [/^⚠️ طلب المخبر لم يُسجَّل «تم التركيب»: (.+) — ستُسأل قبل الإغلاق ويمكنك تسجيله منه\.$/, function (m, l) { return '⚠️ Lab order not recorded as «Fitted»: ' + l + ' — you will be asked before closing and can record it there.'; }],
    [/^⚠️ طلب المخبر لم يُسجَّل «تم التركيب»: (.+)$/, function (m, l) { return '⚠️ The lab order is not recorded as «Fitted»: ' + labs(l); }],
    [/^⚠️ طلبات المخبر لم تُسجَّل «تم التركيب»: (.+)$/, function (m, l) { return '⚠️ The lab orders are not recorded as «Fitted»: ' + labs(l); }],
    [/^هل اكتمل علاج «(.+)»؟$/, function (m, x) { return 'Is the treatment «' + tooth(x) + '» complete?'; }],
    [/^✅ اكتمل علاج «(.+)»$/, function (m, x) { return '✅ The treatment «' + tooth(x) + '» is complete'; }]
  );
})();

/* ═══ M279 — canal lengths (pp-canals.js · its window on the patient card) ═══ */
(function () {
  Object.assign(window.SyI18nDict, {
    'أطوال الأقنية': 'Canal lengths',
    'أطوال الأقنية:': 'Canal lengths:',
    'حذف البطاقة': 'Delete the card',
    'حذف بطاقة أقنية هذا السن كلها': 'Delete this tooth\'s whole canal card',
    'أطوال الأقنية — اضغط للتفاصيل أو التعديل': 'Canal lengths — tap for details or to edit',
    'طول كل قناة وجهتها ومرجعها — والأقنية الإضافية': 'Each canal\'s length, side and reference — and extra canals',
    'الجلسة': 'Session',
    'طريقة تحديد الطول': 'How the length was found',
    'محدد الذروة': 'Apex locator',
    'الأشعة': 'Radiograph',
    'محدد الذروة + الأشعة': 'Apex locator + radiograph',
    'أقنية بشكل C': 'C-shaped canals',
    'تاريخ القياس': 'Measured on',
    'الطبيب': 'Doctor',
    'ملاحظة': 'Note',
    'مثل: انحناء القناة الإنسية': 'e.g. a curved mesial canal',
    'الطول': 'Length',
    'المرجع': 'Reference',
    'طبيعية': 'Normal',
    'متكلسة': 'Calcified',
    'أداة مكسورة': 'Separated instrument',
    'لم تُعالج': 'Not treated',
    'تفاصيل': 'Details',
    'حذف هذه القناة من البطاقة': 'Remove this canal from the card',
    'حذف القناة': 'Remove the canal',
    'طول العمل بالمم': 'Working length in mm',
    'آخر مبرد': 'Final file',
    'الاستدقاق': 'Taper',
    'القمع': 'Master cone',
    'اسم آخر للقناة': 'Other name for the canal',
    'بجذر إضافي': 'In an extra root',
    'جذر إضافي': 'Extra root',
    'تقدير من الأشعة': 'Estimated from the X-ray',
    'ملاحظة القناة': 'Canal note',
    '＋ قناة إضافية': '＋ Extra canal',
    'الجذر': 'Root',
    'الجهة': 'Side',
    'إضافة': 'Add',
    'بالفك العلوي: الجهة اللسانية = حنكية.': 'On the upper jaw the lingual side is palatal.',
    'القناة': 'Canal',
    'الإنسية': 'Mesial', 'الوحشية': 'Distal', 'الدهليزية': 'Buccal', 'الحنكية': 'Palatal', 'اللسانية': 'Lingual',
    'الإنسية الدهليزية': 'Mesiobuccal', 'الوحشية الدهليزية': 'Distobuccal', 'الإنسية الوسطى': 'Middle mesial', 'الوحشية الوسطى': 'Middle distal',
    'الإنسية الحنكية': 'Mesiopalatal', 'الإنسية اللسانية': 'Mesiolingual', 'الوحشية الحنكية': 'Distopalatal', 'الوحشية اللسانية': 'Distolingual',
    'الحافة القاطعة': 'Incisal edge', 'ذروة الناب': 'Cusp tip', 'الحدبة الدهليزية': 'Buccal cusp', 'الحدبة الحنكية': 'Palatal cusp', 'الحدبة اللسانية': 'Lingual cusp',
    'الحدبة الإنسية الدهليزية': 'Mesiobuccal cusp', 'الحدبة الوحشية الدهليزية': 'Distobuccal cusp', 'الحدبة الإنسية الحنكية': 'Mesiopalatal cusp',
    'الحدبة الإنسية اللسانية': 'Mesiolingual cusp', 'الحدبة الوحشية الحنكية': 'Distopalatal cusp', 'الحدبة الوحشية اللسانية': 'Distolingual cusp',
    'حافة الحفرة': 'Access cavity edge', 'حافة الترميم': 'Restoration edge',
    'لم تُحفظ التعديلات. إغلاق النافذة دون حفظ؟': 'The changes are not saved. Close the window without saving?',
    'إغلاق دون حفظ': 'Close without saving',
    'متابعة التعديل': 'Keep editing',
    'طول كبير': 'Long length',
    'هل الطول صحيح؟': 'Is the length right?',
    'حذف بطاقة الأقنية': 'Delete the canal card',
    'بطاقة أطوال أقنية السن تُحذف معها.': 'The tooth\'s canal-length card is deleted with it.',
    '📏 أطوال الأقنية غير مفعّلة بعد على قاعدة البيانات': '📏 Canal lengths are not enabled on the database yet',
    '📏 تعذّر تحميل أطوال الأقنية — حدّث الصفحة': '📏 Could not load the canal lengths — reload the page',
    '📏 البطاقة تحتاج قناة واحدة على الأقل — لحذف البطاقة كلها استعمل «🗑️ حذف» أسفل النافذة': '📏 The card needs at least one canal — to delete the whole card use «🗑️ Delete» at the bottom of the window',
    '📏 لا يمكن إضافة هذه القناة هنا': '📏 This canal cannot be added here',
    '📡 حفظ أطوال الأقنية يحتاج اتصالاً بالإنترنت': '📡 Saving canal lengths needs an internet connection',
    '📡 حذف البطاقة يحتاج اتصالاً بالإنترنت': '📡 Deleting the card needs an internet connection',
    '⚠️ تاريخ القياس لا يكون بالمستقبل': '⚠️ The measurement date cannot be in the future',
    '⚠️ بيانات الأقنية غير صحيحة — راجع الحقول': '⚠️ The canal details are not valid — check the fields',
    '⚠️ تغيّرت بطاقة هذا السن من جهاز آخر — أغلق النافذة وافتحها من جديد': '⚠️ This tooth\'s card was changed on another device — close the window and open it again',
    '⚠️ الجلسة لم تعد موجودة على هذا السن — حدّث الصفحة': '⚠️ The session is no longer on this tooth — reload the page',
    '⚠️ أطوال الأقنية غير مفعّلة بعد على قاعدة البيانات': '⚠️ Canal lengths are not enabled on the database yet',
    '⚠️ تعذّر حفظ أطوال الأقنية — تحقّق من الاتصال وأعد المحاولة': '⚠️ Could not save the canal lengths — check the connection and try again',
    '⚠️ تعذّر حذف البطاقة — حدّث الصفحة وأعد المحاولة': '⚠️ Could not delete the card — reload the page and try again',
    /* ج2 */
    'أطوال أقنية السن — اضغط للتفاصيل أو التعديل': 'The tooth\'s canal lengths — tap for details or to edit',
    '🔁 بطاقة جديدة لإعادة المعالجة': '🔁 New card for the retreatment',
    '🔁 بطاقة جديدة (إعادة معالجة)': '🔁 New card (retreatment)',
    'لإعادة معالجة السن: بطاقةٌ جديدة، والحاليةُ تُحفظ معالجةً سابقة': 'For a retreatment: a new card, and the current one is kept as a previous treatment',
    'نسخ هذه البطاقة نصاً': 'Copy this card as text',
    '📋 نسخ': '📋 Copy',
    'نسخ أطوال الأقنية نصاً': 'Copy the canal lengths as text',
    '📋 تم نسخ أطوال الأقنية': '📋 Canal lengths copied',
    '⚠️ تعذّر النسخ — انسخ يدوياً': '⚠️ Could not copy — copy it by hand',
    /* ج3 */
    '📐 من الأشعة': '📐 From the X-ray',
    'قياس طول هذه القناة على صورة أشعة معايَرة': 'Measure this canal\'s length on a calibrated X-ray',
    'إلغاء القياس': 'Cancel measuring',
    'العودة لبطاقة الأقنية بلا قياس': 'Back to the canal card without measuring',
    '📏 الصورة غير معايَرة — عايِرها أولاً (📏 معايرة: خطٌّ فوق طولٍ معروف) ثم قِس القناة': '📏 The image is not calibrated — calibrate it first (📏 Calibrate: a line over a known length), then measure the canal',
    '📐 عارض الأشعة غير متاح بهذه الصفحة': '📐 The X-ray viewer is not available on this page',
    '📐 لا صورة أشعة لهذا المريض — ارفعها من «أرشيف الأشعة» مربوطةً بالسن ثم قِس': '📐 This patient has no X-ray — upload one from «X-ray archive» linked to the tooth, then measure'
  });
  var SIDES = { 'الإنسية': 'Mesial', 'الوحشية': 'Distal', 'الدهليزية': 'Buccal', 'الحنكية': 'Palatal', 'اللسانية': 'Lingual', 'الإنسية الدهليزية': 'Mesiobuccal',
    'الوحشية الدهليزية': 'Distobuccal', 'الإنسية الوسطى': 'Middle mesial', 'الوحشية الوسطى': 'Middle distal', 'الإنسية الحنكية': 'Mesiopalatal',
    'الإنسية اللسانية': 'Mesiolingual', 'الوحشية الحنكية': 'Distopalatal', 'الوحشية اللسانية': 'Distolingual' };
  function tooth(t) { return String(t).replace(/^الزائد /, 'supernumerary '); }
  window.SyI18nPatterns.push(
    [/^أطوال الأقنية — السن (.+)$/, function (m, t) { return 'Canal lengths — tooth ' + tooth(t); }],
    [new RegExp('^(' + Object.keys(SIDES).sort(function (x, y) { return y.length - x.length; }).join('|') + ') \\(([A-Z]{1,2})\\)$'), function (m, s, a) { return SIDES[s] + ' (' + a + ')'; }],
    [/^⚠️ طول القناة( [^ ]+)? غير صحيح — رقم بين (\d+) و(\d+) مم \(مثل 21 أو 21\.5\)$/, function (m, c, a, b) { return '⚠️ The length' + (c ? ' of' + c : '') + ' is not valid — a number between ' + a + ' and ' + b + ' mm (e.g. 21 or 21.5)'; }],
    [/^📏 الحد الأقصى (\d+) أقنية للسن$/, '📏 At most $1 canals per tooth'],
    [/^الطول أكبر من (\d+) مم على: (.+)\.$/, function (m, n, l) { return 'The length is over ' + n + ' mm on: ' + l.replace(/القناة/g, 'Canal') + '.'; }],
    [/^✅ تم حفظ أطوال أقنية السن (.+)$/, function (m, t) { return '✅ Canal lengths saved for tooth ' + tooth(t); }],
    [/^حذف أطوال أقنية السن (.+) كلها؟ الجلسات لا تتأثر\.$/, function (m, t) { return 'Delete all the canal lengths of tooth ' + tooth(t) + '? Sessions are not affected.'; }],
    [/^🗑️ حُذفت بطاقة أقنية السن (.+)$/, function (m, t) { return '🗑️ The canal card of tooth ' + tooth(t) + ' was deleted'; }],
    [/^هذه الجلسة إعادة معالجة، وبطاقة السن الحالية من (\S+)\.$/, 'This session is a retreatment, and the tooth\'s current card is from $1.'],
    [/^🔁 بطاقة جديدة لإعادة المعالجة — البطاقة الحالية \((\S+)\) تُحفظ معالجةً سابقة عند الحفظ\.$/, '🔁 New card for the retreatment — the current card ($1) is kept as a previous treatment when you save.'],
    [/^🗂️ المعالجات السابقة \((\d+)\)$/, '🗂️ Previous treatments ($1)'],
    [/^✅ بطاقة جديدة لأقنية السن (.+) — السابقة محفوظة$/, function (m, t) { return '✅ New canal card for tooth ' + tooth(t) + ' — the previous one is kept'; }],
    [/^📐 قياس طول القناة (.*): ارسم خطاً من المرجع التاجي إلى نهاية القناة — الصورة يجب أن تكون معايَرة\.$/, function (m, c) { return '📐 Measuring the length of canal ' + c.replace(/^القناة$/, '') + ': draw a line from the coronal reference to the end of the canal — the image must be calibrated.'; }],
    [/^📐 القياس ([\d.]+) مم خارج 5–40 مم — أعد رسم الخط من المرجع إلى نهاية القناة$/, '📐 The measurement, $1 mm, is outside 5–40 mm — draw the line again from the reference to the end of the canal'],
    [/^📐 (.+): ([\d.]+) مم — تقدير من الأشعة، راجعه قبل الحفظ$/, function (m, c, n) { return '📐 ' + (c === 'القناة' ? 'Canal' : c) + ': ' + n + ' mm — estimated from the X-ray, check it before saving'; }]
  );
})();

/* ═══ ج2 (20/12/2026) — ملفُّ الزرع (pp-implant-file.js): تبويبُه وبطاقاتُه. أسماءُ المرحلة والمحطّات والمدّة تحمل نصَّها بـdata-en. ═══ */
(function () {
  Object.assign(window.SyI18nDict, {
    '🦴 ملف الزرع': '🦴 Implant file', 'ملف الزرع': 'Implant file', 'ملف الزرع ←': 'Implant file →',
    'ملف الزرع: كل زرعة بمرحلتها وخطّها الزمني وبياناتها': 'Implant file: every implant with its stage, timeline and data',
    'المرحلة والخط الزمني والخطوة التالية لكل زرعة': 'The stage, timeline and next step of every implant',
    'الزرعات': 'Implants', 'مواقع قيد التحضير': 'Sites in preparation',
    'مواقع عليها خدمات (طعم · غشاء · رفع جيب) ولم تُسجَّل عليها زرعة بعد.': 'Sites with services (graft · membrane · sinus lift) and no implant recorded yet.',
    'لا زرعات على مخطط هذا المريض ولا مواقع قيد التحضير.': 'No implants on this patient\'s chart and no sites in preparation.',
    'لا جلسات مسجّلة على هذا الموقع — الزرعة مسجّلة على المخطط وحده.': 'No sessions recorded on this site — the implant is recorded on the chart only.',
    '🕰️ عرض تاريخي — الملف يعرض ما سُجّل حتى تاريخ العرض، للقراءة فقط.': '🕰️ Historical view — the file shows what was recorded up to the view date, read-only.',
    'المدّة منذ وضع الزرعة': 'Time since the implant was placed',
    'بيانات الزرعة:': 'Implant data:', 'غير مسجّلة بعد': 'not recorded yet',
    'التالي بالخطة:': 'Next in the plan:', 'الخطوة التالية:': 'Next step:',
    'وضع الزرعة': 'Placing the implant',
    'كشف الزرعة ووضع مشكّل اللثة بعد اكتمال الاندماج': 'Uncovering the implant and placing the healing abutment once integration is complete',
    'الطبعة ثم «تاج على زرعة»': 'The impression, then «Crown on an implant»',
    '🔁 زيارة متابعة': '🔁 Follow-up visit',   /* «زيارة متابعة» وحدها بلا مفتاح: نصُّها الإنجليزي بـdata-en (مفتاحٌ عام كان سيترجم «زيارة متابعة؟» بالمطابقة الجزئية) */
    '➕ خدمة على الموقع': '➕ Service on the site', '🦷 فتح السن': '🦷 Open the tooth',
    '🧪 طلب مخبر': '🧪 Lab order',
    /* دليلُ بطاقة المريض (guides.js) — عُقدُ سطر تبويب «الزرع» */
    'لمريضٍ له زرعة يظهر تبويب': 'For a patient with an implant you get the tab',
    'الزرع': 'Implants',
    ': بطاقة لكل زرعة فيها مرحلتها (مخطّطة، ثم اندماج عظمي، ثم مشكّل لثة، ثم مكتملة بتاجها)، وتواريخ محطّاتها، وخطّها الزمني، والخطوة التالية. يُقرأ من الجلسات والمخطط وسجل الزرعة، فلا يُدخَل شيء مرتين.': ': a card for every implant with its stage (planned, then osseointegration, then healing abutment, then restored), the dates of its milestones, its timeline and the next step. It is read from the sessions, the chart and the implant record, so nothing is entered twice.'
  });
})();

/* ── M286 (20/12/2026): «مَن يتحمّل الخصم؟» — مودال التسوية بالبطاقة · اختيارُ الطبيب الافتراضي بالموظفين ──
   اسمُ الطبيب واسمُ العلاج بياناتُ العيادة: يبقيان كما كُتبا داخل الأنماط. */
Object.assign(window.SyI18nDict, {
  "الجلسة": "Session",
  "مَن يتحمّل الخصم؟": "Who bears the discount?",
  "العيادة فقط": "The clinic only",
  "مشترك حسب نسبة الطبيب": "Shared by the doctor's share",
  "الطبيب كاملاً": "The doctor in full",
  "— بلا جلسة (على العيادة) —": "— No session (on the clinic) —",
  "اربط الخصم بالجلسة ليُسأل عن حصة طبيبها. بلا جلسة يبقى على العيادة.": "Link the discount to its session to be asked about its doctor's share. With no session it stays on the clinic.",
  "على العيادة": "On the clinic",
  "الخصم على جلسات هذا الطبيب (افتراضياً)": "Discounts on this doctor's sessions (default)",
  "على العيادة فقط": "On the clinic only",
  "مشترك حسب نسبته": "Shared by their share",
  "على الطبيب كاملاً": "On the doctor in full",
  "يظهر اختياراً أولَ عند كل خصم، ويمكن تغييره لكل خصمٍ على حدة.": "Shown as the first choice on every discount, and can be changed for each discount.",
  "حُفظ الموظف، لكن تعذّر حفظ اختيار الخصم الافتراضي": "The employee was saved, but the default discount choice could not be saved",
  "الجلسة غير منجزة — الخصم على جلسةٍ منجزة فقط": "The session is not completed — a discount goes on a completed session only",
  "عملة الخصم غير عملة الجلسة": "The discount's currency is not the session's",
  "الجلسة بلا طبيب — يبقى الخصم على العيادة": "The session has no doctor — the discount stays on the clinic",
  "تعذّر ربط الخصم بالجلسة — حدّث الصفحة وأعد المحاولة": "Could not link the discount to the session — refresh the page and try again",
  "عند المريض جلسات لأطباء بنسبة — اختر الجلسة ليُسأل مَن يتحمّل الخصم": "This patient has sessions with doctors on a share — pick the session so you are asked who bears the discount",
  /* ج3: تقاريرُ الأطباء */
  "ينقص بخصومات المرضى": "Less patient discounts",
  "يُضاف تعويضاً عن خصومات المرضى": "Added to make up for patient discounts",
  "+ خصومات المرضى": "+ patient discounts",
  "🏷️ خصومات المرضى على جلساته": "🏷️ Patient discounts on their sessions",
  "أثرُها داخلٌ في المستحق": "their effect is in the amount due",
  "مشترك حسب النسبة": "Shared by their share",
  "مَن يتحمّل": "Who bears it",
  "أثرُه على الحصّة": "Effect on the share",
  "الخصم": "Discount",
  /* شرحُ أنواع التسوية بالنافذة نفسها — كان يبقى عربياً بالإنجليزية */
  "تخفيض على قيمة العلاج المنجز — يقلّل ما هو مستحق على المريض. ليس نقداً.": "A reduction on completed treatment — lowers what the patient owes. Not cash.",
  "شطب مبلغ متعذّر تحصيله — يقلّل المستحق على المريض. ليس نقداً.": "Writes off an uncollectable amount — lowers what the patient owes. Not cash.",
  "إعادة مبلغ للمريض — يقلّل رصيده المقدّم أولاً، وأي فائض يعيد فتح المستحق، ويُخصم من إيراد العيادة. اختر طريقة الإعادة: النقد وحده يُخصم من درج العيادة في كشف اليوم.": "Returns an amount to the patient — reduces their prepaid credit first, any excess reopens what they owe, and it comes off the clinic's revenue. Choose the refund method: only cash comes off the clinic drawer on the day sheet."
});
(function () {
  function cur(c) { return c === 'ل.س' ? 'SYP' : c; }
  function nm(x) { return '\u2068' + x + '\u2069'; }   /* اسمُ الطبيب العربي معزولٌ عن اتجاه الجملة الإنجليزية */
  window.SyI18nPatterns.push(
    [/^المتبقي على الجلسة بعد خصوماتها: (.+?) (ل\.س|\$)$/, function (m, n, c) { return 'Left on the session after its discounts: ' + n + ' ' + cur(c); }],
    [/^المتبقي على الجلسة: (.+?) (ل\.س|\$) ← بعد هذا (الخصم|الإعدام): (.+?) (ل\.س|\$)$/, function (m, n, c, k, n2, c2) { return 'Left on the session: ' + n + ' ' + cur(c) + ' → after this ' + (k === 'الخصم' ? 'discount' : 'write-off') + ': ' + n2 + ' ' + cur(c2); }],
    [/^حصة (.+?) لا تتأثر — العيادة تتحمّل الخصم كاملاً\.$/, function (m, d) { return nm(d) + "'s share is not affected — the clinic bears the whole discount."; }],
    [/^ينقص من حصة (.+?) نسبتُه \(([\d.,]+)%\) من الخصم: (.+?) (ل\.س|\$)، والباقي على العيادة\.$/, function (m, d, p, n, c) { return 'Takes ' + nm(d) + "'s share (" + p + '%) of the discount off their share: ' + n + ' ' + cur(c) + ', the rest on the clinic.'; }],
    [/^ينقص من حصة (.+?) نسبتُه \(([\d.,]+)%\) من الخصم، والباقي على العيادة\.$/, function (m, d, p) { return 'Takes ' + nm(d) + "'s share (" + p + '%) of the discount off their share, the rest on the clinic.'; }],
    [/^ينقص الخصم كاملاً من حصة (.+?): (.+?) (ل\.س|\$)\.$/, function (m, d, n, c) { return 'Takes the whole discount off ' + nm(d) + "'s share: " + n + ' ' + cur(c) + '.'; }],
    [/^ينقص الخصم كاملاً من حصة (.+?)\.$/, function (m, d) { return 'Takes the whole discount off ' + nm(d) + "'s share."; }],
    [/^مشترك مع (.+)$/, function (m, d) { return 'Shared with ' + nm(d); }],
    [/^على (.+?) كاملاً$/, function (m, d) { return 'On ' + nm(d) + ' in full'; }],
    [/^💱 الجلسة بعملةٍ أخرى — أعد كتابة المبلغ بـ(ل\.س|\$)$/, function (m, c) { return '💱 The session is in another currency — re-enter the amount in ' + cur(c); }],
    [/^المبلغ أكبر من المتبقي على الجلسة \((.+?)(?: (ل\.س|\$))?\)$/, function (m, n, c) { return 'The amount is more than what is left on the session (' + n + (c ? ' ' + cur(c) : '') + ')'; }]
  );
})();

/* ── M292 (22/12/2026): محرّرُ قائمة خطوات المتابعة (pp-followup.js fsEdRender) والخطواتُ الجاهزة الجديدة ── */
Object.assign(window.SyI18nDict, {
  '✏️ تعديل القائمة': '✏️ Edit the list',
  'تعديل قائمة الخطوات': 'Edit the list of steps',
  'لهذا العلاج فقط': 'This treatment only',
  'لكل التصنيف': 'The whole category',
  'حقن الوجه': 'Facial injections',
  'القائمة فارغة — أضف خطوة، أو احفظها فارغة لتكتب ما تمّ بنفسك.': 'The list is empty — add a step, or save it empty and type what was done yourself.',
  'تقديم الخطوة': 'Move the step up',
  'تأخير الخطوة': 'Move the step down',
  'اسم الخطوة': 'Step name',
  'نهائية': 'Final',
  'خطوة نهائية: إكمال موعدها يقترح «اكتمل العلاج»': 'Final step: completing its appointment suggests «Treatment complete»',
  'حذف الخطوة': 'Delete the step',
  'مربوطة بملف الزرع': 'Linked to the implant file',
  'مربوطة باقتراح تسجيل التاج': 'Linked to the suggestion to record the crown',
  'مربوطة بزر «إعادة إلصاق»': 'Linked to the «Re-cementation» button',
  'تغيير الاسم يبقي الربط، ولخطوة مختلفة احذفها وأضف جديدة.': 'renaming keeps the link; for a different step, delete it and add a new one.',
  '＋ خطوة جديدة': '＋ New step',
  '«نهائية»: عند إكمال موعد هذه الخطوة يُقترح «اكتمل العلاج». تعديل القائمة لا يغيّر الزيارات المسجّلة.': '«Final»: completing this step\'s appointment suggests «Treatment complete». Editing the list does not change recorded visits.',
  'استعادة الافتراضي': 'Restore defaults',
  'إلغاء التعديل': 'Cancel editing',
  'حفظ القائمة': 'Save the list',
  '➕ أضف للقائمة:': '➕ Add to the list:',
  '⚠️ احفظ قائمة الخطوات أو ألغِ تعديلها أولاً': '⚠️ Save the list of steps or cancel editing it first',
  '🔒 تعديل القائمة للمالك والأطباء': '🔒 Only the owner and the doctors can edit the list',
  '📡 تعديل القائمة يحتاج اتصالاً بالإنترنت': '📡 Editing the list needs an internet connection',
  '⚠️ اسم الخطوة طويل — اختصره': '⚠️ The step name is too long — shorten it',
  '⚠️ اسم الخطوة بلا فواصل أو «+» — أضف كل خطوة وحدها': '⚠️ No commas or «+» in a step name — add each step on its own',
  '⚠️ القائمة حتى 24 خطوة': '⚠️ The list takes up to 24 steps',
  '⚠️ تعذّر حفظ القائمة — حاول مجدداً': '⚠️ The list could not be saved — try again',
  '✅ حُفظت قائمة الخطوات': '✅ The list of steps was saved',
  '✅ عادت الخطوات الافتراضية': '✅ The default steps are back',
  '✅ أُضيفت للقائمة': '✅ Added to the list',
  'استعادة الخطوات الافتراضية': 'Restore the default steps',
  'تُلغى قائمة هذا العلاج الخاصة، ويعود لقائمة تصنيفه.': 'This treatment\'s own list is removed and it goes back to its category\'s list.',
  'تعود قائمة التصنيف كله كما كانت جاهزة.': 'The whole category goes back to its ready-made list.',
  'الزيارات المسجّلة لا تتغيّر.': 'Recorded visits do not change.',
  'استعادة': 'Restore',
  'ترميم مؤقت': 'Temporary restoration', 'حشوة نهائية': 'Final filling', 'تلميع الحشوة': 'Filling polish', 'تركيب حافظ المسافة': 'Space maintainer fitting',
  'جلسة تبييض': 'Whitening session', 'تسليم قوالب التبييض': 'Whitening trays delivered', 'تقييم اللون': 'Shade assessment', 'جلسة رتوش': 'Touch-up session', 'مراجعة النتيجة': 'Result review'
});
window.SyI18nPatterns.push(
  [/^⚠️ «(.+)» مكررة في القائمة$/, '⚠️ «$1» is already in the list'],
  [/^تعديل خطوات المتابعة: (?:تصنيف )?(.+)$/, 'Follow-up steps edited: $1'],
  [/^استعادة خطوات المتابعة الافتراضية: (?:تصنيف )?(.+)$/, 'Follow-up steps restored to default: $1']
);

/* ── M293 (22/12/2026): تعديلُ زيارة متابعةٍ مسجَّلة (pp-followup.js seFuFill · seFuSave) ── */
Object.assign(window.SyI18nDict, {
  'ما سيتم في هذه الزيارة': 'What will be done in this visit',
  'تعديل ما تمّ أو الملاحظات أو التاريخ أو الطبيب': 'Edit what was done, the notes, the date or the doctor',
  '⚠️ الزيارة المخطّطة لا تكون بتاريخ مضى': '⚠️ A planned visit cannot be on a past date',
  '⚠️ تاريخ الزيارة لا يناسب علاجها': '⚠️ The visit date does not fit its treatment'
});
window.SyI18nPatterns.push(
  [/^التعديل لكل علاجات هذه الزيارة \((\d+)\)$/, 'Apply to every treatment of this visit ($1)'],
  [/^⚠️ تاريخ الزيارة قبل تاريخ العلاج \((.+)\)$/, '⚠️ The visit is dated before its treatment ($1)'],
  [/^✅ حُفظ التعديل لكل علاجات الزيارة \((\d+)\)$/, '✅ Saved for every treatment of the visit ($1)']
);

/* ── التحديد المتعدد (22/12/2026): حمايةُ رسم السن من علاجات «السن كاملاً» · سؤالُ المخطّط الآخر · سطرُ المجموع ── */
(function () {
  var D = window.SyI18nDict;
  function nm(s) { return D[s] != null ? D[s] : s; }
  var HOLD = { 'دعامة جسر': 'bridge abutment', 'عليه قلع': 'extraction recorded', 'مزروع': 'has an implant', 'عليه علاج مسجَّل': 'has a recorded treatment' }, H = '(دعامة جسر|عليه قلع|مزروع|عليه علاج مسجَّل)';
  Object.assign(D, {
    'لكل جلسة': 'Per session',
    'أسنانٌ عليها علاجٌ مخطّط آخر على السطح نفسه:': 'Teeth that already have another planned treatment on the same surface:',
    '🔗 السن دعامة جسر — لا يُرسم فوقه علاجُ «السن كاملاً»': '🔗 The tooth is a bridge abutment — a «whole tooth» treatment is not drawn over it'
  });
  window.SyI18nPatterns.push(
    /* نافذةُ السؤال تعرض كلَّ سطرٍ عقدةً وحده ⇒ نمطٌ لكل سطر */
    [/^هذا السطح عليه علاجٌ مخطّط آخر: (.+)$/, function (m, a) { return 'This surface already has another planned treatment: ' + nm(a); }],
    [/^السن (\S+) — مخطّط عليه: (.+)$/, function (m, n, a) { return 'Tooth ' + n + ' — planned on it: ' + nm(a); }],
    [/^المخطّط يعرض علاجاً واحداً لكل سطح — سيُعرض «(.+?)» مكانه، وتبقى الجلستان معاً بسجل الجلسات \(ويظهران بتلميح السن\)\.$/, function (m, k) { return 'The chart shows one treatment per surface — «' + nm(k) + '» will be shown in its place, and both sessions stay in the session log (and appear in the tooth tooltip).'; }],
    [new RegExp('^✅ تمت إضافة (.+?) للسن (\\d+) بالجلسات — رسمُ السن بقي كما هو \\(' + H + '\\)$'), function (m, t, n, h) { return '✅ ' + nm(t) + ' added to the sessions of tooth ' + n + ' — its drawing stays as it was (' + HOLD[h] + ')'; }],
    [new RegExp('^⚠️ السن (\\d+) ' + H + ' — لا يُرسم فوقه علاجُ «السن كاملاً»$'), function (m, n, h) { return '⚠️ Tooth ' + n + ': ' + HOLD[h] + ' — a «whole tooth» treatment is not drawn over it'; }],
    [new RegExp('^⚠️ لا يُرسم فوقها علاجُ «السن كاملاً»: (\\d+ \\(' + H + '\\)(?:، \\d+ \\(' + H + '\\))*)$'), function (m, l) {
      return '⚠️ A «whole tooth» treatment is not drawn over: ' + l.split('، ').map(function (x) { var q = /^(\d+) \((.+)\)$/.exec(x); return q[1] + ' (' + HOLD[q[2]] + ')'; }).join(', ');
    }]
  );
})();

/* ── الجسور وخدمات التعويض بالتحديد المتعدد (22/12/2026) — batchUnit* بـpp-modules.js ── */
(function () {
  var D = window.SyI18nDict;
  function nm(s) { return D[s] != null ? D[s] : s; }
  var KIND = { 'تاج': 'crown', 'فينير': 'veneer', 'Inlay': 'Inlay', 'Onlay': 'Onlay', 'تاج الزرعة': 'implant crown', 'تعويض': 'restoration' };
  var LBL = '(جسر [\\d-]+|\\d+ (?:تاج الزرعة|تاج|فينير|Inlay|Onlay|تعويض))';
  function lbl(x) { var b = /^جسر (.+)$/.exec(x); if (b) return 'bridge ' + b[1]; var q = /^(\d+) (.+)$/.exec(x); return q ? q[1] + ' ' + KIND[q[2]] : x; }
  function lbls(l) { return l.split('، ').map(lbl).join(', '); }
  var WHY = {
    'الجسر التقليدي لا يُطبَّق على الأسنان اللبنية — البديل السريري: «حافظ مسافة»': 'a conventional bridge is not used on primary teeth — the clinical alternative is a space maintainer',
    'أسنان الجسر غير متتابعة': 'the bridge teeth are not consecutive',
    'الجسر التقليدي لا يعبر الزرعة — الموقع الملاصق لزرعة يُخطَّط له بحل زرعي': 'a conventional bridge does not cross an implant — a site next to an implant is planned with an implant solution',
    'يحتاج الجسر سن سليم على كلا الجانبين': 'a bridge needs a sound tooth on both sides',
    'الجسر يُطبَّق على السن المفقود': 'a bridge is applied on the missing tooth',
    'من جسرٍ مسجَّل — عدّله من نافذة السن': 'part of a recorded bridge — change it from the tooth window',
    'الجسر يُحدَّد بالنقر على السن المفقود — ثم انقر السن الملاصق لطرفه لإضافة دعامة': 'click the missing tooth to select a bridge — then click the tooth next to its end to add an abutment',
    'تغيّرت أسنانُ التعويض — أعد تحديده': 'the restoration teeth changed — select it again',
    'خدمةُ التعويض تُسجَّل «منجز» أو «مخطّط» فقط': 'a restoration service is recorded as completed or planned only',
    'تعذّر تحديد فكّ السن': 'the jaw of the tooth could not be determined', 'تعذّر تسجيل الجلسة': 'the session could not be recorded',
    'تعذّرت قراءة المخطط': 'the chart could not be read', 'لم يعد الموقع يقبل الجسر': 'the site no longer accepts the bridge', 'تعذّر رسم الجسر': 'the bridge could not be drawn',
    'الجسر مخطّط ولم يُركَّب بعد — الخدمةُ لجسرٍ قائم': 'the bridge is planned and not placed yet — the service is for an existing bridge',
    'التعويض على السن مخطّط ولم يُركَّب بعد — الخدمةُ لتعويضٍ قائم': 'the restoration on the tooth is planned and not placed yet — the service is for an existing restoration',
    'السن ما عليه تعويضٌ ثابت (تاج · فينير · Inlay/Onlay · تاج زرعة · جسر)': 'the tooth has no fixed restoration (crown · veneer · Inlay/Onlay · implant crown · bridge)',
    'علاجٌ للأسنان اللبنية فقط': 'treatment for primary teeth only', 'علاجٌ للأسنان الدائمة فقط': 'treatment for permanent teeth only'
  };
  var esc = function (k) { return k.replace(/[.*+?^${}()|[\]\\\/]/g, '\\$&'); };
  /* ج2 (27/12/2026): سببا رفض الزرعة دعامةً (implantRetainerWhy) — برقم السن */
  var IMPW = 'زرعة السن \\d+ مسجَّلة بصيغة قديمة — أعد تسجيلها ثم أضف الجسر|على زرعة السن \\d+ «تاج على زرعة» (?:مخطّط|مسجَّل) — الزرعة تحمل تاجاً مفرداً أو جسراً، لا الاثنين\\. احذف التاج أولاً';
  var W = '(' + Object.keys(WHY).map(esc).join('|') + '|السن \\d+ من جسرٍ مسجَّل — عدّله من نافذة السن|' + IMPW + ')';
  function why(x) {
    var q = /^السن (\d+) من جسرٍ/.exec(x); if (q) return 'tooth ' + q[1] + ' is part of a recorded bridge — change it from the tooth window';
    q = /^زرعة السن (\d+) مسجَّلة بصيغة قديمة/.exec(x); if (q) return 'the implant on tooth ' + q[1] + ' is recorded in an old format — record it again, then add the bridge';
    q = /^على زرعة السن (\d+) «تاج على زرعة» (مخطّط|مسجَّل)/.exec(x); if (q) return 'the implant on tooth ' + q[1] + ' has ' + (q[2] === 'مخطّط' ? 'a planned' : 'a recorded') + ' implant crown — an implant carries a single crown or a bridge, not both. Delete the crown first';
    return WHY[x];
  }
  Object.assign(D, {
    'اختر العلاج': 'Choose the treatment', 'انقر السن المفقود': 'Click the missing tooth', 'انقر سناً عليه تعويض': 'Click a tooth with a restoration',
    '👆 انقر السن المفقود على المخطط': '👆 Click the missing tooth on the chart',
    '↩️ أُلغيت آخر خطوة تحديد': '↩️ Last selection step undone',
    '🔧 خدمةُ التعويض تُسجَّل «منجز» أو «مخطّط» فقط': '🔧 A restoration service is recorded as completed or planned only',
    '🌉 انقر السن المفقود فتتحدد الدعامتان، وانقر السن الملاصق لطرف الجسر لإضافة دعامة، أو سناً مفقوداً ملاصقاً لدعامته ليمتد الجسر فوقه — كل جسر جلسة واحدة.': '🌉 Click the missing tooth and both abutments are selected; click the tooth next to the end of the bridge to add an abutment, or a missing tooth next to its abutment to extend the bridge over it — one session per bridge.',
    /* رقائقُ وحدة الجسر بنافذة السن (23/12/2026) */
    'وحدة الجسر (الدعامات بالأخضر — دعامة إضافية بالكهرماني):': 'Bridge unit (abutments in green — extra abutments in amber):',
    'الجسر التقليدي لا يعبر الزرعة الملاصقة للفجوة — هذا الموقع يُخطَّط له بحل زرعي': 'A conventional bridge does not cross the implant next to the gap — this site is planned with an implant solution',
    '🔧 انقر سناً عليه تعويض ثابت مركّب (تاج · فينير · Inlay/Onlay · تاج زرعة)، وأي سن من الجسر يحدد الجسر كله — كل تعويض جلسة واحدة بلا رسم.': '🔧 Click a tooth with a placed fixed restoration (crown · veneer · Inlay/Onlay · implant crown); any tooth of a bridge selects the whole bridge — one session per restoration, nothing is drawn.',
    'علاجات تُسجَّل من مكان آخر': 'Treatments recorded elsewhere', 'من «علاج جماعي»': 'From «Group treatment»',
    'من نافذة السن المقلوع': 'From the extracted tooth window', 'من نافذة السن المزروع أو المفقود': 'From the implant or missing tooth window'
  });
  window.SyI18nPatterns.push(
    [new RegExp('^🌉 السن (\\d+): ' + W + '$'), function (m, n, w) { return '🌉 Tooth ' + n + ': ' + why(w); }],
    [new RegExp('^🔧 السن (\\d+): ' + W + '$'), function (m, n, w) { return '🔧 Tooth ' + n + ': ' + why(w); }],
    [/^🌉 السن (\d+) دعامةٌ أساسية — انقر السن المفقود لإلغاء الجسر$/, '🌉 Tooth $1 is a main abutment — click the missing tooth to remove the bridge'],
    [/^🦷 (.+?) — السن (\d+) \(جسر — الوحدة موضّحة أدناه\)$/, function (m, t, n) { return '🦷 ' + nm(t) + ' — tooth ' + n + ' (bridge — the unit is shown below)'; }],
    [/^\+ دعامة (\d+)$/, '+ Abutment $1'],
    [/^(🌉 )?السن (\d+) دعامة لجسر مسجّل \(([\d-]+)\) — أزل ذلك الجسر من نافذة سنّه، ثم سجّل جسراً واحداً يشمل الفجوتين$/, function (m, e, n, u) { return (e || '') + 'Tooth ' + n + ' is an abutment of a recorded bridge (' + u + ') — remove that bridge from its tooth window, then record one bridge covering both gaps'; }],
    [/^حافظ مسافة — الأسنان ([\d، ]+)$/, function (m, t) { return 'Space maintainer — teeth ' + t.replace(/،/g, ','); }],
    [/^(🥽 )?(.+) — الأسنان ([\d، ]+)$/, function (m, e, t, l) { return D[t] == null ? null : (e || '') + D[t] + ' — teeth ' + l.replace(/،/g, ','); }],
    [/^(🦷|🌉) سيُنشأ طلب مخبر لكل (سن|جسر): (.+) \((\d+) طلبات\) — التكلفة المُدخلة تُسجَّل لكل (?:سن|جسر)\.$/, function (m, e, k, l, c) { var w = k === 'سن' ? 'tooth' : 'bridge'; return e + ' One lab order per ' + w + ' will be created: ' + l.replace(/جسر /g, 'bridge ').replace(/،/g, ',') + ' (' + c + ' orders) — the entered cost is recorded per ' + w + '.'; }],
    [/^✅ تم إرسال (\d+) طلبات للمخبر \(طلب لكل (سن|جسر)\)$/, function (m, n, k) { return '✅ ' + n + ' orders sent to the lab (one per ' + (k === 'سن' ? 'tooth' : 'bridge') + ')'; }],
    [/^\+ فجوة ([\d-]+) ودعامة (\d+)$/, '+ Gap $1 and abutment $2'],
    /* ج3 (28/12/2026): الكابولي و«كل الزرعات» */
    [/^\+ كابولي (\d+)$/, '+ Cantilever $1'],
    [/^(⚠️ )?(?:السن (.+?) كابولي — معلّق بلا دعامة بعده، وحمله على الدعامة الأخيرة|الأسنان (.+?) كابولية — معلّقة بلا دعامة بعدها، وحملها على الدعامة الأخيرة)(\. سنّان معلّقان بطرفٍ واحد حملٌ زائد)?$/, function (m, e, one, many, two) {
      return (e || '') + (one ? 'Tooth ' + one + ' is a cantilever — it hangs with no abutment beyond it, and its load is on the last abutment'
        : 'Teeth ' + many.replace(/،/g, ',') + ' are cantilevers — they hang with no abutment beyond them, and their load is on the last abutment') + (two ? '. Two hanging teeth on one end are an excessive load' : ''); }],
    [/^(🌉 )?السن (.+?) كابولي من جسر مسجَّل — عدّل الجسر من فجوةٍ بين دعامتين، أو أزله من الزر أدناه$/, function (m, e, n) { return (e || '') + 'Tooth ' + n + ' is a cantilever of a recorded bridge — change the bridge from a gap between two abutments, or remove it with the button below'; }],
    [/^🌉 دعامة مشتركة — صارا جسراً واحداً ([\d-]+)$/, '🌉 Shared abutment — they became one bridge $1'],
    [new RegExp('^⚠️ ' + LBL + ': ' + W + '( — توقفت الدفعة)?$'), function (m, l, w, st) { return '⚠️ ' + lbl(l) + ': ' + why(w) + (st ? ' — batch stopped' : ''); }],
    [new RegExp('^✅ تم تسجيل (.+?) — (' + LBL + '(?:، ' + LBL + ')*)$'), function (m, t, l) { return '✅ ' + nm(t) + ' recorded — ' + lbls(l); }],
    [new RegExp('^الجلسات: (' + LBL + '(?: · ' + LBL + ')*)$'), function (m, l) { return 'Sessions: ' + l.split(' · ').map(lbl).join(' · '); }]
  );
  /* عنوانُ نافذة «تطبيق» بوحداتٍ لا بمواضع — قبل نمط المواضع العام (v716) */
  window.SyI18nPatterns.unshift(
    [new RegExp('^🦷 (.+?) — (\\d+) (?:جلسة|جلسات) \\((' + LBL + '(?:، ' + LBL + ')*)\\)$'), function (m, t, n, l) { return '🦷 ' + nm(t) + ' — ' + n + (+n === 1 ? ' session' : ' sessions') + ' (' + lbls(l) + ')'; }],
    [new RegExp('^📌 (.+?) — موجود مسبقاً على (\\d+) (?:موضع|مواضع) · توثيق بلا تكلفة \\((' + LBL + '(?:، ' + LBL + ')*)\\)$'), function (m, t, n, l) { return '📌 ' + nm(t) + ' — already existing on ' + n + (+n === 1 ? ' position' : ' positions') + ' · documentation at no charge (' + lbls(l) + ')'; }]
  );
})();
/* ── الفحص الأولي (22/12/2026) — examStamp/examUndo بـpp-modules.js ── */
(function () {
  var D = window.SyI18nDict;
  function nm(s) { return D[s] != null ? D[s] : s; }
  Object.assign(D, {
    '⏰ المراجعة:': '⏰ Review:',
    '🩻 الأشعة بلا رسم على المخطط — تُسجَّل جلسةً من نافذة السن': '🩻 X-rays are not drawn on the chart — record them as a session from the tooth window',
    '🦷 قلع السن مخطّط أصلاً — أنجزه من نافذة السن': '🦷 The extraction is already planned — complete it from the tooth window',
    '🦷 قلع السن مخطّط ولم يُنجز — أنجزه أولاً من نافذة السن': '🦷 The extraction is planned, not done — complete it first from the tooth window',
    '🕳️ سن مقلوع — يقبل جسراً أو زراعة أو علاج موقع القلع': '🕳️ Extracted tooth — it takes a bridge, an implant or an extraction-site treatment',
    '🦷 علاج موقع القلع يُسجَّل على سن مقلوع': '🦷 An extraction-site treatment is recorded on an extracted tooth',
    '🔗 السن من جسر — أزل الجسر أولاً من نافذة السن': '🔗 The tooth is part of a bridge — remove the bridge first from the tooth window',
    '🦷 على موقع القلع علاجٌ مسجَّل — أزله أولاً': '🦷 The extraction site has a recorded treatment — remove it first',
    'تتحول الحالة إلى «موجود مسبقاً» (يبقى اللون على المخطط) ويُلغى موعد المراجعة.': 'It becomes “Existing” (the colour stays on the chart) and the review date is cancelled.',
    'تحت المراقبة:': 'On watch:',
    '⏰ مراقبات مستحقّة للمراجعة:': '⏰ Watches due for review:',
    '⚠️ المخطط على الشاشة ليس آخر نسخة — حدّث الصفحة ثم أعد النقر': '⚠️ The chart on screen is not the latest — refresh the page and click again',
    '⏰ «مراقبة» لا تُسجَّل مع القلع': '⏰ “Watch” does not go with an extraction',
    '⏰ «مراقبة» لا تُسجَّل مع القلع — اختر «موجود»': '⏰ “Watch” does not go with an extraction — choose “Existing”',
    '⏰ الجسر تحت المراقبة أصلاً — «تراجع» أو ✕ بشريط المراقبة ينهيها': '⏰ The bridge is already on watch — “Undo” or ✕ on the watch bar ends it',
    '⚠️ تعذّر الحفظ — تحقّق من الاتصال وأعد النقر': '⚠️ Could not save — check the connection and click again'
  });
  window.SyI18nPatterns.unshift(
    [/^🔒 السن (\S+) عليه «(.+)» مسجَّل — الفحص الأولي لا يغيّره، عدّله من نافذة السن$/, function (m, n, t) { return '🔒 Tooth ' + n + ' has “' + nm(t) + '” recorded — the initial exam does not change it; edit it from the tooth window'; }],
    [/^⚠️ (?:خطأ الحفظ: )?(.+?) — (لم يتغيّر شيء|حدّث الصفحة وراجع المخطط)$/, function (m, e, w) { return '⚠️ ' + (e === 'تعذّر رسم الجسر' ? 'The bridge could not be drawn' : 'Could not save: ' + (e === 'خطأ' ? 'error' : e)) + (w === 'لم يتغيّر شيء' ? ' — nothing changed' : ' — refresh the page and check the chart'); }],
    [/^✓ جسر ([\d-]+) — «تراجع» يلغيه$/, '✓ Bridge $1 — “Undo” removes it'],
    [/^✅ انتهى الفحص الأولي — وُسم (\d+) موضعاً$/, function (m, n) { return '✅ Initial exam finished — ' + n + (+n === 1 ? ' position marked' : ' positions marked'); }],
    [/^✓ زراعة السن (\S+) — «تراجع» يلغيها$/, '✓ Implant on tooth $1 — “Undo” removes it'],
    [/^🦷 قلع السن (\S+) مخطّط وفوقه (جسر|حافظ مسافة|علاج لموقع القلع) — أزله أولاً ثم احذف القلع$/, function (m, n, k) { return '🦷 The extraction of tooth ' + n + ' is planned with ' + ({ 'جسر': 'a bridge', 'حافظ مسافة': 'a space maintainer' }[k] || 'an extraction-site treatment') + ' on it — remove that first, then delete the extraction'; }],
    [/^إنهاء مراقبة (السن|الجسر) (\S+)؟$/, function (m, k, n) { return 'End the watch on ' + (k === 'السن' ? 'tooth ' : 'bridge ') + n + '?'; }],
    [/^تُسجَّل مراجعة (السن|الجسر) (\S+) اليوم وتُجدَّد مراقبته لـ(سنة|\d+ أشهر) \(نفس المدّة السابقة\) حتى (.+)\.$/, function (m, k, n, p, d) { return 'Today is recorded as the review of ' + (k === 'السن' ? 'tooth ' : 'bridge ') + n + ' and its watch is renewed for ' + (p === 'سنة' ? 'a year' : p.replace(' أشهر', ' months')) + ' (same period as before) until ' + d + '.'; }],
    [/^✅ أُنهيت مراقبة (السن|الجسر) (\S+)$/, function (m, k, n) { return '✅ Watch ended on ' + (k === 'السن' ? 'tooth ' : 'bridge ') + n; }],
    [/^🔁 جُدِّدت مراقبة (السن|الجسر) (\S+) حتى (.+)$/, function (m, k, n, d) { return '🔁 Watch on ' + (k === 'السن' ? 'tooth ' : 'bridge ') + n + ' renewed until ' + d; }],
    [/^🦷 السن (\S+) تغيّر بعد هذه الخطوة — عدّله من نافذة السن$/, '🦷 Tooth $1 changed after this step — edit it from the tooth window']
  );
})();
/* 23/12/2026: حذفُ جلسةٍ منجزة لجسر/حافظ مسافة/جهاز — السؤالُ عن رسمها */
Object.assign(window.SyI18nDict, {
  'الرسم على المخطط': 'Drawing on the chart', 'أزِل الرسم': 'Remove drawing', 'أبقِه': 'Keep it',
  'أزِله إن سُجّلت الجلسة بالخطأ، وأبقِه إن كان موجوداً فعلاً بفم المريض.': 'Remove it if the session was recorded by mistake; keep it if it is really in the patient\u2019s mouth.',
  'الأسنان المقلوعة تبقى مقلوعة.': 'Extracted teeth stay extracted.',
  '🗑️ تم حذف الجلسة': '🗑️ Session deleted',
  '🗑️ تم حذف الجلسة ورسمها': '🗑️ Session and its drawing deleted',
  '🗑️ تم حذف الجلسة — رسمها باقٍ على المخطط': '🗑️ Session deleted — its drawing stays on the chart',
  '⚠️ حُذفت الجلسة وتعذّرت إزالة رسمها — أزله من نافذة السن': '⚠️ Session deleted, but its drawing could not be removed — remove it from the tooth window'
});
if (window.SyI18nPatterns) window.SyI18nPatterns.push([/^حُذفت الجلسة\. هل تريد إزالة رسم «(.+)»(?: عن الأسنان ([\d، ]+))? أيضاً؟$/, function (m, n, t) { return 'The session was deleted. Do you also want to remove the drawing of «' + ((window.SyI18nDict && window.SyI18nDict[n]) || n) + '»' + (t ? ' from teeth ' + t.replace(/،/g, ',') : '') + '?'; }]);
/* ═══ ج2 (27/12/2026): الزرعةُ دعامةُ جسر (pp-dental.js · pp-implant-svc.js · patient-profile.html · appointments.html) ═══ */
if (window.SyI18nPatterns && window.SyI18nDict) (function () {
  var P = window.SyI18nPatterns, D = window.SyI18nDict;
  var L = function (s) { return s.replace(/،/g, ','); };
  var cap = function (s) { return s.charAt(0).toUpperCase() + s.slice(1); };
  var PRE = '^(🦴 |🔗 |⚠️ )?';
  var old = function (n) { return 'the implant on tooth ' + n + ' is recorded in an old format — record it again, then add the bridge'; };
  var crowned = function (n, k) { return 'the implant on tooth ' + n + ' has ' + (k === 'مخطّط' ? 'a planned' : 'a recorded') + ' implant crown — an implant carries a single crown or a bridge, not both. Delete the crown first'; };
  var PH = '(?:زرعة السن (.+?)|زرعات الأسنان (.+?)) مخطّطة ولم توضع بعد';
  var ph = function (one, many) { return one ? 'The implant on tooth ' + one + ' is planned and not placed yet' : 'The implants on teeth ' + L(many) + ' are planned and not placed yet'; };
  var MIX = 'الجسر يجمع (?:الزرعة|الزرعات) (.+?) مع (?:السن الطبيعي|الأسنان الطبيعية) (.+?) — الزرعة ثابتة بالعظم والسن يتحرك قليلاً، والخيار الأول جسرٌ على زرعتين';
  var mix = function (a, b) {
    return 'The bridge joins ' + (a.indexOf('،') < 0 ? 'implant ' : 'implants ') + L(a) + ' with natural ' + (b.indexOf('،') < 0 ? 'tooth ' : 'teeth ') + L(b)
      + ' — an implant is fixed in bone while a tooth moves slightly, and a bridge on two implants is the first choice';
  };
  P.push(
    [new RegExp(PRE + 'زرعة السن (.+?) مسجَّلة بصيغة قديمة — أعد تسجيلها ثم أضف الجسر$'), function (m, e, n) { return (e || '') + cap(old(n)); }],
    [new RegExp(PRE + 'على زرعة السن (.+?) «تاج على زرعة» (مخطّط|مسجَّل) — الزرعة تحمل تاجاً مفرداً أو جسراً، لا الاثنين\\. احذف التاج أولاً$'), function (m, e, n, k) { return (e || '') + cap(crowned(n, k)); }],
    [new RegExp('^🦴 ' + PH + ' — أنجز الزرعة أولاً، أو أضف الجسر كعلاج «مخطّط»$'), function (m, a, b) { return '🦴 ' + ph(a, b) + ' — complete the implant first, or add the bridge as «Planned»'; }],
    [new RegExp('^🦴 ' + PH + ' — أنجز الزرعة أولاً ثم الجسر$'), function (m, a, b) { return '🦴 ' + ph(a, b) + ' — complete the implant first, then the bridge'; }],
    [new RegExp('^🦴 ' + PH + ' — الجسر يُضاف «مخطّط» حتى توضع الزرعة$'), function (m, a, b) { return '🦴 ' + ph(a, b) + ' — the bridge is added as «Planned» until the implant is placed'; }],
    /* سطرُ التنبيه وحده: بالنافذة (⚠️) وبسؤال الحفظ (ينتهي بنقطة — الحوارُ يُترجَم سطراً سطراً) */
    [new RegExp(PRE + MIX + '(\\.)?$'), function (m, e, a, b, dot) { return (e || '') + mix(a, b) + (dot || ''); }],
    [/^🔗 زرعة السن (.+?) دعامة جسر — أزل الجسر أولاً ثم (احذف )?الزرعة$/, function (m, n, d) { return '🔗 The implant on tooth ' + n + ' is a bridge abutment — remove the bridge first, then ' + (d ? 'delete' : 'remove') + ' the implant'; }],
    [/^(🦴 |🔗 )?زرعة السن (.+?) دعامة جسر — تاجها هو الجسر نفسه( \(احذف بند التاج المخطّط\))?$/, function (m, e, n, d) { return (e || '') + 'The implant on tooth ' + n + ' is a bridge abutment — its crown is the bridge itself' + (d ? ' (delete the planned crown item)' : ''); }]
  );
  Object.assign(D, {
    'جسر على زرعة وسن طبيعي': 'Bridge on an implant and a natural tooth',
    '− كابولي': '− Cantilever', '⟷ مدّ الجسر لكل الزرعات': '⟷ Extend the bridge to all implants', 'كابولي': 'Cantilever',
    'تسجّل الجسر كما هو؟': 'Record the bridge as it is?', 'تسجّل الجسور كما هي؟': 'Record the bridges as they are?', 'سجّل الجسر': 'Record the bridge', 'سجّل': 'Record',
    'الدعامة الزرقاء زرعة — صفّ الزرعة لا يتغيّر': 'The blue abutment is an implant — the implant record is not changed',
    'الزرعة دعامة جسر — لإزالة الزرعة أزل الجسر أولاً': 'The implant is a bridge abutment — to remove the implant, remove the bridge first',
    '🔗 إزالة الجسر': '🔗 Remove the bridge',
    'إجراءات على هذا السن:': 'Actions on this tooth:',
    '🔩 إزالة الزراعة': '🔩 Remove the implant'
  });
})();
/* 23/12/2026: جسر/حافظ مسافة/علاج موقع القلع فوق قلعٍ لم يُنجز */
if (window.SyI18nPatterns) (function () {
  var K = { 'الجسر': 'the bridge', 'حافظ المسافة': 'the space maintainer', 'علاج موقع القلع': 'the extraction-site treatment', 'الزرعة': 'the implant' }, k = '(الجسر|حافظ المسافة|علاج موقع القلع|الزرعة)';
  var who = function (many, t) { return '🦷 ' + (many === 'الأسنان' ? 'Teeth ' + t.replace(/،/g, ',') + ' have' : 'Tooth ' + t + ' has') + ' not been extracted yet — '; };
  var H = '^🦷 قلع (السن|الأسنان) (.+?) لم يُنجز بعد — ';
  window.SyI18nPatterns.push(
    [new RegExp(H + 'أنجزه أولاً، أو أضف ' + k + ' كعلاج «مخطّط»$'), function (m, s, t, x) { return who(s, t) + 'complete the extraction first, or add ' + K[x] + ' as «Planned»'; }],
    [new RegExp(H + 'أنجز القلع أولاً ثم ' + k + '$'), function (m, s, t, x) { return who(s, t) + 'complete the extraction first, then ' + K[x]; }],
    [new RegExp(H + k + ' يُضاف «مخطّط» حتى يُنجز القلع$'), function (m, s, t, x) { return who(s, t) + K[x] + ' is added as «Planned» until the extraction is done'; }]
  );
})();
/* ═══ M295 (23/12/2026) — «💵 رواتب الموظفين» بالتقارير (rpt-staff.js) وحسابُ الراتب بنافذة الموظف؛ ما يرسمه المحرّكُ يحمل data-en ═══ */
Object.assign(window.SyI18nDict, {
  "💵 رواتب الموظفين": "💵 Staff salaries",
  "خصومات الموظفين": "Staff deductions",
  "خصم على": "Deduct from",
  "بداية الراتب": "Salary start",
  "رواتب الموظفين: ما استحقّه كل موظف حتى اليوم، وما دفعته له، والباقي عليك أو المقدّم لك": "Staff salaries: what each employee has earned so far, what you paid, and what you still owe or paid ahead",
  "لا موظف براتب شهري": "No employee has a monthly salary",
  "تعذّر تحميل رواتب الموظفين — تحقّق من الاتصال واضغط «تحديث»": "Could not load staff salaries — check the connection and press “Refresh”",
  "تاريخ الخصم *": "Deduction date *",
  "مبلغ الخصم": "Deduction amount",
  "عدد أيام الخصم *": "Days to deduct *",
  "سبب الخصم *": "Reason *",
  "ملاحظات الخصم": "Deduction notes",
  "حفظ الخصم": "Save deduction",
  "الخصم ينقص مستحقّ الموظف ولا يُسجَّل دفعةً ولا مصروفاً. الغياب يُسجَّل من «الدوام والإجازات» بصفحة الموظفين ويُحسم وحده.": "A deduction lowers what the employee has earned; it is not a payment or an expense. Record absence under “Working hours and leave” on the Staff page — it comes off by itself.",
  "أول يوم يُحسب منه الراتب *": "First day the salary counts from *",
  "حفظ البداية": "Save start date",
  "للموظف الجديد: يوم مباشرته. لموظف قديم حسابه مسدَّد: أول يوم بعد آخر شهر دفعته كاملاً. الدفعات عن فترات قبله لا تدخل بالرصيد.": "New employee: their first working day. Existing employee paid up to date: the day after the last month you paid in full. Payments for earlier periods stay out of the balance.",
  "أدخل تاريخاً صحيحاً.": "Enter a valid date.",
  "تاريخ الخصم لا يكون بعد اليوم.": "The deduction date cannot be after today.",
  "تاريخ الخصم قبل بداية الراتب.": "The deduction date is before the salary start.",
  "عدد الأيام من نصف يوم إلى 31.": "Days must be from half a day to 31.",
  "لا راتب بهذا التاريخ — اختر «مبلغ».": "No salary on this date — choose “Amount”.",
  "أدخل مبلغاً أكبر من صفر.": "Enter an amount above zero.",
  "اكتب سبب الخصم بالملاحظات.": "Write the reason in the notes.",
  "غياب مسجَّل بهذا اليوم": "Absence already recorded on this day",
  "سجّل خصماً إضافياً": "Record an extra deduction",
  "حذف الخصم": "Delete deduction",
  "✅ تم تسجيل الخصم": "✅ Deduction recorded",
  "✅ تم تعديل الخصم": "✅ Deduction updated",
  "تم حذف الخصم": "Deduction deleted",
  "✅ تم حفظ بداية الراتب": "✅ Salary start saved",
  "الفترة السابقة": "Previous period",
  "الفترة التالية": "Next period",
  "✅ صار الدفع أسبوعياً — الرصيد كما هو": "✅ Now paid weekly — the balance is unchanged",
  "✅ صار الدفع شهرياً — الرصيد كما هو": "✅ Now paid monthly — the balance is unchanged",
  "دورة الدفع": "Pay cycle",
  "الراتب يبقى شهرياً، والدورة تحدد كيف تدفعه. غيّرها متى شئت، فالرصيد لا يتغيّر.": "The salary stays monthly; the cycle only says how you pay it. Change it whenever you like — the balance stays the same.",
  "بداية حساب الراتب": "Salary account start",
  "أول يوم يُحسب منه الراتب برصيد الموظف في «التقارير ← رواتب الموظفين».": "The first day the salary counts from in the employee’s balance, under “Reports → Staff salaries”.",
  "يسري الراتب الجديد من": "New salary applies from",
  "ما قبل هذا التاريخ يبقى بالراتب السابق. لتصحيح خطأ إدخال اختر تاريخ بداية الراتب.": "Days before this date stay at the previous salary. To correct a typing mistake, choose the salary start date.",
  "تاريخ بداية حساب الراتب غير صالح": "The salary account start date is not valid",
  "تاريخ سريان الراتب غير صالح": "The date the salary applies from is not valid",
  "⚠️ حُفظ الموظف، لكن تعذّر حفظ حساب الراتب — أعد المحاولة": "⚠️ The employee was saved, but the salary account was not — try again",
  ": لكل موظف براتب شهري رصيده حتى اليوم (عليك أو لك)، وتحته حساب الفترة: الراتب والغياب والخصومات وما دفعته والباقي. السهمان ينقلانك بين الفترات، و«الكشف» يعرضها كلها ويطبع قسيمة لكل فترة.": ": for each employee on a monthly salary, the balance as of today (you owe, or owed to you), and under it the period: salary, absence, deductions, what you paid and what is left. The arrows move between periods, and “Statement” lists them all and prints a payslip for each.",
  ": أسبوعي (من السبت إلى الجمعة) أو شهري، حسب طريقة دفعك لكل موظف. الراتب يبقى شهرياً والرصيد لا يتغيّر، فبدّلها متى شئت.": ": weekly (Saturday to Friday) or monthly, whichever way you pay each employee. The salary stays monthly and the balance does not change, so switch whenever you like.",
  "راتب الموظف يُحسب يوماً بيوم: راتب الشهر على عدد أيامه الفعلية. لذلك تختلف حصة الأسبوع قليلاً بين شهر من 31 يوماً وشهر من 30، ومن بدأ خلال الشهر يُحسب له من يوم بدايته.": "A salary is counted day by day: the month’s salary over its actual days. So a week’s share differs slightly between a 31-day and a 30-day month, and someone who started during the month is counted from the first day."
});
if (window.SyI18nPatterns) window.SyI18nPatterns.push(
  [/^لهذا الموظف غياب أو إجازة غير مدفوعة بتاريخ ([\d\/]+) وخصمُها محسوب وحده\. هل تريد تسجيل خصمٍ إضافي؟$/, 'This employee has an absence or unpaid leave on $1, and it already comes off by itself. Record an extra deduction?'],
  [/^سيُحذف خصم ([\d.,]+) (ل\.س|\$) بتاريخ ([\d\/]+) ويعود إلى مستحقّ الموظف\.$/, function (m, a, c, d) { return 'The deduction of ' + a + ' ' + (c === '$' ? '$' : 'SYP') + ' on ' + d + ' will be deleted and goes back to what the employee has earned.'; }]
);
/* ═══ 24/12/2026 — حصّةُ الطبيب على الأسس الأربعة (doctor-share.js): أساسُ الاقتراح بصفحة الرواتب · الاسترداد · السلفة ═══ */
Object.assign(window.SyI18nDict, {
  "أساس حساب النسبة": "Share worked out on",
  "مبالغ أُعيدت للمرضى": "Money returned to patients",
  "تُحسم من مقبوض آخر جلسات المريض": "Taken off what was collected for the patient's latest sessions",
  "مخبره أو خصوماته أكبر من حصّته — يُحسم من رصيده": "His lab costs or discounts are bigger than his share — taken off his balance",
  "الجلسات المخططة لا تدخل بالمقترح": "Planned sessions are not in the suggestion",
  "جارٍ حساب المقترح…": "Working out the suggestion…",
  "أدخل المبلغ": "Enter the amount",
  "الأسبوع الماضي": "Last week",
  "تاريخ القبض": "Collected on",
  "المقبوض": "Collected",
  "للمخبر": "To the lab",
  "المريض والعلاج": "Patient and treatment",
  "دفعات قديمة بلا تفصيل": "Old payments with no breakdown",
  "لم يُقبض شيء عن جلساته في هذه الفترة": "Nothing was collected for his sessions in this period",
  "⚠️ تعذّر حساب المقترح — له دفعة عن فترة لاحقة، راجع رصيده قبل الدفع": "⚠️ Could not work out the suggestion — he has a payout for a later period, check his balance before paying",
  "⚠️ تعذّر تحميل المبالغ المستردّة — حصص التحصيل لا تحسمها الآن": "⚠️ Could not load the money returned to patients — collection shares leave it out for now",
  "⏳ جارٍ حساب الاقتراح…": "⏳ Working out the suggestion…",
  "⚠️ تعذّر تحميل المقبوض والمخابر — اضغط الأساس مرة ثانية أو أدخل المبلغ يدوياً": "⚠️ Could not load what was collected and the labs — tap the basis again or enter the amount yourself"
});
if (window.SyI18nPatterns) (function () {
  var B = { 'الإنتاج': 'Production', 'الصافي بعد المخبر': 'Net after lab', 'التحصيل': 'Collections', 'التحصيل بعد المخبر': 'Collections after lab' };
  var N = { 'إنتاج × نسبة − ما سُدِّد من الحصّة': 'production × share − what was already paid', '(إنتاج − مخبر) × نسبة − ما سُدِّد من الحصّة': '(production − lab) × share − what was already paid',
            'تحصيل × نسبة − ما سُدِّد من الحصّة': 'collected × share − what was already paid', '(تحصيل − مخبر) × نسبة − ما سُدِّد من الحصّة': '(collected − lab) × share − what was already paid' };
  var cur = function (c) { return c === '$' ? '$' : 'SYP'; };
  var detail = function (t) {
    return t
      .replace(/نسبة الفترة ([\d,.-]+) (\S+) − مدفوع سابقاً ([\d,.]+) \S+/, function (m, a, c, b) { return '\nShare for the period ' + a + ' ' + cur(c) + ' − already paid ' + b + ' ' + cur(c); })
      .replace(/حُسم منه ما دُفع له عن فترة لاحقة: ([\d,.]+) (\S+)/, function (m, a, c) { return '\nTaken off: already paid for a later period ' + a + ' ' + cur(c); })
      .replace(/ضمنها تعويض عن خصومات مرضاه على العيادة: \+ ([\d,.]+) (\S+)/, function (m, a, c) { return '\nIncludes his share made up for discounts on the clinic: + ' + a + ' ' + cur(c); })
      .replace(/نسبة الفترة بعد خصومات مرضاه على الطبيب \(مشترك\/كاملاً\): − ([\d,.]+) (\S+)/, function (m, a, c) { return '\nShare for the period after discounts he bears (shared/in full): − ' + a + ' ' + cur(c); })
      .replace(/النسبة تغيّرت داخل الفترة \((.+?)\) — كل جلسة بنسبة تاريخها/, function (m, r) { return '\nThe share changed within the period (' + r.replace(/←/g, '→') + ') — each session at its own date\'s share'; })
      .replace(/⚠️ يوجد إنتاج بـ(\S+) \(([\d,.]+) \S+\) لم يدخل في هذه الحصّة — سجّل له دفعة مستقلة بعملته/, function (m, c, a) { return '\n⚠️ There is ' + cur(c) + ' work (' + a + ' ' + cur(c) + ') not in this share — record a separate payout in its currency'; })
      .replace(/⚠️ رصيد حصّة غير مسدَّد بـ(\S+) \(([\d,.]+) \S+\) لم يدخل هنا — سجّل له دفعة مستقلة بعملته/, function (m, c, a) { return '\n⚠️ An unpaid ' + cur(c) + ' share (' + a + ' ' + cur(c) + ') is not in here — record a separate payout in its currency'; })
      .replace(/⚠️ تعذّر تحميل خصومات المرضى — الاقتراح لا يشمل ما يتحمّله الطبيب منها، راجعه قبل الحفظ/, '\n⚠️ Patient discounts could not be loaded — the suggestion leaves out what the doctor bears, review it before saving')
      .replace(/\s+\n/g, '\n');
  };
  window.SyI18nPatterns.push(
    [/^💵 المقبوض — (.+)$/, '💵 Collected — $1'],
    [/^جلسة ([\u2066-\u2069\d\/]+)$/, 'Session $1'],
    [/^المقترح على أساس: (الإنتاج|الصافي بعد المخبر|التحصيل بعد المخبر|التحصيل)$/, function (m, b) { return 'Suggestion worked out on: ' + B[b]; }],
    [/^حُسم منه ما دُفع له عن فترة لاحقة: ([\d,.]+) (ل\.س|\$)$/, function (m, a, c) { return 'Taken off: already paid for a later period ' + a + ' ' + cur(c); }],
    [/^مبلغ أُعيد للمريض(?: — (.+))?$/, function (m, n) { return 'Money returned to the patient' + (n ? ' — ' + n : ''); }],
    [/^💡 الاقتراح: ([\d,.]+) (\S+) — اضغط لتطبيقه \((\(?(?:إنتاج|تحصيل)(?: − مخبر\))? × نسبة − ما سُدِّد من الحصّة)\)\s*([\s\S]*)$/, function (m, a, c, n, rest) {
      return '💡 Suggested: ' + a + ' ' + cur(c) + ' — tap to apply it (' + (N[n] || n) + ')' + (rest ? detail(' ' + rest) : ''); }],
    [/^💡 الاقتراح: 0 (\S+) \(لا يوجد إنتاج جديد في الفترة أو تم سداد ما يكفي\)\s*([\s\S]*)$/, function (m, c, rest) {
      return '💡 Suggested: 0 ' + cur(c) + ' (nothing new in the period, or enough was already paid)' + (rest ? detail(' ' + rest) : ''); }]
  );
})();

/* ═══ 24/12/2026 — M296: الروشتة — شكلُ الدواء والكمية والتكرار (pp-clinical.js). الأشكالُ ووحداتها بـdata-en بموضعها ═══ */
Object.assign(window.SyI18nDict, {
  "شكل الدواء": "Form", "— الشكل —": "— Form —", "العيار": "Strength", "العيار:": "Strength:", "الكمية كل مرة": "Amount each time", "وحدة المدة": "Duration unit", "وحدة الكمية": "Amount unit",
  "اسم الدواء *": "Medicine name *", "اسم الدواء": "Medicine name", "تعليمات": "Instructions", "تعليمات (مثال: بعد الأكل)": "Instructions (e.g. after food)",
  "مرة واحدة يومياً": "Once a day", "مرتين يومياً": "Twice a day", "3 مرات يومياً": "3 times a day", "4 مرات يومياً": "4 times a day",
  "كل 6 ساعات": "Every 6 hours", "كل 8 ساعات": "Every 8 hours", "كل 12 ساعة": "Every 12 hours", "قبل النوم": "At bedtime", "عند اللزوم": "When needed", "جرعة واحدة فقط": "One dose only",
  "تكرار آخر…": "Another frequency…", "تكرار آخر": "Another frequency", "اكتب التكرار (مثال: كل 4 ساعات)": "Write the frequency (e.g. every 4 hours)",
  "التكرار مسجّل سابقاً رقماً بلا شرح:": "Frequency was saved before as a bare number:",
  "معلومات ناقصة بالروشتة": "The prescription is missing details", "بلا الكمية لن يعرف المريض كم يأخذ كل مرة.": "Without the amount the patient will not know how much to take each time.", "اكتب شكل الدواء وطريقة استعماله": "Write the form and how to use it", "حفظ كما هي": "Save as it is", "إكمال النقص": "Fill them in",
  "⚠️ اكتب اسم الدواء": "⚠️ Write the medicine name", "⚠️ الكمية كل مرة رقم (مثال: 1 أو 2.5)": "⚠️ The amount each time is a number (e.g. 1 or 2.5)",
  "⚠️ اختر شكل الدواء لتُعرف وحدة الكمية": "⚠️ Choose the form so the unit of the amount is known", "⚠️ المدة رقم صحيح (مثال: 5)": "⚠️ The duration is a whole number (e.g. 5)",
  "الدواء": "Medicine", "الجرعة": "Dose", "التوقيع: ____________________": "Signature: ____________________", "تم حفظ الروشتة ✓": "Prescription saved ✓", "💊 إرسال روشتة": "💊 Send the prescription"
});
if (window.SyI18nPatterns) (function () {
  var M = { 'شكل الدواء': 'form', 'الكمية كل مرة': 'amount each time', 'وحدة العيار': 'strength unit', 'العيار': 'strength', 'الشكل بالتعليمات': 'the form, in the instructions', 'التكرار': 'frequency' };
  var one = 'شكل الدواء|الكمية كل مرة|وحدة العيار|العيار|الشكل بالتعليمات|التكرار';
  window.SyI18nPatterns.push(
    [/^⚠️ أكثر من 4 ملاعق كل مرة — إن قصدت ([\d.]+) مل فاختر «مل»$/, '⚠️ More than 4 teaspoons each time — if you meant $1 ml, choose “ml”'],
    /* سطرُ النقص بنافذة الحفظ: «اسم الدواء: شكل الدواء، التكرار» — اسمُ الدواء كما كُتب */
    [new RegExp('^(.+): ((?:' + one + ')(?:، (?:' + one + '))*)$'), function (m, d, l) { return d + ': ' + l.split('، ').map(function (x) { return M[x]; }).join(', '); }],
    [/^(يوم واحد|يومان|أسبوع واحد|أسبوعان)$/, function (m) { return { 'يوم واحد': '1 day', 'يومان': '2 days', 'أسبوع واحد': '1 week', 'أسبوعان': '2 weeks' }[m]; }],
    [/^(\d+) (أيام|يوماً)$/, '$1 days'], [/^(\d+) (أسابيع|أسبوعاً)$/, '$1 weeks']
  );
})();

/* ═══ 26/12/2026 — سجل النشاطات: اسمُ كل نوع نشاط (SyAudit.LABELS بـsupabase-init.js) وخياراتُ الفلتر ═══ */
Object.assign(window.SyI18nDict, {
  "إضافة مريض": "Add patient",
  "تعديل مريض": "Edit patient",
  "استيراد مرضى": "Import patients",
  "استدعاء للمتابعة": "Recall",
  "رفع ملف": "File upload",
  "حذف ملف": "File deletion",
  "رابط استمارة": "Intake form link",
  "مراجعة استمارة": "Intake form review",
  "رابط البوابة": "Portal link",
  "توقيع موافقة": "Consent signed",
  "إبطال موافقة": "Consent voided",
  "تحليل سيفالومتري": "Cephalometric analysis",
  "ربط عائلة": "Link family",
  "فك ربط عائلة": "Unlink family",
  "إضافة فحص لثة": "Add perio exam",
  "تعديل فحص لثة": "Edit perio exam",
  "حذف فحص لثة": "Delete perio exam",
  "إضافة سجل زرعة": "Add implant record",
  "تعديل سجل زرعة": "Edit implant record",
  "حذف سجل زرعة": "Delete implant record",
  "إزالة زرعة": "Implant removed",
  "إضافة روشتة": "Add prescription",
  "حذف روشتة": "Delete prescription",
  "إضافة تعليمات": "Add instructions",
  "حذف تعليمات": "Delete instructions",
  "إضافة موعد": "Add appointment",
  "تغيير حالة موعد": "Appointment status change",
  "إكمال موعد": "Complete appointment",
  "حضور المريض": "Patient attendance",
  "طلب من البوابة": "Portal request",
  "معالجة طلب بوابة": "Portal request handled",
  "حجز وقت": "Block time",
  "تعديل وقت محجوز": "Edit blocked time",
  "حذف وقت محجوز": "Delete blocked time",
  "تأكيد طلب حجز": "Booking request confirmed",
  "رفض طلب حجز": "Booking request rejected",
  "رسالة للمريض": "Message to patient",
  "إضافة جلسة": "Add session",
  "تعديل سعر جلسة": "Edit session price",
  "إكمال جلسة": "Complete session",
  "حذف جلسة": "Delete session",
  "إضافة خصم أو تسوية": "Add discount or adjustment",
  "حذف خصم أو تسوية": "Delete discount or adjustment",
  "إضافة دفعة": "Add payment",
  "حذف دفعة": "Delete payment",
  "تعديل توزيع دفعة": "Edit payment split",
  "إضافة خطة أقساط": "Add installment plan",
  "تعديل خطة أقساط": "Edit installment plan",
  "إكمال خطة أقساط": "Installment plan completed",
  "إلغاء خطة أقساط": "Installment plan cancelled",
  "إضافة طلب مخبر": "Add lab order",
  "تعديل طلب مخبر": "Edit lab order",
  "حذف طلب مخبر": "Delete lab order",
  "إعادة عمل مخبر": "Lab redo",
  "مرحلة طلب مخبر": "Lab order stage",
  "حالة طلب مخبر": "Lab order status",
  "إضافة مخبر": "Add lab",
  "تعديل مخبر": "Edit lab",
  "حذف مخبر": "Delete lab",
  "إضافة دفعة مخبر": "Add lab payment",
  "حذف دفعة مخبر": "Delete lab payment",
  "إضافة مصروف": "Add expense",
  "تعديل مصروف": "Edit expense",
  "حذف مصروف": "Delete expense",
  "إضافة تصنيف مصاريف": "Add expense category",
  "تعديل تصنيف مصاريف": "Edit expense category",
  "حذف تصنيف مصاريف": "Delete expense category",
  "إضافة دفعة موظف": "Add staff payout",
  "تعديل دفعة موظف": "Edit staff payout",
  "حذف دفعة موظف": "Delete staff payout",
  "تعديل إقفال الصندوق": "Edit drawer closing",
  "إضافة طبيب": "Add doctor",
  "تعديل طبيب": "Edit doctor",
  "حذف طبيب": "Delete doctor",
  "إضافة موظف": "Add employee",
  "تعديل موظف": "Edit employee",
  "حذف موظف": "Delete employee",
  "تفعيل أو إيقاف موظف": "Activate or deactivate employee",
  "تعديل صلاحيات موظف": "Edit employee permissions",
  "دوام موظف": "Employee working hours",
  "إضافة إجازة": "Add leave",
  "حذف إجازة": "Delete leave",
  "بداية راتب موظف": "Employee salary start",
  "تاريخ سريان راتب": "Salary effective date",
  "دورة دفع راتب": "Salary pay cycle",
  "إضافة خصم على موظف": "Add staff deduction",
  "تعديل خصم على موظف": "Edit staff deduction",
  "حذف خصم على موظف": "Delete staff deduction",
  "إضافة غرفة": "Add room",
  "حذف غرفة": "Delete room",
  "إضافة قالب موعد": "Add appointment template",
  "تعديل قالب موعد": "Edit appointment template",
  "حذف قالب موعد": "Delete appointment template",
  "تعديل الإعدادات": "Edit settings",
  "تغيير PIN": "Change PIN",
  "أرشفة السجل": "Log archive",
  "نص موافقة": "Consent text",
  "أجهزة العيادة": "Clinic devices",
  "استرجاع من نسخة احتياطية": "Restore from backup",
  "تجميل الوجه": "Facial aesthetics",
  "هدف الإنتاج": "Production goal",
  "تبديل دور": "Role switch",
  "حذف PIN": "PIN removed",
  "طلب استعادة المالك": "Owner recovery request",
  "استعادة المالك": "Owner recovered",
  "فتح المحاسبة": "Accounting opened",
  "الروشتات والتعليمات": "Prescriptions and instructions",
  "دفعات الموظفين": "Staff payouts",
  "الدخول والخروج": "Sign-in and sign-out",
  "فتح التقارير المالية": "Financial reports opened"
});

/* ═══ 26/12/2026 — سجل النشاطات (الإصدار 2): العلاجات والمخزون ═══ */
Object.assign(window.SyI18nDict, {
  "إضافة علاج": "Add treatment",
  "تعديل علاج": "Edit treatment",
  "حذف علاج": "Delete treatment",
  "تفعيل أو تعطيل علاج": "Enable or disable treatment",
  "مفضلة العلاجات": "Favorite treatments",
  "مواد العلاج": "Treatment materials",
  "استعادة علاجات جاهزة": "Restore ready treatments",
  "إضافة صنف": "Add stock item",
  "تعديل صنف": "Edit stock item",
  "حذف صنف": "Delete stock item",
  "صرف مواد": "Materials used",
  "إنهاء دفعة صنف": "Batch finished",
  "إنشاء طلبية": "Create order",
  "استلام طلبية": "Receive order",
  "إغلاق طلبية": "Close order",
  "تسجيل استلام مصروفاً": "Receipt recorded as expense",
  "إضافة مورد": "Add supplier",
  "تعديل مورد": "Edit supplier",
  "حذف مورد": "Delete supplier",
  "طلب التقاط من الجهاز": "Device capture request",
  "تسجيل على المخطط": "Chart entry",
  "إزالة عن المخطط": "Removed from chart",
  "فحص أولي": "Initial exam",
  "مراقبة سن": "Tooth watch",
  "ضمّات جهاز متحرك": "Denture clasps",
  "تسجيل درد": "Edentulism record",
  "نوع الأسنان بالمخطط": "Chart dentition",
  "إضافة قالب": "Add template",
  "حذف قالب": "Delete template",
  /* M300: رسالةُ المريض للعيادة من بوابته */
  "📲 قالب رسالة المريض للعيادة عن موعده": "📲 Patient's message to the clinic about an appointment",
  "💡 يرسلها المريض إليك من بوابته بزر «واتساب العيادة» أو «طلب تعديل الموعد»، فاكتبها بلسانه. {date} و{time} موعده هو.": "💡 The patient sends it to you from the portal with the «Clinic WhatsApp» or «Ask to change the appointment» button, so write it in the patient's voice. {date} and {time} are the patient's own appointment.",
  "رسالة المريض للعيادة عن موعده...": "The patient's message to the clinic about an appointment...",
  "رسالة المريض للعيادة": "Patient's message to the clinic",
  "⚠️ لا مكان لهذا الرمز — النص وصل إلى الحد الأقصى، اختصره ثم أضف الرمز": "⚠️ No room for this placeholder — the text is at its maximum length. Shorten it, then add the placeholder.",
  /* M307: قالبا الغياب عن الموعد والموعد الأبكر */
  "⚠️ قالب رسالة الغياب عن الموعد": "⚠️ Missed appointment message template",
  "💡 تُرسل من «متابعة المرضى» ← «غابوا»، ومن زر واتساب ببطاقة المريض. {appt_outcome} تُكتب تلقائياً: «لم تحضروا إلى موعدكم» لمن غاب، و«أُلغي موعدكم» لمن أُلغي موعده. الجملة التي فيها {clinic_phone} أو {booking_link} تُحذف إن لم يكن الرقم محفوظاً أو كان الحجز الإلكتروني مطفأ، وإن غاب الاثنان تدعو الرسالة المريض إلى الرد عليها.": "💡 Sent from «Patient follow-up» → the missed list, and from the WhatsApp button on the patient card. {appt_outcome} is written automatically: one wording for a patient who didn't come, another for a cancelled appointment. The sentence with {clinic_phone} or {booking_link} is left out when the number isn't saved or online booking is off; without both, the message asks the patient to reply.",
  "رسالة المريض الذي غاب عن موعده...": "Message to a patient who missed the appointment...",
  "الغياب عن الموعد": "Missed appointment",
  "⚡ قالب رسالة الموعد الأبكر": "⚡ Earlier slot message template",
  "💡 تُرسل من «قائمة الانتظار» بصفحة المواعيد. {date} و{time} موعد المريض الحالي، ويُحذف سطرهما إن كان موعده بلا تاريخ بعد.": "💡 Sent from the waitlist on the appointments page. {date} and {time} are the patient's current appointment; their line is left out when it has no date yet.",
  "رسالة عرض موعد أبكر على المريض...": "Message offering the patient an earlier slot...",
  "الموعد الأبكر": "Earlier slot",
  /* M299: رسالةُ جاهزية عمل المخبر (lab-ready.js) */
  "📦 قالب رسالة جاهزية عمل المخبر": "📦 Lab work ready message template",
  "💡 تُرسل من طلب المخبر بعد استلامه. {lab_work} اسم العمل · {lab_step} للتركيب أو للتجربة. سطر {portal_link} يظهر لمن ليس له موعد قادم، وسطر {date} و{time} لمن له موعد.": "💡 Sent from the lab order once the work is received. {lab_work} the work name · {lab_step} for fitting or for try-in. The {portal_link} line shows for patients with no upcoming appointment, and the {date} and {time} line for patients who have one.",
  "رسالة إبلاغ المريض أن عمله جاهز...": "Message telling the patient their work is ready...",
  "جاهزية المخبر": "Lab work ready",
  "عمل المخبر جاهز": "Lab work ready",
  "أبلغ المريض": "Tell the patient",
  "رسالة واتساب للمريض أن عمله جاهز": "WhatsApp message to the patient that their work is ready",
  "أُبلغ المريض": "Patient notified",
  "إبلاغ المريض أن عمله جاهز": "Tell the patient their work is ready",
  "العمل وصل من المخبر": "The work arrived from the lab",
  "هل تريد إبلاغ المريض عبر واتساب أن عمله جاهز؟": "Tell the patient on WhatsApp that their work is ready?",
  "تجهيز الرسالة": "Prepare the message",
  "للمريض موعد قادم، فالرسالة تذكّره به بدل رابط الحجز.": "The patient has an upcoming appointment, so the message mentions it instead of the booking link.",
  "الرابط يفتح بوابة المريض وفيها زر حجز موعد، ويصلك طلبه لتؤكّده.": "The link opens the patient portal with a book-appointment button; the request reaches you to confirm.",
  "الحجز الإلكتروني مطفأ عندك، فالمريض يطلب الموعد من بوابته عبر واتساب.": "Your online booking is off, so the patient asks for the appointment from their portal through WhatsApp.",
  "بوابة المريض غير متاحة بخطتك — الرسالة بلا رابط حجز.": "The patient portal isn't included in your plan — the message has no booking link.",
  "قسم المواعيد مطفأ ببوابة المريض، فالرسالة بلا رابط حجز — فعّله من الإعدادات.": "The appointments section is off in the patient portal, so the message has no booking link — turn it on in Settings.",
  "تعذّر تجهيز رابط البوابة — الرسالة بلا رابط حجز.": "Couldn't prepare the portal link — the message has no booking link.",
  "حسابك غير نشط — لا يمكن إرسال الرسائل": "Your account is inactive — messages can't be sent",
  "تعذّرت قراءة بيانات المريض — حاول مجدداً": "Couldn't read the patient's details — try again",
  "تعذّر تجهيز الرسالة — حاول مجدداً": "Couldn't prepare the message — try again",
  "رقم المريض غير موجود أو غير صالح — صحّحه من بطاقته، أو انسخ النص وأرسله بنفسك.": "The patient's number is missing or not valid — correct it on their card, or copy the text and send it yourself.",
  "الحجز الإلكتروني مطفأ ولا رقم للعيادة بالإعدادات، فلا طريقة للحجز من البوابة — الرسالة بلا رابط.": "Online booking is off and the clinic has no phone number in Settings, so the portal offers no way to book — the message has no link.",
  "رابط بوابة المريض ينتهي خلال أقل من 3 أيام — جدّده من بطاقته.": "The patient's portal link expires in less than 3 days — renew it on their card.",
  "للمريض موعد اليوم لم يُنهَ بعد — زر حجز موعد يظهر في بوابته بعد إنهائه.": "The patient has an appointment today that isn't finished yet — the book-appointment button shows in their portal once you finish it.",
  "فُتح واتساب، لكن لم يُسجَّل تبليغ المريض على الطلب": "WhatsApp opened, but the order wasn't marked as notified"
});
/* ═══ 01/01/2027 — «هل أرسلت الرسالة؟» (wa-sent.js) · حذفُ رسالةٍ من المراسلات ═══ */
Object.assign(window.SyI18nDict, {
  "هل أرسلت الرسالة؟": "Did you send the message?",
  "تُسجَّل في المراسلات فقط إذا أُرسلت.": "It's added to the message log only if it was sent.",
  "نعم، أُرسلت": "Yes, it was sent",
  "سُجّلت الرسالة": "Message logged",
  "سُجّل التذكير": "Reminder logged",
  "لم تُسجَّل الرسالة": "The message wasn't logged",
  "تعذّر تسجيل الرسالة — سيُعاد السؤال عند فتح بطاقة المريض": "Couldn't log the message — you'll be asked again when you open the patient's card",
  "سُجّلت الرسالة، لكن لم يُسجَّل تبليغ المريض على الطلب": "Message logged, but the order wasn't marked as notified",
  "لا مراسلات بعد — كل ما ترسله لهذا المريض عبر واتساب وتؤكّد إرساله يُسجَّل هنا بتاريخه ونصّه.": "No messages yet — everything you send this patient on WhatsApp and confirm as sent is logged here with its date and text.",
  "أكّدتَ إرسالها من واتساب. التسليم والقراءة خارج علم النظام.": "You confirmed sending it from WhatsApp. Delivery and reading aren't known to the system.",
  "حذف الرسالة": "Delete message",
  "تُحذف من سجلّ المراسلات فقط. إن كانت أُرسلت فعلاً تبقى عند المريض في واتساب.": "It's removed from the message log only. If it was actually sent, it stays with the patient on WhatsApp.",
  "تم حذف الرسالة": "Message deleted",
  "تعذّر حذف الرسالة — حاول مجدداً": "Couldn't delete the message — try again",
  "حذف رسالة من المراسلات": "Message removed from the log",
  "نسخ رابط للمريض": "Patient link copied",
  /* أنواعُ المراسلات (PP_MSG_KINDS) — شرائحُ التبويب وعناوينُ بطاقاته */
  "روشتة": "Prescription",
  "خطة العلاج": "Treatment plan",
  "تذكير بقسط": "Installment reminder",
  "استدعاء مراجعة": "Check-up recall",
  "تهنئة": "Greeting",
  "طلب تقييم": "Review request",
  "إحالة": "Referral",
  "رسالة حرة": "Free message",
  "رسالة": "Message",
  "تذكير بموعد": "Appointment reminder"
});
if (window.SyI18nPatterns) window.SyI18nPatterns.push([/^إلى: (.+)$/, 'To: $1']);
