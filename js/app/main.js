/* نقطة تشغيل صفحة الموقع — بتربط الوحدات ببعضها وبنفس ترتيب التشغيل القديم */
import * as helpers from "./helpers.js";
import * as data from "./data.js";
import { initConfig } from "./sections/config.js";
import { initReveal } from "./sections/reveal.js";
import { initHero } from "./sections/hero.js";
import { initArchive } from "./sections/archive.js";
import { initRooms } from "./sections/rooms.js";
import { initPrints } from "./sections/prints.js";
import { initBeforeAfter } from "./sections/beforeafter.js";
import { initModal } from "./sections/modal.js";
import { initReels } from "./sections/reels.js";
import { initBooking } from "./sections/booking.js";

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
