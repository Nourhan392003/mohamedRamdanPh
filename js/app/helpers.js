/* مساعدات مشتركة لصفحة الموقع */
  export const PLAY_ICON_SVG = '<svg class="w-2.5 h-2.5 fill-current" viewBox="0 0 12 12" aria-hidden="true"><polygon points="3,1.5 10.5,6 3,10.5"/></svg>';

  export const esc = (window.MRUtil && window.MRUtil.esc) || function (val) {
    return String(val ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  };

  // بناء <img> بنسخ مصغّرة (بترجع <img> عادي لو الصورة مش من صور الموقع)
  export const imgTag = (opts) => (window.MRUtil && window.MRUtil.imgTag)
    ? window.MRUtil.imgTag(opts)
    : `<img src="${esc(opts.src || "")}" alt="${esc(opts.alt || "")}"${opts.cls ? ` class="${opts.cls}"` : ""}${opts.lazy ? ' loading="lazy"' : ""} />`;

  // فحص بروتوكول الرابط — يمنع javascript: و data: وغيرها (حماية من XSS)
  export function safeUrl(raw, fallback = "#") {
    const v = String(raw ?? "").trim();
    if (!v) return fallback;
    // روابط داخلية أو نسبية
    if (v.startsWith("#") || v.startsWith("/") || v.startsWith("mailto:") || v.startsWith("tel:")) return v;
    try {
      const u = new URL(v, window.location.origin);
      if (u.protocol === "http:" || u.protocol === "https:" || u.protocol === "mailto:" || u.protocol === "tel:") {
        return v;
      }
    } catch {
      /* رابط غير صالح */
    }
    return fallback;
  }

  export function setText(id, text) {
    const el = document.getElementById(id);
    if (el && text !== undefined && text !== null) el.textContent = text;
  }

  // عرض الصورة المتوقع لكل عنصر — بيستخدمه المتصفح يختار نسخة مصغّرة مناسبة
  const IMG_SIZES = {
    "rear-camera-img": "(max-width: 1024px) 90vw, 720px",
    "hero-bg-img": "100vw",
    "lcd-inner-img": "40vw",
    "stmt-pill1": "(max-width: 768px) 50vw, 420px",
    "stmt-pill2": "(max-width: 768px) 50vw, 420px",
    "ph-img": "(max-width: 768px) 100vw, 480px",
    "room-preview-img": "(max-width: 1024px) 100vw, 520px",
    "ba-after": "100vw",
    "ba-before": "100vw",
    "alb-main-img": "100vw",
  };

  export function setImg(id, src) {
    const el = document.getElementById(id);
    if (!el || !src) return;
    if (window.MRUtil && window.MRUtil.setImgEl) window.MRUtil.setImgEl(el, src, IMG_SIZES[id]);
    else el.src = src;
  }

  export function debounce(fn, delay = 150) {
    let t = null;
    return function (...args) {
      clearTimeout(t);
      t = setTimeout(() => fn.apply(this, args), delay);
    };
  }

  // مُجمّع أحداث السكرول — يشغّل كل التحديثات مرة واحدة في كل فريم (rAF)
  const scrollTasks = [];
  let scrollScheduled = false;
  export function onScrollFrame(fn) {
    scrollTasks.push(fn);
  }
  function runScrollTasks() {
    scrollScheduled = false;
    for (let i = 0; i < scrollTasks.length; i++) {
      try {
        scrollTasks[i]();
      } catch {
        /* تجاهل خطأ مهمة واحدة */
      }
    }
  }
  window.addEventListener(
    "scroll",
    () => {
      if (scrollScheduled) return;
      scrollScheduled = true;
      requestAnimationFrame(runScrollTasks);
    },
    { passive: true }
  );
