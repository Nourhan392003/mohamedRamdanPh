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

  global.MRUtil = { esc, isSafeHref, parseInstagramUrl };
})(window);
