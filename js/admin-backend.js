/* =========================================================
   طبقة الاتصال بـ Supabase للوحة التحكم
   - المحتوى: صف واحد في جدول site_content (id = 'main')
   - الصور: bucket اسمه site-media
   - الدخول: Supabase Auth (إيميل + كلمة مرور)

   الحمايات اللي في الملف ده:
   1) قفل التعديل المتزامن: كل حفظ بيتبعت مع رقم الإصدار اللي اتقرأ،
      ولو حد تاني حفظ قبلك السيرفر بيرفض التعديل بدل ما يضيّعه.
   2) تحقق من شكل البيانات قبل ما تتبعت للسيرفر (نفس قيد الجدول).
   3) نسخ احتياطية تلقائية: السيرفر بيحتفظ بآخر ٥٠ نسخة، وتقدر ترجّع أي نسخة.
   4) رفع الملفات: تحقق من النوع والحجم قبل الرفع (٥ ميجا للصور، ٢٥ للفيديو).

   كل الدوال بترمي Error برسالة عربية جاهزة للعرض.
   ========================================================= */
(function (global) {
  const cfg = global.MR_SUPABASE || {};
  const TABLE = cfg.table || "site_content";
  const BUCKET = cfg.bucket || "site-media";
  const HISTORY_TABLE = "site_content_history";

  // الحدود دي مطابقة لحدود البكت نفسه في Supabase، فلو حد لفّ حول اللوحة
  // السيرفر هيرفض برضه
  const MAX_IMAGE_MB = 5;
  const MAX_VIDEO_MB = 25;
  const IMAGE_EXT = [".jpg", ".jpeg", ".png", ".webp", ".avif", ".gif"];
  const VIDEO_EXT = [".mp4", ".webm"];
  const IMAGE_MIME = ["image/jpeg", "image/png", "image/webp", "image/avif", "image/gif"];
  const VIDEO_MIME = ["video/mp4", "video/webm"];
  const MAX_DOC_BYTES = 2 * 1024 * 1024;
  const MAX_ALBUMS = 200;
  const PUBLIC_MARKER = `/storage/v1/object/public/${BUCKET}/`;

  if (!global.supabase || typeof global.supabase.createClient !== "function") {
    global.MRBackend = null;
    return;
  }

  const sb = global.supabase.createClient(cfg.url, cfg.key, {
    auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: false },
  });

  // رقم الإصدار اللي اتقرأ آخر مرة — أساس قفل التعديل المتزامن
  let loadedVersion = null;

  function authMessage(err) {
    const raw = String((err && (err.message || err.error_description)) || "").trim();
    const code = String((err && err.code) || "");
    if (/invalid login credentials/i.test(raw) || code === "invalid_credentials") {
      return "الإيميل أو كلمة المرور غير صحيحة";
    }
    if (/email not confirmed/i.test(raw)) return "الإيميل ده لسه مش متفعل";
    if (/signup.*disabled|signups not allowed/i.test(raw)) return "التسجيل مقفول — الدخول للحساب المصرّح له فقط";
    if (/rate limit|too many requests/i.test(raw) || code === "over_request_rate_limit") {
      return "محاولات كتير — استني شوية وحاول تاني";
    }
    if (/failed to fetch|networkerror|load failed/i.test(raw)) {
      return "تعذر الاتصال بالسيرفر — اتأكد من الإنترنت";
    }
    if (/password should be at least/i.test(raw)) return "كلمة المرور قصيرة جداً — لازم 6 حروف على الأقل";
    if (/same password/i.test(raw)) return "كلمة المرور الجديدة لازم تختلف عن القديمة";
    return raw || "حدث خطأ غير متوقع";
  }

  function friendlyWriteError(error) {
    const raw = String((error && error.message) || "");
    if (/row-level security|permission denied|new row violates/i.test(raw)) {
      return "مش مسموح بالحفظ — سجّل الدخول من جديد بحساب صاحب الموقع";
    }
    if (/site_content_valid/i.test(raw)) {
      return "البيانات مش متوافقة مع شكل الموقع — راجع الحقول الناقصة وحاول تاني";
    }
    return "فشل حفظ البيانات: " + raw;
  }

  // ---------- المحتوى ----------
  // الوثيقة لازم يكون فيها الإعدادات والأرشيف — غير كده بنعتبرها فاضية
  // عشان اللوحة تبدأ من المحتوى الحالي الموجود في المستودع بدل ما تفتح على لا شيء
  function looksComplete(doc) {
    return (
      !!doc &&
      typeof doc === "object" &&
      !Array.isArray(doc) &&
      !!doc.settings &&
      Array.isArray(doc.albums)
    );
  }

  async function getContent() {
    const { data, error } = await sb
      .from(TABLE)
      .select("data, version")
      .eq("id", "main")
      .maybeSingle();
    if (error) throw new Error("تعذر تحميل بيانات الموقع: " + error.message);
    loadedVersion = data && typeof data.version === "number" ? data.version : null;
    const doc = (data && data.data) || null;
    return looksComplete(doc) ? doc : null;
  }

  // فحص شكل البيانات قبل الإرسال — نفس شروط قيد site_content_valid في قاعدة البيانات
  function validateDoc(doc) {
    const problems = [];
    if (!doc || typeof doc !== "object" || Array.isArray(doc)) {
      return ["المحتوى مش في الشكل الصح"];
    }
    if (!doc.settings || typeof doc.settings !== "object" || Array.isArray(doc.settings)) {
      problems.push("إعدادات الموقع ناقصة");
    }
    if (!Array.isArray(doc.albums)) {
      problems.push("قائمة الأرشيف ناقصة");
    } else {
      if (doc.albums.length > MAX_ALBUMS) {
        problems.push(`عدد الأقسام أكبر من المسموح (${MAX_ALBUMS})`);
      }
      doc.albums.forEach((album, i) => {
        if (!album || typeof album !== "object") {
          problems.push(`القسم رقم ${i + 1} مش مكتمل`);
          return;
        }
        if (!String(album.cat || "").trim()) problems.push(`القسم رقم ${i + 1} من غير اسم`);
        if (!String(album.src || "").trim()) problems.push(`القسم رقم ${i + 1} من غير صورة غلاف`);
      });
    }

    // نص طويل جداً غالباً معناه لصق حاجة غلط — بنوقفه بدل ما يتبعت
    let longField = "";
    (function walk(node, path) {
      if (longField) return;
      if (typeof node === "string") {
        if (node.length > 20000) longField = path;
        return;
      }
      if (Array.isArray(node)) {
        node.forEach((item, i) => walk(item, `${path}[${i}]`));
        return;
      }
      if (node && typeof node === "object") {
        Object.keys(node).forEach((key) => walk(node[key], `${path}.${key}`));
      }
    })(doc, "data");
    if (longField) problems.push(`فيه نص أطول من المسموح في ${longField}`);

    let bytes = 0;
    try {
      bytes = new Blob([JSON.stringify(doc)]).size;
    } catch {
      bytes = JSON.stringify(doc).length;
    }
    if (bytes > MAX_DOC_BYTES) {
      problems.push("حجم المحتوى أكبر من ٢ ميجا — قلّل الصور أو النصوص");
    }
    return problems;
  }

  async function saveContent(doc) {
    const { data: sess } = await sb.auth.getSession();
    const user = sess && sess.session ? sess.session.user : null;
    if (!user) throw new Error("الجلسة انتهت — سجّل الدخول من جديد");

    const problems = validateDoc(doc);
    if (problems.length) {
      throw new Error("مش هينفع الحفظ: " + problems.slice(0, 3).join(" • "));
    }

    if (loadedVersion === null) {
      const { data: current } = await sb.from(TABLE).select("version").eq("id", "main").maybeSingle();
      loadedVersion = current && typeof current.version === "number" ? current.version : 0;
    }

    const nextVersion = loadedVersion + 1;
    const payload = {
      data: doc,
      version: nextVersion,
      updated_at: new Date().toISOString(),
      updated_by: user.id,
    };

    if (loadedVersion === 0) {
      // أول حفظ — الصف مش موجود
      const { error: insertError } = await sb.from(TABLE).insert({ id: "main", ...payload });
      if (insertError) throw new Error(friendlyWriteError(insertError));
      loadedVersion = nextVersion;
      return true;
    }

    // الحفظ مشروط بالإصدار اللي اتقرأ: لو حد تاني حفظ قبلك، مفيش صفوف بتتحدث
    const { data: rows, error } = await sb
      .from(TABLE)
      .update(payload)
      .eq("id", "main")
      .eq("version", loadedVersion)
      .select("version");

    if (error) throw new Error(friendlyWriteError(error));
    if (!rows || rows.length === 0) {
      throw new Error(
        "في نسخة أحدث من المحتوى محفوظة من تبويب أو جهاز تاني — اعمل تحديث للصفحة الأول عشان تعديلاتك ما تضيعش"
      );
    }
    loadedVersion = nextVersion;
    return true;
  }

  function getLoadedVersion() {
    return loadedVersion;
  }

  // ---------- النسخ الاحتياطية ----------
  async function listHistory(limit) {
    const max = Math.min(Math.max(Number(limit) || 20, 1), 50);
    const { data, error } = await sb
      .from(HISTORY_TABLE)
      .select("id, saved_at, version, saved_by, note")
      .eq("content_id", "main")
      .order("saved_at", { ascending: false })
      .limit(max);
    if (error) throw new Error("تعذر تحميل سجل النسخ: " + error.message);
    return data || [];
  }

  async function restoreVersion(historyId) {
    const id = Number(historyId);
    if (!id) throw new Error("نسخة غير معروفة");
    const { data, error } = await sb.rpc("restore_site_content", { p_history_id: id });
    if (error) {
      if (/not_allowed|permission/i.test(error.message)) {
        throw new Error("مش مسموح بالاسترجاع — سجّل الدخول من جديد");
      }
      if (/version_not_found/i.test(error.message)) {
        throw new Error("النسخة دي مش موجودة في السجل");
      }
      throw new Error("فشل الاسترجاع: " + error.message);
    }
    loadedVersion = null;
    return data;
  }

  // ---------- الوسائط ----------
  async function listFolder(prefix) {
    const { data, error } = await sb.storage
      .from(BUCKET)
      .list(prefix, { limit: 1000, sortBy: { column: "name", order: "asc" } });
    if (error) throw new Error("تعذر قراءة مكتبة الوسائط: " + error.message);
    const out = [];
    for (const item of data || []) {
      const path = prefix ? `${prefix}/${item.name}` : item.name;
      if (!item.id) {
        out.push(...(await listFolder(path)));
      } else {
        out.push(path);
      }
    }
    return out;
  }

  async function listMedia() {
    const paths = await listFolder("");
    const images = [];
    const videos = [];
    for (const p of paths) {
      const url = sb.storage.from(BUCKET).getPublicUrl(p).data.publicUrl;
      if (/\.(mp4|webm|mov)$/i.test(p)) videos.push(url);
      else if (/\.(jpe?g|png|webp|gif|avif)$/i.test(p)) images.push(url);
    }
    // ملفات المستودع الثابتة (images/ وvideos/) تفضل متاحة في الاختيار زي الأول
    try {
      const res = await fetch("data/media-manifest.json", { cache: "no-store" });
      if (res.ok) {
        const man = await res.json();
        (man.images || []).forEach((p) => images.push(p));
        (man.videos || []).forEach((p) => videos.push(p));
      }
    } catch {
      /* اختياري */
    }
    return { images, videos };
  }

  function extOf(name) {
    return (String(name || "").match(/\.[A-Za-z0-9]+$/) || [""])[0].toLowerCase();
  }

  function formatMb(bytes) {
    return (Number(bytes || 0) / 1048576).toFixed(1);
  }

  // فحص أول بايتات الملف: الامتداد لوحده مش دليل على نوع الملف
  async function sniffKind(file) {
    let head;
    try {
      head = new Uint8Array(await file.slice(0, 12).arrayBuffer());
    } catch {
      return null;
    }
    const b = Array.from(head);
    const ascii = (from, to) => String.fromCharCode.apply(null, b.slice(from, to));
    if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return "image";
    if (b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47) return "image";
    if (ascii(0, 4) === "GIF8") return "image";
    if (ascii(0, 4) === "RIFF" && ascii(8, 12) === "WEBP") return "image";
    if (ascii(4, 8) === "ftyp") {
      const brand = ascii(8, 12);
      if (brand.indexOf("avi") === 0) return "image"; // avif
      return "video";
    }
    if (b[0] === 0x1a && b[1] === 0x45 && b[2] === 0xdf && b[3] === 0xa3) return "video";
    return null;
  }

  // تصغير الصور قبل الرفع: أقصى ضلع 2000px وتحويل لـ WebP
  // (بيوفّر مساحة التخزين وبيسرّع الموقع — الفيديو زي ما هو)
  const MAX_IMAGE_EDGE = 2000;
  const SHRINK_OVER_BYTES = 600 * 1024;
  const WEBP_QUALITY = 0.82;

  async function shrinkImage(file) {
    try {
      if (typeof createImageBitmap !== "function") return null;
      const bitmap = await createImageBitmap(file);
      const longEdge = Math.max(bitmap.width, bitmap.height);
      if (longEdge <= MAX_IMAGE_EDGE && file.size <= SHRINK_OVER_BYTES) {
        bitmap.close && bitmap.close();
        return null; // صغيرة أصلاً
      }
      const scale = longEdge > MAX_IMAGE_EDGE ? MAX_IMAGE_EDGE / longEdge : 1;
      const width = Math.max(1, Math.round(bitmap.width * scale));
      const height = Math.max(1, Math.round(bitmap.height * scale));
      const canvas = document.createElement("canvas");
      canvas.width = width;
      canvas.height = height;
      const ctx2d = canvas.getContext("2d");
      ctx2d.drawImage(bitmap, 0, 0, width, height);
      bitmap.close && bitmap.close();
      const blob = await new Promise((resolve) => canvas.toBlob(resolve, "image/webp", WEBP_QUALITY));
      if (!blob || blob.size >= file.size) return null;
      const stem = String(file.name || "image").replace(/\.[^.]+$/, "").replace(/[^a-zA-Z0-9_-]/g, "_").slice(0, 48) || "image";
      return new File([blob], `${stem}.webp`, { type: "image/webp", lastModified: Date.now() });
    } catch {
      return null; // لو المتصفح مش قادر، نرفع الأصل
    }
  }

  async function upload(file, kind) {
    const isVideo = kind === "video";
    const limitMb = isVideo ? MAX_VIDEO_MB : MAX_IMAGE_MB;
    const allowedExt = isVideo ? VIDEO_EXT : IMAGE_EXT;
    const allowedMime = isVideo ? VIDEO_MIME : IMAGE_MIME;
    const label = isVideo ? "الفيديو" : "الصورة";

    if (!file || !file.size) throw new Error("الملف فاضي — اختار ملف تاني");

    const ext = extOf(file.name);
    if (!allowedExt.includes(ext)) {
      throw new Error(
        `صيغة ${label} غير مدعومة (${ext || "بدون امتداد"}) — المسموح: ${allowedExt.join(" / ")}`
      );
    }
    const mime = String(file.type || "").toLowerCase();
    if (mime && !allowedMime.includes(mime)) {
      throw new Error(`نوع الملف (${mime}) مش مدعوم — المسموح: ${allowedMime.join(" / ")}`);
    }
    if (file.size > limitMb * 1048576) {
      throw new Error(
        `حجم الملف ${formatMb(file.size)} ميجا — الحد الأقصى ${limitMb} ميجا لل${label === "الفيديو" ? "فيديو" : "صورة"}. اضغط الملف وارفع تاني.`
      );
    }
    // الامتداد والنوع اللي المتصفح بيقولهم مش دليل — بنقرأ أول بايتات الملف نفسها
    const sniffed = await sniffKind(file);
    if (!sniffed) {
      throw new Error("محتوى الملف مش متعرّف عليه — اتأكد إنه صورة أو فيديو سليم وارفع تاني");
    }
    if (sniffed !== kind) {
      throw new Error("محتوى الملف مش مطابق لصيغته — ارفع ملف سليم");
    }

    // الصور بتتصغّر وتتحوّل WebP قبل الرفع — الفيديو بيترفع زي ما هو
    let payload = file;
    let outExt = ext;
    let outMime = file.type || (isVideo ? "video/mp4" : "image/jpeg");
    if (!isVideo) {
      const shrunk = await shrinkImage(file);
      if (shrunk) {
        payload = shrunk;
        outExt = ".webp";
        outMime = "image/webp";
      }
    }

    const stem =
      String(payload.name || file.name)
        .replace(/\.[^.]+$/, "")
        .replace(/[^a-zA-Z0-9_-]/g, "_")
        .slice(0, 48) || "media";
    const name = `${Date.now()}_${Math.random().toString(16).slice(2, 8)}_${stem}${outExt}`;
    const path = (isVideo ? "videos/" : "images/") + name;

    const { error } = await sb.storage.from(BUCKET).upload(path, payload, {
      cacheControl: "31536000",
      upsert: false,
      contentType: outMime,
    });
    if (error) {
      if (/row-level security|policy/i.test(error.message)) {
        throw new Error("مش مسموح بالرفع — سجّل الدخول من جديد بحساب صاحب الموقع");
      }
      if (/maximum allowed size|too large|413|exceeded the maximum/i.test(error.message)) {
        throw new Error(`الملف أكبر من الحد المسموح على السيرفر (${limitMb} ميجا)`);
      }
      if (/mime|content type/i.test(error.message)) {
        throw new Error("نوع الملف مرفوض من السيرفر — ارفع صورة أو فيديو بصيغة مدعومة");
      }
      throw new Error("فشل رفع الملف: " + error.message);
    }
    return sb.storage.from(BUCKET).getPublicUrl(path).data.publicUrl;
  }

  async function removeMedia(pathOrUrl) {
    const raw = String(pathOrUrl || "");
    const idx = raw.indexOf(PUBLIC_MARKER);
    if (idx === -1) throw new Error("يُسمح فقط بحذف الملفات المرفوعة على السيرفر");
    const path = decodeURIComponent(raw.slice(idx + PUBLIC_MARKER.length).split("?")[0]);
    const { error } = await sb.storage.from(BUCKET).remove([path]);
    if (error) throw new Error("فشل حذف الملف: " + error.message);
  }

  // ---------- الدخول ----------
  async function signIn(email, password) {
    const { error } = await sb.auth.signInWithPassword({
      email: String(email || "").trim(),
      password: String(password || ""),
    });
    if (error) throw new Error(authMessage(error));
  }

  async function signOut() {
    try {
      await sb.auth.signOut();
    } catch {
      /* تجاهل */
    }
    loadedVersion = null;
  }

  // ---------- استعادة كلمة المرور ----------
  // لينك الاستعادة لازم يرجّع على صفحة اللوحة نفسها (الرابط لازم يكون مسموح في Supabase)
  function adminPageUrl() {
    const loc = global.location || {};
    return String(loc.origin || "") + String(loc.pathname || "");
  }

  async function requestPasswordReset(email) {
    const clean = String(email || "").trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(clean)) {
      throw new Error("اكتب إيميل صحيح الأول");
    }
    const { error } = await sb.auth.resetPasswordForEmail(clean, {
      redirectTo: adminPageUrl(),
    });
    if (error) throw new Error(authMessage(error));
  }

  // بتقرأ لينك الاستعادة اللي رجع من الإيميل (#access_token=...&type=recovery)
  // وبترجّع true لو اللينك سليم والجلسة اتفتحت
  async function consumeRecoveryLink() {
    const hash = String((global.location && global.location.hash) || "").replace(/^#/, "");
    if (!hash) return false;
    const params = new URLSearchParams(hash);
    const type = params.get("type");
    if (!type) return false;
    if (params.get("error") || params.get("error_code")) {
      throw new Error("لينك الاستعادة انتهت صلاحيته — اطلب لينك جديد من «نسيت كلمة المرور؟»");
    }
    if (type !== "recovery") return false;
    const accessToken = params.get("access_token");
    const refreshToken = params.get("refresh_token");
    if (!accessToken || !refreshToken) return false;
    const { error } = await sb.auth.setSession({
      access_token: accessToken,
      refresh_token: refreshToken,
    });
    if (error) throw new Error(authMessage(error));
    try {
      global.history.replaceState(null, "", global.location.pathname);
    } catch {
      /* تجاهل */
    }
    return true;
  }

  async function updatePassword(newPassword) {
    const next = String(newPassword || "");
    if (next.length < 6) throw new Error("كلمة المرور الجديدة لازم 6 حروف على الأقل");
    const session = await getSession();
    if (!session) throw new Error("اللينك انتهت صلاحيته — اطلب لينك جديد من «نسيت كلمة المرور؟»");
    const { error } = await sb.auth.updateUser({ password: next });
    if (error) throw new Error(authMessage(error));
  }

  async function getSession() {
    const { data } = await sb.auth.getSession();
    return (data && data.session) || null;
  }

  async function changePassword(currentPassword, newPassword) {
    const next = String(newPassword || "");
    if (next.length < 6) throw new Error("كلمة المرور الجديدة لازم 6 حروف على الأقل");
    const session = await getSession();
    if (!session) throw new Error("سجّل الدخول من جديد الأول");
    const email = session.user && session.user.email;
    const { error: verifyError } = await sb.auth.signInWithPassword({
      email,
      password: String(currentPassword || ""),
    });
    if (verifyError) throw new Error("كلمة المرور الحالية غير صحيحة");
    const { error } = await sb.auth.updateUser({ password: next });
    if (error) throw new Error(authMessage(error));
    await signOut();
  }

  // ---------- التحقق من لينك إنستجرام ----------
  // من غير سيرفر مش ممكن نفتح الرابط ونتأكد إنه ظاهر للعامة، فبنتحقق من الشكل
  // وبنجيب صورة الغلاف لو المستخدم حطها بنفسه. الرسالة بتقول ده بصراحة.
  function checkInstagram(url) {
    const parse = global.MRUtil && global.MRUtil.parseInstagramUrl;
    const p = parse ? parse(url) : { ok: false };
    if (!p.ok) {
      return { ok: false, message: (p && p.error) || "لينك إنستجرام غير صالح" };
    }
    return {
      ok: true,
      code: p.code,
      thumbnailUrl: "",
      message: "اللينك صحيح ✓ — اتأكد بس إن الريل ظاهر للعامة (الحساب مش خاص).",
    };
  }


  // =========================================================
  // التحقق بخطوتين (TOTP) — Supabase Auth MFA
  // =========================================================
  async function mfaAssurance() {
    const { data, error } = await sb.auth.mfa.getAuthenticatorAssuranceLevel();
    if (error) throw new Error(error.message || "تعذر قراءة حالة التحقق بخطوتين");
    return data;
  }

  async function mfaFactors() {
    const { data, error } = await sb.auth.mfa.listFactors();
    if (error) throw new Error(error.message || "تعذر قراءة عوامل التحقق");
    const all = (data && data.all) || [];
    return all.filter((f) => f.status === "verified");
  }

  async function mfaEnroll() {
    const { data, error } = await sb.auth.mfa.enroll({
      factorType: "totp",
      friendlyName: "Authenticator " + new Date().toISOString().slice(0, 10),
    });
    if (error) throw new Error(error.message || "تعذر بدء تفعيل التحقق بخطوتين");
    return data; // { id, totp: { qr_code, secret, uri } }
  }

  async function mfaVerify(factorId, code) {
    const clean = String(code || "").replace(/\D/g, "");
    if (clean.length !== 6) throw new Error("الكود لازم يكون 6 أرقام");
    const { data, error } = await sb.auth.mfa.challengeAndVerify({ factorId, code: clean });
    if (error) throw new Error(error.message || "الكود غلط — جرّب الكود الجديد من التطبيق");
    return data;
  }

  async function mfaUnenroll(factorId) {
    const { error } = await sb.auth.mfa.unenroll({ factorId });
    if (error) throw new Error(error.message || "تعذر إلغاء التحقق بخطوتين");
  }

  // يرجّع أول عامل متحقَّق منه (أو null)
  async function mfaActiveFactor() {
    const factors = await mfaFactors();
    return factors.length ? factors[0] : null;
  }

  global.MRBackend = {
    getContent,
    saveContent,
    getLoadedVersion,
    validateDoc,
    listHistory,
    restoreVersion,
    listMedia,
    upload,
    removeMedia,
    signIn,
    signOut,
    getSession,
    mfaAssurance,
    mfaFactors,
    mfaActiveFactor,
    mfaEnroll,
    mfaVerify,
    mfaUnenroll,
    requestPasswordReset,
    consumeRecoveryLink,
    updatePassword,
    changePassword,
    checkInstagram,
    limits: { MAX_IMAGE_MB, MAX_VIDEO_MB },
  };
})(window);
