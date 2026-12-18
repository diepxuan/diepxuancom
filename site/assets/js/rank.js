/* ==========================================================================
   diepxuan.com — xếp hạng + xoay vòng sản phẩm (client-only)
   Học từ everon.site/src/assets/js/rank.js, điều chỉnh cho diepxuan:
     - Gộp 2 nhãn hàng (DreamLand, Everon) nên không dùng mã năm trong SKU
       làm tiêu chí chính (mỗi nhãn đặt mã khác nhau).
     - Ưu tiên: có ảnh > nhiều biến thể > có giá > có danh mục.
     - KHÔNG dùng "đang giảm giá": site chỉ dùng giá gốc, tắt chiết khấu
       (xem docs/ARCHITECTURE.md §4).
     - Xoay vòng theo GIỜ UTC: cùng giờ mọi khách thấy giống nhau (cache CDN
       được), sang giờ khác thì đổi. KHÔNG random mỗi F5.
   ========================================================================== */

(function () {
  "use strict";

  /* ---------- 1. Điểm ưu tiên ---------- */

  /**
   * Điểm càng cao càng hiện trước.
   * Không dùng `synced_at` vì data client không có trường đó.
   */
  function scoreOf(p) {
    var s = 0;

    // Có ảnh: 3.0 (thẻ không ảnh trông như lỗi)
    if (p.c) s += 3.0;

    // Có biến thể (chọn được size/loại): 2.0
    if (p.v && p.v > 1) s += 2.0;

    // Có giá (không phải "Liên hệ"): 1.5
    if (p.p && p.p > 0) s += 1.5;

    // Có danh mục (lọc được): 0.5
    if (p.cat && p.cat.length) s += 0.5;

    return s;
  }

  /* ---------- 2. Hash ổn định để xoay vòng ----------
     XorShift 32-bit: không cần thư viện, cùng seed → cùng kết quả.
     Seed ghép từ khoá sản phẩm + giờ UTC → mọi khách cùng giờ thấy giống nhau. */

  function xorshift(seed) {
    var x = seed || 1;
    return function () {
      x ^= x << 13;
      x ^= x >>> 17;
      x ^= x << 5;
      return (x >>> 0) / 4294967296;
    };
  }

  function hashStr(str) {
    var h = 2166136261;
    for (var i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  }

  /** Giờ UTC hiện tại, dạng số nguyên — đổi mỗi giờ. */
  function currentHourKey() {
    return Math.floor(Date.now() / 3600000);
  }

  /**
   * Xếp hạng danh sách sản phẩm.
   *
   * @param {Array} list - sản phẩm (đã lọc)
   * @param {string} salt - khoá phụ (ví dụ danh mục đang chọn), để các
   *                        danh mục khác nhau có thứ tự khác nhau
   * @returns {Array} danh sách mới, đã sắp xếp
   */
  function rank(list, salt) {
    if (!list || !list.length) return [];

    var hourKey = currentHourKey();
    var rand = xorshift(hashStr(String(hourKey) + "|" + (salt || "")));

    // Chấm điểm 1 lần cho mỗi SP, kèm số ngẫu nhiên để phá hoà
    var scored = list.map(function (p) {
      return {
        p: p,
        score: scoreOf(p),
        tie: rand(),
      };
    });

    scored.sort(function (a, b) {
      if (b.score !== a.score) return b.score - a.score;
      if (a.tie !== b.tie) return a.tie - b.tie;
      return String(a.p.n || "").localeCompare(String(b.p.n || ""), "vi");
    });

    return scored.map(function (x) {
      return x.p;
    });
  }

  // Export cho products.js dùng (không dùng ES module để giữ ES5)
  window.DXRank = { rank: rank, scoreOf: scoreOf, currentHourKey: currentHourKey };
})();
