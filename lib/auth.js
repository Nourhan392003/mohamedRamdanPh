const fs = require("fs");
const crypto = require("crypto");
const {
  AUTH_FILE,
  SESSION_COOKIE_NAME,
  SESSION_TTL_MS,
  MIN_PASSWORD_LENGTH,
  LOGIN_RATE,
} = require("./config");
const { parseCookies } = require("./http-utils");

function hashPassword(password, salt) {
  return crypto.scryptSync(password, salt, 64).toString("hex");
}

function safeEqualHex(a, b) {
  const ba = Buffer.from(a || "", "hex");
  const bb = Buffer.from(b || "", "hex");
  return ba.length === bb.length && crypto.timingSafeEqual(ba, bb);
}

function loadOrInitAuth() {
  if (fs.existsSync(AUTH_FILE)) {
    try {
      return JSON.parse(fs.readFileSync(AUTH_FILE, "utf8"));
    } catch {
      console.warn("[auth] data/auth.json تالف — سيتم إعادة تهيئة كلمة المرور.");
    }
  }
  const isProd = process.env.NODE_ENV === "production";
  const envPassword = process.env.ADMIN_PASSWORD;
  if (isProd && !envPassword) {
    throw new Error(
      "ADMIN_PASSWORD غير مضبوط. في وضع الإنتاج يجب تحديد كلمة مرور قوية عبر متغيّر البيئة قبل تشغيل السيرفر."
    );
  }
  if (!envPassword) {
    console.warn("[auth] تحذير: كلمة المرور الافتراضية مستخدمة (وضع تطوير فقط). ضبطي ADMIN_PASSWORD قبل النشر.");
  }
  const salt = crypto.randomBytes(16).toString("hex");
  const auth = {
    secret: process.env.SESSION_SECRET || crypto.randomBytes(32).toString("hex"),
    salt,
    passwordHash: hashPassword(envPassword || "ramdan2026", salt),
    updatedAt: new Date().toISOString(),
  };
  fs.writeFileSync(AUTH_FILE, JSON.stringify(auth, null, 2), { encoding: "utf8", mode: 0o600 });
  try {
    fs.chmodSync(AUTH_FILE, 0o600);
  } catch {
    /* غير مدعوم على بعض الأنظمة */
  }
  return auth;
}

function createAuthService() {
  let authState = loadOrInitAuth();
  const loginAttempts = new Map();

  // تنظيف دوري للمدخلات المنتهية — كل دقيقتين (يمنع تراكم الذاكرة ويسمح بإعادة المحاولة تلقائياً)
  const cleanupTimer = setInterval(() => {
    const now = Date.now();
    for (const [ip, entry] of loginAttempts) {
      if (now > entry.resetAt) loginAttempts.delete(ip);
    }
  }, 2 * 60 * 1000);
  cleanupTimer.unref();

  function checkRateLimit(ip) {
    const now = Date.now();
    const entry = loginAttempts.get(ip);
    if (!entry || now > entry.resetAt) {
      if (entry) loginAttempts.delete(ip);
      return true;
    }
    return entry.count < LOGIN_RATE.max;
  }
  function recordFailedLogin(ip) {
    const now = Date.now();
    const entry = loginAttempts.get(ip);
    if (!entry || now > entry.resetAt) {
      loginAttempts.set(ip, { count: 1, resetAt: now + LOGIN_RATE.windowMs });
    } else {
      entry.count += 1;
    }
  }
  function clearLoginAttempts(ip) {
    loginAttempts.delete(ip);
  }

  function signToken(payloadObj) {
    const payload = Buffer.from(JSON.stringify(payloadObj)).toString("base64url");
    const sig = crypto.createHmac("sha256", authState.secret).update(payload).digest("base64url");
    return `${payload}.${sig}`;
  }
  function verifyToken(token) {
    if (!token || typeof token !== "string") return null;
    const parts = token.split(".");
    if (parts.length !== 2) return null;
    const [payload, sig] = parts;
    const expected = crypto.createHmac("sha256", authState.secret).update(payload).digest("base64url");
    const a = Buffer.from(sig);
    const b = Buffer.from(expected);
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
    try {
      const data = JSON.parse(Buffer.from(payload, "base64url").toString("utf8"));
      if (!data.exp || Date.now() > data.exp) return null;
      return data;
    } catch {
      return null;
    }
  }

  function isAuthenticated(req) {
    const cookies = parseCookies(req);
    return Boolean(verifyToken(cookies[SESSION_COOKIE_NAME]));
  }

  // يقارن كلمة المرور بنفس التوقيت الثابت، ويرجّع true/false
  function checkPassword(password) {
    const candidate = hashPassword(password, authState.salt);
    return safeEqualHex(candidate, authState.passwordHash);
  }

  function issueToken() {
    return signToken({ role: "admin", exp: Date.now() + SESSION_TTL_MS });
  }

  // يغيّر كلمة المرور + يجدّد السرّ (يبطل كل التوكنات القديمة)
  function changePassword(newPassword) {
    const newSalt = crypto.randomBytes(16).toString("hex");
    authState = {
      ...authState,
      secret: crypto.randomBytes(32).toString("hex"),
      salt: newSalt,
      passwordHash: hashPassword(newPassword, newSalt),
      updatedAt: new Date().toISOString(),
    };
    fs.writeFileSync(AUTH_FILE, JSON.stringify(authState, null, 2), { encoding: "utf8", mode: 0o600 });
  }

  return {
    checkRateLimit,
    recordFailedLogin,
    clearLoginAttempts,
    isAuthenticated,
    checkPassword,
    issueToken,
    changePassword,
    MIN_PASSWORD_LENGTH,
  };
}

function isSecureRequest(req) {
  if (process.env.NODE_ENV === "production") return true;
  if (req.socket && req.socket.encrypted) return true;
  const proto = req.headers["x-forwarded-proto"];
  return typeof proto === "string" && proto.split(",")[0].trim() === "https";
}

module.exports = { createAuthService, isSecureRequest };
