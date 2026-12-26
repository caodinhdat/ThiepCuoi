# V15 — Hỷ Check + thẻ chia sẻ
- Hỷ Check ưu tiên mobile trong editor và trang chia sẻ: dùng validator lưu nháp, cảnh báo tên/ngày/địa chỉ mẫu, địa chỉ quá ngắn, lịch trình đi ngược, tên dài, lưu ý ngân hàng. Cảnh báo không tự sửa hay ngăn publish thiệp demo; lỗi dữ liệu vẫn bị server từ chối. Không tự xác minh ngày âm, địa chỉ hay QR thật; có checklist thủ công.
- Thẻ xem trước dựa trên đúng draft hoặc snapshot được xuất bản, có ảnh JPEG 1200x630 từ tranh mẫu nguyên bản, tuyệt đối không lấy ảnh tải lên, tên khách riêng, lời chúc hay query token. HTML SSR trả og:title/description/image/type/url; canonical URL chung, no-store; mở thiệp không cần login nội bộ. Mô phỏng Zalo, chưa thử trên Zalo thực; cần link hư cấu đã được chủ cho phép công khai sau staging.
- Không tài nguyên cloud mới, không DB migration, không request AI, không tracking lượt xem từ crawler.
- Kiểm thử: unit mẫu và dữ liệu lỗi; Workerd 2 thiệp hư cấu, 2 guest links, không tạo RSVP; browser CI.
