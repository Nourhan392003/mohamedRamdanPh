#!/usr/bin/env bash
# =========================================================
#  Mohamed Ramdan Visuals — سكربت إعداد VPS (Ubuntu 22.04/24.04)
#  التشغيل:  sudo bash deploy/setup-server.sh
#  يعمل مرة واحدة على سيرفر جديد.
# =========================================================
set -euo pipefail

DOMAIN="mohamedramadan.rf.gt"
APP_DIR="/var/www/mohamed-ramdan-visuals"
NODE_MAJOR=20

echo "==> تحديث النظام..."
apt-get update -y && apt-get upgrade -y

echo "==> تثبيت الأدوات الأساسية..."
apt-get install -y curl git nginx ufw

echo "==> تثبيت Node.js ${NODE_MAJOR}..."
curl -fsSL "https://deb.nodesource.com/setup_${NODE_MAJOR}.x" | bash -
apt-get install -y nodejs

echo "==> تثبيت PM2 عالمياً..."
npm install -g pm2

echo "==> ضبط الجدار الناري (UFW)..."
ufw allow OpenSSH
ufw allow 'Nginx Full'
ufw --force enable

echo "==> إنشاء مجلد التطبيق..."
mkdir -p "$APP_DIR"
echo "    انسخ الآن ملفات المشروع إلى: $APP_DIR"

echo "==> تثبيت certbot..."
apt-get install -y certbot python3-certbot-nginx

cat <<EOF

========================================================
  تم تجهيز السيرفر بنجاح ✅

  الخطوات التالية:
  1) ارفعي ملفات المشروع إلى:  $APP_DIR
  2) cd $APP_DIR
     npm install
     npm run build:css
  3) انسخي .env.example إلى .env وعدّلي القيم
  4) شغّلي السيرفر:   pm2 start ecosystem.config.js
  5) احفظي إعدادات PM2:  pm2 save && pm2 startup
  6) فعّلي Nginx:
        sudo cp deploy/nginx.conf /etc/nginx/sites-available/$DOMAIN
        sudo ln -s /etc/nginx/sites-available/$DOMAIN /etc/nginx/sites-enabled/
        sudo nginx -t && sudo systemctl reload nginx
  7) فعّلي SSL:   sudo certbot --nginx -d $DOMAIN -d www.$DOMAIN

  مهم: تأكدي أن سجل DNS (A record) للدومين يشير إلى IP هذا السيرفر
        قبل تشغيل certbot.
========================================================
EOF
