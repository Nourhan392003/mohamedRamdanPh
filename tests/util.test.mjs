// اختبارات دوال المساعدة في js/util.js
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");

function loadUtil(variants) {
  const src = readFileSync(resolve(ROOT, "js/util.js"), "utf8");
  const win = { MR_IMAGE_VARIANTS: variants || {} };
  new Function("window", src)(win);
  return win.MRUtil;
}

const util = loadUtil({
  "images/ig/a.jpg": [
    [480, "images/opt/a-480.webp"],
    [960, "images/opt/a-960.webp"],
  ],
});

test("esc بيهرّب وسوم HTML", () => {
  assert.equal(util.esc('<script>"x"</script>'), "&lt;script&gt;&quot;x&quot;&lt;/script&gt;");
  assert.equal(util.esc(null), "");
  assert.equal(util.esc(0), "0");
});

test("isSafeHref بيرفض البروتوكولات الخطرة", () => {
  assert.equal(util.isSafeHref("javascript:alert(1)"), false);
  assert.equal(util.isSafeHref("  JaVaScRiPt:alert(1)"), false);
  assert.equal(util.isSafeHref("data:text/html,x"), false);
  assert.equal(util.isSafeHref("images/ig/a.jpg"), true);
  assert.equal(util.isSafeHref("https://instagram.com/reel/x/"), true);
  assert.equal(util.isSafeHref(""), true);
});

test("parseInstagramUrl بيقرأ الريل والبوست", () => {
  assert.deepEqual(util.parseInstagramUrl("https://www.instagram.com/reel/DgDcSJhOm26/"), {
    ok: true,
    code: "DgDcSJhOm26",
    kind: "reel",
    url: "https://www.instagram.com/reel/DgDcSJhOm26/",
  });
  const post = util.parseInstagramUrl("instagram.com/p/AbC123/");
  assert.equal(post.ok, true);
  assert.equal(post.kind, "p");
  assert.equal(util.parseInstagramUrl("https://www.instagram.com/share/xyz/").ok, false);
  assert.equal(util.parseInstagramUrl("https://example.com/reel/abc/").ok, false);
  assert.equal(util.parseInstagramUrl("https://www.instagram.com/").ok, false);
  assert.equal(util.parseInstagramUrl("").ok, false);
});

test("srcsetFor بيبني srcset من المانيفست", () => {
  assert.equal(util.srcsetFor("images/ig/a.jpg"), "images/opt/a-480.webp 480w, images/opt/a-960.webp 960w");
  assert.equal(util.srcsetFor("/images/ig/a.jpg"), "images/opt/a-480.webp 480w, images/opt/a-960.webp 960w");
  assert.equal(util.srcsetFor("https://example.com/x.jpg"), "");
});

test("imgTag بيرجّع صورة عادية لو مفيش نسخ", () => {
  const plain = util.imgTag({ src: "https://example.com/x.jpg", alt: "x" });
  assert.match(plain, /^<img src="https:\/\/example.com\/x.jpg" alt="x" \/>$/);
  const responsive = util.imgTag({ src: "images/ig/a.jpg", alt: "ن", cls: "c", sizes: "100vw", lazy: true });
  assert.match(responsive, /srcset="images\/opt\/a-480.webp 480w, images\/opt\/a-960.webp 960w"/);
  assert.match(responsive, /sizes="100vw"/);
  assert.match(responsive, /loading="lazy"/);
});
