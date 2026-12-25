# Thiết kế V3 — Lifecycle của thiệp
Tài liệu thiết kế sản phẩm, tiếp nối Figma V1 và 6 nền được chủ sản phẩm duyệt ngày 25/12/2026. Figma V1: https://www.figma.com/design/e6XdCLnaYGO0QQsbhX3JlO. Không coi bản này đã được đồng bộ Figma.
## Hành trình
| Bước | Màn hình | Hiện trạng / tiêu chí |
|---|---|---|
| 1 | Trang chủ / kho 6 mẫu | Demo, chọn mẫu không làm mất nội dung; ảnh WebP riêng, chữ thật; hiện đủ catalog |
| 2 | Đăng nhập pilot /studio | Mã truy cập 256-bit do chủ hệ thống cấp; không đăng ký công khai; sai mã trả lỗi chung |
| 3 | Dashboard /studio | Danh sách tối đa 20 thiệp mỗi creator, trạng thái nháp/đã xuất bản và số phản hồi |
| 4 | Editor /studio/:slug | 6 mẫu, tên/ngày/lời mời/câu chuyện/lịch hai nhà, tùy chọn RSVP, xem trước; báo chưa lưu |
| 5 | Lưu nháp → xuất bản | Lưu tăng revision; xuất bản snapshot đã lưu; sửa nháp không đổi bản đang public; chặn ghi đè revision cũ |
| 6 | Chia sẻ /i/:slug | Link ngẫu nhiên, chỉ đọc snapshot đã xuất bản; metadata SSR; dừng xuất bản thì 404 |
| 7 | Khách RSVP | Tên, đến/không đến, 0–5 người, lời chúc; thành công hoặc trạng thái lỗi/rate limit; xác minh Turnstile trên remote |
| 8 | Quản lý RSVP | Phản hồi riêng tư, tối đa 100 bản mới nhất và tổng số; không public lời chúc; giới hạn 500 phản hồi/thiệp |
| 9 | Dừng xuất bản | Snapshot không hiển thị nữa; nháp và phản hồi vẫn giữ, có thể xuất bản lại |
## Ngôn ngữ thiết kế
- Giữ 6 nền bìa đã duyệt; dùng bảng màu riêng trong timeline nội dung và form RSVP; form responsive, vùng bấm tối thiểu 44px, lỗi có nội dung thay vì màu đơn thuần.
- Creator UI: burgundy/ivory, nền sạch, card mẫu ảnh dọc, dashboard trạng thái, CTA tách "Lưu bản nháp" và "Xuất bản".
- Guest UI: header artwork, lời mời, câu chuyện, hai lễ, album demo, RSVP theo cài đặt, lời cảm ơn. Form phản hồi mang màu thiệp. Chỉ render ảnh nền mẫu đang chọn ở route khách, không tải cả catalog.
- Các trạng thái lỗi cần xem trên điện thoại thật: chưa login, link sai, nháp/thu hồi, revision conflict, rate limit, thiếu token, ảnh thất bại, tên dài có dấu và mạng chậm.
## Chưa triển khai
Đăng ký công khai + khôi phục tài khoản; email/OAuth, phân quyền studio nhân viên, quản lý gói, thanh toán, upload ảnh và tách layer nền/ảnh thật, album R2, cá nhân hóa tên từng khách, chỉ đường, QR mừng cưới, countdown, hiệu ứng mở thiệp, nhiều layout section, lưu giữ/xóa dữ liệu và xuất danh sách RSVP đầy đủ. Nhạc/giọng nói không nằm trong bản này. Đây là vertical slice pilot, không phải website thương mại hoàn chỉnh.

## V4 — mở rộng sản phẩm
Xem [task 004](../tasks/004-product-v4.md). Các trang độc lập home/catalog/editor/guide/pricing, dashboard lọc, module gia đình/countdown/map/album minh hoạ, danh sách khách dự kiến riêng tư và CSV, đã triển khai. Album sử dụng asset minh hoạ có whitelist; chưa upload ảnh người dùng. Màn gói dịch vụ chỉ đề xuất, không mở thanh toán.
