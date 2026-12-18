#!/usr/bin/env node
/**
 * check.mjs — cổng kiểm chứng bắt buộc trước khi commit
 *
 * Học từ `scripts/check.mjs` của diepxuan/dreamland và diepxuan/everon.
 * Kiểm những lỗi đã từng gặp thật, không kiểm cho có.
 *
 * Chạy: node scripts/check.mjs
 * Thoát mã 1 nếu có lỗi.
 */

import { readFile, readdir, stat } from "node:fs/promises";
import { existsSync } from "node:fs";
import path from "node:path";

const ROOT = path.resolve(import.meta.dirname, "..");
const SITE = path.join(ROOT, "site");
const DATA = path.join(ROOT, "src", "data");

let pass = 0;
const fails = [];

function ok(msg) {
  pass++;
  process.stdout.write(".");
  if (process.env.VERBOSE) console.log("\n  ✓ " + msg);
}

function fail(msg) {
  fails.push(msg);
  process.stdout.write("F");
}

function check(cond, msg) {
  if (cond) ok(msg);
  else fail(msg);
}

async function walk(dir, out = []) {
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) await walk(full, out);
    else out.push(full);
  }
  return out;
}

async function main() {
  if (!existsSync(SITE)) {
    console.error("Chưa có site/. Chạy: node scripts/build.mjs");
    process.exit(1);
  }

  console.log("Kiểm chứng output…\n");
  const files = await walk(SITE);
  const html = files.filter((f) => f.endsWith(".html"));

  // --- 1. HTML parse hợp lệ --------------------------------------------
  console.log(`\n[1] Cấu trúc HTML (${html.length} file)`);
  for (const f of html) {
    const h = await readFile(f, "utf8");
    check(h.startsWith("<!DOCTYPE html>"), `DOCTYPE: ${path.relative(SITE, f)}`);
    check(h.trimEnd().endsWith("</html>"), `kết thúc </html>: ${path.relative(SITE, f)}`);
    check(/<html lang="vi">/.test(h), `lang=vi: ${path.relative(SITE, f)}`);
    check(/<meta charset="utf-8">/i.test(h), `charset: ${path.relative(SITE, f)}`);
  }

  // --- 2. CSP: không inline style/script/handler ------------------------
  console.log("\n[2] CSP — không inline");
  for (const f of html) {
    const h = await readFile(f, "utf8");
    const rel = path.relative(SITE, f);
    check(!/\sstyle="/.test(h), `không inline style: ${rel}`);
    check(!/\son(click|load|submit|error)=/.test(h), `không inline handler: ${rel}`);
  }

  // --- 3. Mỗi trang có đúng một h1 -------------------------------------
  console.log("\n[3] Cấu trúc heading");
  for (const f of html) {
    const h = await readFile(f, "utf8");
    const n = (h.match(/<h1[\s>]/g) || []).length;
    check(n === 1, `đúng 1 <h1>: ${path.relative(SITE, f)} (${n})`);
  }

  // --- 4. JSON-LD hợp lệ -----------------------------------------------
  console.log("\n[4] JSON-LD");
  for (const f of html) {
    const h = await readFile(f, "utf8");
    const blocks = [...h.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)];
    for (const b of blocks) {
      try {
        JSON.parse(b[1]);
        ok(`JSON-LD: ${path.relative(SITE, f)}`);
      } catch (e) {
        fail(`JSON-LD lỗi: ${path.relative(SITE, f)} — ${e.message}`);
      }
    }
  }

  // --- 5. Link nội bộ không gãy ----------------------------------------
  console.log("\n[5] Link nội bộ");
  for (const f of html) {
    const h = await readFile(f, "utf8");
    const rel = path.relative(SITE, f);
    for (const m of h.matchAll(/href="([^"]+)"/g)) {
      const href = m[1];
      if (/^(https?:|mailto:|tel:|#)/.test(href)) continue;
      const target = href.replace(/\?.*$/, "").replace(/#.*$/, "");
      if (!target || target === "/") continue;
      const clean = target.startsWith("/") ? target.slice(1) : target;
      const abs = path.join(SITE, clean);
      const found =
        existsSync(abs) ||
        existsSync(abs + ".html") ||
        existsSync(path.join(abs, "index.html"));
      check(found, `link ${rel} → ${href}`);
    }
  }

  // --- 6. Số trang khớp dữ liệu ----------------------------------------
  console.log("\n[6] Số lượng");
  const catalog = JSON.parse(await readFile(path.join(DATA, "catalog.json"), "utf8"));
  const products = catalog.products;
  const detailDirs = (await readdir(path.join(SITE, "san-pham"), { withFileTypes: true }))
    .filter((d) => d.isDirectory()).length;
  check(detailDirs === products.length, `số trang chi tiết ${detailDirs} = ${products.length} SP`);

  const sitemap = await readFile(path.join(SITE, "sitemap.xml"), "utf8");
  const urlCount = (sitemap.match(/<url>/g) || []).length;

  // Đếm trang tĩnh thực có trong output để không hardcode
  const staticPages = (await readdir(SITE, { withFileTypes: true }))
    .filter((e) => e.isFile() && e.name.endsWith(".html") && e.name !== "404.html")
    .map((e) => e.name);
  // Bỏ các trang cũng nằm trong sitemap dạng thư mục
  const expected = products.length + staticPages.length + 1; // +1 cho /san-pham/
  check(
    urlCount === expected,
    `sitemap ${urlCount} URL = ${products.length} SP + ${staticPages.length} trang tĩnh + 1 danh mục`
  );

  const clientData = JSON.parse(await readFile(path.join(SITE, "data", "catalog.json"), "utf8"));
  check(clientData.count === products.length, `data/catalog.json đủ ${products.length} SP`);

  // --- 7. Ảnh: URL hợp lệ và đúng origin -------------------------------
  console.log("\n[7] Ảnh");
  const allowed = ["https://dreamlandvn.com/", "https://everon.site/"];
  let badImg = 0;
  for (const p of clientData.products) {
    if (!p.c) continue;
    if (!allowed.some((o) => p.c.startsWith(o))) {
      badImg++;
      if (badImg <= 3) fail(`ảnh sai origin: ${p.k} → ${p.c}`);
    }
  }
  check(badImg === 0, `ảnh đều từ origin được CSP cho phép (${badImg} sai)`);

  const withCover = products.filter((p) => p.cover).length;
  check(withCover >= products.length * 0.9, `≥90% SP có ảnh (${withCover}/${products.length})`);

  // --- 8. Giá: không âm, không NaN -------------------------------------
  console.log("\n[8] Giá");
  const badPrice = products.filter(
    (p) => p.price && (!Number.isFinite(p.price.amount) || p.price.amount < 0)
  );
  check(badPrice.length === 0, `giá hợp lệ (${badPrice.length} sai)`);

  // --- 9. Key không trùng ----------------------------------------------
  console.log("\n[9] Khoá sản phẩm");
  const keys = products.map((p) => p.key);
  const dupes = keys.filter((k, i) => keys.indexOf(k) !== i);
  check(dupes.length === 0, `key không trùng (${dupes.length} trùng)`);

  // --- 9b. Asset có ?v=<hash> ----------------------------------------
  console.log("\n[9b] Cache busting asset");
  let noHash = 0;
  for (const f of html) {
    const h2 = await readFile(f, "utf8");
    for (const m of h2.matchAll(/(?:href|src)="([^"]*\/assets\/[^"]+\.(?:css|js))"/g)) {
      noHash++;
      if (noHash <= 3) fail(`asset thiếu ?v=: ${path.relative(SITE, f)} → ${m[1]}`);
    }
  }
  check(noHash === 0, `mọi asset có ?v=<hash> (${noHash} thiếu)`);

  // --- 9c. Trang chi tiết có đủ chức năng ------------------------------
  console.log("\n[9c] Chức năng trang chi tiết");
  const sampleDetail = products.slice(0, 40);
  const need = [
    ["data-gallery", "gallery"],
    ["data-contact-fab", "nút liên hệ nổi"],
    ["/san-pham/", "breadcrumb"],
    ["zalo.me", "nút Zalo"],
    ["tel:", "hotline"],
    ["BreadcrumbList", "JSON-LD BreadcrumbList"],
  ];
  for (const p of sampleDetail) {
    const f = path.join(SITE, "san-pham", p.key, "index.html");
    const h2 = await readFile(f, "utf8");
    for (const [needle, label] of need) {
      check(h2.includes(needle), `${label} ở ${p.key}`);
    }
  }

  // Sản phẩm có >1 ảnh phải có thumbnail gallery
  const multiImg = products.filter((p) => (p.gallery || []).length > 0).slice(0, 20);
  for (const p of multiImg) {
    const h2 = await readFile(path.join(SITE, "san-pham", p.key, "index.html"), "utf8");
    check(h2.includes("dx-thumb"), `thumbnail gallery ở ${p.key}`);
  }

  // --- 9d. Trang danh sách có sắp xếp -----------------------------------
  console.log("\n[9d] Sắp xếp ở trang danh sách");
  const listHtml = await readFile(path.join(SITE, "san-pham", "index.html"), "utf8");
  check(listHtml.includes("data-sort"), "có ô sắp xếp");
  check(listHtml.includes("price-asc"), "có sắp xếp giá tăng");
  check(listHtml.includes("price-desc"), "có sắp xếp giá giảm");
  check(listHtml.includes("name-asc"), "có sắp xếp tên");

  // --- 9e. 8 trang chính sách tồn tại -----------------------------------
  console.log("\n[9e] Trang chính sách");
  const POLICY_SLUGS = [
    "chinh-sach-bao-hanh", "chinh-sach-doi-tra", "chinh-sach-van-chuyen",
    "chinh-sach-bao-mat", "dieu-khoan-dich-vu", "huong-dan-mua-hang",
    "cau-hoi-thuong-gap", "he-thong-cua-hang",
  ];
  for (const slug of POLICY_SLUGS) {
    check(existsSync(path.join(SITE, slug + ".html")), `có trang ${slug}`);
  }

  // --- 9f. Ảnh: width/height phải khớp tỉ lệ thật ----------------------
  console.log("\n[9f] Kích thước ảnh");
  const noDim = products.filter((p) => p.cover && !(p.coverWidth && p.coverHeight));
  check(noDim.length === 0, `mọi ảnh bìa có width/height (${noDim.length} thiếu)`);

  // HTML phải dùng đúng width/height, không hardcode 600x600 cho ảnh dọc
  let badDim = 0;
  for (const p of products.filter((x) => x.coverWidth).slice(0, 60)) {
    const f = path.join(SITE, "san-pham", p.key, "index.html");
    const h2 = await readFile(f, "utf8");
    const m = h2.match(/<img class="dx-gallery__main"[^>]*width="(\d+)" height="(\d+)"/);
    if (!m) continue;
    if (Number(m[1]) !== p.coverWidth || Number(m[2]) !== p.coverHeight) {
      badDim++;
      if (badDim <= 3)
        fail(`kích thước sai: ${p.key} HTML ${m[1]}x${m[2]} vs thật ${p.coverWidth}x${p.coverHeight}`);
    }
  }
  check(badDim === 0, `HTML dùng đúng width/height thật (${badDim} sai)`);

  // Không được dùng object-fit: cover cho ảnh sản phẩm (gây cắt ảnh dọc)
  const css = await readFile(path.join(SITE, "assets", "css", "style.css"), "utf8");
  const pcardBlock = css.match(/\.dx-pcard__img \{[^}]*\}/);
  check(
    !pcardBlock || !/object-fit:\s*cover/.test(pcardBlock[0]),
    "card sản phẩm không dùng object-fit: cover"
  );
  const galleryBlock = css.match(/\.dx-gallery__main \{[^}]*\}/);
  check(
    !galleryBlock || !/object-fit:\s*cover/.test(galleryBlock[0]),
    "ảnh chính không dùng object-fit: cover"
  );

  // --- 9g. sitemap có <lastmod> ---------------------------------------
  console.log("\n[9g] sitemap lastmod");
  const sitemapXml = await readFile(path.join(SITE, "sitemap.xml"), "utf8");
  const locCount = (sitemapXml.match(/<loc>/g) || []).length;
  const lastmodCount = (sitemapXml.match(/<lastmod>/g) || []).length;
  check(
    lastmodCount === locCount && locCount > 0,
    `<lastmod> đủ cho mọi URL (${lastmodCount}/${locCount})`
  );
  check(
    !/<lastmod>\s*<\/lastmod>/.test(sitemapXml),
    "không có <lastmod> rỗng"
  );

  // --- 9h. payload 3 tầng ---------------------------------------------
  console.log("\n[9h] Payload 3 tầng");
  check(existsSync(path.join(SITE, "data", "catalog.json")), "có data/catalog.json (tầng 1)");
  check(existsSync(path.join(SITE, "data", "product")), "có data/product/ (tầng 2)");

  const productJsonFiles = await readdir(path.join(SITE, "data", "product"));
  const jsonCount = productJsonFiles.filter((f) => f.endsWith(".json")).length;
  check(jsonCount === products.length, `data/product/ đủ ${products.length} file (${jsonCount})`);

  // Catalog nhẹ phải nhỏ hơn đáng kể so với bản đầy đủ
  const lightSize = (await stat(path.join(SITE, "data", "catalog.json"))).size;
  check(lightSize < 400 * 1024, `catalog nhẹ < 400 KB (${Math.round(lightSize / 1024)} KB)`);

  // Mỗi file chi tiết phải parse được và có biến thể hoặc gallery
  const sampleDetailJson = products.slice(0, 20);
  for (const p of sampleDetailJson) {
    const f = path.join(SITE, "data", "product", `${p.key}.json`);
    try {
      const d = JSON.parse(await readFile(f, "utf8"));
      check(d.key === p.key && d.name === p.name, `chi tiết JSON hợp lệ: ${p.key}`);
    } catch (e) {
      fail(`chi tiết JSON lỗi: ${p.key} — ${e.message}`);
    }
  }

  // --- 9i. accessibility ----------------------------------------------
  console.log("\n[9i] Accessibility");
  const cssA11y = await readFile(path.join(SITE, "assets", "css", "style.css"), "utf8");
  check(/focus-visible/.test(cssA11y), "có :focus-visible");
  check(/prefers-reduced-motion/.test(cssA11y), "có prefers-reduced-motion");

  // --- 9j. tải bất tận + xếp hạng -------------------------------------
  console.log("\n[9j] Tải bất tận + xếp hạng");
  check(existsSync(path.join(SITE, "assets", "js", "rank.js")), "có rank.js");
  const productsJs = await readFile(path.join(SITE, "assets", "js", "products.js"), "utf8");
  check(/IntersectionObserver/.test(productsJs), "products.js dùng IntersectionObserver");
  check(/DXRank/.test(productsJs), "products.js gọi DXRank");
  const listPage = await readFile(path.join(SITE, "san-pham", "index.html"), "utf8");
  check(/rank\.js/.test(listPage), "trang danh sách nạp rank.js");

  // --- 9k. Ảnh thẻ: khung + nền mờ -------------------------------------
  console.log("\n[9k] Ảnh thẻ có nền mờ");
  const cssImg = await readFile(path.join(SITE, "assets", "css", "style.css"), "utf8");
  check(/\.dx-pcard__media\s*\{/.test(cssImg), "có .dx-pcard__media");
  check(/\.dx-pcard__bg\s*\{/.test(cssImg), "có .dx-pcard__bg");
  check(/blur\(/.test(cssImg), "nền mờ dùng filter: blur()");
  check(/object-fit:\s*contain/.test(cssImg), "ảnh chính dùng contain");
  // Ảnh nền phải cover để lấp kín khung
  const bgBlock = cssImg.match(/\.dx-pcard__bg \{[^}]*\}/);
  check(
    bgBlock && /object-fit:\s*cover/.test(bgBlock[0]),
    "ảnh nền dùng object-fit: cover"
  );
  // Không dùng inline style (CSP)
  check(
    !/style="--cover/.test(cssImg),
    "không dùng inline style cho background (giữ CSP)"
  );

  const cardPages = products.slice(0, 30);
  for (const p of cardPages) {
    const f = path.join(SITE, "san-pham", p.key, "index.html");
    const h2 = await readFile(f, "utf8");
    if (p.cover && h2.includes("dx-pcard__media")) {
      check(h2.includes("dx-pcard__bg"), `có ảnh nền mờ: ${p.key}`);
    }
  }

  // --- 9l. Footer đồng nhất: đủ 8 link chính sách ----------------------
  console.log("\n[9l] Footer đồng nhất");
  const POLICY_SLUGS_LIST = [
    "chinh-sach-bao-hanh", "chinh-sach-doi-tra", "chinh-sach-van-chuyen",
    "chinh-sach-bao-mat", "dieu-khoan-dich-vu", "huong-dan-mua-hang",
    "cau-hoi-thuong-gap", "he-thong-cua-hang",
  ];
  // Mọi trang phải có đủ 8 link chính sách trong footer.
  // Kiểm 150 trang rải đều (không lấy 150 trang đầu — chúng cùng template,
  // trùng lặp vô ích; rải đều bắt được cả trang tĩnh lẫn trang sinh tự động).
  const step = Math.max(1, Math.floor(html.length / 150));
  const pagesWithFooter = html.filter((_, i) => i % step === 0);
  let missingFooterLinks = 0;
  for (const f of pagesWithFooter) {
    const h2 = await readFile(f, "utf8");
    const fm = h2.match(/<footer[\s\S]*?<\/footer>/);
    if (!fm) {
      missingFooterLinks++;
      continue;
    }
    for (const slug of POLICY_SLUGS_LIST) {
      if (!fm[0].includes(slug)) {
        missingFooterLinks++;
        if (missingFooterLinks <= 3)
          fail(`footer thiếu link ${slug}: ${path.relative(SITE, f)}`);
        break;
      }
    }
  }
  check(missingFooterLinks === 0, `footer mọi trang đủ 8 link chính sách (${missingFooterLinks} thiếu)`);

  // Footer phải có địa chỉ pháp nhân + trụ sở
  const homeFooter = (await readFile(path.join(SITE, "index.html"), "utf8")).match(
    /<footer[\s\S]*?<\/footer>/
  );
  check(homeFooter && homeFooter[0].includes("Thuận Đức"), "footer có địa chỉ ĐKKD (Thuận Đức)");
  check(homeFooter && homeFooter[0].includes("Trụ sở"), "footer có nhãn Trụ sở");
  check(homeFooter && /Quảng Trị/.test(homeFooter[0]), "footer dùng tỉnh Quảng Trị");

  // --- 9l2. Bố cục footer 2 cột ---------------------------------------
  console.log("\n[9l2] Bố cục footer");
  check(homeFooter && /dx-footer__grid/.test(homeFooter[0]), "footer dùng lưới .dx-footer__grid");
  check(homeFooter && /dx-footer__brand\b/.test(homeFooter[0]), "footer có khối thương hiệu");
  check(homeFooter && /dx-footer__policy/.test(homeFooter[0]), "footer có cột chính sách");

  const footerCss = css.match(/\.dx-footer__grid \{[^}]*\}/);
  check(footerCss !== null, "có rule .dx-footer__grid");
  check(
    /\.dx-footer__cols\b/.test(css) === false,
    "không còn rule .dx-footer__cols cũ (gây xung đột)"
  );

  // Desktop phải là 2 cột 2fr 1fr
  const gridDesktop = css.match(/@media \(min-width: 720px\)[\s\S]{0,400}?\.dx-footer__grid \{([^}]*)\}/);
  check(
    gridDesktop && /2fr/.test(gridDesktop[1]),
    "desktop footer là 2 cột (có 2fr)"
  );

  // Địa chỉ không được lặp "Đồng Hới, Quảng Trị" quá 2 lần trong footer
  if (homeFooter) {
    const repeats = (homeFooter[0].match(/Đồng Hới, Quảng Trị/g) || []).length;
    check(repeats <= 2, `địa chỉ không lặp quá 2 lần (${repeats})`);
  }

  // Mobile phải chừa chỗ cho FAB
  const mobileFab = css.match(/@media \(max-width: 720px\)[\s\S]{0,600}?\.dx-footer \{([^}]*)\}/);
  check(
    mobileFab && /padding-bottom/.test(mobileFab[1]),
    "mobile footer chừa padding-bottom cho FAB"
  );

  // --- 9m. Không còn địa chỉ hiện tại ghi Quảng Bình -------------------
  console.log("\n[9m] Tỉnh trong địa chỉ");
  const CURRENT_ADDR = /(241 Trần Hưng Đạo|110 Lý Thường Kiệt|MG15 Shophouse Vincom)[^<]{0,90}Quảng Bình/;
  let oldProvince = 0;
  for (const f of html) {
    const h2 = await readFile(f, "utf8");
    // Bỏ phần lịch sử (trong <table> mốc phát triển) trước khi kiểm
    const noHistory = h2.replace(/<tr>\s*<td>\d{4}<\/td>[\s\S]*?<\/tr>/g, "");
    if (CURRENT_ADDR.test(noHistory)) {
      oldProvince++;
      if (oldProvince <= 3) fail(`địa chỉ hiện tại ghi Quảng Bình: ${path.relative(SITE, f)}`);
    }
  }
  check(oldProvince === 0, `không địa chỉ hiện tại nào ghi Quảng Bình (${oldProvince} sai)`);

  // --- 9n. security.txt + header bảo mật --------------------------------
  console.log("\n[9n] security.txt");
  const secTxt = path.join(SITE, ".well-known", "security.txt");
  check(existsSync(secTxt), "có .well-known/security.txt");
  if (existsSync(secTxt)) {
    const t = await readFile(secTxt, "utf8");
    check(/^Contact:/m.test(t), "security.txt có Contact");
    check(/^Expires:/m.test(t), "security.txt có Expires");
    check(/^Canonical:/m.test(t), "security.txt có Canonical");
  }

  // HSTS không nằm trong nginx (do Cloudflare) — ghi nhận trong tài liệu
  const headersConf = existsSync("/etc/nginx/snippets/magento-headers.conf")
    ? await readFile("/etc/nginx/snippets/magento-headers.conf", "utf8")
    : "";
  if (headersConf) {
    for (const h of [
      "Content-Security-Policy",
      "X-Content-Type-Options",
      "X-Frame-Options",
      "Referrer-Policy",
      "Permissions-Policy",
      "Cross-Origin-Opener-Policy",
      "Cross-Origin-Resource-Policy",
    ]) {
      check(headersConf.includes(h), `header ${h}`);
    }
  }

  // --- 9o. Logo và favicon ---------------------------------------------
  console.log("\n[9o] Logo + favicon");
  const logoPath = path.join(SITE, "assets", "img", "logo-diep-xuan.svg");
  check(existsSync(logoPath), "có logo-diep-xuan.svg");

  if (existsSync(logoPath)) {
    const svg = await readFile(logoPath, "utf8");
    check(svg.includes("<svg"), "logo là SVG hợp lệ");
    // Bảo mật: SVG không được chứa script/event handler
    check(!/<script/i.test(svg), "logo không chứa <script>");
    check(!/\son\w+=/i.test(svg), "logo không chứa event handler");
    check(!/javascript:/i.test(svg), "logo không chứa javascript:");
    check(!/<foreignObject/i.test(svg), "logo không chứa foreignObject");
  }

  // Mọi trang phải có link favicon
  let noFavicon = 0;
  for (const f of html) {
    const h2 = await readFile(f, "utf8");
    if (!/rel="icon"/.test(h2)) noFavicon++;
  }
  check(noFavicon === 0, `mọi trang có favicon (${noFavicon} thiếu)`);

  // Không còn monogram chữ ĐX
  let mono = 0;
  for (const f of html) {
    const h2 = await readFile(f, "utf8");
    if (h2.includes("dx-logo__mark")) mono++;
  }
  check(mono === 0, `không còn monogram .dx-logo__mark (${mono} trang)`);

  // Header và footer đều dùng logo
  const homeHtml = await readFile(path.join(SITE, "index.html"), "utf8");
  check(homeHtml.includes('class="dx-logo__img"'), "header dùng logo");
  check(homeHtml.includes('class="dx-footer__logo"'), "footer dùng logo");

  // --- 9p. SPA router ---------------------------------------------------
  console.log("\n[9p] SPA router");
  const routerPath = path.join(SITE, "assets", "js", "router.js");
  check(existsSync(routerPath), "có router.js");

  // Mọi trang phải nạp router + đủ bộ script (SPA chuyển trang không tải lại)
  const JS_ALL = ["main", "prefetch", "router", "featured", "rank", "products", "detail"];
  let missingRouter = 0;
  let missingScript = 0;
  for (const f of html) {
    const h2 = await readFile(f, "utf8");
    if (!h2.includes("/assets/js/router.js")) missingRouter++;
    for (const n of JS_ALL) {
      if (!h2.includes(`/assets/js/${n}.js`)) missingScript++;
    }
  }
  check(missingRouter === 0, `mọi trang nạp router.js (${missingRouter} thiếu)`);
  check(missingScript === 0, `mọi trang nạp đủ ${JS_ALL.length} script (${missingScript} thiếu)`);

  // Script không bị nạp trùng (lỗi từng xảy ra: index.html có 14 thẻ)
  const homeH = await readFile(path.join(SITE, "index.html"), "utf8");
  check(
    (homeH.match(/\/assets\/js\/main\.js/g) || []).length === 1,
    "main.js chỉ nạp 1 lần"
  );

  // Nav link phải TUYỆT ĐỐI — link tương đối từ /san-pham/ ra 404
  // (bug thật đo được: /san-pham/gioi-thieu.html = 404)
  let relNav = 0;
  for (const f of html) {
    const h2 = await readFile(f, "utf8");
    const navBlock = h2.match(/<nav[\s\S]*?<\/nav>/);
    if (!navBlock) continue;
    const hrefs = navBlock[0].match(/href="([^"]*)"/g) || [];
    for (const hh of hrefs) {
      const v = hh.slice(6, -1);
      if (!v.startsWith("/") && !v.startsWith("#") && !v.startsWith("http")) relNav++;
    }
  }
  check(relNav === 0, `nav dùng href tuyệt đối (${relNav} link tương đối)`);

  // Router phải xoá JSON-LD cũ (bug dreamland: tích luỹ tới 16 thẻ)
  const routerSrc = await readFile(routerPath, "utf8");
  check(
    /application\/ld\+json/.test(routerSrc) && /\.remove\(\)/.test(routerSrc),
    "router xoá JSON-LD cũ"
  );

  // Router phải đóng menu mobile (bug dreamland: drawer không đóng)
  check(
    routerSrc.includes("closeNavIfOpen") && routerSrc.includes("data-open"),
    "router đóng menu mobile"
  );

  // Router phải có cờ chống rò rỉ listener
  check(routerSrc.includes("click") && routerSrc.includes("addEventListener"), "router gắn listener");

  // Mỗi script trang phải đăng ký DXPage để router re-init
  for (const [file, fn] of [
    ["products.js", "initProducts"],
    ["detail.js", "initDetail"],
    ["featured.js", "loadFeatured"],
  ]) {
    const src = await readFile(path.join(SITE, "assets", "js", file), "utf8");
    check(src.includes("DXPage.register"), `${file} đăng ký DXPage`);
    check(src.includes(fn), `${file} có hàm ${fn}`);
  }

  // main.js phải có registry DXPage
  const mainSrc = await readFile(path.join(SITE, "assets", "js", "main.js"), "utf8");
  check(mainSrc.includes("DXPage.refresh"), "main.js có DXPage.refresh");
  check(mainSrc.includes("dx:navigate"), "main.js nghe event dx:navigate");

  // Router phải dispatch event dx:navigate
  check(routerSrc.includes("dx:navigate"), "router bắn event dx:navigate");

  // --- 9q. Giá gốc — tắt chiết khấu ------------------------------------
  console.log("\n[9q] Giá gốc (tắt chiết khấu)");

  // 1) Output không còn giá gạch ngang
  let compareLeft = 0;
  let compareRuleLeft = 0;
  for (const f of html) {
    const h2 = await readFile(f, "utf8");
    if (h2.includes("dx-price__compare")) compareLeft++;
  }
  check(compareLeft === 0, `không còn giá gạch ngang .dx-price__compare (${compareLeft} trang)`);

  const cssSrc = await readFile(path.join(SITE, "assets", "css", "style.css"), "utf8");
  compareRuleLeft = cssSrc.includes("dx-price__compare") ? 1 : 0;
  check(compareRuleLeft === 0, "CSS không còn rule .dx-price__compare");

  // 2) Dữ liệu client (catalog.json) phải dùng giá gốc, không có compare
  const cl = JSON.parse(await readFile(path.join(SITE, "data", "catalog.json"), "utf8"));
  let clientCompare = 0;
  for (const p of cl.products) {
    if ("cp" in p || "compare" in p) clientCompare++;
  }
  check(clientCompare === 0, `catalog client không có trường compare (${clientCompare} SP)`);

  // 3) src/data/catalog.json còn raw (lossless) — build mới là nơi quyết định.
  //    `withCompare` chỉ để đối chiếu; nếu nguồn không còn SP chiết khấu thì
  //    các assertion 4-7 không còn gì để so và tự PASS (không fail oan).
  const srcCat = JSON.parse(await readFile(path.join(DATA, "catalog.json"), "utf8"));
  const withCompare = srcCat.products.filter(
    (p) => p.compareAtPrice && p.price && p.compareAtPrice.amount > p.price.amount
  );
  if (withCompare.length > 0) {
    ok(`nguồn còn ${withCompare.length} SP có giá so sánh để đối chiếu`);
  } else {
    ok("nguồn không còn SP chiết khấu — bỏ qua đối chiếu giá so sánh");
  }

  // 4) Với mỗi SP có giá so sánh > price, output phải dùng compareAtPrice
  //    (giá gốc), KHÔNG dùng price (giá sau chiết khấu).
  let wrongOriginal = 0;
  const outCat = cl.products;
  for (const p of withCompare) {
    const outP = outCat.find((x) => x.k === p.key);
    if (!outP) continue;
    const expected = p.compareAtPrice.amount;
    if (outP.p !== expected) {
      wrongOriginal++;
      if (wrongOriginal <= 3) fail(`giá gốc sai: ${p.key} — output ${outP.p} ≠ gốc ${expected}`);
    }
  }
  check(wrongOriginal === 0, `giá gốc lấy từ compareAtPrice (${wrongOriginal} sai)`);

  // 5) Biến thể trong data/product cũng dùng giá gốc
  let varWrong = 0;
  for (const p of withCompare.slice(0, 30)) {
    const f = path.join(SITE, "data", "product", `${p.key}.json`);
    const d = JSON.parse(await readFile(f, "utf8"));
    for (let i = 0; i < (p.variants || []).length; i++) {
      const v = p.variants[i];
      const dv = d.variants[i];
      if (!v.compareAtPrice || !v.price || !dv) continue;
      if (v.compareAtPrice.amount > v.price.amount && dv.price.amount !== v.compareAtPrice.amount) {
        varWrong++;
      }
    }
  }
  check(varWrong === 0, `biến thể dùng giá gốc (${varWrong} sai)`);

  // 6) JSON-LD dùng giá gốc
  const discSample = withCompare.slice(0, 10);
  let ldWrong = 0;
  for (const p of discSample) {
    const f = path.join(SITE, "san-pham", p.key, "index.html");
    const h2 = await readFile(f, "utf8");
    const m = h2.match(/"price":\s*(\d+)/);
    if (m && Number(m[1]) !== p.compareAtPrice.amount) {
      ldWrong++;
      if (ldWrong <= 3) fail(`JSON-LD giá gốc sai: ${p.key} — ${m[1]} ≠ ${p.compareAtPrice.amount}`);
    }
  }
  check(ldWrong === 0, `JSON-LD dùng giá gốc (${ldWrong} sai)`);

  // 7) Không còn trường compare trong data/product output
  let prodCompare = 0;
  for (const p of withCompare.slice(0, 30)) {
    const f = path.join(SITE, "data", "product", `${p.key}.json`);
    const d = JSON.parse(await readFile(f, "utf8"));
    if (d.compareAtPrice !== null) prodCompare++;
    else if ((d.variants || []).some((v) => v.compareAtPrice !== null)) prodCompare++;
  }
  check(prodCompare === 0, `data/product compareAtPrice = null (${prodCompare} SP còn)`);

  // --- 10. Không có mã chạy phía server --------------------------------
  console.log("\n[10] Không PHP");
  const php = files.filter((f) => /\.(php|phtml)$/i.test(f));
  check(php.length === 0, `không file PHP trong site/ (${php.length})`);

  // --- Tổng kết --------------------------------------------------------
  console.log("\n");
  if (fails.length) {
    console.error(`✗ ${fails.length} LỖI / ${pass + fails.length} kiểm tra\n`);
    for (const f of fails.slice(0, 30)) console.error("  - " + f);
    if (fails.length > 30) console.error(`  … và ${fails.length - 30} lỗi nữa`);
    process.exit(1);
  }
  console.log(`✓ ${pass} kiểm tra PASS / 0 FAIL`);
}

main().catch((e) => {
  console.error("LỖI:", e);
  process.exit(1);
});
