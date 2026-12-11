/* تاب hero */
import { fieldMedia, fieldText, renderPanelCard } from "../fields.js";
export function render() {
  return (
    renderPanelCard(
      "قسم الواجهة الرئيسية (Hero) والكاميرا الـ 3D",
      "تحكّم في نصوص الواجهة وصورة البداية التي تدخل شاشة الكاميرا عند التمرير.",
      `
      <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
        ${fieldText("النص المائل بالبرتقالي", "hero.scriptName", { ltr: true })}
        ${fieldText("الكلمة العريضة الكبيرة", "hero.displayTitle", { ltr: true })}
        ${fieldText("عبارة الزاوية العلوية", "hero.cornerTag", { ltr: true })}
        ${fieldText("نص التوجيه أسفل الهيرو", "hero.scrollPrompt")}
      </div>
      <div class="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
        ${fieldMedia("صورة الواجهة وشاشة الكاميرا", "hero.heroImage", "image")}
        ${fieldMedia("صورة الكاميرا الخلفية", "hero.cameraImage", "image")}
      </div>
      `
    ) +
    renderPanelCard(
      "الجملة الافتتاحية أسفل الكاميرا",
      "النص الكبير الذي يحتوي على الصورتين الدائريتين أسفل الهيرو.",
      `
      <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
        ${fieldText("الجزء الأول من الجملة", "statement.textPart1")}
        ${fieldText("الكلمة المميزة باللون البرتقالي", "statement.highlightWord")}
        ${fieldText("الجزء الأوسط", "statement.textPart2")}
        ${fieldText("الجزء الأخير", "statement.textPart3")}
      </div>
      <div class="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
        ${fieldMedia("الصورة الدائرية الأولى", "statement.pillImage1", "image")}
        ${fieldMedia("الصورة الدائرية الثانية", "statement.pillImage2", "image")}
      </div>
      `
    )
  );
}


// مفيش أحداث خاصة بالتاب
export function wire() {}

