/* ═════════════════════════════════════════════════════════════════════════════════════════
   SyDent — ceph.js (M251 · ج1): مساحةُ تحليل السيفالومتريك — SyCeph
   ─────────────────────────────────────────────────────────────────────────────────────────
   تُفتح من عارض الأشعة (زرّ «📐 تحليل» على صورةٍ نوعُها سيفالومترية) فوقه، وتعود إليه عند الإغلاق.
   • الصورةُ كما يعرضها العارض (SyXrayViewer.srcFor: الرابط، أو DICOM مفكوكاً) والإحداثياتُ بكسلاتُها الأصلية.
   • النقاط: قائمةٌ جانبية بالترتيب؛ نقرةٌ على الصورة تضع النقطةَ الحالية وتنتقل إلى التالية، وأي نقطةٍ موضوعة
     تُسحب لتصحيحها مع عدسةٍ مكبّرة. التحاليلُ المختارة تحدّد النقاطَ اللازمة.
   • المعايرةُ هي معايرةُ الصورة نفسها (patient_documents.calib_mm_per_px) — يدوية، وإلا من ملف DICOM.
   • الحفظُ تلقائي مؤجَّل (صفٌّ واحد لكل صورة · ceph_analyses)، وفشلُه يُعلَن ويُعاد عند عودة الاتصال، والإغلاقُ
     يُفرغ المعلّق أولاً. الاعتمادُ للنقاط كما هي: تحريكُ نقطةٍ يعيده مسودة (القاعدةُ تفرض ذلك).
   • القراءة فقط (اشتراكٌ منتهٍ · عرضٌ تاريخي · حسابٌ غير نشط · صورةٌ بمقاسٍ آخر · قاعدةٌ قبل الهجرة): عرضٌ بلا كتابة.
   • النصوصُ بـtextContent وحده — صفرُ innerHTML لنصّ.
   ═════════════════════════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  if (window.SyCeph) return;
  var K = window.SyCephCore;
  if (!K) return;
  var SVGNS = 'http://www.w3.org/2000/svg';
  var MIN_S = 0.02, MAX_S = 40, HIT_PX = 16, LOUPE_Z = 3;
  var DBL_MS = 450, DBL_PX = 12;   // نقرةٌ ثانية بالموضع نفسه خلال هذه المدة نقرةٌ مزدوجة لا نقطةٌ جديدة

  function num(v) { return typeof v === 'number' && isFinite(v); }
  function clampN(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
  function el(tag, cls, txt) { var e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; }
  function btn(cls, label, title, fn) {
    var b = el('button', 'cph-b ' + (cls || ''), label); b.type = 'button';
    if (title) { b.title = title; b.setAttribute('aria-label', title); }
    b.addEventListener('click', fn); return b;
  }
  function zoomAt(v, f, cx, cy) {
    var s2 = clampN(v.s * f, MIN_S, MAX_S), k = s2 / v.s;
    return { s: s2, tx: cx - (cx - v.tx) * k, ty: cy - (cy - v.ty) * k };
  }
  function fitView(iw, ih, vw, vh) {
    if (!(iw > 0 && ih > 0 && vw > 0 && vh > 0)) return { s: 1, tx: 0, ty: 0 };
    var s = Math.min(vw / iw, vh / ih) * 0.94;
    return { s: s, tx: (vw - iw * s) / 2, ty: (vh - ih * s) / 2 };
  }
  function uid() { return (typeof currentUser !== 'undefined' && currentUser && currentUser.id) || null; }
  function toast(m, bad) { if (typeof window.showToast === 'function') window.showToast(m, !!bad); }

  /* ── الحالة ── */
  var C = {
    open: false, doc: null, row: null, P: {}, sel: K.ANALYSIS_KEYS.slice(), cur: null, iw: 0, ih: 0, v: { s: 1, tx: 0, ty: 0 },
    loaded: false, missing: false, loadErr: false, sizeBad: false, ro: false, opts: null, loadSeq: 0, blobUrl: null, src: '',
    dicomCalib: null, tool: 'pts', bright: 100, contrast: 100, invert: false,
    dirty: false, saving: null, saveTimer: null, failed: '', undo: [], cases: [],
    ptrs: {}, drag: null, pinch: null, temp: null, tab: 'pts', view: 'steiner', caseId: null, caseSet: false, stage: null,
    ai: {}, aiBusy: '', aiSeq: 0, srcInvert: false, lastPlace: null   // م2: اقتراحاتُ النموذج (لا تُحفظ ولا تدخل حساباً حتى تُثبَّت)
  };
  var E = {};

  function build() {
    if (E.root) return;
    var root = el('div', 'cph'); root.id = 'cephWorkspace'; root.setAttribute('role', 'dialog'); root.setAttribute('aria-modal', 'true'); root.hidden = true;
    var top = el('div', 'cph-top');
    E.close = btn('cph-x', '✕', 'إغلاق (Esc)', function () { close(); });
    var title = el('div', 'cph-title');
    E.name = el('div', 'cph-name', 'تحليل السيفالومتريك');
    E.meta = el('div', 'cph-meta');
    title.appendChild(E.name); title.appendChild(E.meta);
    E.state = el('span', 'cph-state');
    E.approve = btn('cph-ok', '✅ اعتماد', 'اعتماد التحليل بنقاطه الحالية', approve);
    E.unapprove = btn('', '↩ إعادة إلى مسودة', 'إلغاء الاعتماد', unapprove);
    E.del = btn('cph-del', '🗑', 'حذف التحليل', removeAnalysis);
    E.print = btn('', '🖨', 'طباعة تقرير التحليل', printReport);
    [E.close, title, E.state, E.approve, E.unapprove, E.print, E.del].forEach(function (x) { top.appendChild(x); });

    var body = el('div', 'cph-body');
    /* اللوحة الجانبية */
    var side = el('div', 'cph-side');
    var tabs = el('div', 'cph-tabs');
    E.tabPts = btn('cph-tab', 'النقاط', '', function () { setTab('pts'); });
    E.tabMeas = btn('cph-tab', 'القياسات', '', function () { setTab('meas'); });
    tabs.appendChild(E.tabPts); tabs.appendChild(E.tabMeas);
    var an = el('div', 'cph-an');
    an.appendChild(el('div', 'cph-lab', 'التحاليل'));
    E.an = {};
    K.ANALYSIS_KEYS.forEach(function (k) {
      var b = btn('cph-chip', K.ANALYSES[k].n, '', function () { toggleAnalysis(k); });
      b.setAttribute('data-an', k); E.an[k] = b; an.appendChild(b);
    });
    var cal = el('div', 'cph-cal');
    E.calTxt = el('span', 'cph-cal-t');
    E.calVal = el('span', 'cph-cal-v');
    E.calBtn = btn('cph-tool', '📏 معايرة', 'معايرة: اسحب خطاً على مسطرة حامل الأنف بين علامتين تعرف المسافة بينهما، ثم أدخل هذه المسافة بالمليمتر', function () { setTool(C.tool === 'calib' ? 'pts' : 'calib'); });
    cal.appendChild(E.calTxt); cal.appendChild(E.calVal); cal.appendChild(E.calBtn);
    var prog = el('div', 'cph-prog');
    prog.appendChild(el('span', 'cph-lab', 'النقاط'));
    E.prog = el('span', 'cph-prog-n');
    prog.appendChild(E.prog);
    E.list = el('div', 'cph-pts');
    E.note = el('div', 'cph-note');
    E.ptsWrap = el('div', 'cph-wrap');
    /* م2: «✨ اقتراح النقاط» — بنفسجيٌّ لأنه ذكاءٌ اصطناعي، ويظهر فقط والمساعدُ مفعّل */
    E.ai = el('div', 'cph-ai');
    E.aiBtn = btn('cph-ai-b', '✨ اقتراح النقاط', 'يقترح النموذج مواضع النقاط على الصورة — يعمل على جهازك، والصورة لا تغادره', suggestPoints);
    E.aiInfo = el('span', 'cph-ai-t');
    E.aiAll = btn('cph-ai-ok', '✓ تثبيت الكل', 'تثبيت كل النقاط المقترحة كما هي', function () { acceptAi(null); });
    E.aiDrop = btn('cph-ai-x', '✕ تجاهل', 'تجاهل الاقتراحات', function () { dropAi(); });
    E.aiNote = el('div', 'cph-ai-n', 'اقتراحٌ آلي — راجع كل نقطة واسحبها لتصحيحها قبل التثبيت. لا يدخل أي قياسٍ قبل تثبيته.');
    E.aiCredit = el('div', 'cph-ai-c', 'النموذج مدرَّب على بيانات ISBI 2015 المفتوحة · Wang وآخرون · CC BY 4.0');   // نسبةُ البيانات (شرطُ الترخيص)
    [E.aiBtn, E.aiInfo, E.aiAll, E.aiDrop, E.aiNote, E.aiCredit].forEach(function (x) { E.ai.appendChild(x); });
    [an, E.ai, prog, E.list].forEach(function (x) { E.ptsWrap.appendChild(x); });
    /* ج2: القياسات — تحليلٌ واحد معروض وخطوطُه فوق الصورة */
    E.measWrap = el('div', 'cph-wrap'); E.measWrap.hidden = true;
    E.views = el('div', 'cph-an');
    E.sum = el('div', 'cph-sum');
    E.meas = el('div', 'cph-meas');
    E.measNote = el('div', 'cph-foot', 'القيم الطبيعية للبالغين: المتوسط ± الانحراف المعياري أو المدى الطبيعي. القياسات بالمليمتر تتبع المعايرة.');
    [E.views, E.sum, E.meas, E.measNote].forEach(function (x) { E.measWrap.appendChild(x); });
    /* ج3: ملفُّ التقويم والمرحلة */
    var link = el('div', 'cph-link');
    var l1 = el('label', 'cph-lk'); l1.appendChild(el('span', 'cph-lab', 'ملف التقويم'));
    E.caseSel = el('select', 'cph-sel'); E.caseSel.addEventListener('change', function () { setLink('case', E.caseSel.value || null); });
    l1.appendChild(E.caseSel);
    var l2 = el('label', 'cph-lk'), l2t = el('span', 'cph-lab', 'المرحلة'); l2t.setAttribute('data-en', 'Stage'); l2.appendChild(l2t);   // كلمةٌ ملتبسة: ترجمتُها بها لا بالقاموس المشترك
    E.stageSel = el('select', 'cph-sel'); E.stageSel.addEventListener('change', function () { setLink('stage', E.stageSel.value || null); });
    l2.appendChild(E.stageSel);
    link.appendChild(l1); link.appendChild(l2);
    [link, tabs, cal, E.ptsWrap, E.measWrap, E.note].forEach(function (x) { side.appendChild(x); });

    /* المسرح */
    var main = el('div', 'cph-main');
    E.hint = el('div', 'cph-hint');
    E.hintAct = el('span', 'cph-hint-a');
    E.hintCode = el('b', 'cph-hint-k');
    E.hintName = el('b', 'cph-hint-n');
    E.hintDef = el('span', 'cph-hint-d');
    E.hintRm = btn('cph-rm', '✕ إزالة النقطة', 'إزالة موضع هذه النقطة', removeCurrent);
    E.hintOk = btn('cph-ai-ok', '✓ تثبيت', 'تثبيت النقطة المقترحة في موضعها', function () { if (C.cur) acceptAi([C.cur]); });
    E.hintBody = el('div', 'cph-hint-b');
    [E.hintAct, E.hintCode, E.hintName, E.hintDef, E.hintOk, E.hintRm].forEach(function (x) { E.hintBody.appendChild(x); });
    E.guide = buildGuide();
    E.hint.appendChild(E.hintBody); E.hint.appendChild(E.guide);
    E.stage = el('div', 'cph-stage'); E.stage.tabIndex = -1;
    E.world = el('div', 'cph-world');
    E.img = el('img', 'cph-img'); E.img.alt = ''; E.img.draggable = false;
    E.svg = document.createElementNS(SVGNS, 'svg'); E.svg.setAttribute('class', 'cph-svg');
    E.world.appendChild(E.img); E.world.appendChild(E.svg); E.stage.appendChild(E.world);
    E.loupe = el('div', 'cph-loupe'); E.loupe.hidden = true; E.loupe.setAttribute('aria-hidden', 'true');
    E.stage.appendChild(E.loupe);
    E.msg = el('div', 'cph-msg'); E.stage.appendChild(E.msg);
    E.retry = btn('cph-retry', '↻ إعادة المحاولة', 'إعادة المحاولة', function () { load(); });
    E.retry.hidden = true; E.stage.appendChild(E.retry);
    main.appendChild(E.hint); main.appendChild(E.stage);
    body.appendChild(side); body.appendChild(main);

    /* الشريط السفلي */
    var bar = el('div', 'cph-bar');
    var g1 = el('div', 'cph-grp');
    E.undoBtn = btn('', '↶', 'تراجع عن آخر خطوة', undo); g1.appendChild(E.undoBtn);
    var adj = el('div', 'cph-grp');
    E.bright = range('☀', 'السطوع', function (v) { C.bright = v; applyFilter(); });
    E.contrast = range('◐', 'التباين', function (v) { C.contrast = v; applyFilter(); });
    adj.appendChild(E.bright.wrap); adj.appendChild(E.contrast.wrap);
    E.inv = btn('', '⇄', 'عكس الألوان', function () { C.invert = !C.invert; applyFilter(); }); adj.appendChild(E.inv);
    adj.appendChild(btn('', '⟲', 'إعادة الضبط', function () { C.bright = 100; C.contrast = 100; C.invert = false; applyFilter(); fit(); }));
    var zm = el('div', 'cph-grp');
    zm.appendChild(btn('', '−', 'تصغير', function () { zoomCenter(1 / 1.25); }));
    zm.appendChild(btn('', '⤢', 'ملاءمة الشاشة', fit));
    zm.appendChild(btn('', '+', 'تكبير', function () { zoomCenter(1.25); }));
    [g1, adj, zm].forEach(function (g) { bar.appendChild(g); });
    E.status = el('div', 'cph-status');
    root.appendChild(top); root.appendChild(body); root.appendChild(bar); root.appendChild(E.status);
    document.body.appendChild(root);
    E.root = root;

    E.stage.addEventListener('pointerdown', onDown);
    E.stage.addEventListener('pointermove', onMove);
    E.stage.addEventListener('pointerup', onUp);
    E.stage.addEventListener('pointercancel', onUp);
    E.stage.addEventListener('wheel', onWheel, { passive: false });
    E.img.addEventListener('load', onImgLoad);
    E.img.addEventListener('error', function () { if (C.open && C.src) { showMsg('تعذّر تحميل الصورة — تحقّق من الاتصال'); E.retry.hidden = false; } });
    document.addEventListener('keydown', onKey);
    window.addEventListener('resize', function () { if (C.open && C.iw) applyView(); });
    window.addEventListener('online', function () { if (C.open && C.dirty) scheduleSave(0); });
  }
  function range(icon, title, fn) {
    var wrap = el('label', 'cph-rng'); wrap.title = title;
    var r = el('input'); r.type = 'range'; r.min = '40'; r.max = '220'; r.step = '5'; r.value = '100'; r.setAttribute('aria-label', title);
    r.addEventListener('input', function () { fn(Number(r.value)); });
    wrap.appendChild(el('span', '', icon)); wrap.appendChild(r); return { wrap: wrap, input: r };
  }

  /* ── الكتابة مقفلة؟ (مرآةُ orthLocked) — تُعلن السبب ── */
  function locked() {
    if (C.ro) return true;
    if (window.SyDentSub && window.SyDentSub.blockReadOnly && window.SyDentSub.blockReadOnly()) return true;
    if (window.__historyMode) { toast('🕰️ عرض تاريخي للقراءة فقط — أنهِ العرض للتعديل'); return true; }
    if (window.SyDentLock && window.SyDentLock.isDoctorAccountInactive && window.SyDentLock.isDoctorAccountInactive()) { toast('🔒 حسابك غير نشط — لا يمكن تعديل التحليل'); return true; }
    return false;
  }
  function readOnlyNow() {
    return !!((window.SyDentSub && window.SyDentSub.isReadOnly && window.SyDentSub.isReadOnly()) || window.__historyMode
      || (window.SyDentLock && window.SyDentLock.isDoctorAccountInactive && window.SyDentLock.isDoctorAccountInactive()));
  }
  async function actor() {
    try {
      var emp = (window.SyDentLock && window.SyDentLock.getCurrentEmployee) ? await window.SyDentLock.getCurrentEmployee() : null;
      return emp && emp.name ? String(emp.name).slice(0, 80) : null;
    } catch (e) { return null; }
  }

  /* ── فتح · تحميل · إغلاق ── */
  // opts: { doc: صفُّ الصورة (سيفالومترية) · urlFor: async(row)→رابط · onDocSaved(row) · onClose() }
  function open(opts) {
    if (!opts || !opts.doc || opts.doc.xray_type !== 'cephalometric') return false;
    build();
    C.opts = opts; C.doc = Object.assign({}, opts.doc); C.open = true;   // نسخةٌ — ما يُحفظ يعود إلى صاحبها عبر onDocSaved وحده
    E.root.hidden = false; document.documentElement.classList.add('cph-open');
    load();
    return true;
  }
  async function load() {
    var seq = ++C.loadSeq, d = C.doc;
    C.row = null; C.P = {}; C.sel = K.ANALYSIS_KEYS.slice(); C.cur = null; C.iw = 0; C.ih = 0; C.undo = []; C.logged = false;
    C.loaded = false; C.missing = false; C.loadErr = false; C.sizeBad = false; C.dirty = false; C.failed = ''; C.temp = null; C.cases = []; C.caseId = null; C.caseSet = false; C.stage = null;
    C.ai = {}; C.aiBusy = ''; C.aiSeq++; C.srcInvert = false;
    C.ro = readOnlyNow(); C.tool = 'pts';
    E.name.textContent = 'تحليل السيفالومتريك';
    E.meta.textContent = [d.file_name || '', d.taken_at && window.SyDT ? window.SyDT.numDate(d.taken_at) : ''].filter(Boolean).join(' · ');
    E.svg.innerHTML = ''; E.img.removeAttribute('src'); C.src = ''; revokeBlob(); C.dicomCalib = null;
    E.retry.hidden = true; showMsg('جارٍ التحميل…'); status('');
    paint();
    var pid = d.patient_id;
    var rowP = window.sb.from('ceph_analyses').select('*').eq('document_id', d.id).maybeSingle()
      .then(function (r) { return r; }, function (e) { return { error: e || { message: 'network' } }; });
    var caseP = window.sb.from('ortho_cases').select('id,status,started_on,created_at').eq('patient_id', pid).order('created_at', { ascending: false })
      .then(function (r) { return r; }, function () { return { data: [] }; });
    var url = null;
    try { url = C.opts.urlFor ? await C.opts.urlFor(d) : null; } catch (e) { url = null; }
    if (seq !== C.loadSeq || !C.open) return;
    var res = await rowP, cs = await caseP;
    if (seq !== C.loadSeq || !C.open) return;
    C.cases = (cs && !cs.error && Array.isArray(cs.data)) ? cs.data : [];
    if (res && res.error) {
      if (K.isMissingTable(res.error)) { C.missing = true; C.loaded = true; C.ro = true; }
      else { C.loadErr = true; }
    } else {
      C.loaded = true;
      if (res && res.data) setRow(res.data);
      else { C.caseId = openCaseId(); }   // تحليلٌ جديد: يُربط بالملف المفتوح إن وُجد (قابلٌ للتغيير)
    }
    if (!url) { showMsg('تعذّر فتح الصورة — تحقّق من الاتصال'); E.retry.hidden = false; paint(); return; }
    var view = window.SyXrayViewer && window.SyXrayViewer.srcFor ? window.SyXrayViewer.srcFor : null;
    var r = view ? await view(d, url) : { src: url };
    if (seq !== C.loadSeq || !C.open) { if (r && r.blob) URL.revokeObjectURL(r.src); return; }
    if (r.error) { showMsg(r.error); E.retry.hidden = false; paint(); return; }
    if (r.blob) C.blobUrl = r.src;
    C.dicomCalib = r.calib || null;
    if (r.invert) { C.invert = true; C.srcInvert = true; }
    C.src = r.src; E.img.src = r.src;
    if (C.loadErr) { status('⚠️ تعذّرت قراءة التحليل — العرض للقراءة فقط حتى إعادة المحاولة', true); E.retry.hidden = false; }
    paint();
  }
  function setRow(row) {
    C.row = row;
    C.P = K.sanitizePoints(row.points);
    C.sel = K.cleanAnalyses(row.analyses);
    C.caseId = row.case_id || null; C.caseSet = true; C.stage = row.stage || null;
  }
  function revokeBlob() { if (C.blobUrl) { try { URL.revokeObjectURL(C.blobUrl); } catch (e) {} C.blobUrl = null; } }
  function onImgLoad() {
    if (!C.open) return;
    C.iw = E.img.naturalWidth; C.ih = E.img.naturalHeight;
    E.img.style.width = C.iw + 'px'; E.img.style.height = C.ih + 'px';
    E.svg.setAttribute('width', C.iw); E.svg.setAttribute('height', C.ih); E.svg.setAttribute('viewBox', '0 0 ' + C.iw + ' ' + C.ih);
    if (C.row && !K.sizeMatches(C.row, C.iw, C.ih)) {
      C.sizeBad = true;
      status('⚠️ وُضعت النقاط على صورةٍ بمقاسٍ آخر — للعرض فقط؛ احذف التحليل وأعد رسمه', true);
    }
    if (!C.cur) C.cur = K.nextPoint(C.sel, C.P);
    showMsg(''); fit(); applyFilter(); paint();
  }
  // يُفرغ الحفظ المعلّق؛ إن بقي فشلٌ يسأل قبل المغادرة. true ⇒ يجوز المغادرة.
  async function settle() {
    if (C.saveTimer) { clearTimeout(C.saveTimer); C.saveTimer = null; }
    if (C.dirty && C.saving) { try { await C.saving; } catch (e) {} }
    if (C.dirty) await save();
    if (C.dirty) {
      return await window.SyDialog.confirm({ title: 'لم تُحفظ النقاط', message: 'تعذّر حفظ آخر تعديلات التحليل.\nالمغادرة تتجاهلها.', confirmText: 'مغادرة بلا حفظ', danger: true });
    }
    return true;
  }
  async function close(force) {
    if (!C.open) return;
    if (!force && !(await settle())) return;
    C.open = false; C.loadSeq++;
    if (C.saveTimer) { clearTimeout(C.saveTimer); C.saveTimer = null; }
    C.dirty = false;
    E.root.hidden = true; document.documentElement.classList.remove('cph-open');
    E.img.removeAttribute('src'); C.src = ''; E.svg.innerHTML = ''; revokeBlob(); E.loupe.hidden = true;
    C.ai = {}; C.aiBusy = ''; C.aiSeq++;
    var cb = C.opts && C.opts.onClose; C.opts = null; C.doc = null; C.row = null; C.P = {};
    if (cb) { try { cb(); } catch (e) {} }
  }
  // قائمةُ الصور أُعيد تحميلها (رفعٌ · حذفٌ · تحديثٌ لحظي): صورتُنا حُذفت ⇒ تُغلق؛ وإلا يُحدَّث صفُّها (المعايرة).
  function sync(rows) {
    if (!C.open || !C.doc) return;
    var cur = (rows || []).find(function (r) { return r.id === C.doc.id; });
    if (!cur) { C.dirty = false; close(true); toast('حُذفت هذه الصورة', true); return; }
    C.doc = cur; paint();
  }

  /* ── العرض ── */
  function applyView() {
    E.world.style.transform = 'translate(' + C.v.tx + 'px,' + C.v.ty + 'px) scale(' + C.v.s + ')';
    render();
  }
  function fit() { if (!C.iw) return; var r = E.stage.getBoundingClientRect(); C.v = fitView(C.iw, C.ih, r.width, r.height); applyView(); }
  function zoomCenter(f) { var r = E.stage.getBoundingClientRect(); C.v = zoomAt(C.v, f, r.width / 2, r.height / 2); applyView(); }
  function filterCss() { return 'brightness(' + C.bright + '%) contrast(' + C.contrast + '%)' + (C.invert ? ' invert(1)' : ''); }
  function applyFilter() {
    E.img.style.filter = filterCss(); E.loupe.style.filter = filterCss();
    E.bright.input.value = String(C.bright); E.contrast.input.value = String(C.contrast);
    E.inv.classList.toggle('on', C.invert);
  }
  function showMsg(t) { E.msg.textContent = t; E.msg.hidden = !t; }
  function status(t, bad) { E.status.textContent = t || ''; E.status.classList.toggle('bad', !!bad); E.status.hidden = !t; }
  function calibNow() {
    var c = Number(C.doc && C.doc.calib_mm_per_px), r = null;
    if (num(c) && c > 0) r = { v: c, src: 'manual' };
    else if (num(C.dicomCalib) && C.dicomCalib > 0) r = { v: C.dicomCalib, src: 'dicom' };
    if (r) { r.chk = K.calibCheck(r.v, C.P, C.iw, C.ih); r.bad = !!(r.chk && !r.chk.ok); }
    return r;
  }
  // المقياسُ المستعمل بالحساب: معايرةٌ غير معقولة = لا معايرة (قياسٌ بالمليمتر خاطئٌ ×5 أخطرُ من قياسٍ فارغ)
  function calibUse(cal) { return cal && !cal.bad ? cal.v : null; }
  function canEdit() { return C.loaded && !C.missing && !C.loadErr && !C.sizeBad && !C.ro && !!C.iw; }
  // الحذفُ يبقى متاحاً لتحليلٍ وُضع على صورةٍ بمقاسٍ آخر (علاجُه: حذفٌ وإعادةُ رسم)
  function canDelete() { return !!C.row && C.loaded && !C.missing && !C.loadErr && !C.ro; }

  function paint() {
    if (!E.root) return;
    var editable = canEdit();
    E.root.classList.toggle('cph-ro', !editable);
    var appr = !!(C.row && C.row.status === 'approved');
    E.state.textContent = !C.row ? 'جديد' : (appr ? 'معتمد' : 'مسودة');
    E.state.className = 'cph-state ' + (!C.row ? 'new' : (appr ? 'ok' : 'draft'));
    var pr = K.progress(C.sel, C.P);
    E.approve.hidden = appr || !editable;
    E.approve.disabled = !pr.complete || !C.row;
    E.approve.title = pr.complete ? 'اعتماد التحليل بنقاطه الحالية' : 'ضع كل النقاط اللازمة قبل الاعتماد';
    E.unapprove.hidden = !appr || !editable;
    E.del.hidden = !canDelete();
    E.print.hidden = !C.iw || C.missing || C.loadErr || C.sizeBad;   // نقاطُ صورةٍ بمقاسٍ آخر لا تُطبع فوق هذه
    paintLink(editable);
    K.ANALYSIS_KEYS.forEach(function (k) {
      E.an[k].classList.toggle('on', C.sel.indexOf(k) > -1);
      E.an[k].disabled = !editable;
      E.an[k].setAttribute('aria-pressed', C.sel.indexOf(k) > -1 ? 'true' : 'false');
    });
    var cal = calibNow();
    E.calTxt.textContent = !cal ? 'بلا معايرة — القياسات بالمليمتر تحتاجها' : (cal.bad ? '⚠️ المعايرة غير معقولة — ' + K.calibIssue(cal.chk) + '. أعد المعايرة على مسطرة حامل الأنف.' : (cal.src === 'manual' ? 'معايرة يدوية:' : 'معايرة من ملف DICOM:'));
    E.calTxt.classList.toggle('bad', !!(cal && cal.bad));
    E.calVal.textContent = cal && !cal.bad ? cal.v.toFixed(4) + ' mm/px' : '';
    E.calBtn.hidden = !editable;
    E.calBtn.classList.toggle('on', C.tool === 'calib');
    E.prog.textContent = pr.done + '/' + pr.total;
    pruneAi();
    var nAi = Object.keys(C.ai).length, aiOk = aiOn() && editable && !!window.SyCephAI;
    // ما بقي للنموذج ما يقترحه (نقاطُه المطلوبة موضوعةٌ كلُّها) ⇒ لا زرّ — كان يعيد «لم يجد نقاطاً» مضلِّلة
    var aiLeft = aiOk ? window.SyCephAI.CODES.filter(function (c) { return K.neededPoints(C.sel).indexOf(c) > -1 && !C.P[c]; }).length : 0;
    E.ai.hidden = (!aiOk || !aiLeft) && !nAi;
    E.aiBtn.hidden = !aiOk || nAi > 0;
    E.aiBtn.disabled = !!C.aiBusy || pr.complete;
    E.aiBtn.textContent = C.aiBusy === 'load' ? 'جارٍ تحميل النموذج…' : (C.aiBusy ? 'جارٍ التحليل…' : '✨ اقتراح النقاط');
    E.aiInfo.textContent = nAi ? ('✨ ' + nAi + ' نقاط مقترحة') : '';
    E.aiInfo.hidden = !nAi; E.aiAll.hidden = !nAi; E.aiDrop.hidden = !nAi; E.aiNote.hidden = !nAi;
    E.undoBtn.disabled = !editable || !C.undo.length;
    E.note.textContent = C.missing ? '⚠️ التحليل يحتاج تحديث قاعدة البيانات — حدّث الصفحة لاحقاً'
      : (cal && cal.src === 'dicom' ? 'معايرةُ DICOM قد تشمل تكبير الجهاز — للدقة عاير على مسطرة حامل الأنف.' : '');
    E.note.hidden = !E.note.textContent;
    E.stage.setAttribute('data-tool', C.tool);
    E.tabPts.classList.toggle('on', C.tab === 'pts'); E.tabMeas.classList.toggle('on', C.tab === 'meas');
    E.tabPts.setAttribute('aria-pressed', C.tab === 'pts' ? 'true' : 'false'); E.tabMeas.setAttribute('aria-pressed', C.tab === 'meas' ? 'true' : 'false');
    E.ptsWrap.hidden = C.tab !== 'pts'; E.measWrap.hidden = C.tab !== 'meas';
    if (C.sel.indexOf(C.view) < 0) C.view = C.sel[0];
    renderList(); renderMeas(); renderHint(); render();
  }
  function setTab(t) { C.tab = t; if (t === 'meas' && C.tool === 'calib') C.tool = 'pts'; paint(); }
  /* ج2: جدولُ القياسات — القيمة · الطبيعي · الحالة (لونُ الحالات: أخضر ضمنه · برتقالي قريب · أحمر بعيد) */
  function renderMeas() {
    if (C.tab !== 'meas') return;
    E.views.textContent = '';
    C.sel.forEach(function (k) {
      var b = btn('cph-chip', K.ANALYSES[k].n, '', function () { C.view = k; paint(); });
      b.classList.toggle('on', C.view === k); b.setAttribute('aria-pressed', C.view === k ? 'true' : 'false');
      E.views.appendChild(b);
    });
    var cal = calibNow(), rows = K.compute(C.view, C.P, calibUse(cal));
    E.sum.textContent = '';
    var anb = K.compute('steiner', C.P, null).filter(function (r) { return r.k === 'ANB'; })[0];
    var cls = K.skeletalClass(anb && anb.value);
    if (cls) {
      E.sum.appendChild(el('span', 'cph-sum-l', 'الصنف الهيكلي (ANB):'));
      E.sum.appendChild(el('b', 'cph-sum-v', ['I', 'II', 'III'][cls - 1]));
    }
    E.sum.hidden = !cls;
    E.meas.textContent = '';
    rows.forEach(function (r) {
      var row = el('div', 'cph-m' + (r.st ? ' ' + r.st : ''));
      row.setAttribute('data-m', r.k);
      var head = el('div', 'cph-m-h');
      head.appendChild(el('span', 'cph-m-c', r.c));
      var v = el('span', 'cph-m-v');
      if (r.value != null) { v.appendChild(el('b', '', K.fmt(r.value))); v.appendChild(el('span', 'cph-m-u', r.u === 'mm' ? 'مم' : '°')); }
      else v.textContent = '—';
      head.appendChild(v);
      head.appendChild(el('span', 'cph-m-s', r.st ? (r.dir === 'high' ? '↑' : (r.dir === 'low' ? '↓' : '✓')) : ''));
      row.appendChild(head);
      var sub = el('div', 'cph-m-d');
      sub.appendChild(el('span', 'cph-m-n', r.n));
      if (r.normTxt) { var nm = el('span', 'cph-m-nm'); nm.appendChild(el('span', '', 'الطبيعي:')); nm.appendChild(el('span', 'cph-m-nv', r.normTxt + (r.u === 'mm' ? ' mm' : '°'))); sub.appendChild(nm); }
      row.appendChild(sub);
      if (r.missing.length) { var ms = el('div', 'cph-m-x'); ms.appendChild(el('span', '', 'ينقص:')); ms.appendChild(el('span', 'cph-m-xk', r.missing.join(' · '))); row.appendChild(ms); }
      else if (r.needsCalib) row.appendChild(el('div', 'cph-m-x', 'يحتاج معايرة'));
      E.meas.appendChild(row);
    });
  }
  function renderList() {
    var need = K.neededPoints(C.sel);
    E.list.textContent = '';
    var lastG = '';
    need.forEach(function (k) {
      var l = K.BY_KEY[k];
      if (l.g !== lastG) { E.list.appendChild(el('div', 'cph-grp-t', K.GROUPS[l.g])); lastG = l.g; }
      var b = el('button', 'cph-pt'); b.type = 'button'; b.setAttribute('data-k', k);
      var placed = !!C.P[k], sug = !placed && !!C.ai[k];
      b.classList.toggle('done', placed); b.classList.toggle('cur', C.cur === k); b.classList.toggle('ai', sug);
      b.appendChild(el('span', 'cph-pt-k', k));
      b.appendChild(el('span', 'cph-pt-n', l.n));
      b.appendChild(el('span', 'cph-pt-s', placed ? '✓' : (sug ? '✨' : '')));
      b.title = l.d;
      b.addEventListener('click', function () { pick(k); });
      E.list.appendChild(b);
    });
  }
  /* دليلُ النقاط: جمجمةٌ تخطيطية ونقاطُها خافتة، والحاليةُ مُبرزة — يظهر مع كل نقطةٍ يُطلب وضعُها أو تصحيحُها */
  function buildGuide() {
    var G = K.GUIDE, svg = document.createElementNS(SVGNS, 'svg');
    svg.setAttribute('class', 'cph-guide'); svg.setAttribute('viewBox', G.box.join(' ')); svg.setAttribute('aria-hidden', 'true');
    function add(tag, at) { var e = document.createElementNS(SVGNS, tag); Object.keys(at).forEach(function (k) { e.setAttribute(k, at[k]); }); svg.appendChild(e); return e; }
    G.paths.forEach(function (d) { add('path', { d: d, 'class': 'g-bone' }); });
    G.ellipses.forEach(function (e) { add('ellipse', { cx: e[0], cy: e[1], rx: e[2], ry: e[3], 'class': 'g-bone' }); });
    G.rects.forEach(function (r) { add('rect', { x: r[0], y: r[1], width: r[2], height: r[3], rx: 2, 'class': 'g-tooth' }); });
    G.teeth.forEach(function (t) { add('line', { x1: t[0], y1: t[1], x2: t[2], y2: t[3], 'class': 'g-inc' }); });
    E.guidePts = {};
    Object.keys(G.pts).forEach(function (k) { var q = G.pts[k]; E.guidePts[k] = add('circle', { cx: q[0], cy: q[1], r: 2.2, 'class': 'g-pt', 'data-k': k }); });
    E.guideCur = add('circle', { cx: 0, cy: 0, r: 5.5, 'class': 'g-cur' });
    return svg;
  }
  function paintGuide(code) {
    var q = code && K.GUIDE.pts[code];
    E.guide.style.display = q ? '' : 'none';   // ‹svg› لا تعرف hidden
    if (!q) return;
    E.guideCur.setAttribute('cx', q[0]); E.guideCur.setAttribute('cy', q[1]);
    Object.keys(E.guidePts).forEach(function (k) { E.guidePts[k].classList.toggle('on', !!C.P[k]); });
  }
  function renderHint() {
    var l = C.cur ? K.BY_KEY[C.cur] : null;
    paintGuide(l && C.tab === 'pts' && C.tool !== 'calib' ? l.k : null);
    if (C.tab === 'meas' && C.tool !== 'calib') {
      var prm = K.progress(C.sel, C.P);
      E.hintAct.textContent = prm.complete ? 'الخطوط والزوايا للتحليل المعروض — اسحب أي نقطة لتصحيحها' : 'بعض النقاط ناقصة — القياسات التي تحتاجها تبقى فارغة';
      E.hintCode.textContent = ''; E.hintName.textContent = ''; E.hintDef.textContent = ''; E.hintRm.hidden = true; E.hintOk.hidden = true; return;
    }
    if (C.tool === 'calib') {
      E.hintAct.textContent = '📏 اسحب خطاً على مسطرة حامل الأنف بين علامتين تعرف المسافة بينهما';
      E.hintCode.textContent = ''; E.hintName.textContent = ''; E.hintDef.textContent = ''; E.hintRm.hidden = true; E.hintOk.hidden = true; return;
    }
    if (!l) {
      var pr = K.progress(C.sel, C.P);
      E.hintAct.textContent = pr.complete ? '✓ اكتملت النقاط — اسحب أي نقطة لتصحيحها' : '';
      E.hintCode.textContent = ''; E.hintName.textContent = ''; E.hintDef.textContent = ''; E.hintRm.hidden = true; E.hintOk.hidden = true; return;
    }
    var placed = !!C.P[l.k], editable = canEdit(), sug = !placed && !!C.ai[l.k];
    E.hintAct.textContent = !editable ? '' : (placed ? 'اسحب النقطة لتصحيحها:' : (sug ? '✨ موضعٌ مقترح — اسحبه لتصحيحه أو ثبّته:' : 'انقر على الصورة لوضع:'));
    E.hintOk.hidden = !(sug && editable);
    E.hintCode.textContent = l.k; E.hintName.textContent = l.n; E.hintDef.textContent = l.d;
    E.hintRm.hidden = !(placed && editable);
  }
  function render() {
    if (!E.svg) return;
    var k = 1 / (C.v.s || 1), parts = [];
    E.svg.textContent = '';
    if (!C.iw) return;
    if (C.tab === 'meas') {   // ج2: خطوطُ التحليل المعروض تحت النقاط
      K.lines(C.view, C.P).forEach(function (s) {
        var ln = document.createElementNS(SVGNS, 'line');
        ln.setAttribute('x1', s.a.x); ln.setAttribute('y1', s.a.y); ln.setAttribute('x2', s.b.x); ln.setAttribute('y2', s.b.y);
        ln.setAttribute('class', 'cph-ln' + (s.t ? ' ' + s.t : '')); ln.setAttribute('stroke-width', 2 * k);
        if (s.t === 'ref') ln.setAttribute('stroke-dasharray', (8 * k) + ' ' + (5 * k));
        E.svg.appendChild(ln);
      });
    }
    if (C.temp && C.temp.t === 'calib') {
      var ln = document.createElementNS(SVGNS, 'line');
      ln.setAttribute('x1', C.temp.x1); ln.setAttribute('y1', C.temp.y1); ln.setAttribute('x2', C.temp.x2); ln.setAttribute('y2', C.temp.y2);
      ln.setAttribute('class', 'cph-cal-l'); ln.setAttribute('stroke-width', 2.5 * k);
      E.svg.appendChild(ln);
    }
    // أسماءٌ بلا تراكب: مواضعُها تُحسب للنقاط والمقترحات معاً
    var labItems = [];
    K.LANDMARKS.forEach(function (l) { if (C.P[l.k]) labItems.push({ id: l.k, x: C.P[l.k].x, y: C.P[l.k].y, text: l.k }); });
    Object.keys(C.ai).forEach(function (code) { var q = C.ai[code]; if (q && !C.P[code]) labItems.push({ id: code, x: q.x, y: q.y, text: code }); });
    var lab = K.placeLabels(labItems, k);
    function label(t, id, p) {
      var L = lab[id] || { x: p.x + 8 * k, y: p.y - 7 * k, anchor: 'start' };
      t.setAttribute('x', L.x); t.setAttribute('y', L.y); t.setAttribute('text-anchor', L.anchor); t.setAttribute('direction', 'ltr');
      t.setAttribute('font-size', 13 * k); t.setAttribute('stroke-width', 3 * k);
    }
    K.LANDMARKS.forEach(function (l) {
      var p = C.P[l.k]; if (!p) return;
      var g = document.createElementNS(SVGNS, 'g');
      g.setAttribute('class', 'cph-p' + (C.cur === l.k ? ' cur' : '') + (K.neededPoints(C.sel).indexOf(l.k) < 0 ? ' extra' : ''));
      g.setAttribute('data-k', l.k);
      var c = document.createElementNS(SVGNS, 'circle');
      c.setAttribute('cx', p.x); c.setAttribute('cy', p.y); c.setAttribute('r', (C.cur === l.k ? 6 : 4.5) * k); c.setAttribute('stroke-width', 2 * k);
      var t = document.createElementNS(SVGNS, 'text');
      label(t, l.k, p);
      t.textContent = l.k;
      g.appendChild(c); g.appendChild(t); parts.push(g);
    });
    Object.keys(C.ai).forEach(function (code) {   // م2: المقترحاتُ بنفسجيةٌ متقطّعة — فوق الصورة لا في الحساب
      var p = C.ai[code]; if (!p || C.P[code]) return;
      var g = document.createElementNS(SVGNS, 'g');
      g.setAttribute('class', 'cph-p ai' + (C.cur === code ? ' cur' : '')); g.setAttribute('data-ai', code);
      var c = document.createElementNS(SVGNS, 'circle');
      c.setAttribute('cx', p.x); c.setAttribute('cy', p.y); c.setAttribute('r', (C.cur === code ? 7 : 5.5) * k); c.setAttribute('stroke-width', 2 * k);
      c.setAttribute('stroke-dasharray', (3 * k) + ' ' + (2 * k));
      var t = document.createElementNS(SVGNS, 'text');
      label(t, code, p);
      t.textContent = code;
      g.appendChild(c); g.appendChild(t); parts.push(g);
    });
    parts.forEach(function (g) { E.svg.appendChild(g); });
  }
  function pick(k) {
    C.cur = k;
    var p = C.P[k];
    if (p && C.iw) {   // نقطةٌ موضوعة: تُوسَّط بالمسرح إن كانت خارجه
      var r = E.stage.getBoundingClientRect(), sx = p.x * C.v.s + C.v.tx, sy = p.y * C.v.s + C.v.ty;
      if (sx < 20 || sy < 20 || sx > r.width - 20 || sy > r.height - 20) { C.v.tx += r.width / 2 - sx; C.v.ty += r.height / 2 - sy; applyView(); }
    }
    if (C.tool === 'calib') setTool('pts');
    paint();
  }
  function setTool(t) { C.tool = t; C.temp = null; paint(); }

  /* ── التفاعل ── */
  function local(e) { var r = E.stage.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; }
  function toImage(sx, sy) { return { x: (sx - C.v.tx) / C.v.s, y: (sy - C.v.ty) / C.v.s }; }
  function onDown(e) {
    if (!C.iw) return;
    E.stage.setPointerCapture && E.stage.setPointerCapture(e.pointerId);
    var p = local(e);
    C.ptrs[e.pointerId] = p;
    var ids = Object.keys(C.ptrs);
    if (ids.length === 2) {   // قرصٌ بإصبعين — يلغي أي سحبٍ جارٍ
      var a = C.ptrs[ids[0]], b = C.ptrs[ids[1]];
      if (C.drag && (C.drag.pt || C.drag.ai)) cancelPointDrag();
      C.drag = null; C.temp = null;
      C.pinch = { d: Math.hypot(a.x - b.x, a.y - b.y), cx: (a.x + b.x) / 2, cy: (a.y + b.y) / 2, v: { s: C.v.s, tx: C.v.tx, ty: C.v.ty } };
      return;
    }
    if (ids.length > 2) return;
    var ip = toImage(p.x, p.y);
    if (C.tool === 'calib' && canEdit()) { C.temp = { t: 'calib', x1: ip.x, y1: ip.y, x2: ip.x, y2: ip.y }; C.drag = { calib: true }; render(); return; }
    var hit = canEdit() ? K.hitPoint(C.P, ip.x, ip.y, HIT_PX / C.v.s) : null;
    var aiHit = !hit && canEdit() && C.tab === 'pts' ? K.hitPoint(C.ai, ip.x, ip.y, HIT_PX / C.v.s) : null;
    if (aiHit) {   // اقتراحٌ: سحبُه يصحّحه ويثبّته عند الإفلات · نقرُه يختاره
      C.drag = { ai: aiHit, dx: C.ai[aiHit].x - ip.x, dy: C.ai[aiHit].y - ip.y, x0: C.ai[aiHit].x, y0: C.ai[aiHit].y, moved: false, sx: p.x, sy: p.y };
      return;
    }
    if (hit) {   // سحبٌ لنقطةٍ موضوعة — يبدأ بالحركة؛ النقرةُ بلا حركة تبقى نقرة (تضع النقطةَ الحالية أو تختار هذه)
      C.drag = { pt: hit, dx: C.P[hit].x - ip.x, dy: C.P[hit].y - ip.y, before: K.pointsKey(C.P), moved: false, sx: p.x, sy: p.y };
      return;
    }
    C.drag = { pan: true, sx: p.x, sy: p.y, tx: C.v.tx, ty: C.v.ty, moved: false };
  }
  function onMove(e) {
    if (!(e.pointerId in C.ptrs)) return;
    var p = local(e); C.ptrs[e.pointerId] = p;
    var ids = Object.keys(C.ptrs);
    if (C.pinch && ids.length === 2) {
      var a = C.ptrs[ids[0]], b = C.ptrs[ids[1]], d = Math.hypot(a.x - b.x, a.y - b.y);
      if (C.pinch.d > 0) {
        var f = d / C.pinch.d, cx = (a.x + b.x) / 2, cy = (a.y + b.y) / 2;
        var v = zoomAt(C.pinch.v, f, C.pinch.cx, C.pinch.cy);
        v.tx += cx - C.pinch.cx; v.ty += cy - C.pinch.cy; C.v = v; applyView();
      }
      return;
    }
    if (!C.drag) return;
    var ip = toImage(p.x, p.y);
    if (C.drag.calib) { C.temp.x2 = ip.x; C.temp.y2 = ip.y; render(); return; }
    if (C.drag.ai) {
      if (!C.drag.moved && Math.hypot(p.x - C.drag.sx, p.y - C.drag.sy) < 4) return;
      if (!C.drag.moved) { C.drag.moved = true; C.cur = C.drag.ai; paint(); }
      var qa = { x: clampN(ip.x + C.drag.dx, 0, C.iw), y: clampN(ip.y + C.drag.dy, 0, C.ih) };
      if (C.ai[C.drag.ai]) { C.ai[C.drag.ai].x = Math.round(qa.x * 10) / 10; C.ai[C.drag.ai].y = Math.round(qa.y * 10) / 10; }
      render(); showLoupe(C.ai[C.drag.ai]);
      return;
    }
    if (C.drag.pt) {
      if (!C.drag.moved && Math.hypot(p.x - C.drag.sx, p.y - C.drag.sy) < 4) return;
      if (!C.drag.moved) { C.drag.moved = true; C.cur = C.drag.pt; paint(); }
      var q = { x: clampN(ip.x + C.drag.dx, 0, C.iw), y: clampN(ip.y + C.drag.dy, 0, C.ih) };
      C.P[C.drag.pt] = { x: Math.round(q.x * 10) / 10, y: Math.round(q.y * 10) / 10 };
      render(); showLoupe(C.P[C.drag.pt]);
      return;
    }
    if (C.drag.pan) {
      if (!C.drag.moved && Math.hypot(p.x - C.drag.sx, p.y - C.drag.sy) < 6) return;
      C.drag.moved = true;
      C.v.tx = C.drag.tx + (p.x - C.drag.sx); C.v.ty = C.drag.ty + (p.y - C.drag.sy); applyView();
    }
  }
  function onUp(e) {
    var had = e.pointerId in C.ptrs; delete C.ptrs[e.pointerId];
    if (C.pinch) { if (Object.keys(C.ptrs).length < 2) C.pinch = null; C.drag = null; return; }
    if (!had || !C.drag) return;
    var dr = C.drag; C.drag = null;
    if (dr.calib) {
      var t = C.temp; C.temp = null; render();
      if (t && e.type !== 'pointercancel') { var px = Math.hypot(t.x2 - t.x1, t.y2 - t.y1); calibrate(px); }
      return;
    }
    if (dr.ai) {
      hideLoupe();
      var sp = C.ai[dr.ai];
      if (e.type === 'pointercancel') { if (sp) { sp.x = dr.x0; sp.y = dr.y0; } render(); return; }
      if (dr.moved) acceptAi([dr.ai]);
      else { C.cur = dr.ai; paint(); }
      return;
    }
    if (dr.pt) {
      hideLoupe();
      if (e.type === 'pointercancel') { C.P = K.sanitizePoints(JSON.parse(dr.before)); render(); return; }
      if (dr.moved && K.pointsKey(C.P) !== dr.before) { C.undo.push(dr.before); while (C.undo.length > 50) C.undo.shift(); changed(); }
      else if (!dr.moved) {   // نقرةٌ على نقطةٍ موضوعة: تضع الحاليةَ إن لم توضع بعد، وإلا تختار هذه
        if (C.cur && !C.P[C.cur]) placeAt(local(e)); else { C.cur = dr.pt; paint(); }
      }
      return;
    }
    if (dr.pan && !dr.moved && e.type !== 'pointercancel') placeAt(local(e));
  }
  function cancelPointDrag() {
    if (C.drag && C.drag.ai && C.ai[C.drag.ai]) { C.ai[C.drag.ai].x = C.drag.x0; C.ai[C.drag.ai].y = C.drag.y0; hideLoupe(); render(); return; }
    if (C.drag && C.drag.pt) { C.P = K.sanitizePoints(JSON.parse(C.drag.before)); hideLoupe(); render(); }
  }
  function placeAt(sp) {
    if (C.tab !== 'pts' || !C.cur || C.tool !== 'pts' || C.P[C.cur]) return;   // نقطةٌ موضوعة لا تُنقل بنقرة — تُسحب
    if (!canEdit() || locked()) return;
    var ip = toImage(sp.x, sp.y);
    if (ip.x < 0 || ip.y < 0 || ip.x > C.iw || ip.y > C.ih) return;
    // نقرةٌ مزدوجة (إصبعٌ أو فأرة) كانت تضع النقطةَ التالية فوق التي وُضعت للتوّ — نقطتان بموضعٍ واحد تُفسدان الزوايا
    var now = Date.now(), lp = C.lastPlace;
    if (lp && now - lp.t < DBL_MS && Math.hypot(sp.x - lp.x, sp.y - lp.y) < DBL_PX) return;
    C.lastPlace = { t: now, x: sp.x, y: sp.y };
    K.pushUndo(C.undo, C.P);
    var k = C.cur;
    C.P[k] = { x: Math.round(ip.x * 10) / 10, y: Math.round(ip.y * 10) / 10 };
    C.cur = K.nextPoint(C.sel, C.P, k);
    changed();
  }
  function removeCurrent() {
    if (!canEdit() || locked() || !C.cur || !C.P[C.cur]) return;
    K.pushUndo(C.undo, C.P);
    delete C.P[C.cur];
    changed();
  }
  function undo() {
    if (!canEdit() || locked() || !C.undo.length) return;
    var prev = K.popUndo(C.undo); if (!prev) return;
    C.P = prev;
    changed();
  }
  function toggleAnalysis(k) {
    if (!canEdit() || locked()) return;
    var i = C.sel.indexOf(k), next = C.sel.slice();
    if (i > -1) { if (next.length === 1) { toast('اختر تحليلاً واحداً على الأقل', true); return; } next.splice(i, 1); }
    else next.push(k);
    C.sel = K.cleanAnalyses(next);
    if (!C.cur || K.neededPoints(C.sel).indexOf(C.cur) < 0) C.cur = K.nextPoint(C.sel, C.P);
    if (C.row) changed(); else paint();
  }
  function onWheel(e) {
    if (!C.iw) return; e.preventDefault();
    var p = local(e); C.v = zoomAt(C.v, Math.pow(1.0015, -e.deltaY), p.x, p.y); applyView();
  }
  function onKey(e) {
    if (!C.open) return;
    if (document.querySelector('.sd-modal-backdrop, .modal-overlay.open, .modal-overlay.show')) return;   // حوارٌ فوق المساحة يملك المفاتيح
    var tg = e.target; if (tg && (tg.tagName === 'INPUT' || tg.tagName === 'TEXTAREA' || tg.tagName === 'SELECT')) { if (e.key === 'Escape') tg.blur(); return; }
    if (e.key === 'Escape') { e.preventDefault(); if (C.tool === 'calib') setTool('pts'); else close(); }
    else if (e.key === '+' || e.key === '=') zoomCenter(1.25);
    else if (e.key === '-') zoomCenter(1 / 1.25);
    else if (e.key === '0') fit();
    else if (e.key === 'i' || e.key === 'I') { C.invert = !C.invert; applyFilter(); }
    else if ((e.ctrlKey || e.metaKey) && (e.key === 'z' || e.key === 'Z')) { e.preventDefault(); undo(); }
  }
  /* العدسة: تكبيرٌ ×3 حول النقطة بخلفية الصورة نفسها (يعمل مع روابط التخزين بلا قراءة بكسلات) */
  function showLoupe(p) {
    if (!p || !C.src) return;
    var sz = E.loupe.offsetWidth || 140, z = Math.max(LOUPE_Z, C.v.s * 2);
    E.loupe.hidden = false;
    E.loupe.style.backgroundImage = 'url("' + C.src.replace(/"/g, '%22') + '")';
    E.loupe.style.backgroundSize = (C.iw * z) + 'px ' + (C.ih * z) + 'px';
    E.loupe.style.backgroundPosition = (sz / 2 - p.x * z) + 'px ' + (sz / 2 - p.y * z) + 'px';
  }
  function hideLoupe() { E.loupe.hidden = true; }

  /* ── المعايرة (صورةٌ واحدة، مقياسٌ واحد: patient_documents.calib_mm_per_px) ── */
  async function calibrate(px) {
    setTool('pts');
    if (!canEdit() || locked()) return;
    var fromV = window.SyXrayViewer && window.SyXrayViewer._pure && window.SyXrayViewer._pure.calibFrom;
    if (!fromV) return;
    var v = await window.SyDialog.prompt({ title: '📏 معايرة القياس', message: 'طولُ الخط المرسوم = ' + Math.round(px) + ' بكسل.\nأدخل المسافة الحقيقية بين طرفيه بالمليمتر كما تقرؤها على مسطرة حامل الأنف.', placeholder: 'المسافة بالمليمتر', value: '', confirmText: 'حفظ المعايرة' });
    if (v == null || String(v).trim() === '') return;
    var c = fromV(v, px);
    if (!c) { status('قيمة غير صالحة — أدخل طولاً بين 0.1 و500 مم على خطٍّ أطول', true); return; }
    var chk = K.calibCheck(c, C.P, C.iw, C.ih);
    if (chk && !chk.ok) { status('⚠️ لم تُحفظ: ' + K.calibIssue(chk) + '. اسحب الخط على مسطرة حامل الأنف وأدخل طول تلك القطعة بالذات.', true); return; }
    if (locked()) return;
    status('جارٍ حفظ المعايرة…');
    var r = await window.SyDentFiles.updateMeta(C.doc.id, { calib_mm_per_px: c });
    if (!C.open) return;
    if (!r.ok) { status('⚠️ لم تُحفظ المعايرة — تحقّق من الاتصال وأعد المحاولة', true); return; }
    C.doc.calib_mm_per_px = c;
    if (r.row) C.doc = Object.assign({}, C.doc, r.row);
    if (C.opts && typeof C.opts.onDocSaved === 'function') { try { C.opts.onDocSaved(r.row || C.doc); } catch (x) {} }
    status(''); paint();
    if (window.logAudit) { try { window.logAudit('patient.file_upload', { patientId: C.doc.patient_id, description: 'معايرة صورة أشعة: ' + (C.doc.file_name || '') + ' (' + c + ' مم/بكسل)' }); } catch (x) {} }
  }

  /* ── م2: اقتراحُ النقاط (ceph-ai.js) ──
     البوابةُ بوابةُ المساعد الذكي نفسُها (الخطة + تفعيل العيادة)؛ تعطيلُه يُخفي الزرّ ويمحو أي اقتراحٍ معروض.
     الاقتراحُ لا يُحفظ ولا يُحسب: يصير نقطةً بتثبيت الطبيب (زرّ · سحبٌ ثم إفلات · تثبيتُ الكل). */
  function aiOn() { return typeof window.aiAssistAvailable === 'function' && !!window.aiAssistAvailable(); }
  // نقطةٌ وضعها الطبيب (نقراً أو لحظياً من جهازٍ آخر) تمحو اقتراحَها · تحليلٌ أُطفئ يمحو اقتراحاتِ نقاطه
  function pruneAi() {
    if (!aiOn() || !canEdit()) { C.ai = {}; return; }
    Object.keys(C.ai).forEach(function (k) { if (C.P[k] || K.neededPoints(C.sel).indexOf(k) < 0) delete C.ai[k]; });
  }
  async function suggestPoints() {
    if (C.aiBusy || !aiOn() || !canEdit() || locked() || !window.SyCephAI || !C.src) return;
    var seq = ++C.aiSeq, docId = C.doc && C.doc.id;
    C.aiBusy = 'load'; paint();
    var res = null, err = null;
    try {
      res = await window.SyCephAI.suggest(await aiSource(), {
        invert: C.srcInvert, placed: C.P,
        onStage: function (t) { if (seq === C.aiSeq && C.open) { C.aiBusy = t; paint(); } }
      });
    } catch (e) { err = e; }
    if (seq !== C.aiSeq || !C.open || !C.doc || C.doc.id !== docId) return;
    C.aiBusy = '';
    if (err || !res) { paint(); status('⚠️ تعذّر تشغيل الاقتراح — تحقّق من الاتصال وأعد المحاولة', true); return; }
    if (res.w !== C.iw || res.h !== C.ih) { paint(); status('⚠️ تعذّر تشغيل الاقتراح على هذه الصورة', true); return; }
    var need = K.neededPoints(C.sel), got = {};
    Object.keys(res.points).forEach(function (k) { if (need.indexOf(k) > -1 && !C.P[k]) got[k] = res.points[k]; });
    C.ai = got; status('');
    var n = Object.keys(got).length;
    if (!n) { paint(); toast('لم يجد النموذج نقاطاً واضحة على هذه الصورة — ضعها يدوياً', true); return; }
    if (!C.cur || !C.ai[C.cur]) { var first = need.filter(function (k) { return C.ai[k]; })[0]; if (first && (!C.cur || C.P[C.cur])) C.cur = first; }
    paint();
  }
  // مصدرُ الصورة للنموذج: صورةُ DICOM المحوّلة (رابط blob:) تُعطى عنصرَ الصورة المحمّل نفسَه — الـCSP لا يسمح بـfetch
  // لـblob: ولا تُلوَّث اللوحة (أصلٌ واحد). صورةُ التخزين: رابطٌ موقَّع طازج — المعروضُ عمره قد يتجاوز صلاحيته (ساعة).
  async function aiSource() {
    if (C.blobUrl && C.src === C.blobUrl) return E.img;
    try { var u = C.doc && C.doc.storage_path ? await urlForDoc(C.doc) : null; if (u) return u; } catch (e) {}   // لا كاشَ قائمة الملفات: طازجٌ دائماً
    return C.src;
  }
  function acceptAi(codes) {
    if (!canEdit() || locked() || !aiOn()) return;
    var list = (codes || Object.keys(C.ai)).filter(function (k) { return C.ai[k] && !C.P[k]; });
    if (!list.length) return;
    K.pushUndo(C.undo, C.P);
    list.forEach(function (k) { C.P[k] = { x: C.ai[k].x, y: C.ai[k].y }; delete C.ai[k]; });
    if (!C.cur || C.P[C.cur]) {
      var nextAi = K.neededPoints(C.sel).filter(function (k) { return C.ai[k]; })[0];
      C.cur = nextAi || K.nextPoint(C.sel, C.P, list[list.length - 1]);
    }
    changed();
    if (!codes) audit('تثبيت نقاط سيفالومتريك مقترحة آلياً: ' + list.join(' · '));   // «تثبيت الكل» يُسجَّل؛ التثبيتُ المفرد تعديلٌ عادي
  }
  function dropAi() { C.ai = {}; paint(); }

  /* ── الحفظ ── */
  function changed() {
    if (C.row && C.row.status === 'approved') C.row = Object.assign({}, C.row, { status: 'draft', approved_at: null, approved_by: null });   // مرآةُ _ceph_guard
    C.dirty = true; paint(); scheduleSave();
  }
  function scheduleSave(ms) {
    if (C.saveTimer) clearTimeout(C.saveTimer);
    C.saveTimer = setTimeout(function () { C.saveTimer = null; save(); }, ms == null ? 700 : ms);
  }
  // كلُّ حفظٍ تعديلٌ للنقاط أو التحاليل ⇒ مسودة (مرآةُ _ceph_guard) — الاعتمادُ كتابةٌ منفصلة
  function payload() { return { points: JSON.parse(K.pointsKey(C.P)), img_w: C.iw, img_h: C.ih, analyses: C.sel.slice(), status: 'draft' }; }
  function openCaseId() {
    var c = (C.cases || []).find(function (x) { return x.status === 'assessment' || x.status === 'active' || x.status === 'retention'; });
    return c ? c.id : null;
  }
  async function save() {
    if (!C.open || !C.dirty || !canEdit()) return;
    if (C.saving) { try { await C.saving; } catch (e) {} if (!C.dirty) return; }
    if (window.SyDentSub && window.SyDentSub.isReadOnly && window.SyDentSub.isReadOnly()) return;
    var me = uid(); if (!me) return;
    var doc = C.doc, body = payload(), snap = JSON.stringify(body);
    var run = (async function () {
      var res;
      if (C.row && C.row.id) {
        res = await window.sb.from('ceph_analyses').update(body).eq('id', C.row.id).eq('doctor_id', me).select('*').maybeSingle();
        if (!res.error && !res.data) res = { error: { code: 'gone', message: 'gone' } };
      } else {
        var row = Object.assign({ doctor_id: me, patient_id: doc.patient_id, document_id: doc.id, case_id: C.caseId, stage: C.stage, created_by: await actor() }, body);
        res = await window.sb.from('ceph_analyses').insert(row).select('*').single();
        if (res.error && String(res.error.code) === '23505') {   // جهازٌ آخر بدأ تحليلَ الصورة نفسها: نكتب فوق صفّه
          var ex = await window.sb.from('ceph_analyses').select('*').eq('document_id', doc.id).maybeSingle();
          if (!ex.error && ex.data) res = await window.sb.from('ceph_analyses').update(body).eq('id', ex.data.id).eq('doctor_id', me).select('*').single();
        }
      }
      return res;
    })();
    C.saving = run;
    status('جارٍ الحفظ…');
    var r;
    try { r = await run; } catch (e) { r = { error: e || { message: 'network' } }; }
    C.saving = null;
    if (!C.open || C.doc !== doc) return;
    if (r.error) {
      C.failed = String(r.error.code) === 'gone' ? 'gone' : (navigator.onLine === false ? 'offline' : 'error');
      if (C.failed === 'gone') { C.row = null; }
      status(C.failed === 'gone' ? '⚠️ حُذف التحليل من جهازٍ آخر — يُحفظ من جديد بالمحاولة التالية'
        : (C.failed === 'offline' ? '⚠️ لم يُحفظ التحليل — لا اتصال · يُعاد الحفظ عند عودة الاتصال' : '⚠️ لم يُحفظ التحليل — يُعاد الحفظ عند عودة الاتصال'), true);
      paint(); return;
    }
    C.failed = '';
    var keepLocal = JSON.stringify(payload()) !== snap;   // تعديلٌ أثناء الحفظ: يبقى محلياً ويُحفظ بعده
    /* الحفظُ تلقائيٌّ مع كل نقطة ⇒ سطرٌ واحد لكل فتحٍ للصورة لا سطرٌ لكل نقطة */
    var isNew = !C.row; C.row = r.data;
    if (!C.logged || isNew) { C.logged = true; audit((isNew ? 'بدء تحليل سيفالومتريك: ' : 'تعديل نقاط تحليل سيفالومتريك: ') + (doc.file_name || '')); }
    if (!keepLocal) { C.dirty = false; status(''); }
    else scheduleSave(200);
    paint();
  }
  async function approve() {
    if (!canEdit() || locked() || !C.row) return;
    if (!K.progress(C.sel, C.P).complete) { toast('ضع كل النقاط اللازمة قبل الاعتماد', true); return; }
    if (!(await settle())) return;
    if (C.dirty || !C.row) return;
    var who = await actor();
    var r = await window.sb.from('ceph_analyses').update({ status: 'approved', approved_by: who }).eq('id', C.row.id).eq('doctor_id', uid()).select('*').single();
    if (!C.open) return;
    if (r.error) { toast('فشل اعتماد التحليل', true); return; }
    C.row = r.data; paint();
    toast('✅ اعتُمد التحليل');
    audit('اعتماد تحليل سيفالومتريك: ' + (C.doc.file_name || ''));
  }
  async function unapprove() {
    if (!canEdit() || locked() || !C.row) return;
    var r = await window.sb.from('ceph_analyses').update({ status: 'draft' }).eq('id', C.row.id).eq('doctor_id', uid()).select('*').single();
    if (!C.open) return;
    if (r.error) { toast('فشل حفظ التحليل', true); return; }
    C.row = r.data; paint();
    audit('إلغاء اعتماد تحليل سيفالومتريك: ' + (C.doc.file_name || ''));
  }
  async function removeAnalysis() {
    if (!canDelete() || locked()) return;
    var ok = await window.SyDialog.confirm({ title: 'حذف التحليل', message: 'تُحذف نقاط هذه الصورة وتحليلها نهائياً. الصورة نفسها تبقى.', confirmText: 'حذف', danger: true });
    if (!ok || !C.open || !C.row) return;
    if (C.saveTimer) { clearTimeout(C.saveTimer); C.saveTimer = null; }
    if (C.saving) { try { await C.saving; } catch (e) {} }
    var r = await window.sb.from('ceph_analyses').delete().eq('id', C.row.id).eq('doctor_id', uid()).select('id');
    if (!C.open) return;
    if (r.error) { toast('فشل حذف التحليل', true); return; }
    C.row = null; C.P = {}; C.undo = []; C.dirty = false; C.sizeBad = false; C.sel = K.ANALYSIS_KEYS.slice(); C.cur = K.nextPoint(C.sel, C.P);
    status(''); paint();
    toast('حُذف التحليل');
    audit('حذف تحليل سيفالومتريك: ' + (C.doc.file_name || ''));
  }
  /* ── ج3: ملفُّ التقويم والمرحلة — كتابةٌ صغيرة لا تمسّ الاعتماد (القاعدةُ تسحبه بتغيير النقاط وحدها) ── */
  function caseLabel(c) {
    var st = (window.ORTH_STATUS && window.ORTH_STATUS[c.status] && window.ORTH_STATUS[c.status].label) || K.CASE_STATUS[c.status] || '';
    var d = c.started_on || String(c.created_at || '').slice(0, 10);
    return st + (d && window.SyDT ? ' · ' + window.SyDT.numDate(d) : '');
  }
  function paintLink(editable) {
    var cs = C.cases || [];
    E.caseSel.textContent = '';
    var o0 = el('option', '', cs.length ? 'بلا ربط' : 'لا يوجد ملف تقويم'); o0.value = ''; E.caseSel.appendChild(o0);
    cs.forEach(function (c) { var o = el('option', '', caseLabel(c)); o.value = c.id; E.caseSel.appendChild(o); });
    E.caseSel.value = C.caseId && cs.some(function (c) { return c.id === C.caseId; }) ? C.caseId : '';
    E.caseSel.disabled = !editable || !cs.length;
    E.stageSel.textContent = '';
    var s0 = el('option', '', '—'); s0.value = ''; E.stageSel.appendChild(s0);
    Object.keys(K.STAGES).forEach(function (k) { var o = el('option', '', K.STAGES[k]); o.value = k; E.stageSel.appendChild(o); });
    E.stageSel.value = C.stage || '';
    E.stageSel.disabled = !editable;
  }
  async function setLink(what, v) {
    if (!canEdit() || locked()) { paint(); return; }
    if (what === 'case' && v && !(C.cases || []).some(function (c) { return c.id === v; })) { paint(); return; }
    if (what === 'stage' && v && !K.STAGES[v]) { paint(); return; }
    var prev = what === 'case' ? C.caseId : C.stage;
    if (what === 'case') C.caseId = v; else C.stage = v;
    if (!C.row) { paint(); return; }   // تحليلٌ لم يُحفظ بعد: يُكتب مع أول نقطة
    var patch = what === 'case' ? { case_id: v } : { stage: v };
    var r = await window.sb.from('ceph_analyses').update(patch).eq('id', C.row.id).eq('doctor_id', uid()).select('*').single();
    if (!C.open) return;
    if (r.error) { if (what === 'case') C.caseId = prev; else C.stage = prev; toast('فشل حفظ التحليل', true); paint(); return; }
    C.row = Object.assign({}, C.row, { case_id: r.data.case_id, stage: r.data.stage, updated_at: r.data.updated_at });
    paint();
    var cs = what === 'case' && v ? (C.cases || []).find(function (c) { return c.id === v; }) : null;
    audit((what === 'case' ? (v ? 'ربط تحليل سيفالومتريك بحالة تقويم' + (cs && cs.title ? ' «' + cs.title + '»' : '') : 'فك ربط تحليل سيفالومتريك عن حالة التقويم') : 'مرحلة تحليل سيفالومتريك: ' + (v ? K.STAGES[v] : 'بلا')) + ' — ' + (C.doc.file_name || ''));
  }

  /* ── ج3: التقرير المطبوع (#printRoot + body.printing — آليةُ البطاقة) ── */
  function svgEl(tag, attrs) { var e = document.createElementNS(SVGNS, tag); Object.keys(attrs).forEach(function (k) { e.setAttribute(k, attrs[k]); }); return e; }
  function reportNode() {
    var cal = calibNow(), appr = !!(C.row && C.row.status === 'approved');
    var w = el('div', 'cph-pr');
    w.appendChild(el('h1', '', 'تقرير تحليل السيفالومتريك'));
    if (!appr) w.appendChild(el('div', 'cph-pr-draft', 'مسودة — غير معتمد'));
    var meta = el('div', 'cph-pr-meta');
    function line(lbl, val, ltr, data) { var d = el('div'); d.appendChild(el('span', 'cph-pr-l', lbl)); var v = el('span', ltr ? 'cph-pr-ltr' : '', val); if (data) v.setAttribute('data-i18n-skip', ''); d.appendChild(v); meta.appendChild(d); }
    var pt = (typeof patient !== 'undefined' && patient) ? patient : null;
    var clinic = (typeof CLINIC_SETTINGS_WA !== 'undefined' && CLINIC_SETTINGS_WA && CLINIC_SETTINGS_WA.clinic_name) || '';
    if (clinic) line('العيادة:', clinic, false, true);   // بياناتٌ لا تُترجم
    if (pt && pt.name) line('المريض:', pt.name, false, true);
    if (C.doc.taken_at && window.SyDT) line('تاريخ الصورة:', window.SyDT.numDate(C.doc.taken_at), true);
    if (C.stage) line('المرحلة:', K.STAGES[C.stage]);
    if (appr && window.SyDT) line('اعتُمد بتاريخ:', window.SyDT.numDate(C.row.approved_at) + (C.row.approved_by ? ' · ' + C.row.approved_by : ''), false, true);
    line('المعايرة:', cal ? (cal.bad ? 'غير معقولة — القياسات بالمليمتر غير محسوبة' : (cal.src === 'manual' ? 'يدوية' : 'من ملف DICOM')) : 'بلا معايرة — القياسات بالمليمتر غير محسوبة');
    if (cal) { var cv = el('span', 'cph-pr-ltr', ' ' + cal.v.toFixed(4) + ' mm/px'); meta.lastChild.appendChild(cv); }
    w.appendChild(meta);
    if (C.src && C.iw) {   // الصورة بنقاطها وخطوط التحليل المعروض
      var fig = el('div', 'cph-pr-fig');
      var im = el('img'); im.src = C.src; im.alt = ''; fig.appendChild(im);
      var sv = svgEl('svg', { viewBox: '0 0 ' + C.iw + ' ' + C.ih, 'class': 'cph-pr-svg' });
      var k = Math.max(C.iw, C.ih) / 700;
      K.lines(C.view, C.P).forEach(function (s) { sv.appendChild(svgEl('line', { x1: s.a.x, y1: s.a.y, x2: s.b.x, y2: s.b.y, 'class': 'cph-pr-ln' + (s.t ? ' ' + s.t : ''), 'stroke-width': 1.6 * k })); });
      K.LANDMARKS.forEach(function (l) {
        var p = C.P[l.k]; if (!p) return;
        sv.appendChild(svgEl('circle', { cx: p.x, cy: p.y, r: 3.5 * k, 'class': 'cph-pr-pt' }));
        var t = svgEl('text', { x: p.x + 6 * k, y: p.y - 5 * k, 'font-size': 11 * k, 'class': 'cph-pr-tx' }); t.textContent = l.k; sv.appendChild(t);
      });
      fig.appendChild(sv); w.appendChild(fig);
    }
    var anb = K.compute('steiner', C.P, null).filter(function (r) { return r.k === 'ANB'; })[0], cls = K.skeletalClass(anb && anb.value);
    if (cls) { var cl = el('div', 'cph-pr-cls'); cl.appendChild(el('span', '', 'الصنف الهيكلي (ANB):')); cl.appendChild(el('b', 'cph-pr-ltr', ' ' + ['I', 'II', 'III'][cls - 1])); w.appendChild(cl); }
    C.sel.forEach(function (key) {
      w.appendChild(el('h2', '', K.ANALYSES[key].n));
      var tb = el('table', 'cph-pr-t'), hd = el('tr');
      ['القياس', 'الوصف', 'القيمة', 'الطبيعي', ''].forEach(function (h) { hd.appendChild(el('th', '', h)); });
      tb.appendChild(hd);
      K.compute(key, C.P, calibUse(cal)).forEach(function (r) {
        var tr = el('tr', r.st ? 'st-' + r.st : '');
        tr.appendChild(el('td', 'cph-pr-ltr', r.c));
        tr.appendChild(el('td', '', r.n));
        tr.appendChild(el('td', 'cph-pr-ltr', r.value == null ? '—' : K.fmt(r.value) + (r.u === 'mm' ? ' mm' : '°')));
        tr.appendChild(el('td', 'cph-pr-ltr', r.normTxt ? r.normTxt + (r.u === 'mm' ? ' mm' : '°') : ''));
        tr.appendChild(el('td', '', r.st ? (r.dir === 'high' ? '↑' : (r.dir === 'low' ? '↓' : '✓')) : ''));
        tb.appendChild(tr);
      });
      w.appendChild(tb);
    });
    w.appendChild(el('div', 'cph-pr-foot', 'القيم الطبيعية للبالغين: المتوسط ± الانحراف المعياري أو المدى الطبيعي. القياسات بالمليمتر تتبع المعايرة.'));
    w.appendChild(el('div', 'cph-pr-foot', 'التحليل أداةٌ مساعدة للتشخيص، والقرار للطبيب.'));
    w.appendChild(el('div', 'cph-pr-sign', 'توقيع الطبيب: ____________________'));
    return w;
  }
  function printReport() {
    var root = document.getElementById('printRoot');
    if (!root || !C.iw) return;
    root.textContent = '';
    root.appendChild(reportNode());
    document.body.classList.add('printing');
    var cleanup = function () { document.body.classList.remove('printing'); window.removeEventListener('afterprint', cleanup); };
    window.addEventListener('afterprint', cleanup);
    window.print();   // داخل نقرة المستخدم (سفاري iOS يمنع الطباعة المؤجّلة) — الصورةُ نفسُها محمّلةٌ أصلاً بالمساحة
    setTimeout(cleanup, 60000);
  }

  /* ── ج3: تحديثٌ لحظي (SyLive) — صفُّ التحليل من جهازٍ آخر، ما لم يكن هنا تعديلٌ معلّق ── */
  function liveBlocked() { return !C.open || !C.doc || !C.loaded || C.missing || C.dirty || !!C.saving || !!C.drag; }   // تعديلٌ محليّ معلّق يغلب
  async function live() {
    if (liveBlocked()) return;
    var doc = C.doc, r = await window.sb.from('ceph_analyses').select('*').eq('document_id', doc.id).maybeSingle();
    if (liveBlocked() || C.doc !== doc || r.error) return;
    if (!r.data) { if (C.row) { C.row = null; C.P = {}; C.undo = []; C.sel = K.ANALYSIS_KEYS.slice(); C.cur = K.nextPoint(C.sel, C.P); C.sizeBad = false; paint(); } return; }
    if (C.row && r.data.updated_at === C.row.updated_at && r.data.status === C.row.status) return;
    setRow(r.data);
    C.sizeBad = !!(C.iw && !K.sizeMatches(r.data, C.iw, C.ih));
    if (!C.cur || K.neededPoints(C.sel).indexOf(C.cur) < 0) C.cur = K.nextPoint(C.sel, C.P);
    paint();
    if (_slot && _slot.box && document.body.contains(_slot.box)) renderSlot(_slot.box, _slot.caseRow);
  }

  /* ── ج3: مكانُ السيفالومتريك بملف التقويم (#orthCephSlot) — صورُ المريض السيفالومترية وتحليلاتُها ── */
  var _slot = null;
  function urlForDoc(d) { return window.SyDentFiles && window.SyDentFiles.signedUrl ? window.SyDentFiles.signedUrl(d.storage_path, 3600) : Promise.resolve(null); }
  async function renderSlot(box, caseRow) {
    if (!box) return;
    _slot = { box: box, caseRow: caseRow || null };
    box.className = 'cph-slot'; box.textContent = '';
    box.appendChild(el('div', 'cph-slot-load', 'جارٍ التحميل…'));
    var pid = (typeof patientId !== 'undefined' && patientId) || (caseRow && caseRow.patient_id);
    var dq = window.sb.from('patient_documents').select('*').eq('patient_id', pid).eq('category', 'xray').eq('xray_type', 'cephalometric').order('created_at', { ascending: false });
    var aq = window.sb.from('ceph_analyses').select('*').eq('patient_id', pid);
    var ds = await dq, as = await aq;
    if (!_slot || _slot.box !== box) return;
    box.textContent = '';
    if (ds.error) { box.appendChild(el('div', 'cph-slot-empty', 'تعذّر تحميل صور السيفالومتريك')); return; }
    var docs = (ds.data || []).slice().sort(function (a, b) { var x = a.taken_at || String(a.created_at || '').slice(0, 10), y = b.taken_at || String(b.created_at || '').slice(0, 10); return x < y ? 1 : (x > y ? -1 : 0); });
    var rows = (as && !as.error && as.data) ? as.data : [], missing = !!(as && as.error && K.isMissingTable(as.error));
    var head = el('div', 'cph-slot-h');
    head.appendChild(el('b', '', 'تحليل السيفالومتريك'));
    head.appendChild(el('span', 'cph-slot-sub', 'Steiner · Downs · McNamara'));
    box.appendChild(head);
    if (missing) { box.appendChild(el('div', 'cph-slot-empty', '⚠️ التحليل يحتاج تحديث قاعدة البيانات — حدّث الصفحة لاحقاً')); return; }
    if (as && as.error) { box.appendChild(el('div', 'cph-slot-empty', 'تعذّر تحميل صور السيفالومتريك')); return; }   // لا «بلا تحليل» كاذبة
    if (!docs.length) { box.appendChild(el('div', 'cph-slot-empty', 'لا توجد صورة سيفالومتريك لهذا المريض — ارفعها من تبويب «الملفات» بنوع «سيفالومترية».')); return; }
    docs.forEach(function (d) {
      var a = rows.filter(function (r) { return r.document_id === d.id; })[0] || null;
      var card = el('div', 'cph-slot-c'); card.setAttribute('data-doc', d.id);
      var top = el('div', 'cph-slot-t');
      top.appendChild(el('span', 'cph-slot-d', window.SyDT ? window.SyDT.numDate(d.taken_at || d.created_at) : ''));
      if (a && a.stage) top.appendChild(el('span', 'cph-slot-tag', K.STAGES[a.stage] || ''));
      if (a && caseRow && a.case_id === caseRow.id) top.appendChild(el('span', 'cph-slot-tag', 'مرتبط بهذا الملف'));
      top.appendChild(el('span', 'cph-state ' + (!a ? 'new' : (a.status === 'approved' ? 'ok' : 'draft')), !a ? 'بلا تحليل' : (a.status === 'approved' ? 'معتمد' : 'مسودة')));
      card.appendChild(top);
      if (a) {
        var P = K.sanitizePoints(a.points), rs = K.compute('steiner', P, null), vals = el('div', 'cph-slot-v');
        ['SNA', 'SNB', 'ANB'].forEach(function (k) {
          var r = rs.filter(function (x) { return x.k === k; })[0];
          var s = el('span', 'cph-slot-m' + (r && r.st ? ' ' + r.st : '')); s.appendChild(el('b', '', k)); s.appendChild(el('span', '', ' ' + (r && r.value != null ? K.fmt(r.value) + '°' : '—'))); vals.appendChild(s);
        });
        var anb = rs.filter(function (x) { return x.k === 'ANB'; })[0], cls = K.skeletalClass(anb && anb.value);
        if (cls) { var c = el('span', 'cph-slot-m'); c.appendChild(el('span', '', 'الصنف الهيكلي')); c.appendChild(el('b', '', ' ' + ['I', 'II', 'III'][cls - 1])); vals.appendChild(c); }
        card.appendChild(vals);
      }
      var acts = el('div', 'sy-acts');
      var b = el('button', 'sy-act', a ? '📐 فتح التحليل' : '📐 بدء التحليل'); b.type = 'button';
      b.addEventListener('click', function () { openFor(d, function () { if (_slot && _slot.box === box) renderSlot(box, caseRow); }); });
      acts.appendChild(b); card.appendChild(acts);
      box.appendChild(card);
    });
  }
  // فتحُ المساحة لصورةٍ بعينها (من التبويبات) — الرابطُ موقَّعٌ عند الحاجة
  function openFor(d, onClose, onDocSaved) {
    return open({ doc: d, urlFor: urlForDoc, onClose: onClose, onDocSaved: onDocSaved });
  }

  function audit(description) {
    if (!window.logAudit || !C.doc) return;
    try {
      window.logAudit('patient.ceph', { entityType: 'patient', entityId: C.doc.patient_id, patientId: C.doc.patient_id,
        patientName: (typeof patient !== 'undefined' && patient && patient.name) || '', description: description,
        newValue: { document_id: C.doc.id, analysis_id: C.row && C.row.id, status: C.row && C.row.status } });
    } catch (e) {}
  }

  window.SyCeph = {
    open: open, close: function () { return close(); }, isOpen: function () { return C.open; }, sync: sync,
    openFor: openFor, renderSlot: renderSlot, live: live,
    _state: function () { return C; }
  };
})();
