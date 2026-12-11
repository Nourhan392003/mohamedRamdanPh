/* beforeafter */
export function initBeforeAfter(ctx) {
  const { DATA, ITEMS, setImg } = ctx;
  // =========================================================
  // 5. BEFORE / AFTER SLIDER
  // =========================================================
  const baBox = document.getElementById("ba-box");
  const baRawWrap = document.getElementById("ba-raw-wrap");
  const baDivider = document.getElementById("ba-divider");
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
  return { setBADefault: () => setBA(baIdx) };
}
