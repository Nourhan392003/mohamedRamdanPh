/* =========================================================
   قراءة محتوى الموقع من Supabase (بدون أي مكتبات خارجية)
   يرجّع وثيقة المحتوى أو null لو فشل الاتصال أو كان الصف فاضي.
   app.js بيستخدم data/site-data.json كخطة بديلة لو رجع null.
   ========================================================= */
(function (global) {
  const cfg = global.MR_SUPABASE || {};
  const TABLE = cfg.table || "site_content";
  const TIMEOUT_MS = 6000;

  // لازم الوثيقة يكون فيها الإعدادات والأرشيف — أقل شرط إن الصفحة تعرض حاجة مفيدة
  function looksComplete(doc) {
    return (
      !!doc &&
      typeof doc === "object" &&
      !Array.isArray(doc) &&
      !!doc.settings &&
      Array.isArray(doc.albums)
    );
  }

  async function load() {
    if (!cfg.url || !cfg.key) return null;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
    try {
      const res = await fetch(
        `${cfg.url}/rest/v1/${TABLE}?id=eq.main&select=data&limit=1`,
        {
          headers: {
            apikey: cfg.key,
            Authorization: `Bearer ${cfg.key}`,
            Accept: "application/json",
          },
          cache: "no-store",
          signal: controller.signal,
        }
      );
      if (!res.ok) return null;
      const rows = await res.json();
      const doc = Array.isArray(rows) && rows[0] ? rows[0].data : null;
      return looksComplete(doc) ? doc : null;
    } catch {
      return null;
    } finally {
      clearTimeout(timer);
    }
  }

  global.MRContent = { load };
})(window);
