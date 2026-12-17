/* ==========================================================================
   diepxuan.com — trang chi tiết sản phẩm
   - Gallery: bấm thumbnail đổi ảnh chính
   - Chọn biến thể: cập nhật giá hiển thị + tin nhắn Zalo
   ========================================================================== */

(function () {
  "use strict";

  var vnd = function (n) {
    return typeof n === "number" && n > 0 ? n.toLocaleString("vi-VN") + "₫" : "Liên hệ";
  };

  /* ---------- Gallery ---------- */
  function setupGallery() {
    var wrap = document.querySelector("[data-gallery]");
    if (!wrap) return;

    var main = wrap.querySelector("[data-gallery-main]");
    var thumbs = wrap.querySelectorAll("[data-gallery-src]");
    if (!main || !thumbs.length) return;

    Array.prototype.forEach.call(thumbs, function (btn) {
      btn.addEventListener("click", function () {
        var src = btn.getAttribute("data-gallery-src");
        if (!src) return;
        main.setAttribute("src", src);

        Array.prototype.forEach.call(thumbs, function (b) {
          b.classList.remove("is-active");
        });
        btn.classList.add("is-active");
      });
    });
  }

  /* ---------- Chọn biến thể ---------- */
  function setupVariants() {
    var box = document.querySelector("[data-variants]");
    if (!box) return;

    var raw = box.getAttribute("data-variant-data");
    var variants;
    try {
      variants = JSON.parse(raw || "[]");
    } catch (e) {
      return;
    }
    if (!variants.length) return;

    var state = { size: null, type: null };
    var labelEl = box.querySelector("[data-variant-label]");
    var priceEl = document.querySelector("[data-price-amount]");
    var zaloBtns = document.querySelectorAll("[data-zalo-btn]");

    /* Chọn giá trị mặc định từ nút đang active */
    var activeSize = box.querySelector('[data-variant-group="size"] .is-active');
    var activeType = box.querySelector('[data-variant-group="type"] .is-active');
    if (activeSize) state.size = activeSize.getAttribute("data-variant-value");
    if (activeType) state.type = activeType.getAttribute("data-variant-value");

    function findVariant() {
      var pool = variants;
      if (state.size) {
        var bySize = pool.filter(function (v) { return v.size === state.size; });
        if (bySize.length) pool = bySize;
      }
      if (state.type) {
        var byType = pool.filter(function (v) { return v.type === state.type; });
        if (byType.length) pool = byType;
      }
      return pool[0] || null;
    }

    function update() {
      var v = findVariant();

      if (labelEl) {
        labelEl.textContent =
          (v && [v.size, v.type].filter(Boolean).join(", ")) ||
          (v && v.sku) ||
          "—";
      }

      if (priceEl) {
        priceEl.textContent = v && v.price ? vnd(v.price) : priceEl.textContent;
      }

      /* Cập nhật tin nhắn Zalo soạn sẵn theo biến thể đang chọn */
      var name = document.title.split(" — ")[0];
      Array.prototype.forEach.call(zaloBtns, function (btn) {
        var phone = btn.getAttribute("data-zalo-phone");
        if (!phone) return;
        var bits = ["Mình muốn hỏi về " + name];
        if (v) {
          if (v.sku) bits.push("(mã " + v.sku + ")");
          var label = [v.size, v.type].filter(Boolean).join(", ");
          if (label) bits.push("- loại " + label);
        }
        var msg = bits.join(" ");
        btn.setAttribute(
          "href",
          "https://zalo.me/" + phone.replace(/\s/g, "") + "?text=" + encodeURIComponent(msg)
        );
      });
    }

    Array.prototype.forEach.call(
      box.querySelectorAll("[data-variant-group]"),
      function (group) {
        var key = group.getAttribute("data-variant-group");
        Array.prototype.forEach.call(
          group.querySelectorAll("[data-variant-value]"),
          function (btn) {
            btn.addEventListener("click", function () {
              Array.prototype.forEach.call(
                group.querySelectorAll("[data-variant-value]"),
                function (b) { b.classList.remove("is-active"); }
              );
              btn.classList.add("is-active");
              state[key] = btn.getAttribute("data-variant-value");
              update();
            });
          }
        );
      }
    );

    update();
  }

  function initDetail() {
    setupGallery();
    setupVariants();
  }

  /* Router gọi lại mỗi lần chuyển sang trang chi tiết khác */
  if (window.DXPage) window.DXPage.register("detail", initDetail);

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initDetail);
  } else {
    initDetail();
  }
})();
