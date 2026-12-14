# Bảo mật

Tài liệu này ghi **bề mặt tấn công thực tế** của site tĩnh, header đang có,
và **những gì sẽ mất khi chuyển lên GitHub Pages**.

> Cập nhật 2026-12-14. Mọi số liệu đều đo trên production, không suy đoán.

## 1. Tóm tắt trạng thái

| Hạng mục | Hiện tại | Đánh giá |
|---|---|---|
| Mã chạy phía server | **Không có** | Tốt — loại bỏ RCE, SQLi, upload |
| Database | **Không có** | Tốt |
| Form / input người dùng | **Không có** | Tốt — không XSS qua input, không CSRF |
| Login / session / cookie | **Không có** | Tốt |
| CSP header | **Có** (rất chặt) | Tốt |
| HSTS | **Có** (Cloudflare) | Tốt |
| TLS | **1.2 + 1.3** (đã sửa 2026-12-14) | Tốt |
| Chốt chặn file nhạy cảm | **Có** | Tốt |
| GitHub Pages tương thích header | **Không** | **Cần xử lý trước khi chuyển** |

## 2. Vì sao site tĩnh an toàn hơn

| Không có | Nghĩa là không thể |
|---|---|
| PHP / Node | Không RCE, không deserialization, không template injection |
| Database | Không SQL injection |
| Upload file | Không webshell |
| Login / session | Không brute force, không session hijack |
| Form / input | Không XSS qua input, không CSRF |

**Bề mặt tấn công còn lại:** hạ tầng web server (nginx, TLS, CDN) + nội dung
HTML/CSS/JS nếu bị sửa trái phép.

## 3. Header đang có — đo thật

### nginx set (5 header)

| Header | Giá trị | Chống |
|---|---|---|
| `Content-Security-Policy` | `default-src 'self'; script-src 'self'; style-src 'self'; frame-ancestors 'self'; form-action 'self'; base-uri 'self'` | XSS, injection |
| `X-Content-Type-Options` | `nosniff` | MIME sniffing |
| `X-Frame-Options` | `SAMEORIGIN` | Clickjacking |
| `Referrer-Policy` | `strict-origin-when-cross-origin` | Rò rỉ URL |
| `Permissions-Policy` | `geolocation=(), camera=(), microphone=()` | Lạm dụng API |

Nguồn: `/etc/nginx/snippets/magento-headers.conf`

### Cloudflare set (1 header)

| Header | Giá trị |
|---|---|
| `Strict-Transport-Security` | `max-age=15552000; includeSubDomains; preload` |

> **Quan trọng:** nginx **không** set HSTS. Header này do Cloudflare chèn.
> Đây là header **duy nhất sống sót** khi chuyển lên GitHub Pages (miễn còn
> dùng Cloudflare).

### TLS

| | Trước 2026-12-14 | Sau |
|---|---|---|
| `ssl_protocols` | `TLSv1 TLSv1.1 TLSv1.2 TLSv1.3` | **`TLSv1.2 TLSv1.3`** |

TLSv1/1.1 đã lỗ hổng theo [RFC 8996](https://www.rfc-editor.org/rfc/rfc8996).
Cloudflare đang lọc nên chưa lộ, nhưng cấu hình nginx là bom hẹn giờ nếu gỡ CDN.

Kiểm chứng:

```bash
for v in tls1 tls1_1 tls1_2 tls1_3; do
  printf '%-8s ' "$v"
  openssl s_client -$v -connect 127.0.0.1:443 -servername www.diepxuan.com </dev/null 2>&1 \
    | grep -qE 'Cipher is (TLS|ECDHE|AES)' && echo 'CHAP NHAN' || echo 'TU CHOI'
done
# Kỳ vọng: tls1 TU CHOI, tls1_1 TU CHOI, tls1_2 CHAP NHAN, tls1_3 CHAP NHAN
```

## 4. Chốt chặn tầng nginx

Test thật, đều trả `403`:

```
/.git/config        /src/index.html     /scripts/pull.mjs
/docs/README.md     /app/etc/env.php    /.well-known/security.txt
```

Path traversal (`/..%2f.env`, `/%2e%2e/.env`) → `400`.
Đuôi file nguy hiểm (`.php`, `.sql`, `.bak`, `.log`, …) → `403`.
File ẩn (`/.env`, `/.gitignore`) → `403`.

Nguồn: `location` block trong `/etc/nginx/snippets/magento-nginx.conf`.

## 5. Khi chuyển lên GitHub Pages — MẤT GÌ

GitHub Pages **không cho đặt custom response header**. Đã đo trên
`diepxuan.github.io`: chỉ trả `server: GitHub.com`, **không có header bảo mật nào**.

| Header | Nguồn hiện tại | Sau khi lên GitHub Pages |
|---|---|---|
| `Content-Security-Policy` | nginx | **MẤT** |
| `X-Content-Type-Options` | nginx | **MẤT** |
| `X-Frame-Options` | nginx | **MẤT** |
| `Referrer-Policy` | nginx | **MẤT** |
| `Permissions-Policy` | nginx | **MẤT** |
| `Strict-Transport-Security` | **Cloudflare** | **CÒN** |

### Ba cách xử lý

| Cách | Giữ được gì | Đánh đổi |
|---|---|---|
| **1. `<meta http-equiv="Content-Security-Policy">`** | CSP | Chỉ CSP. Meta CSP **yếu hơn** header: không hỗ trợ `frame-ancestors`, `report-uri`, và phải nằm trong 1024 byte đầu của `<head>` |
| **2. Cloudflare Transform Rules** | **Tất cả** | Cần cấu hình trong dashboard Cloudflare (không nằm trong repo). Nếu gỡ Cloudflare → mất hết |
| **3. Giữ nginx làm proxy** | Tất cả | Không còn là "GitHub Pages thuần" |

**Khuyến nghị: cách 2 (Cloudflare Transform Rules).** Vì:
- Giữ được **cả 6 header**, không phải chỉ CSP
- Cloudflare đã đang chạy (đã set HSTS) → không thêm hạ tầng
- Không phụ thuộc nginx

Nhưng cấu hình đó **không nằm trong repo** — cần ghi vào tài liệu để người sau
biết mà cấu hình lại (xem mục 6).

### Meta CSP — chỉ dùng nếu không có Cloudflare

Nếu buộc phải dùng cách 1, đây là thẻ cần chèn (qua `build.mjs` hàm `head()`):

```html
<meta http-equiv="Content-Security-Policy"
      content="default-src 'self';
               img-src 'self' data: https://dreamlandvn.com https://everon.site;
               style-src 'self'; script-src 'self'; connect-src 'self';
               base-uri 'self'; form-action 'self'">
```

**Phải bỏ `frame-ancestors 'self'`** — meta CSP không hỗ trợ directive này.
Chống clickjacking khi đó **không còn** (không có `X-Frame-Options` thay thế).

## 6. Cấu hình Cloudflare cần thiết (khi lên GitHub Pages)

Ghi lại để cấu hình lại được. Vào **Cloudflare Dashboard → Rules → Transform Rules
→ Modify Response Header**, tạo rule cho `diepxuan.com/*`:

| Header | Giá trị |
|---|---|
| `Content-Security-Policy` | `default-src 'self'; img-src 'self' data: https://dreamlandvn.com https://everon.site; style-src 'self'; script-src 'self'; connect-src 'self'; base-uri 'self'; form-action 'self'; frame-ancestors 'self'` |
| `X-Content-Type-Options` | `nosniff` |
| `X-Frame-Options` | `SAMEORIGIN` |
| `Referrer-Policy` | `strict-origin-when-cross-origin` |
| `Permissions-Policy` | `geolocation=(), camera=(), microphone=()` |

Và **SSL/TLS → Edge Certificates → HSTS**: bật, `max-age` 6 tháng, `includeSubDomains`,
`preload`.

### Analytics và CSP

Cloudflare **tự chèn** `static.cloudflareinsights.com/beacon.min.js` vào HTML khi
request có User-Agent trình duyệt (đã đo: `curl` thường không thấy, `curl -A "Mozilla/..."` thấy).

CSP `script-src 'self'` **chặn** script này → beacon không chạy.

| Lựa chọn | Được | Mất |
|---|---|---|
| Giữ CSP chặt (hiện tại) | Bảo mật | Không có số liệu traffic |
| Thêm `https://static.cloudflareinsights.com` vào `script-src` + `connect-src` | Có số liệu | Mở 1 origin trong CSP |
| Tắt Web Analytics trong Cloudflare | Bảo mật, hết lỗi console | Không có số liệu |

**Đã chọn: giữ CSP chặt.** Xem mục 8.

## 7. So sánh với hai site con

| | dreamlandvn.com | everon.site | **diepxuan.com** |
|---|---|---|---|
| CSP | Không | Không | **Có** |
| HSTS | Không | Không | **Có** (Cloudflare) |
| X-Frame-Options | Không | Không | **Có** |
| X-Content-Type-Options | Không | Không | **Có** |
| Referrer-Policy | Không | Không | **Có** |
| Meta CSP | Không | Không | Không |
| Tài liệu bảo mật | Không | Không | **Có** (file này) |
| Chốt chặn `/src/` `/docs/` | Không | Không | **Có** |

**Hai site con không làm bảo mật header.** Chúng thuần GitHub Pages + Cloudflare,
chỉ có HSTS do Cloudflare. Đây không phải mô hình để học theo — mà là
**thiếu sót của họ**, không phải giải pháp.

## 8. Việc còn thiếu

| # | Việc | Mức | Ghi chú |
|---|---|---|---|
| 1 | ~~`Cross-Origin-Opener-Policy`~~ | — | **Đã thêm** 2026-12-14 |
| 2 | ~~`Cross-Origin-Resource-Policy`~~ | — | **Đã thêm** 2026-12-14 |
| 3 | ~~`.well-known/security.txt`~~ | — | **Đã sửa** 2026-12-14 (trước bị nginx chặn) |
| 4 | `favicon.ico` | Thấp | Hiện `404` |
| 5 | **Cloudflare Transform Rules trước khi chuyển GitHub Pages** | **Cao** | Xem mục 6 |

### Ghi chú: CORP KHÔNG chặn ảnh hotlink

Em đã ghi sai ở bản trước. Đính chính:

`Cross-Origin-Resource-Policy` áp dụng cho **resource của chính site**, quy định
ai được nhúng resource đó. Ảnh từ `dreamlandvn.com` là resource **của họ**,
chịu CORP của họ — không liên quan CORP của diepxuan.

Thêm `CORP: same-origin` trên diepxuan nghĩa là: **asset của diepxuan**
(CSS, JS, ảnh) không cho site khác nhúng. Không ảnh hưởng ảnh hotlink.

Ngoại lệ: nếu sau này có subdomain (ví dụ `cdn.diepxuan.com`) cần nhúng asset
của `www.diepxuan.com` thì dùng `same-site` thay vì `same-origin`.

---

*Cập nhật: 2026-12-14*
