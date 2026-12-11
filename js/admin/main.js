/* نقطة تشغيل لوحة التحكم — الدخول، التابات، الحفظ */
import { S } from "./state.js";
import {
  adminContent,
  loginView,
  dashboardView,
  loginForm,
  loginError,
  saveAllBtn,
  backendReady,
  refreshMediaLibrary,
  saveSiteData,
  markClean,
  wireCommon,
  wireEditorButtons,
} from "./ui.js";
import { setRefresh } from "./router.js";
import { showToast } from "./ui.js";
import { initPicker } from "./picker.js";
import * as general from "./tabs/general.js";
import * as hero from "./tabs/hero.js";
import * as albums from "./tabs/albums.js";
import * as packages from "./tabs/packages.js";
import * as prints from "./tabs/prints.js";
import * as reels from "./tabs/reels.js";
import * as story from "./tabs/story.js";
import * as booking from "./tabs/booking.js";
import * as media from "./tabs/media.js";

const TABS = { general, hero, albums, packages, prints, reels, story, booking, media };

function renderActiveTab() {
  document.querySelectorAll(".admin-tab-btn").forEach((btn) => {
    const isCur = btn.getAttribute("data-tab") === S.activeTab;
    btn.className = `admin-tab-btn shrink-0 text-right px-3.5 py-2.5 rounded-lg text-xs font-bold transition-colors ${
      isCur ? "bg-[#ff5e1a] text-black" : "text-[#b5aca0] hover:bg-white/5 hover:text-white"
    }`;
  });

  const mod = TABS[S.activeTab] || general;
  adminContent.innerHTML = mod.render();
  wireCommon();
  wireEditorButtons();
  mod.wire();
}

setRefresh(renderActiveTab);
initPicker();

async function loadDashboard() {
  const remote = await backendReady().getContent();
  let doc = remote;
  if (!doc) {
    // الصف لسه فاضي — نبدأ من المحتوى الحالي الموجود في المستودع
    try {
      const res = await fetch("data/site-data.json", { cache: "no-store" });
      if (res.ok) doc = await res.json();
    } catch {
      /* تجاهل */
    }
  }
  if (!doc) throw new Error("تعذر تحميل بيانات الموقع");
  S.siteData = doc;
  await refreshMediaLibrary();
  loginView.classList.add("hidden");
  dashboardView.classList.remove("hidden");
  markClean();
  renderActiveTab();
}

document.querySelectorAll(".admin-tab-btn").forEach((btn) =>
  btn.addEventListener("click", () => {
    S.activeTab = btn.getAttribute("data-tab");
    renderActiveTab();
  })
);

saveAllBtn.addEventListener("click", async () => {
  await saveSiteData({ button: saveAllBtn });
});

document.getElementById("logout-btn").addEventListener("click", async () => {
  await backendReady().signOut();
  S.dirty = false;
  dashboardView.classList.add("hidden");
  loginView.classList.remove("hidden");
});

// ---------- التحقق بخطوتين ----------
const mfaForm = document.getElementById("mfa-form");
const mfaCodeInput = document.getElementById("mfa-code");
const mfaLoginError = document.getElementById("mfa-login-error");
let pendingFactorId = null;

function showMfaStep(factorId) {
  pendingFactorId = factorId;
  loginForm.classList.add("hidden");
  mfaForm.classList.remove("hidden");
  mfaLoginError.classList.add("hidden");
  mfaCodeInput.value = "";
  setTimeout(() => mfaCodeInput.focus(), 60);
}

function hideMfaStep() {
  pendingFactorId = null;
  mfaForm.classList.add("hidden");
  loginForm.classList.remove("hidden");
  mfaCodeInput.value = "";
  mfaLoginError.classList.add("hidden");
}

// بعد أي دخول: لو الحساب عليه عامل تحقق متحقَّق منه، لازم كود قبل ما نعرض اللوحة
async function continueAfterSignIn() {
  // لو قراءة حالة التحقق فشلت لأي سبب، منقفلش البانل في وشها: الجلسة موجودة والباسورد اتقال
  try {
    const level = await backendReady().mfaAssurance();
    if (level && level.currentLevel === "aal1" && level.nextLevel === "aal2") {
      const factor = await backendReady().mfaActiveFactor();
      if (factor) {
        showMfaStep(factor.id);
        return;
      }
    }
  } catch {
    /* تجاهل: نكمّل للوحة */
  }
  hideMfaStep();
  await loadDashboard();
}

loginForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  loginError.classList.add("hidden");
  try {
    await backendReady().signIn(
      document.getElementById("login-email").value,
      document.getElementById("login-password").value
    );
    loginForm.reset();
    await continueAfterSignIn();
  } catch (err) {
    loginError.textContent = err.message;
    loginError.classList.remove("hidden");
  }
});

if (mfaForm) {
  mfaForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    mfaLoginError.classList.add("hidden");
    try {
      if (!pendingFactorId) throw new Error("مفيش عامل تحقق مسجّل — سجّل دخول من جديد");
      await backendReady().mfaVerify(pendingFactorId, mfaCodeInput.value);
      hideMfaStep();
      await loadDashboard();
      showToast("تم التحقق ✓");
    } catch (err) {
      mfaLoginError.textContent = err.message;
      mfaLoginError.classList.remove("hidden");
    }
  });
}

const mfaCancelBtn = document.getElementById("mfa-cancel-btn");
if (mfaCancelBtn) {
  mfaCancelBtn.addEventListener("click", async () => {
    try {
      await backendReady().signOut();
    } catch {
      /* تجاهل */
    }
    hideMfaStep();
  });
}

(async function bootstrap() {
  try {
    const session = await backendReady().getSession();
    if (session) await continueAfterSignIn();
  } catch {
    // stay on login screen
  }
})();
