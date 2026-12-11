/* booking */
export function initBooking(ctx) {
  const { whatsappNumber } = ctx;
  // =========================================================
  // 7. WHATSAPP BOOKING FORM
  // =========================================================
  const bForm = document.getElementById("booking-form");
  const bSucc = document.getElementById("booking-success");
  const bWaLink = document.getElementById("booking-wa-link");
  const bPkgWrap = document.getElementById("booking-package-wrap");
  const bPkgName = document.getElementById("booking-package-name");
  let selectedPackage = "";

  function setSelectedPackage(name) {
    selectedPackage = name || "";
    if (bPkgName) bPkgName.textContent = selectedPackage;
    if (bPkgWrap) bPkgWrap.classList.toggle("hidden", !selectedPackage);
  }

  function bindPackageButtons() {
    document.querySelectorAll(".pkg-book-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        setSelectedPackage(btn.getAttribute("data-package") || "");
      });
    });
  }

  const pkgClear = document.getElementById("booking-package-clear");
  if (pkgClear) pkgClear.addEventListener("click", () => setSelectedPackage(""));

  bForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const name = document.getElementById("booking-name").value.trim();
    const phone = document.getElementById("booking-phone").value.trim();
    const date = document.getElementById("booking-date").value;
    const type = document.getElementById("booking-type").value;
    const notes = document.getElementById("booking-notes").value.trim();

    const lines = [
      "السلام عليكم، حابب أحجز جلسة تصوير:",
      `• الاسم: ${name}`,
      `• رقم الواتساب: ${phone}`,
      `• التاريخ: ${date}`,
      `• نوع الجلسة: ${type}`,
      `• الباقة المختارة: ${selectedPackage || "غير محددة"}`,
    ];
    if (notes) lines.push(`• التفاصيل: ${notes}`);

    const waUrl = `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(lines.join("\n"))}`;
    if (bWaLink) bWaLink.href = waUrl;
    window.open(waUrl, "_blank", "noopener,noreferrer");
    bForm.classList.add("hidden");
    bSucc.classList.remove("hidden");
  });
  document.getElementById("booking-reset").addEventListener("click", () => {
    bForm.reset();
    setSelectedPackage("");
    bSucc.classList.add("hidden");
    bForm.classList.remove("hidden");
  });
  return { bindPackageButtons };
}
