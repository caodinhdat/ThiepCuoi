# V16 — Bản thiệp dễ đọc
## Scope, design và tiêu chí nghiệm thu
Theo roadmap V15–V20 được chủ repo duyệt ngày 26/12/2026. Ưu tiên khách lớn tuổi, điện thoại 320–390px, mạng yếu, tiếng Việt Times New Roman.
- Nút **Xem thông tin tiệc · Chữ lớn, tải nhanh** có ngay trước phần phong bì; cùng slug, chỉ thêm `view=lite`, giữ nguyên token khách nếu có. Có thể mở mẫu công khai và bản thiệp gia đình đã xuất bản; không cần đăng nhập.
- SSR chỉ render thông tin cặp đôi, giờ/ngày/địa điểm từng lễ; bản dễ đọc không render ảnh/nhạc, hoạt ảnh, sổ lời chúc hay mã QR mừng cưới. Loader dùng cùng giới hạn đọc và kiểm tra snapshot/guest token; bỏ truy vấn wishbook, bỏ phần dữ liệu dư khỏi payload. Chỉ đường là link HTTPS Google Maps nếu chủ thiệp bật; không có bản đồ nhúng hay API tính phí.
- Số điện thoại không bắt buộc, chủ thiệp chủ động bật quyền công bố ở bước Lịch cưới, nhập số định dạng 0... hoặc +84... hợp lệ về cú pháp. Không tự dùng số tài khoản hoặc hồ sơ, không xác minh người sở hữu. Tắt sẽ xoá số khỏi bản nháp đã lưu, lần xuất bản sau không còn số. Bản đã tải trước đó không thể thu hồi: UI nêu rõ điều này.
- Tải PNG tạo từ canvas nội bộ hoặc bản chữ TXT, không gọi mạng, không ghi DB, không chứa guestName, guestId, link, QR, bank/album. Bản tải ghi chú có thể cũ khi thông tin thay đổi; người dùng cần mở lại link để kiểm tra.
- RSVP theo yêu cầu: chỉ mount form và Turnstile sau khi bấm xác nhận; dùng API, token và quy tắc cũ, tải lại thấy đã phản hồi trên link cá nhân. Không gửi phản hồi khi mở hoặc tải ảnh.
- Bản demo có dữ liệu hư cấu, không gọi API ghi. Bản công khai vẫn khoá khi pilot chưa ready. Không migration, R2 hay cấu hình cloud mới.
## Security / tích hợp
Các trường số liên hệ tuỳ chọn tương thích bản lưu cũ. `parseDraft` kiểm tra và chuẩn hoá, `publicDetails` bỏ số nếu chưa bật. `liteDraft` loại bỏ media, lời chúc, thông tin mừng cưới. Cần kiểm tra lại cùng V17 để tôn trọng `visibleCeremonies(wedding)` trong giao diện và cả ảnh/tệp chữ; không làm lộ lịch lễ nhà còn lại. Khi sao chép thiệp cho dự án khác không giữ số liên hệ ngoài chủ đích.
## Handoff / kiểm thử
- Worktree feature/v16 từ V14 f23432744a55e2c6ea97d2e4cf0e7d9d4e89f24a; revision V16 xác định bằng git commit, chưa push; root tích hợp tuần tự.
- `npm run typecheck`: pass. `npm test -- --maxWorkers 2`: 80/80 pass (gồm 5 bài V16). `npm run build`, `node scripts/export-demo.mjs`, `npm run test:worker`: pass.
- `npm run test:workerd`: pass local native D1; kiểm tra lite anonymous SSR/địa chỉ/phone, không img/audio/gift/media/guestName, no-store, response_count không đổi, guest đã thu hồi và thiệp unpublished 404, số tắt không lộ.
- `tests/pilot.spec.ts` thêm Chromium mobile 320px, link riêng, tải PNG/bản chữ, RSVP riêng. Chưa chạy được Chromium local vì /usr/bin/chromium thiếu executable; CI GitHub là release gate cần pass. Chưa test trên Zalo/Safari thật; tải ảnh tuỳ khả năng trình duyệt, có fallback.
- Bước tiếp theo: root cherry-pick sau V15, giải quyết giao thoa ShareManager/guest loader/metadata và chạy toàn bộ CI tích hợp. Không deploy/migration cloud.
