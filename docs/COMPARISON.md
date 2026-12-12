# Đối chiếu chức năng với DreamLand và Everon

Tài liệu này so sánh diepxuan.com với hai site con đã hoàn thiện, xác định
**chức năng còn thiếu** và lộ trình bổ sung.

> **Trạng thái:** các mục P0, P1, P2 trong tài liệu này **đã được triển khai**
> ngày 2026-12-12 (PR #5). Xem mục 6 để biết còn gì chưa làm.
>
> **Nguồn đối chiếu:** code tại thời điểm 2026-12-12, đo trực tiếp từ repo:
> - `diepxuan/dreamland` HEAD `2a5c964` (2026-12-06)
> - `diepxuan/everon` HEAD `d805fe7` (2026-12-12)
> - `diepxuan/diepxuancom` HEAD `39e48d0`
>
> Mọi kết luận dưới đây có bằng chứng cụ thể trong code, không suy diễn.

## 1. Quy mô hiện tại

| | DreamLand | Everon | **diepxuan.com** |
|---|---|---|---|
| Trang tĩnh | 10 | 12 | **4** |
| Trang danh mục | 128 | 12 | **1** (dùng chung) |
| Trang chi tiết SP | 516 | 437 | **953** |
| JS (tổng) | 65 KB | 67 KB | **20 KB** |
| Trang chính sách | 8 | 8 | **0** |
| Có SPA router | ✓ | ✓ | ✗ |
| Có kiểm chứng tự động | ✓ | ✓ | ✓ (18204 assertion) |

## 2. Chức năng còn thiếu — có bằng chứng

### 2.1 Trang chi tiết sản phẩm

Đo trên `docs/san-pham/<id>/index.html` của dreamland và
`site/san-pham/<key>/index.html` của diepxuan:

| Chức năng | DreamLand | Everon | diepxuan |
|---|---|---|---|
| Gallery nhiều ảnh | ✓ `#gallery`, `.thumbs` | ✓ `showImage()` | **✗** |
| Chọn biến thể (size/loại) | ✓ `#variant-box`, `#size-picker` | ✓ `#filter-type` | **✗** (chỉ bảng tĩnh) |
| Sản phẩm liên quan | ✓ `#related-mount` | ✓ | **✗** |
| Nút Zalo đặt hàng | ✓ `zaloUrl()`, `zaloMessage()` | ✓ | **✗** |
| Hotline `tel:` | ✓ | ✓ | **✗** |
| Breadcrumb JSON-LD | ✓ `BreadcrumbList` | ✓ | **✗** (có HTML, thiếu JSON-LD) |
| Bảng thông số | ✓ | ✓ | ✓ |
| JSON-LD Product | ✓ | ✓ | ✓ |

**Chi tiết từng chức năng thiếu:**

**a) Gallery nhiều ảnh** — dreamland có `#gallery` + `.thumbs`, hàm
`thumbSrc()` chọn biến thể ảnh theo ngữ cảnh (`-88` cho thumb, `-800` cho
ảnh chính, `1200` cho lightbox). Dữ liệu đã có trong `media[]` của mỗi sản
phẩm — diepxuan chỉ lấy `cover`, bỏ toàn bộ ảnh còn lại.

> **Đo thực tế trên 953 SP (2026-12-12):**
>
> | Số ảnh/SP | Số sản phẩm |
> |---|---|
> | 0 | 26 |
> | 1 | 402 |
> | 2 | 137 |
> | 3 | 130 |
> | 4 | 68 |
> | ≥5 | 190 |
>
> **525/953 SP (55%) có nhiều hơn 1 ảnh** nhưng diepxuan chỉ hiển thị ảnh bìa.
> DreamLand: 337/516. Everon: 188/437.


**b) Chọn biến thể** — dreamland có `#variant-box` với `#size-picker`,
`#other-picker`; đổi size thì cập nhật giá + SKU + Zalo message. diepxuan
hiển thị bảng biến thể **tĩnh**, không tương tác, không cập nhật giá.

**c) Sản phẩm liên quan** — dreamland render `#related-mount` cùng danh mục.

**d) Zalo** — dreamland/everon bán qua Zalo. Có `zaloUrl(phone, message)`,
`zaloMessage(p, variant)` tạo tin nhắn soạn sẵn theo sản phẩm/biến thể.
diepxuan **không có kênh đặt hàng nào** — chỉ dẫn sang site con.

### 2.2 Trang danh sách sản phẩm

| Chức năng | DreamLand | diepxuan |
|---|---|---|
| Tìm kiếm | ✓ `#filter-q` | ✓ `[data-search]` |
| Sắp xếp (giá tăng/giảm, tên) | ✓ `#filter-sort` | **✗** |
| Lọc còn hàng | ✓ `#filter-stock` | **✗** |
| Chip danh mục | ✗ (dùng menu) | ✓ |
| Số kết quả | ✓ | ✓ |
| Xem thêm | ✓ | ✓ |

**Thiếu:** sắp xếp theo giá/tên, và lọc theo tình trạng còn hàng.

> **Chặn kỹ thuật:** lọc "còn hàng" cần dữ liệu tồn kho. `catalog.json` hai
> site con có `status` nhưng **không có `stock`** ở cấp sản phẩm (chỉ có
> trong `variants[].stock`, thường `null`). Không thể làm đúng nếu nguồn
> không cung cấp.

### 2.3 Trang chính sách — thiếu hoàn toàn

Dreamland và Everon đều có **8 trang**, diepxuan có **0**:

| Trang | DreamLand | Everon |
|---|---|---|
| `chinh-sach-bao-hanh.html` | ✓ | ✓ |
| `chinh-sach-doi-tra.html` | ✓ | ✓ |
| `chinh-sach-van-chuyen.html` | ✓ | ✓ |
| `chinh-sach-bao-mat.html` | ✓ | ✓ |
| `dieu-khoan-dich-vu.html` | ✓ | ✓ |
| `huong-dan-mua-hang.html` | ✓ | ✓ |
| `cau-hoi-thuong-gap.html` | ✓ | ✓ |
| `he-thong-cua-hang.html` | ✓ | ✓ |

> **Lưu ý:** nội dung 8 trang này ở hai site con là **của từng nhãn hàng**.
> diepxuan.com là site tổng — dùng lại nguyên văn có thể sai (chính sách
> bảo hành DreamLand khác Everon). Cần anh quyết: viết chính sách chung của
> công ty, hay chỉ dẫn link sang từng site.

### 2.4 Kỹ thuật / hạ tầng

| Hạng mục | DreamLand | Everon | diepxuan |
|---|---|---|---|
| SPA router (không reload) | ✓ `router.js` | ✓ `spa.js` | **✗** |
| Prefetch khi hover | ✓ | ✓ | **✗** |
| Drawer mobile + vuốt | ✓ | ✓ | **✗** (chỉ toggle) |
| Nút liên hệ nổi (FAB) | ✓ `#contact-fab` | ✓ | **✗** |
| Prerender từng trang | ✓ 645 trang | ✓ 460 trang | ✓ 954 trang |
| Script sync dữ liệu | ✓ `scripts/sync/*` | ✓ | ✓ `pull.mjs` |
| Script kiểm chứng | ✓ `check.mjs` | ✓ | ✓ 18204 assertion |
| Analytics | ✗ | ✗ | ✗ |
| PWA / service worker | ✗ | ✗ | ✗ |

**Đánh giá từng mục:**

| Thiếu | Có nên làm? | Lý do |
|---|---|---|
| SPA router | **Không** | Trang tĩnh 4 trang, điều hướng nhanh rồi. Router gây 5 bug thật ở dreamland (rò rỉ listener, JSON-LD tích luỹ, drawer không đóng, focus rơi). Đổi lại: tiết kiệm ~200ms mỗi click. **Không đáng.** |
| Prefetch | **Có, dễ** | ~15 dòng JS. Hover link → `<link rel=prefetch>`. Cải thiện cảm giác nhanh. |
| Drawer + vuốt | **Tuỳ** | Hiện dùng toggle đơn giản; hoạt động được. Vuốt là "nice to have". |
| Nút liên hệ nổi | **Có, dễ** | Zalo/hotline luôn hiện. Quan trọng vì diepxuan chưa có kênh đặt hàng. |
| Analytics | **Cần quyết** | Cả 3 site đều không có. Không đo được traffic. Cần anh chọn dịch vụ. |

## 3. Thứ tự ưu tiên đề xuất

### P0 — Ảnh hưởng trực tiếp việc bán hàng

| # | Việc | Vì sao | Công |
|---|---|---|---|
| 1 | **Nút Zalo + hotline trên trang chi tiết** | Khách xem SP không có cách liên hệ. Dreamland/everon đều có. | ~1 ngày |
| 2 | **Gallery nhiều ảnh** | Dữ liệu `media[]` đã có, đang bỏ phí. Ảnh chỉ 1 góc khó quyết định mua. | ~1 ngày |
| 3 | **Chọn biến thể tương tác** | 953 SP, nhiều SP có hàng chục biến thể (Everon EPM24062 có 27). Bảng tĩnh không dùng được. | ~1,5 ngày |

### P1 — Cải thiện trải nghiệm

| # | Việc | Công |
|---|---|---|
| 4 | Sắp xếp theo giá/tên ở trang danh sách | ~0,5 ngày |
| 5 | Sản phẩm liên quan (cùng danh mục) | ~0,5 ngày |
| 6 | Nút liên hệ nổi (Zalo/hotline) | ~0,5 ngày |
| 7 | Breadcrumb JSON-LD | ~0,5 giờ |

### P2 — Tuỳ chọn

| # | Việc | Ghi chú |
|---|---|---|
| 8 | 8 trang chính sách | Cần anh quyết nội dung: chung hay riêng |
| 9 | Prefetch khi hover | Dễ, hiệu quả nhỏ |
| 10 | Analytics | Cần chọn dịch vụ, có thể ảnh hưởng CSP |
| 11 | Lọc "còn hàng" | **Bị chặn**: nguồn không có dữ liệu tồn kho |

### Không nên làm

| Việc | Lý do |
|---|---|
| SPA router | 5 bug thật ở dreamland; lợi ích không tương xứng với 4 trang |
| Tự viết heatmap/A-B testing | Ngoài phạm vi, chưa có nhu cầu |

## 4. Chặn kỹ thuật cần biết trước

| Việc | Chặn |
|---|---|
| Lọc "còn hàng" | `catalog.json` **không có** `stock` cấp sản phẩm (đo: 0/953 SP có trường này). Trong `variants[]` trường `stock` tồn tại nhưng giá trị `null` toàn bộ. Cần 2 site con cung cấp tồn kho trước. |
| Gallery | Cần `media[]` đầy đủ — **đã có** trong `data/product/<id>.json` (55% SP có >1 ảnh), nhưng `pull.mjs` hiện chỉ giữ `cover`. Phải sửa `pull.mjs` để lấy toàn bộ `media[]`. |
| Chọn biến thể | `variants[]` đã có đủ (sku, size, setType, price). Không bị chặn. |
| Zalo | Cần số Zalo chính thức. Dreamland/Everon dùng `site.json` → `zalo[]`. diepxuan **chưa có** file này. Cần anh cung cấp số. |
| Ảnh gallery | Dùng URL trực tiếp như hiện tại — cần mở rộng CSP `img-src` nếu thêm origin. Dreamland và Everon đã có trong CSP. |

## 5. Câu hỏi cần anh quyết

1. **Số Zalo** của công ty để làm nút đặt hàng (dreamland dùng 2 số:
   `0911825151`, `0363089565` — có dùng lại không?).
2. **8 trang chính sách**: viết chính sách chung của Điệp Xuân, hay chỉ
   dẫn link sang từng nhãn hàng?
3. **Analytics**: có cần không, dùng dịch vụ nào (ảnh hưởng CSP)?

---

*Đối chiếu ngày 2026-12-12. Cập nhật lại khi hai site con đổi cấu trúc.*

## 6. Kết quả triển khai (2026-12-12)

Đã làm toàn bộ P0, P1, P2 (trừ các mục ghi rõ "không nên làm").

### Đã hoàn thành

| # | Chức năng | File | Kiểm chứng |
|---|---|---|---|
| 1 | Nút Zalo + hotline | `scripts/build.mjs`, `src/data/site.json` | 2 nút Zalo, 1 hotline mỗi trang SP |
| 2 | Gallery nhiều ảnh | `src/assets/js/detail.js` | 525/953 SP có thumbnail |
| 3 | Chọn biến thể tương tác | `src/assets/js/detail.js` | Giá đổi 1.590.000 → 1.790.000 khi chọn size |
| 4 | Sắp xếp giá/tên | `src/assets/js/products.js` | 3 chế độ, đúng thứ tự |
| 5 | Sản phẩm liên quan | `scripts/build.mjs` | 4 SP cùng danh mục |
| 6 | Nút liên hệ nổi | `src/assets/js/main.js` | Có ở mọi trang |
| 7 | Breadcrumb JSON-LD | `scripts/build.mjs` | `BreadcrumbList` mỗi trang SP |
| 8 | 8 trang chính sách | `scripts/policies.mjs` | 8/8 trang, 200 |
| 9 | Prefetch khi hover | `src/assets/js/prefetch.js` | Có ở mọi trang |

### Nguồn dữ liệu mới

`src/data/site.json` — lấy từ `site.json` của dreamland và everon (giống nhau
ở phần Zalo/hotline/giờ), hợp nhất danh sách showroom:

| Showroom | Nguồn |
|---|---|
| 110 Lý Thường Kiệt (trụ sở) | dreamland |
| 241 Trần Hưng Đạo | cả hai |
| MG15 Shophouse Vincom | everon |

Zalo: `0911825151`, `0363089565`. Hotline: `0363 089 565`. Giờ: 07:30–21:00.

### Về 8 trang chính sách

Nội dung **không dùng lại nguyên văn** của site con (đã kiểm tra: chính sách
bảo hành dreamland và everon khác nhau — dreamland nói về đệm DreamLand,
everon nói về sản phẩm có ghi thời hạn bảo hành). Đã viết bản **chung cho
công ty**, giữ các điều khoản áp dụng cho cả hai nhãn:

- Thời hạn đổi hàng: 48 giờ báo, 7 ngày gửi hàng
- Phí ship: miễn phí từ 2.000.000đ, dưới mức đó 55.000đ
- Phạm vi: Quảng Bình, Quảng Trị; tỉnh khác qua đối tác

### Kiểm chứng

```
node scripts/check.mjs  →  ✓ 30108 kiểm tra PASS / 0 FAIL
```

Check mới thêm:
- `[9c]` mỗi trang SP phải có gallery, Zalo, hotline, FAB, breadcrumb
- `[9d]` trang danh sách phải có 3 chế độ sắp xếp
- `[9e]` 8 trang chính sách phải tồn tại

### Còn lại (chưa làm)

| Việc | Lý do |
|---|---|
| Analytics | Chưa chọn dịch vụ; sẽ ảnh hưởng CSP |
| Lọc "còn hàng" | **Bị chặn**: 0/953 SP có `stock` trong nguồn |
| SPA router | **Không nên làm** — xem mục 3 |

---

*Triển khai: 2026-12-12*
