/* ==========================================================================
   diepxuan.com — prefetch link nội bộ khi hover
   Học từ diepxuan/dreamland (src/assets/js/router.js).
   Mục đích: tải trước trang đích khi người dùng hover, giảm cảm giác chờ.
   ========================================================================== */

(function () {
  "use strict";

  // Trình duyệt yếu / tiết kiệm dữ liệu thì bỏ qua
  if (!window.requestIdleCallback) return;
  var conn = navigator.connection;
  if (conn && (conn.saveData || /2g/.test(conn.effectiveType || ""))) return;

  var done = Object.create(null);
  var timer = null;

  function isInternal(a) {
    if (!a || !a.href) return false;
    if (a.target === "_blank" || a.hasAttribute("download")) return false;
    if (a.origin !== location.origin) return false;
    if (/\.(pdf|zip|jpg|jpeg|png|webp|svg|mp4)$/i.test(a.pathname)) return false;
    return !done[a.href];
  }

  function prefetch(url) {
    done[url] = true;
    var link = document.createElement("link");
    link.rel = "prefetch";
    link.href = url;
    link.as = "document";
    document.head.appendChild(link);
  }

  function onEnter(e) {
    var a = e.target.closest ? e.target.closest("a") : null;
    if (!isInternal(a)) return;
    var href = a.href;
    clearTimeout(timer);
    timer = setTimeout(function () {
      window.requestIdleCallback(function () {
        prefetch(href);
      });
    }, 80);
  }

  function onLeave() {
    clearTimeout(timer);
  }

  document.addEventListener("mouseover", onEnter, { passive: true });
  document.addEventListener("focusin", onEnter, { passive: true });
  document.addEventListener("mouseout", onLeave, { passive: true });
})();
