# CLAUDE.md - Hướng dẫn cho Claude Code

File này là điểm vào cho Claude / Claude Code khi làm việc trong repo `diepxuancom`.
Đây **không phải** nguồn sự thật độc lập — mọi quy tắc vận hành nằm ở [AGENTS.md](AGENTS.md).

## 1. Đọc trước khi làm việc

Theo thứ tự:

1. [AGENTS.md](AGENTS.md) — operating instructions.
2. [docs/README.md](docs/README.md) — index tài liệu.
3. [docs/CONTENT.md](docs/CONTENT.md) — **nguồn dữ liệu chính thức**. Bắt buộc đọc trước khi viết bất kỳ nội dung về doanh nghiệp.
4. [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) — cấu trúc site, quy ước.
5. [docs/DEVELOPMENT.md](docs/DEVELOPMENT.md) — quy trình và kiểm chứng.
6. [docs/SECURITY.md](docs/SECURITY.md) — khi chạm header, form, secret.
7. File thật sắp sửa — không đề xuất thay đổi cho code chưa đọc.

## 2. Quy tắc bắt buộc

- Đây là **site tĩnh**: chỉ HTML, CSS, JS thuần.
- Không thêm PHP, framework, database, hay bước build.
- Chỉ sửa file trong repo; không đụng hệ thống ngoài.
- Được tự tạo PR cho task/heartbeat; chỉ commit + push lên PR mới hoặc PR đang mở liên quan; không push main; không tự merge/close.
- 1 task = 1 branch = 1 PR mới, hoặc cập nhật PR đang mở liên quan; không làm việc trực tiếp trên `main`.
- Verify trước khi báo xong: HTML parse, `sitemap.xml` parse, JSON-LD hợp lệ,
  không inline style (CSP), không link gãy, và **mở trình duyệt kiểm tra**.

## 3. Nội dung — quy tắc nghiêm ngặt

> **Không bịa thông tin doanh nghiệp.** Mọi dữ kiện phải có trong
> `docs/CONTENT.md` hoặc hồ sơ tổ chức chính thức.

Đã từng có sự cố: một bản nháp mô tả diepxuan.com là "vật tư và thiết bị
công nghiệp" — hoàn toàn sai — chỉ vì thấy chuỗi dịch `"Products" → "Danh sách
vật tư"` trong file i18n mặc định của Magento. Chi tiết ở `docs/CONTENT.md` mục 1.

Sự thật: Điệp Xuân kinh doanh **chăn ga gối đệm và nội thất phòng ngủ** từ 1991.

Domain đúng: DreamLand `dreamlandvn.com` · Everon `everon.site` ·
WarmDream `warmdream.diepxuan.com`.

## 4. Lưu ý riêng

- Không có template engine: header/nav/footer lặp lại trong mọi file HTML.
  Thêm trang phải sửa **tất cả** trang.
- Repo dùng Git **SHA-256**, không clone vào repo SHA-1.
- `docs/` bị `robots.txt` và nginx chặn; link `.md` chỉ xem được trên GitHub.
- Không có form liên hệ (cố ý, không có backend) — đừng mô tả là "gửi được".
- `og:image` đã khai báo nhưng **file ảnh chưa tồn tại**.

## 5. Ưu tiên khi xung đột

Chỉ dẫn mới nhất từ người dùng → `AGENTS.md` → `docs/SECURITY.md` →
`docs/CONTENT.md` → tài liệu còn lại → code hiện có.

## 6. Kết luận

Claude phải coi `AGENTS.md` + bộ tài liệu trong `docs/` là nguồn vận hành chính.
Không dùng `CLAUDE.md` để override workflow hoặc bỏ qua bước kiểm chứng.

---

*Cập nhật 2026-12-12.*
