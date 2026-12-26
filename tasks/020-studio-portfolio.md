# V20 – Không gian dự án khách hàng Studio
## Scope / tiêu chí nghiệm thu
- Studio đang có quyền nâng cao hoặc admin chỉ quản lý các thiệp do chính tài khoản mình tạo, tối đa 20 thiệp pilot. Không tăng quota, không tích hợp thu tiền, không cấp quyền nhân viên hoặc chia sẻ mật khẩu.
- Màn **Dự án khách hàng** tìm theo tên có/không dấu, lọc 4 trạng thái tiến độ, liên kết chỉnh sửa và chia sẻ. Trạng thái do chủ thiệp cập nhật thủ công; chỉ bàn giao mới khi thiệp đã xuất bản. Không đánh dấu đã gửi hoặc đã được khách duyệt tự động.
- Ghi chú nội bộ giới hạn 500 ký tự; không lẫn dữ liệu công khai. Đường dẫn bàn giao chỉ là link thiệp chung đã xuất bản, không chứa thông tin riêng, mã sửa hoặc token khách.
- Công khai tên studio **theo từng thiệp đã xuất bản**, tách riêng nút công khai/ẩn. Chỉ văn bản tối đa 70 ký tự, không HTML, đường dẫn, email, ảnh hay nhúng. Khách xem không cần đăng nhập. Hết hạn hoặc thu hồi quyền Studio tạm ẩn tên studio nhưng không hủy xuất bản; khi quyền khôi phục, tên đã chọn hiện lại. Thu hồi thiệp cũng ẩn tên.
- Migration 0013 thêm tối đa một hàng quản lý tiến độ/thiệp, FK invitations. Kiểm tra entitlement, owner và revision trong cùng câu lệnh upsert. CSRF, giới hạn request, body 16 KiB, per-owner rate limit dùng hàng rào API sẵn có; đọc SSR có READ_LIMIT trước DB, truy vấn public credit chỉ lấy trường đã công khai.
## Kiểm thử
- Unit/API SQLite fixture: quyền free/couple/Studio hết hạn, owner/admin cô lập, CSRF, 413, 429 trước DB, revision stale, trạng thái đã giao, public credit explicit, thu hồi/khôi phục quyền, unpublish.
- Workerd local D1: GET portfolio 403/200, workflow, public credit SSR & private notes không xuất hiện, hết hạn không mất link.
- Chromium pilot: thao tác mobile portfolio, tìm tên, lưu trạng thái, công khai credit, kiểm tra khách không có note, thu hồi quyền. CI cần xác nhận trình duyệt thật; không coi test đã pass nếu mới thêm.
## Handoff
Code branch feature/v20; typecheck, build, 80 tests unit/API/UI (20 files) và Workerd local PASS; test:worker, test:staging (5/5), test:staging-oauth, export-demo PASS. Chromium chưa chạy tại cloud checkout do executable Chromium không tồn tại; có E2E mới trong CI. Sau khi tích hợp chạy lại lifecycle và Playwright trên main; migrate 0013 trong môi trường staging chỉ khi chủ repo sẵn sàng. Chưa deploy và chưa thanh toán thật. Không dùng dữ liệu thật khi pilot chưa được bảo vệ.
