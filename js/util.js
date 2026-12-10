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

  global.MRUtil = { esc, isSafeHref };
})(window);
