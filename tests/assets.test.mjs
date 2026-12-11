// اختبارات أصول الموقع: نسخ الصور، المانيفست، وعدم وجود ملفات ناقصة
import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const read = (p) => readFileSync(resolve(ROOT, p), "utf8");

function loadVariants() {
  const src = read("js/image-variants.js");
  const win = {};
  new Function("window", src)(win);
  return win.MR_IMAGE_VARIANTS || {};
}

test("كل نسخة صورة في المانيفست موجودة على القرص", () => {
  const variants = loadVariants();
  const missing = [];
  for (const [src, list] of Object.entries(variants)) {
    assert.ok(existsSync(resolve(ROOT, src)), `الصورة الأصلية مش موجودة: ${src}`);
    for (const [, path] of list) {
      if (!existsSync(resolve(ROOT, path))) missing.push(path);
    }
  }
  assert.deepEqual(missing, []);
});

test("مانيفست الصور متسق مع ملفات النسخ", () => {
  const manifest = JSON.parse(read("data/image-manifest.json"));
  assert.ok(Object.keys(manifest.images).length > 0);
  for (const [src, entry] of Object.entries(manifest.images)) {
    assert.ok(entry.w > 0 && entry.h > 0, `أبعاد غلط لـ ${src}`);
    for (const variant of entry.variants) {
      assert.ok(variant.path.startsWith("images/opt/"), `مسار غير متوقع: ${variant.path}`);
      assert.ok(existsSync(resolve(ROOT, variant.path)), `نسخة ناقصة: ${variant.path}`);
    }
  }
});

test("كل صورة في محتوى الموقع لها نسخ مصغّرة", () => {
  const variants = loadVariants();
  const doc = JSON.parse(read("data/site-data.json"));
  const text = JSON.stringify(doc);
  const paths = [...text.matchAll(/"(images\/[^"]+)"/g)].map((m) => m[1]);
  const unique = [...new Set(paths)];
  assert.ok(unique.length > 50, "عدد صور المحتوى أقل من المتوقع");
  const withoutVariants = unique.filter((p) => !variants[p]);
  assert.deepEqual(withoutVariants, []);
});

test("index.html بيستخدم نسخ الصور المصغّرة", () => {
  const html = read("index.html");
  const imgs = (html.match(/<img[^>]*>/g) || []).filter((tag) => /src="images\//.test(tag));
  assert.ok(imgs.length >= 8, "عدد الصور الثابتة أقل من المتوقع");
  for (const tag of imgs) {
    assert.match(tag, /srcset="images\/opt\//, `صورة بدون srcset: ${tag.slice(0, 80)}`);
  }
});

test("الصفحات بتحمّل الوحدات الجديدة بس", () => {
  const index = read("index.html");
  const admin = read("admin.html");
  assert.match(index, /type="module" src="js\/app\/main\.js/);
  assert.doesNotMatch(index, /src="js\/app\.js/);
  assert.match(admin, /type="module" src="js\/admin\/main\.js/);
  assert.doesNotMatch(admin, /src="js\/admin\.js/);
});

test("رؤوس الأمان على Cloudflare موجودة", () => {
  const headers = read("_headers");
  assert.match(headers, /Strict-Transport-Security: max-age=\d+/);
  assert.match(headers, /Content-Security-Policy: default-src 'self'/);
  assert.match(headers, /X-Frame-Options: DENY/);
  assert.match(headers, /frame-ancestors 'none'/);
});

test("صفحة 404 موجودة وبتشير للرئيسية", () => {
  const html = read("404.html");
  assert.match(html, /<title>[^<]*404|مش موجودة/);
  assert.match(html, /href="\/"/);
  assert.match(html, /noindex/);
});
