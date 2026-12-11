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

  function updateHeroZoom() {
    if (!heroSection || heroSection.classList.contains("hidden")) return;
    const heroMax = Math.max(1, heroSection.offsetHeight - window.innerHeight);
    const p = Math.min(1, Math.max(0, window.scrollY / heroMax));

    const tA = Math.min(1, p / 0.52);
    const easeA = 1 - Math.pow(1 - tA, 3);

    heroWordmark.style.opacity = Math.max(0, 1 - tA * 2.8);
    heroWordmark.style.transform = `translateY(${tA * 22}px)`;
    if (heroCornerTag) heroCornerTag.style.opacity = Math.max(0, 1 - tA * 2.8);
    heroVignette.style.opacity = Math.max(0, 1 - tA * 2.2);

    const photoScale = 1 - easeA * 0.78;
    const photoTx = easeA * 12;
    const photoTy = easeA * 8;
    const clipV = easeA * 22;
    heroPhotoStage.style.clipPath = `inset(${clipV}% 0% ${clipV}% 0% round ${easeA * 8}px)`;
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

  onScrollFrame(updateHeroZoom);
  return {};
}
