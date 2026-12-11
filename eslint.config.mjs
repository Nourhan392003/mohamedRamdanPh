// إعدادات ESLint — بتشتغل على كود الموقع واللوحة من غير أي بيلد
// التشغيل: npx eslint .
const browserGlobals = {
  window: "readonly",
  document: "readonly",
  console: "readonly",
  fetch: "readonly",
  setTimeout: "readonly",
  clearTimeout: "readonly",
  setInterval: "readonly",
  clearInterval: "readonly",
  requestAnimationFrame: "readonly",
  cancelAnimationFrame: "readonly",
  URL: "readonly",
  URLSearchParams: "readonly",
  AbortController: "readonly",
  performance: "readonly",
  Image: "readonly",
  IntersectionObserver: "readonly",
  ResizeObserver: "readonly",
  localStorage: "readonly",
  sessionStorage: "readonly",
  navigator: "readonly",
  location: "readonly",
  history: "readonly",
  CustomEvent: "readonly",
  Event: "readonly",
  FileReader: "readonly",
  FormData: "readonly",
  Blob: "readonly",
  File: "readonly",
  DOMParser: "readonly",
  getComputedStyle: "readonly",
  alert: "readonly",
  confirm: "readonly",
  structuredClone: "readonly",
  crypto: "readonly",
  CSS: "readonly",
};

export default [
  {
    files: ["js/**/*.js"],
    languageOptions: {
      ecmaVersion: 2022,
      sourceType: "module",
      globals: browserGlobals,
    },
    rules: {
      "no-undef": "error",
      "no-redeclare": "error",
      "no-dupe-keys": "error",
      "no-dupe-args": "error",
      "no-unreachable": "error",
      "no-cond-assign": "error",
      "no-constant-condition": "error",
      "no-empty": ["warn", { allowEmptyCatch: true }],
      "no-unused-vars": ["warn", { args: "none", caughtErrors: "none" }],
    },
  },
  {
    // ملفات الموقع القديمة (كلاسيك سكريبتات) بتستخدم var عامة بدون import/export
    files: ["js/*.js"],
    languageOptions: { sourceType: "script" },
  },
  {
    ignores: ["js/image-variants.js", "node_modules/**"],
  },
];
