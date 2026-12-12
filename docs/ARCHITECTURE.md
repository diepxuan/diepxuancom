# Kiến trúc

Website tĩnh một tầng. Máy chủ web trả file có sẵn, không có ứng dụng phía server.

## 1. Mô hình tổng thể

```
Trình duyệt
    │  GET /san-pham.html
    ▼
Nginx
    │  try_files $uri $uri/ $uri.html
    ▼
/var/www/magento/san-pham.html  →  trả nguyên văn
    │
    ├─ assets/css/style.css
    └─ assets/js/main.js
```

Không có bước nào thực thi mã phía server.

## 2. Hệ sinh thái website

diepxuan.com là **site tổng**, không bán hàng. Mỗi nhãn hàng có site riêng:

| Site | Nội dung | Repo |
|---|---|---|
| `diepxuan.com` | Công ty, nhãn hàng, danh mục tổng hợp | repo này |
| `dreamlandvn.com` | 516 sản phẩm DreamLand | `diepxuan/dreamland` |
| `everon.site` | 437 sản phẩm Everon | `diepxuan/everon` |
| `warmdream.diepxuan.com` | Nhãn hàng WarmDream | `diepxuan/warmdream` |

Hai site con (dreamland, everon) dùng kiến trúc phức tạp hơn: **SPA + prerender**,
có script build, có `src/` ↔ `docs/`. Repo này **không** dùng mô hình đó — xem
mục 7 để biết khi nào nên chuyển.

## 3. Thành phần

| Thành phần | Vai trò | File |
|---|---|---|
| Trang | Nội dung tĩnh, mỗi trang một file HTML đầy đủ | `*.html` |
| Stylesheet | Toàn bộ giao diện, CSS custom properties | `assets/css/style.css` |
| Script | Menu mobile, năm hiện tại | `assets/js/main.js` |
| SEO | `robots.txt`, `sitemap.xml` | root |
| Trang lỗi | Nội dung 404 | `404.html` |

## 4. Quy ước đặt tên

| Loại | Quy ước | Ví dụ |
|---|---|---|
| Trang | chữ thường, không dấu, gạch ngang | `gioi-thieu.html` |
| Class CSS | tiền tố `dx-`, BEM rút gọn | `.dx-nav__link` |
| Biến CSS | tiền tố `--dx-` | `--dx-primary` |
| Hook JS | `data-*` | `data-current-year` |

Tên file có dấu tiếng Việt là **không** dùng.

## 5. Vì sao mỗi trang là file HTML đầy đủ

Không có build, không có template engine, nên header/nav/footer **lặp lại**
trong từng file. Đánh đổi có chủ ý:

- **Được:** không toolchain, mở file là sửa, deploy là copy, không có gì hỏng lúc build.
- **Mất:** sửa menu phải sửa ở tất cả các trang.

Với 5 trang, chi phí lặp lại thấp hơn chi phí dựng toolchain.

### Điểm phải sửa đồng bộ khi thêm trang

| Vị trí | Việc cần làm |
|---|---|
| File HTML mới | Copy cấu trúc từ trang có sẵn |
| `<nav>` của **mọi** trang | Thêm `<li>` link mới |
| `<ul class="dx-footer__links">` mọi trang | Thêm link |
| `aria-current="page"` | Đặt đúng trên trang hiện tại |
| `sitemap.xml` | Thêm `<url>` |
| `README.md` | Thêm vào bảng nội dung |

Kiểm tra không sót:

```bash
grep -L 'ten-trang-moi.html' *.html
```

## 6. SEO đã triển khai

| Hạng mục | Trạng thái |
|---|---|
| `<title>` riêng từng trang | Có |
| `<meta name="description">` | Có |
| `<link rel="canonical">` | Có |
| Open Graph (`og:*`) | Có |
| Twitter Card | Có |
| JSON-LD `Organization` | Có ở `index.html`, `lien-he.html` |
| `sitemap.xml` | Có, 4 URL |
| `robots.txt` | Có, chặn `/docs/` |
| `og:image` | **Chưa có file ảnh** — cần tạo |

JSON-LD dùng thông tin thật từ `docs/CONTENT.md`, không suy diễn.

## 7. Khi nào nên chuyển sang mô hình của dreamland/everon

Hai site con dùng **SPA + prerender**: `src/` là nguồn, `docs/` là output,
có `build.mjs` + `prerender.mjs` + `check.mjs` (hàng nghìn assertion).

Chỉ chuyển khi có nhu cầu thật:

| Dấu hiệu | Ngưỡng |
|---|---|
| Số trang | > 15–20 |
| Nội dung lặp lại nhiều (danh mục, sản phẩm) | > 50 mục |
| Nhiều người sửa, hay quên đồng bộ nav | ≥ 2 người |

Với 5 trang hiện tại, chuyển sang mô hình đó là **tăng phức tạp không cần thiết**.
Quyết định này **chưa** được đưa ra.

## 8. Giới hạn đã biết

| Giới hạn | Nguyên nhân | Hướng xử lý |
|---|---|---|
| Không có giỏ hàng | Ngoài phạm vi site tổng | Mua hàng qua site con hoặc showroom |
| Không có form liên hệ | Không có backend | Dùng hotline; hoặc nối dịch vụ nhận form |
| Header/footer lặp lại | Không có template engine | Chấp nhận, hoặc chuyển SSG |
| Link tới `docs/*.md` | Markdown không render trên web | Xem trên GitHub |
| `og:image` chưa có | Chưa tạo ảnh 1200×630 | Tạo và trỏ trong `<meta>` |

---

*Đặc tả theo code tại 2026-12-12.*
