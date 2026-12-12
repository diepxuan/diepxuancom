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
  check(urlCount === products.length + 4, `sitemap ${urlCount} URL = ${products.length} + 4 trang tĩnh`);

  const clientData = JSON.parse(await readFile(path.join(SITE, "data", "products.json"), "utf8"));
  check(clientData.count === products.length, `data/products.json đủ ${products.length} SP`);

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
