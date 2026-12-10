#!/usr/bin/env bash
# =========================================================
#  Mohamed Ramdan Visuals — نشر سريع للتحديثات
#  التشغيل على السيرفر:  bash deploy/deploy.sh
#  (يسحب آخر التغييرات، يحدّث الحزم، يبني CSS، ويعيد التشغيل)
# =========================================================
set -euo pipefail

APP_NAME="mohamed-ramdan-visuals"

echo "==> جلب آخر التحديثات من Git..."
git pull --ff-only

echo "==> تثبيت الحزم (لو فيه تغيير)..."
npm install --omit=dev

echo "==> بناء ملفات CSS..."
npm run build:css

echo "==> إعادة تشغيل التطبيق بـ PM2..."
pm2 restart "$APP_NAME" || pm2 start ecosystem.config.js
pm2 save

echo "==> تم النشر بنجاح ✅"
pm2 status
