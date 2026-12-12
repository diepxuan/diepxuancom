# Tài liệu dự án diepxuancom

Index tài liệu cho website tĩnh diepxuan.com.

## Tài liệu chính

| File | Mô tả |
|---|---|
| [ARCHITECTURE.md](ARCHITECTURE.md) | Cấu trúc site, luồng tải trang, quy ước đặt tên, asset |
| [DEVELOPMENT.md](DEVELOPMENT.md) | Quy trình sửa nội dung, thêm trang, kiểm chứng trước khi commit |
| [ENVIRONMENT.md](ENVIRONMENT.md) | Yêu cầu môi trường chạy thử và máy chủ web |
| [OPERATIONS.md](OPERATIONS.md) | Triển khai, cache, log, rollback |
| [SECURITY.md](SECURITY.md) | Bề mặt tấn công của site tĩnh, header bảo mật, quản lý bí mật |

## Tài liệu root-level

| File | Mô tả |
|---|---|
| [../README.md](../README.md) | Giới thiệu repo, chạy thử cục bộ, cấu trúc thư mục |
| [../AGENTS.md](../AGENTS.md) | Quy tắc vận hành cho AI agent |
| [../CLAUDE.md](../CLAUDE.md) | Điểm vào cho Claude Code |

## Nguyên tắc cập nhật tài liệu

1. Thay đổi cấu trúc trang hoặc asset → cập nhật `ARCHITECTURE.md`.
2. Thay đổi quy trình làm việc/kiểm chứng → cập nhật `DEVELOPMENT.md`.
3. Thay đổi cách triển khai, cache, log → cập nhật `OPERATIONS.md`.
4. Thay đổi cấu hình máy chủ web → cập nhật `ENVIRONMENT.md`.
5. Phát hiện rủi ro bảo mật → ghi vào `SECURITY.md`.
6. Viết tiếng Việt, ưu tiên bảng và đường dẫn file cụ thể.
   **Không mô tả tính năng chưa có trong code.**

## Cấu trúc docs

```
docs/
├── README.md          # File này
├── ARCHITECTURE.md    # Cấu trúc site
├── DEVELOPMENT.md     # Phát triển
├── ENVIRONMENT.md     # Môi trường
├── OPERATIONS.md      # Vận hành
└── SECURITY.md        # Bảo mật
```

---

*Cập nhật lần cuối: 2026-12-12*
