# Hỷ Studio — nghiệm thu trước khi mở dịch vụ
Tài liệu vận hành: không phải lệnh triển khai. Trạng thái cloud phải được đối chiếu ngay trước triển khai; test local/CI dùng dữ liệu hư cấu. Không nhập secret, token OAuth, link khách cá nhân, thông tin tài khoản ngân hàng hay ảnh khách vào repo/log/chat.

## 1. Review không cần cấu hình cloud
- Node 24, npm ci; typecheck, unit/API/DOM, test staging config & migrations, build, Workerd/D1/R2 local, provider mock, browser CI. Xem SHA và CI. Không xem CI là xác nhận deployment.
- Người tạo: chọn mẫu → chỉnh thông tin/ảnh → kiểm tra Hỷ Check → preview → publish → chia sẻ → khách phản hồi → theo dõi và ngừng xuất bản. Thử mobile 360/375/390px và desktop, tên tiếng Việt dài, bàn phím, reduced motion.
- Quản trị: quyền user/admin được kiểm tra ở server, không chỉ ẩn UI; quyền gói thử nghiệm không phải thanh toán. Người bên ngoài không đọc dữ liệu riêng tư thiệp khác.
- Benign quota tests local: giới hạn request/body, replay, cap DB/photos, stale revision và tenant isolation. Không stress test remote.
- Đối chiếu manual review và tài liệu migration từng phiên bản; giữ checkpoint commit tốt. Chưa nghiệm thu cloud thực.

## 2. Staging — cần operator có quyền
1. GitHub repo main và Workers Builds demo khớp release SHA. Demo mặc định PILOT_ENABLED=0, không D1/R2; không chỉnh cấu hình demo thành production.
2. D1 staging riêng; xác minh ID, tên, account, dữ liệu, backup nếu có. Xem **toàn bộ** file migrations và chỉ apply pending cho đúng DB staging. Không chạy local pilot against remote.
3. Tạo staging theo [STAGING-V10.md](STAGING-V10.md): locked → Access all traffic → access phase → kiểm tra anonymous bị chặn và tester hợp lệ → active. Giữ preview URLs tắt; không mở route bypass.
4. Google OAuth Web Application, redirect staging chính xác, email test và Access allowlist; Turnstile Managed đúng hostname; direct secrets SESSION_SECRET, TURNSTILE_SECRET, GOOGLE_CLIENT_SECRET, GOOGLE_TEST_EMAILS. Không đặt secret vào vars hoặc chat.
5. Thử hai tài khoản, tạo thiệp thật với dữ liệu hư cấu trong staging, lưu và mở link trên trình duyệt khác có Access, RSVP, revoke, tenant guard. Ghi deployment SHA/ID, D1 migrations và kết quả.
6. Nếu chủ dự án duyệt R2 billing/giới hạn: tạo **bucket Standard riêng tư** tên thiepcuoi-staging-media (không public domain, r2.dev hoặc custom domain). Xác minh Access, bucket privacy và budget trước khi sinh active staging config thêm flags:
   - --media-bucket thiepcuoi-staging-media --media-budget-approved --media-private-verified
   - Các flag này KHÔNG tạo bucket, KHÔNG tự nghiệm thu Cloudflare. Generator giữ R2 tắt mặc định. Kiểm tra dry-run, áp dụng đúng config staging chỉ khi đã xác nhận.
   - Thử ảnh hợp lệ/ảnh lớn/metadata, thiết bị iPhone HEIC (nếu không hỗ trợ phải hiện hướng dẫn), album và ảnh khách pending/approved/removal; xác minh không đọc được ảnh không thuộc published snapshot.
   - Quay lại active không có 3 option media để tắt binding/pilot media khi cần; không xóa bucket.
7. Kiểm tra dashboard admin Vận hành & hạn mức. Đây là aggregate DB nội bộ, không phải billing. Đối chiếu Workers CPU/request, D1 reads/writes, R2 quota và Security Events từ dashboard tài khoản thực bằng test nhỏ ở staging.

## 3. Production HOLD
- Domain sở hữu và Cloudflare zone; bảo vệ WAF edge (đặc biệt API/ảnh/dynamic route), khóa các origin/preview bypass; phân biệt edge 429 và Worker 429 vẫn tiêu invocation. Không stress test dữ liệu thật. Theo dõi ngưỡng 50%/80%, phương án đóng route, rollback.
- D1, R2, OAuth, Turnstile và secrets tách staging; quy trình cấp admin/MFA và khôi phục quyền. Backup/restore có thử nghiệm, retention và xóa theo yêu cầu, xóa R2 orphan thao tác operator verified. Không cam kết lưu trữ vĩnh viễn.
- Kiểm chứng chính sách dữ liệu, điều khoản giá/thời hạn/gia hạn/hoàn tiền cùng chủ dự án. Không coi luồng đơn hàng mô phỏng, cấp quyền thử hay nhu cầu gói là doanh thu. Provider thật cần tài khoản merchant đã duyệt, giá chốt, signature/webhook idempotency/đối soát, kiểm thử sandbox trước khi thu tiền.
- Trải nghiệm thật: Android, Safari iOS và Zalo in-app, chế độ mạng yếu (lite, không autoplay); share card preview Zalo/Facebook, quét QR; ghi lỗi và sửa. Playwright không thay thiết bị thật.
- Pilot nhỏ với studio/nhà in và cặp đôi được cho phép; đo thời gian tạo thiệp/gửi link, lỗi ngày/địa chỉ, RSVP và willingness-to-pay. Không tự mở bán/quảng cáo/thu thập dữ liệu khách trước khi gate hoàn thành.

## 4. Rollback và dữ liệu
- Tắt PILOT_ENABLED, gỡ hoặc khóa route và preview nếu sự cố; Access bảo vệ staging. Tắt media bằng config không có flags.
- Cloudflare rollback chỉ Worker version, **không** đảo schema hoặc khôi phục D1/R2. Xác minh backup riêng trước production migration. Không xóa database/bucket để sửa lỗi.
- Ghi SHA/deployment/version, thời điểm, tài nguyên và log đã redacted. Không chép credential, URL chứa bearer token hoặc ảnh khách sang công cụ báo lỗi.
