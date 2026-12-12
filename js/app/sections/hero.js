/* hero */
export function initHero(ctx) {
  const { onScrollFrame } = ctx;
  // =========================================================
  // 1. FULL-SCREEN HERO PHOTO -> TURNS INTO REAR CAMERA LCD
  // =========================================================
  const heroSection = document.getElementById("hero");
  const heroPhotoStage = document.getElementById("hero-photo-stage");
  const heroVignette = document.getElementById("hero-photo-vignette");
  const cameraRearWrap = document.getElementById("camera-rear-wrap");
  const heroWordmark = document.getElementById("hero-wordmark");
  const heroCornerTag = document.getElementById("hero-corner-tag");

  // قياس مرة واحدة بدل ما نقرأ offsetHeight كل فريم (القراءة بتجبر المتصفح يعيد الـ layout)
  let heroMax = 1;
  let heroH = 0;
  let lastClipV = -1;
  function measureHero() {
    if (!heroSection) return;
    heroH = heroSection.offsetHeight;
    heroMax = Math.max(1, heroH - window.innerHeight);
  }

  function updateHeroZoom() {
    if (!heroSection || heroSection.classList.contains("hidden")) return;
    const y = window.scrollY;
    // الهيرو بعيد عن الشاشة؟ مفيش داعي نكتب أي ستايل كل فريم
    if (y > heroMax + window.innerHeight) return;
    const p = Math.min(1, Math.max(0, y / heroMax));

    const tA = Math.min(1, p / 0.52);
    const easeA = 1 - Math.pow(1 - tA, 3);

    heroWordmark.style.opacity = Math.max(0, 1 - tA * 2.8);
    heroWordmark.style.transform = `translateY(${tA * 22}px)`;
    if (heroCornerTag) heroCornerTag.style.opacity = Math.max(0, 1 - tA * 2.8);
    heroVignette.style.opacity = Math.max(0, 1 - tA * 2.2);

    const photoScale = 1 - easeA * 0.78;
    const photoTx = easeA * 12;
    const photoTy = easeA * 8;
    // clip-path مش بيتحرك على الكومبوزيتور، فكل تغيير فيه بيعيد رسم طبقة الشاشة كلها.
    // بنحدّثه بس لما يتغيّر بشكل ملحوظ (خطوات 0.35%) — نفس الشكل بالظبط، رسم أقل بكتير.
    const clipV = easeA * 22;
    if (Math.abs(clipV - lastClipV) > 0.35 || clipV === 0) {
      heroPhotoStage.style.clipPath = `inset(${clipV}% 0% ${clipV}% 0% round ${easeA * 8}px)`;
      lastClipV = clipV;
    }
    heroPhotoStage.style.transform = `translate3d(${photoTx}%, ${photoTy}%, 0) scale(${photoScale})`;
    // الصورة تفضل ظاهرة لحد ما الكاميرا تاخد مكانها fully — من غير فجوة سودة
    heroPhotoStage.style.opacity = Math.min(1, Math.max(0, (0.62 - p) / 0.14));

    const camAppear = Math.min(1, Math.max(0, (p - 0.2) / 0.22));
    const tSettle = Math.min(1, Math.max(0, (p - 0.4) / 0.4));

    const camScale = (1.35 - easeA * 0.35) * (1 - tSettle * 0.06);
    const camRotY = tSettle * -5;

    cameraRearWrap.style.opacity = camAppear;
    cameraRearWrap.style.transform = `perspective(1200px) scale(${camScale}) rotateY(${camRotY}deg)`;
  }

  measureHero();
  onScrollFrame(updateHeroZoom);
  window.addEventListener("resize", measureHero);
  window.addEventListener("load", measureHero);
  return {};
}
