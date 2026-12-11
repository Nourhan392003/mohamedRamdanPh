/* تاب booking */
import { fieldText, renderPanelCard } from "../fields.js";
import { S } from "../state.js";
import { esc } from "../ui.js";
export function render() {
  const typesHtml = (S.siteData.booking.sessionTypes || [])
    .map(
      (t, i) => `
    <div class="flex items-center gap-2">
      <input data-bind="booking.sessionTypes.${i}" type="text" value="${esc(t)}" class="editorial-input" />
      <button type="button" class="px-3 py-2 text-xs border border-red-500/30 text-red-300 rounded sess-del" data-idx="${i}">حذف</button>
    </div>
  `
    )
    .join("");

  return (
    renderPanelCard(
      "قسم الحجز والتواصل بالواتساب",
      "عدّل نصوص الحجز وأنواع الجلسات التي يختار منها العميل.",
      `
      <div class="grid grid-cols-1 sm:grid-cols-3 gap-4">
        ${fieldText("السطر الأول", "booking.headingLine1", { ltr: true })}
        ${fieldText("السطر الثاني", "booking.headingLine2", { ltr: true })}
        ${fieldText("الكلمة المائلة", "booking.headingAccent", { ltr: true })}
      </div>
      ${fieldText("النص الوصفي", "booking.description", { textarea: true })}
      <div class="grid grid-cols-1 sm:grid-cols-3 gap-4">
        ${fieldText("نص زر الإرسال", "booking.submitText")}
        ${fieldText("عنوان رسالة النجاح", "booking.successTitle")}
        ${fieldText("وصف رسالة النجاح", "booking.successDesc")}
      </div>
      <div class="border-t border-white/10 pt-4 space-y-3">
        <div class="flex items-center justify-between">
          <p class="text-xs font-bold text-white">أنواع الجلسات في القائمة المنسدلة</p>
          <button type="button" id="add-sess-btn" class="px-3 py-1 text-[11px] font-bold bg-[#ff5e1a] text-black rounded-full">+ إضافة نوع</button>
        </div>
        <div class="space-y-2">${typesHtml}</div>
      </div>
      `
    ) +
    renderPanelCard(
      "الفوتر العملاق (Footer)",
      "الشعار الختامي أسفل الصفحة وحقوق النشر.",
      `
      <div class="grid grid-cols-1 sm:grid-cols-3 gap-4">
        ${fieldText("النص المائل بالبرتقالي", "footer.scriptName", { ltr: true })}
        ${fieldText("الكلمة العريضة الكبيرة", "footer.displayTitle", { ltr: true })}
        ${fieldText("سطر الحقوق", "footer.copyright")}
      </div>
      `
    )
  );
}


// مفيش أحداث خاصة بالتاب
export function wire() {}

