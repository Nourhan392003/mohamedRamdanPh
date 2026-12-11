/* بناء حقول المحرر + مساعدات المسارات */
import { S } from "./state.js";
import { adminContent, esc, markDirty, moveInArray, saveSiteData, showToast } from "./ui.js";
import { refresh } from "./router.js";
export const EDITOR_BTN_BASE =
  "border border-white/20 hover:border-[#ff5e1a] text-xs font-bold px-5 py-2 rounded-full text-[#e5dfd6] transition-colors";
export function editorCloseBtnClass(prefix) {
  return `${prefix}-close-editor shrink-0 border border-white/20 hover:border-[#ff5e1a] text-[11px] font-bold px-3 py-1.5 rounded-full text-[#e5dfd6] transition-colors`;
}
export function editorActionsHtml(prefix) {
  return `
    <button type="button" class="${prefix}-close-editor ${EDITOR_BTN_BASE}">إغلاق المحرر</button>
    <button type="button" class="${prefix}-save-editor btn-orange text-xs font-bold px-6 py-2 rounded-full">حفظ التعديلات الآن</button>
  `;
}
// يربط أزرار الإغلاق/الحفظ لمحرّر واحد. closeFn يُصفّر الفهرس، saveMsg رسالة النجاح
export function bindEditorActions(prefix, closeFn, saveMsg) {
  adminContent.querySelectorAll(`.${prefix}-close-editor`).forEach((b) =>
    b.addEventListener("click", () => {
      closeFn();
      refresh();
      showToast("تم إغلاق المحرر — لسه محتاج تضغط حفظ لتثبيت أي تعديل");
    })
  );
  adminContent.querySelectorAll(`.${prefix}-save-editor`).forEach((b) =>
    b.addEventListener("click", async () => {
      const ok = await saveSiteData({ button: b, silent: true });
      if (ok) {
        closeFn();
        refresh();
        showToast(saveMsg);
      }
    })
  );
}

// يربط أزرار ↑/↓ لأي مصفوفة (ألبومات/باقات/لقطات/ريلز)
export function bindMoveButtons(prefix, getArr, getEditIdx, setEditIdx) {
  adminContent.querySelectorAll(`.${prefix}-move`).forEach((b) =>
    b.addEventListener("click", () => {
      const i = Number(b.getAttribute("data-idx"));
      const d = Number(b.getAttribute("data-dir"));
      if (moveInArray(getArr(), i, d)) {
        if (getEditIdx() === i) setEditIdx(i + d);
        markDirty();
        refresh();
      }
    })
  );
}
export function getByPath(obj, pathStr) {
  return pathStr.split(".").reduce((acc, k) => (acc == null ? undefined : acc[k]), obj);
}
export function setByPath(obj, pathStr, val) {
  const parts = pathStr.split(".");
  const last = parts.pop();
  let cur = obj;
  for (const k of parts) {
    if (cur[k] == null) cur[k] = {};
    cur = cur[k];
  }
  cur[last] = val;
}
export function fieldText(label, pathStr, opts = {}) {
  const val = getByPath(S.siteData, pathStr) ?? "";
  const dirAttr = opts.ltr ? 'dir="ltr"' : "";
  const extraCls = opts.textarea ? "rows=\"3\"" : "";
  if (opts.textarea) {
    return `
      <div>
        <label class="block text-xs font-bold text-[#e5dfd6] mb-1.5">${esc(label)}</label>
        <textarea data-bind="${esc(pathStr)}" ${extraCls} ${dirAttr} class="editorial-input">${esc(val)}</textarea>
      </div>
    `;
  }
  return `
    <div>
      <label class="block text-xs font-bold text-[#e5dfd6] mb-1.5">${esc(label)}</label>
      <input data-bind="${esc(pathStr)}" type="${esc(opts.type || "text")}" value="${esc(val)}" ${dirAttr} class="editorial-input" />
    </div>
  `;
}
export function fieldSelect(label, pathStr, options) {
  const val = getByPath(S.siteData, pathStr) ?? "";
  const list = [...new Set((options || []).filter(Boolean))];
  // لو القيمة الحالية مش من ضمن الخيارات، نضيفها عشان ما تختفيش
  if (val && !list.includes(val)) list.unshift(val);
  const optsHtml = list
    .map((o) => `<option value="${esc(o)}" ${o === val ? "selected" : ""}>${esc(o)}</option>`)
    .join("");
  return `
    <div>
      <label class="block text-xs font-bold text-[#e5dfd6] mb-1.5">${esc(label)}</label>
      <select data-bind="${esc(pathStr)}" class="editorial-input">
        <option value="">— اختر التصنيف —</option>
        ${optsHtml}
      </select>
      <input data-bind="${esc(pathStr)}" type="text" value="${esc(val)}" placeholder="أو اكتب تصنيفاً جديداً..." class="editorial-input text-[11px] mt-1.5" />
    </div>
  `;
}
export function fieldMedia(label, pathStr, kind = "image", allowClear = false) {
  const val = getByPath(S.siteData, pathStr) || "";
  const preview = val
    ? kind === "video"
      ? `<video src="${esc(val)}" class="w-24 h-16 object-cover rounded bg-black border border-white/10" muted></video>`
      : `<img src="${esc(val)}" alt="" class="w-24 h-16 object-cover object-top rounded bg-black border border-white/10" />`
    : `<div class="w-24 h-16 rounded bg-black/50 border border-dashed border-white/15 flex items-center justify-center text-[10px] text-[#8a847c]">بدون ملف</div>`;

  return `
    <div class="bg-[#0b0a09] border border-white/10 rounded-lg p-3.5">
      <p class="text-xs font-bold text-[#e5dfd6] mb-2">${esc(label)}</p>
      <div class="flex flex-wrap items-center gap-3">
        ${preview}
        <div class="flex-1 min-w-[200px] space-y-2">
          <input data-bind="${esc(pathStr)}" type="text" dir="ltr" value="${esc(val)}" placeholder="${kind === "video" ? "videos/..." : "images/..."}" class="editorial-input text-[11px]" />
          <div class="flex flex-wrap gap-2">
            <label class="cursor-pointer px-3 py-1.5 text-[11px] font-bold bg-[#ff5e1a] text-black rounded-full">
              رفع من الجهاز
              <input type="file" accept="${kind === "video" ? "video/*" : "image/*"}" class="hidden media-quick-upload" data-target="${esc(pathStr)}" data-kind="${kind}" />
            </label>
            <button type="button" class="px-3 py-1.5 text-[11px] font-bold border border-white/20 hover:border-[#ff5e1a] rounded-full media-pick-btn" data-target="${esc(pathStr)}" data-kind="${kind}">
              اختيار من المكتبة
            </button>
            ${allowClear && val ? `<button type="button" class="px-3 py-1.5 text-[11px] font-bold border border-red-500/30 text-red-300 rounded-full media-clear-btn" data-target="${esc(pathStr)}">إزالة</button>` : ""}
          </div>
        </div>
      </div>
    </div>
  `;
}

// حقل لينك ريل إنستجرام — بديل رفع الفيديو، بدون مساحة ولا باندويدث
export function fieldInstagram(pathStr) {
  const val = getByPath(S.siteData, pathStr) || "";
  return `
    <div class="bg-[#0b0a09] border border-[#ff5e1a]/40 rounded-lg p-3.5">
      <p class="text-xs font-bold text-[#e5dfd6] mb-1">ريل من إنستجرام (بدل رفع الفيديو)</p>
      <p class="text-[11px] text-[#8a847c] mb-2">الصقي لينك الريل من إنستجرام. الموقع بيعرض كارت بصورة الغلاف وبيفتح الريل على إنستجرام في تاب جديد — مفيش فيديو مستضاف عندنا ولا iframe. اضغطي «اختبار الرابط» عشان نتأكد إنه ظاهر ونجيب صورة الغلاف منه.</p>
      <input data-bind="${esc(pathStr)}" type="text" dir="ltr" value="${esc(val)}" placeholder="https://www.instagram.com/reel/XXXXXXXXX/" class="editorial-input text-[11px] ig-url-input" data-ig-path="${esc(pathStr)}" />
      <div class="flex flex-wrap items-center gap-2 mt-2">
        <button type="button" class="px-3 py-1.5 text-[11px] font-bold border border-white/20 hover:border-[#ff5e1a] rounded-full ig-check-btn" data-ig-path="${esc(pathStr)}">اختبار الرابط</button>
        <button type="button" class="px-3 py-1.5 text-[11px] font-bold border border-red-500/30 text-red-300 rounded-full ig-clear-btn" data-ig-path="${esc(pathStr)}">مسح اللينك</button>
        <span class="text-[11px] font-bold ig-status" data-ig-status="${esc(pathStr)}"></span>
      </div>
      <p class="text-[11px] text-[#8a847c] mt-2">حساب المصور لازم يبقى <b>عام</b> — لو الحساب خاص، الريل مش هيظهر على الموقع.</p>
    </div>
  `;
}

// فحص روابط إنستجرام قبل الحفظ — يرجّع رسالة خطأ أو ""
export function validateReelLinks(normalize) {
  const items = (S.siteData.reelsSection && S.siteData.reelsSection.items) || [];
  const parse = window.MRUtil && window.MRUtil.parseInstagramUrl;
  for (let i = 0; i < items.length; i++) {
    const item = items[i] || {};
    const raw = String(item.igUrl || "").trim();
    if (!raw) continue;
    if (!parse) continue;
    const p = parse(raw);
    if (!p.ok) {
      return `لينك إنستجرام غير صالح في الريلز "${item.title || i + 1}": ${p.error}`;
    }
    if (normalize) item.igUrl = p.url;
  }
  return "";
}
export function renderPanelCard(title, subtitle, bodyHtml, opts = {}) {
  const actionsHtml = opts.actions
    ? `<div class="flex flex-wrap items-center gap-2 mt-3">${opts.actions}</div>`
    : "";
  return `
    <section ${opts.markerId ? `id="${esc(opts.markerId)}"` : ""} class="bg-[#11100f] border ${opts.highlight ? "border-[#ff5e1a]/70 ring-1 ring-[#ff5e1a]/40" : "border-white/10"} rounded-xl p-5 sm:p-6 space-y-4${opts.highlight ? " animate-[pulseHighlight_1.1s_ease-in-out_2]" : ""}">
      <div class="border-b border-white/10 pb-3 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 class="text-lg font-black text-white">${esc(title)}</h2>
          ${subtitle ? `<p class="text-xs text-[#9e978e] mt-1">${esc(subtitle)}</p>` : ""}
        </div>
        ${
          opts.closeBtn
            ? `<button type="button" class="${opts.closeBtn}" aria-label="إغلاق">✕ إغلاق</button>`
            : ""
        }
      </div>
      ${bodyHtml}
      ${actionsHtml}
    </section>
  `;
}
export function scrollToEditor(markerId) {
  setTimeout(() => {
    const el = markerId ? document.getElementById(markerId) : null;
    const target = el || adminContent.querySelector("section:last-of-type");
    if (!target) return;
    try {
      target.scrollIntoView({ block: "start" });
    } catch {
      /* ignore */
    }
    const top = Math.max(0, target.getBoundingClientRect().top + window.scrollY - 80);
    window.scrollTo(0, top);
    document.documentElement.scrollTop = top;
    document.body.scrollTop = top;
  }, 80);
}
