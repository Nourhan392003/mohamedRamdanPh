(async function () {
  const PLAY_ICON_SVG = '<svg class="w-2.5 h-2.5 fill-current" viewBox="0 0 12 12" aria-hidden="true"><polygon points="3,1.5 10.5,6 3,10.5"/></svg>';

  const esc = (window.MRUtil && window.MRUtil.esc) || function (val) {
    return String(val ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  };

  // بناء <img> بنسخ مصغّرة (بترجع <img> عادي لو الصورة مش من صور الموقع)
  const imgTag = (opts) => (window.MRUtil && window.MRUtil.imgTag)
    ? window.MRUtil.imgTag(opts)
    : `<img src="${esc(opts.src || "")}" alt="${esc(opts.alt || "")}"${opts.cls ? ` class="${opts.cls}"` : ""}${opts.lazy ? ' loading="lazy"' : ""} />`;

  // فحص بروتوكول الرابط — يمنع javascript: و data: وغيرها (حماية من XSS)
  function safeUrl(raw, fallback = "#") {
    const v = String(raw ?? "").trim();
    if (!v) return fallback;
    // روابط داخلية أو نسبية
    if (v.startsWith("#") || v.startsWith("/") || v.startsWith("mailto:") || v.startsWith("tel:")) return v;
    try {
      const u = new URL(v, window.location.origin);
      if (u.protocol === "http:" || u.protocol === "https:" || u.protocol === "mailto:" || u.protocol === "tel:") {
        return v;
      }
    } catch {
      /* رابط غير صالح */
    }
    return fallback;
  }

  function setText(id, text) {
    const el = document.getElementById(id);
    if (el && text !== undefined && text !== null) el.textContent = text;
  }

  // عرض الصورة المتوقع لكل عنصر — بيستخدمه المتصفح يختار نسخة مصغّرة مناسبة
  const IMG_SIZES = {
    "rear-camera-img": "(max-width: 1024px) 90vw, 720px",
    "hero-bg-img": "100vw",
    "lcd-inner-img": "40vw",
    "stmt-pill1": "(max-width: 768px) 50vw, 420px",
    "stmt-pill2": "(max-width: 768px) 50vw, 420px",
    "ph-img": "(max-width: 768px) 100vw, 480px",
    "room-preview-img": "(max-width: 1024px) 100vw, 520px",
    "ba-after": "100vw",
    "ba-before": "100vw",
    "alb-main-img": "100vw",
  };

  function setImg(id, src) {
    const el = document.getElementById(id);
    if (!el || !src) return;
    if (window.MRUtil && window.MRUtil.setImgEl) window.MRUtil.setImgEl(el, src, IMG_SIZES[id]);
    else el.src = src;
  }

  function debounce(fn, delay = 150) {
    let t = null;
    return function (...args) {
      clearTimeout(t);
      t = setTimeout(() => fn.apply(this, args), delay);
    };
  }

  // مُجمّع أحداث السكرول — يشغّل كل التحديثات مرة واحدة في كل فريم (rAF)
  const scrollTasks = [];
  let scrollScheduled = false;
  function onScrollFrame(fn) {
    scrollTasks.push(fn);
  }
  function runScrollTasks() {
    scrollScheduled = false;
    for (let i = 0; i < scrollTasks.length; i++) {
      try {
        scrollTasks[i]();
      } catch {
        /* تجاهل خطأ مهمة واحدة */
      }
    }
  }
  window.addEventListener(
    "scroll",
    () => {
      if (scrollScheduled) return;
      scrollScheduled = true;
      requestAnimationFrame(runScrollTasks);
    },
    { passive: true }
  );

  // المحتوى بييجي من Supabase. لو الاتصال فشل أو الصف لسه فاضي،
  // بنرجع لملف data/site-data.json عشان الصفحة تعرض حاجة بدل ما تفضل فاضية.
  let DATA = null;
  try {
    if (window.MRContent) DATA = await window.MRContent.load();
  } catch (e) {
    console.warn("Supabase content unavailable:", e);
  }
  if (!DATA) {
    try {
      const res = await fetch("data/site-data.json", { cache: "no-store" });
      if (res.ok) DATA = await res.json();
    } catch (e) {
      console.error("Failed to load site-data.json:", e);
    }
  }
  if (!DATA) return;

  const ITEMS = (DATA.albums || []).filter((a) => a.visible !== false);
  const POLAROID_ITEMS = ((DATA.prints && DATA.prints.items) || []).filter((p) => p.visible !== false);
  const REELS = ((DATA.reelsSection && DATA.reelsSection.items) || []).filter((r) => r.visible !== false);
  const REEL_CATS = ["الكل", ...((DATA.reelsSection && DATA.reelsSection.categories) || [])];

  // ريلز بتيجي من لينك إنستجرام بدل ملف مرفوع — بتتعرض كـ embed جوه الشبكة
  const igParse = (window.MRUtil && window.MRUtil.parseInstagramUrl) || null;
  function reelInstagram(item) {
    const raw = item && item.igUrl ? String(item.igUrl).trim() : "";
    if (!raw || !igParse) return null;
    const p = igParse(raw);
    if (!p.ok) return null;
    return { code: p.code, kind: p.kind, url: p.url };
  }
  let whatsappNumber = String((DATA.settings && DATA.settings.whatsappNumber) || "201147134777").replace(/\D/g, "");

  // =========================================================
  // 0. HYDRATE STATIC TEXT, VISIBILITY & SECTIONS
  // =========================================================
  function applySiteConfig() {
    const s = DATA.settings || {};
    const sec = DATA.sections || {};
    const h = DATA.hero || {};
    const st = DATA.statement || {};
    const ah = DATA.archiveHeader || {};
    const sh = DATA.servicesHeader || {};
    const pkH = DATA.packagesHeader || {};
    const pk = DATA.packages || [];
    const pr = DATA.prints || {};
    const re = DATA.rawEdit || {};
    const rs = DATA.reelsSection || {};
    const ph = DATA.photographer || {};
    const pc = DATA.process || {};
    const bk = DATA.booking || {};
    const ft = DATA.footer || {};

    if (s.siteTitle) document.title = s.siteTitle;
    setText("hdr-brand-ar", s.brandAr);
    setText("hdr-brand-en", s.brandEn);
    setText("hdr-cta", s.navCtaText);

    const toggleSection = (elId, navId, visible) => {
      const el = document.getElementById(elId);
      if (el) el.classList.toggle("hidden", visible === false);
      if (navId) {
        const nav = document.getElementById(navId);
        if (nav) nav.classList.toggle("hidden", visible === false);
      }
    };

    toggleSection("hero", null, sec.showHero);
    toggleSection("statement", null, sec.showStatement);
    toggleSection("archive", "nav-archive", sec.showArchive);
    toggleSection("services", "nav-services", sec.showServices);
    toggleSection("packages", "nav-packages", sec.showPackages);
    toggleSection("prints", "nav-prints", sec.showPrints);
    toggleSection("raw-edit", "nav-raw", sec.showRawEdit);
    toggleSection("reels", "nav-reels", sec.showReels);
    toggleSection("photographer-feature", null, sec.showPhotographer);
    toggleSection("process-section", null, sec.showProcess);
    toggleSection("marquee-bar", null, sec.showMarquee);
    toggleSection("booking", null, sec.showBooking);

    setText("hero-corner-tag", h.cornerTag);
    setText("hero-script-name", h.scriptName);
    setText("hero-display-title", h.displayTitle);
    setText("hero-prompt", h.scrollPrompt);
    setImg("rear-camera-img", h.cameraImage);
    setImg("hero-bg-img", h.heroImage);
    setImg("lcd-inner-img", h.heroImage);

    setText("stmt-part1", st.textPart1);
    setImg("stmt-pill1", st.pillImage1);
    setText("stmt-highlight", st.highlightWord);
    setText("stmt-part2", st.textPart2);
    setImg("stmt-pill2", st.pillImage2);
    setText("stmt-part3", st.textPart3);

    setText("arc-h-main", ah.headingMain);
    setText("arc-h-accent", ah.headingAccent);
    setText("arc-subtitle", ah.subtitle);

    setText("srv-h-main", sh.headingMain);
    setText("srv-h-accent", sh.headingAccent);
    setText("srv-subtitle", sh.subtitle);

    setText("pkg-eyebrow", pkH.eyebrow);
    setText("pkg-h-main", pkH.headingMain);
    setText("pkg-h-accent", pkH.headingAccent);
    setText("pkg-subtitle", pkH.subtitle);
    const pkgGrid = document.getElementById("packages-grid");
    if (pkgGrid) {
      const visiblePkgs = pk.filter((p) => p.visible !== false);
      pkgGrid.innerHTML = visiblePkgs
        .map((p) => {
          const feats = (p.features || [])
            .map(
              (f) => `
            <li class="flex items-start gap-1.5 text-[10px] sm:text-[11px] text-[#c9c2b8] leading-snug sm:leading-relaxed">
              <span class="text-[#ff5e1a] font-bold mt-0.5 shrink-0">✓</span>
              <span>${esc(f)}</span>
            </li>`
            )
            .join("");
          const badge = p.badge
            ? `<span class="absolute top-2.5 left-2.5 sm:top-4 sm:left-4 bg-[#ff5e1a] text-black text-[8px] sm:text-[9px] font-extrabold px-2 py-0.5 sm:px-2.5 rounded-full">${esc(p.badge)}</span>`
            : "";
          // خانة السعر: لو فيه سعر نعرضه، لو لأ نعرض "تواصل للتسعير"
          const priceLine =
            p.price
              ? `<div class="flex items-baseline gap-1.5 mt-1.5 sm:mt-2.5" dir="rtl">
                   <span class="text-xl sm:text-3xl font-black text-white">${esc(p.price)}</span>
                   <span class="text-xs text-[#ff5e1a] font-bold">${esc(p.currency || "")}</span>
                 </div>`
              : `<div class="mt-1.5 sm:mt-2.5" dir="rtl">
                   <span class="inline-block border border-[#ff5e1a]/50 text-[#ff5e1a] text-[10px] sm:text-[11px] font-bold px-2.5 sm:px-3 py-0.5 sm:py-1 rounded-full">تواصل للتسعير</span>
                 </div>`;
          const cta = `
            <a href="#booking" data-package="${esc(p.name)}" class="pkg-cta pkg-book-btn ${p.highlight ? "btn-orange" : "border border-[#ff5e1a]/60 text-[#ff5e1a] hover:bg-[#ff5e1a] hover:text-black"} block text-center text-[10px] sm:text-[11px] font-bold px-4 sm:px-5 py-1.5 sm:py-2.5 rounded-full mt-3 sm:mt-5 transition-colors">${esc(p.ctaText || "اطلب الباقة")}</a>`;
          return `
          <div class="pkg-card relative ${p.highlight ? "bg-[#171310] border-[#ff5e1a]/70 shadow-[0_20px_60px_rgba(255,94,26,0.12)]" : "bg-[#121110] border-white/10"} border rounded-[8px] sm:rounded-[10px] p-3.5 sm:p-5 flex flex-col h-full">
            ${badge}
            <div class="pkg-num w-6 h-6 sm:w-8 sm:h-8 rounded-full ${p.highlight ? "bg-[#ff5e1a] text-black" : "bg-white/5 text-[#ff5e1a] border border-[#ff5e1a]/40"} flex items-center justify-center text-[10px] sm:text-xs font-black">
              ${String(visiblePkgs.indexOf(p) + 1).padStart(2, "0")}
            </div>
            <h3 class="text-base sm:text-xl font-black text-white mt-2 sm:mt-3">${esc(p.name)}</h3>
            ${priceLine}
            <div class="border-t border-white/10 mt-2.5 sm:mt-4 pt-2.5 sm:pt-4 flex-1">
              <p class="text-[8px] sm:text-[9px] font-bold tracking-wider text-[#8a847c] uppercase mb-1.5 sm:mb-2.5">ماذا تشمل</p>
              <ul class="space-y-1 sm:space-y-2">${feats}</ul>
            </div>
            ${cta}
          </div>`;
        })
        .join("");
    }

    setText("prn-h-main", pr.headingMain);
    setText("prn-h-accent", pr.headingAccent);
    setText("prn-subtitle", pr.subtitle);

    setText("raw-h-main", re.headingMain);
    setText("raw-h-accent", re.headingAccent);
    setText("raw-badge-before", re.rawLabel);
    setText("raw-badge-after", re.finalLabel);

    setText("reels-eyebrow", rs.eyebrow);
    setText("reels-h-main", rs.headingMain);
    setText("reels-h-accent", rs.headingAccent);
    setText("reels-subtitle", rs.subtitle);

    setImg("ph-img", ph.image);
    setText("ph-eyebrow", ph.eyebrow);
    setText("ph-line1", ph.headlineLine1);
    setText("ph-accent", ph.headlineAccent);
    const phPillars = document.getElementById("ph-pillars");
    if (phPillars && Array.isArray(ph.pillars)) {
      phPillars.innerHTML = ph.pillars
        .map(
          (p) => `
        <div class="group">
          <p class="text-[10px] font-mono text-[#ff5e1a] mb-1">${esc(p.num)}</p>
          <h3 class="font-serif-italic text-2xl text-white group-hover:text-[#ff5e1a] transition-colors mb-2">${esc(p.title)}</h3>
          <p class="text-xs text-[#b5aca0] leading-relaxed mb-3">${esc(p.desc)}</p>
          ${p.ctaText ? `<a href="${esc(safeUrl(p.ctaHref, "#booking"))}" class="text-[11px] font-bold text-[#ff5e1a] hover:underline">${esc(p.ctaText)}</a>` : ""}
        </div>
      `
        )
        .join("");
    }

    setText("proc-h-main", pc.headingMain);
    setText("proc-h-accent", pc.headingAccent);
    const procSteps = document.getElementById("proc-steps");
    if (procSteps && Array.isArray(pc.steps)) {
      procSteps.innerHTML = pc.steps
        .map(
          (step) => `
        <div class="bg-[#121110] border border-white/10 p-6 rounded-[4px]">
          <span class="text-xs font-mono text-[#ff5e1a] font-bold">${esc(step.badge)}</span>
          <h3 class="text-2xl font-bold mt-2 mb-2">${esc(step.title)}</h3>
          <p class="text-xs text-[#9e978e] leading-relaxed">${esc(step.desc)}</p>
        </div>
      `
        )
        .join("");
    }

    const marqueeTrack = document.getElementById("marquee-track");
    if (marqueeTrack && Array.isArray(pc.marqueeItems) && pc.marqueeItems.length) {
      const unit = pc.marqueeItems
        .map((m) => `<span class="mx-6">${esc(m)}</span><span class="text-white/30">•</span>`)
        .join("");
      marqueeTrack.innerHTML = unit + unit;
    }

    setText("book-h1", bk.headingLine1);
    setText("book-h2", bk.headingLine2);
    setText("book-accent", bk.headingAccent);
    setText("book-desc", bk.description);
    setText("book-submit-btn", bk.submitText);
    setText("book-succ-title", bk.successTitle);
    setText("book-succ-desc", bk.successDesc);

    const igLink = document.getElementById("book-ig-link");
    if (igLink && s.instagramUrl) {
      igLink.href = safeUrl(s.instagramUrl, "https://www.instagram.com/");
      igLink.textContent = `${s.instagramHandle || "@mohamedramdan.ph"} ↗︎`;
    }
    const waDisplayLink = document.getElementById("book-wa-link");
    if (waDisplayLink) {
      waDisplayLink.href = `https://wa.me/${whatsappNumber}`;
      waDisplayLink.textContent = `WhatsApp ${s.whatsappDisplay || "+20 11 47134777"} ↗︎`;
    }
    const waFallbackLink = document.getElementById("booking-wa-link");
    if (waFallbackLink) waFallbackLink.href = `https://wa.me/${whatsappNumber}`;

    const bType = document.getElementById("booking-type");
    if (bType && Array.isArray(bk.sessionTypes)) {
      bType.innerHTML = bk.sessionTypes.map((opt) => `<option>${esc(opt)}</option>`).join("");
    }

    setText("ftr-script", ft.scriptName);
    setText("ftr-display", ft.displayTitle);
    setText("ftr-copy", ft.copyright);
  }

  // =========================================================
  // REVEAL-ON-SCROLL ANIMATIONS
  // =========================================================
  function setupRevealAnimations() {
    const targets = document.querySelectorAll("[data-reveal]");
    if (!targets.length) return;
    if (!("IntersectionObserver" in window)) {
      targets.forEach((el) => el.classList.add("is-visible"));
      return;
    }
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            io.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.15, rootMargin: "0px 0px -8% 0px" }
    );
    targets.forEach((el) => io.observe(el));
  }

  // =========================================================
  // 1. FULL-SCREEN HERO PHOTO -> TURNS INTO REAR CAMERA LCD
  // =========================================================
  const heroSection = document.getElementById("hero");
  const heroPhotoStage = document.getElementById("hero-photo-stage");
  const heroVignette = document.getElementById("hero-photo-vignette");
  const cameraRearWrap = document.getElementById("camera-rear-wrap");
  const heroWordmark = document.getElementById("hero-wordmark");
  const heroCornerTag = document.getElementById("hero-corner-tag");

  function updateHeroZoom() {
    if (!heroSection || heroSection.classList.contains("hidden")) return;
    const heroMax = Math.max(1, heroSection.offsetHeight - window.innerHeight);
    const p = Math.min(1, Math.max(0, window.scrollY / heroMax));

    const tA = Math.min(1, p / 0.52);
    const easeA = 1 - Math.pow(1 - tA, 3);

    heroWordmark.style.opacity = Math.max(0, 1 - tA * 2.8);
    heroWordmark.style.transform = `translateY(${tA * 22}px)`;
    if (heroCornerTag) heroCornerTag.style.opacity = Math.max(0, 1 - tA * 2.8);
    heroVignette.style.opacity = Math.max(0, 1 - tA * 2.2);

    const photoScale = 1 - easeA * 0.78;
    const photoTx = easeA * 12;
    const photoTy = easeA * 8;
    const clipV = easeA * 22;
    heroPhotoStage.style.clipPath = `inset(${clipV}% 0% ${clipV}% 0% round ${easeA * 8}px)`;
    heroPhotoStage.style.transform = `translate3d(${photoTx}%, ${photoTy}%, 0) scale(${photoScale})`;
    // الصورة تفضل ظاهرة لحد ما الكاميرا تاخد مكانها fully — من غير فجوة سودة
    heroPhotoStage.style.opacity = Math.min(1, Math.max(0, (0.62 - p) / 0.14));

    const camAppear = Math.min(1, Math.max(0, (p - 0.2) / 0.22));
    const tSettle = Math.min(1, Math.max(0, (p - 0.4) / 0.4));

    const camScale = (1.35 - easeA * 0.35) * (1 - tSettle * 0.06);
    const camRotY = tSettle * -5;

    cameraRearWrap.style.opacity = camAppear;
    cameraRearWrap.style.transform = `perspective(1200px) scale(${camScale}) rotateY(${camRotY}deg)`;
  }

  onScrollFrame(updateHeroZoom);

  // =========================================================
  // 2. 3D CURVED ARCHIVE CAROUSEL
  // =========================================================
  let arcIdx = 0;
  let arcFloat = 0;
  const archiveSection = document.getElementById("archive");
  const arcStage = document.getElementById("archive-stage");
  const arcCounter = document.getElementById("archive-counter");
  const arcCat = document.getElementById("arc-active-cat");
  const arcTitle = document.getElementById("arc-active-title");
  const arcFilterPills = document.getElementById("arc-filter-pills");
  const arcCardEls = [];

  function buildArchiveCards() {
    arcStage.innerHTML = "";
    arcCardEls.length = 0;
    if (!ITEMS.length) return;
    const isMobile = window.innerWidth < 640;
    // نشتق الأبعاد من ارتفاع الستيج الفعلي (CSS: clamp) حتى لا تُقصّ الكروت على الشاشات القصيرة
    const stageH = arcStage.clientHeight || (isMobile ? 260 : 360);
    const cardH = Math.round(Math.min(isMobile ? 300 : 380, stageH - 8));
    const cardW = Math.round(cardH * (isMobile ? 0.8 : 0.84));

    ITEMS.forEach((item, idx) => {
      const card = document.createElement("div");
      card.className = "archive-arc-card cursor-pointer rounded-[4px] overflow-hidden border bg-[#141210] shadow-2xl";
      card.style.width = `${cardW}px`;
      card.style.height = `${cardH}px`;
      card.style.marginLeft = `-${cardW / 2}px`;
      card.style.marginTop = `-${cardH / 2}px`;
      card.style.transition = "border-color 0.25s ease";

      const countNum = (item.album && item.album.length) || 1;
      card.innerHTML = `
        ${imgTag({ src: item.src, alt: "", cls: "w-full h-full object-cover object-top", sizes: "(max-width: 640px) 62vw, 360px" })}
        <div class="arc-card-overlay absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-transparent transition-opacity duration-300"></div>
        <span class="arc-card-badge absolute top-3 left-3 bg-black/85 text-[#ff5e1a] text-[10px] font-mono px-2 py-0.5 rounded-[2px] transition-opacity duration-300">${esc(item.code)}</span>
        <div class="arc-card-caption absolute bottom-3 right-3 left-3 transition-opacity duration-300">
          <p class="inline-block bg-black/75 text-[10px] text-[#ff5e1a] font-bold px-1.5 py-0.5 rounded-[2px]">${esc(item.cat)} • ${countNum} صورة</p>
          <p class="text-base font-extrabold text-white">${esc(item.title)}</p>
        </div>
      `;
      card.addEventListener("click", () => {
        if (Math.round(arcFloat) !== idx) scrollToArchiveIndex(idx);
        else openAlbum(idx);
      });
      // تخزين مراجع الكابشن/البادج مرة واحدة لتفادي querySelector في كل فريم سكرول
      card._cap = card.querySelector(".arc-card-caption");
      card._badge = card.querySelector(".arc-card-badge");
      arcStage.appendChild(card);
      arcCardEls.push(card);
    });
    positionArchiveCards(arcFloat);
  }

  function renderArchivePills() {
    arcFilterPills.innerHTML = "";
    ITEMS.forEach((it, idx) => {
      const b = document.createElement("button");
      b.textContent = it.cat;
      b.className = `px-3.5 py-1 text-[11px] font-bold rounded-full border transition-all ${
        idx === arcIdx ? "bg-[#ff5e1a] text-black border-[#ff5e1a]" : "border-white/15 text-[#9e978e] hover:border-[#ff5e1a] hover:text-white"
      }`;
      b.addEventListener("click", () => scrollToArchiveIndex(idx));
      arcFilterPills.appendChild(b);
    });
  }

  let lastPillsIdx = -1;
  function renderArchivePills() {
    arcFilterPills.innerHTML = "";
    ITEMS.forEach((it, idx) => {
      const b = document.createElement("button");
      b.textContent = it.cat;
      b.className = `px-3.5 py-1 text-[11px] font-bold rounded-full border transition-all ${
        idx === arcIdx ? "bg-[#ff5e1a] text-black border-[#ff5e1a]" : "border-white/15 text-[#9e978e] hover:border-[#ff5e1a] hover:text-white"
      }`;
      b.addEventListener("click", () => scrollToArchiveIndex(idx));
      arcFilterPills.appendChild(b);
    });
    lastPillsIdx = arcIdx;
  }

  function positionArchiveCards(floatPos) {
    if (!ITEMS.length) return;
    const isMobile = window.innerWidth < 640;
    const nextIdx = Math.min(ITEMS.length - 1, Math.max(0, Math.round(floatPos)));
    const idxChanged = nextIdx !== arcIdx;
    arcIdx = nextIdx;
    arcCounter.textContent = `${String(arcIdx + 1).padStart(2, "0")} / ${String(ITEMS.length).padStart(2, "0")}`;
    arcCat.textContent = ITEMS[arcIdx].cat;
    arcTitle.textContent = ITEMS[arcIdx].title;
    // أعِد بناء الأزرار فقط عند تغيّر الفهرس الفعلي (وليس كل فريم سكرول)
    if (idxChanged || lastPillsIdx !== arcIdx) renderArchivePills();

    arcCardEls.forEach((card, idx) => {
      const offset = idx - floatPos;
      const absOff = Math.abs(offset);
      if (absOff > 3.6) {
        card.style.opacity = "0";
        card.style.pointerEvents = "none";
        return;
      }
      card.style.pointerEvents = "auto";
      const tx = offset * (isMobile ? 168 : 265);
      const tz = -120 + Math.pow(absOff, 1.2) * (isMobile ? 110 : 155);
      const ry = offset * -26;
      const sc = 0.88 + Math.min(0.22, absOff * 0.08);
      const op = absOff < 0.5 ? 1 : Math.max(0.55, 1 - absOff * 0.14);
      const isActive = absOff < 0.45;

      card.style.transform = `translate3d(${tx}px, 0px, ${tz}px) rotateY(${ry}deg) scale(${sc})`;
      card.style.opacity = op;
      card.style.zIndex = isActive ? 40 : Math.round(30 - absOff * 5);
      card.style.borderColor = isActive ? "#ff5e1a" : "rgba(255,255,255,0.12)";
      if (card._cap) card._cap.style.opacity = isActive ? "1" : "0.25";
      if (card._badge) card._badge.style.opacity = isActive ? "1" : "0.4";
    });
  }

  function scrollToArchiveIndex(targetIdx) {
    const rect = archiveSection.getBoundingClientRect();
    const sectionTop = window.scrollY + rect.top;
    const maxArcScroll = Math.max(1, archiveSection.offsetHeight - window.innerHeight);
    const ratio = targetIdx / Math.max(1, ITEMS.length - 1);
    window.scrollTo({ top: sectionTop + ratio * maxArcScroll, behavior: "smooth" });
  }

  onScrollFrame(() => {
    if (!ITEMS.length || archiveSection.classList.contains("hidden")) return;
    const rect = archiveSection.getBoundingClientRect();
    const maxArcScroll = Math.max(1, archiveSection.offsetHeight - window.innerHeight);
    const scrolledInArc = Math.min(maxArcScroll, Math.max(0, -rect.top));
    arcFloat = (scrolledInArc / maxArcScroll) * Math.max(0, ITEMS.length - 1);
    positionArchiveCards(arcFloat);
  });

  document.getElementById("arc-prev").addEventListener("click", () => scrollToArchiveIndex(Math.max(0, arcIdx - 1)));
  document.getElementById("arc-next").addEventListener("click", () => scrollToArchiveIndex(Math.min(ITEMS.length - 1, arcIdx + 1)));
  window.addEventListener(
    "resize",
    debounce(() => {
      buildArchiveCards();
      renderArchivePills();
    }, 180)
  );

  // =========================================================
  // 3. ONE EYE. EVERY ROOM.
  // =========================================================
  const servicesSection = document.getElementById("services");
  const roomsList = document.getElementById("rooms-list");
  const roomRowEls = [];
  const roomPreviewBox = document.getElementById("room-preview-box");
  const roomPreviewImg = document.getElementById("room-preview-img");
  const roomPreviewCode = document.getElementById("room-preview-code");
  const roomPreviewTitle = document.getElementById("room-preview-title");
  let activeRoomIdx = 0;
  let roomManualLock = false;

  function setActiveRoom(idx) {
    if (!ITEMS.length) return;
    activeRoomIdx = Math.min(ITEMS.length - 1, Math.max(0, idx));
    const item = ITEMS[activeRoomIdx];
    roomPreviewImg.style.opacity = "0.35";
    setImg("room-preview-img", item.src);
    const imgReady = () => { roomPreviewImg.style.opacity = "1"; };
    if (roomPreviewImg.complete) imgReady();
    else roomPreviewImg.onload = imgReady;
    roomPreviewCode.textContent = `${item.code} / ${item.cat}`;
    roomPreviewTitle.textContent = item.title;

    roomsList.querySelectorAll(".room-row-btn").forEach((row, i) => {
      const titleSpan = row.querySelector(".room-title-span");
      if (i === activeRoomIdx) {
        row.classList.add("bg-[#ff5e1a]/10", "pr-3");
        titleSpan.classList.add("text-[#ff5e1a]");
        titleSpan.classList.remove("text-white/65");
      } else {
        row.classList.remove("bg-[#ff5e1a]/10", "pr-3");
        titleSpan.classList.remove("text-[#ff5e1a]");
        titleSpan.classList.add("text-white/65");
      }
    });
  }

  function renderRooms() {
    roomsList.innerHTML = "";
    roomRowEls.length = 0;
    ITEMS.forEach((item, idx) => {
      const btn = document.createElement("button");
      btn.className = "room-row-btn w-full py-2 sm:py-1.5 px-2 flex items-center justify-between text-right transition-all rounded-[2px]";
      const countNum = (item.album && item.album.length) || 1;
      btn.innerHTML = `
        <div class="flex items-center gap-1 sm:gap-4 min-w-0">
          <span class="font-mono text-[9px] sm:text-xs text-[#ff5e1a] font-bold shrink-0">${esc(item.code)}</span>
          <span class="room-title-span text-[11px] sm:text-xl font-black tracking-tight text-white/65 transition-colors truncate">${esc(item.cat)}</span>
        </div>
        <span class="text-[9px] text-[#8a847c] hidden sm:inline shrink-0">عرض (${countNum}) ←</span>
      `;
      btn.addEventListener("mouseenter", () => {
        roomManualLock = true;
        setActiveRoom(idx);
      });
      btn.addEventListener("mouseleave", () => {
        roomManualLock = false;
      });
      btn.addEventListener("click", () => openAlbum(idx));
      roomsList.appendChild(btn);
      roomRowEls.push(btn);
    });
    setActiveRoom(activeRoomIdx);
  }

  roomPreviewBox.addEventListener("click", () => openAlbum(activeRoomIdx));

  onScrollFrame(() => {
    if (roomManualLock || !ITEMS.length || servicesSection.classList.contains("hidden")) return;
    const rect = servicesSection.getBoundingClientRect();
    const vh = window.innerHeight;
    // فعّل القسم فقط لما يكون ظاهراً (داخل/قرب الشاشة)
    if (rect.bottom < 0 || rect.top > vh) return;
    // اختر الصف الأقرب لخط المنتصف في الشاشة — الصورة والصف بيتغيّروا معاً
    const focusLine = vh * 0.5;
    let closest = 0;
    let bestDist = Infinity;
    for (let i = 0; i < roomRowEls.length; i++) {
      const r = roomRowEls[i].getBoundingClientRect();
      const mid = (r.top + r.bottom) / 2;
      const dist = Math.abs(mid - focusLine);
      if (dist < bestDist) {
        bestDist = dist;
        closest = i;
      }
    }
    if (closest !== activeRoomIdx) setActiveRoom(closest);
  });

  // =========================================================
  // 4. PICK A PRINT (2 Staggered Polaroid Rows -> Single Video on Click)
  // =========================================================
  const printsSection = document.getElementById("prints");
  const polCollage = document.getElementById("polaroid-collage");
  const polEls = [];

  function renderPolaroids() {
    polCollage.innerHTML = "";
    polEls.length = 0;
    const isMobile = window.innerWidth < 640;
    const count = Math.min(POLAROID_ITEMS.length, isMobile ? 8 : 12);

    POLAROID_ITEMS.slice(0, count).forEach((item, idx) => {
      const p = document.createElement("button");
      p.className = "polaroid-scatter absolute text-right cursor-pointer group";
      p.style.width = isMobile ? "96px" : "clamp(124px, 14.5vw, 186px)";
      p.style.zIndex = 10 + idx;
      p.innerHTML = `
        <div class="relative aspect-[1/1.05] overflow-hidden bg-black">
          ${imgTag({ src: item.thumb, alt: "", cls: "w-full h-full object-cover object-top transition-transform duration-300 group-hover:scale-105", sizes: "(max-width: 640px) 96px, 186px", lazy: true })}
          <div class="absolute inset-0 bg-gradient-to-t from-black/85 via-black/15 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-200 flex items-end justify-between p-2">
            <p class="text-[10px] font-bold text-white truncate">${esc(item.title)}</p>
            <span class="w-6 h-6 rounded-full bg-[#ff5e1a] text-black flex items-center justify-center shrink-0 shadow">${PLAY_ICON_SVG}</span>
          </div>
        </div>
      `;
      p.addEventListener("click", () => openReel(0, [item]));
      polCollage.appendChild(p);
      polEls.push({ el: p, item, idx, count });
    });
    updatePolaroidsScroll();
  }

  function updatePolaroidsScroll() {
    if (!polEls.length || printsSection.classList.contains("hidden")) return;
    const rect = printsSection.getBoundingClientRect();
    const maxS = Math.max(1, printsSection.offsetHeight - window.innerHeight);
    const prog = Math.min(1, Math.max(0, -rect.top / maxS));
    const ease = 1 - Math.pow(1 - prog, 2.5);

    polEls.forEach(({ el, item, idx, count }) => {
      const cols = Math.max(1, Math.ceil(count / 2));
      const row = Math.floor(idx / cols);
      const col = idx % cols;
      const fallbackX = `${((idx % 5) * 18 + 14)}%`;
      const fallbackY = `${((idx % 3) * 24 + 24)}%`;
      const startX = parseFloat(item.startX || fallbackX);
      const startY = parseFloat(item.startY || fallbackY);
      const startRot = parseFloat(item.startRot || (idx % 2 === 0 ? "-10deg" : "10deg"));

      const rowShift = row === 1 ? 3 : -2;
      const targetX = ((col + 0.5) / cols) * 84 + 8 + rowShift;
      const targetY = (row === 0 ? 31 : 70) + (col % 2 === 0 ? -2.2 : 2.2);
      const targetRot = parseFloat(item.endRot || "0");

      el.style.left = `${startX + (targetX - startX) * ease}%`;
      el.style.top = `${startY + (targetY - startY) * ease}%`;
      el.style.transform = `translate(-50%, -50%) rotate(${startRot + (targetRot - startRot) * ease}deg)`;
    });
  }

  onScrollFrame(updatePolaroidsScroll);
  window.addEventListener("resize", debounce(renderPolaroids, 180));

  // =========================================================
  // 5. BEFORE / AFTER SLIDER
  // =========================================================
  const baBox = document.getElementById("ba-box");
  const baRawWrap = document.getElementById("ba-raw-wrap");
  const baDivider = document.getElementById("ba-divider");
  const baAfter = document.getElementById("ba-after");
  const baBefore = document.getElementById("ba-before");
  const baPills = document.getElementById("ba-pills");
  let baIdx = Math.min(Math.max(0, Number((DATA.rawEdit && DATA.rawEdit.defaultIndex) || 0)), Math.max(0, ITEMS.length - 1));

  function syncBeforeWidth() {
    const w = baBox.getBoundingClientRect().width;
    if (w > 0) baBefore.style.width = `${w}px`;
  }

  function setBA(idx) {
    if (!ITEMS.length) return;
    baIdx = Math.min(ITEMS.length - 1, Math.max(0, idx));
    setImg("ba-after", ITEMS[baIdx].src);
    setImg("ba-before", ITEMS[baIdx].src);
    syncBeforeWidth();
    baPills.innerHTML = "";
    ITEMS.forEach((it, i) => {
      const b = document.createElement("button");
      b.textContent = it.code;
      b.className = `px-3 py-1 text-xs rounded-[2px] border ${
        i === baIdx ? "bg-[#ff5e1a] text-black border-[#ff5e1a] font-bold" : "border-white/15 text-[#9e978e] hover:border-[#ff5e1a]"
      }`;
      b.addEventListener("click", () => setBA(i));
      baPills.appendChild(b);
    });
  }

  function updateSlider(clientX) {
    const r = baBox.getBoundingClientRect();
    const pct = Math.min(96, Math.max(4, ((clientX - r.left) / r.width) * 100));
    baRawWrap.style.width = `${pct}%`;
    baDivider.style.left = `${pct}%`;
    baBefore.style.width = `${r.width}px`;
  }
  window.addEventListener("resize", syncBeforeWidth);
  let baDrag = false;
  baBox.addEventListener("pointerdown", (e) => {
    baDrag = true;
    updateSlider(e.clientX);
  });
  window.addEventListener("pointerup", () => {
    baDrag = false;
  });
  window.addEventListener("pointermove", (e) => {
    if (baDrag) updateSlider(e.clientX);
  });

  // =========================================================
  // 6. ALBUM & VIDEO LIGHTBOX MODAL + REELS GALLERY
  // =========================================================
  const albModal = document.getElementById("album-modal");
  const albSub = document.getElementById("alb-sub");
  const albTitle = document.getElementById("alb-title");
  const albMainImg = document.getElementById("alb-main-img");
  const albMainVid = document.getElementById("alb-main-vid");
  const albPlayBtn = document.getElementById("alb-play-vid");
  const albThumbs = document.getElementById("alb-thumbs");
  let albIdx = 0;
  let albPhotoIdx = 0;
  let albGallery = [];
  let modalMode = "album";
  let activeReelList = REELS;
  let activeReelIdx = 0;

  function highlightThumb(activeIndex) {
    albThumbs.querySelectorAll("button").forEach((btn, i) => {
      btn.classList.toggle("border-[#ff5e1a]", i === activeIndex);
      btn.classList.toggle("border-white/15", i !== activeIndex);
    });
  }

  function stopModalVideo() {
    albMainVid.pause();
    albMainVid.removeAttribute("src");
    albMainVid.removeAttribute("poster");
    albMainVid.load();
    albMainVid.classList.add("hidden");
  }

  function playModalVideo(videoSrc, posterSrc) {
    albMainImg.classList.add("hidden");
    albMainVid.poster = posterSrc || "";
    albMainVid.src = videoSrc;
    albMainVid.classList.remove("hidden");
    albMainVid.play().catch(() => {});
  }

  function showAlbumPhoto(photoIdx) {
    if (!albGallery.length) return;
    albPhotoIdx = ((photoIdx % albGallery.length) + albGallery.length) % albGallery.length;
    const item = ITEMS[albIdx];
    stopModalVideo();
    albMainImg.classList.remove("hidden");
    setImg("alb-main-img", albGallery[albPhotoIdx]);
    albSub.textContent = `${item.code} / ${item.cat} • صورة ${albPhotoIdx + 1} من ${albGallery.length}`;
    albPlayBtn.textContent = item.videoSrc ? "▶ تشغيل الفيديو" : "الصورة التالية ←";
    highlightThumb(albPhotoIdx);
  }

  function showReelVideo(rIdx) {
    if (!activeReelList.length) return;
    activeReelIdx = ((rIdx % activeReelList.length) + activeReelList.length) % activeReelList.length;
    const r = activeReelList[activeReelIdx];
    albTitle.textContent = r.title;
    albSub.textContent =
      activeReelList.length === 1
        ? `${r.cat} • ${r.views}`
        : `${r.cat} • ${r.views} • فيديو ${activeReelIdx + 1} من ${activeReelList.length}`;
    albPlayBtn.textContent = "الفيديو التالي ←";
    playModalVideo(r.video, r.thumb);
    highlightThumb(activeReelIdx);
  }

  function closeAlbum() {
    stopModalVideo();
    albModal.classList.add("hidden");
  }

  function openAlbum(idx) {
    if (!ITEMS[idx]) return;
    modalMode = "album";
    albIdx = idx;
    const item = ITEMS[idx];
    albTitle.textContent = item.title;
    albGallery = item.album && item.album.length > 0 ? item.album : [item.src];

    albPlayBtn.classList.remove("hidden");
    albThumbs.classList.remove("hidden");
    albThumbs.innerHTML = "";
    albGallery.forEach((srcUrl, pIdx) => {
      const b = document.createElement("button");
      b.className = "aspect-video overflow-hidden rounded-[2px] border border-white/15 hover:border-[#ff5e1a] transition-colors";
      b.innerHTML = imgTag({ src: srcUrl, alt: item.title, cls: "w-full h-full object-cover object-top", sizes: "(max-width: 768px) 22vw, 120px", lazy: true });
      b.addEventListener("click", () => showAlbumPhoto(pIdx));
      albThumbs.appendChild(b);
    });

    showAlbumPhoto(0);
    albModal.classList.remove("hidden");
  }

  function openReel(reelIdx, list) {
    modalMode = "reel";
    activeReelList = list || REELS;
    const singleMode = activeReelList.length <= 1;
    albPlayBtn.classList.toggle("hidden", singleMode);
    albThumbs.classList.toggle("hidden", singleMode);
    albThumbs.innerHTML = "";

    if (!singleMode) {
      activeReelList.forEach((r, idx) => {
        const b = document.createElement("button");
        b.className = "relative aspect-video overflow-hidden rounded-[2px] border border-white/15 hover:border-[#ff5e1a] transition-colors text-right";
        b.innerHTML = `
          ${imgTag({ src: r.thumb, alt: "", cls: "w-full h-full object-cover object-top", sizes: "(max-width: 768px) 30vw, 160px", lazy: true })}
          <div class="absolute inset-0 bg-black/40 flex items-end p-1.5">
            <span class="text-[10px] font-bold text-white truncate">${esc(r.title)}</span>
          </div>
          <span class="absolute top-1.5 left-1.5 w-6 h-6 rounded-full bg-[#ff5e1a] text-black flex items-center justify-center">${PLAY_ICON_SVG}</span>
        `;
        b.addEventListener("click", () => showReelVideo(idx));
        albThumbs.appendChild(b);
      });
    }

    showReelVideo(reelIdx);
    albModal.classList.remove("hidden");
  }

  albPlayBtn.addEventListener("click", () => {
    if (modalMode === "reel") {
      if (activeReelList.length > 1) showReelVideo(activeReelIdx + 1);
      return;
    }
    const item = ITEMS[albIdx];
    if (item.videoSrc) {
      if (albMainVid.classList.contains("hidden")) {
        playModalVideo(item.videoSrc, item.src);
        albPlayBtn.textContent = "عودة للصور 📷";
      } else {
        showAlbumPhoto(albPhotoIdx);
      }
    } else {
      showAlbumPhoto(albPhotoIdx + 1);
    }
  });
  document.getElementById("close-album").addEventListener("click", closeAlbum);
  albModal.addEventListener("click", (e) => {
    if (e.target === albModal) closeAlbum();
  });
  window.addEventListener("keydown", (e) => {
    if (albModal.classList.contains("hidden")) return;
    if (e.key === "Escape") closeAlbum();
    else if (e.key === "ArrowLeft") {
      if (modalMode === "reel") {
        if (activeReelList.length > 1) showReelVideo(activeReelIdx + 1);
      } else {
        showAlbumPhoto(albPhotoIdx + 1);
      }
    } else if (e.key === "ArrowRight") {
      if (modalMode === "reel") {
        if (activeReelList.length > 1) showReelVideo(activeReelIdx - 1);
      } else {
        showAlbumPhoto(albPhotoIdx - 1);
      }
    }
  });

  const reelsGrid = document.getElementById("reels-grid");
  const reelsFilters = document.getElementById("reels-filters");
  const reelsToggleBtn = document.getElementById("reels-toggle-all");
  let activeReelCat = "الكل";
  let showAllReels = false;

  function renderReels() {
    const filtered = activeReelCat === "الكل" ? REELS : REELS.filter((r) => r.cat === activeReelCat);
    const visible = activeReelCat === "الكل" && !showAllReels ? filtered.slice(0, 12) : filtered;

    reelsFilters.innerHTML = "";
    REEL_CATS.forEach((cat) => {
      const count = cat === "الكل" ? REELS.length : REELS.filter((r) => r.cat === cat).length;
      const b = document.createElement("button");
      b.textContent = `${cat} (${count})`;
      b.className = `px-3.5 py-1.5 text-[11px] font-bold rounded-full border transition-all ${
        cat === activeReelCat ? "bg-[#ff5e1a] text-black border-[#ff5e1a]" : "border-white/15 text-[#9e978e] hover:border-[#ff5e1a] hover:text-white"
      }`;
      b.addEventListener("click", () => {
        activeReelCat = cat;
        showAllReels = false;
        renderReels();
      });
      reelsFilters.appendChild(b);
    });

    reelsGrid.innerHTML = "";
    // الريلز المرفوعة بس هي اللي تفتح في المودال — ريلز إنستجرام بتتشاف جوه الكارت نفسه
    const modalList = visible.filter((r) => !reelInstagram(r));
    visible.forEach((r) => {
      const ig = reelInstagram(r);
      const rawIg = r.igUrl ? String(r.igUrl).trim() : "";
      if (ig || rawIg) {
        // كارت غلاف للريل من إنستجرام — بدون أي iframe، وبيفتح الريل في تاب جديد
        const igCard = document.createElement("a");
        igCard.href = safeUrl(ig ? ig.url : rawIg, "#");
        igCard.target = "_blank";
        igCard.rel = "noopener noreferrer";
        igCard.className = "group relative aspect-[9/16] rounded-[4px] overflow-hidden border border-white/10 hover:border-[#ff5e1a] bg-[#141210] text-right transition-all shadow-lg block";
        igCard.style.gridColumn = "span 2 / span 2";
        igCard.innerHTML = `
          ${
            r.thumb
              ? imgTag({ src: r.thumb, alt: "", cls: "absolute inset-0 w-full h-full object-cover object-top transition-transform duration-500 group-hover:scale-105", sizes: "(max-width: 640px) 44vw, 280px", lazy: true })
              : `<div class="absolute inset-0 bg-gradient-to-br from-[#2a1c11] via-[#141210] to-black"></div>`
          }
          <div class="absolute inset-0 bg-gradient-to-t from-black/90 via-black/20 to-transparent"></div>
          <span class="absolute top-2.5 right-2.5 bg-black/75 text-[#f4f1ea] text-[9px] font-bold px-2 py-0.5 rounded-[2px]">إنستجرام</span>
          <span class="absolute top-2.5 left-2.5 w-8 h-8 rounded-full bg-[#ff5e1a]/90 group-hover:bg-[#ff5e1a] text-black flex items-center justify-center shadow-lg transition-transform group-hover:scale-110">${PLAY_ICON_SVG}</span>
          <div class="absolute bottom-2.5 right-2.5 left-2.5">
            <p class="text-[9px] text-[#ff5e1a] font-bold truncate">${esc(r.cat || "ريلز")}</p>
            <p class="text-xs font-extrabold text-white truncate">${esc(r.title)}</p>
            <p class="text-[10px] text-[#cfc8bd] mt-0.5">شوف الريل على إنستجرام ↗</p>
          </div>
        `;
        // لو صورة الغلاف مش موجودة، نشيلها ونسيب التدرّج والعنوان بدل أيقونة صورة مكسورة
        const igThumbEl = igCard.querySelector("img");
        if (igThumbEl) igThumbEl.addEventListener("error", () => igThumbEl.remove());
        reelsGrid.appendChild(igCard);
        return;
      }
      const card = document.createElement("button");
      card.className = "group relative aspect-[9/16] rounded-[4px] overflow-hidden border border-white/10 hover:border-[#ff5e1a] bg-[#141210] text-right transition-all shadow-lg";
      card.innerHTML = `
        ${imgTag({ src: r.thumb, alt: "", cls: "w-full h-full object-cover object-top transition-transform duration-500 group-hover:scale-105", sizes: "(max-width: 640px) 44vw, 280px", lazy: true })}
        <div class="absolute inset-0 bg-gradient-to-t from-black/90 via-black/15 to-transparent"></div>
        <span class="absolute top-2.5 left-2.5 w-8 h-8 rounded-full bg-[#ff5e1a]/90 group-hover:bg-[#ff5e1a] text-black flex items-center justify-center shadow-lg transition-transform group-hover:scale-110">${PLAY_ICON_SVG}</span>
        <span class="absolute top-2.5 right-2.5 bg-black/70 text-[#f4f1ea] text-[9px] font-bold px-2 py-0.5 rounded-[2px]">${esc(r.views)}</span>
        <div class="absolute bottom-2.5 right-2.5 left-2.5">
          <p class="text-[9px] text-[#ff5e1a] font-bold truncate">${esc(r.cat)}</p>
          <p class="text-xs font-extrabold text-white truncate">${esc(r.title)}</p>
        </div>
      `;
      card.addEventListener("click", () => openReel(modalList.indexOf(r), modalList));
      reelsGrid.appendChild(card);
    });

    if (activeReelCat === "الكل" && filtered.length > 12) {
      reelsToggleBtn.classList.remove("hidden");
      reelsToggleBtn.textContent = showAllReels ? "عرض أقل ↑" : `عرض كل الفيديوهات (${filtered.length})`;
    } else {
      reelsToggleBtn.classList.add("hidden");
    }
  }

  reelsToggleBtn.addEventListener("click", () => {
    showAllReels = !showAllReels;
    renderReels();
  });

  // =========================================================
  // 7. WHATSAPP BOOKING FORM
  // =========================================================
  const bForm = document.getElementById("booking-form");
  const bSucc = document.getElementById("booking-success");
  const bWaLink = document.getElementById("booking-wa-link");
  const bPkgWrap = document.getElementById("booking-package-wrap");
  const bPkgName = document.getElementById("booking-package-name");
  let selectedPackage = "";

  function setSelectedPackage(name) {
    selectedPackage = name || "";
    if (bPkgName) bPkgName.textContent = selectedPackage;
    if (bPkgWrap) bPkgWrap.classList.toggle("hidden", !selectedPackage);
  }

  function bindPackageButtons() {
    document.querySelectorAll(".pkg-book-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        setSelectedPackage(btn.getAttribute("data-package") || "");
      });
    });
  }

  const pkgClear = document.getElementById("booking-package-clear");
  if (pkgClear) pkgClear.addEventListener("click", () => setSelectedPackage(""));

  bForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const name = document.getElementById("booking-name").value.trim();
    const phone = document.getElementById("booking-phone").value.trim();
    const date = document.getElementById("booking-date").value;
    const type = document.getElementById("booking-type").value;
    const notes = document.getElementById("booking-notes").value.trim();

    const lines = [
      "السلام عليكم، حابب أحجز جلسة تصوير:",
      `• الاسم: ${name}`,
      `• رقم الواتساب: ${phone}`,
      `• التاريخ: ${date}`,
      `• نوع الجلسة: ${type}`,
      `• الباقة المختارة: ${selectedPackage || "غير محددة"}`,
    ];
    if (notes) lines.push(`• التفاصيل: ${notes}`);

    const waUrl = `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(lines.join("\n"))}`;
    if (bWaLink) bWaLink.href = waUrl;
    window.open(waUrl, "_blank", "noopener,noreferrer");
    bForm.classList.add("hidden");
    bSucc.classList.remove("hidden");
  });
  document.getElementById("booking-reset").addEventListener("click", () => {
    bForm.reset();
    setSelectedPackage("");
    bSucc.classList.add("hidden");
    bForm.classList.remove("hidden");
  });

  applySiteConfig();
  buildArchiveCards();
  renderArchivePills();
  renderRooms();
  renderPolaroids();
  setBA(baIdx);
  renderReels();
  setupRevealAnimations();
  bindPackageButtons();
})();
