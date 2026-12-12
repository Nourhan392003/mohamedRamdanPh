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
      // مكان البداية ثابت على left/top — الحركة كلها بتبقى transform (مش layout)
      const startX = parseFloat(item.startX || `${((idx % 5) * 18 + 14)}%`);
      const startY = parseFloat(item.startY || `${((idx % 3) * 24 + 24)}%`);
      const startRot = parseFloat(item.startRot || (idx % 2 === 0 ? "-10deg" : "10deg"));
      p.style.left = `${startX}%`;
      p.style.top = `${startY}%`;
      p.style.transform = `translate(-50%, -50%) rotate(${startRot}deg)`;
      polCollage.appendChild(p);
      polEls.push({ el: p, item, idx, count, startX, startY, startRot });
    });
    measurePrints();
    lastProg = -1;
    updatePolaroidsScroll();
  }

  // قياس القسم والكولاج مرة واحدة — كل فريم بيقرأ scrollY بس (مش layout)
  let printsTop = 0;
  let printsH = 0;
  let printsMax = 1;
  let collageW = 1;
  let collageH = 1;
  let lastProg = -1;
  function measurePrints() {
    if (!printsSection) return;
    printsTop = window.scrollY + printsSection.getBoundingClientRect().top;
    printsH = printsSection.offsetHeight;
    printsMax = Math.max(1, printsH - window.innerHeight);
    collageW = polCollage.clientWidth || 1;
    collageH = polCollage.clientHeight || 1;
  }

  function updatePolaroidsScroll() {
    if (!polEls.length || printsSection.classList.contains("hidden")) return;
    const y = window.scrollY;
    if (y + window.innerHeight < printsTop || y > printsTop + printsH) return;
    const prog = Math.min(1, Math.max(0, (y - printsTop) / printsMax));
    if (Math.abs(prog - lastProg) < 0.0008) return;
    lastProg = prog;
    const ease = 1 - Math.pow(1 - prog, 2.5);

    polEls.forEach(({ el, item, idx, count, startX, startY, startRot }) => {
      const cols = Math.max(1, Math.ceil(count / 2));
      const row = Math.floor(idx / cols);
      const col = idx % cols;

      const rowShift = row === 1 ? 3 : -2;
      const targetX = ((col + 0.5) / cols) * 84 + 8 + rowShift;
      const targetY = (row === 0 ? 31 : 70) + (col % 2 === 0 ? -2.2 : 2.2);
      const targetRot = parseFloat(item.endRot || "0");

      // الإزاحة بالـ px جوه transform بدل ما نغيّر left/top (اللي بتعمل layout كل فريم)
      const dx = ((targetX - startX) / 100) * collageW * ease;
      const dy = ((targetY - startY) / 100) * collageH * ease;
      const rot = startRot + (targetRot - startRot) * ease;
      el.style.transform = `translate(-50%, -50%) translate3d(${dx.toFixed(2)}px, ${dy.toFixed(2)}px, 0) rotate(${rot}deg)`;
    });
  }

  measurePrints();
  onScrollFrame(updatePolaroidsScroll);
  window.addEventListener("resize", debounce(() => { renderPolaroids(); measurePrints(); }, 180));
  return { renderPolaroids };
}
