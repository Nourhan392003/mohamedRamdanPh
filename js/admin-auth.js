/* =========================================================
   شاشات الدخول: «نسيت كلمة المرور؟» + تعيين كلمة مرور جديدة
   ملف مستقل عن admin.js عشان يشتغل قبل تحميل اللوحة نفسها:
   - لينك الاستعادة من الإيميل بيوصل على نفس الصفحة (#...&type=recovery)
   - بنفتح شاشة كلمة المرور الجديدة، وبعد الحفظ بنعمل تحديث للصفحة
     فيدخل على اللوحة بالجلسة الجديدة.
   ========================================================= */
(function () {
  const $ = (id) => document.getElementById(id);

  const loginView = $("login-view");
  const dashboardView = $("dashboard-view");
  const resetView = $("reset-view");
  const newpassView = $("newpass-view");
  if (!loginView || !resetView || !newpassView) return;

  const backend = () => window.MRBackend;

  function showResetView() {
    loginView.classList.add("hidden");
    newpassView.classList.add("hidden");
    resetView.classList.remove("hidden");
    resetView.classList.add("flex");
    $("reset-error").classList.add("hidden");
    $("reset-ok").classList.add("hidden");
    const typed = ($("login-email").value || "").trim();
    if (typed) $("reset-email").value = typed;
    $("reset-email").focus();
  }

  function showLoginView() {
    resetView.classList.add("hidden");
    resetView.classList.remove("flex");
    newpassView.classList.add("hidden");
    newpassView.classList.remove("flex");
    loginView.classList.remove("hidden");
  }

  function showNewPassView() {
    // نقفل شاشة اللوحة طول ما إحنا في وضع استعادة كلمة المرور
    if (!document.getElementById("np-lock")) {
      const st = document.createElement("style");
      st.id = "np-lock";
      st.textContent = "#dashboard-view{display:none !important}";
      document.head.appendChild(st);
    }
    loginView.classList.add("hidden");
    resetView.classList.add("hidden");
    resetView.classList.remove("flex");
    if (dashboardView) dashboardView.classList.add("hidden");
    newpassView.classList.remove("hidden");
    newpassView.classList.add("flex");
    $("newpass-error").classList.add("hidden");
    $("np-pass").focus();
  }

  const forgotBtn = $("forgot-btn");
  if (forgotBtn) forgotBtn.addEventListener("click", showResetView);
  $("reset-back").addEventListener("click", showLoginView);

  $("reset-form").addEventListener("submit", async (e) => {
    e.preventDefault();
    const errEl = $("reset-error");
    const okEl = $("reset-ok");
    const btn = $("reset-submit");
    errEl.classList.add("hidden");
    okEl.classList.add("hidden");
    if (!backend()) {
      errEl.textContent = "تعذر تحميل الاتصال بالسيرفر — اعمل تحديث للصفحة وحاول تاني";
      errEl.classList.remove("hidden");
      return;
    }
    const original = btn.textContent;
    btn.disabled = true;
    btn.textContent = "بنبعت...";
    try {
      await backend().requestPasswordReset($("reset-email").value);
      okEl.textContent =
        "بعتنالك رسالة فيها لينك استعادة. افتحها واضغط على اللينك وهترجع هنا تعيّن كلمة مرور جديدة. لو مش لاقيها بص في مجلد الـ Spam.";
      okEl.classList.remove("hidden");
    } catch (err) {
      errEl.textContent = err.message;
      errEl.classList.remove("hidden");
    } finally {
      btn.disabled = false;
      btn.textContent = original;
    }
  });

  $("newpass-form").addEventListener("submit", async (e) => {
    e.preventDefault();
    const errEl = $("newpass-error");
    const btn = $("newpass-submit");
    const pass = $("np-pass").value;
    const pass2 = $("np-pass2").value;
    errEl.classList.add("hidden");
    if (pass !== pass2) {
      errEl.textContent = "كلمتين المرور مش متطابقين";
      errEl.classList.remove("hidden");
      return;
    }
    if (!backend()) {
      errEl.textContent = "تعذر تحميل الاتصال بالسيرفر — اعمل تحديث للصفحة وحاول تاني";
      errEl.classList.remove("hidden");
      return;
    }
    const original = btn.textContent;
    btn.disabled = true;
    btn.textContent = "بنحفظ...";
    try {
      await backend().updatePassword(pass);
      const lock = document.getElementById("np-lock");
      if (lock) lock.remove();
      window.location.replace(window.location.pathname);
    } catch (err) {
      errEl.textContent = err.message;
      errEl.classList.remove("hidden");
      btn.disabled = false;
      btn.textContent = original;
    }
  });

  // لينك الاستعادة من الإيميل؟
  const hash = String(window.location.hash || "").replace(/^#/, "");
  if (hash && /(^|&)type=recovery(&|$)/.test(hash)) {
    showNewPassView();
    (async function () {
      try {
        const ok = backend() ? await backend().consumeRecoveryLink() : false;
        if (!ok) throw new Error("اللينك مش مكتمل — اطلب لينك جديد من «نسيت كلمة المرور؟»");
      } catch (err) {
        showLoginView();
        const loginError = $("login-error");
        loginError.textContent = err.message;
        loginError.classList.remove("hidden");
      }
    })();
  }
})();
