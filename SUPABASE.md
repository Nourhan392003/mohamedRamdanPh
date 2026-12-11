# إعداد Supabase (mohamedRamdanPh)

الموقع بقى بيقرا محتواه من Supabase، واللوحة بتحفظ فيه. مفيش سيرفر Node محتاج تشغيل.

## المشروع

- المشروع: `mohamed-ramdan` — ref `aocscpfdbnzwynlfcvzn`
- المنطقة: West EU (Ireland) `eu-west-1`
- رابط المشروع: https://aocscpfdbnzwynlfcvzn.supabase.co
- الخطة: Free

## فين المحتوى

- جدول `public.site_content` — صف واحد بس `id = 'main'`، وكل محتوى الموقع (النصوص، الألبومات، الريلز، الباقات…) جوه عمود `data` من نوع `jsonb`.
- الصور المرفوعة بتتخزن في bucket اسمه `site-media` (قراءة عامة). الرابط العام بيبقى بالشكل:
  `https://aocscpfdbnzwynlfcvzn.supabase.co/storage/v1/object/public/site-media/...`
- لو الصف فاضي أو الاتصال فشل، الموقع بيرجع يعرض `data/site-data.json` الموجود في المستودع.

## الصلاحيات (RLS)

- القراءة (SELECT): مفتوحة لأي حد — دي اللي الموقع العام بيستخدمها.
- الكتابة (INSERT/UPDATE): للمستخدم المسجّل دخول بس.
- الحذف: مفيش policy، يعني مفيش حذف من الـ API.

## المفاتيح

- **publishable key** (زي anon القديم) — مكتوب في `js/supabase-config.js` ومسموح يبقى في الكود العام.
- **secret / service_role key** — ممنوع يطلع من لوحة Supabase ولا يتحط في أي ملف في المستودع. اللي بيمسكه يقدر يتخطى كل الحمايات.

## الدخول للوحة

- اللوحة على `/admin.html` وبتسجّل دخول بإيميل + كلمة مرور من Supabase Auth (مش كلمة مرور محلية).
- المستخدم الحالي: `nourhanashraf8183+ramdan@gmail.com` — كلمة المرور تتغيّر من تاب «الوسائط والنسخ والأمان» جوه اللوحة.
- مستخدمين جداد يتضافوا من لوحة Supabase: Authentication → Users → Add user.

## حدود لازم تعرفها

- أقصى حجم للملف الواحد على الخطة المجانية 50 ميجا.
- المساحة المجانية 1 جيجا.
- مشروع Free بيتوقف (pause) لو عدّى أسبوع من غير أي نشاط. أي زيارة للموقع بتعمله نشاط، ولو وقف بيتفعّل من لوحة Supabase.
