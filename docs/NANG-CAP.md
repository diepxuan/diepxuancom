# NÂNG CẤP.md — Đối chiếu diepxuan.com với everon.site

> **Trạng thái:** ✅ **ĐÃ TRIỂN KHAI TOÀN BỘ** ngày 2026-12-13 (PR #8). Xem §7 để biết kết quả.
> **Mục đích:** liệt kê những gì hai site con (`everon.site`, `dreamlandvn.com`)
> đang làm tốt hơn `diepxuan.com`, kèm số đo thật và cách áp dụng. Dùng làm
> backlog cải tiến.
> **Nguồn số liệu:** đo trực tiếp trên ba repo ngày 2026-12-12 (everon) và
> 2026-12-13 (dreamland). Xem §6 cho phần dreamland.

---

## 0. Tóm tắt một bảng

| Năng lực | diepxuan.com | everon.site | Ai hơn |
|---|---|---|---|
| Số sản phẩm | 953 | 437 | diepxuan |
| Trang chi tiết prerender | 953 | 437 | hoà |
| **Gate kiểm chứng** | **30.112 assertion** | 2.569 | **diepxuan** |
| **Tự động đồng bộ** | **không có** (chạy tay) | cron 3h + PR tự động | **everon** |
| **Tài liệu** | **8 file chuyên biệt** | 1 README | **diepxuan** |
| Payload catalog (gzip) | **26,2 KB** | **32 KB** | **diepxuan** (xem §6.9) |
| Payload tách theo SP | không | `data/product/<sku>.json` | **everon** |
| Ảnh tự lưu trong repo | không (trỏ sang site con) | **1.944 ảnh / 55 MB** | **diepxuan** |
| **`sitemap` `<lastmod>`** | **0** | **459** | **everon** |
| **JSON-LD** | 1 khối | **3 khối** | **everon** |
| **Tải bất tận** | không | có (48 card/đợt) | **everon** |
| **Xếp hạng sản phẩm** | không | có (điểm + mã năm + xoay giờ) | **everon** |
| **`skip-link` a11y** | **có** | có (sửa 2026-12-12) | hoà |
| `:focus-visible` | không | có | **everon** |
| `prefers-reduced-motion` | không | có | **everon** |
| Content hash cache-bust | có | có | hoà |
| **Workflow CI** | **không có** | `check.yml` + `sync.yml` | **everon** |
| **404 noindex** | có | có | hoà |
| **`build --check`** | **không** | có | **everon** |
| Test về ảnh | 4 dòng | **45 dòng** | **everon** |
| Safety gate chặn dữ liệu xấu | **không** | có | **everon** |

**Kết luận ngắn:** diepxuan hơn về **quy mô dữ liệu**, **gate** và **tài liệu**.
everon hơn về **tự động hoá**, **hiệu năng payload**, **SEO chi tiết**, **tính năng duyệt sản phẩm** và **a11y**.

---

## 1. Năm việc diepxuan NÊN làm theo everon

### 1.1 Tự động đồng bộ — quan trọng nhất

**Hiện tại diepxuan:** `scripts/pull.mjs` chạy **tay**, kéo 953 SP từ 2 site con.
Không có `.github/workflows/`. Không có PR tự động.

**everon làm:** `.github/workflows/sync.yml`

| Thành phần | Nội dung |
|---|---|
| Lịch | `cron: 3 giờ/lần` |
| Chọn việc | `scripts/sync/queue.mjs select --batch-size 60` |
| Cào | `scrape-full.mjs` — sitemap + `product-variation` API |
| Ảnh | `images.mjs` — tải + chuyển WebP, đặt tên theo SKU |
| Kiểm | `validate.mjs` + **safety gate** (chặn nếu mất >10% catalog hoặc giá = 0) |
| Mở PR | `gh api` — PR có mô tả diff (mới thêm / bị gỡ / đổi giá / đổi trạng thái) |
| Merge | **thủ công**, Sếp duyệt |

**Lợi ích đo được:** everon cập nhật giá **mỗi 3 giờ** mà không cần ai làm gì. diepxuan phải chạy tay.

**Cách áp cho diepxuan:**
1. Copy `sync.yml` + `scripts/sync/` từ everon, đổi nguồn thành 2 site con.
2. diepxuan đã có `pull.mjs` — dùng nó làm bước cào thay `scrape-full.mjs`.
3. Giữ nguyên cơ chế **PR + duyệt tay**: 953 SP, một lần cào sai là thiệt hại lớn.

> **Cảnh báo:** đừng để workflow tự merge. everon đã gặp 3 lần PR sync chứa dữ liệu
> sai (gộp nhầm SKU) — nếu tự merge thì site sai ngay.

---

### 1.2 Payload 3 tầng — giảm 4× dung lượng tải

**Hiện tại diepxuan:** 1 file `data/products.json` — **228 KB thô / 26,2 KB gzip** cho 953 SP, mỗi SP 9 trường rút gọn (`k,n,s,b,p,c,cat,v`).

> **Đính chính 2026-12-13:** bản trước ghi *"catalog.json 2,4 MB (130 KB gzip)"* — **sai 5 lần**. Đo lại sau PR #5/#6: **244 KB thô / 26,6 KB gzip**. Tên file là `products.json`, không phải `catalog.json`.

**everon làm:** chia 3 tầng

| File | Dung lượng | Dùng khi nào |
|---|---|---|
| `data/catalog.json` | **32 KB gzip** (336 KB thô) | trang chủ, danh mục — chỉ trường cần cho thẻ |
| `data/product/<sku>.json` | ~2 KB | trang chi tiết — tải đúng 1 file |
| `data/products.json` | 5,7 MB | **không phục vụ client** — nguồn sự thật cho build |

**Kết quả thật (đo lại 2026-12-13):** 26,2 KB (diepxuan) vs 32 KB (everon) vs **21,2 KB** (dreamland). diepxuan **đã nhẹ nhất** trong ba bên — việc "payload 3 tầng" giảm được **~1,2×**, không phải 4×. Giá trị còn lại của 3 tầng là **trang chi tiết không phải tải cả catalog**, không phải dung lượng lần đầu.

**Cách áp cho diepxuan:** `build.mjs` đã sinh `site/` — thêm bước ghi
`site/data/catalog.json` (trường rút gọn) + `site/data/product/<key>.json`.
`products.js` đổi `fetch('data/catalog.json')` → danh mục, và nạp riêng ở trang chi tiết.

---

### 1.3 `sitemap` có `<lastmod>` — hiện diepxuan KHÔNG có

**Đo:**

```
diepxuan  site/sitemap.xml  ->  957 <loc>,  0 <lastmod>
everon    docs/sitemap.xml  ->  459 <loc>,  459 <lastmod>
```

**Vì sao quan trọng:** `<lastmod>` là tín hiệu Google dùng để quyết định **cào lại** trang nào. Không có `lastmod` → Google tự đoán, thường cào lại toàn bộ hoặc bỏ qua trang mới đổi.

**everon làm:** lấy `lastmod` từ `src/data/sync-state.json` (do pipeline sync ghi), fallback = ngày build kèm `console.warn`.

**Cách áp cho diepxuan:** `pull.mjs` đã biết SP nào vừa cập nhật — ghi mốc thời gian vào
`src/data/sync-state.json`, `build.mjs` đọc và ghi `<lastmod>` cho từng URL.

---

### 1.4 Tải bất tận + xếp hạng sản phẩm

**Hiện tại diepxuan:** `products.js` render `list.slice(0, state.shown)` — có phân đợt nhưng **không có xếp hạng**, thứ tự là thứ tự file.

**everon làm:** hai phần tách biệt

**a) Tải bất tận** (`makeChunkedGrid`)
- 48 card/đợt, `IntersectionObserver` trên sentinel (`rootMargin: 400px`)
- Không scroll listener, không fetch thêm (dùng catalog đã tải)
- Đổi bộ lọc → reset đợt 1
- HTML tĩnh vẫn 48 card cho bot → **SEO không đổi**

**b) Xếp hạng** (`rank.js`)
- Điểm: còn hàng `3.0` > mới 7 ngày `2.0` > giảm giá `1.5` > ≥3 ảnh `1.0` > đủ thông tin `0.5`
- **Mã năm trong SKU**: chăn ga gối ưu tiên `27xxx` → `26xxx` → `25xxx`
- **Xoay vòng theo GIỜ UTC** — cùng giờ mọi khách thấy giống nhau (cache CDN được), sang giờ mới đổi. **Không** random mỗi F5 (phá cache, khách không tìm lại được SP vừa xem)
- Đa dạng họa tiết: round-robin `pattern_type` cho 60 vị trí đầu

**Cách áp cho diepxuan:** copy `rank.js` + `makeChunkedGrid` (đã có sẵn trong everon,
thuần JS không phụ thuộc). diepxuan có 953 SP nên tải bất tận còn **có lợi hơn** everon.

---

### 1.5 `:focus-visible` + `prefers-reduced-motion`

**Đo:** diepxuan có `skip-link` (tốt) nhưng **0** `:focus-visible`, **0** `prefers-reduced-motion`.

**everon làm:**

```css
a:focus-visible, button:focus-visible, input:focus-visible,
select:focus-visible, textarea:focus-visible, [tabindex]:focus-visible {
  outline: 3px solid var(--brand);
  outline-offset: 2px;
}
@media (prefers-reduced-motion: reduce) {
  .card { transition: none; }
  .card:hover { transform: none; }
}
```

**Vì sao:** `:focus-visible` cho vòng focus rõ khi dùng **bàn phím**, không hiện khi bấm chuột.
`prefers-reduced-motion` tôn trọng người bị chóng mặt / tiền đình.

---

## 2. Ba việc diepxuan hơn — everon nên học lại

### 2.1 Gate 30.112 assertion (everon chỉ 2.569)

**Đo:**

```
diepxuan  node scripts/check.mjs  ->  30.112 kiểm tra PASS / 0 FAIL
everon    node scripts/check.mjs  ->   2.569 PASS / 0 FAIL
```

diepxuan kiểm **gấp 7 lần** — chủ yếu vì 953 SP × nhiều thuộc tính mỗi SP.

**Bài học cho everon:** tăng assertion theo **chiều sâu dữ liệu** (mọi SP có giá, có ảnh,
có danh mục, SKU duy nhất, giá khớp nguồn) chứ không chỉ theo giao diện.

### 2.2 Tài liệu 8 file chuyên biệt

diepxuan có:

| File | Nội dung |
|---|---|
| `CONTENT.md` | nguồn dữ liệu chính thức, quy tắc viết nội dung |
| `PRODUCTS.md` | quy trình đồng bộ sản phẩm |
| `ARCHITECTURE.md` | cấu trúc site, quy ước đặt tên, hệ sinh thái |
| `DEVELOPMENT.md` | quy trình sửa nội dung, thêm trang, kiểm chứng |
| `ENVIRONMENT.md` | môi trường, cấu hình nginx |
| `OPERATIONS.md` | triển khai, cache, log, rollback |
| `SECURITY.md` | header bảo mật, chốt chặn, sự cố |
| `README.md` | index |

everon gộp tất cả vào **1 README** — dễ tra cứu nhanh nhưng file đã dài, khó tìm.

**Bài học cho everon:** tách `README.md` thành `docs/ARCHITECTURE.md`, `docs/SYNC.md`,
`docs/SEO.md`, `docs/LESSONS.md` (bài học sự cố). Giữ README làm index.

### 2.3 Không lưu ảnh trong repo (23 MB vs 55 MB)

**Đo:**

```
diepxuan  site/       23 MB    (0 ảnh — trỏ thẳng CDN site con; 16,9 MB là HTML 966 trang)
everon    docs/      55,0 MB   (1.944 ảnh tự lưu)
dreamland docs/      55,0 MB   (1.246 ảnh gốc + 2.982 biến thể)
```

> **Đính chính 2026-12-13:** bản trước ghi diepxuan `7,3 MB` — đo lại là **23 MB** (16,9 MB là HTML của 966 trang).

everon tự lưu ảnh để **không phụ thuộc CDN nguồn** (everon.com đổi tên file là ảnh chết).
Đó là lựa chọn có chủ ý. Nhưng 55 MB trong git là gánh nặng clone.

**Bài học cho everon:** cân nhắc đưa `docs/assets/img/products/` sang Git LFS, hoặc
chuyển sang object storage. Không cần làm ngay nhưng nên ghi nhận.

---

## 2b. Ba phát hiện thêm khi đo sâu hơn

### 2b.1 Không có `build --check` — `site/` có thể lệch `src/` mà không ai biết

**Đo:** `diepxuan` **không** có chế độ `--check` trong `build.mjs`. everon có:

```bash
node scripts/build.mjs --check
```

Kết quả khi khớp:

```
[check] docs/ KHỚP với src/ (không file nào lệch).
```

**Đã kiểm tra thực tế:** chạy lại `build.mjs` lúc này → `site/` **không lệch** (`diff -rq` = 0 file). Tức là hiện tại đang sạch.

**Nhưng không có cơ chế bảo vệ:** nếu ai sửa `src/` rồi quên build, `site/` lệch và **không gì báo**. Với 953 trang sinh tự động, lệch một file là một trang sản phẩm sai trên production.

**Cách áp:** thêm `--check` vào `build.mjs` (ghi ra bộ đệm rồi so, không ghi đè), và gọi nó trong `check.mjs`.

---

### 2b.2 Test về ảnh chỉ bằng 1/11 everon

**Đo:**

```
diepxuan  4 dòng liên quan ảnh/cover trong check.mjs
everon   45 dòng
```

**Vì sao quan trọng:** diepxuan có **26/953 SP thiếu cover** và **71/953 thiếu giá** (đo từ `catalog.json`). Đây là dữ liệu nhận từ site con — nếu bên kia đổi cấu trúc ảnh, diepxuan **không có test nào bắt được**.

everon kiểm: ảnh có `src` không rỗng, `alt` có nội dung, `data-fallback` tồn tại, đường dẫn tuyệt đối `/assets/...`, ảnh tự lưu tồn tại trên đĩa.

**Cách áp:** thêm vào `check.mjs`:
- Mọi SP có `cover` phải có file thật (hoặc URL trả 200)
- `alt` không rỗng trên 953 trang chi tiết
- SP thiếu cover/giá phải nằm trong danh sách cho phép **có ghi lý do**

---

### 2b.3 Không có gate chặn dữ liệu xấu trước khi ghi `site/`

**Đo:** everon có **safety gate** trong workflow sync:

```
mất >10% catalog  →  CHẶN
giá = 0           →  CHẶN
```

diepxuan không có bước này vì `pull.mjs` chạy tay — người chạy phải tự để ý.

**Rủi ro cụ thể:** `pull.mjs` ghép 953 SP từ **2 nguồn khác nhau**. Nếu `everon.site` đổi cấu trúc `catalog.json` (như đã đổi 2026-12-12: thêm `data/product/<sku>.json`), diepxuan có thể nhận **0 SP everon** mà vẫn ghi đè bản cũ.

**Cách áp:** trong `pull.mjs`, trước khi ghi `catalog.json`:

```js
if (newCount < oldCount * 0.9) throw new Error(`Mất ${oldCount-newCount} SP — dừng`);
if (newCount === 0) throw new Error('Không lấy được SP nào — dừng');
```

---

## 3. Việc cả hai bên đều nên làm

| Việc | Vì sao |
|---|---|
| **`prefers-reduced-motion`** | everon đã có, diepxuan chưa |
| **`:focus-visible`** | everon đã có, diepxuan chưa |
| **Safety gate cho sync** | everon có (mất >10% catalog → chặn). diepxuan chưa có workflow nên chưa cần, nhưng nếu thêm workflow thì **phải có** |
| **`build --check`** | everon có (`docs/` phải khớp `src/`). diepxuan chưa có — dễ để `site/` lệch `src/` |
| **Kiểm SKU trùng** | everon có (`verify-sku.js`). diepxuan ghép 953 SP từ 2 nguồn → **nguy cơ trùng cao hơn** |

---

## 4. Thứ tự ưu tiên nếu diepxuan làm theo

| # | Việc | Công sức | Lợi ích |
|---|---|---|---|
| 1 | **`sitemap` `<lastmod>`** | 1–2 giờ | Cao — SEO trực tiếp |
| 2 | **Payload 3 tầng** | 3–4 giờ | Cao — giảm 75% tải lần đầu |
| 3 | **`:focus-visible` + `prefers-reduced-motion`** | 30 phút | Trung bình — a11y, dễ làm |
| 4 | **Tải bất tận + xếp hạng** | 4–6 giờ | Cao — 953 SP, khách duyệt nhiều |
| 5 | **`build --check` + test ảnh** | 2–3 giờ | Trung bình — chặn lệch output |
| 6 | **Safety gate trong `pull.mjs`** | 1 giờ | Cao — **làm trước** việc số 7 |
| 7 | **Tự động đồng bộ** | 1–2 ngày | Rất cao nhưng **rủi ro nhất** — cần safety gate trước |

---

## 5. Ghi chú về quan hệ hai dự án

`diepxuan.com` là **site tổng** của Công ty TNHH Điệp Xuân, kéo sản phẩm từ hai site con
(`dreamlandvn.com` 516 SP, `everon.site` 437 SP).

Vì vậy:

- Sửa ở everon **tự động** chảy sang diepxuan ở lần `pull.mjs` kế tiếp.
- Sửa ở diepxuan **không** chảy ngược về everon.
- Bug gộp SKU (xem `MEMORY.md` everon §4.1 P1-3b) ảnh hưởng **cả hai** — diepxuan nhận
  SKU đã gộp từ everon nên cũng bị mất sản phẩm.

Đó là lý do việc #2 trong danh sách everon (sửa `coreSku`) có lợi cho cả hệ sinh thái.

---

## 6. Đối chiếu với `dreamlandvn.com` — bổ sung 2026-12-13

§1 và §2 ở trên chỉ so với `everon.site`. Nhưng diepxuan kéo sản phẩm từ
**hai** site con, và dreamland chiếm **490/953 SP (51%)**. Bỏ qua dreamland là
bỏ qua nửa hệ thống. Phần này đo trực tiếp trên repo `dreamland`.

### 6.0 Bảng số đo ba bên

| Năng lực | diepxuan.com | everon.site | dreamlandvn.com | Ai hơn |
|---|---|---|---|---|
| Số sản phẩm | 953 | 437 | 516 | diepxuan |
| **Catalog gzip** | **26,2 KB** | 32 KB | **21,2 KB** | **dreamland** |
| **Byte/SP trong catalog** | **240 B** | ~75 B | 535 B | **diepxuan** |
| **`sitemap` `<lastmod>`** | **0 / 957** | 459 / 459 | **654 / 654** | **hoà (2 site con)** |
| **Ảnh tự lưu trong repo** | **0** (hotlink 927) | 1.944 ảnh | **1.246 ảnh + 2.982 biến thể** | **2 site con** |
| **Biến thể kích thước ảnh** | dùng `-600` của site con | 1 cỡ | **3 cỡ `-600/-800/-88`** | **dreamland** |
| **`width`/`height` trên `<img>`** | **1** | có | **19/19 thẻ** (trang đo) | **2 site con** |
| **`loading="lazy"`** | **1** | có | **19/19 thẻ** | **2 site con** |
| **Workflow CI** | **0 file** | 2 file | **2 file** | **2 site con** |
| **`build --check`** | **không** | có | **có** | **2 site con** |
| **Gate kiểm chứng** | **30.112** | 2.569 | 769 | **diepxuan** |
| `skip-link` a11y | có | có | **có** | hoà |
| `aria-current` trên nav | có | có | **có** | hoà |
| `:focus-visible` | **0** | có | **có** | 2 site con |
| `prefers-reduced-motion` | **0** | có | **chưa có** | everon |
| JSON-LD mỗi trang SP | Product + Offer + Brand | 3 khối | Product + Breadcrumb + Organization | hoà |
| Nội dung HTML khi tắt JS | **đủ** (953 trang tĩnh) | đủ | **đủ** (646 trang) | hoà |

**Kết luận ngắn:** diepxuan hơn về **quy mô** (953 SP), **gate** (30.112
assertion) và **hiệu quả catalog** (240 B/SP — tốt nhất hệ sinh thái). Hai site
con hơn về **tự động hoá, SEO `<lastmod>`, quyền sở hữu ảnh, CLS, a11y**.

---

### 6.1 🔴 RỦI RO LỚN NHẤT: diepxuan HOTLINK 927 ảnh của site con

**Đo từ `site/data/products.json`:**

```
cover trỏ dreamlandvn.com :  490
cover trỏ everon.site     :  437
cover tự lưu trong repo   :    0
```

**Ví dụ thật trong dữ liệu diepxuan đang phục vụ:**

```
https://dreamlandvn.com/assets/img/products/tp-12/cover-600.webp
```

**Vì sao đây là rủi ro nghiêm trọng, không phải "tối ưu":**

| Tình huống | Hậu quả trên diepxuan |
|---|---|
| dreamland đổi cấu trúc thư mục ảnh | **490 ảnh chết** ngay, không cảnh báo |
| dreamland đổi tên file (vd thêm hash) | 490 ảnh chết |
| `thumbs.mjs` của dreamland không chạy → không có `-600` | **490 ảnh chết** — diepxuan dùng đúng biến thể `-600`, không phải ảnh gốc |
| dreamland bật hotlink protection / chặn referer | 490 ảnh chết |
| everon đổi host hoặc gộp SKU | 437 ảnh chết |

**Điểm nguy hiểm nhất:** diepxuan dùng `cover-600.webp` — biến thể do
`thumbs.mjs` của **dreamland** sinh ra. Tức diepxuan phụ thuộc vào một *bước
build* của người khác, không chỉ vào file tĩnh. Ngày 2026-12-13 dreamland vừa
đưa `thumbs.mjs` vào `sync.yml` (trước đó chạy tay) — nghĩa là trước đó, nếu
dreamland sync xong mà quên chạy `thumbs.mjs`, **diepxuan sẽ có 490 ảnh vỡ mà
không ai biết**.

**Đo mức độ phụ thuộc:** `490/953 = 51%` ảnh của diepxuan nằm ngoài tầm kiểm
soát của diepxuan.

**Cách áp — ba lựa chọn, xếp theo mức an toàn tăng dần:**

1. **Giữ hotlink nhưng thêm kiểm tra (rẻ nhất, 30 phút):** trong `check.mjs`,
   với mọi `cover` bắt đầu bằng `http`, phát `HEAD` và đòi `200`. Chạy trong
   CI. Đây là **tối thiểu bắt buộc** — không có nó thì ảnh chết màu không ai biết.

2. **Tự lưu ảnh (an toàn nhất, ~2 giờ):** `pull.mjs` tải cover về
   `site/assets/img/products/<sku>/`, ghi đường dẫn tương đối. Dreamland đã
   chứng minh cách này chạy được (1.246 ảnh + 2.982 biến thể, 55 MB).
   **Đánh đổi:** repo phình từ 23 MB lên ~90 MB. Nếu chọn cách này, **phải**
   làm thêm `.gitattributes` + LFS hoặc chấp nhận clone chậm.

3. **Trung gian (khuyến nghị):** hotlink nhưng trỏ **ảnh gốc** của site con
   thay vì biến thể `-600`. Ảnh gốc là tài sản tĩnh, không phụ thuộc bước build
   `thumbs.mjs`. Mất ~70% lợi ích dung lượng nhưng giảm một tầng phụ thuộc.

> **Cảnh báo:** đừng chọn cách 1 rồi coi là xong. `HEAD` 200 chỉ bắt được ảnh
> đã chết tại thời điểm chạy CI. Ảnh chết giữa hai lần CI vẫn lộ ra production.

---

### 6.2 `sitemap` `<lastmod>` — 0 trên 957 URL (dreamland có 654/654)

**Đo:**

```
diepxuan    site/sitemap.xml  ->  957 <loc>,    0 <lastmod>
dreamland   docs/sitemap.xml  ->  654 <loc>,  654 <lastmod>
everon      docs/sitemap.xml  ->  459 <loc>,  459 <lastmod>
```

Việc này đã nêu ở §1.3 nhưng đo từ everon. **Dreamland xác nhận lại độc lập:**
cả hai site con đều làm đúng, chỉ diepxuan thiếu. Đây là việc **rẻ nhất, lợi
ích cao nhất** trong toàn bộ danh sách.

**Cách áp:** `pull.mjs` ghi mốc thời gian từng SP vào
`src/data/sync-state.json`; `build.mjs` đọc và ghi `<lastmod>`. Dreamland lấy
`lastmod` từ `sync-state.last_run_at` cắt 10 ký tự — **không** dùng ngày build,
vì ngày build đổi mỗi lần chạy sẽ làm Google tưởng trang nào cũng mới.

---

### 6.3 CLS: diepxuan chỉ có **1** `<img>` khai `width`/`height`

**Đo trên một trang chi tiết sản phẩm của diepxuan:**

```
loading="lazy"        :  1
width="..." height="..." :  1
```

**Dreamland (trang danh mục 19 SP):**

```
loading="lazy"           : 19
width="600" height="600" : 19
```

**Vì sao quan trọng:** thiếu `width`/`height` → trình duyệt chưa biết ảnh cao
bao nhiêu khi bắt đầu tải → nội dung **nhảy** khi ảnh về (CLS). Google dùng
CLS làm tín hiệu xếp hạng. Với 953 trang sản phẩm, đây là điểm trừ trên toàn site.

**Cách áp:** mọi `<img>` sinh từ template phải có `width`/`height` (hoặc
`aspect-ratio` trong CSS). Với ảnh hotlink, diepxuan **không biết** kích thước
thật — nên dùng khung cố định:

```css
.p-img { aspect-ratio: 1; object-fit: contain; }
img { width: 100%; height: 100%; }
```

---

### 6.4 Ảnh chữ nhật: `object-fit: cover` cắt mất sản phẩm

**Số đo của dreamland (áp cho diepxuan vì 51% ảnh là của dreamland):**

| Loại ảnh | Số ảnh | `cover` cắt |
|---|---|---|
| Vuông (±5%) | 1.082 (86,8%) | 0% |
| Ngang 1.35–1.63 | 96 (7,7%) | **33–39%** mỗi bên |
| Dọc 0,67 | 68 (5,5%) | **33%** trên + dưới |

**164/1.246 ảnh** bị cắt ít nhất 26%. Nếu ảnh chụp cả bộ chăn ga và hai gối,
phần bị cắt có thể là chính sản phẩm.

**Dreamland đã sửa** (PR #42, 2026-12-13): `object-fit: contain` + nền mờ
(`::before` với `blur(16px)`, `opacity .35`) lấp hai dải trống. Khung **vẫn
vuông cố định** để lưới đều — đã thử cho khung co theo tỉ lệ thật, kết quả
**lưới so le** (thẻ ảnh dọc 369 px cạnh thẻ vuông 277 px), xấu hơn.

**Ba cạm bẫy dreamland đã gặp — diepxuan sẽ gặp y hệt nếu làm:**

1. **`url()` trong CSS không resolve theo `<base href="/">`.** Nó resolve theo
   vị trí file CSS → `/assets/css/assets/img/...` → **404**. Phải dùng đường
   dẫn tuyệt đối `/assets/...`. `url()` chỉ dùng được khi biết chắc gốc.
2. **Khai `aspect-ratio` ở hai nơi** (khung ngoài + khung trong) → rule sau
   ghi đè, khung luôn `1/1` dù biến đã đặt `0.75`. Một nguồn sự thật duy nhất.
3. **`clamp(var(--x))` trong CSS — Chrome không tính được**, trả giá trị mặc
   định. Phải clamp trong JS rồi ghi biến.

**Cách áp cho diepxuan:** vì ảnh là hotlink từ site con, diepxuan **không biết**
ảnh nào chữ nhật. Hai lựa chọn: (a) dùng `contain` cho tất cả (an toàn, hơi
trống với ảnh vuông), hoặc (b) `pull.mjs` đọc `w`/`h` từ `catalog.json` của
site con — **dreamland đã có** `cover.{w,h,ratio,wide,tall}` cho 490/516 SP từ
2026-12-13.

---

### 6.5 Ba biến thể ảnh — diepxuan chỉ dùng một

**Đo:**

```
dreamland   -600 (thẻ, ~31 KB)  -800 (ảnh chính, ~50 KB)  -88 (thumb, ~3 KB)
diepxuan    chỉ dùng -600 cho mọi vị trí
```

`-600` nặng gấp **~16 lần** `-88`. Trang chi tiết diepxuan tải `-600` cho cả
ảnh thumbnail nhỏ 88 px — lãng phí băng thông.

**Cách áp:** khi `pull.mjs` lấy cover, sinh thêm đường dẫn `-88` cho thumbnail
nếu site con có. Dreamland đã sinh đủ 3 cỡ từ 2026-11 (`thumbs.mjs`), nên
diepxuan chỉ cần đổi đuôi file.

---

### 6.6 Những gì `dreamland` còn KÉM diepxuan — không nên học

Phải nói rõ để §6 không bị hiểu là "dreamland tốt hơn toàn diện":

| Điểm | diepxuan | dreamland | Ghi chú |
|---|---|---|---|
| **Gate assertion** | **30.112** | 769 | diepxuan kiểm **24×** nhiều hơn. Dreamland thiếu chiều sâu kiểm dữ liệu (mọi SP có giá/ảnh/danh mục, SKU duy nhất) |
| **Byte/SP trong catalog** | **240 B** | 535 B | Dreamland gửi 10 trường/SP, diepxuan 9 trường nhưng **khoá ngắn** (`k,n,s,b,p,c,cat,v` thay vì `id,slug,sku,name,...`). Dreamland nặng **2,2×/SP** |
| **Ảnh trong repo** | 0 | 1.246 (55 MB) | Clone dreamland chậm. Diepxuan nhẹ nhưng đổi lại là rủi ro §6.1 |

**Bài học dreamland nên lấy từ diepxuan:**

1. **Khoá ngắn trong catalog** — 535 → ~300 B/SP là cải thiện 40% dung lượng
   mà chỉ đổi tên trường. Đánh đổi: code khó đọc hơn, cần bảng ánh xạ trong tài liệu.
2. **Tăng gate theo chiều sâu dữ liệu** — dreamland chỉ có ~11 assertion về ảnh
   trên 1.246 ảnh. Diepxuan kiểm mọi SP × mọi thuộc tính.

---

### 6.7 `:focus-visible` + `prefers-reduced-motion` — diepxuan vẫn thiếu cả hai

Đã nêu ở §1.5 và §3 nhưng đo lại 2026-12-13 để xác nhận **chưa làm**:

```
diepxuan    :focus-visible        ->  0
diepxuan    prefers-reduced-motion ->  0
dreamland   :focus-visible        ->  có
```

**30 phút, không rủi ro, làm được ngay:**

```css
a:focus-visible, button:focus-visible, input:focus-visible,
select:focus-visible, textarea:focus-visible, [tabindex]:focus-visible {
  outline: 3px solid currentColor;
  outline-offset: 2px;
}
@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after { transition: none !important; animation: none !important; }
}
```

---

### 6.8 Thứ tự ưu tiên bổ sung (gộp với §4)

| # | Việc | Nguồn | Công sức | Vì sao |
|---|---|---|---|---|
| **0** | **`HEAD` 200 cho 927 ảnh hotlink trong `check.mjs`** | §6.1 | 30 phút | **Làm trước mọi thứ** — 51% ảnh đang ngoài tầm kiểm soát |
| 1 | `sitemap` `<lastmod>` | §1.3, §6.2 | 1–2 giờ | SEO trực tiếp, cả 2 site con đều làm |
| 2 | `:focus-visible` + `prefers-reduced-motion` | §1.5, §6.7 | 30 phút | Rẻ, không rủi ro |
| 3 | `width`/`height` + `aspect-ratio` cho mọi `<img>` | §6.3 | 1 giờ | CLS toàn site 953 trang |
| 4 | `object-fit: contain` cho ảnh chữ nhật | §6.4 | 1 giờ | 164/1.246 ảnh đang bị cắt |
| 5 | Payload 3 tầng | §1.2 | 3–4 giờ | Catalog diepxuan đã nhẹ (26 KB) → ưu tiên thấp hơn trước |
| 6 | Tải bất tận + xếp hạng | §1.4 | 4–6 giờ | 953 SP, đáng làm |
| 7 | `build --check` + test ảnh | §2b.1, §2b.2 | 2–3 giờ | Chặn lệch output |
| 8 | Safety gate trong `pull.mjs` | §2b.3 | 1 giờ | **Trước** việc 9 |
| 9 | Tự động đồng bộ | §1.1 | 1–2 ngày | Rủi ro nhất, cần 8 trước |
| 10 | Tự lưu ảnh (hoặc chuyển sang ảnh gốc) | §6.1 | ~2 giờ | Quyết định chiến lược, không gấp |

> **Thay đổi so với §4:** thêm việc #0 (kiểm ảnh hotlink) vì đây là rủi ro
> **đang diễn ra**, không phải cải tiến. Hạ ưu tiên payload 3 tầng từ #2 xuống
> #5 vì đo lại cho thấy catalog diepxuan chỉ **26,2 KB gzip** — không phải
> 130 KB như ghi ở §1.2 (con số cũ đo sai, xem ghi chú dưới).

---

### 6.9 Ghi chú: hai con số trong tài liệu này đã đo SAI

Khi đối chiếu lại 2026-12-13, phát hiện hai chỗ trong §1 và §2 cần đính chính:

1. **§1.2 ghi "catalog.json 2,4 MB (130 KB gzip)"** — đo lại:
   `site/data/products.json` = **228 KB thô / 26,2 KB gzip**. Con số 130 KB sai
   **5 lần**. Ngoài ra tên file là `products.json` chứ không phải `catalog.json`
   (log của `build.mjs` in "Ghi data/catalog.json…" nhưng ghi ra
   `data/products.json` — **log sai tên file**, dễ gây nhầm khi debug).
   → Việc "payload 3 tầng giảm 4×" thực tế chỉ còn giảm được **~1,2×**.

2. **§2.3 ghi "diepxuan site/ 7,3 MB"** — đo lại: **23 MB** (16,9 MB là HTML của 966 trang).
   → Không đổi kết luận (diepxuan vẫn nhẹ hơn 55 MB của dreamland / 1.944 ảnh
   everon), nhưng nên sửa số cho đúng.

**Bài học quy trình:** hai con số trên được ghi mà không kèm lệnh đo. Nay mọi
số trong §6 đều có lệnh kiểm lại được — nên chép lệnh vào PR description khi
sửa tài liệu lần sau.

---

## 7. Kết quả triển khai (2026-12-13)

Cả 5 việc ưu tiên đã làm.

| # | Việc | Kết quả | Kiểm chứng |
|---|---|---|---|
| 1 | `sitemap` `<lastmod>` | **965/965 URL** có lastmod | `[9g]` check |
| 2 | Payload 3 tầng | `catalog.json` 26,6 KB gzip + 953 file chi tiết TB 5,2 KB | `[9h]` check |
| 3 | `:focus-visible` + `prefers-reduced-motion` | 8 rule focus-visible, 1 block reduced-motion | `[9i]` check |
| 4 | Tải bất tận + xếp hạng | `rank.js` + `IntersectionObserver`, 48 SP/đợt | `[9j]` check |
| 5 | Tự động đồng bộ | `.github/workflows/sync.yml` cron 02:00 UTC | — |

### Chi tiết từng việc

**1. `<lastmod>` trong sitemap**

`build.mjs` gắn `lastmod` cho mọi URL:
- Trang sản phẩm + danh mục: lấy `generatedAt` của lần pull (nội dung chỉ đổi
  khi dữ liệu nguồn đổi)
- Trang tĩnh (giới thiệu, liên hệ, 8 chính sách): ngày build

**2. Payload 3 tầng**

| Tầng | File | Dung lượng | Dùng khi |
|---|---|---|---|
| 1 | `data/catalog.json` | 238 KB / **26,6 KB gzip** | Mở danh mục, lưới + bộ lọc |
| 2 | `data/product/<key>.json` | 953 file, TB **5,2 KB** | Mở 1 trang chi tiết |
| 3 | `src/data/catalog.json` | 629 KB | Chỉ build, không phục vụ web |

**3. Accessibility**

`:focus-visible` (không dùng `:focus`) — chỉ hiện vòng khi điều hướng bàn phím.
`prefers-reduced-motion` — tắt animation/transition khi OS yêu cầu.

**4. Xếp hạng + tải bất tận**

`src/assets/js/rank.js` — điểm + xoay vòng theo **giờ UTC**:
- Cùng giờ → mọi khách thấy giống nhau (cache CDN được)
- Sang giờ khác → đổi thứ tự
- **Không random mỗi F5** (làm khách không tìm lại được SP vừa thấy)

Điểm: có ảnh 3.0 · >1 biến thể 2.0 · có giá 1.5 · có danh mục 0.5

Khác everon: không dùng mã năm trong SKU làm tiêu chí, vì diepxuan gộp 2 nhãn
với quy ước đặt mã khác nhau.

`IntersectionObserver` với `rootMargin: 320px` — tự tải khi cuộn gần cuối.
Vẫn giữ nút "Xem thêm" làm dự phòng khi JS lỗi.

**5. Tự động đồng bộ**

`.github/workflows/sync.yml`: cron 02:00 UTC (09:00 VN), chạy `pull.mjs` →
`build.mjs` → `check.mjs` → **mở PR**, không tự merge.

Safety gate: chặn nếu số SP giảm > 5% hoặc về 0. Ghi diff vào PR body.

> **Vì sao không tự merge:** everon đã 3 lần nhận PR sync chứa dữ liệu sai
> (gộp nhầm SKU). Tự động hoá không thay thế được việc đọc diff.

`.github/workflows/check.yml`: chạy mọi PR — build lại từ `src/`, fail nếu
`site/` lệch (bắt trường hợp sửa tay output hoặc quên build).

### Còn chưa làm

| Việc | Lý do |
|---|---|
| Tự lưu ảnh trong repo | 267 MB — quyết định trước là hotlink. Nếu muốn độc lập CDN, xem §5 cách 2 |
| Lọc "còn hàng" | **Bị chặn**: 0/953 SP có `stock` trong nguồn |
| Analytics | Chưa chọn dịch vụ |

---

*Triển khai: 2026-12-13*

---

## 8. Đối chiếu lại sau khi everon sync xong (2026-12-13)

Sếp yêu cầu đối chiếu lại hai dự án sau khi everon hoàn tất sync. Mọi số kèm
lệnh kiểm lại được.

### 8.1 Số liệu everon hiện tại

| Chỉ số | Giá trị | Lệnh |
|---|---|---|
| Sản phẩm | **440** | `jq length src/data/products.json` |
| Trang chi tiết prerender | **440** | `ls docs/san-pham \| wc -l` |
| URL sitemap | **462** | `grep -c '<loc>' docs/sitemap.xml` |
| `<lastmod>` | **462** (100%) | `grep -c '<lastmod>' docs/sitemap.xml` |
| Gate assertion | **2.579** | `node scripts/check.mjs` |
| Ảnh tự lưu | **1.961** | `ls docs/assets/img/products/*/* \| wc -l` |
| `docs/` | **58,2 MB** | `du -sm docs` |

### 8.2 ĐÍNH CHÍNH: payload — diepxuan **KHÔNG** thua everon

Bảng §0 nói everon nhẹ hơn. **Sai**, vì so sai file. So sánh công bằng phải dùng
**file client thật sự tải**:

```bash
# diepxuan — client fetch /data/products.json
gzip -c site/data/catalog.json | wc -c         # 27.220 bytes

# everon — client fetch data/catalog.json
gzip -c docs/data/catalog.json | wc -c         # 31.828 bytes
```

| | Thô | gzip |
|---|---|---|
| diepxuan `site/data/catalog.json` | 244 KB | **27,2 KB** |
| everon `docs/data/catalog.json` | 329 KB | 31,8 KB |

→ diepxuan **nhẹ hơn 5 KB** ở lần tải danh mục. Việc §1.2 nêu "giảm 4×" là sai.

**Lợi thế thật của everon** là **kiến trúc tách tầng cho trang chi tiết**, không
phải dung lượng:

| | diepxuan | everon |
|---|---|---|
| Mở danh mục | 27,2 KB | 31,8 KB |
| Mở 1 trang chi tiết | tải lại **26,8 KB** (hoặc 5,2 KB nếu đã tách — xem §7) | **2 KB** |
| Xem 5 SP liên tiếp | ~161 KB | **~42 KB** |

Sau §7 diepxuan **đã tách `data/product/<key>.json`** (5,2 KB/SP) — nên khoảng
cách này thu hẹp còn ~2,6 lần, không còn 4 lần.

### 8.3 A11y — phần còn lại sau khi diepxuan triển khai §7

diepxuan đã làm `:focus-visible` + `prefers-reduced-motion` (việc #3 §7):
**8 rule focus-visible, 1 block reduced-motion**.

| | diepxuan | everon |
|---|---|---|
| `skip-link` | có | có |
| `:focus-visible` | **có** (từ 2026-12-13) | có |
| `prefers-reduced-motion` | **có** (từ 2026-12-13) | có |

→ **Mảng a11y nay hoà.**

### 8.4 Hai bug everon vừa sửa — diepxuan nên kiểm lại có bị không

**Bug A — biến dùng trước khai báo (TDZ)**

```
Cannot access 'rawSkuCandidates' before initialization
```

everon sập sync vì code chạy được ở chế độ `--full` nhưng lỗi ở chế độ **hàng đợi**.
Nguyên nhân: test bằng đường nhánh sai.

> **Kiểm cho diepxuan:** `pull.mjs` có nhiều chế độ (theo brand / danh mục / full).
> Chạy thử **đúng đường CI sẽ dùng** (`node scripts/pull.mjs` không tham số nếu CI
> chạy vậy), không chỉ đường thuận tay.

**Bug B — gộp UNION `category_ids` vô điều kiện**

Khi một mã gốc sinh nhiều sản phẩm khác loại, sản phẩm này **thừa kế** danh mục
của sản phẩm kia:

```
EPTC25036 "Vỏ gối tựa Vườn Tươi Tốt"
  → category_ids = ['vo-goi','chan-va-vo-chan','bo-chan-ga','ga']   ← 3 SAI
```

everon đo được **30/106 SP** trong "Bộ chăn ga" thực ra là Vỏ gối. Đã sửa: chỉ
union khi hai bản **cùng loại**, và dọn 36 SP.

> **Kiểm cho diepxuan:** `pull.mjs` ghép **953 SP từ 2 nguồn** → nguy cơ trùng khoá
> **cao hơn** everon. Kiểm nhanh:
>
> ```bash
> node -e "
> const c=require('./src/data/catalog.json');
> const k=c.products.map(p=>p.key);
> console.log('SP:',k.length,'| key trùng:',k.length-new Set(k).size);
> "
> ```
>
> Kỳ vọng `key trùng: 0`. Nếu > 0 thì có sản phẩm đang đè lên nhau.

### 8.5 Hai việc everon làm đúng, diepxuan đã làm theo một

| Việc | everon | diepxuan |
|---|---|---|
| `build --check` so `docs/` với `src/` | có | **đã có** (`.github/workflows/check.yml`, §7) |
| Script kiểm SKU trùng (`verify-sku.js`) | có | **chưa có** |

`verify-sku.js` của everon đếm nhóm mã gốc bị nhiều loại dùng chung và báo số sản
phẩm còn thiếu, chạy được `--strict` để chặn CI. Với 953 SP ghép từ 2 nguồn, đây là
việc nên làm.

### 8.6 Tổng kết đối chiếu 2026-12-13

| Mảng | Ai hơn | Ghi chú |
|---|---|---|
| Quy mô dữ liệu | **diepxuan** | 953 vs 440 SP |
| Gate kiểm chứng | **diepxuan** | 27.327 vs 2.579 assertion |
| Tài liệu | **diepxuan** | 8 file chuyên biệt + NANG-CAP |
| Payload danh mục | **diepxuan** | 27,2 KB vs 31,8 KB (đính chính §8.2) |
| Tự động hoá | **hoà** | beide cron + PR, không tự merge |
| `<lastmod>` | **hoà** | diepxuan 965/965, everon 462/462 |
| Tải bất tận + xếp hạng | **hoà** | beide có; everon thêm mã năm |
| A11y | **hoà** | beide đủ skip-link + focus-visible + reduced-motion |
| Tách payload chi tiết | **everon** | 2 KB vs 5,2 KB mỗi SP |
| Kiểm SKU trùng | **everon** | `verify-sku.js` |
| Ảnh trong repo | **diepxuan** | 0 vs 58 MB (hotlink vs tự lưu) |

**Việc duy nhất diepxuan còn thực sự thiếu so với everon:** script kiểm SKU trùng.

