/* مودال اختيار الوسائط من المكتبة */
import { S } from "./state.js";
import { esc, mediaModal, mediaModalGrid, mediaModalTitle, mediaModalUpload, mediaSearch, showToast, uploadSingleFile } from "./ui.js";
export function renderMediaPickerGrid() {
  const list = S.mediaPickerType === "video" ? S.mediaLib.videos : S.mediaLib.images;
  const q = mediaSearch.value.trim().toLowerCase();
  const filtered = list.filter((p) => !q || p.toLowerCase().includes(q));

  mediaModalGrid.innerHTML = filtered
    .map((p) => {
      const mediaEl =
        S.mediaPickerType === "video"
          ? `<video src="${esc(p)}" class="w-full h-24 object-cover rounded bg-black" muted></video>`
          : `<img src="${esc(p)}" loading="lazy" alt="" class="w-full h-24 object-cover object-top rounded bg-black" />`;
      return `
        <button type="button" class="text-right bg-[#0b0a09] border border-white/10 hover:border-[#ff5e1a] rounded-lg p-2 space-y-1.5 pick-choice" data-path="${esc(p)}">
          ${mediaEl}
          <p class="text-[10px] text-[#b5aca0] truncate" dir="ltr">${esc(p)}</p>
        </button>
      `;
    })
    .join("");

  mediaModalGrid.querySelectorAll(".pick-choice").forEach((btn) =>
    btn.addEventListener("click", () => {
      const chosen = btn.getAttribute("data-path");
      mediaModal.classList.add("hidden");
      if (S.mediaPickerCb) S.mediaPickerCb(chosen);
    })
  );
}
export function openMediaPicker(kind, onSelect) {
  S.mediaPickerType = kind;
  S.mediaPickerCb = onSelect;
  mediaModalTitle.textContent = kind === "video" ? "اختيار فيديو من المكتبة" : "اختيار صورة من المكتبة";
  mediaModalUpload.accept = kind === "video" ? "video/*" : "image/*";
  mediaSearch.value = "";
  renderMediaPickerGrid();
  mediaModal.classList.remove("hidden");
}

export function initPicker() {
mediaSearch.addEventListener("input", renderMediaPickerGrid);
document.getElementById("close-media-modal").addEventListener("click", () => mediaModal.classList.add("hidden"));
mediaModal.addEventListener("click", (e) => {
  if (e.target === mediaModal) mediaModal.classList.add("hidden");
});
mediaModalUpload.addEventListener("change", async () => {
  const file = mediaModalUpload.files && mediaModalUpload.files[0];
  if (!file) return;
  try {
    showToast("جارٍ رفع الملف...");
    const p = await uploadSingleFile(file, S.mediaPickerType);
    mediaModal.classList.add("hidden");
    if (S.mediaPickerCb) S.mediaPickerCb(p);
    showToast("تم الرفع والاختيار ✓");
  } catch (err) {
    showToast(err.message, true);
  }
});
}
