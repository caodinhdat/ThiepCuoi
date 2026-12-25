# V12 – gói dịch vụ và nhu cầu nâng cấp (25/12/2026)
## Tiêu chí
- Trang /pricing có 3 gói, giá giả định (0, 149.000đ/thiệp, 399.000đ/nhóm 5 thiệp/tháng); dự toán theo 1–20 thiệp, giải thích phí định kỳ vs một lần. Đây là số giả định thử UX, chưa xác thực nhu cầu hoặc chốt giá; không thay đổi các quota pilot.
- Người dùng đã đăng nhập chọn gói và số lượng, lưu lại nhu cầu riêng tư, reload thấy lựa chọn. Điều hướng từ bảng giá vào billing mang theo lựa chọn để xem trước, không tự lưu. Tài khoản khác không thấy hoặc sửa. Đổi về dùng thử thay thế lựa chọn cũ. Không gửi ra ngoài, không tạo đơn hàng, không thu tiền; không mô phỏng giao dịch thành công.
- Migration 0007 một dòng/creator, ràng buộc plan và quantity, optimistic revision, chủ tài khoản lấy từ phiên xác thực, endpoint cùng origin/POST, giới hạn IP, toàn hệ thống, owner, body size và trạng thái active. Không cấp entitlement, không nới hạn 20 thiệp hoặc quota ảnh.
- Workers demo đã được chủ repo mở URL thiepcuoi.caodat2210.workers.dev; giữ workers_dev=true cho demo không DB/R2, PILOT_ENABLED=0 và preview_urls=false. Staging backend vẫn có config riêng và mặc định khóa route; chỉ kích hoạt khi đủ Access, secrets, D1, Turnstile. Không đặt giá chính thức, không mở thanh toán hoặc mua dịch vụ. Không migrate remote.
- Tiếp theo: staging với Google/D1 thật và pilot qua Access; xác nhận mô hình giá, thời hạn lưu giữ, thanh toán và quy trình hoàn tiền trước khi cấp quyền trả phí.
## Kiểm tra bàn giao
- Typecheck (Wrangler types, RR typegen, tsc -b), Vitest 64/64 (gồm 2 DOM UI), staging-config 4/4, production Vite build, compiled Worker, Workerd + D1/R2 local, staging Google/Turnstile stub: pass.
- Wrangler deploy dry-run: pass, 63 assets và 4 modules; chỉ READ_LIMIT, PILOT_ENABLED=0. Không gửi deployment remote từ CLI.
- Playwright local không launch được Chromium (binary hệ thống thiếu, CDN download 403). E2E V12 đã thêm vào GitHub CI để chạy native Chromium; kết quả phải xem theo SHA sau push, không tuyên bố pass trước khi có CI.
