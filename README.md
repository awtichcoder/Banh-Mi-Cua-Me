# Bánh Mì của Mẹ

Landing page cho xe bánh mì – xôi của mẹ ở **50 Tôn Đức Thắng, Sa Đéc, Đồng Tháp**.

Web tĩnh 100%: chỉ HTML + CSS + JavaScript thuần. Không cần backend, không cần build, không cần cài thư viện.

## Cấu trúc thư mục

```
banh-mi-cua-me/
├── index.html          Toàn bộ nội dung trang (chữ, giá, địa chỉ… sửa ở đây)
├── css/style.css       Hiệu ứng, animation, responsive cho điện thoại
├── js/main.js          Ổ bánh mì 3D (WebGL tự viết) + nút tách lớp
└── assets/img/         Logo và ảnh
```

## Xem thử trên máy

Mở trực tiếp `index.html` bằng trình duyệt là chạy. Hoặc chạy một server nhỏ:

```bash
cd banh-mi-cua-me
python3 -m http.server 8000
# rồi mở http://localhost:8000
```

## Đưa lên mạng miễn phí với Cloudflare Pages

1. Tạo tài khoản tại https://dash.cloudflare.com (miễn phí).
2. Vào **Workers & Pages → Create → Pages → Upload assets** (tải thẳng thư mục lên, không cần Git).
3. Đặt tên dự án, ví dụ `banh-mi-cua-me`, rồi kéo thả **cả thư mục** `banh-mi-cua-me` vào.
4. Bấm **Deploy**. Trang sẽ chạy ở `https://banh-mi-cua-me.pages.dev`.

Muốn sửa nội dung sau này: sửa file, rồi vào dự án → **Create deployment** → tải thư mục lên lại.

> Nếu bạn dùng GitHub: đẩy thư mục này lên một repo, rồi chọn **Connect to Git** thay cho Upload. Build command để trống, output directory là `/`. Mỗi lần `git push` trang sẽ tự cập nhật.

## Bật thống kê lượt truy cập (không cần backend)

1. Vào dự án Pages vừa tạo → **Metrics** → bấm **Enable** ở mục Web Analytics.
2. Cloudflare tự chèn mã thống kê ở lần deploy kế tiếp, nên bạn deploy lại một lần.
3. Xem số liệu ở trang **Web Analytics** trong bảng điều khiển Cloudflare (chọn đúng dự án): lượt xem, lượt truy cập, trang được xem nhiều, quốc gia, thiết bị, nguồn truy cập.

Tùy chọn: muốn xem khách bấm vào đâu (bản đồ nhiệt, video phiên truy cập) thì tạo dự án ở https://clarity.microsoft.com và dán đoạn mã họ đưa vào ngay trước `</head>` trong `index.html`.

## Sửa nội dung thường gặp

| Muốn sửa | Tìm trong `index.html` |
|---|---|
| Giá bánh mì / xôi | `Thập cẩm`, `Trứng`, `Xíu mại`, `Gà xé`, `Xá xíu` |
| Giờ bán | `Sáng 06:00` |
| Số điện thoại / Zalo | `0963730809` (có ở nút Gọi, nút Zalo, chân trang, phần mô tả SEO) |
| Địa chỉ | `50 Tôn Đức Thắng` |
| Link Google Maps | `maps.app.goo.gl` |
| Câu chuyện của mẹ | `Sáu giờ sáng` |

Đổi ảnh: chép ảnh mới vào `assets/img/` cùng tên với ảnh cũ (nên dưới 300 KB, rộng khoảng 1200px).

## Ghi chú kỹ thuật

- **3D:** WebGL 1 tự viết (khoảng 300 dòng trong `js/main.js`), không dùng Three.js. Ổ bánh được dựng từ hình học tự sinh (vỏ bánh, pa-tê, chả lụa, thịt nguội, dưa leo, đồ chua, ngò, ớt), có ánh sáng Blinn-Phong, bóng đổ mềm, kéo để xoay. Máy không có WebGL sẽ tự hiện ảnh thay thế.
- **Hiệu năng:** cảnh 3D tự dừng khi cuộn khỏi màn hình; độ phân giải giảm trên điện thoại; ảnh bên dưới trang chỉ tải khi cuộn tới.
- **Responsive:** đã chỉnh cho điện thoại (≥320px), máy tính bảng và máy tính. Hiệu ứng nghiêng khi rê chuột chỉ bật trên máy có chuột.
- **Truy cập:** tôn trọng cài đặt "giảm chuyển động" của hệ điều hành; nút đủ lớn để chạm (≥44px).
- **SEO:** có thẻ mô tả, Open Graph khi chia sẻ link lên Facebook/Zalo, và dữ liệu có cấu trúc `Restaurant` (địa chỉ, số điện thoại) cho Google. Sau khi có tên miền thật, nên đổi `og:image` thành đường dẫn đầy đủ, ví dụ `https://banh-mi-cua-me.pages.dev/assets/img/xe-banh.jpg`, để ảnh hiện khi chia sẻ link.
- **Ảnh:** ảnh khay nhân, ổ bánh trên đĩa, bánh mì cầm tay và xôi xá xíu trông như lấy trên mạng. Nên thay bằng ảnh tự chụp ở xe để tránh vấn đề bản quyền.
