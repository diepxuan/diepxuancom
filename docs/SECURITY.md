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

## 3. Việc cần làm trên máy chủ (chưa thực hiện)

Các header dưới đây **chưa được xác nhận** là đã bật. Cần kiểm tra và bật
trong vhost nginx:

```nginx
add_header X-Content-Type-Options "nosniff" always;
add_header X-Frame-Options "SAMEORIGIN" always;
add_header Referrer-Policy "strict-origin-when-cross-origin" always;
add_header Permissions-Policy "geolocation=(), camera=(), microphone=()" always;
add_header Strict-Transport-Security "max-age=31536000" always;
```

Kiểm chứng:

```bash
curl -skI --resolve www.diepxuan.com:443:127.0.0.1 https://www.diepxuan.com/ \
  | grep -iE 'strict-transport|x-content-type|x-frame|referrer|permissions'
```

### Content-Security-Policy

Site tự chứa hoàn toàn (không CDN, không inline script ngoài một `<script>` src
và không có `onclick=`), nên CSP chặt là khả thi:

```nginx
add_header Content-Security-Policy \
  "default-src 'self'; img-src 'self' data:; style-src 'self'; script-src 'self'; base-uri 'self'; form-action 'self'" always;
```

Trước khi bật, kiểm tra không còn inline style. Hiện có **một** chỗ dùng
inline style — cần chuyển thành class trước khi áp CSP nghiêm:

```bash
grep -rn 'style="' *.html
```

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
| 2 | `/var/www/magento` (Magento) vẫn được nhiều vhost phục vụ | Bề mặt tấn công lớn vẫn mở nếu chưa chuyển hết vhost |
| 3 | `/var/www/magento2` chiếm ~15 GB, không còn dùng | Rác + rủi ro nếu vô tình đưa vào phục vụ |
| 4 | `admin/security/use_form_key = 0` trong cấu hình Magento cũ | Mất CSRF protection khi Magento còn chạy |
| 5 | `auth.json` của Magento từng bị track trong git | Credential `repo.magento.com` cần rotate |
| 6 | Khoá SSH `root@openclaw` trong `/root/.ssh/authorized_keys` | Cần xác nhận là của chủ sở hữu |

> Repo này **không** sửa các mục trên. Khi một vhost được chuyển sang site tĩnh,
> cần đảm bảo nó trỏ `root /var/www/diepxuancom;` và **không** còn
> `try_files` hay `location` nào chuyển tiếp sang PHP-FPM.

## 6. Kiểm tra định kỳ

```bash
# 1) không có file thực thi trong docroot
find /var/www/diepxuancom -type f \( -name '*.php' -o -name '*.phtml' \) \
  -not -path '*/.git/*' -print

# 2) không có file lạ mới xuất hiện
cd /var/www/diepxuancom && git status --porcelain

# 3) TLS còn hạn
openssl s_client -servername www.diepxuan.com -connect 127.0.0.1:443 </dev/null 2>/dev/null \
  | openssl x509 -noout -enddate

# 4) header bảo mật
curl -skI --resolve www.diepxuan.com:443:127.0.0.1 https://www.diepxuan.com/ | head -15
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
