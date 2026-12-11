/* شريط السينما — ريلز أفقية بتوقف على الريل اللي في النص وبتشغّله بدون صوت */
export function initReels(ctx) {
  const { REELS, REEL_CATS, esc, imgTag, reelInstagram, safeUrl, openReel } = ctx;

  const rail = document.getElementById("reels-rail");
  const filtersEl = document.getElementById("reels-filters");
  const dotsEl = document.getElementById("reels-dots");
  const countEl = document.getElementById("reels-count");
  const toggleBtn = document.getElementById("reels-toggle-all");
  const nextBtn = document.getElementById("reels-next");
  const prevBtn = document.getElementById("reels-prev");

  const INITIAL_COUNT = 12;
  const PLAY_SVG = '<svg class="ico-play" viewBox="0 0 12 12" aria-hidden="true"><polygon points="3,1.5 10.5,6 3,10.5"></polygon></svg>';
  const EQ_SVG = '<span class="eq" aria-hidden="true"><i></i><i></i><i></i></span>';
  const EXPAND_SVG = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M9 2h5v5M7 14H2V9M14 2l-5 5M2 14l5-5" stroke-linecap="round"/></svg>';

  let activeCat = "الكل";
  let showAll = false;
  let items = [];
  let current = -1;
  let ticking = false;
  let inView = false;

  const pad = (n) => (n < 10 ? "0" : "") + n;

  function visibleList() {
    const filtered = activeCat === "الكل" ? REELS : REELS.filter((r) => r.cat === activeCat);
    return activeCat === "الكل" && !showAll ? filtered.slice(0, INITIAL_COUNT) : filtered;
  }

  // الريلز المرفوعة بس هي اللي بتتفتح في المودال
  function modalList() {
    return items.filter((r) => !reelInstagram(r));
  }

  function videoOf(card) {
    return card ? card.querySelector("video.vid") : null;
  }

  function progressOf(card) {
    return card ? card.querySelector(".bar i") : null;
  }

  // الفيديو بيتحمّل بس لما الشريط يبقى ظاهر على الشاشة (توفير داتا)
  function syncPlayback() {
    rail.querySelectorAll(".reel").forEach((card, k) => {
      const vid = videoOf(card);
      if (!vid) return;
      if (k === current && inView) {
        if (!vid.getAttribute("src") && vid.dataset.src) vid.setAttribute("src", vid.dataset.src);
        const p = vid.play();
        if (p && p.catch) p.catch(() => {});
      } else {
        vid.pause();
        vid.classList.remove("is-live");
      }
    });
  }

  function setActive(idx, opts = {}) {
    if (idx < 0 || idx >= items.length || idx === current) return;
    const previous = current;
    current = idx;

    const cards = rail.querySelectorAll(".reel");
    cards.forEach((card, k) => {
      const on = k === idx;
      card.classList.toggle("is-active", on);
      card.setAttribute("aria-current", on ? "true" : "false");
      const vid = videoOf(card);
      const bar = progressOf(card);
      if (on) matchRatio(card);
      if (!vid) return;
      if (on) {
        if (!vid.dataset.wired) {
          vid.dataset.wired = "1";
          vid.addEventListener("playing", () => vid.classList.add("is-live"));
          vid.addEventListener("timeupdate", () => {
            const b = progressOf(card);
            if (vid.duration && b) b.style.width = (vid.currentTime / vid.duration) * 100 + "%";
          });
        }
      } else {
        vid.pause();
        vid.classList.remove("is-live");
        if (bar) bar.style.width = "0%";
      }
    });
    if (previous >= 0) {
      const oldVid = videoOf(cards[previous]);
      if (oldVid) oldVid.pause();
    }

    dotsEl.querySelectorAll(".dot").forEach((d, k) => d.classList.toggle("is-on", k === idx));
    countEl.innerHTML = pad(idx + 1) + " <span>/ " + pad(items.length) + "</span>";
    if (!opts.silentScroll) centreOn(idx);
    syncPlayback();
  }

  function centreOn(idx) {
    const card = rail.querySelectorAll(".reel")[idx];
    if (!card) return;
    const railBox = rail.getBoundingClientRect();
    const box = card.getBoundingClientRect();
    rail.scrollLeft += box.left + box.width / 2 - (railBox.left + railBox.width / 2);
  }

  function nearest() {
    const railBox = rail.getBoundingClientRect();
    const mid = railBox.left + railBox.width / 2;
    let best = 0;
    let dist = Infinity;
    rail.querySelectorAll(".reel").forEach((card, k) => {
      const box = card.getBoundingClientRect();
      const d = Math.abs(box.left + box.width / 2 - mid);
      if (d < dist) {
        dist = d;
        best = k;
      }
    });
    return best;
  }

  function go(idx) {
    const target = Math.max(0, Math.min(items.length - 1, idx));
    const card = rail.querySelectorAll(".reel")[target];
    if (card) card.scrollIntoView({ behavior: "smooth", inline: "center", block: "nearest" });
    setActive(target, { silentScroll: true });
  }

  // نسبة الكارت تتبع مقاس الغلاف الأصلي (مفيش قص ولا تمديد)
  function matchRatio(card) {
    const frame = card.querySelector(".frame");
    const thumb = card.querySelector("img.thumb");
    if (!frame || !thumb || frame.style.aspectRatio) return;
    const w = thumb.naturalWidth;
    const h = thumb.naturalHeight;
    if (w > 0 && h > 0) frame.style.aspectRatio = w + " / " + h;
  }

  function buildCard(item, idx) {
    const ig = reelInstagram(item);
    const rawIg = item.igUrl ? String(item.igUrl).trim() : "";
    const isIg = Boolean(ig || rawIg);
    const title = item.title || item.cat || "ريل";

    const card = document.createElement(isIg ? "a" : "article");
    card.className = "reel";
    card.dataset.i = String(idx);
    if (isIg) {
      card.href = safeUrl(ig ? ig.url : rawIg, "#");
      card.target = "_blank";
      card.rel = "noopener noreferrer";
    } else {
      card.setAttribute("role", "button");
      card.tabIndex = 0;
    }
    card.setAttribute("aria-label", title);

    const video = item.videoSrc || item.video || "";
    card.innerHTML = `
      <div class="frame">
        ${
          item.thumb
            ? imgTag({ src: item.thumb, alt: title, cls: "thumb", sizes: "(max-width: 767px) 240px, 296px", lazy: true })
            : '<div class="thumb" style="background:linear-gradient(135deg,#2a1c11,#141210 55%,#000)"></div>'
        }
        ${video ? `<video class="vid" muted loop playsinline preload="none" data-src="${esc(video)}"></video>` : ""}
        <div class="shade"></div>
        <div class="badge" aria-hidden="true">${PLAY_SVG}${EQ_SVG}</div>
        ${item.views ? `<span class="views">${esc(item.views)} مشاهدة</span>` : ""}
        <div class="bot">
          <p class="cat">${esc(isIg ? "إنستجرام" : item.cat || "")}</p>
          <p class="title">${esc(title)}</p>
        </div>
        ${video ? `<button type="button" class="expand" aria-label="شوف الريل في العارض الكبير">${EXPAND_SVG}</button>` : ""}
        <div class="bar"><i></i></div>
      </div>
    `;

    const thumb = card.querySelector("img.thumb");
    if (thumb) {
      matchRatio(card);
      thumb.addEventListener("load", () => matchRatio(card), { once: true });
      thumb.addEventListener("error", () => thumb.remove(), { once: true });
    }

    const expand = card.querySelector(".expand");
    if (expand) {
      expand.addEventListener("click", (event) => {
        event.preventDefault();
        event.stopPropagation();
        const list = modalList();
        const at = list.indexOf(item);
        if (at >= 0) openReel(at, list);
      });
    }

    card.addEventListener("keydown", (event) => {
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        card.click();
      }
    });

    card.addEventListener("click", (event) => {
      if (event.target.closest(".expand")) return;
      if (isIg) return; // لينك إنستجرام بيفتح في تاب جديد زي الأول
      if (idx !== current) {
        go(idx);
        return;
      }
      const vid = videoOf(card);
      if (!vid) return;
      if (vid.paused) {
        if (!vid.getAttribute("src") && vid.dataset.src) vid.setAttribute("src", vid.dataset.src);
        const p = vid.play();
        if (p && p.catch) p.catch(() => {});
      } else {
        vid.pause();
        vid.classList.remove("is-live");
      }
    });

    return card;
  }

  function renderChips() {
    filtersEl.innerHTML = "";
    REEL_CATS.forEach((cat) => {
      const count = cat === "الكل" ? REELS.length : REELS.filter((r) => r.cat === cat).length;
      const b = document.createElement("button");
      b.type = "button";
      b.className = "chip" + (cat === activeCat ? " is-on" : "");
      b.textContent = `${cat} (${count})`;
      b.addEventListener("click", () => {
        activeCat = cat;
        showAll = false;
        renderReels();
      });
      filtersEl.appendChild(b);
    });
  }

  function renderReels() {
    items = visibleList();
    current = -1;
    renderChips();

    rail.innerHTML = "";
    items.forEach((item, idx) => rail.appendChild(buildCard(item, idx)));

    dotsEl.innerHTML = "";
    items.forEach((item, idx) => {
      const dot = document.createElement("span");
      dot.className = "dot";
      dot.dataset.i = String(idx);
      dot.addEventListener("click", () => go(idx));
      dotsEl.appendChild(dot);
    });

    const filtered = activeCat === "الكل" ? REELS : REELS.filter((r) => r.cat === activeCat);
    if (activeCat === "الكل" && filtered.length > INITIAL_COUNT) {
      toggleBtn.classList.remove("hidden");
      toggleBtn.textContent = showAll ? "عرض أقل ↑" : `عرض كل الفيديوهات (${filtered.length})`;
    } else {
      toggleBtn.classList.add("hidden");
    }

    if (!items.length) {
      countEl.innerHTML = "00 <span>/ 00</span>";
      return;
    }

    // نبدأ من أول ريل ونثبّته في النص
    rail.scrollLeft = 0;
    setActive(0, { silentScroll: true });
    requestAnimationFrame(() => centreOn(0));
  }

  rail.addEventListener(
    "scroll",
    () => {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(() => {
        setActive(nearest(), { silentScroll: true });
        ticking = false;
      });
    },
    { passive: true }
  );

  rail.addEventListener("keydown", (event) => {
    if (event.key === "ArrowLeft") go(current + 1);
    if (event.key === "ArrowRight") go(current - 1);
  });

  if (nextBtn) nextBtn.addEventListener("click", () => go(current - 1));
  if (prevBtn) prevBtn.addEventListener("click", () => go(current + 1));

  if (toggleBtn) {
    toggleBtn.addEventListener("click", () => {
      showAll = !showAll;
      renderReels();
    });
  }

  window.addEventListener("resize", () => centreOn(current));

  if ("IntersectionObserver" in window) {
    const io = new IntersectionObserver(
      (entries) => {
        inView = entries[0].isIntersecting;
        syncPlayback();
      },
      { threshold: 0.25 }
    );
    io.observe(rail);
  } else {
    inView = true;
  }

  return { renderReels };
}
