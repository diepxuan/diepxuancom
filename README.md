# diepxuancom

Website tổng của **Công ty TNHH Điệp Xuân** tại **diepxuan.com**.

Giới thiệu công ty, các nhãn hàng (DreamLand, Everon, WarmDream) và danh mục
sản phẩm chăn ga gối đệm. Repo chỉ chứa HTML, CSS, JavaScript thuần —
**không** PHP, không framework, không cơ sở dữ liệu, không bước build.

## Nội dung

| Đường dẫn | Mô tả |
|---|---|
| `index.html` | Trang chủ — công ty, 3 nhãn hàng, showroom |
| `gioi-thieu.html` | Lịch sử công ty 1991–2024, thông tin doanh nghiệp |
| `san-pham.html` | Danh mục sản phẩm, dẫn sang từng nhãn hàng |
| `lien-he.html` | Showroom, hotline, thông tin công ty |
| `404.html` | Trang báo lỗi |
| `assets/css/style.css` | Toàn bộ stylesheet |
| `assets/js/main.js` | Script: menu mobile, năm hiện tại |
| `robots.txt`, `sitemap.xml` | SEO cơ bản |
| `docs/` | Tài liệu dự án |

## Hệ sinh thái website

| Site | Nhãn hàng | Repo |
|---|---|---|
| `diepxuan.com` | Công ty TNHH Điệp Xuân (site tổng) | repo này |
| `dreamlandvn.com` | DreamLand | `diepxuan/dreamland` |
| `everon.site` | Everon | `diepxuan/everon` |
| `warmdream.diepxuan.com` | WarmDream | `diepxuan/warmdream` |

> Thông tin doanh nghiệp (địa chỉ, hotline, GPĐKKD) lấy từ hồ sơ tổ chức
> Điệp Xuân. Không tự suy diễn ngành hàng — xem `docs/CONTENT.md`.

## Chạy thử cục bộ

Không cần cài đặt gì ngoài Python 3:

```bash
python3 -m http.server 8000
```

Mở <http://localhost:8000/>.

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
│   ├── CONTENT.md
│   ├── DEVELOPMENT.md
│   ├── ENVIRONMENT.md
│   ├── OPERATIONS.md
│   └── SECURITY.md
├── AGENTS.md
├── CLAUDE.md
└── README.md
```

## Giấy phép

Xem [LICENSE](LICENSE) — MIT, Copyright (c) 2026 DXVN.
