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

Cấu hình đang chạy gồm **3 file**, không phải một:

| File | Vai trò |
|---|---|
| `/etc/nginx/sites-enabled/<domain>` | Vhost: `listen`, TLS, `server_name`, include |
| `/etc/nginx/snippets/magento-nginx.conf` | Định tuyến, cache, chốt chặn |
| `/etc/nginx/snippets/magento-headers.conf` | Header bảo mật dùng chung |

> Tên file giữ chữ `magento` vì 7 vhost đã trỏ tới đường dẫn này từ trước.
> Nội dung bên trong là cấu hình site tĩnh thuần, **không** còn PHP-FPM.

Vhost cha cần đúng 3 dòng:

```nginx
set $MAGE_ROOT /var/www/magento;
set $MAGE_DEBUG_SHOW_ARGS 0;
include /etc/nginx/snippets/magento-nginx.conf;
```

Nội dung snippet chính:

```nginx
root $MAGE_ROOT/site;
index index.html;
charset UTF-8;
autoindex off;
server_tokens off;

include /etc/nginx/snippets/magento-headers.conf;

location / {
    try_files $uri $uri/ $uri.html =404;
}

error_page 404 /404.html;
location = /404.html { internal; }

location ~* \.html$ {
    include /etc/nginx/snippets/magento-headers.conf;
    add_header Cache-Control "no-cache, must-revalidate" always;
}

location /assets/ {
    include /etc/nginx/snippets/magento-headers.conf;
    add_header Cache-Control "public, max-age=2592000, immutable" always;
    access_log off;
}

location ~ /\.                    { deny all; }
location ~* \.(php|phtml|sql|log)$ { deny all; }
location ^~ /docs/                { deny all; }
```

`try_files $uri $uri.html =404` cho phép truy cập `/san-pham` không cần đuôi
`.html`, đồng thời vẫn trả `404.html` cho đường dẫn sai.

### Hai bẫy khi sửa cấu hình này

1. **`add_header` ở `location` ghi đè cấp cha.** Nếu thêm `add_header` vào một
   `location` mà không include lại `magento-headers.conf`, toàn bộ header bảo mật
   sẽ mất ở location đó. Đây là lý do tách file header riêng.
2. **Không dùng `expires` cùng `add_header Cache-Control`.** Cả hai đều sinh
   header `Cache-Control`, kết quả là header bị lặp. Chỉ dùng `add_header`.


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
| Đường dẫn repo | `/var/www/magento` |
| Docroot (output) | `/var/www/magento/site` — sinh bởi `scripts/build.mjs` |
| Web server | Nginx 1.22.1 |
| TLS | Let's Encrypt (certbot, tự gia hạn) |
| Remote git | `git@github.com:diepxuan/diepxuancom.git` |
| Object format Git | **SHA-256** (repo mới, khác repo cũ SHA-1) |
| Vhost dùng chung docroot | 7: `www.diepxuan.com`, `diepxuan.com`, `portal.diepxuan.com`, `www.everonqb.com`, `everonqb.com`, `www.dreamlandvn.com`, `dreamlandvn.com` |

> **Lưu ý:** `everonqb.com` có vhost trên máy chủ nhưng **không có DNS công khai** —
> khách hàng thật không truy cập được. Domain chính thức của Everon là
> `everon.site`. Không dùng `everonqb.com` trong link trên site.


> Lưu ý về Git SHA-256: repo này dùng object format SHA-256. Không clone/mirror
> nó vào một repo SHA-1 và ngược lại — Git sẽ báo
> `fatal: mismatched algorithms: client sha1; server sha256`.


---

*Cập nhật: 2026-12-12*
