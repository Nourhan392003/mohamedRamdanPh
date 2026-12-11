/* تاب albums */
import { bindMoveButtons, editorActionsHtml, editorCloseBtnClass, fieldMedia, fieldSelect, fieldText, renderPanelCard, scrollToEditor } from "../fields.js";
import { openMediaPicker } from "../picker.js";
import { S } from "../state.js";
import { adminContent, confirmDelete, esc, markDirty, moveInArray, showToast, uploadSingleFile } from "../ui.js";
import { refresh } from "../router.js";
export function render() {
  const headerCard = renderPanelCard(
    "عناوين قسمي الأرشيف والتخصصات",
    "الألبومات بالأسفل تغذي قسم THE Archive وقسم ONE EYE. Every room. معاً.",
    `
    <div class="grid grid-cols-1 sm:grid-cols-3 gap-4">
      ${fieldText("عنوان الأرشيف (رئيسي)", "archiveHeader.headingMain", { ltr: true })}
      ${fieldText("عنوان الأرشيف (مائل)", "archiveHeader.headingAccent", { ltr: true })}
      ${fieldText("وصف الأرشيف", "archiveHeader.subtitle")}
      ${fieldText("عنوان التخصصات (رئيسي)", "servicesHeader.headingMain", { ltr: true })}
      ${fieldText("عنوان التخصصات (مائل)", "servicesHeader.headingAccent", { ltr: true })}
      ${fieldText("وصف التخصصات", "servicesHeader.subtitle")}
    </div>
    `
  );

  const listRows = S.siteData.albums
    .map(
      (alb, idx) => `
    <div class="bg-[#0b0a09] border ${S.editingAlbumIdx === idx ? "border-[#ff5e1a]" : "border-white/10"} rounded-xl p-4 flex flex-wrap items-center justify-between gap-3">
      <div class="flex items-center gap-3 min-w-0">
        <img src="${esc(alb.src)}" alt="" class="w-16 h-14 object-cover object-top rounded bg-black border border-white/10 shrink-0" />
        <div class="min-w-0">
          <p class="text-[11px] font-bold text-[#ff5e1a]">${esc(alb.code)} / ${esc(alb.cat)} ${alb.visible === false ? "(مخفي)" : ""}</p>
          <p class="text-sm font-extrabold text-white truncate">${esc(alb.title)}</p>
          <p class="text-[11px] text-[#8a847c]">${(alb.album || []).length} صورة ${alb.videoSrc ? "• مرتبط بفيديو" : "• صور فقط"}</p>
        </div>
      </div>
      <div class="flex flex-wrap items-center gap-1.5">
        <button type="button" class="px-2.5 py-1 text-[11px] border border-white/15 rounded hover:border-[#ff5e1a] alb-move" data-idx="${idx}" data-dir="-1">↑</button>
        <button type="button" class="px-2.5 py-1 text-[11px] border border-white/15 rounded hover:border-[#ff5e1a] alb-move" data-idx="${idx}" data-dir="1">↓</button>
        <button type="button" class="px-3 py-1 text-[11px] font-bold bg-[#ff5e1a] text-black rounded-full alb-edit" data-idx="${idx}">${S.editingAlbumIdx === idx ? "إغلاق" : "تعديل الصور والفيديو"}</button>
        <button type="button" class="px-2.5 py-1 text-[11px] border border-red-500/30 text-red-300 rounded-full alb-del" data-idx="${idx}">حذف</button>
      </div>
    </div>
  `
    )
    .join("");

  let editorHtml = "";
  if (S.editingAlbumIdx !== null && S.siteData.albums[S.editingAlbumIdx]) {
    const i = S.editingAlbumIdx;
    const alb = S.siteData.albums[i];
    const photosGrid = (alb.album || [])
      .map(
        (pUrl, pIdx) => `
      <div class="relative group bg-black rounded-lg overflow-hidden border border-white/10 aspect-[4/3]">
        <img src="${esc(pUrl)}" alt="" class="w-full h-full object-cover object-top" />
        <div class="absolute inset-x-0 bottom-0 bg-black/80 px-2 py-1 flex items-center justify-between gap-1">
          <div class="flex gap-1">
            <button type="button" class="text-[10px] px-1.5 bg-white/10 rounded alb-ph-move" data-alb="${i}" data-p="${pIdx}" data-dir="-1">→</button>
            <button type="button" class="text-[10px] px-1.5 bg-white/10 rounded alb-ph-move" data-alb="${i}" data-p="${pIdx}" data-dir="1">←</button>
          </div>
          <button type="button" class="text-[10px] text-red-300 font-bold alb-ph-del" data-alb="${i}" data-p="${pIdx}">حذف</button>
        </div>
      </div>
    `
      )
      .join("");

    editorHtml = renderPanelCard(
      `تعديل ألبوم: ${alb.title}`,
      "ارفع صوراً متعددة دفعة واحدة أو اختر من المكتبة، ويمكنك أيضاً ربط فيديو بالألبوم.",
      `
      <div class="grid grid-cols-1 sm:grid-cols-3 gap-4">
        ${fieldText("الكود", `albums.${i}.code`, { ltr: true })}
        ${fieldSelect("التصنيف", `albums.${i}.cat`, [
          ...S.siteData.albums.map((a) => a.cat),
          ...((S.siteData.reelsSection && S.siteData.reelsSection.categories) || []),
        ])}
        ${fieldText("عنوان الألبوم", `albums.${i}.title`)}
      </div>
      <label class="inline-flex items-center gap-2 text-xs font-bold text-white cursor-pointer">
        <input type="checkbox" data-bind="albums.${i}.visible" ${alb.visible !== false ? "checked" : ""} class="w-4 h-4 accent-[#ff5e1a]" />
        إظهار هذا الألبوم في الموقع
      </label>
      <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
        ${fieldMedia("صورة الغلاف الرئيسية", `albums.${i}.src`, "image")}
        ${fieldMedia("فيديو الألبوم (اختياري)", `albums.${i}.videoSrc`, "video", true)}
      </div>
      <div class="border-t border-white/10 pt-4 space-y-3">
        <div class="flex flex-wrap items-center justify-between gap-2">
          <p class="text-xs font-bold text-white">صور داخل الألبوم (${(alb.album || []).length})</p>
          <div class="flex flex-wrap gap-2">
            <label class="btn-orange text-[11px] px-4 py-1.5 rounded-full cursor-pointer">
              + رفع عدة صور
              <input type="file" accept="image/*" multiple class="hidden alb-multi-upload" data-alb="${i}" />
            </label>
            <button type="button" class="px-4 py-1.5 text-[11px] font-bold border border-white/20 hover:border-[#ff5e1a] rounded-full alb-add-from-lib" data-alb="${i}">
              + إضافة من المكتبة
            </button>
          </div>
        </div>
        <div class="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-5 gap-3">${photosGrid}</div>
      </div>
      `,
      {
        markerId: "album-editor",
        highlight: true,
        closeBtn: editorCloseBtnClass("alb"),
        actions: editorActionsHtml("alb"),
      }
    );
  }

  return (
    headerCard +
    editorHtml +
    renderPanelCard(
      `قائمة الألبومات (${S.siteData.albums.length})`,
      "رتّب الألبومات أو أضف ألبوماً جديداً — محرر الألبوم المفتوح يظهر بالأعلى مباشرة.",
      `
      <div class="flex justify-end">
        <button type="button" id="add-album-btn" class="btn-orange text-xs px-5 py-2 rounded-full">+ إضافة ألبوم جديد</button>
      </div>
      <div class="space-y-3">${listRows}</div>
      `
    )
  );
}


// ربط أحداث التاب
export function wire() {
  // Albums handlers
  const addAlbBtn = document.getElementById("add-album-btn");
  if (addAlbBtn) {
    addAlbBtn.addEventListener("click", () => {
      const code = String(S.siteData.albums.length + 1).padStart(2, "0");
      S.siteData.albums.push({
        id: `alb-${Date.now()}`,
        code,
        cat: "تصنيف جديد",
        title: "ألبوم جديد",
        src: S.mediaLib.images[0] || "images/ig/Ckd9oyeMaUt_01.jpg",
        album: [],
        videoSrc: null,
        visible: true,
      });
      S.editingAlbumIdx = S.siteData.albums.length - 1;
      markDirty();
      refresh();
      scrollToEditor("album-editor");
      showToast("تمت إضافة ألبوم جديد — املأ بياناته بالأعلى ثم اضغط حفظ");
    });
  }

  adminContent.querySelectorAll(".alb-edit").forEach((b) =>
    b.addEventListener("click", () => {
      const i = Number(b.getAttribute("data-idx"));
      S.editingAlbumIdx = S.editingAlbumIdx === i ? null : i;
      refresh();
      if (S.editingAlbumIdx !== null) scrollToEditor("album-editor");
    })
  );
  bindMoveButtons(
    "alb",
    () => S.siteData.albums,
    () => S.editingAlbumIdx,
    (v) => (S.editingAlbumIdx = v)
  );
  adminContent.querySelectorAll(".alb-del").forEach((b) =>
    b.addEventListener("click", () => {
      const i = Number(b.getAttribute("data-idx"));
      if (S.siteData.albums.length <= 1) return showToast("لا يمكن حذف آخر ألبوم", true);
      if (!confirmDelete(`ألبوم "${S.siteData.albums[i].title}"`)) return;
      S.siteData.albums.splice(i, 1);
      S.editingAlbumIdx = null;
      markDirty();
      refresh();
    })
  );
  adminContent.querySelectorAll(".alb-ph-move").forEach((b) =>
    b.addEventListener("click", () => {
      const a = Number(b.getAttribute("data-alb"));
      const p = Number(b.getAttribute("data-p"));
      const d = Number(b.getAttribute("data-dir"));
      if (moveInArray(S.siteData.albums[a].album, p, d)) {
        markDirty();
        refresh();
      }
    })
  );
  adminContent.querySelectorAll(".alb-ph-del").forEach((b) =>
    b.addEventListener("click", () => {
      const a = Number(b.getAttribute("data-alb"));
      const p = Number(b.getAttribute("data-p"));
      if (!confirmDelete("هذه الصورة من الألبوم")) return;
      S.siteData.albums[a].album.splice(p, 1);
      markDirty();
      refresh();
    })
  );
  adminContent.querySelectorAll(".alb-multi-upload").forEach((el) =>
    el.addEventListener("change", async () => {
      const a = Number(el.getAttribute("data-alb"));
      const files = Array.from(el.files || []);
      if (!files.length) return;
      try {
        showToast(`جارٍ رفع ${files.length} صورة...`);
        for (const f of files) {
          const p = await uploadSingleFile(f, "image");
          S.siteData.albums[a].album.push(p);
        }
        if (!S.siteData.albums[a].src && S.siteData.albums[a].album[0]) {
          S.siteData.albums[a].src = S.siteData.albums[a].album[0];
        }
        markDirty();
        refresh();
        showToast(`تمت إضافة ${files.length} صورة ✓`);
      } catch (err) {
        showToast(err.message, true);
      }
    })
  );
  adminContent.querySelectorAll(".alb-add-from-lib").forEach((b) =>
    b.addEventListener("click", () => {
      const a = Number(b.getAttribute("data-alb"));
      openMediaPicker("image", (chosen) => {
        S.siteData.albums[a].album.push(chosen);
        markDirty();
        refresh();
      });
    })
  );

}

