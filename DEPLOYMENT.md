# دليل النشر والتسليم — Mohamed Ramdan Visuals

## 📋 نظرة عامة
الموقع عبارة عن سيرفر Node.js (بدون قاعدة بيانات — البيانات في ملف JSON)
+ لوحة تحكم عربية على `/admin` + وسائط (صور/فيديوهات) على القرص.

**الدومين المختار:** `mohamedramadan.rf.gt` (مجاني)
**الاستضافة المختارة:** Oracle Cloud Always Free (مجانية للأبد)

---

## 💰 التكلفة: 0 جنيه ✅

| البند | السعر |
|------|-------|
| دومين `mohamedramadan.rf.gt` | مجاني |
| Oracle Always Free (4 نواة / 24GB / 200GB) | مجاني للأبد |
| SSL (Let's Encrypt) | مجاني |
| **الإجمالي** | **0 جنيه** |

---

## 1️⃣ الدومين (rf.gt)
1. https://rf.gt → سجّلي `mohamedramadan.rf.gt`
2. في DNS أضيفي:
   - `A` | `@` | IP السيرفر
   - `CNAME` | `www` | `mohamedramadan.rf.gt`

## 2️⃣ السيرفر (Oracle Always Free)
1. https://cloud.oracle.com → Sign Up (بطاقة للتحقق بدون خصم)
2. Create Instance:
   - **Image:** Ubuntu 24.04 ARM
   - **Shape:** VM.Standard.A1.Flex — 4 OCPU / 24GB
   - افتحي المنافذ 80 و 443 في Security List
3. انسخي الـ Public IP

## 3️⃣ تجهيز السيرفر
```bash
ssh ubuntu@IP_SIRVER

sudo apt update -y && sudo apt upgrade -y
sudo apt install -y curl git nginx
curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
sudo apt install -y nodejs
sudo npm install -g pm2
sudo apt install -y certbot python3-certbot-nginx
sudo ufw allow OpenSSH && sudo ufw allow 'Nginx Full' && sudo ufw --force enable
```

## 4️⃣ رفع الملفات
```powershell
scp -r ./* ubuntu@IP_SIRVER:/var/www/mohamed-ramdan-visuals/
```

## 5️⃣ التشغيل
```bash
cd /var/www/mohamed-ramdan-visuals
npm install
nano .env          # ضعي ADMIN_PASSWORD قوي
npm run setup
pm2 start ecosystem.config.js
pm2 save && pm2 startup

sudo cp deploy/nginx.conf /etc/nginx/sites-available/mohamedramadan.rf.gt
sudo ln -s /etc/nginx/sites-available/mohamedramadan.rf.gt /etc/nginx/sites-enabled/
sudo nginx -t && sudo systemctl reload nginx
sudo certbot --nginx -d mohamedramadan.rf.gt -d www.mohamedramadan.rf.gt
```

## 🔄 التحديثات
```bash
cd /var/www/mohamed-ramdan-visuals && bash deploy/deploy.sh
```

## 📦 النسخ الاحتياطي
- السيرفر بيعمل نسخة تلقائية من `site-data.json` قبل كل حفظ (30 نسخة / مرة كل دقيقة).
- من اللوحة: تاب "الوسائط والنسخ والأمان" → تحميل/استيراد نسخة.
- انسخي مجلد `data/` بشكل دوري.

## ✅ قائمة التحقق
- [ ] الدومين بيشير للسيرفر
- [ ] HTTPS شغّال (قفل أخضر)
- [ ] `/admin` بيفتح والباسورد اتغير من `.env`
- [ ] تعديل + حفظ → بيظهر على الموقع
- [ ] رفع صورة/فيديو شغّال
- [ ] الفيديو بيتشغل (Range requests)
- [ ] الموبايل والديسكتوب متظبطين

> 📖 الخطوات المختصرة في `GO-LIVE.md`
