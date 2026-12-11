/* تاب general */
import { fieldText, renderPanelCard } from "../fields.js";
import { S } from "../state.js";
import { esc } from "../ui.js";
export function render() {
  const secLabels = [
    ["showHero", "الهيرو والكاميرا الـ 3D"],
    ["showStatement", "الجملة الافتتاحية أسفل الكاميرا"],
    ["showArchive", "قسم الأرشيف الدائري (THE Archive)"],
    ["showServices", "قسم التخصصات (ONE EYE. Every room.)"],
    ["showPackages", "قسم الباقات والأسعار (PACKAGES & pricing.)"],
    ["showPrints", "قسم صور Polaroids والفيديو (PICK A print.)"],
    ["showRawEdit", "قسم مقارنة الألوان (RAW vs FINAL)"],
    ["showReels", "مكتبة الفيديوهات (REELS & cinema.)"],
    ["showPhotographer", "قسم نبذة المصور والخدمات الـ 4"],
    ["showProcess", "خطوات العمل (FROM IDEA to impact.)"],
    ["showMarquee", "الشريط المتحرك (Marquee)"],
    ["showBooking", "قسم الحجز والواتساب"],
  ];

  const togglesHtml = secLabels
    .map(
      ([key, label]) => `
      <label class="flex items-center justify-between gap-3 bg-[#0b0a09] border border-white/10 rounded-lg px-4 py-3 cursor-pointer hover:border-[#ff5e1a]/50">
        <span class="text-xs font-bold text-white">${esc(label)}</span>
        <input type="checkbox" data-bind="sections.${key}" ${S.siteData.sections[key] !== false ? "checked" : ""} class="w-4 h-4 accent-[#ff5e1a]" />
      </label>
    `
    )
    .join("");

  return (
    renderPanelCard(
      "الهوية وبيانات التواصل",
      "عدّل اسم الموقع، رقم الواتساب المرتبط بنموذج الحجز، وحساب الإنستجرام.",
      `
      <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
        ${fieldText("عنوان الصفحة في المتصفح", "settings.siteTitle")}
        ${fieldText("نص زر الشريط العلوي", "settings.navCtaText")}
        ${fieldText("اسم البراند (عربي)", "settings.brandAr")}
        ${fieldText("الاسم الإنجليزي الجانبي", "settings.brandEn", { ltr: true })}
        ${fieldText("رقم الواتساب (بدون +، مثال: 201147134777)", "settings.whatsappNumber", { ltr: true })}
        ${fieldText("رقم الواتساب للعرض", "settings.whatsappDisplay", { ltr: true })}
        ${fieldText("اسم حساب الإنستجرام", "settings.instagramHandle", { ltr: true })}
        ${fieldText("رابط حساب الإنستجرام", "settings.instagramUrl", { ltr: true })}
      </div>
      `
    ) +
    renderPanelCard(
      "إظهار وإخفاء أقسام الموقع",
      "فعّل أو أخفِ أي قسم في الصفحة الرئيسية بضغطة واحدة.",
      `<div class="grid grid-cols-1 sm:grid-cols-2 gap-3">${togglesHtml}</div>`
    )
  );
}


// مفيش أحداث خاصة بالتاب
export function wire() {}

