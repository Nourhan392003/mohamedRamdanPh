const fs = require("fs");
const path = require("path");
const { ROOT, MIME_TYPES, BLOCKED_EXACT, BLOCKED_PREFIXES, CSP } = require("./config");

function serveStatic(req, res, urlPath) {
  let cleanPath = urlPath === "/" ? "index.html" : urlPath.replace(/^\/+/, "");
  if (cleanPath === "admin" || cleanPath === "admin/") cleanPath = "admin.html";
  if (cleanPath.includes("\0")) {
    res.writeHead(400);
    return res.end("Bad Request");
  }

  const normalized = path.posix.normalize(cleanPath).replace(/^\/+/, "");
  if (
    normalized.startsWith("..") ||
    BLOCKED_EXACT.has(normalized) ||
    BLOCKED_PREFIXES.some((p) => normalized === p || normalized.startsWith(`${p}/`))
  ) {
    res.writeHead(403);
    return res.end("Forbidden");
  }

  const absPath = path.resolve(ROOT, normalized);
  if (!absPath.startsWith(ROOT + path.sep)) {
    res.writeHead(403);
    return res.end("Forbidden");
  }

  fs.stat(absPath, (err, stat) => {
    if (err || !stat.isFile()) {
      res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
      return res.end("Not Found");
    }

    const ext = path.extname(absPath).toLowerCase();
    const contentType = MIME_TYPES[ext] || "application/octet-stream";
    const isDynamic =
      ext === ".html" || ext === ".js" || ext === ".css" || normalized === "data/site-data.json" || normalized.startsWith("data/");
    const baseHeaders = {
      "Content-Type": contentType,
      "X-Content-Type-Options": "nosniff",
      "X-Frame-Options": "SAMEORIGIN",
      "Referrer-Policy": "strict-origin-when-cross-origin",
      "Content-Security-Policy": CSP,
      "Accept-Ranges": "bytes",
      "Cache-Control": isDynamic ? "no-cache, no-store, must-revalidate" : "public, max-age=86400",
      ...(isDynamic && { Pragma: "no-cache", Expires: "0" }),
    };

    const range = req.headers.range;
    if (range) {
      const m = /^bytes=(\d*)-(\d*)$/.exec(range);
      if (!m) {
        res.writeHead(416, { "Content-Range": `bytes */${stat.size}` });
        return res.end();
      }
      let start = m[1] ? parseInt(m[1], 10) : 0;
      let end = m[2] ? parseInt(m[2], 10) : stat.size - 1;
      if (!m[1] && m[2]) {
        start = Math.max(0, stat.size - parseInt(m[2], 10));
        end = stat.size - 1;
      }
      if (start >= stat.size || end >= stat.size || start > end) {
        res.writeHead(416, { "Content-Range": `bytes */${stat.size}` });
        return res.end();
      }
      res.writeHead(206, {
        ...baseHeaders,
        "Content-Range": `bytes ${start}-${end}/${stat.size}`,
        "Content-Length": end - start + 1,
      });
      if (req.method === "HEAD") return res.end();
      return fs.createReadStream(absPath, { start, end }).pipe(res);
    }

    res.writeHead(200, { ...baseHeaders, "Content-Length": stat.size });
    if (req.method === "HEAD") return res.end();
    fs.createReadStream(absPath).pipe(res);
  });
}

module.exports = { serveStatic };
