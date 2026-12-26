# V26 — Quản lý giới thiệu và nhóm mẫu
## Nghiệm thu
- Cấu hình → Kho mẫu: admin đổi tên hiển thị (40 ký tự), mô tả (120 ký tự), nhóm phong cách từ bốn lựa chọn, thấy trước thẻ mẫu và link xem thiệp ở tab riêng; khôi phục tên, mô tả, nhóm mặc định từng mẫu; bỏ thay đổi chưa lưu. Tìm có/không dấu, lọc hiện/ẩn và quyền; bố cục mobile, input label, trạng thái thông báo.
- Trang chủ, catalog, chọn mẫu trong editor/dashboard dùng tên/mô tả đã lưu trên pilot. Tìm kiếm tiếng Việt bỏ dấu, giữ lọc quyền và nhóm mặc định khi admin chưa đổi. Bản demo công khai vẫn dùng fixture, không gọi D1.
- Chỉ sửa metadata giới thiệu và policy trên 9 mẫu gốc; không sửa artwork, không chèn HTML/CSS/URL, đổi renderer, ID, logo hay bố cục của thiệp. Chưa có trình tạo mẫu mới tự do. Nội dung giới thiệu được công khai khi mẫu hiển thị; không gửi metadata mới của mẫu ẩn tới loader thông thường, admin xem riêng. Không thêm dữ liệu riêng tư vào đây.
- Migration 0018 thêm ba cột bounded vào `template_settings`, giữ toàn bộ dữ liệu V14. Các request V14 chỉ sửa policy không làm mất metadata. Dùng endpoint cũ cùng CSRF, write limits, body cap, owner active, admin role trong SQL, revision và bảo vệ ít nhất một mẫu free. No-op nếu revision stale hoặc hết quyền. Validation từ chối markup, URL, control/bidi và enum lạ.
- Không thêm query vào guest published route; metadata không có trong snapshot/canonical URL, đổi hoặc ẩn mẫu không làm thay đổi thiệp đã xuất bản. Giữ media/template quyền cũ; không tạo tài nguyên cloud hay tác động chi phí mới.
## Kiểm thử
- API SQLite: non-admin/anonymous/stale/cross-origin/413/429 trước DB; lưu policy cũ giữ metadata mới; ẩn/lọc/khôi phục mặc định; published snapshot không đổi; demo khóa DB.
- Unit và DOM: độ dài, HTML/URL/bidi, category allowlist; tìm dấu/không dấu, lọc category/paid/hidden, xóa bộ lọc.
- Native Workerd/D1 local: metadata xuất hiện catalog/editor; quyền V14, ngắt truy cập mẫu ẩn giữ nguyên. E2E Chromium mới test UI chỉnh tên, mô tả, nhóm, tìm tên không dấu và reset. Chờ CI chạy tích hợp; local không khẳng định nếu chưa chạy Chromium.
## Handoff
- Branch `feature/v26`; dựa trên V20 `8607277`; chưa push/deploy.
- Task này chỉ thay cấu hình giới thiệu của các mẫu sẵn có. Cần design/artwork/renderer/licensing mới nếu mở rộng thành hệ thống dựng mẫu tự do.
- Đã bổ sung 0018 vào local adapter, pilot/oauth unit fixtures và Workerd check; tích hợp các migration khác theo đúng số thứ tự.

Kết quả branch V26: typecheck, unit/API/DOM **103/103 (26 files)**, build, compiled Worker, Workerd D1/R2 local, config **5/5**, staging OAuth/Turnstile stubs đều PASS. Playwright list 11 cases, có V26 mobile; local Chromium binary thực không tồn tại (`/usr/lib/chromium/chromium`), chưa chạy trình duyệt thật trong worktree. Tích hợp và chạy CI trước khi nghiệm thu.
