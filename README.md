# 📸 Mohamed Ramdan Visuals

موقع بورتفوليو فوتوغرافر عربي (RTL) مع لوحة تحكم كاملة لإدارة كل المحتوى بدون كود.

## ✨ المميزات
- 🎬 **هيرو تفاعلي** — صورة fullscreen بتتحول لكاميرا 3D بالسكرول
- 🖼️ **أرشيف دائري** 3D بيتقلب بالسكرول + فلاتر
- 🎞️ **بولارويد** بتتجمع في صفين + فيديو لكل صورة
- 🎬 **ريلز** من إنستجرام بفلترة حسب التصنيف
- 💰 **باقات** قابلة للتعديل بالكامل من اللوحة
- 📝 **حجز عبر واتساب** — الرسالة بتشمل الباقة المختارة تلقائياً
- ⚙️ **لوحة تحكم عربية** على `/admin` — تعديل كل النصوص/الصور/الفيديوهات + رفع ملفات + نسخ احتياطية
- 🔒 مصادقة HMAC + scrypt + rate limiting + CSP

## 🚀 التشغيل المحلي
```bash
npm install
npm run setup        # يهيّئ data/site-data.json من المثال + يبني CSS
npm start            # http://localhost:5500
```
- الموقع: `http://localhost:5500/`
- اللوحة: `http://localhost:5500/admin` (كلمة المرور الافتراضية: `ramdan2026` — غيّرها فوراً)

## 📁 هيكل المشروع
```
server.js              # نقطة الدخول (composition root — 55 سطر)
lib/
  config.js            # الثوابت والإعدادات
  http-utils.js        # أدوات HTTP
  auth.js              # المصادقة والجلسات
  site-data.js         # بيانات الموقع + validation + backup
  media.js             # الوسائط والرفع
  static.js            # الملفات الثابتة
  routes/index.js      # جدول مسارات الـ API
js/
  app.js               # منطق الموقع العام
  admin.js             # لوحة التحكم
  util.js              # مساعدات مشتركة
data/site-data.json    # كل محتوى الموقع (يُدار من اللوحة)
deploy/                # ملفات النشر (Nginx + سكربتات)
GO-LIVE.md             # دليل النشر المجاني خطوة بخطوة
DEPLOYMENT.md          # دليل مفصل
```

## 🌐 النشر
دليل كامل في [`GO-LIVE.md`](GO-LIVE.md) — دومين مجاني `mohamedramadan.rf.gt` + استضافة Oracle Always Free، بدون تكلفة.

## 📦 ملاحظات
- الفيديوهات الكبيرة مخزّنة في **Git LFS** (`.gitattributes`).
- `data/site-data.json` و`.env` مستثنيين من Git (بيانات وأسرار) — `npm run setup` بيولّدهم.
- `uploads/` مستثنى (ملفات المستخدمين).

## 📄 الترخيص
جميع الحقوق محفوظة — Mohamed Ramdan Visuals © 2026
