/* ==========================================================================
   diepxuan.com — bộ lọc sản phẩm (trang /san-pham/)
   Dữ liệu: /data/products.json (sinh từ scripts/build.mjs)
   Không thư viện ngoài, không inline script (giữ CSP chặt).
   ========================================================================== */

(function () {
  "use strict";

  /* Toàn bộ state nằm trong closure, khởi tạo lại mỗi lần vào trang /san-pham/
     (SPA router gọi lại init). Các phần tử DOM tra lại trong init — không
     cache ở cấp module, vì <main> bị hoán đổi khi chuyển trang. */
  var state = { brand: "", cat: "", q: "", sort: "", all: [], shown: 0 };
  var PAGE = 48;
  var sentinel = null;
  var observer = null;
  var grid = null;
  var countEl = null;
  var emptyEl = null;
  var searchEl = null;
  var dataPromise = null;

  var BRAND_LABEL = { dreamland: "DreamLand", everon: "Everon" };

  function vnd(n) {
    if (typeof n !== "number" || n <= 0) return "Liên hệ";
    return n.toLocaleString("vi-VN") + "₫";
  }

  function esc(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function card(p) {
    var href = "/san-pham/" + encodeURIComponent(p.k) + "/";
    // Khung vuông + ảnh nền mờ lấp phần trống (kỹ thuật của dreamland,
    // nhưng dùng 2 thẻ <img> thay vì inline style vì CSP `style-src 'self'`).
    var img = p.c
      ? '<div class="dx-pcard__media">' +
        '<img class="dx-pcard__bg" src="' + esc(p.c) + '" alt="" aria-hidden="true" loading="lazy" decoding="async">' +
        '<img class="dx-pcard__img" src="' + esc(p.c) + '" alt="' + esc(p.n) +
        '" width="' + (p.w || 600) + '" height="' + (p.h || 600) + '" loading="lazy" decoding="async">' +
        '</div>'
      : '<div class="dx-pcard__media"><div class="dx-pcard__img--empty" aria-hidden="true"></div></div>';

    var price = p.p
      ? '<span class="dx-pcard__price">' + vnd(p.p) + "</span>"
      : '<span class="dx-pcard__price dx-pcard__price--contact">Liên hệ</span>';

    return (
      '<article class="dx-pcard">' +
      '<a class="dx-pcard__link" href="' + href + '">' +
      img +
      '<div class="dx-pcard__body">' +
      '<span class="dx-pcard__brand">' + esc(BRAND_LABEL[p.b] || p.b) + "</span>" +
      '<h2 class="dx-pcard__name">' + esc(p.n) + "</h2>" +
      '<span class="dx-pcard__sku">' + esc(p.s) + "</span>" +
      '<span class="dx-pcard__meta">' + price +
      (p.v > 0 ? ' <span class="dx-pcard__variants">' + p.v + " loại</span>" : "") +
      "</span>" +
      "</div></a></article>"
    );
  }

  function sorted(list) {
    if (!state.sort) return list;
    var copy = list.slice();
    if (state.sort === "price-asc") {
      copy.sort(function (a, b) {
        return (a.p == null ? Infinity : a.p) - (b.p == null ? Infinity : b.p);
      });
    } else if (state.sort === "price-desc") {
      copy.sort(function (a, b) {
        return (b.p == null ? -Infinity : b.p) - (a.p == null ? -Infinity : a.p);
      });
    } else if (state.sort === "name-asc") {
      copy.sort(function (a, b) {
        return String(a.n || "").localeCompare(String(b.n || ""), "vi");
      });
    }
    return copy;
  }

  function matches(p) {
    if (state.brand && p.b !== state.brand) return false;
    if (state.cat && (p.cat || []).indexOf(state.cat) === -1) return false;
    if (state.q) {
      var q = state.q;
      if (
        (p.n || "").toLowerCase().indexOf(q) === -1 &&
        (p.s || "").toLowerCase().indexOf(q) === -1
      ) {
        return false;
      }
    }
    return true;
  }

  function render(reset) {
    var filtered = state.all.filter(matches);
    // Xếp hạng trước, rồi mới sắp xếp theo lựa chọn của người dùng.
    // Khi có `state.sort` thì tôn trọng lựa chọn đó (bỏ xếp hạng).
    var list = state.sort
      ? sorted(filtered)
      : (window.DXRank ? window.DXRank.rank(filtered, state.cat || state.brand || "all") : filtered);
    state.shown = reset ? Math.min(PAGE, list.length) : Math.min(state.shown + PAGE, list.length);

    grid.innerHTML = list.slice(0, state.shown).map(card).join("");

    if (countEl) {
      countEl.textContent = list.length + " sản phẩm";
    }
    if (emptyEl) {
      emptyEl.hidden = list.length !== 0;
    }

    var more = document.querySelector("[data-load-more]");
    if (more) more.remove();
    if (sentinel) sentinel.remove();

    if (state.shown < list.length) {
      // Nút dự phòng: JS lỗi / trình duyệt cũ vẫn bấm được
      var btn = document.createElement("button");
      btn.className = "dx-btn dx-btn--ghost dx-load-more";
      btn.type = "button";
      btn.setAttribute("data-load-more", "");
      btn.textContent = "Xem thêm (" + (list.length - state.shown) + ")";
      btn.addEventListener("click", function () {
        render(false);
      });
      grid.insertAdjacentElement("afterend", btn);

      // Tải bất tận: khi nút lọt vào khung nhìn thì tự tải thêm
      if ("IntersectionObserver" in window) {
        sentinel = document.createElement("div");
        sentinel.className = "dx-sentinel";
        sentinel.setAttribute("data-sentinel", "");
        btn.insertAdjacentElement("afterend", sentinel);

        if (!observer) {
          observer = new IntersectionObserver(
            function (entries) {
              if (entries.some(function (e) { return e.isIntersecting; })) {
                render(false);
              }
            },
            { rootMargin: "320px 0px" }
          );
        }
        observer.disconnect();
        observer.observe(sentinel);
      }
    }
  }

  function bindChips(attr, key) {
    var chips = document.querySelectorAll("[data-filter-" + attr + "]");
    Array.prototype.forEach.call(chips, function (chip) {
      chip.addEventListener("click", function () {
        Array.prototype.forEach.call(chips, function (c) {
          c.classList.remove("is-active");
        });
        chip.classList.add("is-active");
        state[key] = chip.getAttribute("data-filter-" + attr) || "";
        state.shown = 0;
        render(true);
      });
    });
  }

  function initProducts() {
    grid = document.querySelector("[data-product-grid]");
    if (!grid) return; /* không phải trang /san-pham/ */

    countEl = document.querySelector("[data-result-count]");
    emptyEl = document.querySelector("[data-empty]");
    searchEl = document.querySelector("[data-search]");

    /* Reset state mỗi lần vào trang — router có thể vào lại sau khi đã lọc */
    state = { brand: "", cat: "", q: "", sort: "", all: state.all || [], shown: 0 };

    /* Ngắt observer cũ, nếu không nó vẫn bám sentinel của trang cũ */
    if (observer) { observer.disconnect(); observer = null; }
    sentinel = null;

    bindChips("brand", "brand");
    bindChips("cat", "cat");

    var sortEl = document.querySelector("[data-sort]");
    if (sortEl) {
      sortEl.addEventListener("change", function () {
        state.sort = sortEl.value;
        state.shown = 0;
        render(true);
      });
    }

    if (searchEl) {
      var t;
      searchEl.addEventListener("input", function () {
        clearTimeout(t);
        t = setTimeout(function () {
          state.q = searchEl.value.trim().toLowerCase();
          state.shown = 0;
          render(true);
        }, 200);
      });
    }

    /* Cache promise: chuyển trang qua lại không fetch lại catalog */
    if (!dataPromise) {
      dataPromise = fetch("/data/catalog.json").then(function (r) {
        if (!r.ok) throw new Error("HTTP " + r.status);
        return r.json();
      });
    }

    dataPromise
      .then(function (data) {
        state.all = data.products || [];
        render(true);
      })
      .catch(function () {
        dataPromise = null; /* lần sau vào lại sẽ thử fetch lại */
        grid.innerHTML =
          '<div class="dx-alert">Không tải được danh sách sản phẩm. ' +
          'Vui lòng thử lại, hoặc xem tại ' +
          '<a href="https://dreamlandvn.com/danh-muc/">DreamLand</a> và ' +
          '<a href="https://everon.site/danh-muc.html">Everon</a>.</div>';
      });
  }

  /* Đăng ký với registry — router gọi lại khi chuyển vào /san-pham/ */
  if (window.DXPage) window.DXPage.register("products", initProducts);

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initProducts);
  } else {
    initProducts();
  }
})();
