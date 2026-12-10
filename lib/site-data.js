const fs = require("fs");
const path = require("path");
const {
  SITE_DATA_FILE,
  BACKUPS_DIR,
  BACKUP_MIN_INTERVAL_MS,
  BACKUP_MAX_COUNT,
} = require("./config");

// كاش في الذاكرة
let siteDataCache = null;
let siteDataCacheKey = "";
let lastBackupAt = 0;
let lastSavedContent = "";

function readSiteData() {
  const stat = fs.statSync(SITE_DATA_FILE);
  const key = `${stat.mtimeMs}:${stat.size}`;
  if (siteDataCache && siteDataCacheKey === key) return siteDataCache;
  const parsed = JSON.parse(fs.readFileSync(SITE_DATA_FILE, "utf8"));
  siteDataCache = parsed;
  siteDataCacheKey = key;
  return parsed;
}

function writeSiteDataWithBackup(data) {
  const newContent = JSON.stringify(data, null, 2);
  const now = Date.now();
  const hasPrev = lastSavedContent || fs.existsSync(SITE_DATA_FILE);
  const changed = newContent !== lastSavedContent;
  if (hasPrev && changed && now - lastBackupAt >= BACKUP_MIN_INTERVAL_MS) {
    if (fs.existsSync(SITE_DATA_FILE)) {
      const stamp = new Date().toISOString().replace(/[:.]/g, "-");
      fs.copyFileSync(SITE_DATA_FILE, path.join(BACKUPS_DIR, `site-data-${stamp}.json`));
      const backups = fs
        .readdirSync(BACKUPS_DIR)
        .filter((f) => /^site-data-.*\.json$/.test(f))
        .sort();
      while (backups.length > BACKUP_MAX_COUNT) {
        fs.unlinkSync(path.join(BACKUPS_DIR, backups.shift()));
      }
    }
    lastBackupAt = now;
  }
  const tmpFile = `${SITE_DATA_FILE}.tmp`;
  fs.writeFileSync(tmpFile, newContent, "utf8");
  fs.renameSync(tmpFile, SITE_DATA_FILE);
  lastSavedContent = newContent;
  siteDataCache = null;
  siteDataCacheKey = "";
}

// ---- Validation ----
// يرفض فقط البروتوكولات الخطرة — أي مسار عادي (images/..., uploads/..., images/../) يعدّي
const UNSAFE_LINK_RE = /^\s*(javascript:|data:|vbscript:|file:)/i;
function isSafeLink(value) {
  if (typeof value !== "string") return true;
  return !UNSAFE_LINK_RE.test(value);
}
const URL_FIELD_PATHS = [
  ["settings", "instagramUrl"],
  ["hero", "cameraImage"],
  ["hero", "heroImage"],
  ["photographer", "image"],
];
function collectUnsafeLinks(data) {
  const bad = [];
  for (const [section, key] of URL_FIELD_PATHS) {
    const v = data && data[section] && data[section][key];
    if (typeof v === "string" && !isSafeLink(v)) bad.push(`${section}.${key}`);
  }
  (Array.isArray(data.packages) ? data.packages : []).forEach((p, i) => {
    if (p && !isSafeLink(p.ctaHref)) bad.push(`packages[${i}].ctaHref`);
  });
  const pillars = data.photographer && Array.isArray(data.photographer.pillars) ? data.photographer.pillars : [];
  pillars.forEach((p, i) => {
    if (p && !isSafeLink(p.ctaHref)) bad.push(`photographer.pillars[${i}].ctaHref`);
  });
  return bad;
}
function validateSiteData(body) {
  if (!body || typeof body !== "object" || !body.settings || !Array.isArray(body.albums)) {
    return { ok: false, error: "تنسيق بيانات الموقع غير مكتمل" };
  }
  const unsafe = collectUnsafeLinks(body);
  if (unsafe.length) {
    return { ok: false, error: "روابط غير مسموح بها (javascript:/data:) في: " + unsafe.join("، ") };
  }
  return { ok: true };
}

module.exports = { readSiteData, writeSiteDataWithBackup, validateSiteData };
