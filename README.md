# diepxuancom

Website tĩnh của DiepXuan tại **diepxuan.com**.

Repo này chỉ chứa HTML, CSS và JavaScript thuần — **không** PHP, không framework,
không cơ sở dữ liệu, không bước build.

## Nội dung

| Đường dẫn | Mô tả |
|---|---|
| `index.html` | Trang chủ |
| `gioi-thieu.html` | Giới thiệu doanh nghiệp |
| `san-pham.html` | Danh mục sản phẩm |
| `lien-he.html` | Liên hệ + biểu mẫu (chưa nối backend) |
| `404.html` | Trang báo lỗi |
| `assets/css/style.css` | Toàn bộ stylesheet |
| `assets/js/main.js` | Script: menu mobile, năm hiện tại, form |
| `robots.txt`, `sitemap.xml` | SEO cơ bản |
| `docs/` | Tài liệu dự án |

## Chạy thử cục bộ

Không cần cài đặt gì ngoài Python 3:

```bash
python3 -m http.server 8000
```

Mở <http://localhost:8000/>.

> Mở trực tiếp file `.html` bằng trình duyệt cũng được, nhưng nên chạy qua HTTP server
> để đường dẫn tương đối và `404.html` hoạt động giống production.

## Cấu trúc thư mục

```
.
├── index.html
├── gioi-thieu.html
├── san-pham.html
├── lien-he.html
├── 404.html
├── robots.txt
├── sitemap.xml
├── assets/
│   ├── css/style.css
│   └── js/main.js
├── docs/
│   ├── README.md
│   ├── ARCHITECTURE.md
│   ├── DEVELOPMENT.md
│   ├── ENVIRONMENT.md
│   ├── OPERATIONS.md
│   └── SECURITY.md
├── AGENTS.md
├── CLAUDE.md
└── README.md
```

## Trạng thái

Đây là **bản khung**. Nội dung văn bản trong các trang là mẫu, cần được thay
bằng thông tin chính thức của doanh nghiệp trước khi công bố rộng rãi.

## Tài liệu

Bắt đầu từ [docs/README.md](docs/README.md).

## Giấy phép

Xem [LICENSE](LICENSE) — MIT, Copyright (c) 2026 DXVN.
