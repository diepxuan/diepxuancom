# Kiến trúc

Website tĩnh. Máy chủ web trả file có sẵn, không có ứng dụng phía server.

## 1. Mô hình: `src/` → `site/`

Học từ `diepxuan/dreamland` và `diepxuan/everon`. Mục đích: **phân biệt rõ
file sửa tay và file sinh tự động**.

```
src/                        NGUỒN — sửa tay
├── index.html              trang chủ
├── gioi-thieu.html
├── lien-he.html
├── 404.html
├── assets/
│   ├── css/style.css
│   └── js/
│       ├── main.js         menu, năm footer
│       ├── products.js     bộ lọc trang /san-pham/
│       └── featured.js     sản phẩm nổi bật trang chủ
└── data/
    ├── catalog.json        NGUỒN SỰ THẬT (953 SP, sinh bởi pull.mjs)
    ├── categories.json     140 danh mục
    └── product/<brand>/    cache chi tiết (gitignore, tải lại được)

scripts/
├── pull.mjs                tải dữ liệu từ 2 site con
└── build.mjs               sinh output

site/                       OUTPUT — nginx phục vụ, KHÔNG sửa tay
├── index.html ...          4 trang tĩnh
├── san-pham/index.html     danh sách + bộ lọc
├── san-pham/<key>/         953 trang chi tiết
├── data/products.json      dữ liệu nhẹ cho client (228 KB)
├── assets/                 copy từ src/
├── sitemap.xml             958 URL
└── robots.txt
```

**Quy tắc bất di bất dịch:** `site/` là output — **không sửa tay**.
Sửa `src/` rồi chạy `node scripts/build.mjs`.

> Tại sao output là `site/` chứ không phải `docs/` như dreamland/everon?
> Vì `docs/` trong repo này đã dành cho **tài liệu Markdown**. Nginx trỏ
> `root $MAGE_ROOT/site`.

## 2. Nguồn dữ liệu

Dữ liệu sản phẩm **không lưu trong repo** — tải từ hai site con:

| Nhãn hàng | Nguồn | Sản phẩm |
|---|---|---|
| DreamLand | `https://dreamlandvn.com/data/` | 516 |
| Everon | `https://everon.site/data/` | 437 |

Cả hai đều cho `access-control-allow-origin: *`, nên ảnh và JSON dùng được
cross-origin.

### Khác biệt quan trọng giữa hai nguồn

| | DreamLand | Everon |
|---|---|---|
| File chi tiết | `data/product/<id>.json` | `data/product/<SKU>.json` |
| Dạng key | chữ thường, gạch ngang (`tp-12`) | CHỮ HOA (`EPM24062`) |
| Ảnh cover | `cover-600.webp` | `cover.webp` |

> Đây là bẫy đã gặp: lần đầu chạy `pull.mjs` dùng `id` cho cả hai, Everon
> lỗi 433/437. Đã sửa bằng trường `detailKey` trong `SOURCES`.

## 3. Ảnh — dùng URL trực tiếp, không copy

267 MB ảnh gốc là quá lớn cho repo. Site **trỏ thẳng** tới ảnh trên site con:

```
https://dreamlandvn.com/assets/img/products/tp-12/cover-600.webp
https://everon.site/assets/img/products/epm24062/cover.webp
```

Đánh đổi:

| Được | Mất |
|---|---|
| Repo 962 KB thay vì 267 MB | Phụ thuộc site con còn sống |
| Deploy nhanh | Ảnh chậm hơn (khác origin) |
| Không cần sync ảnh | Nếu site con đổi cấu trúc ảnh, phải sửa `pull.mjs` |

CSP phải cho phép hai origin này trong `img-src` — xem `docs/SECURITY.md`.

## 4. Bộ lọc sản phẩm (client-side)

Trang `/san-pham/` tải `/data/products.json` (228 KB, 953 SP) rồi lọc bằng JS:

| Bộ lọc | Cơ chế |
|---|---|
| Nhãn hàng | nút chip, `data-filter-brand` |
| Danh mục | nút chip, `data-filter-cat` |
| Tìm kiếm | input, debounce 200ms, khớp tên hoặc mã |
| Phân trang | 60 SP/lần, nút "Xem thêm" |

Dữ liệu client rút gọn khoá để giảm dung lượng:

```
k=key  n=name  s=sku  b=brand  p=price  c=cover  cat=categories  v=variantCount
```

Không dùng thư viện ngoài. Toàn bộ ở `src/assets/js/products.js`.

## 5. Thêm sản phẩm / cập nhật dữ liệu

```bash
node scripts/pull.mjs     # tải lại từ 2 site (dùng cache, chỉ tải SP mới)
node scripts/build.mjs    # sinh lại site/
```

`pull.mjs` lưu cache ở `src/data/product/<brand>/` (đã gitignore). Chạy lại
nhanh; muốn tải mới hoàn toàn thì `rm -rf src/data/product`.

## 6. Quy ước

| Loại | Quy ước | Ví dụ |
|---|---|---|
| Key sản phẩm | `<brand>-<id>` | `dreamland-tp-12`, `everon-epm24062` |
| URL chi tiết | `/san-pham/<key>/` | luôn có `/` cuối |
| Class CSS | tiền tố `dx-` | `.dx-pcard__img` |
| Biến CSS | `--dx-*` | `--dx-primary` |
| Hook JS | `data-*` | `data-filter-brand` |

Key có prefix brand để tránh xung đột nếu hai site trùng id (hiện không trùng).

## 7. Giới hạn đã biết

| Giới hạn | Nguyên nhân | Hướng xử lý |
|---|---|---|
| Danh sách cần JS | Dữ liệu 228 KB không nhúng vào HTML | Có `<noscript>` dẫn sang site con |
| 26 SP không ảnh | Nguồn không có | Hiển thị ô trống có hoa văn |
| 71 SP không giá | Nguồn để giá 0 | Hiển thị "Liên hệ" |
| Không có giỏ hàng | Ngoài phạm vi site tổng | Mua qua site con hoặc showroom |
| Giá có thể lệch | Nguồn đổi mà chưa pull lại | Có ghi chú "kiểm tra tại site gốc" |

---

*Đặc tả theo code tại 2026-12-12.*
