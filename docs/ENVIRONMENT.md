# Môi trường

Site tĩnh không cần runtime ứng dụng. Tài liệu này ghi yêu cầu tối thiểu
và cấu hình máy chủ web đang dùng.

## 1. Để chạy thử cục bộ

| Thành phần | Yêu cầu | Ghi chú |
|---|---|---|
| Trình duyệt | Hiện đại (Chrome, Firefox, Safari, Edge) | CSS dùng custom properties |
| Python 3 | 3.6+ | Chỉ để chạy `http.server`; không bắt buộc |

Không cần: Node, npm, PHP, database, Docker.

```bash
python3 -m http.server 8000
```

Trên máy chủ hiện tại, `python3 --version` phải trả về 3.x.

## 2. Cấu hình máy chủ web (Nginx)

Ví dụ cấu hình docroot tối thiểu:

```nginx
server {
    listen 443 ssl;
    server_name www.diepxuan.com;

    root /var/www/diepxuancom;
    index index.html;

    ssl_certificate     /etc/letsencrypt/live/www.diepxuan.com/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/www.diepxuan.com/privkey.pem;

    location / {
        try_files $uri $uri/ $uri.html =404;
    }

    error_page 404 /404.html;

    # Cache asset dài hạn; HTML không cache để sửa là thấy ngay
    location /assets/ {
        expires 30d;
        add_header Cache-Control "public, immutable";
    }

    location ~* \.html$ {
        expires -1;
        add_header Cache-Control "no-cache";
    }

    add_header X-Content-Type-Options "nosniff" always;
    add_header X-Frame-Options "SAMEORIGIN" always;
    add_header Referrer-Policy "strict-origin-when-cross-origin" always;
}
```

Lưu ý về `try_files`: cho phép truy cập `/san-pham` không cần đuôi `.html`,
đồng thời vẫn trả `404.html` cho đường dẫn sai.

## 3. Bảng so sánh với hệ thống cũ

Site cũ (Magento 2) cần PHP-FPM, MySQL, OpenSearch, Redis, cron.
Site mới **không cần** bất kỳ thành phần nào trong số đó:

| Thành phần | Site cũ (Magento) | Site hiện tại |
|---|---|---|
| PHP-FPM | Bắt buộc | **Không cần** |
| MySQL/MariaDB | Bắt buộc | **Không cần** |
| OpenSearch | Bắt buộc | **Không cần** |
| Redis (cache/session) | Bắt buộc | **Không cần** |
| Cron Magento | Bắt buộc | **Không cần** |
| `memory_limit` PHP | >= 756M (web) | **Không áp dụng** |
| Bước build | `setup:di:compile`, `static-content:deploy` | **Không áp dụng** |

Đây chính là lý do chuyển sang site tĩnh: loại bỏ toàn bộ nhóm phụ thuộc
ở cột giữa — nhóm thường gây lỗi hết bộ nhớ, tràn ổ đĩa và cron chết.

## 4. Tương thích trình duyệt

| Tính năng dùng | Trình duyệt tối thiểu |
|---|---|
| CSS custom properties (`--dx-*`) | Mọi trình duyệt từ 2017+ |
| `grid-template-columns: repeat(auto-fit, ...)` | 2017+ |
| `clamp()`, `padding-block`, `margin-inline` | 2020+ (Chrome 87, Safari 14, Firefox 63) |
| `position: sticky` | 2017+ |

Không dùng tính năng nào yêu cầu transpile. Không có polyfill.

`main.js` viết ở ES5 (dùng `var`, `function`) để chạy được cả trên trình duyệt cũ.

## 5. Encoding và ngôn ngữ

- Tất cả file HTML khai báo `<meta charset="utf-8">` và `<html lang="vi">`.
- Nội dung tiếng Việt lưu UTF-8, **không** có BOM.
- Tên file dùng ASCII không dấu.

Kiểm tra BOM:

```bash
head -c 3 index.html | xxd | grep -q 'efbb bf' && echo 'CÓ BOM' || echo 'OK: không BOM'
```

## 6. Máy chủ hiện tại

| Hạng mục | Giá trị |
|---|---|
| Host | `web.diepxuan.corp` |
| Đường dẫn repo | `/var/www/diepxuancom` |
| Web server | Nginx 1.22.1 |
| TLS | Let's Encrypt (certbot, tự gia hạn) |
| Remote git | `git@github.com:diepxuan/diepxuancom.git` |
| Object format Git | **SHA-256** (repo mới, khác repo cũ SHA-1) |

> Lưu ý về Git SHA-256: repo này dùng object format SHA-256. Không clone/mirror
> nó vào một repo SHA-1 và ngược lại — Git sẽ báo
> `fatal: mismatched algorithms: client sha1; server sha256`.

---

*Cập nhật: 2026-12-12*
