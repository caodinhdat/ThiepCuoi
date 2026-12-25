# 002a — Bộ nền thiệp và kho mẫu
## Yêu cầu
Tham chiếu ảnh kho mẫu PudWedding của chủ sản phẩm và các nhóm mẫu ChungDoi/Ngày Chung Đôi. Tạo mỹ thuật riêng, bìa đầy đủ (không chỉ bảng màu), ảnh minh hoạ có thể xem trước. Figma V1 tại https://www.figma.com/design/e6XdCLnaYGO0QQsbhX3JlO; V2 chưa đồng bộ vì Figma Starter MCP báo hết lượt.
## Nguồn ảnh
Ảnh do ImageGen tạo từ brief gốc, 1024×1536, không dùng ảnh/tên khách thật hoặc file đối thủ. WebP nén từ PNG để phục vụ trình duyệt. Asset nằm trong public/art/covers; chữ tên/ngày được render riêng.
| ID | Brief nền | Hướng ảnh sản phẩm |
|---|---|---|
| do-son | Parchment, đỏ son, áo dài, mây vàng, hoa mai | Minh hoạ theo mẫu cố định hoặc thiết kế minh hoạ riêng |
| giay-hoa | Giấy xé, ảnh film dưới voan, hoa khô | Khung giấy độc lập và ảnh thật thay được |
| vuon-hoa | Gouache, vòm hoa mẫu đơn, nền kem | Minh họa cố định hoặc lựa chọn nhân vật |
| dong-co | Ảnh cưới đồng cỏ, rừng xanh, vùng chữ tối | Ảnh thật làm nền, lớp phủ bảo đảm đọc chữ |
| trang-moc | Giấy cotton trắng, vòm dập nổi, hoa rum | Nền độc lập, không có ảnh cặp đôi |
| ban-in | Bìa tạp chí, giấy be, ảnh cưới đen trắng | Khung và ảnh khách thay được |
## Nghiệm thu
- 6 thumbnail riêng, có tên/ngày minh họa và trạng thái chọn mẫu; đổi mẫu giữ dữ liệu đã nhập.
- Thiệp có nền bìa, tên/ngày chỉnh được, bảng màu nội dung theo mẫu; giữ lịch hai nhà, câu chuyện, album minh họa và lời cảm ơn.
- Các asset tự chứa trong demo HTML offline; không thêm phụ thuộc mạng, nhạc, upload hay lưu dữ liệu thực.
## Tiếp theo
Sau khi duyệt phong cách, tạo layer nền/họa tiết độc lập với ảnh cá nhân, nhiều bố cục section, animation mở thiệp có prefers-reduced-motion, bổ sung RSVP thực và album, cập nhật Figma khi truy cập phục hồi. Không xem bản demo là triển khai đầy đủ SaaS.
## Kiểm thử và bàn giao
- Typecheck, build client/SSR và Vitest (6 tests) đều pass.
- HTML tự chứa: jsdom xác nhận cả 6 file WebP nhúng hợp lệ, chọn từng mẫu đổi đúng background, giữ 2 lễ, nút cuộn giữ route, liên kết mở mẫu và route khách mở riêng đúng dữ liệu. Không chứng minh layout trên trình duyệt thật.
- Chưa chạy E2E/visual Chromium: wrapper hệ thống thiếu executable. Chưa kiểm thử SSR runtime, ảnh upload hay lưu trữ. Cần mở HTML trong Chrome/Edge để duyệt bìa/độ dài tên và bố cục mobile.
