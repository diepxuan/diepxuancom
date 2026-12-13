# Vận hành

Triển khai, cache, log và rollback cho website tĩnh.

## 1. Triển khai

Site tĩnh: deploy = cập nhật file trong docroot. Không có bước build,
không có migration, không cần restart service.

```bash
cd /var/www/magento
git pull origin main
```

Xong. Không cần `systemctl reload`, không cần xoá cache.

> Vì HTML đặt `Cache-Control: no-cache`, thay đổi nội dung hiển thị ngay khi
> người dùng tải lại trang. Asset ở `/assets/` cache 30 ngày — khi sửa CSS/JS
> phải đổi tên file hoặc thêm query string version (xem mục 2).

## 2. Cache busting cho asset — TỰ ĐỘNG

`/assets/*` được nginx đặt `Cache-Control: immutable, max-age=30 ngày`, và
Cloudflare cache theo header đó. Nếu URL không đổi khi sửa file, CDN vẫn trả
bản cũ tới 30 ngày.

**Đã gặp thật (2026-12-12):** sửa CSS thêm 6 KB cho lưới sản phẩm, file trên
máy chủ đúng nhưng production vẫn trả bản 7.970 B cũ, `cf-cache-status: HIT`,
`age: 10065`. Giao diện sản phẩm không có style.

**Cách xử lý — build tự gắn hash nội dung:**

`scripts/build.mjs` tính `sha1` của từng asset, lấy 10 ký tự đầu, gắn vào URL:

```html
<link rel="stylesheet" href="/assets/css/style.css?v=cd62486afa">
<script src="/assets/js/main.js?v=d5a27cfb37"></script>
<script src="/assets/js/products.js?v=a5079983cf"></script>
<script src="/assets/js/featured.js?v=6ef3ef3b29"></script>
```

Sửa CSS/JS → hash đổi → URL đổi → CDN coi là tài nguyên mới, tải bản mới.
**Không cần làm gì thủ công.**

### Kiểm chứng cache đã bust

```bash
# So sánh dung lượng: local vs qua CDN phải BẰNG NHAU
wc -c < site/assets/css/style.css
curl -s -o /dev/null -w '%{size_download}\n' https://www.diepxuan.com/assets/css/style.css
```

Nếu lệch → hash chưa đổi, kiểm tra lại `scripts/build.mjs` đã chạy sau khi sửa file chưa.

### Nếu buộc phải purge thủ công

```bash
# Purge toàn bộ cache Cloudflare (cần API token có quyền)
# Hoặc đơn giản: build lại để hash đổi
node scripts/build.mjs
```

### Vì sao không dùng cách khác

| Cách | Vấn đề |
|---|---|
| Bỏ `immutable`, giảm `max-age` | Mất lợi ích cache, tải lại mọi request |
| Purge CDN sau mỗi deploy | Phụ thuộc quyền truy cập Cloudflare, không tự động |
| Đổi tên file thủ công | Dễ quên, phải sửa mọi trang |
| `?v=<ngày>` | Sửa nhiều lần trong ngày vẫn dính cache |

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
cd /var/www/magento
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
| `403 Forbidden` | Quyền file/thư mục sai | `chown -R www-data:www-data /var/www/magento` |
| `404` toàn bộ | `root` trong vhost trỏ sai | Kiểm tra `root /var/www/magento;` và `nginx -t` |
| CSS không cập nhật | Cache 30 ngày ở `/assets/` | Tăng `?v=N` hoặc đổi tên file |
| Trang cũ vẫn hiện | Trình duyệt cache HTML | `expires -1` cho `.html`, hard reload |
| Sửa xong vẫn như cũ | Chưa `git pull` trên server | `git pull origin main` |
| `mismatched algorithms: client sha1; server sha256` | Clone repo SHA-256 vào repo SHA-1 | Clone lại sạch, không dùng mirror cũ |

## 7b. CI/CD — GitHub Actions

| Workflow | Chạy khi | Việc |
|---|---|---|
| `check.yml` | Mọi PR + push main | Build lại từ `src/`, fail nếu `site/` lệch; chạy `check.mjs`; chặn file PHP |
| `sync.yml` | Cron 02:00 UTC (09:00 VN) | `pull.mjs` → `build.mjs` → `check.mjs` → **mở PR** |

### Vì sao `check.yml` build lại rồi so sánh

`site/` là output nhưng vẫn nằm trong git (nginx phục vụ trực tiếp). Nếu ai
sửa tay `site/` mà quên `src/`, hoặc sửa `src/` mà quên build, output lệch
nguồn. Workflow build lại và fail nếu có diff.

### Vì sao `sync.yml` KHÔNG tự merge

everon đã **3 lần** nhận PR sync chứa dữ liệu sai (gộp nhầm SKU). Tự động
hoá không thay thế được việc đọc diff.

Safety gate trong `sync.yml`:
- Chặn nếu số SP về **0**
- Chặn nếu giảm **> 5%** (dùng `workflow_dispatch` với `force=true` nếu đúng ý)
- Ghi diff vào PR body để người duyệt thấy ngay

### Chạy tay

Actions → "Sync dữ liệu" → Run workflow.

## 8. Việc định kỳ

| Việc | Tần suất | Lệnh |
|---|---|---|
| Gia hạn TLS | Tự động (certbot) | Kiểm tra: `certbot certificates` |
| Kiểm tra dung lượng | Hàng tháng | `df -h /` |
| Rà link gãy | Sau mỗi lần đổi cấu trúc | Xem `DEVELOPMENT.md` bước 5 |
| Cập nhật `sitemap.xml` | Khi thêm/bớt trang | Sửa tay |

---

*Cập nhật: 2026-12-12*
