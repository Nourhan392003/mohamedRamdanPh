/* تاب media */
import { renderPanelCard } from "../fields.js";
import { S } from "../state.js";
import { adminContent, backendReady, confirmDelete, esc, markDirty, refreshMediaLibrary, showToast, uploadSingleFile } from "../ui.js";
import { refresh } from "../router.js";
export function render() {
  const isUploaded = (p) => String(p).indexOf("/storage/v1/object/public/") !== -1;
  const uploadedImgs = S.mediaLib.images.filter(isUploaded);
  const uploadedVids = S.mediaLib.videos.filter(isUploaded);

  const uploadedHtml =
    uploadedImgs.length + uploadedVids.length === 0
      ? `<p class="text-xs text-[#8a847c]">لم ترفع ملفات إضافية على السيرفر حتى الآن. الملفات الأساسية في images/ وvideos/ متاحة تلقائياً في المكتبة.</p>`
      : `<div class="grid grid-cols-2 sm:grid-cols-4 gap-3">
          ${uploadedImgs
            .map(
              (p) => `
            <div class="bg-[#0b0a09] border border-white/10 rounded-lg p-2 space-y-2">
              <img src="${esc(p)}" alt="" class="w-full h-24 object-cover object-top rounded" />
              <div class="flex items-center justify-between gap-1">
                <span class="text-[10px] text-[#9e978e] truncate" dir="ltr">${esc(p.split("/").pop())}</span>
                <button type="button" class="text-[10px] text-red-300 font-bold lib-del" data-path="${esc(p)}">حذف</button>
              </div>
            </div>`
            )
            .join("")}
          ${uploadedVids
            .map(
              (p) => `
            <div class="bg-[#0b0a09] border border-white/10 rounded-lg p-2 space-y-2">
              <video src="${esc(p)}" class="w-full h-24 object-cover rounded bg-black" muted controls></video>
              <div class="flex items-center justify-between gap-1">
                <span class="text-[10px] text-[#9e978e] truncate" dir="ltr">${esc(p.split("/").pop())}</span>
                <button type="button" class="text-[10px] text-red-300 font-bold lib-del" data-path="${esc(p)}">حذف</button>
              </div>
            </div>`
            )
            .join("")}
        </div>`;

  return (
    renderPanelCard(
      "رفع وإدارة الملفات الجديدة",
      `المكتبة الكاملة تضم حالياً ${S.mediaLib.images.length} صورة و ${S.mediaLib.videos.length} فيديو جاهزة للاستخدام في أي قسم.`,
      `
      <div class="flex flex-wrap gap-3">
        <label class="btn-orange text-xs px-5 py-2.5 rounded-full cursor-pointer">
          + رفع صور للمكتبة
          <input type="file" accept="image/*" multiple class="hidden lib-direct-upload" data-kind="image" />
        </label>
        <label class="border border-white/20 hover:border-[#ff5e1a] text-xs px-5 py-2.5 rounded-full cursor-pointer">
          + رفع فيديو (MP4)
          <input type="file" accept="video/*" class="hidden lib-direct-upload" data-kind="video" />
        </label>
      </div>
      ${uploadedHtml}
      `
    ) +
    renderPanelCard(
      "النسخ الاحتياطي واستيراد البيانات",
      "احتفظ بنسخة من إعدادات الموقع أو استعدها في أي وقت.",
      `
      <div class="flex flex-wrap gap-3">
        <button type="button" id="export-json-btn" class="border border-[#ff5e1a]/60 text-[#ff5e1a] hover:bg-[#ff5e1a] hover:text-black text-xs font-bold px-5 py-2.5 rounded-full transition-colors">
          تحميل نسخة احتياطية (JSON)
        </button>
        <label class="border border-white/20 hover:border-white text-xs font-bold px-5 py-2.5 rounded-full cursor-pointer">
          استيراد ملف بيانات
          <input id="import-json-input" type="file" accept="application/json" class="hidden" />
        </label>
      </div>
      `
    ) +
    renderPanelCard(
      "تغيير كلمة مرور لوحة التحكم",
      "غيّر كلمة المرور هنا — بعد التغيير هتحتاج تسجّل دخول من جديد.",
      `
      <form id="change-pw-form" class="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
        <div>
          <label class="block text-xs font-bold text-[#e5dfd6] mb-1.5">كلمة المرور الحالية</label>
          <input id="cur-pw" type="password" required autocomplete="current-password" class="editorial-input" />
        </div>
        <div>
          <label class="block text-xs font-bold text-[#e5dfd6] mb-1.5">كلمة المرور الجديدة (8 أحرف+)</label>
          <input id="new-pw" type="password" required minlength="8" autocomplete="new-password" class="editorial-input" />
        </div>
        <button type="submit" class="btn-orange py-3 text-xs rounded-full">تحديث كلمة المرور</button>
      </form>
      `
    )
  );
}


// ربط أحداث التاب
export function wire() {
  // Media & Backup & Security handlers
  adminContent.querySelectorAll(".lib-direct-upload").forEach((el) =>
    el.addEventListener("change", async () => {
      const files = Array.from(el.files || []);
      const kind = el.getAttribute("data-kind");
      if (!files.length) return;
      try {
        showToast(`جارٍ رفع ${files.length} ملف...`);
        for (const f of files) await uploadSingleFile(f, kind);
        refresh();
        showToast("تم رفع الملفات للمكتبة ✓");
      } catch (err) {
        showToast(err.message, true);
      }
    })
  );
  adminContent.querySelectorAll(".lib-del").forEach((b) =>
    b.addEventListener("click", async () => {
      const relPath = b.getAttribute("data-path");
      if (!confirmDelete(`الملف "${(relPath || "").split("/").pop()}" نهائياً من السيرفر`)) return;
      try {
        await backendReady().removeMedia(relPath);
        await refreshMediaLibrary();
        refresh();
        showToast("تم حذف الملف");
      } catch (err) {
        showToast(err.message, true);
      }
    })
  );

  const exportBtn = document.getElementById("export-json-btn");
  if (exportBtn) {
    exportBtn.addEventListener("click", () => {
      const blob = new Blob([JSON.stringify(S.siteData, null, 2)], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `site-data-backup-${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      URL.revokeObjectURL(url);
    });
  }

  const importInput = document.getElementById("import-json-input");
  if (importInput) {
    importInput.addEventListener("change", async () => {
      const f = importInput.files && importInput.files[0];
      if (!f) return;
      try {
        const parsed = JSON.parse(await f.text());
        if (!parsed.settings || !Array.isArray(parsed.albums)) {
          throw new Error("ملف النسخة الاحتياطية غير صالح");
        }
        S.siteData = parsed;
        markDirty();
        refresh();
        showToast("تم استيراد النسخة — اضغط حفظ لتطبيقها على الموقع");
      } catch (err) {
        showToast(err.message, true);
      }
    });
  }

}

