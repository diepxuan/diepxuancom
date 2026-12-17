#!/usr/bin/env node
/**
 * browser-check.mjs — kiểm chứng trên TRÌNH DUYỆT THẬT bằng Playwright.
 *
 * VÌ SAO CẦN: `check.mjs` kiểm tĩnh (HTML, CSS, link) nhưng KHÔNG bắt được:
 *   - JS lỗi lúc chạy (listener, DOM, fetch)
 *   - Menu mobile không mở
 *   - Bấm thumbnail không đổi ảnh
 *   - Chọn biến thể không đổi giá
 *   - FAB che nội dung
 *   - Layout vỡ ở viewport khác
 *
 * Đã chứng minh giá trị: lần đầu chạy bắt được `main.js` nạp 2 lần
 * (footer + trang tĩnh đều chèn) → menu mobile bật rồi tắt ngay.
 *
 * CÀI ĐẶT (một lần):
 *   npm install -g playwright
 *   playwright install --with-deps chromium
 *
 * CHẠY:
 *   node scripts/browser-check.mjs              # kiểm production
 *   node scripts/browser-check.mjs --local      # kiểm http://127.0.0.1:8000
 */

import { createRequire } from "node:module";
import { execSync } from "node:child_process";

const LOCAL = process.argv.includes("--local");
const BASE = LOCAL ? "http://127.0.0.1:8000" : "https://www.diepxuan.com";

/* Playwright cài global (CommonJS) — resolve qua npm root -g */
let chromium;
try {
  const globalRoot = execSync("npm root -g", { encoding: "utf8" }).trim();
  const require = createRequire(globalRoot + "/");
  ({ chromium } = require("playwright"));
} catch {
  console.error(
    "Chưa có Playwright. Cài:\n" +
      "  npm install -g playwright\n" +
      "  playwright install --with-deps chromium"
  );
  process.exit(1);
}

const fails = [];
function check(cond, msg) {
  console.log(`  ${cond ? "OK  " : "FAIL"} ${msg}`);
  if (!cond) fails.push(msg);
}

const browser = await chromium.launch({
  args: ["--no-sandbox", "--disable-dev-shm-usage"],
});

async function open(path, viewport = { width: 1280, height: 900 }) {
  const ctx = await browser.newContext({ viewport });
  const page = await ctx.newPage();
  await page.goto(BASE + path, { waitUntil: "networkidle", timeout: 30000 });
  await page.waitForTimeout(500);
  return { ctx, page };
}

/* --- 1. Footer desktop ------------------------------------------------- */

console.log(`\n[Footer desktop] ${BASE}`);
{
  const { ctx, page } = await open("/");
  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
  await page.waitForTimeout(300);

  const r = await page.evaluate(() => {
    const grid = document.querySelector(".dx-footer__grid");
    const c1 = document.querySelector(".dx-footer__brand-col")?.getBoundingClientRect();
    const c2 = document.querySelector(".dx-footer__policy")?.getBoundingClientRect();
    return {
      cols: grid ? grid.children.length : 0,
      ratio: c1 && c2 ? +(c1.width / c2.width).toFixed(2) : 0,
      policyLinks: document.querySelectorAll(".dx-footer__policy-list a").length,
      zalo: document.querySelectorAll('.dx-footer a[href*="zalo.me"]').length,
      phone: !!document.querySelector('.dx-footer a[href^="tel:"]'),
      locs: document.querySelectorAll(".dx-footer__locs li").length,
      longParas: [...document.querySelectorAll(".dx-footer__brand-col p")].filter((el) => {
        const lh = parseFloat(getComputedStyle(el).lineHeight);
        return Math.round(el.getBoundingClientRect().height / lh) > 3;
      }).length,
    };
  });

  check(r.cols === 2, `footer 2 cột (${r.cols})`);
  check(Math.abs(r.ratio - 2) < 0.15, `tỉ lệ 2:1 (${r.ratio})`);
  check(r.policyLinks === 8, `8 link chính sách (${r.policyLinks})`);
  check(r.zalo === 2, `2 Zalo là link (${r.zalo})`);
  check(r.phone, "hotline là link");
  check(r.locs === 3, `3 địa điểm (${r.locs})`);
  check(r.longParas === 0, `không đoạn nào wrap > 3 dòng (${r.longParas})`);
  await ctx.close();
}

/* --- 2. Footer + FAB mobile -------------------------------------------- */

console.log("\n[Footer + FAB mobile 390x844]");
{
  const { ctx, page } = await open("/", { width: 390, height: 844 });
  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
  await page.waitForTimeout(300);

  const r = await page.evaluate(() => {
    const fab = document.querySelector(".dx-fab__main")?.getBoundingClientRect();
    const cp = document.querySelector(".dx-footer__bottom p")?.getBoundingClientRect();
    const overlap = fab && cp
      ? !(fab.right < cp.left || fab.left > cp.right || fab.bottom < cp.top || fab.top > cp.bottom)
      : false;
    return { overlap };
  });
  check(!r.overlap, "FAB không che bản quyền (kiểm sau khi scroll)");
  await ctx.close();
}

/* --- 3. Menu mobile ---------------------------------------------------- */

console.log("\n[Menu mobile]");
{
  const { ctx, page } = await open("/", { width: 390, height: 844 });
  await page.locator(".dx-nav__toggle").click();
  await page.waitForTimeout(350);

  const opened = await page.evaluate(() => ({
    open: document.querySelector(".dx-nav__list").getAttribute("data-open"),
    display: getComputedStyle(document.querySelector(".dx-nav__list")).display,
    aria: document.querySelector(".dx-nav__toggle").getAttribute("aria-expanded"),
  }));
  check(opened.open === "true" && opened.display !== "none", `menu mở (${opened.display})`);
  check(opened.aria === "true", "aria-expanded = true");

  await page.locator(".dx-nav__toggle").click();
  await page.waitForTimeout(300);
  const closed = await page.evaluate(
    () => getComputedStyle(document.querySelector(".dx-nav__list")).display
  );
  check(closed === "none", `menu đóng lại (${closed})`);
  await ctx.close();
}

/* --- 4. Bộ lọc + tìm kiếm + sắp xếp ------------------------------------ */

console.log("\n[Lọc + tìm kiếm + sắp xếp]");
{
  const { ctx, page } = await open("/san-pham/");
  await page.waitForTimeout(600);

  const total = await page.locator("[data-result-count]").textContent();
  check(/953/.test(total), `mặc định 953 SP (${total.trim()})`);

  await page.locator('[data-filter-brand="dreamland"]').click();
  await page.waitForTimeout(700);
  const dl = await page.locator("[data-result-count]").textContent();
  check(/516/.test(dl), `lọc DreamLand = 516 (${dl.trim()})`);

  await page.locator('[data-filter-brand=""]').first().click();
  await page.waitForTimeout(600);
  await page.locator("[data-search]").fill("topper");
  await page.waitForTimeout(900);
  const n = await page.locator(".dx-pcard").count();
  check(n > 0, `tìm "topper" có kết quả (${n} card)`);

  await page.locator("[data-search]").fill("");
  await page.waitForTimeout(700);
  await page.locator("[data-sort]").selectOption("price-asc");
  await page.waitForTimeout(800);

  const nums = await page.evaluate(() =>
    [...document.querySelectorAll(".dx-pcard__price")]
      .slice(0, 8)
      .map((e) => Number(e.textContent.replace(/[^\d]/g, "")))
      .filter((n) => n > 0)
  );
  check(
    nums.every((v, i) => i === 0 || nums[i - 1] <= v),
    `sắp xếp giá tăng dần (${nums.slice(0, 4).join(", ")})`
  );
  await ctx.close();
}

/* --- 5. Trang chi tiết: gallery + biến thể ------------------------------ */

console.log("\n[Chi tiết SP: gallery + biến thể]");
{
  const { ctx, page } = await open("/san-pham/dreamland-tp-12/");

  const thumbs = await page.locator("[data-gallery-src]").count();
  if (thumbs > 1) {
    const before = await page.evaluate(
      () => document.querySelector("[data-gallery-main]").src
    );
    await page.locator("[data-gallery-src]").nth(1).click();
    await page.waitForTimeout(300);
    const after = await page.evaluate(
      () => document.querySelector("[data-gallery-main]").src
    );
    check(before !== after, `bấm thumbnail đổi ảnh (${thumbs} thumb)`);
  } else {
    console.log(`  SKIP gallery (chỉ ${thumbs} ảnh)`);
  }

  const variants = await page.locator("[data-variant-value]").count();
  if (variants > 1) {
    const before = await page.locator("[data-price-amount]").textContent();
    await page.locator("[data-variant-value]").nth(1).click();
    await page.waitForTimeout(300);
    const after = await page.locator("[data-price-amount]").textContent();
    check(
      before !== after,
      `chọn biến thể đổi giá (${before.trim()} → ${after.trim()})`
    );
  } else {
    console.log(`  SKIP biến thể (chỉ ${variants} lựa chọn)`);
  }

  const zalo = await page.locator("[data-zalo-btn]").count();
  check(zalo >= 1, `có nút Zalo (${zalo})`);
  await ctx.close();
}

/* --- 5b. SPA router ---------------------------------------------------- */

console.log("\n[SPA router]");
{
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  const page = await ctx.newPage();
  const spaErrors = [];
  page.on("pageerror", (e) => spaErrors.push(e.message.slice(0, 120)));
  page.on("console", (m) => {
    if (m.type() === "error" && !/cloudflareinsights|beacon\.min\.js/i.test(m.text()))
      spaErrors.push(m.text().slice(0, 120));
  });

  await page.goto(BASE + "/", { waitUntil: "networkidle", timeout: 30000 });

  // Đặt marker — nếu trang reload thì marker mất
  await page.evaluate(() => { window.__spaMarker = "KEEP"; });

  // Điều hướng bằng click link thật trong nav
  await page.click('a.dx-nav__link[href="/san-pham/"]');
  await page.waitForFunction(() => location.pathname === "/san-pham/", null, { timeout: 15000 });
  const marker = await page.evaluate(() => window.__spaMarker);
  check(marker === "KEEP", `chuyển trang không reload (marker=${marker})`);

  const hasRouter = await page.evaluate(() => !!window.__DXRouter);
  check(hasRouter, "router khởi động");

  // Nội dung trang mới được render (products.js re-init sau khi hoán đổi <main>)
  await page.waitForSelector("[data-product-grid] .dx-pcard", { timeout: 15000 });
  const cards = await page.locator("[data-product-grid] .dx-pcard").count();
  check(cards > 0, `products.js chạy lại sau điều hướng (${cards} thẻ)`);

  // Tiêu đề + nav active + đúng 1 <h1>
  const title = await page.title();
  check(title.startsWith("Sản phẩm"), `title cập nhật ("${title.slice(0, 30)}")`);

  const navCur = await page
    .locator('.dx-nav__link[aria-current="page"]')
    .getAttribute("href");
  check(navCur === "/san-pham/", `aria-current đúng (${navCur})`);

  const h1s = await page.locator("h1").count();
  check(h1s === 1, `đúng 1 <h1> sau điều hướng (${h1s})`);

  // Quay lại trang chủ: featured.js phải render lại
  await page.evaluate(() => window.__DXRouter.navigate(location.origin + "/"));
  await page.waitForFunction(() => location.pathname === "/", null, { timeout: 15000 });
  await page.waitForSelector("[data-featured-grid] .dx-pcard", { timeout: 15000 });
  const featured = await page.locator("[data-featured-grid] .dx-pcard").count();
  check(featured > 0, `featured.js chạy lại khi về trang chủ (${featured})`);

  // BUG 2 (dreamland): JSON-LD không tích luỹ — 6 lần điều hướng
  for (let i = 0; i < 6; i++) {
    await page.evaluate(() => window.__DXRouter.navigate(location.origin + "/san-pham/"));
    await page.waitForFunction(() => location.pathname === "/san-pham/", null, { timeout: 15000 });
    await page.evaluate(() =>
      window.__DXRouter.navigate(location.origin + "/chinh-sach-doi-tra.html")
    );
    await page.waitForFunction(() => location.pathname === "/chinh-sach-doi-tra.html", null, { timeout: 15000 });
  }
  const ld = await page.locator('script[type="application/ld+json"]').count();
  check(ld <= 1, `JSON-LD không tích luỹ sau 6 lần điều hướng (${ld} thẻ)`);

  // BUG 1 (dreamland): listener menu mobile không rò rỉ
  await page.setViewportSize({ width: 400, height: 800 });
  await page.goto(BASE + "/", { waitUntil: "networkidle", timeout: 30000 });
  for (let i = 0; i < 5; i++) {
    await page.evaluate(() => window.__DXRouter.navigate(location.origin + "/gioi-thieu.html"));
    await page.waitForFunction(() => location.pathname === "/gioi-thieu.html", null, { timeout: 15000 });
    await page.evaluate(() => window.__DXRouter.navigate(location.origin + "/"));
    await page.waitForFunction(() => location.pathname === "/", null, { timeout: 15000 });
  }
  await page.click(".dx-nav__toggle");
  const navOpen = await page.locator(".dx-nav__list").getAttribute("data-open");
  check(navOpen === "true", `menu mobile mở được sau 5 lần điều hướng (data-open=${navOpen})`);
  await page.click(".dx-nav__toggle");

  // BUG 5 (dreamland): menu mobile đang mở phải đóng khi chuyển trang
  await page.click(".dx-nav__toggle");
  const openBefore = await page.locator(".dx-nav__list").getAttribute("data-open");
  await page.click('.dx-nav__link[href="/san-pham/"]');
  await page.waitForFunction(() => location.pathname === "/san-pham/", null, { timeout: 15000 });
  const closedAfter = await page.locator(".dx-nav__list").getAttribute("data-open");
  const expAfter = await page.locator(".dx-nav__toggle").getAttribute("aria-expanded");
  check(
    openBefore === "true" && closedAfter === "false" && expAfter === "false",
    `menu mobile đóng sau khi chuyển trang (${openBefore}→${closedAfter})`
  );

  // BUG 4 (dreamland): hero không dính lại
  await page.evaluate(() => window.__DXRouter.navigate(location.origin + "/"));
  await page.waitForFunction(() => location.pathname === "/", null, { timeout: 15000 });
  const heroOnHome = await page.locator(".dx-hero").count();
  await page.evaluate(() => window.__DXRouter.navigate(location.origin + "/san-pham/"));
  await page.waitForFunction(() => location.pathname === "/san-pham/", null, { timeout: 15000 });
  const heroOnList = await page.locator(".dx-hero").count();
  check(heroOnHome === 1 && heroOnList === 0, `hero không dính sang trang khác (${heroOnHome}→${heroOnList})`);

  // Back/Forward
  await page.evaluate(() => history.back());
  await page.waitForFunction(() => location.pathname === "/", null, { timeout: 15000 });
  const afterBack = await page.evaluate(() => location.pathname);
  check(afterBack === "/", `Back đưa về trang chủ (${afterBack})`);

  check(spaErrors.length === 0, `SPA không lỗi JS (${spaErrors.length}${spaErrors.length ? ": " + spaErrors[0] : ""})`);
  await ctx.close();
}

/* --- 6. Không lỗi JS --------------------------------------------------- */

console.log("\n[Lỗi JS]");
{
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  const page = await ctx.newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message.slice(0, 120)));
  page.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text().slice(0, 120));
  });

  for (const p of ["/", "/san-pham/", "/san-pham/dreamland-tp-12/", "/he-thong-cua-hang.html"]) {
    await page.goto(BASE + p, { waitUntil: "networkidle", timeout: 30000 }).catch(() => {});
    await page.waitForTimeout(400);
  }

  // Cloudflare Insights bị CSP chặn — không phải lỗi của site
  const real = errors.filter((e) => !/cloudflareinsights|beacon\.min\.js/i.test(e));
  check(real.length === 0, `không lỗi JS thật (${real.length}${real.length ? ": " + real[0] : ""})`);

  const cf = errors.filter((e) => /cloudflareinsights/i.test(e));
  if (cf.length) {
    console.log(
      "  GHI CHÚ: Cloudflare tự chèn beacon analytics nhưng CSP 'script-src self' chặn.\n" +
        "           Không ảnh hưởng site. Muốn hết: tắt Cloudflare Web Analytics\n" +
        "           trong dashboard, hoặc thêm origin đó vào CSP."
    );
  }
  await ctx.close();
}

await browser.close();

console.log(`\n=== ${fails.length ? fails.length + " FAIL" : "TẤT CẢ PASS"} ===`);
fails.forEach((f) => console.log("  - " + f));
process.exit(fails.length ? 1 : 0);
