// =========================================================
//  Mohamed Ramdan Visuals — نقطة الدخول (composition root)
//  التفاصيل موزّعة على lib/: config, auth, site-data, media,
//  static, routes. هذا الملف يربطها ويشغّل السيرفر فقط.
// =========================================================
const http = require("http");
const { PORT, HOST } = require("./lib/config");
const { createAuthService } = require("./lib/auth");
const { serveStatic } = require("./lib/static");
const { sendJson } = require("./lib/http-utils");
const { handleUpload } = require("./lib/media");
const { buildApiRoutes, ROUTE_TABLE } = require("./lib/routes");

const auth = createAuthService();
const api = buildApiRoutes(auth);

// فهرس سريع: "METHOD /path" -> handlerKey
const routeMap = new Map(ROUTE_TABLE.map(([m, p, key]) => [`${m} ${p}`, key]));

const server = http.createServer(async (req, res) => {
  let pathname;
  try {
    const url = new URL(req.url, `http://${req.headers.host || "localhost"}`);
    pathname = decodeURIComponent(url.pathname);
  } catch {
    res.writeHead(400, { "Content-Type": "text/plain; charset=utf-8" });
    return res.end("Bad Request");
  }

  // رفع الملفات يحتاج الميثود + المصادقة داخل المعالج (body stream)
  if (pathname === "/api/upload" && req.method === "POST") {
    if (!auth.isAuthenticated(req)) {
      return sendJson(res, 401, { ok: false, error: "يرجى تسجيل الدخول أولاً" });
    }
    return handleUpload(req, res);
  }

  // مسارات الـ API عبر الجدول
  const key = routeMap.get(`${req.method} ${pathname}`);
  if (key) {
    const clientIp = req.socket.remoteAddress || "unknown";
    return api[key](req, res, { clientIp });
  }

  // الافتراضي: ملفات ثابتة (GET/HEAD فقط)
  if (req.method !== "GET" && req.method !== "HEAD") {
    res.writeHead(405);
    return res.end("Method Not Allowed");
  }
  serveStatic(req, res, pathname);
});

server.listen(PORT, HOST, () => {
  console.log(`Mohamed Ramdan Visuals server listening on http://localhost:${PORT}`);
});
