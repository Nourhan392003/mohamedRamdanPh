const path = require("path");
const fs = require("fs");

const ROOT = path.resolve(__dirname, "..");
const PORT = parseInt(process.env.PORT || "3000", 10);
const HOST = process.env.HOST || "0.0.0.0";
const DATA_DIR = path.join(ROOT, "data");
const BACKUPS_DIR = path.join(DATA_DIR, "backups");
const SITE_DATA_FILE = path.join(DATA_DIR, "site-data.json");
const AUTH_FILE = path.join(DATA_DIR, "auth.json");
const UPLOAD_IMG_DIR = path.join(ROOT, "uploads", "images");
const UPLOAD_VID_DIR = path.join(ROOT, "uploads", "videos");

// ضمان وجود المجلدات
[DATA_DIR, BACKUPS_DIR, UPLOAD_IMG_DIR, UPLOAD_VID_DIR].forEach((dir) => {
  fs.mkdirSync(dir, { recursive: true });
});

const MIME_TYPES = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
  ".webp": "image/webp",
  ".gif": "image/gif",
  ".svg": "image/svg+xml",
  ".ico": "image/x-icon",
  ".mp4": "video/mp4",
  ".webm": "video/webm",
  ".mov": "video/quicktime",
};

const BLOCKED_EXACT = new Set([
  "server.js",
  "package.json",
  "package-lock.json",
  "tailwind.config.js",
  ".gitignore",
  "README.md",
]);
const BLOCKED_PREFIXES = ["node_modules", "lib", "data/auth.json", "data/backups", "css/input.css"];

const IMG_EXTS = new Set([".jpg", ".jpeg", ".png", ".webp", ".gif"]);
const VID_EXTS = new Set([".mp4", ".webm", ".mov"]);

const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000;
const SESSION_COOKIE_NAME = "mr_admin_session";
const SESSION_MAX_AGE_S = Math.floor(SESSION_TTL_MS / 1000);

// سياسة النسخ الاحتياطية
const BACKUP_MIN_INTERVAL_MS = 60 * 1000;
const BACKUP_MAX_COUNT = 30;

// حدود حجم أجسام الطلبات
const BODY_LIMIT = {
  login: 64 * 1024,
  changePassword: 64 * 1024,
  siteData: 8 * 1024 * 1024,
  deleteUpload: 32 * 1024,
  default: 5 * 1024 * 1024,
};

// حدود رفع الملفات
const UPLOAD_LIMIT = { video: 120 * 1024 * 1024, image: 20 * 1024 * 1024 };

// سياسة كلمة المرور
const MIN_PASSWORD_LENGTH = 8;
const LOGIN_RATE = { max: 12, windowMs: 10 * 60 * 1000 };

const CSP = [
  "default-src 'self'",
  "img-src 'self' data: blob:",
  "media-src 'self' data: blob:",
  "script-src 'self'",
  "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
  "font-src 'self' https://fonts.gstatic.com",
  "connect-src 'self' https://fonts.googleapis.com https://fonts.gstatic.com",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'self'",
].join("; ");

module.exports = {
  ROOT,
  PORT,
  HOST,
  DATA_DIR,
  BACKUPS_DIR,
  SITE_DATA_FILE,
  AUTH_FILE,
  UPLOAD_IMG_DIR,
  UPLOAD_VID_DIR,
  MIME_TYPES,
  BLOCKED_EXACT,
  BLOCKED_PREFIXES,
  IMG_EXTS,
  VID_EXTS,
  SESSION_TTL_MS,
  SESSION_COOKIE_NAME,
  SESSION_MAX_AGE_S,
  BACKUP_MIN_INTERVAL_MS,
  BACKUP_MAX_COUNT,
  BODY_LIMIT,
  UPLOAD_LIMIT,
  MIN_PASSWORD_LENGTH,
  LOGIN_RATE,
  CSP,
};
