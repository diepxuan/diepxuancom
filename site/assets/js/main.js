/* ==========================================================================
   diepxuan.com — script chính
   Không cần build. Sửa trực tiếp file này.
   ========================================================================== */

(function () {
  "use strict";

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

  function setupContactForm() {
    var form = document.querySelector("[data-contact-form]");
    if (!form) return;

    form.addEventListener("submit", function (event) {
      event.preventDefault();

      var status = form.querySelector("[data-form-status]");
      if (!status) return;

      // Chưa có backend: biểu mẫu chỉ hiển thị hướng dẫn liên hệ trực tiếp.
      status.hidden = false;
      status.textContent =
        "Biểu mẫu chưa được kết nối. Vui lòng gửi email tới hotro@diepxuan.com.";
    });
  }

  function setupCurrentYear() {
    var nodes = document.querySelectorAll("[data-current-year]");
    var year = String(new Date().getFullYear());
    Array.prototype.forEach.call(nodes, function (node) {
      node.textContent = year;
    });
  }

  function init() {
    setupNavToggle();
    setupContactForm();
    setupCurrentYear();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
