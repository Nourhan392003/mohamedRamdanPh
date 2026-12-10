// =========================================================
//  سكربت الإعداد الأولي للتشغيل (بعد رفع الملفات على السيرفر)
//  التشغيل: node setup.js
//  - ينشئ data/site-data.json من المثال لو مش موجود
//  - يتحقق من وجود متغيرات البيئة المطلوبة في وضع الإنتاج
//  - يبني ملفات CSS
// =========================================================
const fs = require("fs");
const path = require("path");
const { execSync } = require("child_process");

const root = __dirname;
const dataDir = path.join(root, "data");
const liveFile = path.join(dataDir, "site-data.json");
const exampleFile = path.join(dataDir, "site-data.example.json");

if (!fs.existsSync(dataDir)) fs.mkdirSync(dataDir, { recursive: true });

if (!fs.existsSync(liveFile)) {
  if (!fs.existsSync(exampleFile)) {
    console.error("Missing data/site-data.example.json — cannot initialize.");
    process.exit(1);
  }
  fs.copyFileSync(exampleFile, liveFile);
  console.log("OK: created data/site-data.json from example.");
} else {
  console.log("OK: data/site-data.json already exists.");
}

if (process.env.NODE_ENV === "production") {
  const missing = [];
  if (!process.env.ADMIN_PASSWORD) missing.push("ADMIN_PASSWORD");
  if (!process.env.SESSION_SECRET) missing.push("SESSION_SECRET");
  if (missing.length) {
    console.error("Missing required env vars for production: " + missing.join(", "));
    console.error("Copy .env.example -> .env and set them, or export them before start.");
    process.exit(1);
  }
  console.log("OK: production environment variables are set.");
}

try {
  execSync("npm run build:css", { cwd: root, stdio: "inherit" });
} catch {
  console.warn("CSS build failed — run 'npm run build:css' manually.");
}

console.log("Setup complete. Run: npm start");
