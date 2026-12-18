# Tài liệu dự án diepxuancom

Index tài liệu cho website tổng của Công ty TNHH Điệp Xuân.

## Tài liệu chính

| File | Mô tả |
|---|---|
| [CONTENT.md](CONTENT.md) | **Nguồn dữ liệu chính thức** — đọc trước khi viết bất kỳ nội dung nào |
| [PRODUCTS.md](PRODUCTS.md) | Quy trình đồng bộ sản phẩm từ 2 site con |
| [COMPARISON.md](COMPARISON.md) | **Đối chiếu chức năng** với DreamLand/Everon, lộ trình bổ sung |
| [ARCHITECTURE.md](ARCHITECTURE.md) | Cấu trúc site, quy ước đặt tên, hệ sinh thái các site |
| [SPA.md](SPA.md) | SPA router — chuyển trang không reload, 5 bug dreamland đã tránh, 12 test |
| [DEVELOPMENT.md](DEVELOPMENT.md) | Quy trình sửa nội dung, thêm trang, kiểm chứng |
| [ENVIRONMENT.md](ENVIRONMENT.md) | Yêu cầu môi trường, cấu hình nginx |
| [OPERATIONS.md](OPERATIONS.md) | Triển khai, cache, log, rollback |
| [SECURITY.md](SECURITY.md) | Header bảo mật, chốt chặn, sự cố |
| [NANG-CAP.md](NANG-CAP.md) | **Đối chiếu với everon.site + dreamlandvn.com** — 5 việc nên học từ everon, 3 việc everon nên học lại, §6 đối chiếu dreamland (rủi ro hotlink 927 ảnh, CLS, `<lastmod>`), thứ tự ưu tiên |

## Tài liệu root-level

| File | Mô tả |
|---|---|
| [../README.md](../README.md) | Giới thiệu repo, hệ sinh thái site, chạy thử |
| [../AGENTS.md](../AGENTS.md) | Quy tắc vận hành cho AI agent |
| [../CLAUDE.md](../CLAUDE.md) | Điểm vào cho Claude Code |

## Đọc theo thứ tự

```
docs/README.md (file này)
  └─ CONTENT.md        ← nguồn sự thật về nội dung
  └─ PRODUCTS.md       ← đồng bộ sản phẩm
  └─ COMPARISON.md     ← chức năng còn thiếu + phương án
  └─ SPA.md            ← router chuyển trang không reload
  └─ ARCHITECTURE.md
  └─ DEVELOPMENT.md
       └─ ENVIRONMENT.md / OPERATIONS.md / SECURITY.md
```

## Nguyên tắc cập nhật tài liệu

1. Thông tin doanh nghiệp mới → cập nhật `CONTENT.md` **kèm nguồn**.
2. Thay đổi cấu trúc trang/asset → cập nhật `ARCHITECTURE.md`.
3. Thay đổi quy trình/kiểm chứng → cập nhật `DEVELOPMENT.md`.
4. Thay đổi deploy/cache/log → cập nhật `OPERATIONS.md`.
5. Thay đổi cấu hình máy chủ → cập nhật `ENVIRONMENT.md`.
6. Phát hiện rủi ro bảo mật → ghi vào `SECURITY.md`.
7. Viết tiếng Việt, ưu tiên bảng và đường dẫn file cụ thể.
   **Không mô tả tính năng chưa có trong code.**

---

*Cập nhật lần cuối: 2026-12-14*
