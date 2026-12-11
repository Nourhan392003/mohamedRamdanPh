/* تاب prints */
import { bindMoveButtons, editorActionsHtml, editorCloseBtnClass, fieldMedia, fieldSelect, fieldText, renderPanelCard, scrollToEditor } from "../fields.js";
import { S } from "../state.js";
import { adminContent, confirmDelete, esc, markDirty, showToast } from "../ui.js";
import { refresh } from "../router.js";
export function render() {
  const headerCard = renderPanelCard(
    "إعدادات قسم PICK A print.",
    "كل صورة في هذا القسم تفتح الفيديو الخاص بها وحدها عند الضغط عليها.",
    `
    <div class="grid grid-cols-1 sm:grid-cols-3 gap-4">
      ${fieldText("العنوان الرئيسي", "prints.headingMain", { ltr: true })}
      ${fieldText("الكلمة المائلة", "prints.headingAccent", { ltr: true })}
      ${fieldText("النص التوضيحي", "prints.subtitle")}
    </div>
    `
  );

  const rows = S.siteData.prints.items
    .map(
      (item, idx) => `
    <div class="bg-[#0b0a09] border ${S.editingPrintIdx === idx ? "border-[#ff5e1a]" : "border-white/10"} rounded-xl p-4 flex flex-wrap items-center justify-between gap-3">
      <div class="flex items-center gap-3 min-w-0">
        <img src="${esc(item.thumb)}" alt="" class="w-14 h-14 object-cover object-top rounded bg-black border border-white/10 shrink-0" />
        <div class="min-w-0">
          <p class="text-sm font-extrabold text-white truncate">${esc(item.title)} ${item.visible === false ? "(مخفي)" : ""}</p>
          <p class="text-[11px] text-[#ff5e1a]">${esc(item.cat)} • ${esc(item.views)}</p>
        </div>
      </div>
      <div class="flex flex-wrap items-center gap-1.5">
        <button type="button" class="px-2.5 py-1 text-[11px] border border-white/15 rounded prn-move" data-idx="${idx}" data-dir="-1">↑</button>
        <button type="button" class="px-2.5 py-1 text-[11px] border border-white/15 rounded prn-move" data-idx="${idx}" data-dir="1">↓</button>
        <button type="button" class="px-3 py-1 text-[11px] font-bold bg-[#ff5e1a] text-black rounded-full prn-edit" data-idx="${idx}">${S.editingPrintIdx === idx ? "إغلاق" : "تعديل"}</button>
        <button type="button" class="px-2.5 py-1 text-[11px] border border-red-500/30 text-red-300 rounded-full prn-del" data-idx="${idx}">حذف</button>
      </div>
    </div>
  `
    )
    .join("");

  let editorHtml = "";
  if (S.editingPrintIdx !== null && S.siteData.prints.items[S.editingPrintIdx]) {
    const i = S.editingPrintIdx;
    const item = S.siteData.prints.items[i];
    editorHtml = renderPanelCard(
      `تعديل لقطة Polaroid: ${item.title}`,
      "اختر الصورة الظاهرة على الكارت والفيديو الذي يفتح عند الضغط عليها.",
      `
      <div class="grid grid-cols-1 sm:grid-cols-3 gap-4">
        ${fieldText("العنوان", `prints.items.${i}.title`)}
        ${fieldSelect("التصنيف", `prints.items.${i}.cat`, [
          ...S.siteData.prints.items.map((p) => p.cat),
          ...((S.siteData.reelsSection && S.siteData.reelsSection.categories) || []),
        ])}
        ${fieldText("عدد المشاهدات", `prints.items.${i}.views`)}
      </div>
      <label class="inline-flex items-center gap-2 text-xs font-bold text-white cursor-pointer">
        <input type="checkbox" data-bind="prints.items.${i}.visible" ${item.visible !== false ? "checked" : ""} class="w-4 h-4 accent-[#ff5e1a]" />
        إظهار اللقطة في القسم
      </label>
      <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
        ${fieldMedia("الصورة المعروضة", `prints.items.${i}.thumb`, "image")}
        ${fieldMedia("الفيديو الخاص بالصورة", `prints.items.${i}.video`, "video")}
      </div>
      `,
      {
        markerId: "print-editor",
        highlight: true,
        closeBtn: editorCloseBtnClass("prn"),
        actions: editorActionsHtml("prn"),
      }
    );
  }

  return (
    headerCard +
    editorHtml +
    renderPanelCard(
      `اللقطات المعروضة (${S.siteData.prints.items.length})`,
      "يظهر أول 12 عنصر مفعل على الديسكتوب و8 على الموبايل في صفين متدرجين — محرر اللقطة المفتوح يظهر بالأعلى.",
      `
      <div class="flex justify-end">
        <button type="button" id="add-print-btn" class="btn-orange text-xs px-5 py-2 rounded-full">+ إضافة لقطة جديدة</button>
      </div>
      <div class="space-y-3">${rows}</div>
      `
    )
  );
}


// ربط أحداث التاب
export function wire() {
  // Prints handlers
  const addPrnBtn = document.getElementById("add-print-btn");
  if (addPrnBtn) {
    addPrnBtn.addEventListener("click", () => {
      S.siteData.prints.items.push({
        id: `prn-${Date.now()}`,
        title: "لقطة جديدة",
        cat: "فاشون وبورتريه",
        views: "جديد",
        thumb: S.mediaLib.images[0] || "images/ig/DgDcSJhOm26_01.jpg",
        video: S.mediaLib.videos[0] || "videos/ig/DgDcSJhOm26.mp4",
        startX: "50%",
        startY: "50%",
        startRot: "-8deg",
        endRot: "3deg",
        visible: true,
      });
      S.editingPrintIdx = S.siteData.prints.items.length - 1;
      markDirty();
      refresh();
      scrollToEditor("print-editor");
      showToast("تمت إضافة لقطة جديدة — املأ بياناتها بالأعلى ثم اضغط حفظ");
    });
  }
  adminContent.querySelectorAll(".prn-edit").forEach((b) =>
    b.addEventListener("click", () => {
      const i = Number(b.getAttribute("data-idx"));
      S.editingPrintIdx = S.editingPrintIdx === i ? null : i;
      refresh();
      if (S.editingPrintIdx !== null) scrollToEditor("print-editor");
    })
  );
  bindMoveButtons(
    "prn",
    () => S.siteData.prints.items,
    () => S.editingPrintIdx,
    (v) => (S.editingPrintIdx = v)
  );
  adminContent.querySelectorAll(".prn-del").forEach((b) =>
    b.addEventListener("click", () => {
      const i = Number(b.getAttribute("data-idx"));
      if (!confirmDelete(`اللقطة "${S.siteData.prints.items[i].title}"`)) return;
      S.siteData.prints.items.splice(i, 1);
      S.editingPrintIdx = null;
      markDirty();
      refresh();
    })
  );

}

