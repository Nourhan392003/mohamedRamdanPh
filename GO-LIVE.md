# 🚀 خطة النشر — mohamedramadan.rf.gt (مجاني)

> تم اختيار دومين مجاني فوري: **mohamedramadan.rf.gt**
> والاستضافة المجانية: **Oracle Cloud Always Free** (مجاني للأبد).

---

## 💰 التكلفة: 0 جنيه ✅

| البند | السعر |
|------|-------|
| الدومين `mohamedramadan.rf.gt` | مجاني |
| الاستضافة Oracle Always Free (4 نواة / 24GB / 200GB) | مجاني للأبد |
| SSL (Let's Encrypt) | مجاني |
| **الإجمالي** | **0 جنيه** |

> ⚠️ Oracle محتاج بطاقة ائتمان للتحقق (مش هيخصم فلوس). والـ ARM أحياناً بيقول "Out of capacity" — جرّبي أكتر من منطقة (region).

---

## الخطوة 1: سجّلي الدومين المجاني (دقيقتين)
1. روحي https://rf.gt
2. اكتبي الاسم: `mohamedramadan` واختاري `.rf.gt`
3. سجّلي حساب وسجّلي الدومين → هيبقى جاهز فوراً
4. في إعدادات DNS، وجّهي السجلات لـ IP السيرفر (اللي هتعرفيه في الخطوة 2):
   - `A` | `@` | `IP_SIRVER`
   - `CNAME` | `www` | `mohamedramadan.rf.gt`

## الخطوة 2: افتحي سيرفر Oracle المجاني
1. روحي https://cloud.oracle.com → Sign Up (محتاج بطاقة للتحقق)
2. بعد الدخول: Create Instance
   - **Image:** Ubuntu 24.04 (ARM)
   - **Shape:** VM.Standard.A1.Flex — 4 OCPUs / 24GB (داخل الـ Always Free)
   - **Network:** افتحي المنافذ 80 و 443 في الـ Security List
3. انسخي الـ Public IP

## الخطوة 3: جهّزي السيرفر (انسخي الأوامر)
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

## الخطوة 4: ارفعي المشروع
من جهازك (PowerShell في مجلد المشروع):
```powershell
scp -r ./* ubuntu@IP_SIRVER:/var/www/mohamed-ramdan-visuals/
```

## الخطوة 5: شغّلي الموقع
```bash
cd /var/www/mohamed-ramdan-visuals
npm install
nano .env        # بدّلي ADMIN_PASSWORD بكلمة قوية
npm run setup

pm2 start ecosystem.config.js
pm2 save && pm2 startup

sudo cp deploy/nginx.conf /etc/nginx/sites-available/mohamedramadan.rf.gt
sudo ln -s /etc/nginx/sites-available/mohamedramadan.rf.gt /etc/nginx/sites-enabled/
sudo nginx -t && sudo systemctl reload nginx

sudo certbot --nginx -d mohamedramadan.rf.gt -d www.mohamedramadan.rf.gt
```

## ✅ تم!
افتحى `https://mohamedramadan.rf.gt` واللوحة على `/admin`

---

## 🔄 التحديثات
```bash
cd /var/www/mohamed-ramdan-visuals && bash deploy/deploy.sh
```

## ❓ أ exothermicي مشكلة؟
ابعتلي رسالة الخطأ أو الصورة وأساعدك فوراً.
