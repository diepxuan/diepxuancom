# AGENTS.md - Operating Instructions

Quy tắc vận hành cho AI agent làm việc trên repo `diepxuancom` (website tĩnh).
Đọc hết file này trước khi sửa bất kỳ file nào.

> Đây là **project repo**, không phải agent workspace. Không mang persona/cấu hình của workspace khác vào đây.

---

## 0. Boot sequence

Mỗi session đọc theo đúng thứ tự dưới đây, **không chỉ đọc AGENTS.md rồi thao tác luôn**:

1. `AGENTS.md` — file này.
2. [docs/README.md](docs/README.md) — index tài liệu.
3. [docs/CONTENT.md](docs/CONTENT.md) — **nguồn dữ liệu chính thức**. Không viết nội dung doanh nghiệp khi chưa đọc file này.
4. [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) — cấu trúc site, quy ước đặt tên, điểm cần sửa đồng bộ.
5. [docs/COMPARISON.md](docs/COMPARISON.md) — chức năng còn thiếu so với DreamLand/Everon, thứ tự ưu tiên.
6. [docs/DEVELOPMENT.md](docs/DEVELOPMENT.md) — quy trình sửa/thêm trang và kiểm chứng.
7. [docs/OPERATIONS.md](docs/OPERATIONS.md) — khi task chạm deploy, cache, log.
8. [docs/ENVIRONMENT.md](docs/ENVIRONMENT.md) — khi task chạm cấu hình web server.
9. [docs/SECURITY.md](docs/SECURITY.md) — khi task chạm header, form, secret.
10. File thật sắp sửa — **không đề xuất thay đổi cho code chưa đọc**.

Khi tài liệu xung đột, ưu tiên: chỉ dẫn mới nhất trực tiếp từ người dùng → `AGENTS.md` → `docs/SECURITY.md` → tài liệu còn lại → code hiện có.

---

## 1. Bối cảnh

- Đây là **website tĩnh** của DiepXuan tại `diepxuan.com`.
- Toàn bộ nội dung là HTML, CSS, JavaScript thuần.
- **Không** có PHP, framework, database, hay bước build.
- Repo remote: `git@github.com:diepxuan/diepxuancom.git` — dùng **Git SHA-256**.
- Tài liệu chi tiết: [docs/README.md](docs/README.md).

Repo này thay thế website Magento 2 trước đây vì PHP gặp lỗi vận hành
(hết bộ nhớ, cron chết, OpenSearch không khả dụng). Quyết định chuyển sang
tĩnh là có chủ ý — **không** đưa PHP trở lại.

## 2. Phạm vi được sửa

| Được sửa | Không sửa |
|---|---|
| `src/**` — HTML, CSS, JS, data | **`site/**` — OUTPUT sinh tự động** |
| `scripts/**` | Bất kỳ file `.php` nào (không được tạo mới) |
| `docs/**`, `README.md`, `AGENTS.md`, `CLAUDE.md` | `LICENSE` (trừ khi được giao) |
| | `.git/**`, `src/data/product/` (cache) |

**Quy tắc quan trọng:** `site/` là output — sửa tay sẽ bị mất ở lần build sau.
Muốn đổi nội dung: sửa `src/`, rồi chạy `node scripts/build.mjs`.

## 3. Trước khi code

1. Đọc tài liệu liên quan trong `docs/` theo boot sequence.
2. Đọc **toàn bộ** file HTML sắp sửa — cấu trúc header/nav/footer lặp lại ở mọi trang.
3. Xác định thay đổi có cần đồng bộ sang trang khác không:
   thêm trang ⇒ sửa nav + footer của **tất cả** trang, `sitemap.xml`, `README.md`.
4. Không bịa tên class, tên file, đường dẫn — lấy từ code thật.
5. Nếu task mơ hồ: nêu giả định và hỏi lại thay vì đoán.

## 4. Quy ước code

### HTML

- Mỗi trang là một file hoàn chỉnh: `<!DOCTYPE html>` → `<html lang="vi">` → `<head>` → `<body>`.
- `<meta charset="utf-8">` và `<meta name="viewport">` ở mọi trang.
- Mỗi trang có đúng **một** `<h1>`.
- `aria-current="page"` chỉ đặt trên link của trang hiện tại.
- Dùng `alt` cho mọi `<img>`; `alt=""` nếu ảnh trang trí.
- Không dùng `onclick=` hay inline event handler — gắn qua `data-*` và `main.js`.
- Thụt lề 2 dấu cách.

### CSS

- Một file duy nhất `assets/css/style.css`.
- Dùng biến `--dx-*` đã khai báo ở `:root`, không hard-code màu/kích thước.
- Class tiền tố `dx-`, BEM rút gọn: `.dx-nav__link`, `.dx-card--alt`.
- Không dùng `!important` trừ khi có lý do ghi trong comment.
- Không thêm framework CSS ngoài.

### JavaScript

- Một file duy nhất `assets/js/main.js`, vanilla, trong IIFE có `"use strict"`.
- Viết ES5 (`var`, `function`) để tương thích rộng.
- Truy vấn DOM qua `data-*` hook, không phụ thuộc cấu trúc class.
- Không thêm thư viện ngoài nếu chưa được yêu cầu.

### Ngôn ngữ

- Nội dung hiển thị: tiếng Việt.
- Comment trong code: tiếng Việt, chỉ khi cần giải thích "vì sao".
- Tài liệu: tiếng Việt, ưu tiên bảng và đường dẫn file cụ thể.

## 5. Vòng đời task

1. **Đọc task + tài liệu** — xác định trang/asset liên quan.
2. **Audit** — đọc file thật, tìm chỗ cần đồng bộ.
3. **Implement** — đúng scope, không sửa ngoài phạm vi.
4. **Self-review** — nav/footer đã đồng bộ? `aria-current` đúng? link gãy?
5. **Verification** — chạy các bước ở mục 6.
6. **PR review loop** — nếu có PR: đọc comment, fix đến khi không còn blocker.
7. **Documentation** — cập nhật tài liệu theo mục 10.
8. **Báo cáo cuối** — file đổi, lệnh đã chạy, kết quả, việc còn lại.

## 6. Kiểm chứng bắt buộc

```bash
node scripts/check.mjs         # 29.300+ assertion — kiểm tĩnh, gate bắt buộc
node scripts/browser-check.mjs # 32 assertion trên Chromium thật
```

`check.mjs` **không bắt được** lỗi chỉ xuất hiện khi JS chạy (menu mobile,
bấm thumbnail, chọn biến thể, FAB che nội dung). Phải chạy **cả hai**.

Cài Playwright một lần:

```bash
npm install -g playwright && playwright install --with-deps chromium
```

Script kiểm: HTML parse, CSP (không inline), đúng 1 `<h1>`, JSON-LD hợp lệ,
link nội bộ không gãy, sitemap khớp số trang, ảnh đúng origin, giá hợp lệ,
key không trùng, không file PHP.

Kỳ vọng: `✓ 29305 kiểm tra PASS / 0 FAIL`.

Với mọi thay đổi giao diện, phải **chạy thử và mở trên trình duyệt**:

```bash
python3 -m http.server 8000
# kiểm tra: trang chủ, nav, menu mobile < 720px, 404, form liên hệ
```

- Site này **không có test tự động** — kiểm chứng thủ công là bắt buộc.
- Không tuyên bố "đã xong" khi chưa mở trang kiểm tra.

## 7. Git discipline

- **1 task = 1 branch = 1 PR mới**, hoặc cập nhật PR đang mở liên quan. Không làm việc trực tiếp trên `main`.
- Tên branch: `feat/<ten-ngan>`, `fix/<ten-ngan>`, `docs/<ten-ngan>` (lowercase, gạch ngang).
- Được tự tạo PR cho task/heartbeat; chỉ commit + push lên PR mới hoặc PR đang mở liên quan; không push main; không tự merge/close.
- Merge chỉ khi được yêu cầu rõ.
- Commit message theo scope: `feat(site): ...`, `fix(seo): ...`, `docs: ...`.
- Trước khi commit: `git status`, `git diff` để chắc chắn không đưa file rác vào.

### Cảnh báo Git SHA-256

Repo dùng object format **SHA-256**. Không clone nó vào repo SHA-1 (và ngược lại) —
sẽ gặp `fatal: mismatched algorithms: client sha1; server sha256`.
Kiểm tra bằng `git rev-parse --show-object-format`.

## 8. An toàn lệnh

**Read-only — chạy luôn:**

- `git status`, `git log`, `git show`, `git diff`, `git branch -a`, `git remote -v`
- `ls`, `grep`/`rg`, `find`, đọc file
- `curl -I` tới localhost, `python3 -m http.server`
- `nginx -t`

**Ghi trong scope — chạy luôn:**

- Tạo/sửa file trong repo (`*.html`, `assets/`, `docs/`, file agent docs)
- `git checkout -b <branch>`, `git add`, `git commit`
- Tạo PR mới hoặc cập nhật PR đang mở liên quan; commit + push lên nhánh PR đó

**Cần xác nhận trước khi chạy:**

- `gh pr merge|close`
- `systemctl reload nginx` (sau khi `nginx -t` pass)
- Sửa file trong `/etc/nginx/`
- Xoá file/thư mục ngoài repo

**Khi lệnh fail do sandbox/network/permission:** DỪNG, báo rõ lệnh + exit code + lỗi,
không tự retry bằng flag để né sandbox.

## 9. Bảo mật — bắt buộc tuân thủ

- **Không** thêm PHP hoặc mã chạy phía server vào repo.
- **Không** commit secret, token, `.env`, thông tin đăng nhập.
- **Không** đưa inline script/style mới nếu muốn bật CSP (xem `docs/SECURITY.md`).
- **Không** đưa `/var/www/magento` hoặc `/var/www/magento2` vào phục vụ lại.
- Không hạ thấp header bảo mật đã bật.
- Thay đổi liên quan bảo mật phải cập nhật [docs/SECURITY.md](docs/SECURITY.md) trong cùng thay đổi.

## 10. Tài liệu

- Thay đổi cấu trúc trang/asset → cập nhật [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).
- Thay đổi quy trình/kiểm chứng → [docs/DEVELOPMENT.md](docs/DEVELOPMENT.md).
- Thay đổi deploy/cache/log → [docs/OPERATIONS.md](docs/OPERATIONS.md).
- Thay đổi cấu hình máy chủ → [docs/ENVIRONMENT.md](docs/ENVIRONMENT.md).
- Rủi ro bảo mật → [docs/SECURITY.md](docs/SECURITY.md).
- Viết tiếng Việt, ưu tiên bảng và đường dẫn file cụ thể;
  **không mô tả tính năng chưa có trong code**.

## 11. Điều cần tránh

- **Bịa thông tin doanh nghiệp.** Mọi thông tin về công ty, nhãn hàng, sản phẩm,
  địa chỉ, hotline phải có trong `docs/CONTENT.md` hoặc hồ sơ tổ chức chính thức.
  Không suy diễn ngành hàng từ chuỗi dịch i18n, tên cột DB, hay tên class.
  Xem sự cố "vật tư công nghiệp" trong `docs/CONTENT.md` mục 1.
- Đưa domain sai vào site. Everon là `everon.site`, **không phải** `everonqb.com`
  (domain sau không có DNS công khai).
- Đưa PHP/Magento trở lại repo này.
- Thêm bước build khi chưa có quyết định rõ ràng.
- Thêm dependency/CDN ngoài khi chưa cần.
- Thêm trang mới mà quên đồng bộ nav/footer ở các trang khác.
- Đổi tên file trang đã được index mà không thêm redirect.
- Dùng tên file có dấu tiếng Việt.
- Coi nội dung mẫu trong các trang là thông tin chính thức của doanh nghiệp.

## 12. Definition of Done & báo cáo

- [ ] Chỉ sửa `src/**`, `scripts/**`, `docs/**` — **không sửa `site/**`**.
- [ ] Đã chạy `node scripts/build.mjs` sau khi sửa `src/`.
- [ ] `node scripts/check.mjs` → **0 FAIL**.
- [ ] `node scripts/browser-check.mjs` → **TẤT CẢ PASS** (nếu sửa giao diện/JS).
- [ ] Đã chạy `node scripts/pull.mjs` nếu cần dữ liệu sản phẩm mới.
- [ ] Đã kiểm tra thủ công `/san-pham/`: lọc nhãn hàng, lọc danh mục, tìm kiếm.
- [ ] Đã mở một trang chi tiết sản phẩm, ảnh hiển thị được.
- [ ] Tài liệu liên quan đã cập nhật (`ARCHITECTURE.md`, `PRODUCTS.md`).
- [ ] Báo cáo: file đổi, lệnh kiểm chứng, kết quả, giả định/việc còn lại.

## 13. Tham chiếu nhanh

| Tài liệu | Vai trò | Đọc khi nào |
|---|---|---|
| `AGENTS.md` | Operating instructions | Đầu mỗi session |
| `docs/ARCHITECTURE.md` | Cấu trúc site, quy ước | Task chạm HTML/CSS/JS |
| `docs/DEVELOPMENT.md` | Quy trình sửa/kiểm chứng | Trước khi code/verify |
| `docs/OPERATIONS.md` | Deploy, cache, log, rollback | Task vận hành |
| `docs/ENVIRONMENT.md` | Web server, tương thích | Task cấu hình/hạ tầng |
| `docs/SECURITY.md` | Header, secret, sự cố | Task bảo mật |

---

*Cập nhật 2026-12-12.*
