/* config */
export function initConfig(ctx) {
  const { DATA, esc, safeUrl, setImg, setText, whatsappNumber } = ctx;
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
  return { applySiteConfig };
}
