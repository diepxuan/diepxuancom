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

const esc = (s) =>
  String(s ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

const vnd = (n) =>
  typeof n === "number" ? n.toLocaleString("vi-VN") + "₫" : "";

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
  const items = [
    ["index.html", "Trang chủ", "/"],
    ["gioi-thieu.html", "Giới thiệu", "/gioi-thieu.html"],
    ["san-pham/", "Sản phẩm", "/san-pham/"],
    ["lien-he.html", "Liên hệ", "/lien-he.html"],
  ];
  return `  <a class="dx-skip-link" href="#main">Bỏ qua điều hướng</a>

  <header class="dx-header">
    <div class="dx-container dx-header__inner">
      <a class="dx-logo" href="/index.html">
        <span class="dx-logo__mark" aria-hidden="true">ĐX</span>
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

function footer() {
  return `  <footer class="dx-footer">
    <div class="dx-container dx-footer__inner">
      <p>&copy; <span data-current-year>2026</span> Công ty TNHH Điệp Xuân. GPĐKKD 3100349022.</p>
      <ul class="dx-footer__links">
        <li><a href="/gioi-thieu.html">Giới thiệu</a></li>
        <li><a href="/san-pham/">Sản phẩm</a></li>
        <li><a href="/lien-he.html">Liên hệ</a></li>
      </ul>
    </div>
  </footer>

  <script src="${asset("main", "/assets/js/main.js")}"></script>`;
}

/** Trang danh sách sản phẩm có bộ lọc client-side. */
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
          <div class="dx-filters__group">
            <label class="dx-filters__label" for="dx-search">Tìm sản phẩm</label>
            <input class="dx-form__input dx-search" id="dx-search" type="search"
                   placeholder="Nhập tên hoặc mã sản phẩm…" data-search autocomplete="off">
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
  <script src="${asset("products", "/assets/js/products.js")}"></script>
</body>
</html>
`;
}

/** Trang chi tiết một sản phẩm. */
function productDetailPage(p) {
  const price = p.price ? vnd(p.price.amount) : "Liên hệ";
  const compare =
    p.compareAtPrice && p.price && p.compareAtPrice.amount > p.price.amount
      ? `<span class="dx-price__compare">${vnd(p.compareAtPrice.amount)}</span>`
      : "";

  const img = p.cover
    ? `        <img class="dx-detail__img" src="${esc(p.cover)}" alt="${esc(
        p.name
      )}" width="600" height="600" loading="lazy" decoding="async">`
    : `        <div class="dx-detail__img dx-detail__img--empty" aria-hidden="true">Không có ảnh</div>`;

  const variants = p.variants.length
    ? `<h2 class="dx-h3">Phân loại</h2>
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
        </table>`
    : "";

  const attrs = [];
  if (p.material) attrs.push(["Chất liệu", p.material]);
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

  const jsonLd = `  <script type="application/ld+json">
  {
    "@context": "https://schema.org",
    "@type": "Product",
    "name": ${JSON.stringify(p.name)},
    "sku": ${JSON.stringify(p.sku)},
    "brand": { "@type": "Brand", "name": ${JSON.stringify(
      BRAND_LABEL[p.brand]
    )} },
    "url": "${SITE_URL}/san-pham/${encodeURIComponent(p.key)}/"${
    p.cover ? `,\n    "image": ${JSON.stringify(p.cover)}` : ""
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
`;

  return `${head({
    title: `${p.name} — ${BRAND_LABEL[p.brand]} | Điệp Xuân`,
    desc: `${p.name} (${p.sku}) — ${extraDesc(p)}. Phân phối bởi Công ty TNHH Điệp Xuân tại Quảng Bình, Quảng Trị.`,
    canonical: `/san-pham/${encodeURIComponent(p.key)}/`,
    ogType: "product",
    extra: jsonLd,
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
          <div class="dx-detail__media">
${img}
          </div>

          <div class="dx-detail__info">
            <p class="dx-detail__brand">${esc(BRAND_LABEL[p.brand])}</p>
            <h1 class="dx-detail__title">${esc(p.name)}</h1>

            <p class="dx-detail__price">
              <strong>${price}</strong>
              ${compare}
            </p>

            ${attrTable}

            <p class="dx-detail__note">
              Giá và tình trạng lấy từ
              <a href="${esc(p.sourceUrl)}" rel="noopener">${esc(
    BRAND_LABEL[p.brand]
  )}</a>.
              Vui lòng kiểm tra lại trước khi mua.
            </p>

            <div class="dx-actions">
              <a class="dx-btn dx-btn--primary" href="${esc(
                p.sourceUrl
              )}" rel="noopener">Xem tại ${esc(BRAND_LABEL[p.brand])}</a>
              <a class="dx-btn dx-btn--ghost" href="/lien-he.html">Liên hệ showroom</a>
            </div>
          </div>
        </div>

        ${variants}
      </div>
    </section>
  </main>

${footer()}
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
  const products = catalog.products;

  console.log(`Xoá output cũ: ${OUT}`);
  await rm(OUT, { recursive: true, force: true });
  await mkdir(OUT, { recursive: true });

  // Asset
  console.log("Copy assets…");
  await cp(path.join(SRC, "assets"), path.join(OUT, "assets"), { recursive: true });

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
    await writeFile(path.join(OUT, f), html);
  }

  // Danh sách sản phẩm
  console.log("Sinh trang danh sách…");
  await mkdir(path.join(OUT, "san-pham"), { recursive: true });
  await writeFile(
    path.join(OUT, "san-pham", "index.html"),
    productIndexPage(products, null)
  );

  // Trang chi tiết
  console.log(`Sinh ${products.length} trang chi tiết…`);
  let i = 0;
  for (const p of products) {
    const dir = path.join(OUT, "san-pham", p.key);
    await mkdir(dir, { recursive: true });
    await writeFile(path.join(dir, "index.html"), productDetailPage(p));
    if (++i % 200 === 0) process.stdout.write(`  ${i}/${products.length}\n`);
  }

  // Dữ liệu client cho bộ lọc
  console.log("Ghi data/catalog.json…");
  await mkdir(path.join(OUT, "data"), { recursive: true });
  const clientData = products.map((p) => ({
    k: p.key,
    n: p.name,
    s: p.sku,
    b: p.brand,
    p: p.price ? p.price.amount : null,
    c: p.cover,
    cat: p.categories,
    v: p.variantCount,
  }));
  await writeFile(
    path.join(OUT, "data", "products.json"),
    JSON.stringify({ generatedAt: catalog.generatedAt, count: clientData.length, products: clientData })
  );

  // sitemap
  const urls = [
    { loc: "/", pri: "1.0", freq: "monthly" },
    { loc: "/san-pham/", pri: "0.9", freq: "weekly" },
    { loc: "/gioi-thieu.html", pri: "0.8", freq: "yearly" },
    { loc: "/lien-he.html", pri: "0.7", freq: "yearly" },
    ...products.map((p) => ({
      loc: `/san-pham/${encodeURIComponent(p.key)}/`,
      pri: "0.6",
      freq: "monthly",
    })),
  ];
  const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls
  .map(
    (u) => `  <url>
    <loc>${SITE_URL}${u.loc}</loc>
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
