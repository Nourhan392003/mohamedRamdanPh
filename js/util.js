/* =========================================================
   مساعدات مشتركة بين الموقع واللوحة (تُحمّل قبل app.js/admin.js)
   ========================================================= */
(function (global) {
  // تهريب HTML — يمنع XSS عند حقن النصوص في innerHTML / template literals
  function esc(val) {
    return String(val ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  // يرفض فقط البروتوكولات الخطرة (يسمح بكل مسارات الصور/الفيديو العادية)
  function isSafeHref(raw) {
    const v = String(raw ?? "");
    if (!v.trim()) return true;
    return !/^\s*(javascript:|data:|vbscript:|file:)/i.test(v);
  }

  // يتعرّف على لينك ريل/بوست إنستجرام ويطلّع منه كود المنشور
  // يرجّع { ok:true, code, kind, url } أو { ok:false, error }
  function parseInstagramUrl(raw) {
    const v = String(raw ?? "").trim();
    if (!v) return { ok: false, error: "" };
    let u;
    try {
      u = new URL(/^https?:\/\//i.test(v) ? v : `https://${v}`);
    } catch {
      return { ok: false, error: "اللينك مش صالح. الصقي لينك الريل من إنستجرام زي https://www.instagram.com/reel/XXXXXXXXX/" };
    }
    const host = u.hostname.replace(/^www\./i, "").toLowerCase();
    if (host !== "instagram.com" && !host.endsWith(".instagram.com")) {
      return { ok: false, error: "اللينك ده مش من إنستجرام. لازم يبقى من instagram.com" };
    }
    if (/^\/share\//i.test(u.pathname)) {
      return { ok: false, error: "ده لينك مشاركة مش لينك ريل. افتحي الريل نفسه وانسخي اللينك من ⋯ ← Copy link" };
    }
    const m = u.pathname.match(/\/(reel|reels|p|tv)\/([A-Za-z0-9_-]+)/i);
    if (!m) {
      return { ok: false, error: "اللينك مش لينك ريل أو بوست. لازم يكون فيه /reel/ أو /p/ وبعده كود المنشور" };
    }
    const kind = m[1].toLowerCase() === "reels" ? "reel" : m[1].toLowerCase();
    return { ok: true, code: m[2], kind, url: `https://www.instagram.com/${kind}/${m[2]}/` };
  }

  /* =========================================================
     نسخ الصور المصغّرة
     scripts/optimize-images.py بيولّد images/opt/*.webp + js/image-variants.js
     الدوال دي بتختار النسخة المناسبة حسب عرض الشاشة بدل ما تنزّل الصورة الأصلية كاملة.
     ========================================================= */
  const VARIANTS = global.MR_IMAGE_VARIANTS || {};

  function variantsFor(src) {
    const key = String(src ?? "").trim();
    if (!key) return null;
    const list = VARIANTS[key] || VARIANTS[key.replace(/^\.?\//, "")];
    return Array.isArray(list) && list.length ? list : null;
  }

  function srcsetFor(src) {
    const list = variantsFor(src);
    if (!list) return "";
    return list.map((pair) => `${pair[1]} ${pair[0]}w`).join(", ");
  }

  // يضبط صورة موجودة في الصفحة: src + srcset (لو فيه نسخ) + sizes
  function setImgEl(el, src, sizes) {
    if (!el || !src) return;
    const set = srcsetFor(src);
    if (set) {
      el.srcset = set;
      if (sizes) el.sizes = sizes;
      else if (!el.sizes) el.sizes = "100vw";
    } else {
      el.removeAttribute("srcset");
    }
    el.src = src;
  }

  // يبني وسم <img> جاهز بنسخ مصغّرة — opts: {src, alt, cls, sizes, lazy, attrs}
  function imgTag(opts = {}) {
    const src = String(opts.src ?? "");
    const set = srcsetFor(src);
    const parts = [`src="${esc(src)}"`];
    if (set) {
      parts.push(`srcset="${esc(set)}"`, `sizes="${esc(opts.sizes || "100vw")}"`);
    }
    parts.push(`alt="${esc(opts.alt ?? "")}"`);
    if (opts.cls) parts.push(`class="${esc(opts.cls)}"`);
    if (opts.lazy) parts.push('loading="lazy"');
    parts.push('decoding="async"');
    if (opts.attrs) parts.push(String(opts.attrs));
    return `<img ${parts.join(" ")} />`;
  }

  /* =========================================================
     البلور في الهيدر بيخلّي المتصفح يعيد رسم اللي وراه كل فريم،
     وده من أكبر أسباب التقطيع وقت السكرول على الموبايل.
     بنشيله وقت السكرول بس، وبيرجع زي ما هو أول ما السكرول يقف.
     ========================================================= */
  let scrollIdleTimer = null;
  let scrolling = false;
  function markScrolling() {
    if (!scrolling) {
      scrolling = true;
      document.documentElement.classList.add("is-scrolling");
    }
    clearTimeout(scrollIdleTimer);
    scrollIdleTimer = setTimeout(() => {
      scrolling = false;
      document.documentElement.classList.remove("is-scrolling");
    }, 160);
  }
  window.addEventListener("scroll", markScrolling, { passive: true });

  /* =========================================================
     الأنيميشن اللانهائي (شريط متحرك، إيكولايزر، ken-burns) بيفضل شغال طول
     الوقت حتى وهو بره الشاشة، وبياكل من كل فريم سكرول. بنوقفه وهو بعيد بس.
     ========================================================= */
  function pauseOffscreenAnimations() {
    if (!("IntersectionObserver" in window) || !document.body) return;
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => entry.target.classList.toggle("anim-offscreen", !entry.isIntersecting));
      },
      { rootMargin: "120px" }
    );
    const watch = () => {
      document.querySelectorAll(".marquee-track, .cinema-strip .badge .eq i, .ken-burns").forEach((el) => {
        if (el.dataset.animWatched) return;
        el.dataset.animWatched = "1";
        io.observe(el);
      });
    };
    watch();
    // كروت الريلز بتتعمل بعد التحميل، فبنعيد الفحص عليهم (وبنبطّل نراقب بعد شوية)
    const mo = new MutationObserver(() => watch());
    mo.observe(document.body, { childList: true, subtree: true });
    setTimeout(() => {
      watch();
      mo.disconnect();
    }, 5000);
    window.addEventListener("load", watch);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", pauseOffscreenAnimations);
  else pauseOffscreenAnimations();

  global.MRUtil = { esc, isSafeHref, parseInstagramUrl, variantsFor, srcsetFor, setImgEl, imgTag };
})(window);
