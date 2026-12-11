/* تاب packages */
import { bindEditorActions, bindMoveButtons, editorActionsHtml, editorCloseBtnClass, fieldText, renderPanelCard, scrollToEditor } from "../fields.js";
import { S } from "../state.js";
import { adminContent, confirmDelete, esc, markDirty, showToast } from "../ui.js";
import { refresh } from "../router.js";
export function render() {
  const pkgH = S.siteData.packagesHeader || {};
  const pkgs = S.siteData.packages || [];

  const headerCard = renderPanelCard(
    "عناوين قسم الباقات",
    "هذه النصوص تظهر فوق كروت الباقات في الموقع.",
    `
    <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
      ${fieldText("النص العلوي الصغير", "packagesHeader.eyebrow")}
      ${fieldText("العنوان الرئيسي", "packagesHeader.headingMain", { ltr: true })}
      ${fieldText("الكلمة المائلة", "packagesHeader.headingAccent", { ltr: true })}
      ${fieldText("النص التوضيحي", "packagesHeader.subtitle")}
    </div>
    `
  );

  const listRows = pkgs
    .map(
      (p, idx) => `
    <div class="bg-[#0b0a09] border ${S.editingPackageIdx === idx ? "border-[#ff5e1a]" : "border-white/10"} rounded-xl p-4 flex flex-wrap items-center justify-between gap-3">
      <div class="flex items-center gap-3 min-w-0">
        <div class="w-12 h-12 rounded-lg bg-[#ff5e1a]/10 border border-[#ff5e1a]/40 flex items-center justify-center text-[#ff5e1a] font-black shrink-0">${esc((p.price || "-").toString().slice(0, 6))}</div>
        <div class="min-w-0">
          <p class="text-sm font-extrabold text-white truncate">${esc(p.name)} ${p.visible === false ? "(مخفي)" : ""}</p>
          <p class="text-[11px] text-[#ff5e1a]">${esc(p.currency || "")} • ${(p.features || []).length} مميزة ${p.badge ? "• " + esc(p.badge) : ""}</p>
        </div>
      </div>
      <div class="flex flex-wrap items-center gap-1.5">
        <button type="button" class="px-2.5 py-1 text-[11px] border border-white/15 rounded pkg-move" data-idx="${idx}" data-dir="-1">↑</button>
        <button type="button" class="px-2.5 py-1 text-[11px] border border-white/15 rounded pkg-move" data-idx="${idx}" data-dir="1">↓</button>
        <button type="button" class="px-3 py-1 text-[11px] font-bold bg-[#ff5e1a] text-black rounded-full pkg-edit" data-idx="${idx}">${S.editingPackageIdx === idx ? "إغلاق" : "تعديل"}</button>
        <button type="button" class="px-2.5 py-1 text-[11px] border border-red-500/30 text-red-300 rounded-full pkg-del" data-idx="${idx}">حذف</button>
      </div>
    </div>
  `
    )
    .join("");

  let editorHtml = "";
  if (S.editingPackageIdx !== null && pkgs[S.editingPackageIdx]) {
    const i = S.editingPackageIdx;
    const item = pkgs[i];
    const featsRows = (item.features || [])
      .map(
        (f, fi) => `
      <div class="flex items-center gap-2">
        <input data-bind="packages.${i}.features.${fi}" type="text" value="${esc(f)}" class="editorial-input" />
        <button type="button" class="pkg-feat-del px-3 py-2 text-xs border border-red-500/30 text-red-300 rounded" data-pkg="${i}" data-f="${fi}">حذف</button>
      </div>
    `
      )
      .join("");

    editorHtml = renderPanelCard(
      `تعديل باقة: ${item.name}`,
      "عدّل الاسم والسعر وقائمة المميزات وزر الحجز.",
      `
      <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
        ${fieldText("اسم الباقة", `packages.${i}.name`)}
        ${fieldText("الشارة الترويجية (اختياري، مثال: الأكثر طلباً)", `packages.${i}.badge`)}
        ${fieldText("السعر (أرقام فقط)", `packages.${i}.price`, { ltr: true })}
        ${fieldText("العملة (مثال: ج.م)", `packages.${i}.currency`)}
        ${fieldText("نص زر الحجز (اتركه فاضي لإخفائه)", `packages.${i}.ctaText`)}
        ${fieldText("رابط زر الحجز (مثال: #booking)", `packages.${i}.ctaHref`, { ltr: true })}
      </div>
      <label class="inline-flex items-center gap-2 text-xs font-bold text-white cursor-pointer">
        <input type="checkbox" data-bind="packages.${i}.visible" ${item.visible !== false ? "checked" : ""} class="w-4 h-4 accent-[#ff5e1a]" />
        إظهار هذه الباقة في الموقع
      </label>
      <div class="border-t border-white/10 pt-4 space-y-3">
        <div class="flex items-center justify-between">
          <p class="text-xs font-bold text-white">مميزات الباقة (${(item.features || []).length})</p>
          <button type="button" id="add-pkg-feat-btn" class="px-3 py-1 text-[11px] font-bold bg-[#ff5e1a] text-black rounded-full" data-pkg="${i}">+ إضافة مميزة</button>
        </div>
        <div class="space-y-2">${featsRows || '<p class="text-xs text-[#8a847c]">لا توجد مميزات بعد — اضغط "إضافة مميزة".</p>'}</div>
      </div>
      `,
      {
        markerId: "package-editor",
        highlight: true,
        closeBtn: editorCloseBtnClass("pkg"),
        actions: editorActionsHtml("pkg"),
      }
    );
  }

  return (
    headerCard +
    editorHtml +
    renderPanelCard(
      `قائمة الباقات (${pkgs.length})`,
      "رتّب الباقات أو أضف باقة جديدة — محرر الباقة المفتوح يظهر بالأعلى مباشرة.",
      `
      <div class="flex justify-end">
        <button type="button" id="add-package-btn" class="btn-orange text-xs px-5 py-2 rounded-full">+ إضافة باقة جديدة</button>
      </div>
      <div class="space-y-3">${listRows || '<p class="text-xs text-[#8a847c]">لا توجد باقات بعد.</p>'}</div>
      `
    )
  );
}


// ربط أحداث التاب
export function wire() {
  // Packages handlers
  const addPkgBtn = document.getElementById("add-package-btn");
  if (addPkgBtn) {
    addPkgBtn.addEventListener("click", () => {
      if (!Array.isArray(S.siteData.packages)) S.siteData.packages = [];
      S.siteData.packages.push({
        id: `pkg-${Date.now()}`,
        name: "باقة جديدة",
        price: "0",
        currency: "ج.م",
        badge: "",
        features: ["ميزة جديدة"],
        ctaText: "احجز الباقة",
        ctaHref: "#booking",
        visible: true,
      });
      S.editingPackageIdx = S.siteData.packages.length - 1;
      markDirty();
      refresh();
      scrollToEditor("package-editor");
      showToast("تمت إضافة باقة جديدة — املأ بياناتها بالأعلى ثم اضغط حفظ");
    });
  }
  adminContent.querySelectorAll(".pkg-edit").forEach((b) =>
    b.addEventListener("click", () => {
      const i = Number(b.getAttribute("data-idx"));
      S.editingPackageIdx = S.editingPackageIdx === i ? null : i;
      refresh();
      if (S.editingPackageIdx !== null) scrollToEditor("package-editor");
    })
  );
  bindMoveButtons(
    "pkg",
    () => S.siteData.packages,
    () => S.editingPackageIdx,
    (v) => (S.editingPackageIdx = v)
  );
  adminContent.querySelectorAll(".pkg-del").forEach((b) =>
    b.addEventListener("click", () => {
      const i = Number(b.getAttribute("data-idx"));
      if (!confirmDelete(`الباقة "${S.siteData.packages[i].name}"`)) return;
      S.siteData.packages.splice(i, 1);
      S.editingPackageIdx = null;
      markDirty();
      refresh();
    })
  );
  adminContent.querySelectorAll(".pkg-feat-del").forEach((b) =>
    b.addEventListener("click", () => {
      const p = Number(b.getAttribute("data-pkg"));
      const f = Number(b.getAttribute("data-f"));
      if (!confirmDelete("هذه المميزة")) return;
      S.siteData.packages[p].features.splice(f, 1);
      markDirty();
      refresh();
    })
  );
  const addPkgFeatBtn = document.getElementById("add-pkg-feat-btn");
  if (addPkgFeatBtn) {
    addPkgFeatBtn.addEventListener("click", () => {
      const p = Number(addPkgFeatBtn.getAttribute("data-pkg"));
      if (!S.siteData.packages[p].features) S.siteData.packages[p].features = [];
      S.siteData.packages[p].features.push("ميزة جديدة");
      markDirty();
      refresh();
    });
  }
  bindEditorActions("pkg", () => (S.editingPackageIdx = null), "تم حفظ الباقة ✓");

}

