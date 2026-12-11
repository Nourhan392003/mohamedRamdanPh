#!/usr/bin/env node
// فحص سريع قبل النشر: بيوقف أي كسر واضح (سنتاكس، JSON، ملفات ناقصة)
// التشغيل: node scripts/guard.mjs
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { join, dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const GUARD_VERSION = "guard v1 — syntax, JSON, asset references, security headers";
const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");

console.log(`[${GUARD_VERSION}] starting`);
const problems = [];

function walk(dir, out = []) {
  for (const name of readdirSync(dir)) {
    if (name === "node_modules" || name === ".git") continue;
    const full = join(dir, name);
    if (statSync(full).isDirectory()) walk(full, out);
    else out.push(full);
  }
  return out;
}

// 1) كل ملفات الجافاسكريبت لازم تتفسّر
const jsFiles = walk(ROOT).filter((f) => f.endsWith(".js") || f.endsWith(".mjs"));
for (const file of jsFiles) {
  try {
    execFileSync(process.execPath, ["--check", file], { stdio: "pipe" });
  } catch (err) {
    problems.push(`سنتاكس غلط في ${file.replace(ROOT + "/", "")}: ${String(err.stderr || err.message).split("\n")[0]}`);
  }
}

// 2) كل ملفات JSON لازم تتقرأ
const jsonFiles = walk(ROOT).filter((f) => f.endsWith(".json") && !f.includes("node_modules") && !f.includes("package-lock"));
for (const file of jsonFiles) {
  try {
    JSON.parse(readFileSync(file, "utf8"));
  } catch (err) {
    problems.push(`JSON غلط في ${file.replace(ROOT + "/", "")}: ${err.message}`);
  }
}

// 3) ملفات الصفحات لازم تشير لملفات موجودة
for (const page of ["index.html", "admin.html", "404.html"]) {
  const html = readFileSync(join(ROOT, page), "utf8");
  const refs = [...html.matchAll(/(?:src|href)="([^"#:?]+)(?:\?[^"]*)?"/g)]
    .map((m) => m[1])
    .filter((p) => !p.startsWith("//") && !p.startsWith("data:"))
    .map((p) => (p === "/" ? "index.html" : p === "/admin" ? "admin.html" : p.replace(/^\//, "")));
  for (const ref of refs) {
    if (!existsSync(join(ROOT, ref))) problems.push(`${page} بيشير لملف مش موجود: ${ref}`);
  }
}

// 4) مفيش إشارة لملفات اتشالت
const removed = ["js/app.js", "js/admin.js"];
for (const page of ["index.html", "admin.html"]) {
  const html = readFileSync(join(ROOT, page), "utf8");
  for (const gone of removed) {
    if (html.includes(`"${gone}`)) problems.push(`${page} لسه بيحمّل ${gone} اللي اتشال`);
  }
}

// 5) رؤوس الأمان موجودة
const headers = readFileSync(join(ROOT, "_headers"), "utf8");
for (const needed of ["Strict-Transport-Security", "Content-Security-Policy", "X-Content-Type-Options"]) {
  if (!headers.includes(needed)) problems.push(`_headers ناقصه ${needed}`);
}

if (problems.length) {
  console.error("فشل الفحص:\n- " + problems.join("\n- "));
  process.exit(1);
}
console.log(`تمام: ${jsFiles.length} ملف JS، ${jsonFiles.length} ملف JSON، الصفحات والرؤوس سليمة.`);
console.log(`[${GUARD_VERSION}] passed`);
