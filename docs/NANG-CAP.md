# NÂNG CẤP.md — Đối chiếu diepxuan.com với everon.site

> **Trạng thái:** đề xuất, viết 2026-12-12. Chưa triển khai.
> **Mục đích:** liệt kê những gì `everon.site` đang làm tốt hơn `diepxuan.com`,
> kèm số đo thật và cách áp dụng. Dùng làm backlog cải tiến.
> **Nguồn số liệu:** đo trực tiếp trên hai repo ngày 2026-12-12.

---

## 0. Tóm tắt một bảng

| Năng lực | diepxuan.com | everon.site | Ai hơn |
|---|---|---|---|
| Số sản phẩm | 953 | 437 | diepxuan |
| Trang chi tiết prerender | 953 | 437 | hoà |
| **Gate kiểm chứng** | **18.204 assertion** | 2.569 | **diepxuan** |
| **Tự động đồng bộ** | **không có** (chạy tay) | cron 3h + PR tự động | **everon** |
| **Tài liệu** | **8 file chuyên biệt** | 1 README | **diepxuan** |
| Payload catalog (gzip) | **130 KB** | **32 KB** | **everon** |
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

**Hiện tại diepxuan:** 1 file `catalog.json` **2,4 MB** (130 KB gzip) chứa **toàn bộ** 953 SP kèm mọi biến thể, ảnh, mô tả.

Đo thực tế: mở trang danh mục là tải hết 130 KB gzip — dù khách chỉ xem 20 thẻ đầu.

**everon làm:** chia 3 tầng

| File | Dung lượng | Dùng khi nào |
|---|---|---|
| `data/catalog.json` | **32 KB gzip** (336 KB thô) | trang chủ, danh mục — chỉ trường cần cho thẻ |
| `data/product/<sku>.json` | ~2 KB | trang chi tiết — tải đúng 1 file |
| `data/products.json` | 5,7 MB | **không phục vụ client** — nguồn sự thật cho build |

**Kết quả:** 130 KB → **32 KB** (−75%) cho lần tải đầu. Trang chi tiết tải thêm 2 KB thay vì toàn bộ catalog.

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

### 2.1 Gate 18.204 assertion (everon chỉ 2.569)

**Đo:**

```
diepxuan  node scripts/check.mjs  ->  18.204 kiểm tra PASS / 0 FAIL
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

### 2.3 Không lưu ảnh trong repo (7,3 MB vs 55 MB)

**Đo:**

```
diepxuan  site/       7,3 MB   (0 ảnh — trỏ thẳng CDN site con)
everon    docs/      55,0 MB   (1.944 ảnh tự lưu)
```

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
