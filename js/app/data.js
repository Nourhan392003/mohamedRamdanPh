/* تحميل محتوى الموقع من Supabase + القيم المشتقة منه */

// المحتوى بييجي من Supabase. لو الاتصال فشل أو الصف لسه فاضي،
// بنرجع لملف data/site-data.json عشان الصفحة تعرض حاجة بدل ما تفضل فاضية.
export let DATA = null;
export let ITEMS = [];
export let POLAROID_ITEMS = [];
export let REELS = [];
export let REEL_CATS = ["الكل"];
export let whatsappNumber = "201147134777";

export async function loadSiteData() {
  try {
    if (window.MRContent) DATA = await window.MRContent.load();
  } catch (e) {
    console.warn("Supabase content unavailable:", e);
  }
  if (!DATA) {
    try {
      const res = await fetch("data/site-data.json", { cache: "no-store" });
      if (res.ok) DATA = await res.json();
    } catch (e) {
      console.error("Failed to load site-data.json:", e);
    }
  }
  if (!DATA) return false;

  ITEMS = (DATA.albums || []).filter((a) => a.visible !== false);
  POLAROID_ITEMS = ((DATA.prints && DATA.prints.items) || []).filter((p) => p.visible !== false);
  REELS = ((DATA.reelsSection && DATA.reelsSection.items) || []).filter((r) => r.visible !== false);
  REEL_CATS = ["الكل", ...((DATA.reelsSection && DATA.reelsSection.categories) || [])];
  whatsappNumber = String((DATA.settings && DATA.settings.whatsappNumber) || "201147134777").replace(/\D/g, "");
  return true;
}

// ريلز بتيجي من لينك إنستجرام بدل ملف مرفوع — بتتعرض كـ embed جوه الشبكة
const igParse = (window.MRUtil && window.MRUtil.parseInstagramUrl) || null;
export function reelInstagram(item) {
  const raw = item && item.igUrl ? String(item.igUrl).trim() : "";
  if (!raw || !igParse) return null;
  const p = igParse(raw);
  if (!p.ok) return null;
  return { code: p.code, kind: p.kind, url: p.url };
}
