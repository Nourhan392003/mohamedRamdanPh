(function () {
  let siteData = null;
  let mediaLib = { images: [], videos: [] };
  let activeTab = "general";
  let editingAlbumIdx = null;
  let editingPackageIdx = null;
  let editingPrintIdx = null;
  let editingReelIdx = null;
  let reelFilterQuery = "";
  let dirty = false;
  let mediaPickerCb = null;
  let mediaPickerType = "image";

  const loginView = document.getElementById("login-view");
  const dashboardView = document.getElementById("dashboard-view");
  const loginForm = document.getElementById("login-form");
  const loginError = document.getElementById("login-error");
  const saveStatus = document.getElementById("save-status");
  const saveAllBtn = document.getElementById("save-all-btn");
  const adminContent = document.getElementById("admin-content");
  const toastEl = document.getElementById("toast");

  const mediaModal = document.getElementById("media-modal");
  const mediaModalTitle = document.getElementById("media-modal-title");
  const mediaModalGrid = document.getElementById("media-modal-grid");
  const mediaSearch = document.getElementById("media-search");
  const mediaModalUpload = document.getElementById("media-modal-upload");

  const esc = (window.MRUtil && window.MRUtil.esc) || function (val) {
    return String(val ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  };

  let toastTimer = null;
  function debounce(fn, delay = 200) {
    let t = null;
    return function (...args) {
      clearTimeout(t);
      t = setTimeout(() => fn.apply(this, args), delay);
    };
  }
  function showToast(msg, isError = false) {
    clearTimeout(toastTimer);
    toastEl.textContent = msg;
    toastEl.className = `fixed bottom-5 left-5 z-[100] px-5 py-3 rounded-lg text-xs font-bold shadow-2xl border ${
      isError
        ? "bg-red-950/95 border-red-500/50 text-red-200"
        : "bg-[#161412]/95 border-[#ff5e1a]/60 text-white"
    }`;
    toastEl.classList.remove("hidden");
    toastTimer = setTimeout(() => toastEl.classList.add("hidden"), 3500);
  }

  function markDirty() {
    dirty = true;
    saveStatus.textContent = "يوجد تعديلات غير محفوظة • اضغط حفظ";
    saveStatus.className = "text-[11px] text-[#ff5e1a] font-bold";
  }

  function markClean() {
    dirty = false;
    saveStatus.textContent = "كل التغييرات محفوظة على السيرفر ✓";
    saveStatus.className = "text-[11px] text-emerald-400 font-bold";
  }

  window.addEventListener("beforeunload", (e) => {
    if (dirty) {
      e.preventDefault();
      e.returnValue = "";
    }
  });

  // كل الاتصال بالسيرفر بقى رايح لـ Supabase عن طريق js/admin-backend.js
  const backend = window.MRBackend;
  function backendReady() {
    if (!backend) throw new Error("تعذر تحميل الاتصال بالسيرفر — اعمل تحديث للصفحة وحاول تاني");
    return backend;
  }

  async function saveSiteData(opts = {}) {
    const linkError = validateReelLinks(true);
    if (linkError) {
      showToast(linkError, true);
      return false;
    }
    const btn = opts.button;
    if (btn) btn.disabled = true;
    try {
      await backendReady().saveContent(siteData);
      markClean();
      showToast(opts.silent ? "تم الحفظ ✓" : "تم حفظ جميع التعديلات ونشرها على الموقع فوراً ✓");
      return true;
    } catch (err) {
      showToast(err.message, true);
      return false;
    } finally {
      if (btn) btn.disabled = false;
    }
  }

  async function refreshMediaLibrary() {
    const res = await backendReady().listMedia();
    mediaLib = { images: res.images || [], videos: res.videos || [] };
  }

  async function uploadSingleFile(file, kind) {
    const publicUrl = await backendReady().upload(file, kind);
    await refreshMediaLibrary();
    return publicUrl;
  }

  function moveInArray(arr, index, delta) {
    const next = index + delta;
    if (next < 0 || next >= arr.length) return false;
    const [item] = arr.splice(index, 1);
    arr.splice(next, 0, item);
    return true;
  }

  function confirmDelete(label) {
    return window.confirm(`تأكيد حذف: ${label}\n\nلا يمكن التراجع بعد الحفظ. متأكد؟`);
  }

  // ---- أزرار المحرّر (إغلاق/حفظ) الموحّدة لكل الأنواع ----
  const EDITOR_BTN_BASE =
    "border border-white/20 hover:border-[#ff5e1a] text-xs font-bold px-5 py-2 rounded-full text-[#e5dfd6] transition-colors";
  function editorCloseBtnClass(prefix) {
    return `${prefix}-close-editor shrink-0 border border-white/20 hover:border-[#ff5e1a] text-[11px] font-bold px-3 py-1.5 rounded-full text-[#e5dfd6] transition-colors`;
  }
  function editorActionsHtml(prefix) {
    return `
      <button type="button" class="${prefix}-close-editor ${EDITOR_BTN_BASE}">إغلاق المحرر</button>
      <button type="button" class="${prefix}-save-editor btn-orange text-xs font-bold px-6 py-2 rounded-full">حفظ التعديلات الآن</button>
    `;
  }
  // يربط أزرار الإغلاق/الحفظ لمحرّر واحد. closeFn يُصفّر الفهرس، saveMsg رسالة النجاح
  function bindEditorActions(prefix, closeFn, saveMsg) {
    adminContent.querySelectorAll(`.${prefix}-close-editor`).forEach((b) =>
      b.addEventListener("click", () => {
        closeFn();
        renderActiveTab();
        showToast("تم إغلاق المحرر — لسه محتاج تضغط حفظ لتثبيت أي تعديل");
      })
    );
    adminContent.querySelectorAll(`.${prefix}-save-editor`).forEach((b) =>
      b.addEventListener("click", async () => {
        const ok = await saveSiteData({ button: b, silent: true });
        if (ok) {
          closeFn();
          renderActiveTab();
          showToast(saveMsg);
        }
      })
    );
  }

  // يربط أزرار ↑/↓ لأي مصفوفة (ألبومات/باقات/لقطات/ريلز)
  function bindMoveButtons(prefix, getArr, getEditIdx, setEditIdx) {
    adminContent.querySelectorAll(`.${prefix}-move`).forEach((b) =>
      b.addEventListener("click", () => {
        const i = Number(b.getAttribute("data-idx"));
        const d = Number(b.getAttribute("data-dir"));
        if (moveInArray(getArr(), i, d)) {
          if (getEditIdx() === i) setEditIdx(i + d);
          markDirty();
          renderActiveTab();
        }
      })
    );
  }

  function getByPath(obj, pathStr) {
    return pathStr.split(".").reduce((acc, k) => (acc == null ? undefined : acc[k]), obj);
  }

  function setByPath(obj, pathStr, val) {
    const parts = pathStr.split(".");
    const last = parts.pop();
    let cur = obj;
    for (const k of parts) {
      if (cur[k] == null) cur[k] = {};
      cur = cur[k];
    }
    cur[last] = val;
  }

  function fieldText(label, pathStr, opts = {}) {
    const val = getByPath(siteData, pathStr) ?? "";
    const dirAttr = opts.ltr ? 'dir="ltr"' : "";
    const extraCls = opts.textarea ? "rows=\"3\"" : "";
    if (opts.textarea) {
      return `
        <div>
          <label class="block text-xs font-bold text-[#e5dfd6] mb-1.5">${esc(label)}</label>
          <textarea data-bind="${esc(pathStr)}" ${extraCls} ${dirAttr} class="editorial-input">${esc(val)}</textarea>
        </div>
      `;
    }
    return `
      <div>
        <label class="block text-xs font-bold text-[#e5dfd6] mb-1.5">${esc(label)}</label>
        <input data-bind="${esc(pathStr)}" type="${esc(opts.type || "text")}" value="${esc(val)}" ${dirAttr} class="editorial-input" />
      </div>
    `;
  }

  function fieldSelect(label, pathStr, options) {
    const val = getByPath(siteData, pathStr) ?? "";
    const list = [...new Set((options || []).filter(Boolean))];
    // لو القيمة الحالية مش من ضمن الخيارات، نضيفها عشان ما تختفيش
    if (val && !list.includes(val)) list.unshift(val);
    const optsHtml = list
      .map((o) => `<option value="${esc(o)}" ${o === val ? "selected" : ""}>${esc(o)}</option>`)
      .join("");
    return `
      <div>
        <label class="block text-xs font-bold text-[#e5dfd6] mb-1.5">${esc(label)}</label>
        <select data-bind="${esc(pathStr)}" class="editorial-input">
          <option value="">— اختر التصنيف —</option>
          ${optsHtml}
        </select>
        <input data-bind="${esc(pathStr)}" type="text" value="${esc(val)}" placeholder="أو اكتب تصنيفاً جديداً..." class="editorial-input text-[11px] mt-1.5" />
      </div>
    `;
  }

  function fieldMedia(label, pathStr, kind = "image", allowClear = false) {
    const val = getByPath(siteData, pathStr) || "";
    const preview = val
      ? kind === "video"
        ? `<video src="${esc(val)}" class="w-24 h-16 object-cover rounded bg-black border border-white/10" muted></video>`
        : `<img src="${esc(val)}" alt="" class="w-24 h-16 object-cover object-top rounded bg-black border border-white/10" />`
      : `<div class="w-24 h-16 rounded bg-black/50 border border-dashed border-white/15 flex items-center justify-center text-[10px] text-[#8a847c]">بدون ملف</div>`;

    return `
      <div class="bg-[#0b0a09] border border-white/10 rounded-lg p-3.5">
        <p class="text-xs font-bold text-[#e5dfd6] mb-2">${esc(label)}</p>
        <div class="flex flex-wrap items-center gap-3">
          ${preview}
          <div class="flex-1 min-w-[200px] space-y-2">
            <input data-bind="${esc(pathStr)}" type="text" dir="ltr" value="${esc(val)}" placeholder="${kind === "video" ? "videos/..." : "images/..."}" class="editorial-input text-[11px]" />
            <div class="flex flex-wrap gap-2">
              <label class="cursor-pointer px-3 py-1.5 text-[11px] font-bold bg-[#ff5e1a] text-black rounded-full">
                رفع من الجهاز
                <input type="file" accept="${kind === "video" ? "video/*" : "image/*"}" class="hidden media-quick-upload" data-target="${esc(pathStr)}" data-kind="${kind}" />
              </label>
              <button type="button" class="px-3 py-1.5 text-[11px] font-bold border border-white/20 hover:border-[#ff5e1a] rounded-full media-pick-btn" data-target="${esc(pathStr)}" data-kind="${kind}">
                اختيار من المكتبة
              </button>
              ${allowClear && val ? `<button type="button" class="px-3 py-1.5 text-[11px] font-bold border border-red-500/30 text-red-300 rounded-full media-clear-btn" data-target="${esc(pathStr)}">إزالة</button>` : ""}
            </div>
          </div>
        </div>
      </div>
    `;
  }

  // حقل لينك ريل إنستجرام — بديل رفع الفيديو، بدون مساحة ولا باندويدث
  function fieldInstagram(pathStr) {
    const val = getByPath(siteData, pathStr) || "";
    return `
      <div class="bg-[#0b0a09] border border-[#ff5e1a]/40 rounded-lg p-3.5">
        <p class="text-xs font-bold text-[#e5dfd6] mb-1">ريل من إنستجرام (بدل رفع الفيديو)</p>
        <p class="text-[11px] text-[#8a847c] mb-2">الصقي لينك الريل من إنستجرام. الموقع بيعرض كارت بصورة الغلاف وبيفتح الريل على إنستجرام في تاب جديد — مفيش فيديو مستضاف عندنا ولا iframe. اضغطي «اختبار الرابط» عشان نتأكد إنه ظاهر ونجيب صورة الغلاف منه.</p>
        <input data-bind="${esc(pathStr)}" type="text" dir="ltr" value="${esc(val)}" placeholder="https://www.instagram.com/reel/XXXXXXXXX/" class="editorial-input text-[11px] ig-url-input" data-ig-path="${esc(pathStr)}" />
        <div class="flex flex-wrap items-center gap-2 mt-2">
          <button type="button" class="px-3 py-1.5 text-[11px] font-bold border border-white/20 hover:border-[#ff5e1a] rounded-full ig-check-btn" data-ig-path="${esc(pathStr)}">اختبار الرابط</button>
          <button type="button" class="px-3 py-1.5 text-[11px] font-bold border border-red-500/30 text-red-300 rounded-full ig-clear-btn" data-ig-path="${esc(pathStr)}">مسح اللينك</button>
          <span class="text-[11px] font-bold ig-status" data-ig-status="${esc(pathStr)}"></span>
        </div>
        <p class="text-[11px] text-[#8a847c] mt-2">حساب المصور لازم يبقى <b>عام</b> — لو الحساب خاص، الريل مش هيظهر على الموقع.</p>
      </div>
    `;
  }

  // فحص روابط إنستجرام قبل الحفظ — يرجّع رسالة خطأ أو ""
  function validateReelLinks(normalize) {
    const items = (siteData.reelsSection && siteData.reelsSection.items) || [];
    const parse = window.MRUtil && window.MRUtil.parseInstagramUrl;
    for (let i = 0; i < items.length; i++) {
      const item = items[i] || {};
      const raw = String(item.igUrl || "").trim();
      if (!raw) continue;
      if (!parse) continue;
      const p = parse(raw);
      if (!p.ok) {
        return `لينك إنستجرام غير صالح في الريلز "${item.title || i + 1}": ${p.error}`;
      }
      if (normalize) item.igUrl = p.url;
    }
    return "";
  }

  function renderPanelCard(title, subtitle, bodyHtml, opts = {}) {
    const actionsHtml = opts.actions
      ? `<div class="flex flex-wrap items-center gap-2 mt-3">${opts.actions}</div>`
      : "";
    return `
      <section ${opts.markerId ? `id="${esc(opts.markerId)}"` : ""} class="bg-[#11100f] border ${opts.highlight ? "border-[#ff5e1a]/70 ring-1 ring-[#ff5e1a]/40" : "border-white/10"} rounded-xl p-5 sm:p-6 space-y-4${opts.highlight ? " animate-[pulseHighlight_1.1s_ease-in-out_2]" : ""}">
        <div class="border-b border-white/10 pb-3 flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 class="text-lg font-black text-white">${esc(title)}</h2>
            ${subtitle ? `<p class="text-xs text-[#9e978e] mt-1">${esc(subtitle)}</p>` : ""}
          </div>
          ${
            opts.closeBtn
              ? `<button type="button" class="${opts.closeBtn}" aria-label="إغلاق">✕ إغلاق</button>`
              : ""
          }
        </div>
        ${bodyHtml}
        ${actionsHtml}
      </section>
    `;
  }

  function scrollToEditor(markerId) {
    setTimeout(() => {
      const el = markerId ? document.getElementById(markerId) : null;
      const target = el || adminContent.querySelector("section:last-of-type");
      if (!target) return;
      try {
        target.scrollIntoView({ block: "start" });
      } catch {
        /* ignore */
      }
      const top = Math.max(0, target.getBoundingClientRect().top + window.scrollY - 80);
      window.scrollTo(0, top);
      document.documentElement.scrollTop = top;
      document.body.scrollTop = top;
    }, 80);
  }

  // =========================================================
  // TAB RENDERERS
  // =========================================================
  function renderGeneralTab() {
    const secLabels = [
      ["showHero", "الهيرو والكاميرا الـ 3D"],
      ["showStatement", "الجملة الافتتاحية أسفل الكاميرا"],
      ["showArchive", "قسم الأرشيف الدائري (THE Archive)"],
      ["showServices", "قسم التخصصات (ONE EYE. Every room.)"],
      ["showPackages", "قسم الباقات والأسعار (PACKAGES & pricing.)"],
      ["showPrints", "قسم صور Polaroids والفيديو (PICK A print.)"],
      ["showRawEdit", "قسم مقارنة الألوان (RAW vs FINAL)"],
      ["showReels", "مكتبة الفيديوهات (REELS & cinema.)"],
      ["showPhotographer", "قسم نبذة المصور والخدمات الـ 4"],
      ["showProcess", "خطوات العمل (FROM IDEA to impact.)"],
      ["showMarquee", "الشريط المتحرك (Marquee)"],
      ["showBooking", "قسم الحجز والواتساب"],
    ];

    const togglesHtml = secLabels
      .map(
        ([key, label]) => `
        <label class="flex items-center justify-between gap-3 bg-[#0b0a09] border border-white/10 rounded-lg px-4 py-3 cursor-pointer hover:border-[#ff5e1a]/50">
          <span class="text-xs font-bold text-white">${esc(label)}</span>
          <input type="checkbox" data-bind="sections.${key}" ${siteData.sections[key] !== false ? "checked" : ""} class="w-4 h-4 accent-[#ff5e1a]" />
        </label>
      `
      )
      .join("");

    return (
      renderPanelCard(
        "الهوية وبيانات التواصل",
        "عدّل اسم الموقع، رقم الواتساب المرتبط بنموذج الحجز، وحساب الإنستجرام.",
        `
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
          ${fieldText("عنوان الصفحة في المتصفح", "settings.siteTitle")}
          ${fieldText("نص زر الشريط العلوي", "settings.navCtaText")}
          ${fieldText("اسم البراند (عربي)", "settings.brandAr")}
          ${fieldText("الاسم الإنجليزي الجانبي", "settings.brandEn", { ltr: true })}
          ${fieldText("رقم الواتساب (بدون +، مثال: 201147134777)", "settings.whatsappNumber", { ltr: true })}
          ${fieldText("رقم الواتساب للعرض", "settings.whatsappDisplay", { ltr: true })}
          ${fieldText("اسم حساب الإنستجرام", "settings.instagramHandle", { ltr: true })}
          ${fieldText("رابط حساب الإنستجرام", "settings.instagramUrl", { ltr: true })}
        </div>
        `
      ) +
      renderPanelCard(
        "إظهار وإخفاء أقسام الموقع",
        "فعّل أو أخفِ أي قسم في الصفحة الرئيسية بضغطة واحدة.",
        `<div class="grid grid-cols-1 sm:grid-cols-2 gap-3">${togglesHtml}</div>`
      )
    );
  }

  function renderHeroTab() {
    return (
      renderPanelCard(
        "قسم الواجهة الرئيسية (Hero) والكاميرا الـ 3D",
        "تحكّم في نصوص الواجهة وصورة البداية التي تدخل شاشة الكاميرا عند التمرير.",
        `
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
          ${fieldText("النص المائل بالبرتقالي", "hero.scriptName", { ltr: true })}
          ${fieldText("الكلمة العريضة الكبيرة", "hero.displayTitle", { ltr: true })}
          ${fieldText("عبارة الزاوية العلوية", "hero.cornerTag", { ltr: true })}
          ${fieldText("نص التوجيه أسفل الهيرو", "hero.scrollPrompt")}
        </div>
        <div class="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
          ${fieldMedia("صورة الواجهة وشاشة الكاميرا", "hero.heroImage", "image")}
          ${fieldMedia("صورة الكاميرا الخلفية", "hero.cameraImage", "image")}
        </div>
        `
      ) +
      renderPanelCard(
        "الجملة الافتتاحية أسفل الكاميرا",
        "النص الكبير الذي يحتوي على الصورتين الدائريتين أسفل الهيرو.",
        `
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
          ${fieldText("الجزء الأول من الجملة", "statement.textPart1")}
          ${fieldText("الكلمة المميزة باللون البرتقالي", "statement.highlightWord")}
          ${fieldText("الجزء الأوسط", "statement.textPart2")}
          ${fieldText("الجزء الأخير", "statement.textPart3")}
        </div>
        <div class="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
          ${fieldMedia("الصورة الدائرية الأولى", "statement.pillImage1", "image")}
          ${fieldMedia("الصورة الدائرية الثانية", "statement.pillImage2", "image")}
        </div>
        `
      )
    );
  }

  function renderAlbumsTab() {
    const headerCard = renderPanelCard(
      "عناوين قسمي الأرشيف والتخصصات",
      "الألبومات بالأسفل تغذي قسم THE Archive وقسم ONE EYE. Every room. معاً.",
      `
      <div class="grid grid-cols-1 sm:grid-cols-3 gap-4">
        ${fieldText("عنوان الأرشيف (رئيسي)", "archiveHeader.headingMain", { ltr: true })}
        ${fieldText("عنوان الأرشيف (مائل)", "archiveHeader.headingAccent", { ltr: true })}
        ${fieldText("وصف الأرشيف", "archiveHeader.subtitle")}
        ${fieldText("عنوان التخصصات (رئيسي)", "servicesHeader.headingMain", { ltr: true })}
        ${fieldText("عنوان التخصصات (مائل)", "servicesHeader.headingAccent", { ltr: true })}
        ${fieldText("وصف التخصصات", "servicesHeader.subtitle")}
      </div>
      `
    );

    const listRows = siteData.albums
      .map(
        (alb, idx) => `
      <div class="bg-[#0b0a09] border ${editingAlbumIdx === idx ? "border-[#ff5e1a]" : "border-white/10"} rounded-xl p-4 flex flex-wrap items-center justify-between gap-3">
        <div class="flex items-center gap-3 min-w-0">
          <img src="${esc(alb.src)}" alt="" class="w-16 h-14 object-cover object-top rounded bg-black border border-white/10 shrink-0" />
          <div class="min-w-0">
            <p class="text-[11px] font-bold text-[#ff5e1a]">${esc(alb.code)} / ${esc(alb.cat)} ${alb.visible === false ? "(مخفي)" : ""}</p>
            <p class="text-sm font-extrabold text-white truncate">${esc(alb.title)}</p>
            <p class="text-[11px] text-[#8a847c]">${(alb.album || []).length} صورة ${alb.videoSrc ? "• مرتبط بفيديو" : "• صور فقط"}</p>
          </div>
        </div>
        <div class="flex flex-wrap items-center gap-1.5">
          <button type="button" class="px-2.5 py-1 text-[11px] border border-white/15 rounded hover:border-[#ff5e1a] alb-move" data-idx="${idx}" data-dir="-1">↑</button>
          <button type="button" class="px-2.5 py-1 text-[11px] border border-white/15 rounded hover:border-[#ff5e1a] alb-move" data-idx="${idx}" data-dir="1">↓</button>
          <button type="button" class="px-3 py-1 text-[11px] font-bold bg-[#ff5e1a] text-black rounded-full alb-edit" data-idx="${idx}">${editingAlbumIdx === idx ? "إغلاق" : "تعديل الصور والفيديو"}</button>
          <button type="button" class="px-2.5 py-1 text-[11px] border border-red-500/30 text-red-300 rounded-full alb-del" data-idx="${idx}">حذف</button>
        </div>
      </div>
    `
      )
      .join("");

    let editorHtml = "";
    if (editingAlbumIdx !== null && siteData.albums[editingAlbumIdx]) {
      const i = editingAlbumIdx;
      const alb = siteData.albums[i];
      const photosGrid = (alb.album || [])
        .map(
          (pUrl, pIdx) => `
        <div class="relative group bg-black rounded-lg overflow-hidden border border-white/10 aspect-[4/3]">
          <img src="${esc(pUrl)}" alt="" class="w-full h-full object-cover object-top" />
          <div class="absolute inset-x-0 bottom-0 bg-black/80 px-2 py-1 flex items-center justify-between gap-1">
            <div class="flex gap-1">
              <button type="button" class="text-[10px] px-1.5 bg-white/10 rounded alb-ph-move" data-alb="${i}" data-p="${pIdx}" data-dir="-1">→</button>
              <button type="button" class="text-[10px] px-1.5 bg-white/10 rounded alb-ph-move" data-alb="${i}" data-p="${pIdx}" data-dir="1">←</button>
            </div>
            <button type="button" class="text-[10px] text-red-300 font-bold alb-ph-del" data-alb="${i}" data-p="${pIdx}">حذف</button>
          </div>
        </div>
      `
        )
        .join("");

      editorHtml = renderPanelCard(
        `تعديل ألبوم: ${alb.title}`,
        "ارفع صوراً متعددة دفعة واحدة أو اختر من المكتبة، ويمكنك أيضاً ربط فيديو بالألبوم.",
        `
        <div class="grid grid-cols-1 sm:grid-cols-3 gap-4">
          ${fieldText("الكود", `albums.${i}.code`, { ltr: true })}
          ${fieldSelect("التصنيف", `albums.${i}.cat`, [
            ...siteData.albums.map((a) => a.cat),
            ...((siteData.reelsSection && siteData.reelsSection.categories) || []),
          ])}
          ${fieldText("عنوان الألبوم", `albums.${i}.title`)}
        </div>
        <label class="inline-flex items-center gap-2 text-xs font-bold text-white cursor-pointer">
          <input type="checkbox" data-bind="albums.${i}.visible" ${alb.visible !== false ? "checked" : ""} class="w-4 h-4 accent-[#ff5e1a]" />
          إظهار هذا الألبوم في الموقع
        </label>
        <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
          ${fieldMedia("صورة الغلاف الرئيسية", `albums.${i}.src`, "image")}
          ${fieldMedia("فيديو الألبوم (اختياري)", `albums.${i}.videoSrc`, "video", true)}
        </div>
        <div class="border-t border-white/10 pt-4 space-y-3">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <p class="text-xs font-bold text-white">صور داخل الألبوم (${(alb.album || []).length})</p>
            <div class="flex flex-wrap gap-2">
              <label class="btn-orange text-[11px] px-4 py-1.5 rounded-full cursor-pointer">
                + رفع عدة صور
                <input type="file" accept="image/*" multiple class="hidden alb-multi-upload" data-alb="${i}" />
              </label>
              <button type="button" class="px-4 py-1.5 text-[11px] font-bold border border-white/20 hover:border-[#ff5e1a] rounded-full alb-add-from-lib" data-alb="${i}">
                + إضافة من المكتبة
              </button>
            </div>
          </div>
          <div class="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-5 gap-3">${photosGrid}</div>
        </div>
        `,
        {
          markerId: "album-editor",
          highlight: true,
          closeBtn: editorCloseBtnClass("alb"),
          actions: editorActionsHtml("alb"),
        }
      );
    }

    return (
      headerCard +
      editorHtml +
      renderPanelCard(
        `قائمة الألبومات (${siteData.albums.length})`,
        "رتّب الألبومات أو أضف ألبوماً جديداً — محرر الألبوم المفتوح يظهر بالأعلى مباشرة.",
        `
        <div class="flex justify-end">
          <button type="button" id="add-album-btn" class="btn-orange text-xs px-5 py-2 rounded-full">+ إضافة ألبوم جديد</button>
        </div>
        <div class="space-y-3">${listRows}</div>
        `
      )
    );
  }

  function renderPackagesTab() {
    const pkgH = siteData.packagesHeader || {};
    const pkgs = siteData.packages || [];

    const headerCard = renderPanelCard(
      "عناوين قسم الباقات",
      "هذه النصوص تظهر فوق كروت الباقات في الموقع.",
      `
      <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
        ${fieldText("النص العلوي الصغير", "packagesHeader.eyebrow")}
        ${fieldText("العنوان الرئيسي", "packagesHeader.headingMain", { ltr: true })}
        ${fieldText("الكلمة المائلة", "packagesHeader.headingAccent", { ltr: true })}
        ${fieldText("النص التوضيحي", "packagesHeader.subtitle")}
      </div>
      `
    );

    const listRows = pkgs
      .map(
        (p, idx) => `
      <div class="bg-[#0b0a09] border ${editingPackageIdx === idx ? "border-[#ff5e1a]" : "border-white/10"} rounded-xl p-4 flex flex-wrap items-center justify-between gap-3">
        <div class="flex items-center gap-3 min-w-0">
          <div class="w-12 h-12 rounded-lg bg-[#ff5e1a]/10 border border-[#ff5e1a]/40 flex items-center justify-center text-[#ff5e1a] font-black shrink-0">${esc((p.price || "-").toString().slice(0, 6))}</div>
          <div class="min-w-0">
            <p class="text-sm font-extrabold text-white truncate">${esc(p.name)} ${p.visible === false ? "(مخفي)" : ""}</p>
            <p class="text-[11px] text-[#ff5e1a]">${esc(p.currency || "")} • ${(p.features || []).length} مميزة ${p.badge ? "• " + esc(p.badge) : ""}</p>
          </div>
        </div>
        <div class="flex flex-wrap items-center gap-1.5">
          <button type="button" class="px-2.5 py-1 text-[11px] border border-white/15 rounded pkg-move" data-idx="${idx}" data-dir="-1">↑</button>
          <button type="button" class="px-2.5 py-1 text-[11px] border border-white/15 rounded pkg-move" data-idx="${idx}" data-dir="1">↓</button>
          <button type="button" class="px-3 py-1 text-[11px] font-bold bg-[#ff5e1a] text-black rounded-full pkg-edit" data-idx="${idx}">${editingPackageIdx === idx ? "إغلاق" : "تعديل"}</button>
          <button type="button" class="px-2.5 py-1 text-[11px] border border-red-500/30 text-red-300 rounded-full pkg-del" data-idx="${idx}">حذف</button>
        </div>
      </div>
    `
      )
      .join("");

    let editorHtml = "";
    if (editingPackageIdx !== null && pkgs[editingPackageIdx]) {
      const i = editingPackageIdx;
      const item = pkgs[i];
      const featsRows = (item.features || [])
        .map(
          (f, fi) => `
        <div class="flex items-center gap-2">
          <input data-bind="packages.${i}.features.${fi}" type="text" value="${esc(f)}" class="editorial-input" />
          <button type="button" class="pkg-feat-del px-3 py-2 text-xs border border-red-500/30 text-red-300 rounded" data-pkg="${i}" data-f="${fi}">حذف</button>
        </div>
      `
        )
        .join("");

      editorHtml = renderPanelCard(
        `تعديل باقة: ${item.name}`,
        "عدّل الاسم والسعر وقائمة المميزات وزر الحجز.",
        `
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
          ${fieldText("اسم الباقة", `packages.${i}.name`)}
          ${fieldText("الشارة الترويجية (اختياري، مثال: الأكثر طلباً)", `packages.${i}.badge`)}
          ${fieldText("السعر (أرقام فقط)", `packages.${i}.price`, { ltr: true })}
          ${fieldText("العملة (مثال: ج.م)", `packages.${i}.currency`)}
          ${fieldText("نص زر الحجز (اتركه فاضي لإخفائه)", `packages.${i}.ctaText`)}
          ${fieldText("رابط زر الحجز (مثال: #booking)", `packages.${i}.ctaHref`, { ltr: true })}
        </div>
        <label class="inline-flex items-center gap-2 text-xs font-bold text-white cursor-pointer">
          <input type="checkbox" data-bind="packages.${i}.visible" ${item.visible !== false ? "checked" : ""} class="w-4 h-4 accent-[#ff5e1a]" />
          إظهار هذه الباقة في الموقع
        </label>
        <div class="border-t border-white/10 pt-4 space-y-3">
          <div class="flex items-center justify-between">
            <p class="text-xs font-bold text-white">مميزات الباقة (${(item.features || []).length})</p>
            <button type="button" id="add-pkg-feat-btn" class="px-3 py-1 text-[11px] font-bold bg-[#ff5e1a] text-black rounded-full" data-pkg="${i}">+ إضافة مميزة</button>
          </div>
          <div class="space-y-2">${featsRows || '<p class="text-xs text-[#8a847c]">لا توجد مميزات بعد — اضغط "إضافة مميزة".</p>'}</div>
        </div>
        `,
        {
          markerId: "package-editor",
          highlight: true,
          closeBtn: editorCloseBtnClass("pkg"),
          actions: editorActionsHtml("pkg"),
        }
      );
    }

    return (
      headerCard +
      editorHtml +
      renderPanelCard(
        `قائمة الباقات (${pkgs.length})`,
        "رتّب الباقات أو أضف باقة جديدة — محرر الباقة المفتوح يظهر بالأعلى مباشرة.",
        `
        <div class="flex justify-end">
          <button type="button" id="add-package-btn" class="btn-orange text-xs px-5 py-2 rounded-full">+ إضافة باقة جديدة</button>
        </div>
        <div class="space-y-3">${listRows || '<p class="text-xs text-[#8a847c]">لا توجد باقات بعد.</p>'}</div>
        `
      )
    );
  }

  function renderPrintsTab() {
    const headerCard = renderPanelCard(
      "إعدادات قسم PICK A print.",
      "كل صورة في هذا القسم تفتح الفيديو الخاص بها وحدها عند الضغط عليها.",
      `
      <div class="grid grid-cols-1 sm:grid-cols-3 gap-4">
        ${fieldText("العنوان الرئيسي", "prints.headingMain", { ltr: true })}
        ${fieldText("الكلمة المائلة", "prints.headingAccent", { ltr: true })}
        ${fieldText("النص التوضيحي", "prints.subtitle")}
      </div>
      `
    );

    const rows = siteData.prints.items
      .map(
        (item, idx) => `
      <div class="bg-[#0b0a09] border ${editingPrintIdx === idx ? "border-[#ff5e1a]" : "border-white/10"} rounded-xl p-4 flex flex-wrap items-center justify-between gap-3">
        <div class="flex items-center gap-3 min-w-0">
          <img src="${esc(item.thumb)}" alt="" class="w-14 h-14 object-cover object-top rounded bg-black border border-white/10 shrink-0" />
          <div class="min-w-0">
            <p class="text-sm font-extrabold text-white truncate">${esc(item.title)} ${item.visible === false ? "(مخفي)" : ""}</p>
            <p class="text-[11px] text-[#ff5e1a]">${esc(item.cat)} • ${esc(item.views)}</p>
          </div>
        </div>
        <div class="flex flex-wrap items-center gap-1.5">
          <button type="button" class="px-2.5 py-1 text-[11px] border border-white/15 rounded prn-move" data-idx="${idx}" data-dir="-1">↑</button>
          <button type="button" class="px-2.5 py-1 text-[11px] border border-white/15 rounded prn-move" data-idx="${idx}" data-dir="1">↓</button>
          <button type="button" class="px-3 py-1 text-[11px] font-bold bg-[#ff5e1a] text-black rounded-full prn-edit" data-idx="${idx}">${editingPrintIdx === idx ? "إغلاق" : "تعديل"}</button>
          <button type="button" class="px-2.5 py-1 text-[11px] border border-red-500/30 text-red-300 rounded-full prn-del" data-idx="${idx}">حذف</button>
        </div>
      </div>
    `
      )
      .join("");

    let editorHtml = "";
    if (editingPrintIdx !== null && siteData.prints.items[editingPrintIdx]) {
      const i = editingPrintIdx;
      const item = siteData.prints.items[i];
      editorHtml = renderPanelCard(
        `تعديل لقطة Polaroid: ${item.title}`,
        "اختر الصورة الظاهرة على الكارت والفيديو الذي يفتح عند الضغط عليها.",
        `
        <div class="grid grid-cols-1 sm:grid-cols-3 gap-4">
          ${fieldText("العنوان", `prints.items.${i}.title`)}
          ${fieldSelect("التصنيف", `prints.items.${i}.cat`, [
            ...siteData.prints.items.map((p) => p.cat),
            ...((siteData.reelsSection && siteData.reelsSection.categories) || []),
          ])}
          ${fieldText("عدد المشاهدات", `prints.items.${i}.views`)}
        </div>
        <label class="inline-flex items-center gap-2 text-xs font-bold text-white cursor-pointer">
          <input type="checkbox" data-bind="prints.items.${i}.visible" ${item.visible !== false ? "checked" : ""} class="w-4 h-4 accent-[#ff5e1a]" />
          إظهار اللقطة في القسم
        </label>
        <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
          ${fieldMedia("الصورة المعروضة", `prints.items.${i}.thumb`, "image")}
          ${fieldMedia("الفيديو الخاص بالصورة", `prints.items.${i}.video`, "video")}
        </div>
        `,
        {
          markerId: "print-editor",
          highlight: true,
          closeBtn: editorCloseBtnClass("prn"),
          actions: editorActionsHtml("prn"),
        }
      );
    }

    return (
      headerCard +
      editorHtml +
      renderPanelCard(
        `اللقطات المعروضة (${siteData.prints.items.length})`,
        "يظهر أول 12 عنصر مفعل على الديسكتوب و8 على الموبايل في صفين متدرجين — محرر اللقطة المفتوح يظهر بالأعلى.",
        `
        <div class="flex justify-end">
          <button type="button" id="add-print-btn" class="btn-orange text-xs px-5 py-2 rounded-full">+ إضافة لقطة جديدة</button>
        </div>
        <div class="space-y-3">${rows}</div>
        `
      )
    );
  }

  function renderReelsTab() {
    const headerCard = renderPanelCard(
      "إعدادات قسم REELS & cinema.",
      "عدّل عناوين وتصنيفات مكتبة الفيديوهات.",
      `
      <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
        ${fieldText("العنوان العلوي الصغير", "reelsSection.eyebrow", { ltr: true })}
        ${fieldText("النص التوضيحي", "reelsSection.subtitle")}
        ${fieldText("العنوان الرئيسي", "reelsSection.headingMain", { ltr: true })}
        ${fieldText("الكلمة المائلة", "reelsSection.headingAccent", { ltr: true })}
      </div>
      `
    );

    const q = reelFilterQuery.trim().toLowerCase();
    const filtered = siteData.reelsSection.items
      .map((item, idx) => ({ item, idx }))
      .filter(({ item }) => !q || item.title.toLowerCase().includes(q) || item.cat.toLowerCase().includes(q));

    const rows = filtered
      .map(
        ({ item, idx }) => `
      <div class="bg-[#0b0a09] border ${editingReelIdx === idx ? "border-[#ff5e1a]" : "border-white/10"} rounded-xl p-3.5 flex flex-wrap items-center justify-between gap-3">
        <div class="flex items-center gap-3 min-w-0">
          ${
            item.thumb
              ? `<img src="${esc(item.thumb)}" alt="" class="w-12 h-16 object-cover object-top rounded bg-black border border-white/10 shrink-0" />`
              : `<div class="w-12 h-16 rounded bg-black border border-dashed border-white/15 flex items-center justify-center text-[9px] text-[#ff5e1a] shrink-0">IG</div>`
          }
          <div class="min-w-0">
            <p class="text-sm font-extrabold text-white truncate">${esc(item.title)} ${item.visible === false ? "(مخفي)" : ""}</p>
            <p class="text-[11px] text-[#ff5e1a]">${esc(item.cat)} • ${esc(item.views)}</p>
            ${item.igUrl ? `<p class="text-[10px] text-emerald-400 font-bold truncate" dir="ltr">Instagram: ${esc(item.igUrl)}</p>` : ""}
          </div>
        </div>
        <div class="flex flex-wrap items-center gap-1.5">
          <button type="button" class="px-2.5 py-1 text-[11px] border border-white/15 rounded reel-move" data-idx="${idx}" data-dir="-1">↑</button>
          <button type="button" class="px-2.5 py-1 text-[11px] border border-white/15 rounded reel-move" data-idx="${idx}" data-dir="1">↓</button>
          <button type="button" class="px-3 py-1 text-[11px] font-bold bg-[#ff5e1a] text-black rounded-full reel-edit" data-idx="${idx}">${editingReelIdx === idx ? "إغلاق" : "تعديل"}</button>
          <button type="button" class="px-2.5 py-1 text-[11px] border border-red-500/30 text-red-300 rounded-full reel-del" data-idx="${idx}">حذف</button>
        </div>
      </div>
    `
      )
      .join("");

    let editorHtml = "";
    if (editingReelIdx !== null && siteData.reelsSection.items[editingReelIdx]) {
      const i = editingReelIdx;
      const item = siteData.reelsSection.items[i];
      const catOptions = siteData.reelsSection.categories
        .map((c) => `<option value="${esc(c)}" ${item.cat === c ? "selected" : ""}>${esc(c)}</option>`)
        .join("");

      editorHtml = renderPanelCard(
        `تعديل فيديو Reel: ${item.title}`,
        "ارفع فيديو جديد، أو الصقي لينك ريل من إنستجرام بدل الرفع.",
        `
        <div class="grid grid-cols-1 sm:grid-cols-3 gap-4">
          ${fieldText("عنوان الفيديو", `reelsSection.items.${i}.title`)}
          <div>
            <label class="block text-xs font-bold text-[#e5dfd6] mb-1.5">التصنيف</label>
            <select data-bind="reelsSection.items.${i}.cat" class="editorial-input">${catOptions}</select>
          </div>
          ${fieldText("المشاهدات", `reelsSection.items.${i}.views`)}
        </div>
        <label class="inline-flex items-center gap-2 text-xs font-bold text-white cursor-pointer">
          <input type="checkbox" data-bind="reelsSection.items.${i}.visible" ${item.visible !== false ? "checked" : ""} class="w-4 h-4 accent-[#ff5e1a]" />
          إظهار الفيديو في الموقع
        </label>
        <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
          ${fieldMedia("صورة الغلاف", `reelsSection.items.${i}.thumb`, "image")}
          ${fieldMedia("ملف الفيديو (MP4)", `reelsSection.items.${i}.video`, "video", true)}
        </div>
        ${fieldInstagram(`reelsSection.items.${i}.igUrl`)}
        `,
        {
          markerId: "reel-editor",
          highlight: true,
          closeBtn: editorCloseBtnClass("reel"),
          actions: editorActionsHtml("reel"),
        }
      );
    }

    return (
      headerCard +
      editorHtml +
      renderPanelCard(
        `الفيديوهات (${siteData.reelsSection.items.length})`,
        "ابحث أو أضف فيديو Reel جديد للموقع.",
        `
        <div class="flex flex-wrap items-center justify-between gap-3">
          <input id="reel-admin-search" type="text" value="${esc(reelFilterQuery)}" placeholder="ابحث بعنوان الفيديو أو التصنيف..." class="editorial-input max-w-xs" />
          <button type="button" id="add-reel-btn" class="btn-orange text-xs px-5 py-2 rounded-full">+ إضافة ريلز جديد</button>
        </div>
        <div class="space-y-2.5 max-h-[520px] overflow-y-auto pr-1">${rows}</div>
        `
      )
    );
  }

  function renderStoryTab() {
    const albumOpts = siteData.albums
      .map((a, idx) => `<option value="${idx}" ${Number(siteData.rawEdit.defaultIndex) === idx ? "selected" : ""}>${esc(a.code)} — ${esc(a.cat)}</option>`)
      .join("");

    const pillarsHtml = siteData.photographer.pillars
      .map(
        (p, i) => `
      <div class="bg-[#0b0a09] border border-white/10 rounded-lg p-4 space-y-3">
        <p class="text-xs font-bold text-[#ff5e1a]">بطاقة الخدمة #${i + 1}</p>
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
          ${fieldText("الرقم", `photographer.pillars.${i}.num`, { ltr: true })}
          ${fieldText("العنوان", `photographer.pillars.${i}.title`, { ltr: true })}
        </div>
        ${fieldText("الوصف", `photographer.pillars.${i}.desc`, { textarea: true })}
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
          ${fieldText("نص الرابط (اختياري)", `photographer.pillars.${i}.ctaText`)}
          ${fieldText("عنوان الرابط (مثال: #booking)", `photographer.pillars.${i}.ctaHref`, { ltr: true })}
        </div>
      </div>
    `
      )
      .join("");

    const stepsHtml = siteData.process.steps
      .map(
        (st, i) => `
      <div class="bg-[#0b0a09] border border-white/10 rounded-lg p-4 space-y-3">
        <p class="text-xs font-bold text-[#ff5e1a]">الخطوة #${i + 1}</p>
        ${fieldText("الشارة", `process.steps.${i}.badge`)}
        ${fieldText("العنوان", `process.steps.${i}.title`)}
        ${fieldText("الوصف", `process.steps.${i}.desc`, { textarea: true })}
      </div>
    `
      )
      .join("");

    const marqueeRows = (siteData.process.marqueeItems || [])
      .map(
        (txt, i) => `
      <div class="flex items-center gap-2">
        <input data-bind="process.marqueeItems.${i}" type="text" dir="ltr" value="${esc(txt)}" class="editorial-input" />
        <button type="button" class="px-3 py-2 text-xs border border-red-500/30 text-red-300 rounded marq-del" data-idx="${i}">حذف</button>
      </div>
    `
      )
      .join("");

    return (
      renderPanelCard(
        "مقارنة RAW vs FINAL GRADE",
        "تحكّم في عناوين المقارنة والألبوم الافتراضي الظاهر أولاً.",
        `
        <div class="grid grid-cols-1 sm:grid-cols-3 gap-4">
          ${fieldText("العنوان الرئيسي", "rawEdit.headingMain", { ltr: true })}
          ${fieldText("الكلمة المائلة", "rawEdit.headingAccent", { ltr: true })}
          <div>
            <label class="block text-xs font-bold text-[#e5dfd6] mb-1.5">الألبوم الافتراضي</label>
            <select data-bind="rawEdit.defaultIndex" data-num="1" class="editorial-input">${albumOpts}</select>
          </div>
          ${fieldText("شارة قبل التعديل", "rawEdit.rawLabel", { ltr: true })}
          ${fieldText("شارة بعد التعديل", "rawEdit.finalLabel", { ltr: true })}
        </div>
        `
      ) +
      renderPanelCard(
        "قسم المصور والخدمات الأربعة",
        "عدّل صورة المصور الخلفية والعناوين والأعمدة الأربعة.",
        `
        <div class="grid grid-cols-1 sm:grid-cols-3 gap-4">
          ${fieldText("العنوان العلوي", "photographer.eyebrow", { ltr: true })}
          ${fieldText("السطر الأول", "photographer.headlineLine1")}
          ${fieldText("السطر المميز", "photographer.headlineAccent")}
        </div>
        ${fieldMedia("صورة المصور الخلفية", "photographer.image", "image")}
        <div class="grid grid-cols-1 md:grid-cols-2 gap-4">${pillarsHtml}</div>
        `
      ) +
      renderPanelCard(
        "خطوات العمل والشريط المتحرك (Marquee)",
        "عدّل البطاقات الثلاث وعبارات الشريط البرتقالي المتحرك.",
        `
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
          ${fieldText("العنوان الرئيسي", "process.headingMain", { ltr: true })}
          ${fieldText("الكلمة المائلة", "process.headingAccent", { ltr: true })}
        </div>
        <div class="grid grid-cols-1 md:grid-cols-3 gap-4">${stepsHtml}</div>
        <div class="border-t border-white/10 pt-4 space-y-3">
          <div class="flex items-center justify-between">
            <p class="text-xs font-bold text-white">عبارات الشريط المتحرك</p>
            <button type="button" id="add-marq-btn" class="px-3 py-1 text-[11px] font-bold bg-[#ff5e1a] text-black rounded-full">+ إضافة عبارة</button>
          </div>
          <div class="space-y-2">${marqueeRows}</div>
        </div>
        `
      )
    );
  }

  function renderBookingTab() {
    const typesHtml = (siteData.booking.sessionTypes || [])
      .map(
        (t, i) => `
      <div class="flex items-center gap-2">
        <input data-bind="booking.sessionTypes.${i}" type="text" value="${esc(t)}" class="editorial-input" />
        <button type="button" class="px-3 py-2 text-xs border border-red-500/30 text-red-300 rounded sess-del" data-idx="${i}">حذف</button>
      </div>
    `
      )
      .join("");

    return (
      renderPanelCard(
        "قسم الحجز والتواصل بالواتساب",
        "عدّل نصوص الحجز وأنواع الجلسات التي يختار منها العميل.",
        `
        <div class="grid grid-cols-1 sm:grid-cols-3 gap-4">
          ${fieldText("السطر الأول", "booking.headingLine1", { ltr: true })}
          ${fieldText("السطر الثاني", "booking.headingLine2", { ltr: true })}
          ${fieldText("الكلمة المائلة", "booking.headingAccent", { ltr: true })}
        </div>
        ${fieldText("النص الوصفي", "booking.description", { textarea: true })}
        <div class="grid grid-cols-1 sm:grid-cols-3 gap-4">
          ${fieldText("نص زر الإرسال", "booking.submitText")}
          ${fieldText("عنوان رسالة النجاح", "booking.successTitle")}
          ${fieldText("وصف رسالة النجاح", "booking.successDesc")}
        </div>
        <div class="border-t border-white/10 pt-4 space-y-3">
          <div class="flex items-center justify-between">
            <p class="text-xs font-bold text-white">أنواع الجلسات في القائمة المنسدلة</p>
            <button type="button" id="add-sess-btn" class="px-3 py-1 text-[11px] font-bold bg-[#ff5e1a] text-black rounded-full">+ إضافة نوع</button>
          </div>
          <div class="space-y-2">${typesHtml}</div>
        </div>
        `
      ) +
      renderPanelCard(
        "الفوتر العملاق (Footer)",
        "الشعار الختامي أسفل الصفحة وحقوق النشر.",
        `
        <div class="grid grid-cols-1 sm:grid-cols-3 gap-4">
          ${fieldText("النص المائل بالبرتقالي", "footer.scriptName", { ltr: true })}
          ${fieldText("الكلمة العريضة الكبيرة", "footer.displayTitle", { ltr: true })}
          ${fieldText("سطر الحقوق", "footer.copyright")}
        </div>
        `
      )
    );
  }

  function renderMediaTab() {
    const isUploaded = (p) => String(p).indexOf("/storage/v1/object/public/") !== -1;
    const uploadedImgs = mediaLib.images.filter(isUploaded);
    const uploadedVids = mediaLib.videos.filter(isUploaded);

    const uploadedHtml =
      uploadedImgs.length + uploadedVids.length === 0
        ? `<p class="text-xs text-[#8a847c]">لم ترفع ملفات إضافية على السيرفر حتى الآن. الملفات الأساسية في images/ وvideos/ متاحة تلقائياً في المكتبة.</p>`
        : `<div class="grid grid-cols-2 sm:grid-cols-4 gap-3">
            ${uploadedImgs
              .map(
                (p) => `
              <div class="bg-[#0b0a09] border border-white/10 rounded-lg p-2 space-y-2">
                <img src="${esc(p)}" alt="" class="w-full h-24 object-cover object-top rounded" />
                <div class="flex items-center justify-between gap-1">
                  <span class="text-[10px] text-[#9e978e] truncate" dir="ltr">${esc(p.split("/").pop())}</span>
                  <button type="button" class="text-[10px] text-red-300 font-bold lib-del" data-path="${esc(p)}">حذف</button>
                </div>
              </div>`
              )
              .join("")}
            ${uploadedVids
              .map(
                (p) => `
              <div class="bg-[#0b0a09] border border-white/10 rounded-lg p-2 space-y-2">
                <video src="${esc(p)}" class="w-full h-24 object-cover rounded bg-black" muted controls></video>
                <div class="flex items-center justify-between gap-1">
                  <span class="text-[10px] text-[#9e978e] truncate" dir="ltr">${esc(p.split("/").pop())}</span>
                  <button type="button" class="text-[10px] text-red-300 font-bold lib-del" data-path="${esc(p)}">حذف</button>
                </div>
              </div>`
              )
              .join("")}
          </div>`;

    return (
      renderPanelCard(
        "رفع وإدارة الملفات الجديدة",
        `المكتبة الكاملة تضم حالياً ${mediaLib.images.length} صورة و ${mediaLib.videos.length} فيديو جاهزة للاستخدام في أي قسم.`,
        `
        <div class="flex flex-wrap gap-3">
          <label class="btn-orange text-xs px-5 py-2.5 rounded-full cursor-pointer">
            + رفع صور للمكتبة
            <input type="file" accept="image/*" multiple class="hidden lib-direct-upload" data-kind="image" />
          </label>
          <label class="border border-white/20 hover:border-[#ff5e1a] text-xs px-5 py-2.5 rounded-full cursor-pointer">
            + رفع فيديو (MP4)
            <input type="file" accept="video/*" class="hidden lib-direct-upload" data-kind="video" />
          </label>
        </div>
        ${uploadedHtml}
        `
      ) +
      renderPanelCard(
        "النسخ الاحتياطي واستيراد البيانات",
        "احتفظ بنسخة من إعدادات الموقع أو استعدها في أي وقت.",
        `
        <div class="flex flex-wrap gap-3">
          <button type="button" id="export-json-btn" class="border border-[#ff5e1a]/60 text-[#ff5e1a] hover:bg-[#ff5e1a] hover:text-black text-xs font-bold px-5 py-2.5 rounded-full transition-colors">
            تحميل نسخة احتياطية (JSON)
          </button>
          <label class="border border-white/20 hover:border-white text-xs font-bold px-5 py-2.5 rounded-full cursor-pointer">
            استيراد ملف بيانات
            <input id="import-json-input" type="file" accept="application/json" class="hidden" />
          </label>
        </div>
        `
      ) +
      renderPanelCard(
        "تغيير كلمة مرور لوحة التحكم",
        "غيّر كلمة المرور هنا — بعد التغيير هتحتاج تسجّل دخول من جديد.",
        `
        <form id="change-pw-form" class="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
          <div>
            <label class="block text-xs font-bold text-[#e5dfd6] mb-1.5">كلمة المرور الحالية</label>
            <input id="cur-pw" type="password" required autocomplete="current-password" class="editorial-input" />
          </div>
          <div>
            <label class="block text-xs font-bold text-[#e5dfd6] mb-1.5">كلمة المرور الجديدة (8 أحرف+)</label>
            <input id="new-pw" type="password" required minlength="8" autocomplete="new-password" class="editorial-input" />
          </div>
          <button type="submit" class="btn-orange py-3 text-xs rounded-full">تحديث كلمة المرور</button>
        </form>
        `
      )
    );
  }

  // =========================================================
  // RENDER & EVENT WIRING
  // =========================================================
  function renderActiveTab() {
    document.querySelectorAll(".admin-tab-btn").forEach((btn) => {
      const isCur = btn.getAttribute("data-tab") === activeTab;
      btn.className = `admin-tab-btn shrink-0 text-right px-3.5 py-2.5 rounded-lg text-xs font-bold transition-colors ${
        isCur ? "bg-[#ff5e1a] text-black" : "text-[#b5aca0] hover:bg-white/5 hover:text-white"
      }`;
    });

    const map = {
      general: renderGeneralTab,
      hero: renderHeroTab,
      albums: renderAlbumsTab,
      packages: renderPackagesTab,
      prints: renderPrintsTab,
      reels: renderReelsTab,
      story: renderStoryTab,
      booking: renderBookingTab,
      media: renderMediaTab,
    };
    adminContent.innerHTML = (map[activeTab] || renderGeneralTab)();
    wireDynamicHandlers();
  }

  function wireDynamicHandlers() {
    adminContent.querySelectorAll("[data-bind]").forEach((el) => {
      const handler = () => {
        const pathStr = el.getAttribute("data-bind");
        let val;
        if (el.type === "checkbox") val = el.checked;
        else if (el.getAttribute("data-num") === "1") val = Number(el.value);
        else val = el.value;
        setByPath(siteData, pathStr, val);
        // مزامنة أي حقل آخر بنفس data-bind (مثل قائمة التصنيف المنسدلة + حقل الكتابة اليدوية)
        adminContent.querySelectorAll(`[data-bind="${CSS.escape(pathStr)}"]`).forEach((other) => {
          if (other === el) return;
          if (other.type === "checkbox") other.checked = Boolean(val);
          else if (other.value !== String(val ?? "")) other.value = val ?? "";
        });
        markDirty();
      };
      el.addEventListener("input", handler);
      el.addEventListener("change", handler);
    });

    adminContent.querySelectorAll(".media-quick-upload").forEach((el) => {
      el.addEventListener("change", async () => {
        const file = el.files && el.files[0];
        if (!file) return;
        const target = el.getAttribute("data-target");
        const kind = el.getAttribute("data-kind");
        try {
          showToast("جارٍ رفع الملف...");
          const savedPath = await uploadSingleFile(file, kind);
          setByPath(siteData, target, savedPath);
          markDirty();
          renderActiveTab();
          showToast("تم رفع الملف بنجاح ✓");
        } catch (err) {
          showToast(err.message, true);
        }
      });
    });

    adminContent.querySelectorAll(".media-pick-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        const target = btn.getAttribute("data-target");
        const kind = btn.getAttribute("data-kind");
        openMediaPicker(kind, (chosenPath) => {
          setByPath(siteData, target, chosenPath);
          markDirty();
          renderActiveTab();
        });
      });
    });

    adminContent.querySelectorAll(".media-clear-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        setByPath(siteData, btn.getAttribute("data-target"), null);
        markDirty();
        renderActiveTab();
      });
    });

    // Albums handlers
    const addAlbBtn = document.getElementById("add-album-btn");
    if (addAlbBtn) {
      addAlbBtn.addEventListener("click", () => {
        const code = String(siteData.albums.length + 1).padStart(2, "0");
        siteData.albums.push({
          id: `alb-${Date.now()}`,
          code,
          cat: "تصنيف جديد",
          title: "ألبوم جديد",
          src: mediaLib.images[0] || "images/ig/Ckd9oyeMaUt_01.jpg",
          album: [],
          videoSrc: null,
          visible: true,
        });
        editingAlbumIdx = siteData.albums.length - 1;
        markDirty();
        renderActiveTab();
        scrollToEditor("album-editor");
        showToast("تمت إضافة ألبوم جديد — املأ بياناته بالأعلى ثم اضغط حفظ");
      });
    }

    adminContent.querySelectorAll(".alb-edit").forEach((b) =>
      b.addEventListener("click", () => {
        const i = Number(b.getAttribute("data-idx"));
        editingAlbumIdx = editingAlbumIdx === i ? null : i;
        renderActiveTab();
        if (editingAlbumIdx !== null) scrollToEditor("album-editor");
      })
    );
    bindMoveButtons(
      "alb",
      () => siteData.albums,
      () => editingAlbumIdx,
      (v) => (editingAlbumIdx = v)
    );
    adminContent.querySelectorAll(".alb-del").forEach((b) =>
      b.addEventListener("click", () => {
        const i = Number(b.getAttribute("data-idx"));
        if (siteData.albums.length <= 1) return showToast("لا يمكن حذف آخر ألبوم", true);
        if (!confirmDelete(`ألبوم "${siteData.albums[i].title}"`)) return;
        siteData.albums.splice(i, 1);
        editingAlbumIdx = null;
        markDirty();
        renderActiveTab();
      })
    );
    adminContent.querySelectorAll(".alb-ph-move").forEach((b) =>
      b.addEventListener("click", () => {
        const a = Number(b.getAttribute("data-alb"));
        const p = Number(b.getAttribute("data-p"));
        const d = Number(b.getAttribute("data-dir"));
        if (moveInArray(siteData.albums[a].album, p, d)) {
          markDirty();
          renderActiveTab();
        }
      })
    );
    adminContent.querySelectorAll(".alb-ph-del").forEach((b) =>
      b.addEventListener("click", () => {
        const a = Number(b.getAttribute("data-alb"));
        const p = Number(b.getAttribute("data-p"));
        if (!confirmDelete("هذه الصورة من الألبوم")) return;
        siteData.albums[a].album.splice(p, 1);
        markDirty();
        renderActiveTab();
      })
    );
    adminContent.querySelectorAll(".alb-multi-upload").forEach((el) =>
      el.addEventListener("change", async () => {
        const a = Number(el.getAttribute("data-alb"));
        const files = Array.from(el.files || []);
        if (!files.length) return;
        try {
          showToast(`جارٍ رفع ${files.length} صورة...`);
          for (const f of files) {
            const p = await uploadSingleFile(f, "image");
            siteData.albums[a].album.push(p);
          }
          if (!siteData.albums[a].src && siteData.albums[a].album[0]) {
            siteData.albums[a].src = siteData.albums[a].album[0];
          }
          markDirty();
          renderActiveTab();
          showToast(`تمت إضافة ${files.length} صورة ✓`);
        } catch (err) {
          showToast(err.message, true);
        }
      })
    );
    adminContent.querySelectorAll(".alb-add-from-lib").forEach((b) =>
      b.addEventListener("click", () => {
        const a = Number(b.getAttribute("data-alb"));
        openMediaPicker("image", (chosen) => {
          siteData.albums[a].album.push(chosen);
          markDirty();
          renderActiveTab();
        });
      })
    );

    // Packages handlers
    const addPkgBtn = document.getElementById("add-package-btn");
    if (addPkgBtn) {
      addPkgBtn.addEventListener("click", () => {
        if (!Array.isArray(siteData.packages)) siteData.packages = [];
        siteData.packages.push({
          id: `pkg-${Date.now()}`,
          name: "باقة جديدة",
          price: "0",
          currency: "ج.م",
          badge: "",
          features: ["ميزة جديدة"],
          ctaText: "احجز الباقة",
          ctaHref: "#booking",
          visible: true,
        });
        editingPackageIdx = siteData.packages.length - 1;
        markDirty();
        renderActiveTab();
        scrollToEditor("package-editor");
        showToast("تمت إضافة باقة جديدة — املأ بياناتها بالأعلى ثم اضغط حفظ");
      });
    }
    adminContent.querySelectorAll(".pkg-edit").forEach((b) =>
      b.addEventListener("click", () => {
        const i = Number(b.getAttribute("data-idx"));
        editingPackageIdx = editingPackageIdx === i ? null : i;
        renderActiveTab();
        if (editingPackageIdx !== null) scrollToEditor("package-editor");
      })
    );
    bindMoveButtons(
      "pkg",
      () => siteData.packages,
      () => editingPackageIdx,
      (v) => (editingPackageIdx = v)
    );
    adminContent.querySelectorAll(".pkg-del").forEach((b) =>
      b.addEventListener("click", () => {
        const i = Number(b.getAttribute("data-idx"));
        if (!confirmDelete(`الباقة "${siteData.packages[i].name}"`)) return;
        siteData.packages.splice(i, 1);
        editingPackageIdx = null;
        markDirty();
        renderActiveTab();
      })
    );
    adminContent.querySelectorAll(".pkg-feat-del").forEach((b) =>
      b.addEventListener("click", () => {
        const p = Number(b.getAttribute("data-pkg"));
        const f = Number(b.getAttribute("data-f"));
        if (!confirmDelete("هذه المميزة")) return;
        siteData.packages[p].features.splice(f, 1);
        markDirty();
        renderActiveTab();
      })
    );
    const addPkgFeatBtn = document.getElementById("add-pkg-feat-btn");
    if (addPkgFeatBtn) {
      addPkgFeatBtn.addEventListener("click", () => {
        const p = Number(addPkgFeatBtn.getAttribute("data-pkg"));
        if (!siteData.packages[p].features) siteData.packages[p].features = [];
        siteData.packages[p].features.push("ميزة جديدة");
        markDirty();
        renderActiveTab();
      });
    }
    bindEditorActions("pkg", () => (editingPackageIdx = null), "تم حفظ الباقة ✓");

    // Prints handlers
    const addPrnBtn = document.getElementById("add-print-btn");
    if (addPrnBtn) {
      addPrnBtn.addEventListener("click", () => {
        siteData.prints.items.push({
          id: `prn-${Date.now()}`,
          title: "لقطة جديدة",
          cat: "فاشون وبورتريه",
          views: "جديد",
          thumb: mediaLib.images[0] || "images/ig/DgDcSJhOm26_01.jpg",
          video: mediaLib.videos[0] || "videos/ig/DgDcSJhOm26.mp4",
          startX: "50%",
          startY: "50%",
          startRot: "-8deg",
          endRot: "3deg",
          visible: true,
        });
        editingPrintIdx = siteData.prints.items.length - 1;
        markDirty();
        renderActiveTab();
        scrollToEditor("print-editor");
        showToast("تمت إضافة لقطة جديدة — املأ بياناتها بالأعلى ثم اضغط حفظ");
      });
    }
    adminContent.querySelectorAll(".prn-edit").forEach((b) =>
      b.addEventListener("click", () => {
        const i = Number(b.getAttribute("data-idx"));
        editingPrintIdx = editingPrintIdx === i ? null : i;
        renderActiveTab();
        if (editingPrintIdx !== null) scrollToEditor("print-editor");
      })
    );
    bindMoveButtons(
      "prn",
      () => siteData.prints.items,
      () => editingPrintIdx,
      (v) => (editingPrintIdx = v)
    );
    adminContent.querySelectorAll(".prn-del").forEach((b) =>
      b.addEventListener("click", () => {
        const i = Number(b.getAttribute("data-idx"));
        if (!confirmDelete(`اللقطة "${siteData.prints.items[i].title}"`)) return;
        siteData.prints.items.splice(i, 1);
        editingPrintIdx = null;
        markDirty();
        renderActiveTab();
      })
    );

    // Reels handlers
    const reelSearchInput = document.getElementById("reel-admin-search");
    if (reelSearchInput) {
      const runReelSearch = debounce(() => {
        const fresh = document.getElementById("reel-admin-search");
        if (!fresh) return;
        const pos = fresh.selectionStart;
        renderActiveTab();
        const after = document.getElementById("reel-admin-search");
        if (after) {
          after.focus();
          try {
            after.setSelectionRange(pos, pos);
          } catch {
            /* تجاهل */
          }
        }
      }, 220);
      reelSearchInput.addEventListener("input", () => {
        reelFilterQuery = reelSearchInput.value;
        runReelSearch();
      });
    }
    const addReelBtn = document.getElementById("add-reel-btn");
    if (addReelBtn) {
      addReelBtn.addEventListener("click", () => {
        const code = `reel_${Date.now()}`;
        siteData.reelsSection.items.unshift({
          id: code,
          code,
          cat: siteData.reelsSection.categories[0] || "فاشون وبورتريه",
          title: "فيديو جديد",
          views: "جديد",
          thumb: mediaLib.images[0] || "images/ig/DgDcSJhOm26_01.jpg",
          video: mediaLib.videos[0] || "videos/ig/DgDcSJhOm26.mp4",
          visible: true,
        });
        editingReelIdx = 0;
        markDirty();
        renderActiveTab();
        scrollToEditor("reel-editor");
        showToast("تمت إضافة ريلز جديد — املأ بياناته بالأعلى ثم اضغط حفظ");
      });
    }
    adminContent.querySelectorAll(".reel-edit").forEach((b) =>
      b.addEventListener("click", () => {
        const i = Number(b.getAttribute("data-idx"));
        editingReelIdx = editingReelIdx === i ? null : i;
        renderActiveTab();
        if (editingReelIdx !== null) scrollToEditor("reel-editor");
      })
    );
    bindMoveButtons(
      "reel",
      () => siteData.reelsSection.items,
      () => editingReelIdx,
      (v) => (editingReelIdx = v)
    );
    adminContent.querySelectorAll(".reel-del").forEach((b) =>
      b.addEventListener("click", () => {
        const i = Number(b.getAttribute("data-idx"));
        if (!confirmDelete(`الريلز "${siteData.reelsSection.items[i].title}"`)) return;
        siteData.reelsSection.items.splice(i, 1);
        editingReelIdx = null;
        markDirty();
        renderActiveTab();
      })
    );

    // روابط إنستجرام للريلز
    const setIgStatus = (path, text, tone) => {
      const el = adminContent.querySelector(`[data-ig-status="${path}"]`);
      if (!el) return;
      el.textContent = text;
      el.className = `text-[11px] font-bold ig-status ${
        tone === "ok" ? "text-emerald-400" : tone === "err" ? "text-red-300" : "text-[#ff5e1a]"
      }`;
    };

    async function checkIgLink(path) {
      const val = String(getByPath(siteData, path) || "").trim();
      const parse = window.MRUtil && window.MRUtil.parseInstagramUrl;
      if (!val) {
        setIgStatus(path, "", "");
        return;
      }
      if (!parse) return;
      const p = parse(val);
      if (!p.ok) {
        setIgStatus(path, p.error, "err");
        return;
      }
      setIgStatus(path, "بيفحص الرابط...", "");
      try {
        const data = await backendReady().checkInstagram(p.url);
        if (!data.ok) {
          setIgStatus(path, data.message || "الرابط مش ظاهر للعامة", "err");
          return;
        }
        let fetchedThumb = false;
        if (data.thumbnailUrl) {
          const thumbPath = path.replace(/\.igUrl$/, ".thumb");
          const cur = String(getByPath(siteData, thumbPath) || "").trim();
          const isIgCdn = /^https?:\/\/[^/]*(cdninstagram|fbcdn)\.net\//i.test(cur);
          if (!cur || isIgCdn) {
            setByPath(siteData, thumbPath, data.thumbnailUrl);
            fetchedThumb = true;
          }
        }
        if (fetchedThumb) {
          markDirty();
          renderActiveTab();
          showToast("تم جلب صورة الغلاف من إنستجرام ✓ — اضغط حفظ");
        }
        setIgStatus(path, data.message || "الرابط شغال ✓", "ok");
      } catch {
        setIgStatus(path, "اللينك صحيح، بس مش قادر أتأكد من إنستجرام من المتصفح. اتأكد إن الحساب عام.", "");
      }
    }

    adminContent.querySelectorAll(".ig-check-btn").forEach((b) =>
      b.addEventListener("click", () => checkIgLink(b.getAttribute("data-ig-path")))
    );
    adminContent.querySelectorAll(".ig-clear-btn").forEach((b) =>
      b.addEventListener("click", () => {
        setByPath(siteData, b.getAttribute("data-ig-path"), "");
        markDirty();
        renderActiveTab();
      })
    );
    adminContent.querySelectorAll(".ig-url-input").forEach((input) =>
      input.addEventListener("change", () => {
        const path = input.getAttribute("data-ig-path");
        const val = String(input.value || "").trim();
        if (!val) {
          setIgStatus(path, "", "");
          return;
        }
        const parse = window.MRUtil && window.MRUtil.parseInstagramUrl;
        if (!parse) return;
        const p = parse(val);
        setIgStatus(path, p.ok ? "لينك صحيح ✓ اضغطي اختبار الرابط للتأكد إنه ظاهر" : p.error, p.ok ? "ok" : "err");
      })
    );

    // Marquee & Session Types handlers
    const addMarqBtn = document.getElementById("add-marq-btn");
    if (addMarqBtn) {
      addMarqBtn.addEventListener("click", () => {
        siteData.process.marqueeItems.push("NEW HIGHLIGHT");
        markDirty();
        renderActiveTab();
      });
    }
    adminContent.querySelectorAll(".marq-del").forEach((b) =>
      b.addEventListener("click", () => {
        const idx = Number(b.getAttribute("data-idx"));
        if (!confirmDelete(`عبارة الشريط "${siteData.process.marqueeItems[idx]}"`)) return;
        siteData.process.marqueeItems.splice(idx, 1);
        markDirty();
        renderActiveTab();
      })
    );

    const addSessBtn = document.getElementById("add-sess-btn");
    if (addSessBtn) {
      addSessBtn.addEventListener("click", () => {
        siteData.booking.sessionTypes.push("جلسة تصوير جديدة");
        markDirty();
        renderActiveTab();
      });
    }
    adminContent.querySelectorAll(".sess-del").forEach((b) =>
      b.addEventListener("click", () => {
        const idx = Number(b.getAttribute("data-idx"));
        if (!confirmDelete(`نوع الجلسة "${siteData.booking.sessionTypes[idx]}"`)) return;
        siteData.booking.sessionTypes.splice(idx, 1);
        markDirty();
        renderActiveTab();
      })
    );

    // Media & Backup & Security handlers
    adminContent.querySelectorAll(".lib-direct-upload").forEach((el) =>
      el.addEventListener("change", async () => {
        const files = Array.from(el.files || []);
        const kind = el.getAttribute("data-kind");
        if (!files.length) return;
        try {
          showToast(`جارٍ رفع ${files.length} ملف...`);
          for (const f of files) await uploadSingleFile(f, kind);
          renderActiveTab();
          showToast("تم رفع الملفات للمكتبة ✓");
        } catch (err) {
          showToast(err.message, true);
        }
      })
    );
    adminContent.querySelectorAll(".lib-del").forEach((b) =>
      b.addEventListener("click", async () => {
        const relPath = b.getAttribute("data-path");
        if (!confirmDelete(`الملف "${(relPath || "").split("/").pop()}" نهائياً من السيرفر`)) return;
        try {
          await backendReady().removeMedia(relPath);
          await refreshMediaLibrary();
          renderActiveTab();
          showToast("تم حذف الملف");
        } catch (err) {
          showToast(err.message, true);
        }
      })
    );

    const exportBtn = document.getElementById("export-json-btn");
    if (exportBtn) {
      exportBtn.addEventListener("click", () => {
        const blob = new Blob([JSON.stringify(siteData, null, 2)], { type: "application/json" });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = `site-data-backup-${new Date().toISOString().slice(0, 10)}.json`;
        a.click();
        URL.revokeObjectURL(url);
      });
    }

    const importInput = document.getElementById("import-json-input");
    if (importInput) {
      importInput.addEventListener("change", async () => {
        const f = importInput.files && importInput.files[0];
        if (!f) return;
        try {
          const parsed = JSON.parse(await f.text());
          if (!parsed.settings || !Array.isArray(parsed.albums)) {
            throw new Error("ملف النسخة الاحتياطية غير صالح");
          }
          siteData = parsed;
          markDirty();
          renderActiveTab();
          showToast("تم استيراد النسخة — اضغط حفظ لتطبيقها على الموقع");
        } catch (err) {
          showToast(err.message, true);
        }
      });
    }

    // أزرار الحفظ/الإغلاق داخل محررات العناصر (ألبوم / Polaroid / ريلز) — موحّدة
    bindEditorActions("alb", () => (editingAlbumIdx = null), "تم حفظ الألبوم ✓");
    bindEditorActions("prn", () => (editingPrintIdx = null), "تم حفظ اللقطة ✓");
    bindEditorActions("reel", () => (editingReelIdx = null), "تم حفظ الريلز ✓");

    // تغيير كلمة المرور
    const changePwForm = document.getElementById("change-pw-form");
    if (changePwForm) {
      changePwForm.addEventListener("submit", async (e) => {
        e.preventDefault();
        try {
          await backendReady().changePassword(
            document.getElementById("cur-pw").value,
            document.getElementById("new-pw").value
          );
          changePwForm.reset();
          showToast("تم تحديث كلمة المرور بنجاح ✓ تسجّل دخول من جديد");
          // الجلسة اتبطلت — ارجع لشاشة الدخول
          setTimeout(() => {
            dashboardView.classList.add("hidden");
            loginView.classList.remove("hidden");
            dirty = false;
          }, 1200);
        } catch (err) {
          showToast(err.message, true);
        }
      });
    }
  }

  // =========================================================
  // MEDIA PICKER MODAL
  // =========================================================
  function renderMediaPickerGrid() {
    const list = mediaPickerType === "video" ? mediaLib.videos : mediaLib.images;
    const q = mediaSearch.value.trim().toLowerCase();
    const filtered = list.filter((p) => !q || p.toLowerCase().includes(q));

    mediaModalGrid.innerHTML = filtered
      .map((p) => {
        const mediaEl =
          mediaPickerType === "video"
            ? `<video src="${esc(p)}" class="w-full h-24 object-cover rounded bg-black" muted></video>`
            : `<img src="${esc(p)}" loading="lazy" alt="" class="w-full h-24 object-cover object-top rounded bg-black" />`;
        return `
          <button type="button" class="text-right bg-[#0b0a09] border border-white/10 hover:border-[#ff5e1a] rounded-lg p-2 space-y-1.5 pick-choice" data-path="${esc(p)}">
            ${mediaEl}
            <p class="text-[10px] text-[#b5aca0] truncate" dir="ltr">${esc(p)}</p>
          </button>
        `;
      })
      .join("");

    mediaModalGrid.querySelectorAll(".pick-choice").forEach((btn) =>
      btn.addEventListener("click", () => {
        const chosen = btn.getAttribute("data-path");
        mediaModal.classList.add("hidden");
        if (mediaPickerCb) mediaPickerCb(chosen);
      })
    );
  }

  function openMediaPicker(kind, onSelect) {
    mediaPickerType = kind;
    mediaPickerCb = onSelect;
    mediaModalTitle.textContent = kind === "video" ? "اختيار فيديو من المكتبة" : "اختيار صورة من المكتبة";
    mediaModalUpload.accept = kind === "video" ? "video/*" : "image/*";
    mediaSearch.value = "";
    renderMediaPickerGrid();
    mediaModal.classList.remove("hidden");
  }

  mediaSearch.addEventListener("input", renderMediaPickerGrid);
  document.getElementById("close-media-modal").addEventListener("click", () => mediaModal.classList.add("hidden"));
  mediaModal.addEventListener("click", (e) => {
    if (e.target === mediaModal) mediaModal.classList.add("hidden");
  });
  mediaModalUpload.addEventListener("change", async () => {
    const file = mediaModalUpload.files && mediaModalUpload.files[0];
    if (!file) return;
    try {
      showToast("جارٍ رفع الملف...");
      const p = await uploadSingleFile(file, mediaPickerType);
      mediaModal.classList.add("hidden");
      if (mediaPickerCb) mediaPickerCb(p);
      showToast("تم الرفع والاختيار ✓");
    } catch (err) {
      showToast(err.message, true);
    }
  });

  // =========================================================
  // SHELL INIT & AUTH
  // =========================================================
  async function loadDashboard() {
    const remote = await backendReady().getContent();
    let doc = remote;
    if (!doc) {
      // الصف لسه فاضي — نبدأ من المحتوى الحالي الموجود في المستودع
      try {
        const res = await fetch("data/site-data.json", { cache: "no-store" });
        if (res.ok) doc = await res.json();
      } catch {
        /* تجاهل */
      }
    }
    if (!doc) throw new Error("تعذر تحميل بيانات الموقع");
    siteData = doc;
    await refreshMediaLibrary();
    loginView.classList.add("hidden");
    dashboardView.classList.remove("hidden");
    markClean();
    renderActiveTab();
  }

  document.querySelectorAll(".admin-tab-btn").forEach((btn) =>
    btn.addEventListener("click", () => {
      activeTab = btn.getAttribute("data-tab");
      renderActiveTab();
    })
  );

  saveAllBtn.addEventListener("click", async () => {
    await saveSiteData({ button: saveAllBtn });
  });

  document.getElementById("logout-btn").addEventListener("click", async () => {
    await backendReady().signOut();
    dirty = false;
    dashboardView.classList.add("hidden");
    loginView.classList.remove("hidden");
  });

  loginForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    loginError.classList.add("hidden");
    try {
      await backendReady().signIn(
        document.getElementById("login-email").value,
        document.getElementById("login-password").value
      );
      loginForm.reset();
      await loadDashboard();
    } catch (err) {
      loginError.textContent = err.message;
      loginError.classList.remove("hidden");
    }
  });

  (async function bootstrap() {
    try {
      const session = await backendReady().getSession();
      if (session) await loadDashboard();
    } catch {
      // stay on login screen
    }
  })();
})();
