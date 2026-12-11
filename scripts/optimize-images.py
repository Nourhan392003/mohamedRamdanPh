#!/usr/bin/env python3
"""
مولّد نسخ الصور المصغّرة (image pipeline) لموقع محمد رمضان.

بيقرأ صور images/ (jpg/png/webp) وبيطلّع نسخ WebP بعروض مناسبة للعرض
في images/opt/، وبيعيد بناء data/image-manifest.json + js/image-variants.js
اللي الموقع بيستخدمهم عشان يختار النسخة المناسبة لكل شاشة.

التشغيل:
    python3 scripts/optimize-images.py            # يبني اللي ناقص فقط
    python3 scripts/optimize-images.py --force    # يعيد بناء كل حاجة
    python3 scripts/optimize-images.py --avif     # يزوّد نسخ AVIF كمان

المتطلبات: Pillow 10+ (pip install pillow)
"""
from __future__ import annotations

import argparse
import json
import os
import sys
from datetime import datetime, timezone

from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC_DIR = os.path.join(ROOT, "images")
OUT_DIR = os.path.join(SRC_DIR, "opt")
MANIFEST = os.path.join(ROOT, "data", "image-manifest.json")
JS_OUT = os.path.join(ROOT, "js", "image-variants.js")

WIDTHS = (480, 960, 1440)
WEBP_QUALITY = 72
AVIF_QUALITY = 50
EXTS = (".jpg", ".jpeg", ".png", ".webp")
SKIP_DIRS = {"opt"}


def source_files():
    for base, dirs, files in os.walk(SRC_DIR):
        dirs[:] = [d for d in dirs if d not in SKIP_DIRS]
        for name in sorted(files):
            if os.path.splitext(name)[1].lower() in EXTS:
                path = os.path.join(base, name)
                yield os.path.relpath(path, ROOT).replace(os.sep, "/")


def target_widths(orig_w):
    widths = [w for w in WIDTHS if w < orig_w * 0.95]
    top = min(orig_w, WIDTHS[-1])
    if not widths or widths[-1] != top:
        widths.append(top)
    return sorted(set(widths))


def variant_path(rel_src, width, ext):
    stem = os.path.splitext(os.path.basename(rel_src))[0]
    return "images/opt/%s-%d.%s" % (stem, width, ext)


def build(force=False, with_avif=False):
    os.makedirs(OUT_DIR, exist_ok=True)
    manifest = {"generated": None, "widths": list(WIDTHS), "images": {}}
    made = skipped = 0
    src_bytes = 0
    out_bytes = 0

    for rel in source_files():
        abs_src = os.path.join(ROOT, rel)
        try:
            with Image.open(abs_src) as im:
                im.load()
                orig_w, orig_h = im.size
                if orig_w < 320 or orig_h < 320:
                    continue  # صغيرة أصلاً، مش محتاجة نسخ
                rgb = im.convert("RGB")
        except Exception as exc:  # noqa: BLE001
            print("skip %s (%s)" % (rel, exc), file=sys.stderr)
            continue

        entry = {"w": orig_w, "h": orig_h, "variants": []}
        src_bytes += os.path.getsize(abs_src)
        for width in target_widths(orig_w):
            height = max(1, round(orig_h * width / orig_w))
            resized = rgb if width == orig_w else rgb.resize((width, height), Image.LANCZOS)
            formats = [("webp", WEBP_QUALITY)]
            if with_avif:
                formats.append(("avif", AVIF_QUALITY))
            for ext, quality in formats:
                out_rel = variant_path(rel, width, ext)
                abs_out = os.path.join(ROOT, out_rel)
                if (not force and os.path.exists(abs_out)
                        and os.path.getmtime(abs_out) >= os.path.getmtime(abs_src)):
                    skipped += 1
                else:
                    resized.save(abs_out, ext.upper(), quality=quality)
                    made += 1
                out_bytes += os.path.getsize(abs_out)
                entry["variants"].append({"w": width, "type": ext, "path": out_rel})
        manifest["images"][rel] = entry

    manifest["generated"] = datetime.now(timezone.utc).replace(microsecond=0).isoformat()

    with open(MANIFEST, "w", encoding="utf-8") as fh:
        json.dump(manifest, fh, ensure_ascii=False, indent=1, sort_keys=True)
        fh.write("\n")

    # نسخة JS صغيرة عشان الموقع يقراها من غير طلب شبكة إضافي
    compact = {}
    for rel, entry in manifest["images"].items():
        compact[rel] = [[v["w"], v["path"]] for v in entry["variants"] if v["type"] == "webp"]
    with open(JS_OUT, "w", encoding="utf-8") as fh:
        fh.write("/* ملف مولّد آلياً بواسطة scripts/optimize-images.py — متعدّلوش بإيدك */\n")
        fh.write("window.MR_IMAGE_VARIANTS = ")
        json.dump(compact, fh, ensure_ascii=False, separators=(",", ":"), sort_keys=True)
        fh.write(";\n")

    print("images: %d | variants built: %d | reused: %d" % (len(manifest["images"]), made, skipped))
    print("source: %.1f MB | derivatives: %.1f MB" % (src_bytes / 1e6, out_bytes / 1e6))


if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("--force", action="store_true")
    ap.add_argument("--avif", action="store_true")
    args = ap.parse_args()
    build(force=args.force, with_avif=args.avif)
