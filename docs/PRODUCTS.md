# Cập nhật dữ liệu sản phẩm

Quy trình đồng bộ sản phẩm từ hai site con về diepxuan.com.

> **Giá (2026-12-18):** site chỉ dùng **giá gốc**, tắt chiết khấu.
> `pull.mjs` giữ dữ liệu nguồn **nguyên vẹn** (còn `price` = giá sau chiết khấu
> và `compare_at_price` = giá gốc); `build.mjs` (`withOriginalPrice()`) chọn
> giá gốc khi sinh `site/`. Sửa 1 chỗ, mọi nơi đều đổi. Xem
> [ARCHITECTURE.md §3j](ARCHITECTURE.md#3j-giá--chỉ-dùng-giá-gốc-tắt-chiết-khấu).

## 1. Hai lệnh chính

```bash
node scripts/pull.mjs     # tải dữ liệu từ dreamlandvn.com + everon.site
node scripts/build.mjs    # sinh ra site/
```

Không có dependency, không `npm install`. Chỉ cần Node ≥ 18.

## 2. `pull.mjs` làm gì

1. Tải `data/catalog.json` từ cả hai site (danh sách nhẹ).
2. Tải `data/categories.json` (140 danh mục).
3. Tải chi tiết từng sản phẩm — **có cache**.
4. Gộp thành `src/data/catalog.json` và `src/data/categories.json`.

### Cache

Chi tiết sản phẩm lưu ở `src/data/product/<brand>/` (đã gitignore).

| Tình huống | Hành vi |
|---|---|
| Chạy lại, dữ liệu không đổi | 953 cache, 0 tải mới — vài giây |
| Có sản phẩm mới ở nguồn | Chỉ tải sản phẩm chưa có |
| Cache hỏng / muốn tải mới | `rm -rf src/data/product` rồi chạy lại |

### Bẫy: DreamLand và Everon đặt tên file khác nhau

| | DreamLand | Everon |
|---|---|---|
| URL chi tiết | `/data/product/tp-12.json` | `/data/product/EPM24062.json` |
| Dạng key | id (chữ thường) | SKU (CHỮ HOA) |

Nếu dùng sai key, Everon trả 404 hàng loạt. Đã gặp: lần đầu 433/437 lỗi.
Script xử lý qua trường `detailKey` trong `SOURCES`:

```js
{ brand: "dreamland", detailKey: (p) => p.id }
{ brand: "everon",    detailKey: (p) => p.sku || p.id }
```

## 3. `build.mjs` làm gì

| Bước | Kết quả |
|---|---|
| Xoá `site/` | Tránh file cũ sót lại |
| Copy assets | `src/assets` → `site/assets` |
| Copy 4 trang tĩnh | index, gioi-thieu, lien-he, 404 |
| Sinh `/san-pham/index.html` | Danh sách + bộ lọc |
| Sinh 953 trang chi tiết | `site/san-pham/<key>/index.html` |
| Ghi `data/products.json` | 228 KB cho client |
| Sinh `sitemap.xml` | 958 URL |

Không dùng template engine ngoài — HTML dựng bằng template string trong
`build.mjs`. Deterministic: chạy lại cho cùng kết quả.

## 4. Quy trình đầy đủ khi cập nhật

```bash
# 1. Kiểm tra nguồn còn sống
curl -sI https://dreamlandvn.com/data/catalog.json | head -1
curl -sI https://everon.site/data/catalog.json | head -1

# 2. Tải dữ liệu
node scripts/pull.mjs

# 3. Xem thống kê — chú ý số lỗi phải là 0
#    "✓ 953 sản phẩm ... không giá: 71 · không ảnh: 26"

# 4. Sinh output
node scripts/build.mjs

# 5. Kiểm chứng
node scripts/check.mjs
```

## 5. Kiểm chứng bắt buộc

```bash
node scripts/check.mjs
```

Script kiểm: HTML parse, JSON-LD hợp lệ, không inline style/script (CSP),
không link nội bộ gãy, sitemap khớp số trang, ảnh có URL hợp lệ.

### Kiểm tra thủ công

```bash
python3 -m http.server 8000 --directory site
```

Mở `/san-pham/`, thử: lọc theo nhãn hàng, lọc theo danh mục, tìm kiếm,
bấm "Xem thêm", mở một trang chi tiết, kiểm tra ảnh hiển thị.

> Mở file `site/index.html` trực tiếp bằng `file://` **không** chạy được:
> dùng đường dẫn tuyệt đối `/assets/...` và `fetch('/data/...')`.

## 6. Thêm nhãn hàng mới (ví dụ WarmDream)

Khi WarmDream có `data/catalog.json` cùng cấu trúc:

```js
// scripts/pull.mjs — thêm vào SOURCES
{
  brand: "warmdream",
  label: "WarmDream",
  origin: "https://warmdream.diepxuan.com",
  coverSize: "cover.webp",
  detailKey: (p) => p.sku || p.id,   // kiểm tra thực tế trước
}
```

```js
// scripts/build.mjs — thêm nhãn
const BRAND_LABEL = { dreamland: "DreamLand", everon: "Everon", warmdream: "WarmDream" };
const BRAND_ORDER = ["dreamland", "everon", "warmdream"];
```

Rồi chạy lại `pull.mjs` + `build.mjs`. **Kiểm tra trước** WarmDream có thật
các endpoint `data/catalog.json` và `data/product/<key>.json` không — hiện
chưa xác nhận.

## 7. Sự cố thường gặp

| Hiện tượng | Nguyên nhân | Xử lý |
|---|---|---|
| Everon lỗi 404 hàng loạt | Dùng `id` thay vì `sku` | Sửa `detailKey` |
| `không ảnh` tăng vọt | Đổi cấu trúc thư mục ảnh ở nguồn | Kiểm tra URL ảnh thật |
| Trang danh sách trống | `fetch` lỗi hoặc CSP chặn | Mở DevTools → Console |
| Ảnh không hiện | CSP `img-src` thiếu origin | Sửa `magento-headers.conf` |
| `file://` không chạy | Đường dẫn tuyệt đối | Dùng HTTP server |

---

*Cập nhật: 2026-12-12*
