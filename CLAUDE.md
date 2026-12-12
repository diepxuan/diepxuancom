# CLAUDE.md - Hướng dẫn cho Claude Code

File này là điểm vào cho Claude / Claude Code khi làm việc trong repo `diepxuancom`.
Đây **không phải** nguồn sự thật độc lập — mọi quy tắc vận hành nằm ở [AGENTS.md](AGENTS.md).

## 1. Đọc trước khi làm việc

Theo thứ tự:

1. [AGENTS.md](AGENTS.md) — operating instructions.
2. [docs/README.md](docs/README.md) — index tài liệu.
3. [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) — cấu trúc site, quy ước.
4. [docs/DEVELOPMENT.md](docs/DEVELOPMENT.md) — quy trình và kiểm chứng.
5. [docs/SECURITY.md](docs/SECURITY.md) — khi chạm header, form, secret.
6. File thật sắp sửa — không đề xuất thay đổi cho code chưa đọc.

## 2. Quy tắc bắt buộc

- Đây là **site tĩnh**: chỉ HTML, CSS, JS thuần.
- Không thêm PHP, framework, database, hay bước build.
- Chỉ sửa file trong repo; không đụng hệ thống ngoài.
- Không tự push/tạo PR/merge khi chưa được yêu cầu rõ.
- 1 task = 1 branch = 1 PR; không làm việc trực tiếp trên `main`.
- Verify trước khi báo xong: HTML parse, `sitemap.xml` parse, không tham chiếu `.php`,
  không link gãy, và **mở trình duyệt kiểm tra**.
- Nội dung trong các trang là bản khung — không coi là thông tin chính thức.

## 3. Lưu ý riêng

- Không có template engine: header/nav/footer lặp lại trong mọi file HTML.
  Thêm trang phải sửa **tất cả** trang.
- Repo dùng Git **SHA-256**, không clone vào repo SHA-1.
- `docs/` bị `robots.txt` chặn; link `.md` chỉ xem được trên GitHub.
- Form liên hệ **chưa** nối backend — đừng mô tả nó là "gửi được".

## 4. Ưu tiên khi xung đột

Chỉ dẫn mới nhất từ người dùng → `AGENTS.md` → `docs/SECURITY.md` → tài liệu còn lại → code hiện có.

## 5. Kết luận

Claude phải coi `AGENTS.md` + bộ tài liệu trong `docs/` là nguồn vận hành chính.
Không dùng `CLAUDE.md` để override workflow hoặc bỏ qua bước kiểm chứng.

---

*Cập nhật 2026-12-12.*
