/* reels */
export function initReels(ctx) {
  const { PLAY_ICON_SVG, REELS, REEL_CATS, esc, imgTag, reelInstagram, safeUrl, openReel } = ctx;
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
  return { renderReels };
}
