/* أدوات مشتركة للوحة: التوست، الحفظ، الرفع، مراجع العناصر */
import { bindEditorActions, setByPath, validateReelLinks } from "./fields.js";
import { openMediaPicker } from "./picker.js";
import { S } from "./state.js";
import { refresh } from "./router.js";
export const loginView = document.getElementById("login-view");
export const dashboardView = document.getElementById("dashboard-view");
export const loginForm = document.getElementById("login-form");
export const loginError = document.getElementById("login-error");
export const saveStatus = document.getElementById("save-status");
export const saveAllBtn = document.getElementById("save-all-btn");
export const adminContent = document.getElementById("admin-content");
export const toastEl = document.getElementById("toast");
export const mediaModal = document.getElementById("media-modal");
export const mediaModalTitle = document.getElementById("media-modal-title");
export const mediaModalGrid = document.getElementById("media-modal-grid");
export const mediaSearch = document.getElementById("media-search");
export const mediaModalUpload = document.getElementById("media-modal-upload");
export const esc = (window.MRUtil && window.MRUtil.esc) || function (val) {
  return String(val ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
};
export let toastTimer = null;
export function debounce(fn, delay = 200) {
  let t = null;
  return function (...args) {
    clearTimeout(t);
    t = setTimeout(() => fn.apply(this, args), delay);
  };
}
export function showToast(msg, isError = false) {
  clearTimeout(toastTimer);
  toastEl.textContent = msg;
  toastEl.className = `fixed bottom-5 left-5 z-[100] px-5 py-3 rounded-lg text-xs font-bold shadow-2xl border ${
    isError
      ? "bg-red-950/95 border-red-500/50 text-red-200"
      : "bg-[#161412]/95 border-[#ff5e1a]/60 text-white"
  }`;
  toastEl.classList.remove("hidden");
  toastTimer = setTimeout(() => toastEl.classList.add("hidden"), 3500);
}
export function markDirty() {
  S.dirty = true;
  saveStatus.textContent = "يوجد تعديلات غير محفوظة • اضغط حفظ";
  saveStatus.className = "text-[11px] text-[#ff5e1a] font-bold";
}
export function markClean() {
  S.dirty = false;
  saveStatus.textContent = "كل التغييرات محفوظة على السيرفر ✓";
  saveStatus.className = "text-[11px] text-emerald-400 font-bold";
}

window.addEventListener("beforeunload", (e) => {
  if (S.dirty) {
    e.preventDefault();
    e.returnValue = "";
  }
});
export const backend = window.MRBackend;
export function backendReady() {
  if (!backend) throw new Error("تعذر تحميل الاتصال بالسيرفر — اعمل تحديث للصفحة وحاول تاني");
  return backend;
}
export async function saveSiteData(opts = {}) {
  const linkError = validateReelLinks(true);
  if (linkError) {
    showToast(linkError, true);
    return false;
  }
  const btn = opts.button;
  if (btn) btn.disabled = true;
  try {
    await backendReady().saveContent(S.siteData);
    markClean();
    showToast(opts.silent ? "تم الحفظ ✓" : "تم حفظ جميع التعديلات ونشرها على الموقع فوراً ✓");
    return true;
  } catch (err) {
    showToast(err.message, true);
    return false;
  } finally {
    if (btn) btn.disabled = false;
  }
}
export async function refreshMediaLibrary() {
  const res = await backendReady().listMedia();
  S.mediaLib = { images: res.images || [], videos: res.videos || [] };
}
export async function uploadSingleFile(file, kind) {
  const publicUrl = await backendReady().upload(file, kind);
  await refreshMediaLibrary();
  return publicUrl;
}
export function moveInArray(arr, index, delta) {
  const next = index + delta;
  if (next < 0 || next >= arr.length) return false;
  const [item] = arr.splice(index, 1);
  arr.splice(next, 0, item);
  return true;
}
export function confirmDelete(label) {
  return window.confirm(`تأكيد حذف: ${label}\n\nلا يمكن التراجع بعد الحفظ. متأكد؟`);
}


// ربط الحقول العامة (data-bind) وأزرار الوسائط في كل تاب
export function wireCommon() {
  adminContent.querySelectorAll("[data-bind]").forEach((el) => {
    const handler = () => {
      const pathStr = el.getAttribute("data-bind");
      let val;
      if (el.type === "checkbox") val = el.checked;
      else if (el.getAttribute("data-num") === "1") val = Number(el.value);
      else val = el.value;
      setByPath(S.siteData, pathStr, val);
      // مزامنة أي حقل آخر بنفس data-bind (مثل قائمة التصنيف المنسدلة + حقل الكتابة اليدوية)
      adminContent.querySelectorAll(`[data-bind="${CSS.escape(pathStr)}"]`).forEach((other) => {
        if (other === el) return;
        if (other.type === "checkbox") other.checked = Boolean(val);
        else if (other.value !== String(val ?? "")) other.value = val ?? "";
      });
      markDirty();
    };
    el.addEventListener("input", handler);
    el.addEventListener("change", handler);
  });

  adminContent.querySelectorAll(".media-quick-upload").forEach((el) => {
    el.addEventListener("change", async () => {
      const file = el.files && el.files[0];
      if (!file) return;
      const target = el.getAttribute("data-target");
      const kind = el.getAttribute("data-kind");
      try {
        showToast("جارٍ رفع الملف...");
        const savedPath = await uploadSingleFile(file, kind);
        setByPath(S.siteData, target, savedPath);
        markDirty();
        refresh();
        showToast("تم رفع الملف بنجاح ✓");
      } catch (err) {
        showToast(err.message, true);
      }
    });
  });

  adminContent.querySelectorAll(".media-pick-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      const target = btn.getAttribute("data-target");
      const kind = btn.getAttribute("data-kind");
      openMediaPicker(kind, (chosenPath) => {
        setByPath(S.siteData, target, chosenPath);
        markDirty();
        refresh();
      });
    });
  });

  adminContent.querySelectorAll(".media-clear-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      setByPath(S.siteData, btn.getAttribute("data-target"), null);
      markDirty();
      refresh();
    });
  });

}

// أزرار الحفظ/الإغلاق الموحّدة داخل المحررات
export function wireEditorButtons() {
  // أزرار الحفظ/الإغلاق داخل محررات العناصر (ألبوم / Polaroid / ريلز) — موحّدة
  bindEditorActions("alb", () => (S.editingAlbumIdx = null), "تم حفظ الألبوم ✓");
  bindEditorActions("prn", () => (S.editingPrintIdx = null), "تم حفظ اللقطة ✓");
  bindEditorActions("reel", () => (S.editingReelIdx = null), "تم حفظ الريلز ✓");

}

