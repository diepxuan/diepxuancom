#!/usr/bin/env node
/**
 * build.mjs — sinh output tĩnh từ src/ sang site/
 *
 * Mô hình học từ dreamland/everon: src/ là nguồn, output KHÔNG sửa tay.
 * Khác biệt: output là `site/` (không phải `docs/`, vì docs/ đã là tài liệu).
 *
 * Sinh:
 *   site/index.html                  trang chủ (copy từ src)
 *   site/gioi-thieu.html, lien-he.html, 404.html
 *   site/san-pham/index.html         danh sách 953 SP + bộ lọc
 *   site/san-pham/<key>/index.html   953 trang chi tiết
 *   site/assets/{css,js}             copy
 *   site/data/catalog.json           dữ liệu cho client
 *   site/sitemap.xml, robots.txt
 *
 * Chạy: node scripts/build.mjs
 */

import { readFile, writeFile, mkdir, rm, cp } from "node:fs/promises";
import { createHash } from "node:crypto";
import { existsSync } from "node:fs";
import path from "node:path";
import { POLICIES } from "./policies.mjs";

const ROOT = path.resolve(import.meta.dirname, "..");
const SRC = path.join(ROOT, "src");
const OUT = path.join(ROOT, "site");
const SITE_URL = "https://www.diepxuan.com";

/**
 * Hash nội dung từng asset để gắn `?v=<hash>` vào URL.
 *
 * LÝ DO: nginx đặt Cache-Control: immutable, max-age=30 ngày cho /assets/.
 * Cloudflare cache theo đó. Nếu sửa CSS mà URL không đổi, CDN vẫn trả bản
 * cũ tới 30 ngày — đã gặp thật: CSS sản phẩm không xuất hiện trên production
 * dù file trên máy chủ đã đúng.
 */
let ASSET = {};

async function buildAssetHashes() {
  const files = {
    css: "assets/css/style.css",
    main: "assets/js/main.js",
    products: "assets/js/products.js",
    featured: "assets/js/featured.js",
    detail: "assets/js/detail.js",
    prefetch: "assets/js/prefetch.js",
    rank: "assets/js/rank.js",
    router: "assets/js/router.js",
  };
  const out = {};
  for (const [key, rel] of Object.entries(files)) {
    const abs = path.join(SRC, rel);
    if (!existsSync(abs)) continue;
    const buf = await readFile(abs);
    out[key] = createHash("sha1").update(buf).digest("hex").slice(0, 10);
  }
  return out;
}

/** Trả URL asset kèm hash nếu có. */
function asset(key, rel) {
  return ASSET[key] ? `${rel}?v=${ASSET[key]}` : rel;
}

const BRAND_LABEL = { dreamland: "DreamLand", everon: "Everon" };
const BRAND_ORDER = ["dreamland", "everon"];

/** Dữ liệu công ty: Zalo, hotline, showroom — nạp từ src/data/site.json */
let SITE = {};

/** Chuẩn hoá số điện thoại về dạng dùng trong URL. */
const phoneUrl = (p) => String(p || "").replace(/\s/g, "");

/** Link Zalo kèm tin nhắn soạn sẵn. */
function zaloUrl(phone, message) {
  const base = "https://zalo.me/" + phoneUrl(phone);
  return message ? `${base}?${new URLSearchParams({ "text": message }).toString()}` : base;
}

/** Tin nhắn Zalo soạn sẵn theo sản phẩm + biến thể đang chọn. */
function zaloMessage(p, variant) {
  const bits = [`Mình muốn hỏi về ${p.name}`];
  if (p.sku) bits.push(`(mã ${p.sku})`);
  if (variant && (variant.size || variant.setType)) {
    bits.push(`- loại ${[variant.size, variant.setType].filter(Boolean).join(", ")}`);
  }
  bits.push(`- ${BRAND_LABEL[p.brand] || p.brand}`);
  return bits.join(" ");
}

/** Kích thước ảnh để đặt width/height. Fallback 600×600 nếu chưa đo. */
function imgSize(p) {
  const w = p.coverWidth || 600;
  const h = p.coverHeight || 600;
  return { w, h, ratio: w / h };
}

const esc = (s) =>
  String(s ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

const vnd = (n) =>
  typeof n === "number" ? n.toLocaleString("vi-VN") + "₫" : "";

/**
 * GIÁ GỐC — tắt chiết khấu (yêu cầu 2026-12-18).
 *
 * Dữ liệu nguồn (2 site con) có 2 giá:
 *   price            = giá SAU chiết khấu
 *   compare_at_price = GIÁ GỐC (trước chiết khấu)
 * Trước đây site hiển thị `price` và gạch ngang `compare_at_price`.
 * Nay chỉ dùng giá gốc, không hiển thị/không tính chiết khấu.
 *
 * Chuẩn hoá tại ĐÚNG MỘT ĐIỂM khi nạp dữ liệu: mọi nơi phía sau (thẻ,
 * danh sách, chi tiết, biến thể, JSON-LD, meta description, sắp xếp giá)
 * đều dùng giá gốc — không thể lệch nhau.
 *
 * `compareAtPrice` đặt về null để mọi mã hiển thị gạch ngang cũ không
 * còn gì để vẽ. Giữ trường với giá trị null (không xoá) cho khớp schema
 * của data/product/<key>.json.
 */
function pickOriginalPrice(p) {
  if (!p || !p.price) return null;
  if (p.compareAtPrice && p.compareAtPrice.amount > p.price.amount) {
    return p.compareAtPrice;
  }
  return p.price;
}

function withOriginalPrice(products) {
  return products.map((p) => {
    const price = pickOriginalPrice(p);
    return {
      ...p,
      price,
      compareAtPrice: null,
      variants: (p.variants || []).map((v) => ({
        ...v,
        price: pickOriginalPrice(v),
        compareAtPrice: null,
      })),
    };
  });
}

/** HEAD dùng chung — giữ CSP-friendly: không inline style/script. */
function head({ title, desc, canonical, ogType = "website", extra = "" }) {
  return `<!DOCTYPE html>
<html lang="vi">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${esc(title)}</title>
  <meta name="description" content="${esc(desc)}">
  <link rel="canonical" href="${SITE_URL}${canonical}">
  <link rel="icon" href="/assets/img/logo-diep-xuan.svg" type="image/svg+xml">
  <link rel="apple-touch-icon" href="/assets/img/logo-diep-xuan.svg">
  <link rel="stylesheet" href="${asset("css", "/assets/css/style.css")}">
  <meta property="og:type" content="${ogType}">
  <meta property="og:site_name" content="Điệp Xuân">
  <meta property="og:locale" content="vi_VN">
  <meta property="og:title" content="${esc(title)}">
  <meta property="og:description" content="${esc(desc)}">
  <meta property="og:url" content="${SITE_URL}${canonical}">
  <meta name="twitter:card" content="summary_large_image">
  <meta name="twitter:title" content="${esc(title)}">
  <meta name="twitter:description" content="${esc(desc)}">
${extra}</head>`;
}

function header(active) {
  // href phai TUYET DOI: trang sinh tu dong nam o do sau 3 cap
  // (/san-pham/<key>/), link tuong doi se thanh 404.
  const items = [
    ["/index.html", "Trang chủ", "/"],
    ["/gioi-thieu.html", "Giới thiệu", "/gioi-thieu.html"],
    ["/san-pham/", "Sản phẩm", "/san-pham/"],
    ["/lien-he.html", "Liên hệ", "/lien-he.html"],
  ];
  return `  <a class="dx-skip-link" href="#main">Bỏ qua điều hướng</a>

  <header class="dx-header">
    <div class="dx-container dx-header__inner">
      <a class="dx-logo" href="/index.html">
        <img class="dx-logo__img" src="/assets/img/logo-diep-xuan.svg"
             alt="" aria-hidden="true" width="40" height="40">
        <span>Điệp Xuân</span>
      </a>
      <button class="dx-nav__toggle" type="button" aria-expanded="false" aria-controls="dx-nav">Menu</button>
      <nav id="dx-nav" aria-label="Điều hướng chính">
        <ul class="dx-nav__list" data-open="false">
${items
  .map(
    ([href, label, key]) =>
      `          <li><a class="dx-nav__link" href="${href}"${
        key === active ? ' aria-current="page"' : ""
      }>${label}</a></li>`
  )
  .join("\n")}
        </ul>
      </nav>
    </div>
  </header>`;
}

/**
 * Toàn bộ script của site — nạp trên MỌI trang để SPA router chuyển sang
 * trang khác mà không cần tải script mới. Tổng 57K (gzip ~15K).
 *
 * Mỗi script tự kiểm tra phần tử nó cần có tồn tại hay không:
 *   products.js → cần [data-product-grid]
 *   detail.js   → cần [data-gallery] / [data-variants]
 *   featured.js → cần [data-featured-grid]
 *   rank.js     → tự chạy, không cần phần tử
 * Nên nạp ở trang không dùng vẫn an toàn.
 */
function siteScripts() {
  return [
    `<script src="${asset("main", "/assets/js/main.js")}"></script>`,
    `<script src="${asset("prefetch", "/assets/js/prefetch.js")}" defer></script>`,
    `<script src="${asset("router", "/assets/js/router.js")}"></script>`,
    `<script src="${asset("featured", "/assets/js/featured.js")}"></script>`,
    `<script src="${asset("rank", "/assets/js/rank.js")}"></script>`,
    `<script src="${asset("products", "/assets/js/products.js")}"></script>`,
    `<script src="${asset("detail", "/assets/js/detail.js")}"></script>`,
  ].join("\n  ");
}

/** Nút liên hệ nổi — Zalo + hotline, có ở mọi trang. */
function contactFab() {
  const zalo = (SITE.zalo || [])[0];
  const hotline = SITE.hotline;
  if (!zalo && !hotline) return "";

  const items = [];
  if (zalo) {
    items.push(
      `<a class="dx-fab__item dx-fab__item--zalo" href="${esc(
        zaloUrl(zalo.phone, "")
      )}" rel="noopener">${esc(zalo.label)}</a>`
    );
  }
  (SITE.zalo || []).slice(1).forEach((z) => {
    items.push(
      `<a class="dx-fab__item dx-fab__item--zalo" href="${esc(
        zaloUrl(z.phone, "")
      )}" rel="noopener">${esc(z.label)}</a>`
    );
  });
  if (hotline) {
    items.push(
      `<a class="dx-fab__item dx-fab__item--phone" href="tel:+84${phoneUrl(
        hotline.phone
      ).replace(/^0/, "")}">Gọi ${esc(hotline.display || hotline.phone)}</a>`
    );
  }

  return `  <div class="dx-fab" data-contact-fab>
    <div class="dx-fab__panel" data-fab-panel hidden>
      ${items.join("\n      ")}
    </div>
    <button class="dx-fab__main" type="button" data-fab-main
            aria-expanded="false" aria-label="Liên hệ">Liên hệ</button>
  </div>
`;
}

function footer() {
  /*
   * Bố cục 2 cột (học từ dreamlandvn.com): cột trái rộng gấp đôi (`2fr 1fr`).
   *
   * VÌ SAO KHÔNG 3 CỘT ĐỀU NHAU:
   *   3 cột `1fr 1fr 1fr` làm nội dung lệch — cột công ty 146 ký tự (trống nửa
   *   dưới), cột chính sách 8 dòng (cao gấp đôi). Footer trông rỗng và cao.
   *
   * Địa chỉ gộp 1 dòng "Showroom: A · B — Đồng Hới" thay vì lặp
   * "Đồng Hới, Quảng Trị" 4 lần như trước.
   */
  const policyLinks = POLICIES.map(
    (p) => `          <li><a href="/${p.slug}.html">${esc(p.title)}</a></li>`
  ).join("\n");

  const tax = SITE.company?.tax_id || "3100349022";
  const registered = SITE.company?.registered_address || "";
  const hotline = SITE.hotline || {};

  // Địa điểm: gộp tên đường, không lặp tên thành phố/tỉnh
  const locs = (SITE.locations || []).map((l) => ({
    kind: l.is_headquarters ? "Trụ sở" : "Showroom",
    short: l.name,
  }));

  return `  <footer class="dx-footer">
    <div class="dx-container">
      <div class="dx-footer__grid">
        <div class="dx-footer__brand-col">
          <div class="dx-footer__brand">
            <img class="dx-footer__logo" src="/assets/img/logo-diep-xuan.svg"
                 alt="" aria-hidden="true" width="32" height="32">
            <span>${esc(SITE.company?.name || "Công ty TNHH Điệp Xuân")}</span>
          </div>
          <p>GPĐKKD ${esc(tax)}</p>
          <p>Địa chỉ: ${esc(registered)}</p>
          <ul class="dx-footer__locs">
${(SITE.locations || [])
  .map(
    (l) =>
      `            <li><span class="dx-footer__loc-kind">${
        l.is_headquarters ? "Trụ sở" : "Showroom"
      }</span> ${esc(l.name)}</li>`
  )
  .join("\n")}
          </ul>
          <p>Hotline: <a href="tel:+84${phoneUrl(hotline.phone || "").replace(
            /^0/,
            ""
          )}">${esc(hotline.display || hotline.phone || "")}</a></p>
          <p>Zalo: ${(SITE.zalo || [])
            .map(
              (z) =>
                `<a href="https://zalo.me/${phoneUrl(z.phone)}" rel="noopener">${esc(
                  z.phone
                )}</a>`
            )
            .join(" · ")}</p>
        </div>

        <nav class="dx-footer__policy" aria-label="Chính sách và hỗ trợ">
          <h2 class="dx-footer__title">Chính sách &amp; hỗ trợ</h2>
          <ul class="dx-footer__policy-list">
${policyLinks}
          </ul>
        </nav>
      </div>

      <div class="dx-footer__bottom">
        <p>&copy; <span data-current-year>2026</span> ${esc(
          SITE.company?.name || "Công ty TNHH Điệp Xuân"
        )}. Bảo lưu mọi quyền.</p>
      </div>
    </div>
  </footer>

${contactFab()}`;
}


function productIndexPage(products, categories) {
  const byBrand = {};
  for (const p of products) byBrand[p.brand] = (byBrand[p.brand] || 0) + 1;

  const brands = BRAND_ORDER.filter((b) => byBrand[b]).map((b) => ({
    id: b,
    label: BRAND_LABEL[b],
    count: byBrand[b],
  }));

  // Danh mục dùng chung tên: gộp theo tên, đếm số SP
  const catCount = new Map();
  for (const p of products) {
    for (const name of p.categories) catCount.set(name, (catCount.get(name) || 0) + 1);
  }
  const cats = [...catCount.entries()]
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], "vi"))
    .map(([name, count]) => ({ name, count }));

  const brandChips = brands
    .map(
      (b) =>
        `<button class="dx-chip" type="button" data-filter-brand="${b.id}">${esc(
          b.label
        )} <span class="dx-chip__count">${b.count}</span></button>`
    )
    .join("\n          ");

  const catChips = cats
    .slice(0, 24)
    .map(
      (c) =>
        `<button class="dx-chip" type="button" data-filter-cat="${esc(c.name)}">${esc(
          c.name
        )} <span class="dx-chip__count">${c.count}</span></button>`
    )
    .join("\n          ");

  const jsonLd = `  <script type="application/ld+json">
  {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    "name": "Danh mục sản phẩm — Điệp Xuân",
    "url": "${SITE_URL}/san-pham/",
    "mainEntity": {
      "@type": "ItemList",
      "numberOfItems": ${products.length}
    }
  }
  </script>
`;

  return `${head({
    title: `Sản phẩm — ${products.length} sản phẩm chăn ga gối đệm | Điệp Xuân`,
    desc: `Danh mục ${products.length} sản phẩm chăn ga gối đệm DreamLand và Everon do Công ty TNHH Điệp Xuân phân phối tại Quảng Bình, Quảng Trị.`,
    canonical: "/san-pham/",
    extra: jsonLd,
  })}
<body>
${header("/san-pham/")}

  <main id="main">
    <section class="dx-section">
      <div class="dx-container">
        <h1 class="dx-h2">Sản phẩm</h1>
        <p class="dx-subtitle">
          ${products.length} sản phẩm chăn ga gối đệm từ DreamLand và Everon.
          Giá và thông tin lấy trực tiếp từ website từng nhãn hàng.
        </p>

        <div class="dx-filters">
          <div class="dx-filters__group">
            <span class="dx-filters__label">Nhãn hàng</span>
            <div class="dx-chips">
              <button class="dx-chip is-active" type="button" data-filter-brand="">Tất cả <span class="dx-chip__count">${products.length}</span></button>
              ${brandChips}
            </div>
          </div>
          <div class="dx-filters__group">
            <span class="dx-filters__label">Danh mục</span>
            <div class="dx-chips">
              <button class="dx-chip is-active" type="button" data-filter-cat="">Tất cả</button>
              ${catChips}
            </div>
          </div>
          <div class="dx-filters__row">
            <div class="dx-filters__group">
              <label class="dx-filters__label" for="dx-search">Tìm sản phẩm</label>
              <input class="dx-form__input dx-search" id="dx-search" type="search"
                     placeholder="Nhập tên hoặc mã sản phẩm…" data-search autocomplete="off">
            </div>
            <div class="dx-filters__group">
              <label class="dx-filters__label" for="dx-sort">Sắp xếp</label>
              <select class="dx-form__input dx-select" id="dx-sort" data-sort>
                <option value="">Mặc định</option>
                <option value="price-asc">Giá thấp → cao</option>
                <option value="price-desc">Giá cao → thấp</option>
                <option value="name-asc">Tên A → Z</option>
              </select>
            </div>
          </div>
        </div>

        <p class="dx-result-count" data-result-count>${products.length} sản phẩm</p>

        <div class="dx-product-grid" data-product-grid>
          <p class="dx-loading">Đang tải sản phẩm…</p>
        </div>

        <p class="dx-empty" data-empty hidden>Không tìm thấy sản phẩm phù hợp.</p>

        <noscript>
          <div class="dx-alert">
            Danh sách sản phẩm cần JavaScript để tải. Vui lòng bật JavaScript,
            hoặc xem sản phẩm tại
            <a href="https://dreamlandvn.com/danh-muc/">DreamLand</a> và
            <a href="https://everon.site/danh-muc.html">Everon</a>.
          </div>
        </noscript>
      </div>
    </section>
  </main>

${footer()}
  ${siteScripts()}
</body>
</html>
`;
}

/** Trang chi tiết một sản phẩm — đầy đủ gallery, biến thể, Zalo, SP liên quan. */
function productDetailPage(p, related) {
  // Chỉ dùng giá gốc (xem withOriginalPrice) — không còn giá gạch ngang.
  const price = p.price ? vnd(p.price.amount) : "Liên hệ";

  // --- Gallery: ảnh bìa + ảnh phụ, mỗi ảnh có nút chọn ---
  const allImages = [p.cover, ...(p.gallery || [])].filter(Boolean);
  const sz = imgSize(p);
  const mainImg = allImages[0]
    ? `        <img class="dx-gallery__main" src="${esc(allImages[0])}" alt="${esc(p.name)}"
             width="${sz.w}" height="${sz.h}" data-gallery-main decoding="async">`
    : `        <div class="dx-gallery__main dx-gallery__main--empty">Không có ảnh</div>`;

  const thumbs = allImages.length > 1
    ? `        <div class="dx-gallery__thumbs" data-gallery-thumbs>
${allImages
  .map(
    (src, i) => `          <button class="dx-thumb${i === 0 ? " is-active" : ""}" type="button"
                  data-gallery-src="${esc(src)}"
                  aria-label="Ảnh ${i + 1}">
            <img src="${esc(src)}" alt="" width="88" height="88" loading="lazy" decoding="async">
          </button>`
  )
  .join("\n")}
        </div>`
    : "";

  // --- Biến thể: chọn được, cập nhật giá + SKU + Zalo ---
  let variantBox = "";
  if (p.variants.length > 1) {
    const sizes = [...new Set(p.variants.map((v) => v.size).filter(Boolean))];
    const types = [...new Set(p.variants.map((v) => v.setType).filter(Boolean))];

    const dataJson = esc(
      JSON.stringify(
        p.variants.map((v) => ({
          sku: v.sku,
          size: v.size,
          type: v.setType,
          price: v.price ? v.price.amount : null,
        }))
      )
    );

    variantBox = `        <div class="dx-variants" data-variants data-variant-data="${dataJson}">
          ${
            sizes.length > 0
              ? `<span class="dx-variants__label">Kích thước</span>
          <div class="dx-chips" data-variant-group="size">
${sizes
  .map(
    (s, i) =>
      `            <button class="dx-chip${i === 0 ? " is-active" : ""}" type="button" data-variant-value="${esc(
        s
      )}">${esc(s)}</button>`
  )
  .join("\n")}
          </div>`
              : ""
          }
          ${
            types.length > 0
              ? `<span class="dx-variants__label">Loại</span>
          <div class="dx-chips" data-variant-group="type">
${types
  .map(
    (t, i) =>
      `            <button class="dx-chip${i === 0 ? " is-active" : ""}" type="button" data-variant-value="${esc(
        t
      )}">${esc(t)}</button>`
  )
  .join("\n")}
          </div>`
              : ""
          }
          <p class="dx-variants__picked" data-variant-picked>
            Đang chọn: <strong data-variant-label>${esc(
              [p.variants[0].size, p.variants[0].setType].filter(Boolean).join(", ") || p.variants[0].sku
            )}</strong>
          </p>
        </div>`;
  }

  // --- Bảng phân loại đầy đủ (dự phòng khi không có JS) ---
  const variantTable = p.variants.length
    ? `<h2 class="dx-h3">Phân loại</h2>
        <div class="dx-table-wrap">
        <table>
          <thead>
            <tr><th scope="col">Mã</th><th scope="col">Kích thước</th><th scope="col">Loại</th><th scope="col">Giá</th></tr>
          </thead>
          <tbody>
${p.variants
  .map(
    (v) => `            <tr>
              <td>${esc(v.sku)}</td>
              <td>${esc(v.size || "—")}</td>
              <td>${esc(v.setType || "—")}</td>
              <td>${v.price ? vnd(v.price.amount) : "—"}</td>
            </tr>`
  )
  .join("\n")}
          </tbody>
        </table>
        </div>`
    : "";

  // --- Thông số ---
  const attrs = [];
  if (p.material) attrs.push(["Chất liệu", p.material]);
  if (p.pattern) attrs.push(["Hoa văn", p.pattern]);
  if (p.colors && p.colors.length) attrs.push(["Màu", p.colors.join(", ")]);
  if (p.originCountry) attrs.push(["Xuất xứ", p.originCountry]);
  if (p.categories.length) attrs.push(["Danh mục", p.categories.join(", ")]);
  attrs.push(["Mã sản phẩm", p.sku]);

  const attrTable = `<table class="dx-attrs">
            <tbody>
${attrs
  .map(
    ([k, v]) =>
      `              <tr><th scope="row">${esc(k)}</th><td>${esc(v)}</td></tr>`
  )
  .join("\n")}
            </tbody>
          </table>`;

  // --- Nút liên hệ: Zalo + hotline ---
  const zaloButtons = (SITE.zalo || [])
    .map(
      (z) =>
        `<a class="dx-btn dx-btn--zalo" href="${esc(
          zaloUrl(z.phone, zaloMessage(p, p.variants[0]))
        )}" rel="noopener" data-zalo-btn data-zalo-phone="${esc(z.phone)}">${esc(z.label)}</a>`
    )
    .join("\n              ");

  const hotline = SITE.hotline
    ? `<a class="dx-btn dx-btn--ghost" href="tel:+84${phoneUrl(SITE.hotline.phone).replace(
        /^0/,
        ""
      )}">Gọi ${esc(SITE.hotline.display || SITE.hotline.phone)}</a>`
    : "";

  // --- Sản phẩm liên quan ---
  const relatedHtml = related.length
    ? `        <section class="dx-related">
          <h2 class="dx-h3">Sản phẩm cùng danh mục</h2>
          <div class="dx-product-grid">
${related
  .map(
    (r) => `            <article class="dx-pcard">
              <a class="dx-pcard__link" href="/san-pham/${encodeURIComponent(r.key)}/">
${
  r.cover
    ? `                <div class="dx-pcard__media">
                  <img class="dx-pcard__bg" src="${esc(r.cover)}" alt="" aria-hidden="true" loading="lazy" decoding="async">
                  <img class="dx-pcard__img" src="${esc(r.cover)}" alt="${esc(
        r.name
      )}" width="${imgSize(r).w}" height="${imgSize(r).h}" loading="lazy" decoding="async">
                </div>`
    : `                <div class="dx-pcard__media"><div class="dx-pcard__img--empty" aria-hidden="true"></div></div>`
}
                <div class="dx-pcard__body">
                  <span class="dx-pcard__brand">${esc(BRAND_LABEL[r.brand])}</span>
                  <h3 class="dx-pcard__name">${esc(r.name)}</h3>
                  <span class="dx-pcard__meta"><span class="dx-pcard__price">${
                    r.price ? vnd(r.price.amount) : "Liên hệ"
                  }</span></span>
                </div>
              </a>
            </article>`
  )
  .join("\n")}
          </div>
        </section>`
    : "";

  // --- JSON-LD: Product + BreadcrumbList ---
  const canonicalPath = `/san-pham/${encodeURIComponent(p.key)}/`;
  const jsonLdProduct = `  <script type="application/ld+json">
  {
    "@context": "https://schema.org",
    "@type": "Product",
    "name": ${JSON.stringify(p.name)},
    "sku": ${JSON.stringify(p.sku)},
    "brand": { "@type": "Brand", "name": ${JSON.stringify(BRAND_LABEL[p.brand])} },
    "url": "${SITE_URL}${canonicalPath}"${
    allImages.length ? `,\n    "image": ${JSON.stringify(allImages.slice(0, 4))}` : ""
  }${
    p.price
      ? `,\n    "offers": {
      "@type": "Offer",
      "price": ${p.price.amount},
      "priceCurrency": "VND",
      "availability": "https://schema.org/InStock",
      "url": ${JSON.stringify(p.sourceUrl)}
    }`
      : ""
  }
  }
  </script>
  <script type="application/ld+json">
  {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    "itemListElement": [
      { "@type": "ListItem", "position": 1, "name": "Trang chủ", "item": "${SITE_URL}/" },
      { "@type": "ListItem", "position": 2, "name": "Sản phẩm", "item": "${SITE_URL}/san-pham/" },
      { "@type": "ListItem", "position": 3, "name": ${JSON.stringify(p.name)}, "item": "${SITE_URL}${canonicalPath}" }
    ]
  }
  </script>
`;

  return `${head({
    title: `${p.name} — ${BRAND_LABEL[p.brand]} | Điệp Xuân`,
    desc: `${p.name} (${p.sku}) — ${extraDesc(p)}. Giá ${price}. Phân phối bởi Công ty TNHH Điệp Xuân tại Quảng Bình, Quảng Trị.`,
    canonical: canonicalPath,
    ogType: "product",
    extra: jsonLdProduct,
  })}
<body>
${header("/san-pham/")}

  <main id="main">
    <section class="dx-section">
      <div class="dx-container">
        <nav class="dx-breadcrumb" aria-label="Đường dẫn">
          <a href="/">Trang chủ</a> ›
          <a href="/san-pham/">Sản phẩm</a> ›
          <span>${esc(p.name)}</span>
        </nav>

        <div class="dx-detail">
          <div class="dx-gallery" data-gallery>
${mainImg}
${thumbs}
          </div>

          <div class="dx-detail__info">
            <p class="dx-detail__brand">${esc(BRAND_LABEL[p.brand])}</p>
            <h1 class="dx-detail__title">${esc(p.name)}</h1>

            <p class="dx-detail__price" data-price-display>
              <strong data-price-amount>${price}</strong>
            </p>

${variantBox}

            ${attrTable}

            <div class="dx-cta">
              ${zaloButtons}
              ${hotline}
            </div>

            <p class="dx-detail__note">
              Giá và tình trạng lấy từ
              <a href="${esc(p.sourceUrl)}" rel="noopener">${esc(BRAND_LABEL[p.brand])}</a>.
              Vui lòng kiểm tra lại trước khi mua.
            </p>
          </div>
        </div>

        ${variantTable}
        ${relatedHtml}
      </div>
    </section>
  </main>

${footer()}
  ${siteScripts()}
</body>
</html>
`;
}

/** Trang chính sách — render từ dữ liệu trong policies.mjs. */
function policyPage(pol) {
  const parts = [];

  if (pol.notice) {
    parts.push(`        <div class="dx-alert dx-alert--spaced">${esc(pol.notice)}</div>`);
  }

  if (pol.locations) {
    parts.push(
      `        <div class="dx-grid dx-grid--spaced">
${(SITE.locations || [])
  .map(
    (l) => `          <article class="dx-card">
            <p class="dx-card__role">${esc(l.role || (l.is_headquarters ? "Trụ sở" : "Showroom"))}</p>
            <h2 class="dx-card__title">${esc(l.name)}</h2>
            <p class="dx-card__text">${esc(l.address)}</p>
            <p class="dx-card__text">Giờ mở cửa: ${esc(l.hours || "")}</p>
            <p class="dx-card__link"><a href="tel:+84${phoneUrl(l.phone).replace(/^0/, "")}">${esc(
      l.phone
    )}</a></p>
            ${l.note ? `<p class="dx-card__note">${esc(l.note)}</p>` : ""}
          </article>`
  )
  .join("\n")}
        </div>`
    );
  }

  if (pol.faq) {
    parts.push(
      `        <div class="dx-prose dx-prose--spaced">
${pol.faq
  .map(
    (f) => `          <h2>${esc(f.q)}</h2>
          <p>${esc(f.a)}</p>`
  )
  .join("\n")}
        </div>`
    );
  }

  if (pol.sections) {
    parts.push(
      `        <div class="dx-prose dx-prose--spaced">
${pol.sections
  .map((s) => {
    const out = [`          <h2>${esc(s.h)}</h2>`];
    if (s.table) {
      out.push(`          <table>
            <thead><tr>${s.table.head.map((h) => `<th scope="col">${esc(h)}</th>`).join("")}</tr></thead>
            <tbody>
${s.table.rows
  .map((r) => `              <tr>${r.map((c) => `<td>${esc(c)}</td>`).join("")}</tr>`)
  .join("\n")}
            </tbody>
          </table>`);
    }
    if (s.steps) {
      out.push(`          <ol>
${s.steps.map((x) => `            <li>${esc(x)}</li>`).join("\n")}
          </ol>`);
    }
    if (s.body) {
      out.push(`          <ul>
${s.body.map((x) => `            <li>${esc(x)}</li>`).join("\n")}
          </ul>`);
    }
    return out.join("\n");
  })
  .join("\n")}
        </div>`
    );
  }

  return `${head({
    title: `${pol.title} — Điệp Xuân`,
    desc: pol.desc,
    canonical: `/${pol.slug}.html`,
  })}
<body>
${header("")}

  <main id="main">
    <section class="dx-section">
      <div class="dx-container">
        <h1 class="dx-h2">${esc(pol.title)}</h1>
        <p class="dx-subtitle">${esc(pol.intro)}</p>
${parts.join("\n")}
      </div>
    </section>
  </main>

${footer()}
  ${siteScripts()}
</body>
</html>
`;
}

function extraDesc(p) {
  const bits = [];
  if (p.material) bits.push(p.material);
  if (p.categories.length) bits.push(p.categories.slice(0, 2).join(", "));
  if (p.variants.length) bits.push(`${p.variants.length} phân loại`);
  return bits.length ? bits.join(" · ") : "chăn ga gối đệm chính hãng";
}

async function main() {
  console.log("Tính hash asset…");
  ASSET = await buildAssetHashes();
  console.log(`  css=${ASSET.css} main=${ASSET.main} products=${ASSET.products} featured=${ASSET.featured}`);

  console.log("Đọc dữ liệu…");
  const catalog = JSON.parse(await readFile(path.join(SRC, "data", "catalog.json"), "utf8"));
  // Chỉ dùng giá gốc — tắt chiết khấu. Xem pickOriginalPrice() phía trên.
  const products = withOriginalPrice(catalog.products);

  const sitePath = path.join(SRC, "data", "site.json");
  SITE = existsSync(sitePath)
    ? JSON.parse(await readFile(sitePath, "utf8"))
    : {};
  console.log(
    `  site.json: ${(SITE.zalo || []).length} Zalo, ${(SITE.locations || []).length} showroom`
  );

  console.log(`Xoá output cũ: ${OUT}`);
  await rm(OUT, { recursive: true, force: true });
  await mkdir(OUT, { recursive: true });

  // Asset
  console.log("Copy assets…");
  await cp(path.join(SRC, "assets"), path.join(OUT, "assets"), { recursive: true });

  // .well-known/ (security.txt, …)
  const wellKnown = path.join(SRC, ".well-known");
  if (existsSync(wellKnown)) {
    await cp(wellKnown, path.join(OUT, ".well-known"), { recursive: true });
  }

  // Trang tĩnh: copy + gắn hash asset vào URL (để bust cache CDN)
  for (const f of ["index.html", "gioi-thieu.html", "lien-he.html", "404.html"]) {
    const from = path.join(SRC, f);
    if (!existsSync(from)) continue;
    let html = await readFile(from, "utf8");
    html = html
      .replace(/href="(\/?)assets\/css\/style\.css(\?v=[^"]*)?"/g,
        `href="${asset("css", "/assets/css/style.css")}"`)
      .replace(/src="(\/?)assets\/js\/main\.js(\?v=[^"]*)?"/g,
        `src="${asset("main", "/assets/js/main.js")}"`)
      .replace(/src="(\/?)assets\/js\/featured\.js(\?v=[^"]*)?"/g,
        `src="${asset("featured", "/assets/js/featured.js")}"`)
      .replace(/src="(\/?)assets\/js\/products\.js(\?v=[^"]*)?"/g,
        `src="${asset("products", "/assets/js/products.js")}"`);

    // Trang tĩnh trong src/ chỉ có main.js (+ featured.js ở trang chủ).
    // Nạp ĐỦ bộ script như mọi trang khác để SPA router chuyển sang trang
    // khác mà không cần tải script mới.
    // Xoá TẤT CẢ thẻ <script src> rồi chèn một lần duy nhất — nếu thay từng
    // thẻ rời rạc thì siteScripts() bị nhân bản.
    html = html.replace(/\s*<script src="[^"]+\.js[^"]*"><\/script>/g, "");
    html = html.replace("</body>", `  ${siteScripts()}\n</body>`);

    // Thay footer cũ (3 link) bằng footer chung (11 link + địa điểm + địa chỉ pháp nhân).
    // LÝ DO: 4 trang tĩnh trong src/ có footer viết tay riêng, thiếu 8 link chính sách.
    // Thay ở đây để mọi trang dùng CÙNG một footer, sửa 1 chỗ là đổi toàn site.
    html = html.replace(
      /<footer class="dx-footer">[\s\S]*?<\/footer>/,
      footer().split("\n\n${contactFab()}")[0] + "\n  "
    );

    // Chèn nút liên hệ nổi + script nếu chưa có
    if (!html.includes("data-contact-fab")) {
      html = html.replace("</body>", `${contactFab()}</body>`);
    }
    await writeFile(path.join(OUT, f), html);
  }

  // Danh sách sản phẩm
  console.log("Sinh trang danh sách…");
  await mkdir(path.join(OUT, "san-pham"), { recursive: true });
  await writeFile(
    path.join(OUT, "san-pham", "index.html"),
    productIndexPage(products, null)
  );

  // Trang chi tiết — kèm sản phẩm liên quan (cùng danh mục, khác sản phẩm hiện tại)
  console.log(`Sinh ${products.length} trang chi tiết…`);

  // Chỉ mục danh mục → danh sách sản phẩm, để tìm SP liên quan nhanh
  const byCategory = new Map();
  for (const p of products) {
    for (const c of p.categories) {
      if (!byCategory.has(c)) byCategory.set(c, []);
      byCategory.get(c).push(p);
    }
  }

  function relatedFor(p, limit = 4) {
    const seen = new Set([p.key]);
    const out = [];
    for (const c of p.categories) {
      for (const cand of byCategory.get(c) || []) {
        if (seen.has(cand.key)) continue;
        seen.add(cand.key);
        out.push(cand);
        if (out.length >= limit) return out;
      }
    }
    return out;
  }

  let i = 0;
  for (const p of products) {
    const dir = path.join(OUT, "san-pham", p.key);
    await mkdir(dir, { recursive: true });
    await writeFile(path.join(dir, "index.html"), productDetailPage(p, relatedFor(p)));
    if (++i % 200 === 0) process.stdout.write(`  ${i}/${products.length}\n`);
  }

  // Trang chính sách
  console.log(`Sinh ${POLICIES.length} trang chính sách…`);
  for (const pol of POLICIES) {
    await writeFile(path.join(OUT, `${pol.slug}.html`), policyPage(pol));
  }

  // Dữ liệu client cho bộ lọc
  console.log("Ghi data/catalog.json…");
  await mkdir(path.join(OUT, "data"), { recursive: true });
  /*
   * PAYLOAD 3 TẦNG (học từ everon.site)
   *
   * Trước đây: /data/products.json chứa mọi thứ cho 953 SP → tải hết ngay khi
   * mở danh mục, dù người dùng chỉ xem vài thẻ.
   *
   * Nay:
   *   1. data/catalog.json      — chỉ dữ liệu THẺ (tên, giá, ảnh, danh mục)
   *   2. data/product/<key>.json — chi tiết 1 SP (biến thể, mô tả, gallery)
   *   3. src/data/catalog.json   — bản đầy đủ, chỉ dùng lúc build
   *
   * Giữ tên `products.json` làm alias để không phá client cũ.
   */
  const clientData = products.map((p) => ({
    k: p.key,
    n: p.name,
    s: p.sku,
    b: p.brand,
    p: p.price ? p.price.amount : null,
    c: p.cover,
    w: p.coverWidth || null,
    h: p.coverHeight || null,
    cat: p.categories,
    v: p.variantCount,
  }));

  // Tầng 1: catalog nhẹ cho lưới + bộ lọc
  await writeFile(
    path.join(OUT, "data", "catalog.json"),
    JSON.stringify({
      generatedAt: catalog.generatedAt,
      count: clientData.length,
      products: clientData,
    })
  );

  // Tầng 2: chi tiết từng sản phẩm — chỉ tải khi mở trang chi tiết
  console.log("Ghi data/product/ (chi tiết từng SP)…");
  await mkdir(path.join(OUT, "data", "product"), { recursive: true });
  for (const p of products) {
    await writeFile(
      path.join(OUT, "data", "product", `${p.key}.json`),
      JSON.stringify({
        key: p.key,
        name: p.name,
        sku: p.sku,
        brand: p.brand,
        brandLabel: p.brandLabel,
        price: p.price,
        compareAtPrice: p.compareAtPrice,
        categories: p.categories,
        variants: p.variants,
        cover: p.cover,
        coverWidth: p.coverWidth,
        coverHeight: p.coverHeight,
        gallery: p.gallery,
        material: p.material,
        colors: p.colors,
        pattern: p.pattern,
        originCountry: p.originCountry,
        description: p.description,
        sourceUrl: p.sourceUrl,
      })
    );
  }

  // sitemap
  /*
   * `<lastmod>`: tín hiệu Google dùng để quyết định cào lại trang nào.
   * Trước đây thiếu hoàn toàn (0/965 URL) — everon có 459/459.
   *
   * Ngày lấy từ `generatedAt` của lần pull dữ liệu: nội dung sản phẩm chỉ
   * đổi khi dữ liệu nguồn đổi, nên đó là mốc "nội dung thay đổi" chính xác.
   * Trang tĩnh (giới thiệu, liên hệ, chính sách) đổi khi sửa file — dùng
   * ngày build.
   */
  const dataDate = (catalog.generatedAt || new Date().toISOString()).slice(0, 10);
  const buildDate = new Date().toISOString().slice(0, 10);

  const urls = [
    { loc: "/", pri: "1.0", freq: "monthly", lastmod: buildDate },
    { loc: "/san-pham/", pri: "0.9", freq: "weekly", lastmod: dataDate },
    { loc: "/gioi-thieu.html", pri: "0.8", freq: "yearly", lastmod: buildDate },
    { loc: "/lien-he.html", pri: "0.7", freq: "yearly", lastmod: buildDate },
    ...POLICIES.map((p) => ({
      loc: `/${p.slug}.html`,
      pri: "0.5",
      freq: "yearly",
      lastmod: buildDate,
    })),
    ...products.map((p) => ({
      loc: `/san-pham/${encodeURIComponent(p.key)}/`,
      pri: "0.6",
      freq: "monthly",
      lastmod: dataDate,
    })),
  ];
  const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls
  .map(
    (u) => `  <url>
    <loc>${SITE_URL}${u.loc}</loc>
    <lastmod>${u.lastmod}</lastmod>
    <changefreq>${u.freq}</changefreq>
    <priority>${u.pri}</priority>
  </url>`
  )
  .join("\n")}
</urlset>
`;
  await writeFile(path.join(OUT, "sitemap.xml"), sitemap);

  await writeFile(
    path.join(OUT, "robots.txt"),
    `User-agent: *
Allow: /

Disallow: /docs/

Sitemap: ${SITE_URL}/sitemap.xml
`
  );

  console.log(`\n✓ Xong. Output: site/ (${products.length + 1} trang sản phẩm)`);
}

main().catch((e) => {
  console.error("LỖI:", e);
  process.exit(1);
});
