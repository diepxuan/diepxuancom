/* ==========================================================================
   diepxuan.com — sản phẩm nổi bật ở trang chủ
   Lấy 8 sản phẩm từ /data/catalog.json, xen kẽ 2 nhãn hàng.
   Đăng ký DXPage để router gọi lại khi chuyển về trang chủ.
   ========================================================================== */

(function () {
  "use strict";

  var LIMIT = 8;
  var BRAND_LABEL = { dreamland: "DreamLand", everon: "Everon" };
  var dataPromise = null;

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
    var img = p.c
      ? '<div class="dx-pcard__media">' +
        '<img class="dx-pcard__bg" src="' + esc(p.c) + '" alt="" aria-hidden="true" loading="lazy" decoding="async">' +
        '<img class="dx-pcard__img" src="' + esc(p.c) + '" alt="' + esc(p.n) +
        '" width="' + (p.w || 600) + '" height="' + (p.h || 600) + '" loading="lazy" decoding="async">' +
        '</div>'
      : '<div class="dx-pcard__media"><div class="dx-pcard__img--empty" aria-hidden="true"></div></div>';

    return (
      '<article class="dx-pcard">' +
      '<a class="dx-pcard__link" href="' + href + '">' +
      img +
      '<div class="dx-pcard__body">' +
      '<span class="dx-pcard__brand">' + esc(BRAND_LABEL[p.b] || p.b) + "</span>" +
      '<h3 class="dx-pcard__name">' + esc(p.n) + "</h3>" +
      '<span class="dx-pcard__meta"><span class="dx-pcard__price">' +
      vnd(p.p) + "</span></span>" +
      "</div></a></article>"
    );
  }

  /** Chọn 8 SP: xen kẽ 2 nhãn hàng, ưu tiên có ảnh. */
  function pick(products) {
    var withImg = products.filter(function (p) {
      return p.c;
    });
    var byBrand = { dreamland: [], everon: [] };
    withImg.forEach(function (p) {
      if (byBrand[p.b]) byBrand[p.b].push(p);
    });

    var out = [];
    var round = 0;
    while (out.length < LIMIT && (byBrand.dreamland.length || byBrand.everon.length)) {
      var order = round % 2 === 0 ? ["dreamland", "everon"] : ["everon", "dreamland"];
      for (var j = 0; j < order.length && out.length < LIMIT; j++) {
        var arr = byBrand[order[j]];
        if (arr.length) out.push(arr.shift());
      }
      round++;
    }
    return out;
  }

  function loadFeatured() {
    var grid = document.querySelector("[data-featured-grid]");
    if (!grid) return; /* không phải trang chủ */

    if (!dataPromise) {
      dataPromise = fetch("/data/catalog.json").then(function (r) {
        if (!r.ok) throw new Error("HTTP " + r.status);
        return r.json();
      });
    }

    dataPromise
      .then(function (data) {
        var products = data.products || [];
        // Rải đều trong danh sách để sản phẩm nổi bật không trùng nhau
        var step = Math.max(1, Math.floor(products.length / 400));
        var sample = products.filter(function (_, i) {
          return i % step === 0;
        });
        var chosen = pick(sample);
        if (!chosen.length) chosen = products.slice(0, LIMIT);
        grid.innerHTML = chosen.map(card).join("");
      })
      .catch(function () {
        dataPromise = null; /* lần sau vào lại sẽ thử fetch lại */
        grid.innerHTML =
          '<div class="dx-alert">Không tải được sản phẩm. ' +
          '<a href="/san-pham/">Xem danh mục</a>.</div>';
      });
  }

  if (window.DXPage) window.DXPage.register("featured", loadFeatured);

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", loadFeatured);
  } else {
    loadFeatured();
  }
})();
