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
| Trụ sở | 110 Lý Thường Kiệt, Đồng Phú, Đồng Hới, Quảng Bình |
| Chi nhánh | 241 Trần Hưng Đạo, Nam Lý, Đồng Hới, Quảng Bình |
| Hotline | 0363 089 565 (`+84363089565`) |
| Khu vực | Quảng Bình, Quảng Trị, Thừa Thiên Huế |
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
- Cam kết bảo hành/đổi trả cụ thể.

## 7. Việc còn thiếu

| Hạng mục | Trạng thái |
|---|---|
| Ảnh OG (Open Graph) | Chưa có — đã khai báo `og:image` nhưng chưa tạo file |
| Logo SVG | Chưa có — dùng monogram chữ "ĐX" |
| Trang chính sách (đổi trả, vận chuyển, bảo mật) | Chưa có |
| Form liên hệ | Chưa có, cố ý — không có backend |
| Số liệu traffic | Chưa có analytics |

---

*Cập nhật: 2026-12-12*
