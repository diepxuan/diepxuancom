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
│       ├── main.js         menu, năm footer, registry DXPage
│       ├── router.js       SPA router (chuyển trang không reload)
│       ├── prefetch.js     prefetch link nội bộ khi hover
│       ├── products.js     bộ lọc trang /san-pham/
│       ├── detail.js       gallery + biến thể chi tiết SP
│       ├── featured.js     sản phẩm nổi bật trang chủ
│       └── rank.js         xếp hạng + xoay vòng SP theo giờ UTC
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

## 3b. Dữ liệu công ty — `src/data/site.json`

Zalo, hotline, showroom, giờ mở cửa. Nguồn: `site.json` của dreamland và everon.

Dùng ở 3 chỗ:

| Nơi | Dùng gì |
|---|---|
| `build.mjs` → `contactFab()` | Nút liên hệ nổi, có ở mọi trang |
| `build.mjs` → `productDetailPage()` | Nút Zalo + hotline trên trang SP |
| `policies.mjs` → trang Hệ thống cửa hàng | Danh sách showroom |

Thêm/sửa showroom: sửa `site.json` → `node scripts/build.mjs`.

## 3c. Trang chính sách

8 trang sinh từ `scripts/policies.mjs` (dữ liệu có cấu trúc, không phải HTML):

| Trang | Nội dung |
|---|---|
| `chinh-sach-bao-hanh` | Phạm vi, trường hợp loại trừ, quy trình, chi phí |
| `chinh-sach-doi-tra` | Trường hợp, điều kiện, thời hạn, phí, các bước |
| `chinh-sach-van-chuyen` | Phạm vi, thời gian (bảng), phí, kiểm tra hàng |
| `chinh-sach-bao-mat` | Thu thập, mục đích, bảo vệ, quyền khách |
| `dieu-khoan-dich-vu` | Phạm vi, đặt hàng, giá, trách nhiệm |
| `huong-dan-mua-hang` | 5 bước đặt hàng, thanh toán |
| `cau-hoi-thuong-gap` | 8 câu hỏi |
| `he-thong-cua-hang` | 3 showroom từ `site.json` |

Sửa nội dung: sửa `policies.mjs` rồi build lại. Không sửa `site/*.html`.

## 3d. Chức năng trang chi tiết sản phẩm

| Chức năng | File | Cách hoạt động |
|---|---|---|
| Gallery | `detail.js` | Bấm thumbnail → đổi `src` ảnh chính, cập nhật `.is-active` |
| Chọn biến thể | `detail.js` | Đọc `data-variant-data` (JSON), lọc theo size+loại, cập nhật giá + Zalo message |
| Nút Zalo | `build.mjs` | Link `zalo.me/<phone>?text=<message>` soạn sẵn tên SP + biến thể |
| Hotline | `build.mjs` | `tel:+84...` |
| SP liên quan | `build.mjs` | 4 SP cùng danh mục, tính lúc build |
| Breadcrumb JSON-LD | `build.mjs` | `BreadcrumbList` 3 cấp |
| Nút liên hệ nổi | `main.js` + `build.mjs` | FAB đọc `site.json`, có ở mọi trang |
| Prefetch | `prefetch.js` | Hover link nội bộ → `<link rel=prefetch>` |
| SPA router | `router.js` | Click link nội bộ → fetch HTML đích → hoán đổi `<main>`, `pushState`. 5 bug dreamland đã tránh. Xem [SPA.md](SPA.md) |
| Re-init script trang | `main.js` `DXPage` | Router bắn `dx:navigate` → `DXPage.refresh()` gọi lại init của products/detail/featured |

**Mọi trang nạp cùng 7 script** (`siteScripts()` trong `build.mjs`, 57K / ~15K gzip)
để SPA chuyển trang không cần tải script mới. Mỗi script tự kiểm tra phần tử nó
cần tồn tại nên nạp ở trang không dùng vẫn an toàn. Script nạp trùng là lỗi
(`index.html` từng có 14 thẻ) — `check.mjs` `[9p]` chặn.

> Gallery và chọn biến thể **cần JS**. Không có JS vẫn xem được ảnh bìa và
> bảng phân loại đầy đủ (render tĩnh trong HTML).

## 3e. Ảnh sản phẩm — chống cắt ảnh

Ảnh hai site con có **tỉ lệ rất khác nhau**. Đo thực tế 927 ảnh bìa:

| Loại | Số lượng | Ví dụ |
|---|---|---|
| Dọc (ratio < 0,9) | **6** | `tp-12` 600×899 (0,67) |
| Vuông (0,9–1,1) | 890 | |
| Ngang (ratio > 1,1) | **31** | |

### Lỗi đã gặp (2026-12-12)

CSS dùng `aspect-ratio: 1/1` + `object-fit: cover` cho mọi ảnh → **ảnh dọc bị
cắt mất phần trên/dưới**. Ví dụ `dreamland-tp-12` (dọc 0,67) chỉ thấy phần giữa.

### Cách xử lý

| Chỗ | Trước | Sau |
|---|---|---|
| Card lưới (`.dx-pcard__img`) | `cover`, cắt ảnh | `contain` + **nền mờ** lấp khoảng trống |
| Ảnh chính (`.dx-gallery__main`) | `aspect-ratio: 1/1` + `cover` | Bỏ ép tỉ lệ, `height: auto`, `max-height: 640px`, `contain` |
| Thumbnail (`.dx-thumb img`) | `cover` | `contain` |

### Width/height thật trong HTML

`media[]` của hai site con **không có** `width`/`height`. `pull.mjs` đọc header
64 byte đầu của mỗi ảnh WebP để lấy kích thước thật (RIFF/VP8X/VP8/VP8L), lưu
vào `coverWidth`/`coverHeight`.

`build.mjs` dùng số đó cho `width`/`height` trong HTML và trong
`data/products.json` (khoá `w`, `h`) để JS render card cũng đúng.

> Không hardcode `600×600`. Đã gây lỗi: ảnh dọc 600×899 bị khai báo 600×600
> → trình duyệt giữ chỗ sai, layout nhảy khi ảnh tải xong.

### Nền mờ lấp khoảng trống

`contain` giữ trọn ảnh nhưng để trống hai bên với ảnh dọc/ngang. Kỹ thuật học
từ dreamlandvn.com (commit `7d9b385`): dùng **chính ảnh đó, phóng to + blur**
làm nền, nên không có khoảng trống và **không tải thêm request** (trình duyệt
dùng lại ảnh đã cache).

Cấu trúc:

```html
<div class="dx-pcard__media">
  <img class="dx-pcard__bg"  src="..." alt="" aria-hidden="true">  <!-- nền mờ -->
  <img class="dx-pcard__img" src="..." alt="Tên sản phẩm">          <!-- ảnh chính -->
</div>
```

| Element | CSS | Vai trò |
|---|---|---|
| `.dx-pcard__media` | `aspect-ratio: 1/1; overflow: hidden` | Khung vuông cố định — lưới đều hàng |
| `.dx-pcard__bg` | `object-fit: cover; blur(16px); opacity .35; scale(1.1)` | Nền lấp kín, `scale` để blur không lộ mép trong suốt |
| `.dx-pcard__img` | `object-fit: contain; z-index: 1` | Ảnh chính, giữ 100% |

> **Khác dreamland có chủ ý:** họ dùng `::before` + `background: var(--cover)`,
> phải set **inline style**. Repo này có CSP `style-src 'self'` nên inline style
> bị chặn. Dùng 2 thẻ `<img>` thay thế — cùng hiệu quả, không cần hạ CSP.
>
> Cũng không dùng `aspect-ratio: var(--ratio)` theo tỉ lệ thật của ảnh, vì
> phải set qua inline style và làm lưới so le (thẻ dọc cao hơn thẻ vuông).

### Chặn tái phạm

`scripts/check.mjs` mục `[9f]`:

- Mọi ảnh bìa phải có `coverWidth`/`coverHeight`
- HTML phải dùng đúng số đo (so 60 trang mẫu)
- `.dx-pcard__img` và `.dx-gallery__main` **không được** có `object-fit: cover`
- `[9k]`: `.dx-pcard__media` + `.dx-pcard__bg` tồn tại, nền dùng `blur()`,
  ảnh nền dùng `cover`, ảnh chính dùng `contain`, không inline style

## 3f. Payload 3 tầng

Học từ everon.site. Trước đây `/data/products.json` chứa mọi thứ cho 953 SP
và tải hết ngay khi mở danh mục.

| Tầng | File | Dung lượng | Khi nào tải |
|---|---|---|---|
| 1 | `data/catalog.json` | 238 KB / **26,6 KB gzip** | Mở danh mục — chỉ dữ liệu THẺ |
| 2 | `data/product/<key>.json` | 953 file, TB **5,2 KB** | Mở 1 trang chi tiết |
| 3 | `src/data/catalog.json` | 629 KB | Chỉ build, không phục vụ web |

Tầng 2 chứa: biến thể đầy đủ, gallery, mô tả, chất liệu, màu, xuất xứ.
Không cần tải nếu người dùng chỉ xem lưới.

## 3g. Xếp hạng và xoay vòng sản phẩm

`src/assets/js/rank.js` — học từ everon nhưng **khác một điểm quan trọng**.

### Điểm ưu tiên

| Tiêu chí | Điểm |
|---|---|
| Có ảnh | 3.0 |
| >1 biến thể | 2.0 |
| Có giá | 1.5 |
| Có danh mục | 0.5 |

### Xoay vòng theo giờ UTC

Seed = `hash(giờ_UTC + salt)`. Hệ quả:

| Tình huống | Kết quả |
|---|---|
| Cùng khung giờ | Mọi khách thấy **giống nhau** → cache CDN có tác dụng |
| Sang giờ khác | Thứ tự đổi → khách quay lại thấy nội dung "tươi" |
| Bấm F5 | Thứ tự **không đổi** → khách tìm lại được SP vừa thấy |

> **Vì sao không dùng mã năm trong SKU** như everon: diepxuan gộp 2 nhãn
> (DreamLand + Everon) với quy ước đặt mã khác nhau. Everon dùng `EPM24062`
> (có năm), DreamLand dùng `TP-12` (không có năm). Áp logic everon sẽ ưu tiên
> sai nhãn.

### Tải bất tận

`IntersectionObserver` với `rootMargin: 320px` — tự tải thêm 48 SP khi cuộn
gần cuối. Vẫn giữ nút "Xem thêm" làm dự phòng khi JS lỗi.

Khi người dùng chọn sắp xếp, **bỏ xếp hạng** và tôn trọng lựa chọn của họ.

## 3h. Accessibility

| Tính năng | File | Tác dụng |
|---|---|---|
| `:focus-visible` | `style.css` | Chỉ hiện vòng focus khi điều hướng bàn phím, không hiện khi bấm chuột |
| `prefers-reduced-motion` | `style.css` | Tắt animation/transition khi OS yêu cầu |

## 3i. Logo và favicon

**Logo chính thức của Điệp Xuân**: `src/assets/img/logo-diep-xuan.svg`

| Thuộc tính | Giá trị |
|---|---|
| Nguồn | Copy từ `diepxuan/dreamland` và `everon.site` (cùng một file, `md5` giống nhau) |
| Kích thước | 2.905 bytes, SVG vector |
| viewBox | `0 0 1989 1989` (vuông) |
| Hình vẽ | Chiếm 97% × 100% khung — không có khoảng trắng thừa |
| Màu | Nâu đỏ `#A83C12` |
| Bảo mật | 0 `<script>`, 0 event handler, 0 `foreignObject` |

Dùng ở 3 chỗ:

| Vị trí | Class | Kích thước |
|---|---|---|
| Header | `.dx-logo__img` | 40×40 |
| Footer | `.dx-footer__logo` | 32×32 |
| Favicon | `<link rel="icon">` + `apple-touch-icon` | — |

**Trước đây dùng monogram chữ "ĐX"** (class `.dx-logo__mark`, nền xanh, chữ trắng). Đã thay hoàn toàn bằng logo thật.

> Repo **chưa từng có** favicon.ico hay logo nào — không phải bị xoá. Kiểm tra lịch sử git: 0 file khớp `favicon|logo|*.ico|*.svg` trong mọi commit.

`/favicon.ico` vẫn trả 404 — không sao, vì đã có `<link rel="icon">` trỏ SVG. Trình duyệt hiện đại dùng link, không tự đoán `/favicon.ico`.

## 3j. Giá — chỉ dùng giá gốc, tắt chiết khấu

**Yêu cầu 2026-12-18: chỉ hiển thị giá gốc, không chiết khấu.**

Dữ liệu nguồn (2 site con) có 2 trường giá:

| Trường | Ý nghĩa | Ví dụ EST24033 |
|---|---|---|
| `price` | giá **sau** chiết khấu | 339.150₫ |
| `compare_at_price` | **giá gốc** (trước chiết khấu) | 399.000₫ |
| `discount_percent` | % giảm | 15% |

Đo thực tế: **188/953 SP** và **2.311/8.834 biến thể** có `compareAtPrice > price`.

**Cách làm:** chuẩn hoá tại **một điểm** — `withOriginalPrice()` trong
`build.mjs` lúc nạp `src/data/catalog.json`:

| Nơi tiêu thụ | Dùng giá gốc |
|---|---|
| Thẻ `/san-pham/`, SP liên quan | `p` = giá gốc |
| Tiêu đề trang chi tiết | `data-price-amount` = giá gốc |
| Biến thể (`data-variant-data`) | `price` = giá gốc |
| Bảng phân loại | cột Giá = giá gốc |
| JSON-LD `Offer.price` | giá gốc |
| Meta description ("Giá ...") | giá gốc |
| Sắp xếp giá | giá gốc |
| `data/product/<key>.json` | `price` = gốc, `compareAtPrice: null` |

Sau chuẩn hoá mọi `compareAtPrice` = `null` → không còn giá gạch ngang
(CSS `.dx-price__compare` đã xoá).

**Vì sao chuẩn hoá ở `build.mjs` chứ không sửa `pull.mjs`:** `pull.mjs` giữ
dữ liệu nguồn **lossless** (còn `compare_at_price`) để đối chiếu và để
sau này bật lại chiết khấu chỉ cần sửa `build.mjs`. Sửa ở 1 điểm, không
thể lệch giữa thẻ/chi tiết/JSON-LD/meta.

**Kiểm chứng:** `check.mjs` mục `[9q]` (8 assertion):
- output không còn `.dx-price__compare`
- CSS không còn rule
- `catalog.json` client không có trường compare
- `src/data/catalog.json` còn compare để đối chiếu
- giá output = `compareAtPrice` nguồn
- biến thể dùng giá gốc
- JSON-LD dùng giá gốc
- `data/product` có `compareAtPrice: null`

## 4. Bộ lọc sản phẩm (client-side)

Trang `/san-pham/` tải `/data/products.json` (228 KB, 953 SP) rồi lọc bằng JS:

| Bộ lọc | Cơ chế |
|---|---|
| Nhãn hàng | nút chip, `data-filter-brand` |
| Danh mục | nút chip, `data-filter-cat` |
| Tìm kiếm | input, debounce 200ms, khớp tên hoặc mã |
| Sắp xếp | `data-sort`: giá tăng/giảm, tên A→Z |
| Phân trang | 48 SP/lần, `IntersectionObserver` + nút dự phòng |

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
| Giá là giá gốc, không chiết khấu | Yêu cầu 2026-12-18 | `build.mjs` `withOriginalPrice()` — bật lại chiết khấu chỉ cần sửa 1 hàm |

---

*Đặc tả theo code tại 2026-12-12.*
