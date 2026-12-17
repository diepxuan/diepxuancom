# Phát triển

Quy trình sửa nội dung, thêm trang và kiểm chứng trước khi commit.

## 1. Chạy thử cục bộ

Không cần cài dependency. Dùng Python 3 có sẵn:

```bash
cd /var/www/magento
python3 -m http.server 8000
```

Mở <http://localhost:8000/>.

Kiểm tra nhanh bằng curl (không cần trình duyệt):

```bash
curl -sI http://localhost:8000/ | head -3        # phải là 200
curl -s  http://localhost:8000/ | grep -c '<title>'
```

## 2. Sửa nội dung một trang

Nội dung nằm trực tiếp trong file HTML, **không** có CMS.

```bash
# ví dụ: sửa phần giới thiệu
$EDITOR gioi-thieu.html
```

Khi sửa, giữ nguyên:

- Khối `<head>` (trừ `<title>` và `<meta name="description">` nếu nội dung đổi).
- `aria-current="page"` chỉ đặt trên đúng một link của trang hiện tại.
- `data-*` hook mà `main.js` dựa vào: `data-open`, `data-contact-form`,
  `data-form-status`, `data-current-year`.

## 3. Thêm một trang mới

Làm **đủ** các bước sau, thiếu bước nào cũng tạo lỗi:

```bash
# 1) tạo file từ trang gần nhất về cấu trúc
cp gioi-thieu.html dich-vu.html

# 2) sửa <title>, <meta description>, <h1> và nội dung
$EDITOR dich-vu.html

# 3) thêm <li> vào <nav> của TẤT CẢ các trang
for f in *.html; do
  # sửa tay từng file — không có template
  echo "cần thêm link trong $f"
done

# 4) thêm vào footer links của các trang chính
# 5) thêm vào sitemap.xml
# 6) thêm vào bảng nội dung trong README.md
```

Kiểm tra không sót trang nào:

```bash
grep -L 'dich-vu.html' *.html    # các file CHƯA có link tới trang mới
```

## 4. Sửa giao diện

Toàn bộ style ở `assets/css/style.css`. Dùng biến đã khai báo, không hard-code
màu:

```css
/* đúng */
color: var(--dx-primary);

/* tránh */
color: #0b5fa5;
```

Khi đổi biến ở `:root`, kiểm tra lại tất cả các trang vì một biến dùng ở
nhiều thành phần.

## 5. Kiểm chứng bắt buộc

Chạy trước mỗi commit:

```bash
# HTML hợp lệ (dùng python, không cần cài gì)
python3 - <<'PY'
from html.parser import HTMLParser
import glob, sys

class P(HTMLParser):
    pass

ok = True
for f in sorted(glob.glob("*.html")):
    try:
        P().feed(open(f, encoding="utf-8").read())
        print(f"OK   {f}")
    except Exception as e:
        ok = False
        print(f"FAIL {f}: {e}")
sys.exit(0 if ok else 1)
PY
```

```bash
# XML hợp lệ
python3 -c "import xml.dom.minidom,sys; xml.dom.minidom.parse('sitemap.xml'); print('sitemap.xml OK')"
```

```bash
# không còn tham chiếu tới PHP / Magento
grep -rniE '\.php|magento|diepxuan_(magento|synccrm)' \
  --include='*.html' --include='*.js' --include='*.css' . \
  && echo 'CẢNH BÁO: còn tham chiếu PHP' || echo 'OK: sạch PHP'
```

```bash
# không có link nội bộ gãy tới file không tồn tại
python3 - <<'PY'
import glob, re, os

missing = []
for f in glob.glob("*.html"):
    html = open(f, encoding="utf-8").read()
    for href in re.findall(r'href="([^"#:]+?)"', html):
        if href.startswith(("http", "mailto:", "//")):
            continue
        if not os.path.exists(href):
            missing.append((f, href))
for f, h in missing:
    print(f"THIẾU {f} -> {h}")
print("OK: không có link gãy" if not missing else f"{len(missing)} link gãy")
PY
```

### Kiểm tra nội dung không bịa

Mọi dữ kiện trên site phải có trong `docs/CONTENT.md`. Kiểm tra nhanh các từ
khoá đã từng bị viết sai:

```bash
for w in 'vật tư công nghiệp' 'thiết bị công nghiệp' 'phụ tùng thay thế' \
         'vật tư tiêu hao'; do
  n=$(grep -rli "$w" *.html 2>/dev/null | wc -l)
  printf '%-24s %s file\n' "$w" "$n"
done
# kỳ vọng: tất cả 0
```

### Kiểm tra link ngoài còn sống

Link chết là lỗi thường gặp khi domain đổi. Ví dụ đã từng dùng
`everonqb.com` — domain này **không có DNS công khai**.

```bash
for u in https://www.dreamlandvn.com/ https://everon.site/ \
         https://warmdream.diepxuan.com/; do
  printf '%-42s ' "$u"
  curl -sk -o /dev/null -w '%{http_code}\n' -m 20 -L "$u"
done
```

### Kiểm tra CSP (không inline style/script)

```bash
grep -rn 'style="' *.html && echo 'CÓ inline style — phá CSP' || echo 'OK'
grep -rnE 'on(click|load|submit)=' *.html && echo 'CÓ inline handler' || echo 'OK'
```

### Kiểm tra JSON-LD

```bash
python3 - <<'PY2'
import re, json, glob
for f in sorted(glob.glob('*.html')):
    h = open(f, encoding='utf-8').read()
    for m in re.findall(r'<script type="application/ld\+json">(.*?)</script>', h, re.S):
        json.loads(m)
print('JSON-LD OK')
PY2
```

## 5b. Kiểm chứng bằng trình duyệt thật (Playwright)

`check.mjs` kiểm **tĩnh** — không bắt được lỗi chỉ xuất hiện khi JS chạy.
Đã chứng minh: lần đầu dùng Playwright phát hiện `main.js` bị nạp **2 lần**
(footer chèn + trang tĩnh cũng chèn) → listener gắn 2 lần → **menu mobile bật
rồi tắt ngay**. `check.mjs` hoàn toàn không thấy lỗi này.

### Cài đặt (một lần)

```bash
npm install -g playwright
playwright install --with-deps chromium
```

Playwright cài **global**, script resolve qua `npm root -g` (không cần
`package.json` trong repo).

### Chạy

```bash
node scripts/browser-check.mjs            # kiểm production
node scripts/browser-check.mjs --local    # kiểm http://127.0.0.1:8000
```

### Kiểm những gì

| Nhóm | Nội dung |
|---|---|
| Footer desktop | 2 cột, tỉ lệ 2:1, 8 link chính sách, Zalo/hotline là link, 3 địa điểm, không đoạn nào wrap > 3 dòng |
| Footer mobile | FAB không che bản quyền (đo **sau khi scroll**) |
| Menu mobile | Bấm mở → `display: flex`, `aria-expanded=true`; bấm lại → đóng |
| Bộ lọc | Mặc định 953 SP, lọc DreamLand = 516, tìm "topper" có kết quả, sắp xếp giá tăng dần |
| Chi tiết SP | Bấm thumbnail đổi ảnh, chọn biến thể đổi giá, có nút Zalo |
| SPA router | Chuyển trang không reload (marker), products/detail/featured re-init, JSON-LD không tích luỹ, menu mobile không rò rỉ listener, hero không dính, Back/Forward |
| Lỗi JS | Không `pageerror`/`console.error` thật (bỏ qua Cloudflare beacon) |

### Bẫy đã gặp khi viết test

**Đo `getBoundingClientRect` khi chưa scroll.** Lần đầu em đo FAB vs bản
quyền mà không scroll → bản quyền ở `top: 7574` (ngoài viewport), FAB ở
`top: 790` → báo "che nhau" sai. Phải `window.scrollTo(0, scrollHeight)`
rồi mới đo.

**Cloudflare chèn beacon bị CSP chặn.** `static.cloudflareinsights.com/beacon.min.js`
không phải code của site — CSP `script-src 'self'` chặn. Không ảnh hưởng
chức năng. Script lọc riêng để không báo động giả.

### Giới hạn

- Cần Chrome/Chromium trên máy (~180 MB)
- Chậm hơn `check.mjs` (~30 giây vs ~8 giây)
- Không thay thế `check.mjs` — chạy **cả hai**

## 6. Kiểm tra thủ công trên trình duyệt

Không có test tự động cho giao diện. Trước khi báo xong, mở tối thiểu:

| Kiểm tra | Cách |
|---|---|
| Trang chủ tải đúng | Mở `/` |
| Menu mobile | Thu hẹp cửa sổ < 720px, bấm "Menu" |
| Điều hướng | Bấm hết các link trên nav |
| `aria-current` | Đúng một link được đánh dấu mỗi trang |
| 404 | Mở một URL không tồn tại |
| Form liên hệ | Bấm "Gửi", thấy thông báo hướng dẫn email |
| Năm footer | Hiển thị năm hiện tại |

Kiểm tra nhanh bằng curl:

```bash
for p in / gioi-thieu.html san-pham.html lien-he.html 404.html; do
  printf '%-20s ' "$p"
  curl -s -o /dev/null -w '%{http_code}\n' "http://localhost:8000/$p"
done
```

## 7. Git

1 task = 1 branch = 1 PR.

```bash
git checkout -b feat/ten-ngan    # hoặc fix/..., docs/...
git add -A
git commit -m "feat(site): thêm trang dịch vụ"
```

Tên branch: `feat/`, `fix/`, `docs/` + tên ngắn, chữ thường, gạch ngang.

Commit message theo scope:

| Scope | Dùng cho |
|---|---|
| `site` | HTML, CSS, JS |
| `docs` | Tài liệu |
| `seo` | robots, sitemap, meta |
| `ops` | Triển khai, cấu hình server |

Chỉ push/tạo PR khi được yêu cầu rõ.

## 8. Definition of Done

- [ ] Chỉ sửa file trong repo, không đụng file ngoài.
- [ ] HTML parse pass.
- [ ] `sitemap.xml` parse pass và đã thêm trang mới (nếu có).
- [ ] Không còn tham chiếu `.php` / Magento.
- [ ] Không có link nội bộ gãy.
- [ ] Đã kiểm tra thủ công các mục ở bước 6.
- [ ] `README.md` và tài liệu liên quan đã cập nhật (nếu đổi cấu trúc).
- [ ] Không commit file rác (`.DS_Store`, file tạm, ảnh chưa tối ưu).

## 9. Không được làm

- Thêm PHP hoặc bất kỳ mã chạy phía server vào repo này.
- Thêm bước build khi chưa có quyết định rõ ràng (xem `ARCHITECTURE.md`).
- Đưa thư viện JS/CSS từ CDN bên ngoài khi chưa cần — site hiện tự chứa hoàn toàn.
- Commit bí mật, token, `.env` hay thông tin đăng nhập.
- Đổi tên file trang đã được index mà không thêm redirect.

---

*Cập nhật: 2026-12-12*
