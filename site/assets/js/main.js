/* ==========================================================================
   diepxuan.com — script dùng chung
   - Năm hiện tại ở footer
   - Menu mobile
   - Nút liên hệ nổi (Zalo + hotline)
   - Registry cho SPA router (DXPage)
   ========================================================================== */

(function () {
  "use strict";

  /*
   * DXPage — registry các hàm init của script trang (products.js, detail.js,
   * featured.js). Router gọi DXPage.refresh() sau khi hoán đổi <main>.
   *
   * Mỗi init PHẢI tự kiểm tra phần tử nó cần có tồn tại hay không (vì khi
   * chuyển sang trang khác, DOM của trang cũ đã bị thay).
   */
  var DXPage = (window.DXPage = window.DXPage || { _inits: [] });

  DXPage.register = function (name, init) {
    DXPage[name] = init;
    if (DXPage._inits.indexOf(init) === -1) DXPage._inits.push(init);
  };

  DXPage.refresh = function () {
    for (var i = 0; i < DXPage._inits.length; i++) {
      try {
        DXPage._inits[i]();
      } catch (e) {
        /* một script lỗi không được làm chết các script khác */
        if (window.console && console.error) console.error("[DXPage]", e);
      }
    }
  };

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

  /* Router gọi sau khi hoán đổi <main>: báo cho các script trang re-init */
  document.addEventListener("dx:navigate", function () {
    DXPage.refresh();
  });
})();
