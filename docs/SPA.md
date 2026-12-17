# SPA router — chuyển trang không reload

> Triển khai: 2026-12-14. File: [src/assets/js/router.js](../src/assets/js/router.js).
> Học từ `diepxuan/dreamland/src/assets/js/router.js` (mục 3.2 README của họ).

## 1. Cách hoạt động

Click link nội bộ → `fetch()` HTML đích → hoán đổi `<main>` → `pushState`.
Không reload trang. **Progressive enhancement**: JS lỗi/tắt → chạy như MPA.

| Bước | Việc |
|---|---|
| 1 | `fetch(url, { credentials: "same-origin" })` (có cache `Map`) |
| 2 | `DOMParser` → lấy `<main>` + `<title>` + thẻ `<head>` quản lý |
| 3 | `applyHead()` — **xoá hết** thẻ cũ rồi thêm lại |
| 4 | `swapContent()` — `main.innerHTML = page.mainHTML` |
| 5 | `updateNav()` — `aria-current="page"` |
| 6 | `closeNavIfOpen()` — đóng menu mobile + FAB |
| 7 | `history.pushState()` + `announceFocus()` + `scrollTo(0,0)` |
| 8 | `reboot()` — bắn event `dx:navigate` → `DXPage.refresh()` |
| 9 | `document.dispatchEvent("dx:navigate", { path })` |

**Bỏ qua** (để trình duyệt xử lý bình thường): modifier key (`Ctrl`/`Meta`/`Shift`/
`Alt`), `target=_blank`, `download`, link ngoài origin, link asset (`.pdf`, `.zip`,
ảnh), hash-only trên cùng trang.

**Fallback**: `fetch` lỗi (404, network, HTML không có `<main>`) →
`location.href = url` → điều hướng thật. User không bao giờ kẹt.

## 2. 5 bug dreamland đã gặp và cách diepxuan tránh

Dreamland test bằng Chromium mới tìm ra — không phải đọc code. Xem README
dreamland mục 3.2.

| # | Bug dreamland | Nguyên nhân | Cách diepxuan tránh |
|---|---|---|---|
| 1 | **Rò rỉ listener** — 5 lần nav → 6 listener → menu không mở được | Header nằm ngoài `<main>`, không bị thay; `reboot()` gắn listener lại mỗi lần | **Không** gắn listener cho header trong router. `main.js` gắn 1 lần lúc boot, dùng event delegation. `check.mjs` `[9p]` kiểm tra |
| 2 | **JSON-LD tích luỹ** — 6 lần nav → 16 thẻ mâu thuẫn | `applyHead()` thêm thẻ mới, không xoá thẻ cũ | `MANAGED_SEL` xoá **hết** thẻ quản lý (cả JSON-LD tĩnh không có `id`) rồi thêm lại |
| 3 | **JSON-LD trùng ngay lần đầu** — 2 Product + 2 BreadcrumbList | Prerender ghi không kèm `id` → `upsertJsonLd` tạo thẻ mới thay vì cập nhật | clone nguyên thẻ `<head>` từ trang đích, không dùng `upsertJsonLd` |
| 4 | **Hero trang chủ dính** — sang trang SP vẫn thấy hero | Hero nằm **ngoài** `<main>` | Ở diepxuan, `.dx-hero` nằm **trong** `<main>` → swap là đủ |
| 5 | **Drawer mobile không đóng** — trang mới bị che, không cuộn | Trạng thái drawer nằm ngoài `<main>` | `closeNavIfOpen()` trong `navigate()`: `data-open=false`, FAB ẩn |

**Còn bug thứ 6 (a11y, ngoài 5)**: focus rơi về `<body>` sau điều hướng →
`announceFocus()` đưa focus về `<main>` (`tabindex="-1"` + `focus({preventScroll:true})`).
Chỉ chạy khi người dùng bấm, không khi Back/Forward.

## 3. Re-init script trang

Mọi trang nạp **cùng bộ 7 script** (57K, gzip ~15K):

```
main.js  prefetch.js  router.js  featured.js  rank.js  products.js  detail.js
```

Để SPA chuyển trang mà không tải script mới. Mỗi script tự kiểm tra phần tử
nó cần có tồn tại hay không — nạp ở trang khác vẫn an toàn:

| Script | Cần phần tử | Hàm đăng ký |
|---|---|---|
| `products.js` | `[data-product-grid]` | `DXPage.register("products", initProducts)` |
| `detail.js` | `[data-gallery]` / `[data-variants]` | `DXPage.register("detail", initDetail)` |
| `featured.js` | `[data-featured-grid]` | `DXPage.register("featured", loadFeatured)` |
| `rank.js` | — | export `window.DXRank`, không cần DOM |

`main.js` có registry:

```js
DXPage.register(name, init)   // thêm hàm vào danh sách
DXPage.refresh()               // gọi lại TẤT CẢ (dùng try/catch từng hàm)
```

Router bắn event `dx:navigate` → `main.js` gọi `DXPage.refresh()`.

**Lưu ý cho script mới**: state (biến trạng thái) phải khai báo lại trong `init`,
không cache phần tử DOM ở cấp module — `<main>` bị hoán đổi nên phần tử cũ
trở thành orphan.

## 4. Bug thật phát hiện trong quá trình làm

### Nav link tương đối → 404

Trước đây `header()` dùng href tương đối:

```html
<a class="dx-nav__link" href="gioi-thieu.html">Giới thiệu</a>
```

Từ `/san-pham/` link này resolve thành `/san-pham/gioi-thieu.html` → **404**.
Đo thật:

| URL | Kết quả |
|---|---|
| `/san-pham/gioi-thieu.html` | **404** |
| `/san-pham/lien-he.html` | **404** |
| `/gioi-thieu.html` | 200 |

Đã sửa thành tuyệt đối (`/gioi-thieu.html`) trong `header()` và 3 trang tĩnh
`src/index.html`, `src/gioi-thieu.html`, `src/lien-he.html`, cùng link trong
`<main>` trang chủ. `check.mjs` `[9p]` chặn tái phát.

## 5. Kiểm chứng

| Script | Nội dung | Kết quả |
|---|---|---|
| `node scripts/check.mjs` | Tĩnh (gồm `[9p]` router) | **29297 PASS / 0 FAIL** |
| `node scripts/browser-check.mjs` | Chromium thật (12 test SPA) | **TẤT CẢ PASS** |

12 test SPA:

| Test | Kiểm |
|---|---|
| Chuyển trang không reload | marker `window.__spaMarker` còn sau khi bấm link |
| Router khởi động | `window.__DXRouter` tồn tại |
| `products.js` chạy lại | 48 thẻ `.dx-pcard` sau khi vào `/san-pham/` |
| Title / `aria-current` / 1 `<h1>` | đúng |
| `featured.js` chạy lại | 8 thẻ khi về trang chủ |
| JSON-LD không tích luỹ | ≤ 1 thẻ sau 6 lần điều hướng |
| Menu mobile không rò rỉ | mở được sau 5 lần nav |
| Hero không dính | 1 thẻ `.dx-hero` ở trang chủ, 0 ở trang SP |
| Back/Forward | `history.back()` về trang chủ |
| Không lỗi JS | 0 lỗi |

Thử thủ công thêm: deep link trực tiếp, gallery sau SPA nav, chọn biến thể
sau SPA nav, lọc/tìm/xoá lọc/sắp xếp sau SPA nav, link ngoài, Ctrl+Meta click,
hash-only, URL 404, trang 404 trực tiếp.

## 6. Rủi ro còn lại

| Rủi ro | Mức | Ghi chú |
|---|---|---|
| Script trang mới quên đăng ký `DXPage` | Trung bình | Chuyển trang vào đó sẽ không render nếu script chỉ chạy one-shot |
| JSON-LD động dùng `id` khác nhau giữa trang | Thấp | Hiện router clone thẻ từ `<head>` đích |
| GitHub Pages deep link | Thấp | 954 trang đều là file thật nên 200 |
| Cache HTML cũ | Thấp | `fetch` không dùng cache key riêng; Cloudflare có cache |
| Router chạy trên trang 404 | Thấp | 404 nạp router nhưng không có `<main>` id khác → fallback |
