const crypto = require("crypto");
const {
  SESSION_COOKIE_NAME,
  SESSION_MAX_AGE_S,
  BODY_LIMIT,
  MIN_PASSWORD_LENGTH,
} = require("../config");
const { sendJson, readJsonBody } = require("../http-utils");
const { isSecureRequest } = require("../auth");
const { readSiteData, writeSiteDataWithBackup, validateSiteData } = require("../site-data");
const { listMediaLibrary, deleteUploadedFile } = require("../media");

// بناء مُعالجات الـ API مع حقن خدمة المصادقة
function buildApiRoutes(auth) {
  function sessionCookie(token, req) {
    const secure = isSecureRequest(req) ? "; Secure" : "";
    return `${SESSION_COOKIE_NAME}=${encodeURIComponent(token)}; HttpOnly; SameSite=Lax; Path=/${secure}; Max-Age=${SESSION_MAX_AGE_S}`;
  }
  function clearCookie() {
    return `${SESSION_COOKIE_NAME}=; HttpOnly; SameSite=Lax; Path=/; Max-Age=0`;
  }

  return {
    // GET /api/health
    health(req, res) {
      return sendJson(res, 200, { ok: true, status: "healthy" });
    },

    // GET /api/auth/status
    authStatus(req, res) {
      return sendJson(res, 200, { ok: true, authenticated: auth.isAuthenticated(req) });
    },

    // POST /api/login
    async login(req, res, ctx) {
      if (!auth.checkRateLimit(ctx.clientIp)) {
        return sendJson(res, 429, { ok: false, error: "تم تجاوز عدد المحاولات، حاول بعد قليل" });
      }
      try {
        const body = await readJsonBody(req, BODY_LIMIT.login);
        if (auth.checkPassword(String(body.password || ""))) {
          auth.clearLoginAttempts(ctx.clientIp);
          return sendJson(res, 200, { ok: true }, { "Set-Cookie": sessionCookie(auth.issueToken(), req) });
        }
        auth.recordFailedLogin(ctx.clientIp);
        return sendJson(res, 401, { ok: false, error: "كلمة المرور غير صحيحة" });
      } catch {
        return sendJson(res, 400, { ok: false, error: "بيانات غير صالحة" });
      }
    },

    // POST /api/logout
    logout(req, res) {
      return sendJson(res, 200, { ok: true }, { "Set-Cookie": clearCookie() });
    },

    // POST /api/change-password
    async changePassword(req, res) {
      if (!auth.isAuthenticated(req)) return sendJson(res, 401, { ok: false, error: "غير مصرح" });
      try {
        const body = await readJsonBody(req, BODY_LIMIT.changePassword);
        const cur = String(body.currentPassword || "");
        const next = String(body.newPassword || "");
        if (next.length < MIN_PASSWORD_LENGTH) {
          return sendJson(res, 400, { ok: false, error: `كلمة المرور الجديدة يجب أن تكون ${MIN_PASSWORD_LENGTH} أحرف على الأقل` });
        }
        if (!auth.checkPassword(cur)) {
          return sendJson(res, 401, { ok: false, error: "كلمة المرور الحالية غير صحيحة" });
        }
        auth.changePassword(next);
        return sendJson(res, 200, { ok: true }, { "Set-Cookie": clearCookie() });
      } catch {
        return sendJson(res, 400, { ok: false, error: "تعذر تحديث كلمة المرور" });
      }
    },

    // GET /api/site-data (عام — محتوى الموقع)
    getSiteData(req, res) {
      try {
        return sendJson(res, 200, readSiteData());
      } catch {
        return sendJson(res, 500, { ok: false, error: "تعذر قراءة بيانات الموقع" });
      }
    },

    // PUT /api/site-data (محمي)
    async putSiteData(req, res) {
      if (!auth.isAuthenticated(req)) return sendJson(res, 401, { ok: false, error: "يرجى تسجيل الدخول أولاً" });
      try {
        const body = await readJsonBody(req, BODY_LIMIT.siteData);
        const v = validateSiteData(body);
        if (!v.ok) return sendJson(res, 400, { ok: false, error: v.error });
        writeSiteDataWithBackup(body);
        return sendJson(res, 200, { ok: true, savedAt: new Date().toISOString() });
      } catch (err) {
        if (err && err.message === "BODY_TOO_LARGE") {
          return sendJson(res, 413, { ok: false, error: "حجم البيانات أكبر من المسموح" });
        }
        if (err && err.message === "INVALID_JSON") {
          return sendJson(res, 400, { ok: false, error: "بيانات غير صالحة" });
        }
        console.error("[site-data] فشل الحفظ:", err);
        return sendJson(res, 500, { ok: false, error: "فشل حفظ البيانات" });
      }
    },

    // GET /api/media-library (محمي)
    mediaLibrary(req, res) {
      if (!auth.isAuthenticated(req)) return sendJson(res, 401, { ok: false, error: "غير مصرح" });
      const { images, videos } = listMediaLibrary();
      return sendJson(res, 200, { ok: true, images, videos });
    },

    // DELETE /api/upload (محمي)
    async deleteUpload(req, res) {
      if (!auth.isAuthenticated(req)) return sendJson(res, 401, { ok: false, error: "غير مصرح" });
      try {
        const body = await readJsonBody(req, BODY_LIMIT.deleteUpload);
        const result = deleteUploadedFile(body.path);
        if (!result.ok) return sendJson(res, result.status || 400, { ok: false, error: result.error });
        return sendJson(res, 200, { ok: true });
      } catch {
        return sendJson(res, 400, { ok: false, error: "فشل حذف الملف" });
      }
    },
  };
}

// تعريف جدول المسارات: [method, path, handlerKey, needsBodyStream?]
const ROUTE_TABLE = [
  ["GET", "/api/health", "health"],
  ["GET", "/api/auth/status", "authStatus"],
  ["POST", "/api/login", "login"],
  ["POST", "/api/logout", "logout"],
  ["POST", "/api/change-password", "changePassword"],
  ["GET", "/api/site-data", "getSiteData"],
  ["PUT", "/api/site-data", "putSiteData"],
  ["GET", "/api/media-library", "mediaLibrary"],
  ["DELETE", "/api/upload", "deleteUpload"],
];

module.exports = { buildApiRoutes, ROUTE_TABLE };
