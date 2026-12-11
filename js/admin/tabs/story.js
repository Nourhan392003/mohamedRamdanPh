/* تاب story */
import { fieldMedia, fieldText, renderPanelCard } from "../fields.js";
import { S } from "../state.js";
import { adminContent, confirmDelete, esc, markDirty } from "../ui.js";
import { refresh } from "../router.js";
export function render() {
  const albumOpts = S.siteData.albums
    .map((a, idx) => `<option value="${idx}" ${Number(S.siteData.rawEdit.defaultIndex) === idx ? "selected" : ""}>${esc(a.code)} — ${esc(a.cat)}</option>`)
    .join("");

  const pillarsHtml = S.siteData.photographer.pillars
    .map(
      (p, i) => `
    <div class="bg-[#0b0a09] border border-white/10 rounded-lg p-4 space-y-3">
      <p class="text-xs font-bold text-[#ff5e1a]">بطاقة الخدمة #${i + 1}</p>
      <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
        ${fieldText("الرقم", `photographer.pillars.${i}.num`, { ltr: true })}
        ${fieldText("العنوان", `photographer.pillars.${i}.title`, { ltr: true })}
      </div>
      ${fieldText("الوصف", `photographer.pillars.${i}.desc`, { textarea: true })}
      <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
        ${fieldText("نص الرابط (اختياري)", `photographer.pillars.${i}.ctaText`)}
        ${fieldText("عنوان الرابط (مثال: #booking)", `photographer.pillars.${i}.ctaHref`, { ltr: true })}
      </div>
    </div>
  `
    )
    .join("");

  const stepsHtml = S.siteData.process.steps
    .map(
      (st, i) => `
    <div class="bg-[#0b0a09] border border-white/10 rounded-lg p-4 space-y-3">
      <p class="text-xs font-bold text-[#ff5e1a]">الخطوة #${i + 1}</p>
      ${fieldText("الشارة", `process.steps.${i}.badge`)}
      ${fieldText("العنوان", `process.steps.${i}.title`)}
      ${fieldText("الوصف", `process.steps.${i}.desc`, { textarea: true })}
    </div>
  `
    )
    .join("");

  const marqueeRows = (S.siteData.process.marqueeItems || [])
    .map(
      (txt, i) => `
    <div class="flex items-center gap-2">
      <input data-bind="process.marqueeItems.${i}" type="text" dir="ltr" value="${esc(txt)}" class="editorial-input" />
      <button type="button" class="px-3 py-2 text-xs border border-red-500/30 text-red-300 rounded marq-del" data-idx="${i}">حذف</button>
    </div>
  `
    )
    .join("");

  return (
    renderPanelCard(
      "مقارنة RAW vs FINAL GRADE",
      "تحكّم في عناوين المقارنة والألبوم الافتراضي الظاهر أولاً.",
      `
      <div class="grid grid-cols-1 sm:grid-cols-3 gap-4">
        ${fieldText("العنوان الرئيسي", "rawEdit.headingMain", { ltr: true })}
        ${fieldText("الكلمة المائلة", "rawEdit.headingAccent", { ltr: true })}
        <div>
          <label class="block text-xs font-bold text-[#e5dfd6] mb-1.5">الألبوم الافتراضي</label>
          <select data-bind="rawEdit.defaultIndex" data-num="1" class="editorial-input">${albumOpts}</select>
        </div>
        ${fieldText("شارة قبل التعديل", "rawEdit.rawLabel", { ltr: true })}
        ${fieldText("شارة بعد التعديل", "rawEdit.finalLabel", { ltr: true })}
      </div>
      `
    ) +
    renderPanelCard(
      "قسم المصور والخدمات الأربعة",
      "عدّل صورة المصور الخلفية والعناوين والأعمدة الأربعة.",
      `
      <div class="grid grid-cols-1 sm:grid-cols-3 gap-4">
        ${fieldText("العنوان العلوي", "photographer.eyebrow", { ltr: true })}
        ${fieldText("السطر الأول", "photographer.headlineLine1")}
        ${fieldText("السطر المميز", "photographer.headlineAccent")}
      </div>
      ${fieldMedia("صورة المصور الخلفية", "photographer.image", "image")}
      <div class="grid grid-cols-1 md:grid-cols-2 gap-4">${pillarsHtml}</div>
      `
    ) +
    renderPanelCard(
      "خطوات العمل والشريط المتحرك (Marquee)",
      "عدّل البطاقات الثلاث وعبارات الشريط البرتقالي المتحرك.",
      `
      <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
        ${fieldText("العنوان الرئيسي", "process.headingMain", { ltr: true })}
        ${fieldText("الكلمة المائلة", "process.headingAccent", { ltr: true })}
      </div>
      <div class="grid grid-cols-1 md:grid-cols-3 gap-4">${stepsHtml}</div>
      <div class="border-t border-white/10 pt-4 space-y-3">
        <div class="flex items-center justify-between">
          <p class="text-xs font-bold text-white">عبارات الشريط المتحرك</p>
          <button type="button" id="add-marq-btn" class="px-3 py-1 text-[11px] font-bold bg-[#ff5e1a] text-black rounded-full">+ إضافة عبارة</button>
        </div>
        <div class="space-y-2">${marqueeRows}</div>
      </div>
      `
    )
  );
}


// ربط أحداث التاب
export function wire() {
  // Marquee & Session Types handlers
  const addMarqBtn = document.getElementById("add-marq-btn");
  if (addMarqBtn) {
    addMarqBtn.addEventListener("click", () => {
      S.siteData.process.marqueeItems.push("NEW HIGHLIGHT");
      markDirty();
      refresh();
    });
  }
  adminContent.querySelectorAll(".marq-del").forEach((b) =>
    b.addEventListener("click", () => {
      const idx = Number(b.getAttribute("data-idx"));
      if (!confirmDelete(`عبارة الشريط "${S.siteData.process.marqueeItems[idx]}"`)) return;
      S.siteData.process.marqueeItems.splice(idx, 1);
      markDirty();
      refresh();
    })
  );

  const addSessBtn = document.getElementById("add-sess-btn");
  if (addSessBtn) {
    addSessBtn.addEventListener("click", () => {
      S.siteData.booking.sessionTypes.push("جلسة تصوير جديدة");
      markDirty();
      refresh();
    });
  }
  adminContent.querySelectorAll(".sess-del").forEach((b) =>
    b.addEventListener("click", () => {
      const idx = Number(b.getAttribute("data-idx"));
      if (!confirmDelete(`نوع الجلسة "${S.siteData.booking.sessionTypes[idx]}"`)) return;
      S.siteData.booking.sessionTypes.splice(idx, 1);
      markDirty();
      refresh();
    })
  );

}

