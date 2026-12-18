# Nội dung — nguồn và quy tắc

Tài liệu này ghi **mọi thông tin đúng** được dùng trên site và **nguồn** của nó.
Mục đích: không ai phải suy diễn, không ai bịa nội dung.

## 1. Quy tắc bắt buộc

> **Không viết bất kỳ thông tin nào về doanh nghiệp mà không có nguồn trong
> file này hoặc trong hồ sơ tổ chức chính thức.**

Đã từng có sự cố: một bản nháp mô tả diepxuan.com là "vật tư và thiết bị
công nghiệp" — **sai hoàn toàn**. Nguyên nhân: thấy chuỗi dịch
`"Products" → "Danh sách vật tư"` trong file i18n mặc định của Magento và
suy ra ngành hàng. Chuỗi đó là nhãn dịch của admin Magento, dùng chung cho
mọi site, **không** mô tả ngành nghề.

Từ "vật tư" trong hệ thống Simba (`ma_nhvt` = mã nhóm vật tư) là cách gọi
chung cho **hàng hoá** trong ERP, không phải tên ngành.

## 2. Nguồn chính thức

| Thông tin | Nguồn |
|---|---|
| Lịch sử công ty 1991–2024 | `https://github.com/diepxuan/.github/blob/main/profile/README.md` |
| Mã số thuế, địa chỉ trụ sở | Cùng nguồn trên + `LICENSE` của các repo con |
| Danh mục sản phẩm | `diepxuan/dreamland` và `diepxuan/everon` (`src/data/categories.json`) |
| Nhãn hàng WarmDream | `diepxuan/warmdream` (`README.md`) |

## 3. Thông tin doanh nghiệp đã xác nhận

| Trường | Giá trị |
|---|---|
| Tên | Công ty TNHH Điệp Xuân |
| Tiền thân | Cửa hàng Điệp Xuân, từ năm 1991 |
| Thành lập công ty | 2006 |
| GPĐKKD | 3100349022 |
| Trụ sở chính | 241 Trần Hưng Đạo, Nam Lý 2, Đồng Hới, Quảng Trị |
| Địa chỉ ĐKKD | Khu làng nghề Thuận Đức, Đồng Hới, Quảng Trị |
| Showroom DreamLand | 110 Lý Thường Kiệt, Đồng Phú, Đồng Hới, Quảng Trị |
| Showroom Everon | MG15 Shophouse Vincom, Lâm Úy, Đồng Hới, Quảng Trị |
| Hotline | 0363 089 565 (`+84363089565`) |
| Khu vực | Quảng Trị, Quảng Bình, Thừa Thiên Huế |
| Ngành | Chăn ga gối đệm, nội thất phòng ngủ |

## 4. Nhãn hàng và domain chính thức

| Nhãn hàng | Domain | Năm bắt đầu | Vai trò |
|---|---|---|---|
| DreamLand | `dreamlandvn.com` | 2009 | Nhà phân phối |
| Everon | `everon.site` | 2017 | Đại lý chính hãng |
| WarmDream | `warmdream.diepxuan.com` | — | Nhãn hàng do Điệp Xuân phát triển |

> **Lưu ý domain Everon:** phải dùng `everon.site`. Domain `everonqb.com`
> **không có DNS công khai** — dù vhost trên máy chủ vẫn tồn tại, khách hàng
> thật sẽ không truy cập được. Đã kiểm tra 2026-12-12.

## 5. Danh mục sản phẩm

Lấy từ dữ liệu thật của hai site con:

| Nhãn hàng | Số sản phẩm | Danh mục cấp 1 |
|---|---|---|
| DreamLand | 516 | Bộ sưu tập, Các loại ruột chăn, Các loại ruột gối, Chăn, Đệm, Phụ kiện |
| Everon | 437 | Bộ chăn ga, Chăn và vỏ chăn, Ga, Vỏ gối, Trẻ em, Đệm, K-Bedding, Ruột gối/chăn, Gối, Phụ kiện |

Các danh mục hiển thị trên `san-pham.html` là **nhóm chung** của cả hai nguồn:
bộ chăn ga, chăn và vỏ chăn, ga, vỏ gối, đệm, ruột chăn/ruột gối, phụ kiện,
dành cho trẻ em.

## 6. Điều KHÔNG được viết

Những nội dung sau **không có nguồn** và không được đưa lên site:

- Ngành "vật tư công nghiệp", "thiết bị công nghiệp", "phụ tùng thay thế".
- Số liệu về năng lực sản xuất chưa xác nhận (trừ 3.000 m² / 4.000 m² nhà
  xưởng và 200 lao động — có trong hồ sơ tổ chức).
- Chứng nhận, giải thưởng, đối tác chưa được nêu trong hồ sơ.
- Giá sản phẩm, tồn kho, thời gian giao hàng.
  - Riêng **giá**: lấy từ 2 site con (`src/data/catalog.json`) — **chỉ dùng
    giá gốc**, đã tắt chiết khấu theo yêu cầu 2026-12-18. Xem
    [ARCHITECTURE.md §3j](ARCHITECTURE.md).
- Cam kết bảo hành/đổi trả cụ thể.

## 7. Việc còn thiếu

| Hạng mục | Trạng thái |
|---|---|
| Ảnh OG (Open Graph) | Chưa có — đã khai báo `og:image` nhưng chưa tạo file |
| ~~Logo SVG~~ | **Đã có** 2026-12-14 — `assets/img/logo-diep-xuan.svg` (lấy từ 2 site con) |
| ~~Favicon~~ | **Đã có** 2026-12-14 — dùng cùng logo SVG |
| ~~Trang chính sách~~ | **Đã có 8 trang** (2026-12-12), xem `scripts/policies.mjs` |
| Form liên hệ | Chưa có, cố ý — không có backend; dùng Zalo/hotline |
| Số liệu traffic | Chưa có analytics |

## 7b. Sáp nhập tỉnh — Quảng Bình thành Quảng Trị

Từ 2025, tỉnh Quảng Bình và Quảng Trị **sáp nhập thành tỉnh Quảng Trị**.

| Ngữ cảnh | Dùng tên nào |
|---|---|
| Địa chỉ hiện tại (trụ sở, showroom, JSON-LD) | **Quảng Trị** |
| Mốc lịch sử trước 2025 (1991, 1999, 2006…) | **Quảng Bình** (tên tại thời điểm đó) |
| Khu vực phục vụ | "Quảng Trị, Quảng Bình, Thừa Thiên Huế" |

> Không sửa tên tỉnh trong mốc lịch sử. Câu "Cửa hàng Điệp Xuân tại 110 Lý
> Thường Kiệt, Đồng Hới, Quảng Bình (1991)" là đúng — năm 1991 tỉnh tên là
> Quảng Bình. Sửa thành Quảng Trị sẽ thành sai sử.

## 8. Dữ liệu liên hệ và showroom

Nguồn: `src/data/site.json`, lấy từ `site.json` của dreamland và everon.

| Trường | Giá trị |
|---|---|
| Zalo | `0911825151`, `0363089565` |
| Hotline | `0363 089 565` |
| Giờ mở cửa | 07:30–21:00 hằng ngày |
| 241 Trần Hưng Đạo | **Trụ sở chính** · văn phòng liên hệ · showroom |
| 110 Lý Thường Kiệt | Showroom DreamLand (địa chỉ tiền thân 1991) |
| MG15 Shophouse Vincom | Showroom Everon |

> **Lưu ý:** 2 site con ghi showroom thứ 2 khác nhau (dreamland: Lý Thường Kiệt,
> everon: Vincom MG15). Đã hợp nhất cả ba vào `site.json`. Nếu có showroom đã
> đóng, cần xoá khỏi file này.

## 9. Chính sách — nguồn nội dung

8 trang chính sách ở `scripts/policies.mjs` được viết **chung cho công ty**,
không chép nguyên văn từ site con. Đã kiểm tra nội dung 2 site con **khác
nhau** (ví dụ bảo hành: dreamland nói về đệm DreamLand, everon nói về sản phẩm
có ghi thời hạn). Các con số dùng chung lấy từ everon (đã hoàn thiện hơn):

- Đổi hàng: báo trong 48 giờ, gửi hàng trong 7 ngày
- Phí ship: miễn phí từ 2.000.000đ, dưới mức đó 55.000đ
- Bảo hành: theo công bố nhà sản xuất, xử lý 7–15 ngày làm việc

---

*Cập nhật: 2026-12-12*
