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
    const pkgRail = document.getElementById("packages-rail");
    if (pkgRail) {
      renderPackageTickets(pkgRail, pk);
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
  // الباقات على شكل تذاكر سينما
  // =========================================================
  function ticketStamp(id, ringText, centerText, big) {
    return `<svg viewBox="0 0 120 120" aria-hidden="true">
      <defs><path id="${id}" d="M60,60 m-43,0 a43,43 0 1,1 86,0 a43,43 0 1,1 -86,0"/></defs>
      <circle cx="60" cy="60" r="53" fill="none" stroke="currentColor" stroke-width="2.4"/>
      <circle cx="60" cy="60" r="45" fill="none" stroke="currentColor" stroke-width="1" stroke-dasharray="3 4" opacity=".85"/>
      <text font-family="ui-monospace,monospace" font-size="8.4" letter-spacing="1.6" fill="currentColor" opacity=".95">
        <textPath href="#${id}" startOffset="50%" text-anchor="middle">${ringText}</textPath>
      </text>
      <text x="60" y="60" text-anchor="middle" font-family="Cairo,sans-serif" font-size="${big ? 13 : 11}" font-weight="800" fill="currentColor" dy="4">${centerText}</text>
      <line x1="34" y1="70" x2="86" y2="70" stroke="currentColor" stroke-width="1" opacity=".6"/>
    </svg>`;
  }

  const TEAR_PATH = "M0 0 L10 0 L6 9 L10 18 L5 28 L9 38 L4 47 L10 57 L6 66 L9 76 L4 86 L10 96 L5 106 L9 115 L4 125 L10 135 L6 145 L9 155 L4 165 L10 175 L5 185 L9 195 L4 205 L10 215 L6 225 L9 232 L4 240 L0 240 Z";

  function ticketMarkup(p, idx) {
    const num = String(idx + 1).padStart(2, "0");
    const hot = p.highlight === true;
    const feats = (p.features || [])
      .map((f) => `<li><i>✓</i><span>${esc(f)}</span></li>`)
      .join("");
    const price = String(p.price || "").trim();
    const priceHTML = price
      ? `<div class="pk-price">${esc(price)}<small dir="rtl">${esc(p.currency || "")}</small></div>`
      : '<div class="pk-price ask">تواصل للتسعير</div>';
    const stamp = hot
      ? `<div class="pk-stamp big">${ticketStamp("pkring" + idx, "MOHAMED RAMDAN · VISUALS · CAIRO ·", "الأكثر طلباً", true)}</div>`
      : `<div class="pk-stamp small">${ticketStamp("pkring" + idx, "ADMIT ONE · VISUAL STORY ·", "باقة", false)}</div>`;
    return `
      <article class="pk-ticket${hot ? " hot" : ""}" data-name="${esc(p.name)}">
        <div class="pk-body">
          <div class="pk-meta" dir="ltr"><b>TICKET</b> <span>No. ${num}</span> <span>·</span> <span>${esc(String(p.id || "PKG").toUpperCase())}</span></div>
          <h3 class="pk-name">${esc(p.name)}</h3>
          <ul class="pk-feats">${feats}</ul>
          <span class="pk-bignum">${num}</span>
          ${stamp}
        </div>
        <div class="pk-stub">
          <span class="pk-notch t"></span><span class="pk-notch b"></span>
          <svg class="pk-tear" viewBox="0 0 10 240" preserveAspectRatio="none" aria-hidden="true"><path fill="#0c0b0a" d="${TEAR_PATH}"/></svg>
          <div class="pk-price-wrap">
            <span class="pk-price-label">${price ? "سعر الباقة" : "السعر"}</span>
            ${priceHTML}
          </div>
          <a href="#booking" data-package="${esc(p.name)}" class="pk-cta pkg-book-btn">${esc(p.ctaText || "احجز الباقة")}</a>
          <div class="pk-barcode"></div>
          <div class="pk-serial">${hot ? "VIP · FRONT ROW" : "ADMIT ONE"}</div>
        </div>
      </article>`;
  }

  function renderPackageTickets(rail, list) {
    const visible = (list || []).filter((p) => p.visible !== false);
    const dotsEl = document.getElementById("pk-dots");
    const counterEl = document.getElementById("pk-counter");
    const hintEl = document.getElementById("pk-hint");
    const isPhone = () => window.matchMedia("(max-width: 639px)").matches;

    rail.innerHTML = visible.map((p, i) => ticketMarkup(p, i)).join("");
    const tickets = Array.from(rail.querySelectorAll(".pk-ticket"));

    if (!tickets.length) {
      if (counterEl) counterEl.textContent = "00 / 00";
      return;
    }

    if (dotsEl) {
      dotsEl.innerHTML = "";
      tickets.forEach((t, i) => {
        const d = document.createElement("i");
        if (i === 0) d.className = "on";
        d.addEventListener("click", () => {
          t.scrollIntoView({ behavior: "smooth", inline: "center", block: "nearest" });
          setActive(i);
        });
        dotsEl.appendChild(d);
      });
    }

    function setActive(idx) {
      tickets.forEach((t, k) => t.classList.toggle("is-active", k === idx));
      if (dotsEl) Array.from(dotsEl.children).forEach((d, k) => d.classList.toggle("on", k === idx));
      if (counterEl) {
        counterEl.innerHTML = `<b>${String(idx + 1).padStart(2, "0")}</b> / ${String(tickets.length).padStart(2, "0")}`;
      }
    }

    // الموبايل: التذكرة اللي في النص بس هي النشطة
    rail.addEventListener(
      "scroll",
      () => {
        if (!isPhone()) return;
        const box = rail.getBoundingClientRect();
        const mid = box.left + box.width / 2;
        let best = 0;
        let dist = Infinity;
        tickets.forEach((t, i) => {
          const r = t.getBoundingClientRect();
          const d = Math.abs(r.left + r.width / 2 - mid);
          if (d < dist) {
            dist = d;
            best = i;
          }
        });
        setActive(best);
      },
      { passive: true }
    );

    tickets.forEach((t, i) => {
      t.addEventListener("click", (event) => {
        if (!isPhone() || t.classList.contains("is-active") || event.target.closest(".pk-cta")) return;
        t.scrollIntoView({ behavior: "smooth", inline: "center", block: "nearest" });
        setActive(i);
      });
    });

    if (!isPhone()) {
      tickets.forEach((t) => t.classList.add("is-active"));
      if (hintEl) hintEl.textContent = "";
    } else {
      setActive(0);
    }
  }


  return { applySiteConfig };
}
