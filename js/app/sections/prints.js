/* prints */
export function initPrints(ctx) {
  const { PLAY_ICON_SVG, POLAROID_ITEMS, debounce, esc, imgTag, onScrollFrame, openReel } = ctx;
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
  return { renderPolaroids };
}
