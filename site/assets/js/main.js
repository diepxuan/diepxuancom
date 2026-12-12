/* ==========================================================================
   diepxuan.com — script dùng chung
   - Năm hiện tại ở footer
   - Menu mobile
   - Nút liên hệ nổi (Zalo + hotline)
   ========================================================================== */

(function () {
  "use strict";

  function setupCurrentYear() {
    var nodes = document.querySelectorAll("[data-current-year]");
    var year = String(new Date().getFullYear());
    Array.prototype.forEach.call(nodes, function (node) {
      node.textContent = year;
    });
  }

  function setupNavToggle() {
    var toggle = document.querySelector(".dx-nav__toggle");
    var list = document.querySelector(".dx-nav__list");
    if (!toggle || !list) return;

    toggle.addEventListener("click", function () {
      var open = list.getAttribute("data-open") === "true";
      list.setAttribute("data-open", open ? "false" : "true");
      toggle.setAttribute("aria-expanded", open ? "false" : "true");
    });
  }

  /* Nút liên hệ nổi: đọc cấu hình từ thẻ meta thay vì inline JS (CSP) */
  function setupContactFab() {
    var fab = document.querySelector("[data-contact-fab]");
    if (!fab) return;

    var main = fab.querySelector("[data-fab-main]");
    var panel = fab.querySelector("[data-fab-panel]");

    function setOpen(open) {
      if (!panel) return;
      panel.hidden = !open;
      if (main) main.setAttribute("aria-expanded", open ? "true" : "false");
    }

    if (main) {
      main.addEventListener("click", function (e) {
        e.stopPropagation();
        var open = main.getAttribute("aria-expanded") === "true";
        setOpen(!open);
      });
    }

    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape") setOpen(false);
    });

    document.addEventListener("click", function (e) {
      if (!fab.contains(e.target)) setOpen(false);
    });

    setOpen(false);
  }

  function init() {
    setupCurrentYear();
    setupNavToggle();
    setupContactFab();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
