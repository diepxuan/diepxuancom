# Bảo mật

Site tĩnh có bề mặt tấn công nhỏ hơn nhiều so với ứng dụng PHP, nhưng
không phải bằng không. Tài liệu này ghi hiện trạng và việc cần làm.

## 1. Tóm tắt trạng thái

| Hạng mục | Hiện tại | Đánh giá |
|---|---|---|
| Mã chạy phía server | **Không có** (không PHP, không Node) | Tốt — loại bỏ RCE qua ứng dụng |
| Thư mục ghi được từ web | Không có (website chỉ đọc) | Tốt — không thể upload webshell |
| Dữ liệu người dùng | Không lưu (form chưa nối backend) | Tốt — không có PII để rò rỉ |
| Database | Không có | Tốt — không có SQL injection |
| Bí mật trong repo | Không có | Tốt |
| Header bảo mật | Chưa kiểm chứng trên máy chủ | **Cần xác nhận** |
| HTTPS | Có (Let's Encrypt) | Tốt |
| Tên miền phụ còn trỏ Magento | **Có** — xem mục 5 | **Cao** |

## 2. Vì sao site tĩnh an toàn hơn về RCE

Không có mã chạy phía server nghĩa là kẻ tấn công không thể:

- Gửi input để nó được thực thi thành lệnh hệ thống.
- Upload file `.php` rồi gọi nó qua URL.
- Khai thác lỗi deserialization, template injection, SQL injection.

Đây là lý do quan trọng nhất khiến mô hình này được chọn: trên máy chủ cũ
từng tồn tại webshell thực thi lệnh (`$_GET['c']`) trong một thư mục webroot,
và cron/ứng dụng liên tục chết vì hết bộ nhớ.

> Bài học cần giữ: **không đưa thư mục webroot cũ vào phục vụ lại** dù chỉ
> để "xem thử". Webroot của site tĩnh chỉ nên chứa file tĩnh.

## 3. Header bảo mật trên máy chủ

Header bảo mật **đã bật** từ 2026-12-12, trong
`/etc/nginx/snippets/magento-headers.conf`:

```nginx
add_header X-Content-Type-Options "nosniff" always;
add_header X-Frame-Options "SAMEORIGIN" always;
add_header Referrer-Policy "strict-origin-when-cross-origin" always;
add_header Permissions-Policy "geolocation=(), camera=(), microphone=()" always;
add_header Content-Security-Policy "default-src 'self'; img-src 'self' data: https://dreamlandvn.com https://everon.site; style-src 'self'; script-src 'self'; connect-src 'self'; base-uri 'self'; form-action 'self'; frame-ancestors 'self'" always;
```

Kiểm chứng:

```bash
curl -skI --resolve www.diepxuan.com:443:127.0.0.1 https://www.diepxuan.com/ \
  | grep -iE 'strict-transport|x-content-type|x-frame|referrer|permissions|content-security'
```

> **Bẫy nginx:** `add_header` ở cấp `location` ghi đè toàn bộ `add_header` của
> cấp cha. Mọi `location` có `add_header` phải include lại
> `magento-headers.conf`, nếu không header sẽ mất. Đây là lý do header được
> tách thành file riêng.

### Còn thiếu: HSTS

`Strict-Transport-Security` **chưa** bật. Chỉ bật sau khi chắc chắn mọi tên miền
phụ đều chạy HTTPS — HSTS có thể khoá truy cập HTTP vĩnh viễn trên trình duyệt
đã nhận header. Cần rà `http://` cho cả 7 tên miền trước.

### Content-Security-Policy

Site **không** tự chứa hoàn toàn: ảnh sản phẩm tải trực tiếp từ
`dreamlandvn.com` và `everon.site` (xem `docs/ARCHITECTURE.md` mục 3), nên
`img-src` phải liệt kê hai origin đó. Ngoài ra không inline script/style,
không CDN nào khác. Đã kiểm chứng không còn `style="` trong HTML:

```bash
grep -rn 'style="' *.html    # kỳ vọng: không có kết quả
```

### Chốt chặn ở tầng nginx

Đã bật và kiểm chứng trả `403`:

| Đường dẫn | Lý do chặn |
|---|---|
| `/.git/config`, `/.gitignore` | `location ~ /\.` |
| `/docs/README.md` | `location ^~ /docs/` |
| `/index.php`, `/test.php` | `location ~* \.(php|phtml|...)` |


## 4. Quản lý bí mật

Repo này không cần bí mật nào để chạy. Nếu sau này cần (ví dụ endpoint nhận form):

- **Không** commit token vào HTML/JS — mọi thứ trong repo đều công khai.
- Endpoint nhận form nên là dịch vụ bên thứ ba (Formspree, Basin) hoặc
  một hàm serverless riêng, giữ khoá ở phía dịch vụ đó.
- Nếu buộc phải có khoá trong frontend, phải chấp nhận nó công khai và
  giới hạn quyền của khoá đó.

`.gitignore` đã chặn `.env` và `.env.*`.

## 5. Rủi ro tồn đọng từ hệ thống cũ

Đây là các vấn đề **ngoài repo này** nhưng ảnh hưởng tới an toàn chung của
máy chủ. Cần xử lý riêng:

| # | Vấn đề | Ảnh hưởng |
|---|---|---|
| 1 | Webshell cũ còn trong `/var/www/magento2/pub/` (`s_*.php`) | Chứng cứ đã từng bị RCE; cần cách ly và xoá |
| 2 | `/var/www/magento2` chiếm ~15 GB, không còn dùng | Rác + rủi ro nếu vô tình đưa vào phục vụ |
| 3 | `auth.json` của Magento cũ từng bị track trong git | Credential `repo.magento.com` cần rotate |
| 4 | Khoá SSH `root@openclaw` trong `/root/.ssh/authorized_keys` | Cần xác nhận là của chủ sở hữu |

> Site `/var/www/magento` đã được chuyển sang tĩnh từ 2026-12-12: PHP và
> `vendor/` đã xoá, 7 vhost trỏ về docroot tĩnh. Repo này **không** sửa các mục
> trên — chúng nằm ở thư mục hoặc hệ thống khác.

## 6. Kiểm tra định kỳ

```bash
# 1) không có file thực thi trong docroot  ← QUAN TRỌNG NHẤT
find /var/www/magento -type f \( -name '*.php' -o -name '*.phtml' \) \
  -not -path '*/.git/*' -print

# 2) không có file lạ mới xuất hiện
cd /var/www/magento && git status --porcelain

# 3) TLS còn hạn
openssl s_client -servername www.diepxuan.com -connect 127.0.0.1:443 </dev/null 2>/dev/null \
  | openssl x509 -noout -enddate

# 4) header bảo mật
curl -skI --resolve www.diepxuan.com:443:127.0.0.1 https://www.diepxuan.com/ | head -15

# 5) chốt chặn còn hiệu lực (kỳ vọng: 403, 403, 403, 403)
for p in /.git/config /.gitignore /docs/README.md /test.php; do
  printf '%-20s ' "$p"
  curl -sk -o /dev/null -w '%{http_code}\n' \
    --resolve www.diepxuan.com:443:127.0.0.1 "https://www.diepxuan.com$p"
done
```

Lệnh (1) là quan trọng nhất: nếu xuất hiện file `.php` trong docroot, đó là
dấu hiệu bị xâm nhập và phải điều tra ngay.


## 7. Khi phát hiện sự cố

1. **Không xoá** file nghi vấn ngay — copy sang nơi cách ly để giữ chứng cứ.
2. Xác định thời điểm và đường vào (log nginx, `git status`, `find -newer`).
3. Xoá file độc, rồi rotate mọi credential có thể đã lộ.
4. Kiểm tra persistence: `/etc/passwd`, `/etc/cron.d`, `systemd`, `authorized_keys`.
5. Ghi lại vào tài liệu này.

---

*Cập nhật: 2026-12-12*
