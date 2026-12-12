# Vận hành

Triển khai, cache, log và rollback cho website tĩnh.

## 1. Triển khai

Site tĩnh: deploy = cập nhật file trong docroot. Không có bước build,
không có migration, không cần restart service.

```bash
cd /var/www/diepxuancom
git pull origin main
```

Xong. Không cần `systemctl reload`, không cần xoá cache.

> Vì HTML đặt `Cache-Control: no-cache`, thay đổi nội dung hiển thị ngay khi
> người dùng tải lại trang. Asset ở `/assets/` cache 30 ngày — khi sửa CSS/JS
> phải đổi tên file hoặc thêm query string version (xem mục 2).

## 2. Cache busting cho asset

`/assets/*` được cache 30 ngày nên sửa CSS mà không đổi URL thì người
dùng cũ vẫn thấy bản cũ. Hai cách:

**Cách A — query string** (đơn giản, khuyến nghị cho quy mô hiện tại):

```html
<link rel="stylesheet" href="assets/css/style.css?v=2">
<script src="assets/js/main.js?v=2"></script>
```

Tăng số khi sửa. Phải sửa ở **tất cả** các trang.

**Cách B — đổi tên file**:

```bash
git mv assets/css/style.css assets/css/style-2.css
# rồi sửa link ở tất cả các trang
```

## 3. Kiểm tra sau deploy

```bash
# các trang chính trả 200
for p in / /gioi-thieu.html /san-pham.html /lien-he.html /404.html \
         /assets/css/style.css /assets/js/main.js /robots.txt /sitemap.xml; do
  printf '%-28s ' "$p"
  curl -sk -o /dev/null -w '%{http_code}\n' --resolve www.diepxuan.com:443:127.0.0.1 \
    "https://www.diepxuan.com$p"
done
```

Kỳ vọng: tất cả `200`. Riêng `/404.html` cũng phải là `200` (truy cập trực tiếp),
còn một URL không tồn tại phải trả `404`:

```bash
curl -sk -o /dev/null -w '%{http_code}\n' \
  --resolve www.diepxuan.com:443:127.0.0.1 \
  https://www.diepxuan.com/khong-ton-tai-xyz
# kỳ vọng: 404
```

Kiểm tra nội dung thực sự là bản mới:

```bash
curl -sk --resolve www.diepxuan.com:443:127.0.0.1 https://www.diepxuan.com/ \
  | grep -o '<title>[^<]*</title>'
```

## 4. Log

| Log | Đường dẫn | Nội dung |
|---|---|---|
| Nginx access | `/var/log/nginx/access.log` | Request, mã trạng thái |
| Nginx error | `/var/log/nginx/error.log` | Lỗi cấu hình, file thiếu, quyền |

Site tĩnh **không sinh log ứng dụng** — không có `var/log/*.log`, không có
`exception.log`, không có log cron của ứng dụng.

Đã cấu hình `logrotate` cho nginx (`/etc/logrotate.d/nginx`), không cần
xoá log thủ công.

Theo dõi lỗi 404 bất thường (dấu hiệu link gãy sau khi đổi cấu trúc):

```bash
awk '$9 == 404 {print $7}' /var/log/nginx/access.log | sort | uniq -c | sort -rn | head
```

## 5. Rollback

Vì deploy là `git pull`, rollback là quay lại commit trước:

```bash
cd /var/www/diepxuancom
git log --oneline -5                 # xác định commit tốt
git revert <commit-xau>              # tạo commit đảo ngược
git push origin main
git pull origin main
```

Trên máy chủ có thể checkout tạm để khôi phục nhanh trong lúc chờ revert:

```bash
git checkout <commit-tot> -- .
```

> Không dùng `git reset --hard` trên máy chủ production khi chưa xác nhận —
> sẽ mất thay đổi cục bộ không có trong git.

## 6. Cấu hình nginx

File vhost hiện tại: `/etc/nginx/sites-enabled/www.diepxuan.com`.

Sau khi sửa cấu hình, **luôn kiểm tra cú pháp trước khi reload**:

```bash
nginx -t && systemctl reload nginx
```

Nếu `nginx -t` fail, **không** reload — sửa lại trước.

Xem cấu hình mẫu đầy đủ trong [ENVIRONMENT.md](ENVIRONMENT.md#2-cấu-hình-máy-chủ-web-nginx).

## 7. Sự cố thường gặp

| Hiện tượng | Nguyên nhân | Xử lý |
|---|---|---|
| `403 Forbidden` | Quyền file/thư mục sai | `chown -R www-data:www-data /var/www/diepxuancom` |
| `404` toàn bộ | `root` trong vhost trỏ sai | Kiểm tra `root /var/www/diepxuancom;` và `nginx -t` |
| CSS không cập nhật | Cache 30 ngày ở `/assets/` | Tăng `?v=N` hoặc đổi tên file |
| Trang cũ vẫn hiện | Trình duyệt cache HTML | `expires -1` cho `.html`, hard reload |
| Sửa xong vẫn như cũ | Chưa `git pull` trên server | `git pull origin main` |
| `mismatched algorithms: client sha1; server sha256` | Clone repo SHA-256 vào repo SHA-1 | Clone lại sạch, không dùng mirror cũ |

## 8. Việc định kỳ

| Việc | Tần suất | Lệnh |
|---|---|---|
| Gia hạn TLS | Tự động (certbot) | Kiểm tra: `certbot certificates` |
| Kiểm tra dung lượng | Hàng tháng | `df -h /` |
| Rà link gãy | Sau mỗi lần đổi cấu trúc | Xem `DEVELOPMENT.md` bước 5 |
| Cập nhật `sitemap.xml` | Khi thêm/bớt trang | Sửa tay |

---

*Cập nhật: 2026-12-12*
