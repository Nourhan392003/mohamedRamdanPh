/* =========================================================
   سجل النسخ الاحتياطية للوحة التحكم
   - بيضيف زرار «سجل النسخ» في هيدر اللوحة
   - بيعرض آخر ٢٠ نسخة محفوظة على السيرفر (بتتاخد تلقائياً قبل كل حفظ)
   - بيسمح باسترجاع أي نسخة بضغطة، والاسترجاع نفسه بيتسجل كنسخة جديدة
     فممكن تتراجع عنه.
   الملف مستقل عن admin.js عشان مايتغيرش فيه حاجة.
   ========================================================= */
(function () {
  const backend = () => window.MRBackend;

  function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text != null) node.textContent = text;
    return node;
  }

  function formatDate(iso) {
    try {
      const d = new Date(iso);
      const pad = (n) => String(n).padStart(2, "0");
      return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(
        d.getMinutes()
      )}`;
    } catch {
      return String(iso || "");
    }
  }

  function build() {
    const headerActions = document.querySelector("#dashboard-view header .flex.flex-wrap.items-center.gap-2\\.5");
    if (!headerActions) return null;

    const btn = el(
      "button",
      "border border-white/15 hover:border-[#ff5e1a] text-xs px-4 py-2 rounded-full text-[#e5dfd6] transition-colors",
      "سجل النسخ"
    );
    btn.type = "button";
    btn.id = "history-btn";
    headerActions.insertBefore(btn, headerActions.firstChild);

    const modal = el("div", "hidden fixed inset-0 z-50 bg-black/90 backdrop-blur-md flex items-center justify-center p-4");
    modal.id = "history-modal";
    modal.dir = "rtl";

    const box = el(
      "div",
      "w-full max-w-2xl max-h-[85vh] flex flex-col bg-[#11100f] border border-[#ff5e1a]/40 rounded-xl shadow-2xl overflow-hidden"
    );
    const head = el("div", "flex items-center justify-between gap-3 px-5 py-4 border-b border-white/10");
    const headText = el("div");
    headText.appendChild(el("h3", "text-lg font-extrabold text-white", "سجل النسخ الاحتياطية"));
    headText.appendChild(
      el(
        "p",
        "text-[11px] text-[#9e978e]",
        "كل حفظ بيسيب نسخة من المحتوى القديم على السيرفر. آخر ٥٠ نسخة محفوظة."
      )
    );
    const closeBtn = el(
      "button",
      "w-9 h-9 rounded-full border border-white/15 flex items-center justify-center text-[#9e978e] hover:text-[#ff5e1a]",
      "✕"
    );
    closeBtn.type = "button";
    head.appendChild(headText);
    head.appendChild(closeBtn);

    const list = el("div", "p-5 overflow-y-auto space-y-3 text-xs");
    list.id = "history-list";

    box.appendChild(head);
    box.appendChild(list);
    modal.appendChild(box);
    document.body.appendChild(modal);

    closeBtn.addEventListener("click", () => modal.classList.add("hidden"));
    modal.addEventListener("click", (e) => {
      if (e.target === modal) modal.classList.add("hidden");
    });
    btn.addEventListener("click", () => open(modal, list));
    return { modal, list };
  }

  async function open(modal, list) {
    modal.classList.remove("hidden");
    list.textContent = "بنحمّل السجل...";
    if (!backend() || typeof backend().listHistory !== "function") {
      list.textContent = "تعذر تحميل السجل — اعمل تحديث للصفحة وحاول تاني";
      return;
    }
    try {
      const rows = await backend().listHistory(20);
      if (!rows.length) {
        list.textContent = "لسه مفيش نسخ محفوظة. أول حفظ جديد هيسيب نسخة من المحتوى الحالي هنا.";
        return;
      }
      list.textContent = "";
      rows.forEach((row, index) => {
        const item = el(
          "div",
          "flex flex-wrap items-center justify-between gap-3 bg-[#0b0a09] border border-white/10 rounded-lg px-4 py-3"
        );
        const info = el("div");
        info.appendChild(el("p", "text-[#e5dfd6] font-bold", formatDate(row.saved_at)));
        info.appendChild(
          el(
            "p",
            "text-[10px] text-[#8a847c]",
            `الإصدار ${row.version != null ? row.version : "-"} • ${index === 0 ? "أحدث نسخة" : "نسخة سابقة"}`
          )
        );
        const restore = el(
          "button",
          "border border-[#ff5e1a]/60 text-[#ff5e1a] hover:bg-[#ff5e1a] hover:text-black text-[11px] font-bold px-4 py-2 rounded-full transition-colors",
          "استرجاع النسخة دي"
        );
        restore.type = "button";
        restore.addEventListener("click", async () => {
          const ok = window.confirm(
            "هيتم استرجاع المحتوى اللي كان محفوظ في " +
              formatDate(row.saved_at) +
              "، والنسخة الحالية هتتسجل في السجل قبل الاسترجاع.\n\nنكمل؟"
          );
          if (!ok) return;
          restore.disabled = true;
          restore.textContent = "بنرجّع...";
          try {
            await backend().restoreVersion(row.id);
            list.textContent = "تم الاسترجاع ✓ — بنعمل تحديث للصفحة...";
            window.setTimeout(() => window.location.reload(), 1200);
          } catch (err) {
            restore.disabled = false;
            restore.textContent = "استرجاع النسخة دي";
            const errEl = el("p", "text-[11px] text-red-400 font-bold w-full", err.message);
            item.appendChild(errEl);
          }
        });
        item.appendChild(info);
        item.appendChild(restore);
        list.appendChild(item);
      });
    } catch (err) {
      list.textContent = err.message;
    }
  }

  function start() {
    if (!document.getElementById("dashboard-view")) return;
    build();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", start);
  } else {
    start();
  }
})();
