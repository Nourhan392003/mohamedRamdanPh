/* rooms */
export function initRooms(ctx) {
  const { ITEMS, esc, debounce, onScrollFrame, setImg, openAlbum } = ctx;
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
    measureRooms();
  }

  roomPreviewBox.addEventListener("click", () => openAlbum(activeRoomIdx));

  // مراكز الصفوف بتتحسب مرة واحدة (بعد الرسم وعلى أي resize) بدل getBoundingClientRect كل فريم
  let servicesTop = 0;
  let servicesH = 0;
  const rowMids = [];
  function measureRooms() {
    if (!servicesSection) return;
    servicesTop = window.scrollY + servicesSection.getBoundingClientRect().top;
    servicesH = servicesSection.offsetHeight;
    rowMids.length = 0;
    const base = window.scrollY;
    roomRowEls.forEach((row) => {
      const r = row.getBoundingClientRect();
      rowMids.push(base + r.top + r.height / 2);
    });
  }

  onScrollFrame(() => {
    if (roomManualLock || !ITEMS.length || servicesSection.classList.contains("hidden")) return;
    const y = window.scrollY;
    const vh = window.innerHeight;
    // فعّل القسم فقط لما يكون ظاهراً (داخل/قرب الشاشة)
    if (y + vh < servicesTop || y > servicesTop + servicesH) return;
    // اختر الصف الأقرب لخط المنتصف في الشاشة — الصورة والصف بيتغيّروا معاً
    const focusLine = y + vh * 0.5;
    let closest = 0;
    let bestDist = Infinity;
    for (let i = 0; i < rowMids.length; i++) {
      const dist = Math.abs(rowMids[i] - focusLine);
      if (dist < bestDist) {
        bestDist = dist;
        closest = i;
      }
    }
    if (closest !== activeRoomIdx) setActiveRoom(closest);
  });
  window.addEventListener("resize", debounce(() => measureRooms(), 180));
  measureRooms();
  return { renderRooms };
}
