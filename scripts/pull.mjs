#!/usr/bin/env node
/**
 * pull.mjs — tải dữ liệu sản phẩm từ hai site con về src/data/
 *
 * Nguồn:
 *   https://dreamlandvn.com/data/catalog.json      danh sách SP (nhẹ)
 *   https://dreamlandvn.com/data/categories.json   danh mục
 *   https://dreamlandvn.com/data/product/<id>.json chi tiết (biến thể, media)
 *   https://everon.site/...                        cùng cấu trúc
 *
 * Không tải ảnh. Ảnh dùng URL trực tiếp từ site gốc khi hiển thị,
 * để repo không phải chứa 267 MB.
 *
 * Chạy: node scripts/pull.mjs
 */

import { writeFile, mkdir, readFile } from "node:fs/promises";
import { existsSync } from "node:fs";
import path from "node:path";

const ROOT = path.resolve(import.meta.dirname, "..");
const DATA = path.join(ROOT, "src", "data");

const SOURCES = [
  {
    brand: "dreamland",
    label: "DreamLand",
    origin: "https://dreamlandvn.com",
    detailPath: (id) => `/san-pham/${id}/`,
    coverSize: "cover-600.webp",
    // DreamLand đặt tên file chi tiết theo id (chữ thường, có gạch ngang)
    detailKey: (p) => p.id,
  },
  {
    brand: "everon",
    label: "Everon",
    origin: "https://everon.site",
    detailPath: (id) => `/san-pham/${id}/`,
    coverSize: "cover.webp",
    // Everon đặt tên file chi tiết theo SKU (chữ hoa). id chỉ là sku viết thường.
    detailKey: (p) => p.sku || p.id,
  },
];

const CONCURRENCY = 12;

async function getJson(url, tries = 3) {
  for (let i = 1; i <= tries; i++) {
    try {
      const res = await fetch(url, { headers: { "user-agent": "diepxuan.com-build/1.0" } });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return await res.json();
    } catch (err) {
      if (i === tries) throw new Error(`${url}: ${err.message}`);
      await new Promise((r) => setTimeout(r, 400 * i));
    }
  }
}

async function mapLimit(items, limit, fn) {
  const out = new Array(items.length);
  let next = 0;
  const workers = Array.from({ length: Math.min(limit, items.length) }, async () => {
    while (true) {
      const i = next++;
      if (i >= items.length) return;
      out[i] = await fn(items[i], i);
    }
  });
  await Promise.all(workers);
  return out;
}

/** Chuẩn hoá giá về { amount, currency } hoặc null. */
function price(p) {
  if (!p || typeof p.amount !== "number" || p.amount <= 0) return null;
  return { amount: p.amount, currency: p.currency || "VND" };
}

/** Đổi src ảnh tương đối thành URL tuyệt đối trên site gốc. */
function absoluteCover(origin, media, preferred) {
  if (!Array.isArray(media)) return null;
  const cover = media.find((m) => m && m.role === "cover") || media[0];
  if (!cover || !cover.src) return null;
  const src = cover.src.startsWith("http")
    ? cover.src
    : `${origin}/${cover.src.replace(/^\/+/, "")}`;
  // Ưu tiên biến thể nhẹ hơn nếu có
  if (preferred && src.endsWith("cover.webp")) {
    return src.replace(/cover\.webp$/, preferred);
  }
  return src;
}

async function pullBrand(src) {
  process.stdout.write(`\n[${src.brand}] tải catalog + categories… `);
  const [catalogRaw, categoriesRaw] = await Promise.all([
    getJson(`${src.origin}/data/catalog.json`),
    getJson(`${src.origin}/data/categories.json`),
  ]);

  const list = Array.isArray(catalogRaw) ? catalogRaw : catalogRaw.products || [];
  const cats = Array.isArray(categoriesRaw) ? categoriesRaw : categoriesRaw.categories || [];
  const catBySlug = new Map(cats.map((c) => [c.slug || c.id, c]));

  console.log(`${list.length} SP, ${cats.length} danh mục`);

  // Chi tiết từng sản phẩm (biến thể + media). Có cache để chạy lại nhanh.
  const cacheDir = path.join(DATA, "product", src.brand);
  await mkdir(cacheDir, { recursive: true });

  let fetched = 0;
  let cached = 0;
  let failed = 0;

  const details = await mapLimit(list, CONCURRENCY, async (p) => {
    const key = src.detailKey(p);
    const file = path.join(cacheDir, `${key}.json`);
    if (existsSync(file)) {
      cached++;
      try {
        return JSON.parse(await readFile(file, "utf8"));
      } catch {
        /* cache hỏng thì tải lại */
      }
    }
    try {
      const d = await getJson(`${src.origin}/data/product/${encodeURIComponent(key)}.json`);
      await writeFile(file, JSON.stringify(d));
      fetched++;
      return d;
    } catch {
      failed++;
      return null;
    }
  });

  process.stdout.write(
    `  chi tiết: ${fetched} tải mới, ${cached} cache, ${failed} lỗi\n`
  );

  // Gộp thành danh sách chuẩn hoá
  const products = list.map((p, i) => {
    const d = details[i] || {};
    const catIds = p.category_ids || d.category_ids || [];
    const cover = absoluteCover(src.origin, d.media || [], src.coverSize);
    return {
      key: `${src.brand}-${p.id}`,
      brand: src.brand,
      brandLabel: src.label,
      id: p.id,
      sku: p.sku || d.sku || p.id,
      slug: p.slug || d.slug || p.id,
      name: p.name || d.name || p.id,
      price: price(p.price || d.price),
      compareAtPrice: price(p.compare_at_price || d.compare_at_price),
      categoryIds: catIds,
      categories: catIds.map((s) => catBySlug.get(s)?.name || s),
      variantCount: p.variant_count ?? (d.variants || []).length ?? 0,
      variants: (d.variants || []).map((v) => ({
        sku: v.sku,
        size: v.size || null,
        setType: v.set_type || null,
        price: price(v.price),
        compareAtPrice: price(v.compare_at_price),
        status: v.status || null,
      })),
      material: (d.attributes || p.attributes || {}).material || null,
      colors: (d.attributes || p.attributes || {}).colors || [],
      originCountry: (d.attributes || p.attributes || {}).origin || null,
      cover,
      sourceUrl: `${src.origin}/san-pham/${encodeURIComponent(src.detailKey(p))}/`,
    };
  });

  const outCats = cats.map((c) => ({
    id: c.slug || c.id,
    name: c.name,
    brand: src.brand,
    brandLabel: src.label,
    parentId: c.parent_id || null,
    group: c.group || null,
    count: c.product_count_on_source ?? null,
  }));

  return { products, categories: outCats, meta: { brand: src.brand, origin: src.origin } };
}

async function main() {
  await mkdir(path.join(DATA, "product"), { recursive: true });

  const results = [];
  for (const src of SOURCES) results.push(await pullBrand(src));

  const products = results.flatMap((r) => r.products);
  const categories = results.flatMap((r) => r.categories);

  // Thống kê nhanh để phát hiện bất thường
  const byBrand = {};
  for (const p of products) byBrand[p.brand] = (byBrand[p.brand] || 0) + 1;
  const noPrice = products.filter((p) => !p.price).length;
  const noCover = products.filter((p) => !p.cover).length;

  await writeFile(
    path.join(DATA, "catalog.json"),
    JSON.stringify(
      {
        generatedAt: new Date().toISOString(),
        sources: results.map((r) => r.meta),
        counts: { total: products.length, byBrand, noPrice, noCover },
        products,
      },
      null,
      0
    )
  );

  await writeFile(
    path.join(DATA, "categories.json"),
    JSON.stringify({ generatedAt: new Date().toISOString(), categories }, null, 0)
  );

  console.log(
    `\n✓ ${products.length} sản phẩm (${Object.entries(byBrand)
      .map(([b, n]) => `${b}: ${n}`)
      .join(", ")})`
  );
  console.log(`  không giá: ${noPrice} · không ảnh: ${noCover}`);
  console.log(`✓ ${categories.length} danh mục`);
  console.log(`  ghi: src/data/catalog.json, src/data/categories.json`);
}

main().catch((err) => {
  console.error("LỖI:", err.message);
  process.exit(1);
});
