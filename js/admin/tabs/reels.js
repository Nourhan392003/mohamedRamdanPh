/* تاب reels */
import { bindMoveButtons, editorActionsHtml, editorCloseBtnClass, fieldInstagram, fieldMedia, fieldText, getByPath, renderPanelCard, scrollToEditor, setByPath } from "../fields.js";
import { S } from "../state.js";
import { adminContent, backendReady, confirmDelete, debounce, esc, markDirty, showToast } from "../ui.js";
import { refresh } from "../router.js";
export function render() {
  const headerCard = renderPanelCard(
    "إعدادات قسم REELS & cinema.",
    "عدّل عناوين وتصنيفات مكتبة الفيديوهات.",
    `
    <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
      ${fieldText("العنوان العلوي الصغير", "reelsSection.eyebrow", { ltr: true })}
      ${fieldText("النص التوضيحي", "reelsSection.subtitle")}
      ${fieldText("العنوان الرئيسي", "reelsSection.headingMain", { ltr: true })}
      ${fieldText("الكلمة المائلة", "reelsSection.headingAccent", { ltr: true })}
    </div>
    `
  );

  const q = S.reelFilterQuery.trim().toLowerCase();
  const filtered = S.siteData.reelsSection.items
    .map((item, idx) => ({ item, idx }))
    .filter(({ item }) => !q || item.title.toLowerCase().includes(q) || item.cat.toLowerCase().includes(q));

  const rows = filtered
    .map(
      ({ item, idx }) => `
    <div class="bg-[#0b0a09] border ${S.editingReelIdx === idx ? "border-[#ff5e1a]" : "border-white/10"} rounded-xl p-3.5 flex flex-wrap items-center justify-between gap-3">
      <div class="flex items-center gap-3 min-w-0">
        ${
          item.thumb
            ? `<img src="${esc(item.thumb)}" alt="" class="w-12 h-16 object-cover object-top rounded bg-black border border-white/10 shrink-0" />`
            : `<div class="w-12 h-16 rounded bg-black border border-dashed border-white/15 flex items-center justify-center text-[9px] text-[#ff5e1a] shrink-0">IG</div>`
        }
        <div class="min-w-0">
          <p class="text-sm font-extrabold text-white truncate">${esc(item.title)} ${item.visible === false ? "(مخفي)" : ""}</p>
          <p class="text-[11px] text-[#ff5e1a]">${esc(item.cat)} • ${esc(item.views)}</p>
          ${item.igUrl ? `<p class="text-[10px] text-emerald-400 font-bold truncate" dir="ltr">Instagram: ${esc(item.igUrl)}</p>` : ""}
        </div>
      </div>
      <div class="flex flex-wrap items-center gap-1.5">
        <button type="button" class="px-2.5 py-1 text-[11px] border border-white/15 rounded reel-move" data-idx="${idx}" data-dir="-1">↑</button>
        <button type="button" class="px-2.5 py-1 text-[11px] border border-white/15 rounded reel-move" data-idx="${idx}" data-dir="1">↓</button>
        <button type="button" class="px-3 py-1 text-[11px] font-bold bg-[#ff5e1a] text-black rounded-full reel-edit" data-idx="${idx}">${S.editingReelIdx === idx ? "إغلاق" : "تعديل"}</button>
        <button type="button" class="px-2.5 py-1 text-[11px] border border-red-500/30 text-red-300 rounded-full reel-del" data-idx="${idx}">حذف</button>
      </div>
    </div>
  `
    )
    .join("");

  let editorHtml = "";
  if (S.editingReelIdx !== null && S.siteData.reelsSection.items[S.editingReelIdx]) {
    const i = S.editingReelIdx;
    const item = S.siteData.reelsSection.items[i];
    const catOptions = S.siteData.reelsSection.categories
      .map((c) => `<option value="${esc(c)}" ${item.cat === c ? "selected" : ""}>${esc(c)}</option>`)
      .join("");

    editorHtml = renderPanelCard(
      `تعديل فيديو Reel: ${item.title}`,
      "ارفع فيديو جديد، أو الصقي لينك ريل من إنستجرام بدل الرفع.",
      `
      <div class="grid grid-cols-1 sm:grid-cols-3 gap-4">
        ${fieldText("عنوان الفيديو", `reelsSection.items.${i}.title`)}
        <div>
          <label class="block text-xs font-bold text-[#e5dfd6] mb-1.5">التصنيف</label>
          <select data-bind="reelsSection.items.${i}.cat" class="editorial-input">${catOptions}</select>
        </div>
        ${fieldText("المشاهدات", `reelsSection.items.${i}.views`)}
      </div>
      <label class="inline-flex items-center gap-2 text-xs font-bold text-white cursor-pointer">
        <input type="checkbox" data-bind="reelsSection.items.${i}.visible" ${item.visible !== false ? "checked" : ""} class="w-4 h-4 accent-[#ff5e1a]" />
        إظهار الفيديو في الموقع
      </label>
      <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
        ${fieldMedia("صورة الغلاف", `reelsSection.items.${i}.thumb`, "image")}
        ${fieldMedia("ملف الفيديو (MP4)", `reelsSection.items.${i}.video`, "video", true)}
      </div>
      ${fieldInstagram(`reelsSection.items.${i}.igUrl`)}
      `,
      {
        markerId: "reel-editor",
        highlight: true,
        closeBtn: editorCloseBtnClass("reel"),
        actions: editorActionsHtml("reel"),
      }
    );
  }

  return (
    headerCard +
    editorHtml +
    renderPanelCard(
      `الفيديوهات (${S.siteData.reelsSection.items.length})`,
      "ابحث أو أضف فيديو Reel جديد للموقع.",
      `
      <div class="flex flex-wrap items-center justify-between gap-3">
        <input id="reel-admin-search" type="text" value="${esc(S.reelFilterQuery)}" placeholder="ابحث بعنوان الفيديو أو التصنيف..." class="editorial-input max-w-xs" />
        <button type="button" id="add-reel-btn" class="btn-orange text-xs px-5 py-2 rounded-full">+ إضافة ريلز جديد</button>
      </div>
      <div class="space-y-2.5 max-h-[520px] overflow-y-auto pr-1">${rows}</div>
      `
    )
  );
}


// ربط أحداث التاب
export function wire() {
  // Reels handlers
  const reelSearchInput = document.getElementById("reel-admin-search");
  if (reelSearchInput) {
    const runReelSearch = debounce(() => {
      const fresh = document.getElementById("reel-admin-search");
      if (!fresh) return;
      const pos = fresh.selectionStart;
      refresh();
      const after = document.getElementById("reel-admin-search");
      if (after) {
        after.focus();
        try {
          after.setSelectionRange(pos, pos);
        } catch {
          /* تجاهل */
        }
      }
    }, 220);
    reelSearchInput.addEventListener("input", () => {
      S.reelFilterQuery = reelSearchInput.value;
      runReelSearch();
    });
  }
  const addReelBtn = document.getElementById("add-reel-btn");
  if (addReelBtn) {
    addReelBtn.addEventListener("click", () => {
      const code = `reel_${Date.now()}`;
      S.siteData.reelsSection.items.unshift({
        id: code,
        code,
        cat: S.siteData.reelsSection.categories[0] || "فاشون وبورتريه",
        title: "فيديو جديد",
        views: "جديد",
        thumb: S.mediaLib.images[0] || "images/ig/DgDcSJhOm26_01.jpg",
        video: S.mediaLib.videos[0] || "videos/ig/DgDcSJhOm26.mp4",
        visible: true,
      });
      S.editingReelIdx = 0;
      markDirty();
      refresh();
      scrollToEditor("reel-editor");
      showToast("تمت إضافة ريلز جديد — املأ بياناته بالأعلى ثم اضغط حفظ");
    });
  }
  adminContent.querySelectorAll(".reel-edit").forEach((b) =>
    b.addEventListener("click", () => {
      const i = Number(b.getAttribute("data-idx"));
      S.editingReelIdx = S.editingReelIdx === i ? null : i;
      refresh();
      if (S.editingReelIdx !== null) scrollToEditor("reel-editor");
    })
  );
  bindMoveButtons(
    "reel",
    () => S.siteData.reelsSection.items,
    () => S.editingReelIdx,
    (v) => (S.editingReelIdx = v)
  );
  adminContent.querySelectorAll(".reel-del").forEach((b) =>
    b.addEventListener("click", () => {
      const i = Number(b.getAttribute("data-idx"));
      if (!confirmDelete(`الريلز "${S.siteData.reelsSection.items[i].title}"`)) return;
      S.siteData.reelsSection.items.splice(i, 1);
      S.editingReelIdx = null;
      markDirty();
      refresh();
    })
  );

  // روابط إنستجرام للريلز
  const setIgStatus = (path, text, tone) => {
    const el = adminContent.querySelector(`[data-ig-status="${path}"]`);
    if (!el) return;
    el.textContent = text;
    el.className = `text-[11px] font-bold ig-status ${
      tone === "ok" ? "text-emerald-400" : tone === "err" ? "text-red-300" : "text-[#ff5e1a]"
    }`;
  };

  async function checkIgLink(path) {
    const val = String(getByPath(S.siteData, path) || "").trim();
    const parse = window.MRUtil && window.MRUtil.parseInstagramUrl;
    if (!val) {
      setIgStatus(path, "", "");
      return;
    }
    if (!parse) return;
    const p = parse(val);
    if (!p.ok) {
      setIgStatus(path, p.error, "err");
      return;
    }
    setIgStatus(path, "بيفحص الرابط...", "");
    try {
      const data = await backendReady().checkInstagram(p.url);
      if (!data.ok) {
        setIgStatus(path, data.message || "الرابط مش ظاهر للعامة", "err");
        return;
      }
      let fetchedThumb = false;
      if (data.thumbnailUrl) {
        const thumbPath = path.replace(/\.igUrl$/, ".thumb");
        const cur = String(getByPath(S.siteData, thumbPath) || "").trim();
        const isIgCdn = /^https?:\/\/[^/]*(cdninstagram|fbcdn)\.net\//i.test(cur);
        if (!cur || isIgCdn) {
          setByPath(S.siteData, thumbPath, data.thumbnailUrl);
          fetchedThumb = true;
        }
      }
      if (fetchedThumb) {
        markDirty();
        refresh();
        showToast("تم جلب صورة الغلاف من إنستجرام ✓ — اضغط حفظ");
      }
      setIgStatus(path, data.message || "الرابط شغال ✓", "ok");
    } catch {
      setIgStatus(path, "اللينك صحيح، بس مش قادر أتأكد من إنستجرام من المتصفح. اتأكد إن الحساب عام.", "");
    }
  }

  adminContent.querySelectorAll(".ig-check-btn").forEach((b) =>
    b.addEventListener("click", () => checkIgLink(b.getAttribute("data-ig-path")))
  );
  adminContent.querySelectorAll(".ig-clear-btn").forEach((b) =>
    b.addEventListener("click", () => {
      setByPath(S.siteData, b.getAttribute("data-ig-path"), "");
      markDirty();
      refresh();
    })
  );
  adminContent.querySelectorAll(".ig-url-input").forEach((input) =>
    input.addEventListener("change", () => {
      const path = input.getAttribute("data-ig-path");
      const val = String(input.value || "").trim();
      if (!val) {
        setIgStatus(path, "", "");
        return;
      }
      const parse = window.MRUtil && window.MRUtil.parseInstagramUrl;
      if (!parse) return;
      const p = parse(val);
      setIgStatus(path, p.ok ? "لينك صحيح ✓ اضغطي اختبار الرابط للتأكد إنه ظاهر" : p.error, p.ok ? "ok" : "err");
    })
  );

}

