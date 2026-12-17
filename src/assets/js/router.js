/* ==========================================================================
   diepxuan.com — SPA router (chuyển trang không reload)
   Học từ diepxuan/dreamland/src/assets/js/router.js, nhưng:
     - Tránh 5 bug dreamland đã gặp (xem docs/SPA.md)
     - Không dùng inline style/script (CSP `script-src 'self'`)
     - Mọi URL là file HTML thật (966 trang) → deep link vẫn 200

   Progressive enhancement: JS lỗi/tắt → chạy như MPA bình thường.
   ========================================================================== */

(function () {
  "use strict";

  if (window.__DX_NO_ROUTER__) return;

  var CACHE = new Map();
  var currentUrl = location.href;

  /* Thẻ <head> do router quản lý. Mỗi lần chuyển trang phải XOÁ HẾT rồi thêm
     lại. Không xoá hết thì thẻ của trang cũ và trang mới cùng tồn tại
     (bug dreamland: 6 lần điều hướng → 16 thẻ JSON-LD mâu thuẫn). */
  var MANAGED_SEL =
    'head meta[property^="og:"], head meta[name^="twitter:"], ' +
    'head meta[name="description"], head link[rel="canonical"], ' +
    'head script[type="application/ld+json"]';

  function isInternalLink(a) {
    if (!a || !a.href) return false;
    if (a.target === "_blank" || a.hasAttribute("download")) return false;
    if (a.origin !== location.origin) return false;
    if (/\.(pdf|zip|jpg|jpeg|png|webp|svg|mp4|ico)$/i.test(a.pathname)) return false;
    return true;
  }

  /* ---------- Parse trang đích ---------- */

  function parsePage(html, url) {
    var doc = new DOMParser().parseFromString(html, "text/html");
    var main = doc.querySelector("main#main") || doc.querySelector("main");
    if (!main) throw new Error("Trang đích không có <main>: " + url);

    /* <main> chứa toàn bộ nội dung trang (kể cả .dx-hero ở trang chủ).
       Header/footer nằm NGOÀI main và dùng chung — không hoán đổi. */
    return {
      doc: doc,
      mainHTML: main.innerHTML,
      title: doc.title,
      headNodes: Array.prototype.slice.call(doc.querySelectorAll(MANAGED_SEL)),
      navCurrent: (function () {
        // Link nav đang active (aria-current="page") trong trang đích
        var a = doc.querySelector('.dx-nav__link[aria-current="page"]');
        return a ? a.getAttribute("href") : null;
      })(),
      path: (function () {
        try {
          return new URL(url).pathname;
        } catch (e) {
          return null;
        }
      })(),
    };
  }

  /* ---------- Đổi nội dung ---------- */

  function swapContent(page) {
    var main = document.querySelector("main#main") || document.querySelector("main");
    if (!main) return false;
    main.innerHTML = page.mainHTML;
    return true;
  }

  function applyHead(page) {
    document.title = page.title;

    /* Xoá TẤT CẢ thẻ quản lý (cả JSON-LD tĩnh không có id — dreamland từng
       chỉ nhắm [id] nên JSON-LD tích luỹ). */
    Array.prototype.slice.call(document.querySelectorAll(MANAGED_SEL)).forEach(function (el) {
      el.remove();
    });

    /* Thêm lại từ trang đích */
    page.headNodes.forEach(function (el) {
      document.head.appendChild(el.cloneNode(true));
    });
  }

  /* Cập nhật link nav đang active (aria-current="page") */
  function updateNav(page) {
    var links = document.querySelectorAll(".dx-nav__link");
    Array.prototype.forEach.call(links, function (a) {
      var href = a.getAttribute("href") || "";
      var isCurrent = false;

      if (page.navCurrent) {
        isCurrent = href === page.navCurrent;
      } else if (page.path) {
        // Trang không có nav active (policy, chi tiết SP) → không đánh dấu
        isCurrent = false;
      }

      if (isCurrent) a.setAttribute("aria-current", "page");
      else a.removeAttribute("aria-current");
    });
  }

  /* Đóng menu mobile nếu đang mở — nếu để mở, trang mới bị che
     (bug dreamland: nav-open=true sau điều hướng). */
  function closeNavIfOpen() {
    var toggle = document.querySelector(".dx-nav__toggle");
    var list = document.querySelector(".dx-nav__list");
    if (!toggle || !list) return;

    list.setAttribute("data-open", "false");
    toggle.setAttribute("aria-expanded", "false");

    // Đóng FAB nếu đang mở
    var fabMain = document.querySelector("[data-fab-main]");
    var fabPanel = document.querySelector("[data-fab-panel]");
    if (fabMain && fabPanel) {
      fabMain.setAttribute("aria-expanded", "false");
      fabPanel.hidden = true;
    }
  }

  /* Đưa focus về <main> sau điều hướng (a11y) */
  function announceFocus() {
    var main = document.querySelector("main#main") || document.querySelector("main");
    if (!main) return;
    if (!main.hasAttribute("tabindex")) main.setAttribute("tabindex", "-1");
    try {
      main.focus({ preventScroll: true });
    } catch (e) {
      try { main.focus(); } catch (e2) {}
    }
  }

  /* Khởi động lại script trang sau khi hoán đổi <main>.
     Các script trang (products.js, detail.js, featured.js) là IIFE chạy một
     lần khi tải. Router bắn event `dx:navigate` → main.js gọi DXPage.refresh()
     → chạy lại init của từng script. */
  function reboot(page) {
    // Bắn sự kiện để các script trang tự re-init (products.js, detail.js...)
    try {
      document.dispatchEvent(
        new CustomEvent("dx:navigate", { detail: { path: page.path } })
      );
    } catch (e) {
      /* trình duyệt cũ không hỗ trợ CustomEvent constructor */
    }
  }

  /* ---------- Gọi trang ---------- */

  function getPage(url) {
    if (CACHE.has(url)) return Promise.resolve(CACHE.get(url));
    return fetch(url, { credentials: "same-origin" })
      .then(function (r) {
        if (!r.ok) throw new Error("HTTP " + r.status);
        return r.text();
      })
      .then(function (html) {
        var page = parsePage(html, url);
        CACHE.set(url, page);
        return page;
      });
  }

  /* ---------- Điều hướng ---------- */

  function navigate(url, opts) {
    opts = opts || {};
    var push = opts.push !== false;

    if (url === currentUrl) return Promise.resolve();

    return getPage(url)
      .then(function (page) {
        if (push) {
          history.replaceState({ scrollY: window.scrollY }, "", currentUrl);
        }
        applyHead(page);
        updateNav(page);
        closeNavIfOpen();

        if (!swapContent(page)) {
          location.href = url;
          return;
        }
        if (push) history.pushState({ scrollY: 0 }, "", url);
        currentUrl = url;

        if (push) announceFocus();
        if (push) window.scrollTo(0, 0);
        reboot(page);
      })
      .catch(function () {
        /* Bất kỳ lỗi nào: điều hướng thật, user không bao giờ kẹt */
        location.href = url;
      });
  }

  /* ---------- Sự kiện ---------- */

  function onClick(e) {
    if (e.defaultPrevented || e.button !== 0) return;
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;

    var a = e.target && e.target.closest ? e.target.closest("a[href]") : null;
    if (!isInternalLink(a)) return;

    var u = new URL(a.href, location.href);

    // Hash-only trên cùng trang → để mặc định
    if (u.hash && u.pathname === location.pathname && u.search === location.search) return;

    // Link tải file / không phải HTML → để mặc định
    if (/\.(pdf|zip|jpg|jpeg|png|webp|svg|ico|json|xml|txt)$/i.test(u.pathname)) return;

    e.preventDefault();
    navigate(u.href);
  }

  function onPopState(e) {
    var url = location.href;
    if (url === currentUrl) return;

    getPage(url)
      .then(function (page) {
        applyHead(page);
        updateNav(page);
        closeNavIfOpen();
        swapContent(page);
        currentUrl = url;
        reboot(page);

        var y = e && e.state && typeof e.state.scrollY === "number" ? e.state.scrollY : 0;
        window.scrollTo(0, y);
      })
      .catch(function () {
        location.reload();
      });
  }

  function start() {
    document.addEventListener("click", onClick, true);
    window.addEventListener("popstate", onPopState);

    // Phơi để test/DEBUG
    window.__DXRouter = {
      navigate: navigate,
      getPage: getPage,
      parsePage: parsePage,
      applyHead: applyHead,
      swapContent: swapContent,
      cache: CACHE,
    };

    // Cho test biết router đã sẵn sàng
    document.dispatchEvent(new CustomEvent("dx:router-ready"));
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", start);
  } else {
    start();
  }
})();
