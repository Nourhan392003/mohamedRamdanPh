/* نقطة تشغيل صفحة الموقع — بتربط الوحدات ببعضها وبنفس ترتيب التشغيل القديم */
import * as helpers from "./helpers.js?v=2";
import * as data from "./data.js?v=2";
import { initConfig } from "./sections/config.js?v=2";
import { initReveal } from "./sections/reveal.js?v=2";
import { initHero } from "./sections/hero.js?v=2";
import { initArchive } from "./sections/archive.js?v=2";
import { initRooms } from "./sections/rooms.js?v=2";
import { initPrints } from "./sections/prints.js?v=2";
import { initBeforeAfter } from "./sections/beforeafter.js?v=2";
import { initModal } from "./sections/modal.js?v=2";
import { initReels } from "./sections/reels.js?v=2";
import { initBooking } from "./sections/booking.js?v=2";

// مفيش محتوى؟ نوقف هنا زي السلوك القديم بالظبط (الصفحة تفضل بالـ HTML الثابت)
const hasContent = await data.loadSiteData();

if (hasContent) {
  const ctx = { ...helpers, ...data };

  // المودال الأول لأنه بيوفّر openAlbum / openReel لباقي الأقسام
  const modal = initModal(ctx);
  ctx.openAlbum = modal.openAlbum;
  ctx.openReel = modal.openReel;

  const config = initConfig(ctx);
  const reveal = initReveal(ctx);
  initHero(ctx);
  const archive = initArchive(ctx);
  const rooms = initRooms(ctx);
  const prints = initPrints(ctx);
  const beforeAfter = initBeforeAfter(ctx);
  const reels = initReels(ctx);
  const booking = initBooking(ctx);

  config.applySiteConfig();
  archive.buildArchiveCards();
  archive.renderArchivePills();
  rooms.renderRooms();
  prints.renderPolaroids();
  beforeAfter.setBADefault();
  reels.renderReels();
  reveal.setupRevealAnimations();
  booking.bindPackageButtons();
}
