# Kiến trúc

Website tĩnh một tầng: máy chủ web trả file có sẵn, không có ứng dụng phía server.

## Mô hình tổng thể

```
Trình duyệt
    │  GET /san-pham.html
    ▼
Nginx (hoặc bất kỳ web server tĩnh)
    │  đọc file từ docroot
    ▼
/var/www/diepxuancom/san-pham.html  →  trả nguyên văn
    │
    ├─ assets/css/style.css
    └─ assets/js/main.js
```

Không có bước nào thực thi mã phía server. Không có PHP, Node, Python hay
database trong đường tải trang.

## Thành phần

| Thành phần | Vai trò | File |
|---|---|---|
| Trang | Nội dung tĩnh, mỗi trang một file HTML đầy đủ | `*.html` |
| Stylesheet | Toàn bộ giao diện, dùng CSS custom properties | `assets/css/style.css` |
| Script | Menu mobile, năm hiện tại ở footer, xử lý form | `assets/js/main.js` |
| SEO | `robots.txt`, `sitemap.xml` | root |
| Trang lỗi | Nội dung 404 | `404.html` |

## Quy ước đặt tên

| Loại | Quy ước | Ví dụ |
|---|---|---|
| Trang | chữ thường, không dấu, gạch ngang | `gioi-thieu.html` |
| Class CSS | tiền tố `dx-`, BEM rút gọn | `.dx-nav__link` |
| Biến CSS | tiền tố `--dx-` | `--dx-primary` |
| Thuộc tính JS hook | `data-*` | `data-contact-form` |
| Asset | thư mục theo loại | `assets/css/`, `assets/js/` |

Đặt tên file có dấu tiếng Việt là **không** dùng — gây lỗi URL encoding
và khó làm việc trên terminal.

## Vì sao mỗi trang là một file HTML đầy đủ

Site không có bước build và không có template engine, nên phần
header/footer/nav được **lặp lại** trong từng file. Đây là đánh đổi có chủ ý:

- **Được:** không cần toolchain, mở file là sửa được, deploy chỉ là copy file,
  không có gì để hỏng lúc build.
- **Mất:** sửa menu phải sửa ở tất cả các trang.

Khi số trang còn ít (hiện là 5), chi phí lặp lại thấp hơn chi phí dựng
toolchain. Nếu số trang vượt khoảng 15–20, nên chuyển sang trình sinh
tĩnh (xem mục dưới).

## Điểm cần sửa đồng bộ khi thêm trang

Vì không có template, khi thêm một trang mới phải cập nhật **tất cả** các vị trí sau:

| Vị trí | Việc cần làm |
|---|---|
| File HTML mới | Copy cấu trúc từ trang có sẵn |
| `<nav>` của **mọi** trang | Thêm `<li>` link mới |
| `<ul class="dx-footer__links">` của mọi trang | Thêm link nếu là trang chính |
| `aria-current="page"` | Đặt đúng trên trang hiện tại |
| `sitemap.xml` | Thêm `<url>` |
| `README.md` | Thêm vào bảng nội dung |

Đây là nguồn lỗi phổ biến nhất của mô hình này — dễ quên một trang.

## Asset

### CSS

Một file duy nhất `assets/css/style.css`, khoảng 7,9 KB. Không dùng
preprocessor, không dùng framework CSS ngoài.

Tổ chức theo thứ tự: biến → reset → layout → thành phần → trang trí.
Dùng CSS custom properties cho màu và kích thước, khai báo ở `:root`.

### JS

Một file duy nhất `assets/js/main.js`, khoảng 1,8 KB, vanilla ES5-compatible
trong IIFE. Không thư viện, không bundler.

Ba chức năng:

1. `setupNavToggle()` — bật/tắt menu trên màn hình hẹp, cập nhật `aria-expanded`.
2. `setupContactForm()` — chặn submit và hiện thông báo vì **chưa có backend**.
3. `setupCurrentYear()` — điền năm hiện tại vào `[data-current-year]`.

Script được nạp không có `defer` vì đặt ở cuối `<body>` và đã tự xử lý
trường hợp `document.readyState === "loading"`.

## Đường dẫn

Dùng **đường dẫn tương đối** cho asset và điều hướng trong các trang ở root:

```html
<link rel="stylesheet" href="assets/css/style.css">
<a href="san-pham.html">Sản phẩm</a>
```

Ngoại lệ: `404.html` dùng đường dẫn **tuyệt đối** (`/assets/css/style.css`)
vì nginx có thể phục vụ nó từ bất kỳ độ sâu URL nào.

`docs/` chứa file Markdown, được `robots.txt` chặn (`Disallow: /docs/`).
Các link `.md` trong trang HTML chỉ hữu ích khi xem trên GitHub, không render
thành trang web — đây là hạn chế đã biết.

## Giới hạn đã biết

| Giới hạn | Nguyên nhân | Hướng xử lý |
|---|---|---|
| Không có tìm kiếm | Không có backend/index | Chấp nhận, hoặc tích hợp dịch vụ search bên thứ ba |
| Không có giỏ hàng | Ngoài phạm vi site tĩnh | Cần ứng dụng riêng nếu muốn bán hàng |
| Form liên hệ không gửi được | Chưa nối dịch vụ nhận form | Nối Formspree/endpoint riêng, hoặc bỏ form |
| Header/footer lặp lại | Không có template engine | Chấp nhận, hoặc chuyển sang SSG |
| Link tới `docs/*.md` | Markdown không render trên web | Xem trên GitHub, hoặc bỏ link |

## Khi nào nên chuyển sang trình sinh tĩnh

Cân nhắc chuyển (Astro, Eleventy, Hugo) khi:

- Số trang vượt ~15–20, hoặc
- Cần nội dung lặp lại nhiều (danh mục sản phẩm, bài viết), hoặc
- Nhiều người cùng sửa và hay quên đồng bộ nav.

Khi đó cần thêm bước build và CI — đánh đổi ngược lại với mục tiêu
"không toolchain" hiện tại. Quyết định này **chưa** được đưa ra.

---

*Đặc tả theo code tại 2026-12-12.*
