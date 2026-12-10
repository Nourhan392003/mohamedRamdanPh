const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const {
  ROOT,
  UPLOAD_IMG_DIR,
  UPLOAD_VID_DIR,
  IMG_EXTS,
  VID_EXTS,
  UPLOAD_LIMIT,
} = require("./config");
const { sendJson } = require("./http-utils");

const mediaLibCache = { staticImages: null, staticVideos: null };

function listFilesRecursive(baseDir, relPrefix, exts) {
  if (!fs.existsSync(baseDir)) return [];
  const out = [];
  for (const entry of fs.readdirSync(baseDir, { withFileTypes: true })) {
    const full = path.join(baseDir, entry.name);
    const rel = `${relPrefix}/${entry.name}`;
    if (entry.isDirectory()) {
      out.push(...listFilesRecursive(full, rel, exts));
    } else if (exts.has(path.extname(entry.name).toLowerCase())) {
      out.push(rel);
    }
  }
  return out;
}

function sanitizeFilename(rawName) {
  const base = path.basename(rawName || "file");
  const ext = path.extname(base).toLowerCase();
  const stem = path.basename(base, ext).replace(/[^a-zA-Z0-9_-]/g, "_").slice(0, 48) || "media";
  return { stem, ext };
}

function listMediaLibrary() {
  if (!mediaLibCache.staticImages) {
    mediaLibCache.staticImages = listFilesRecursive(path.join(ROOT, "images"), "images", IMG_EXTS);
    mediaLibCache.staticVideos = listFilesRecursive(path.join(ROOT, "videos"), "videos", VID_EXTS);
  }
  const images = [...listFilesRecursive(UPLOAD_IMG_DIR, "uploads/images", IMG_EXTS), ...mediaLibCache.staticImages];
  const videos = [...listFilesRecursive(UPLOAD_VID_DIR, "uploads/videos", VID_EXTS), ...mediaLibCache.staticVideos];
  return { images, videos };
}

// يحذف ملفاً مرفوعاً (داخل uploads فقط) — يرجّع { ok, status?, error? }
function deleteUploadedFile(relRaw) {
  const rel = String(relRaw || "").replace(/^\/+/, "");
  if (!rel.startsWith("uploads/")) {
    return { ok: false, status: 400, error: "يُسمح فقط بحذف الملفات المرفوعة داخل uploads" };
  }
  const abs = path.resolve(ROOT, rel);
  if (!abs.startsWith(path.join(ROOT, "uploads") + path.sep)) {
    return { ok: false, status: 403, error: "مسار غير مسموح" };
  }
  if (fs.existsSync(abs)) fs.unlinkSync(abs);
  return { ok: true };
}

// يتعامل مع رفع ملف واحد (streaming مع حدّ حجم) — يفترض أن المصادقة تمّت قبل ذلك
function handleUpload(req, res) {
  let originalName = "upload";
  try {
    originalName = decodeURIComponent(req.headers["x-file-name"] || "upload");
  } catch {
    originalName = "upload";
  }
  const mediaKind = (req.headers["x-media-type"] || "").toLowerCase();
  const { stem, ext } = sanitizeFilename(originalName);

  const isVideo = mediaKind === "video" || VID_EXTS.has(ext);
  const allowed = isVideo ? VID_EXTS : IMG_EXTS;
  if (!allowed.has(ext)) {
    return sendJson(res, 400, { ok: false, error: "صيغة الملف غير مدعومة" });
  }

  const maxBytes = isVideo ? UPLOAD_LIMIT.video : UPLOAD_LIMIT.image;
  const targetDir = isVideo ? UPLOAD_VID_DIR : UPLOAD_IMG_DIR;
  const relDir = isVideo ? "uploads/videos" : "uploads/images";
  const finalName = `${Date.now()}_${crypto.randomBytes(3).toString("hex")}_${stem}${ext}`;
  const finalPath = path.join(targetDir, finalName);
  const tmpPath = `${finalPath}.part`;

  let bytes = 0;
  let aborted = false;
  const stream = fs.createWriteStream(tmpPath);

  req.on("data", (chunk) => {
    if (aborted) return;
    bytes += chunk.length;
    if (bytes > maxBytes) {
      aborted = true;
      stream.destroy();
      fs.rmSync(tmpPath, { force: true });
      sendJson(res, 413, { ok: false, error: "حجم الملف أكبر من المسموح" });
      req.destroy();
      return;
    }
    if (!stream.write(chunk)) {
      req.pause();
      stream.once("drain", () => req.resume());
    }
  });

  req.on("end", () => {
    if (aborted) return;
    stream.end(() => {
      fs.renameSync(tmpPath, finalPath);
      sendJson(res, 200, { ok: true, path: `${relDir}/${finalName}`, bytes });
    });
  });

  req.on("error", () => {
    aborted = true;
    stream.destroy();
    fs.rmSync(tmpPath, { force: true });
  });
}

module.exports = { listMediaLibrary, deleteUploadedFile, handleUpload };
