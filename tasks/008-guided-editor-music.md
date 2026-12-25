# V8 – UX tạo thiệp và nhạc nền
Ngày 25/12/2026.
## Hành trình
Rà soát source-level toàn bộ từ chọn mẫu đến guest RSVP. Sáu bước editor (mẫu, cặp đôi, lịch, album, nhạc, tuỳ chọn), bước trước/tiếp, thanh tiến độ, trạng thái lưu, mobile shortcut chỉnh/xem/lưu, nhắc lưu khi rời qua các link nội bộ hoặc tải lại; trình duyệt Back/Forward trong SPA chưa được bảo vệ toàn diện. Đồng bộ ngày lễ nếu trùng ngày cưới cũ; ngày đã chọn riêng giữ nguyên. Cảnh báo địa chỉ minh hoạ, checklist không yêu cầu RSVP thử trên link thật. Khách chọn tham dự/không trước khi gửi, không preselect. Guest demo bớt điều khiển reset và quản lý chung.
## Nhạc
2 bản instrumental nguyên bản tự tổng hợp (không có sampling/hook tác phẩm khác): Bình minh (27s, 330KB) và Hẹn ước (23s, 281KB). Sound tool không khả dụng trong phiên, script tạo MP3 lưu ở scripts/render-original-demo-music.py. Tái tạo được; chỉ ID whitelist, không nhận URL hoặc upload, same-origin asset, preload none, loop, phát từ thao tác khách, có tuỳ chọn mở im lặng và bật/tắt. Legacy thiếu thuộc tính mặc định none, draft mới từ fixture có Bình minh, lưu/publish snapshot không cần migration mới. Không tự động gọi media API/streaming/R2.
## Kiểm tra
Typecheck, 37/37 Vitest, build, compiled Worker, Workerd+D1 local, offline export. Chrome preview xác minh phát MP3 thật (duration, currentTime), dừng, chế độ im lặng không tải, nghe Hẹn ước, chọn không nhạc, cập nhật ngày lễ, tạo và lưu draft Hẹn ước, publish, guest nhận đúng nhạc và RSVP chưa chọn bị disable. JSDOM V6/V7 regression pass. Physical mobile và staging backend thật chưa test.
## Roadmap đề xuất
- V9: wizard validation từng bước, preview toàn màn hình đúng bản đang chỉnh, QR tải về, sao chép lời mời từng khách và cải thiện quản lý khách khỏi editor.
- V10: đăng ký/đăng nhập thật, phục hồi tài khoản; staging Cloudflare bảo vệ Access/WAF, cross-device, kiểm tra quota. Nhạc riêng upload MP3 giới hạn dung lượng, xác nhận quyền sử dụng và ngân sách media, private R2.
- V11: quản lý album cưới chia sẻ dài hạn, ảnh bìa cá nhân, lời chúc có duyệt, thống kê đầy đủ/pagination, đổi RSVP an toàn; QR mừng cưới chỉ do chủ thiệp cung cấp, cảnh báo và không thu tự động.
- V12: gói trả tiền, quản lý đơn/thuê bao, studio đa người dùng và thương hiệu. Chỉ sau pilot, bảo mật và đo chi phí thật; không tích hợp thanh toán giả.
