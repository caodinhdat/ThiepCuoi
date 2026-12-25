# PRD v0.1 — dự thảo
## Mục tiêu
Bán thiệp cưới online với album cho cặp đôi và studio/nhà in ở vùng quê Việt Nam. Thử nhu cầu thực bằng người trả tiền và thời gian tạo thiệp, không coi lượt xem là doanh thu.
## Mốc 01
- Editor demo: dữ liệu cặp đôi, ngày cưới, lời mời, câu chuyện, thời gian và địa điểm hai nhà.
- Chọn 3 hướng phong cách riêng (Đỏ Son, Trắng Mộc, Bản In); hiện là 3 biến thể trên khung nội dung chung. Xem trước cập nhật ngay; thiệp độc lập fixture SSR; ảnh minh hoạ vector nguyên bản.
- Responsive 375px và desktop; link demo có title/description server-render. Không lưu hoặc xuất bản nội dung edit. Không cần kết nối Cloudflare.
## Mốc 02a — cập nhật thẩm mỹ (đã làm bản frontend)
- Kho mẫu hiển thị bìa thiệp thật thay cho ô màu. Sáu hướng riêng: Đỏ Son, Giấy Hoa, Vườn Hoa, Tháng Năm, Trắng Mộc, Bản In. Tên và ngày cưới là HTML chỉnh được, không nằm trong ảnh.
- Giao diện khách có bìa ảnh full-width, phần lời mời, câu chuyện, lịch cưới, album và lời cảm ơn với bảng màu phù hợp.
- Ảnh tạo mới minh hoạ; không chép ảnh đối thủ. Các bìa có ảnh cặp đôi là composite demo; ở bản sản phẩm phải tách ảnh người dùng khỏi layer nền/họa tiết, hỗ trợ tải ảnh/cắt ảnh, xem trước trên điện thoại. Không có nhạc, thanh toán hoặc upload thật trong bước này.
- Nguồn tham chiếu thiết kế: https://www.thiepcuoionline.com.vn/, https://chungdoi.com/, https://ngaychungdoi.com/. Figma V1: https://www.figma.com/design/e6XdCLnaYGO0QQsbhX3JlO. Chưa đồng bộ bản nền vì giới hạn MCP.
## Mốc 02b — pilot lifecycle (đã có code và test local)
Mã truy cập creator, dashboard, lưu nháp/đăng snapshot/thu hồi, khách RSVP và lời chúc riêng, rate limit và validate. Đọc [lifecycle](LIFECYCLE.md) và [security](SECURITY.md). Chưa mở đăng ký hoặc remote, không có dữ liệu thật.
## Mốc 02c (chưa triển khai)
Xác thực và quyền quản trị, dữ liệu bền vững D1, trạng thái draft/published, slug, bản xem trước, album R2 riêng tư, cấp quyền/expiry/xóa, thumbnail và dữ liệu mẫu. Test cô lập tenant và không upload thật cho đến khi bảo vệ được dữ liệu.
## Mốc 03 (sau pilot)
Studio theo tenant, quyền nhân viên, thương hiệu, số lượt mua; RSVP/lời chúc và thanh toán sau khi chốt nghiệp vụ. Chưa cam kết giá, thời hạn album hay lưu ảnh gốc.
## Giả thuyết / cần duyệt
Tên Hỷ Studio là working title. Tập trung studio/nhà in nhưng chưa xác thực đối tác. Xem demo với một đối tác thật trước khi mở rộng kho template. Giá & hạn lưu, khách mời có cần truy cập bằng mã, số ảnh tối đa cần chốt.
