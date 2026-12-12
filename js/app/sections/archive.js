/* archive */
export function initArchive(ctx) {
  const { ITEMS, debounce, esc, imgTag, onScrollFrame, openAlbum } = ctx;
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

  // قياس القسم مرة واحدة (بعد بناء الكروت وعلى أي resize) بدل getBoundingClientRect كل فريم
  let archiveTop = 0;
  let archiveH = 0;
  let maxArcScroll = 1;
  let lastFloat = -1;
  function measureArchive() {
    if (!archiveSection) return;
    archiveTop = window.scrollY + archiveSection.getBoundingClientRect().top;
    archiveH = archiveSection.offsetHeight;
    maxArcScroll = Math.max(1, archiveH - window.innerHeight);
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

    let activeChanged = false;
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
      // الحاجات اللي بتتغيّر بس لما الكارت النشط يتغيّر (بوردر/ترتيب/كابشن) — مش كل فريم
      const nowActive = isActive;
      if (card._wasActive !== nowActive) {
        card._wasActive = nowActive;
        activeChanged = true;
        card.style.zIndex = nowActive ? 40 : Math.round(30 - absOff * 5);
        card.style.borderColor = nowActive ? "#ff5e1a" : "rgba(255,255,255,0.12)";
        if (card._cap) card._cap.style.opacity = nowActive ? "1" : "0.25";
        if (card._badge) card._badge.style.opacity = nowActive ? "1" : "0.4";
      }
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
    const y = window.scrollY;
    // القسم بره الشاشة؟ مفيش أي شغل كل فريم
    if (y + window.innerHeight < archiveTop || y > archiveTop + archiveH) return;
    const scrolledInArc = Math.min(maxArcScroll, Math.max(0, y - archiveTop));
    const f = (scrolledInArc / maxArcScroll) * Math.max(0, ITEMS.length - 1);
    if (Math.abs(f - lastFloat) < 0.0008) return; // مفيش حركة تستاهل الكتابة
    lastFloat = f;
    arcFloat = f;
    positionArchiveCards(arcFloat);
  });

  document.getElementById("arc-prev").addEventListener("click", () => scrollToArchiveIndex(Math.max(0, arcIdx - 1)));
  document.getElementById("arc-next").addEventListener("click", () => scrollToArchiveIndex(Math.min(ITEMS.length - 1, arcIdx + 1)));
  window.addEventListener(
    "resize",
    debounce(() => {
      buildArchiveCards();
      renderArchivePills();
      measureArchive();
    }, 180)
  );
  measureArchive();
  return { buildArchiveCards, renderArchivePills };
}
